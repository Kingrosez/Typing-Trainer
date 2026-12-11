package com.typingtrainer.typing;

import com.typingtrainer.gamification.repository.UserGamificationRepository;
import com.typingtrainer.gamification.repository.UserRewardLedgerRepository;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.SessionFingerprintService;
import com.typingtrainer.typing.service.SessionPersistenceHook;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import org.sqlite.SQLiteConfig.TransactionMode;
import org.sqlite.SQLiteConnection;

import javax.sql.DataSource;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class V3ToV4MigrationAndIdempotencyIntegrationTest {

    @TempDir
    static Path tempDbDir;

    @DynamicPropertySource
    static void registerSqliteProperties(DynamicPropertyRegistry registry) {
        Path dbFile = tempDbDir.resolve("rev01-v4-it.db");
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + dbFile.toAbsolutePath());
        // Multi-connection pool verifies BEGIN IMMEDIATE + DB constraints rather than relying on pool-size=1
        registry.add("spring.datasource.hikari.maximum-pool-size", () -> "4");
        registry.add("spring.datasource.hikari.connection-init-sql",
                () -> "PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    }

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private TypingSessionRepository typingSessionRepository;

    @Autowired
    private KeyTelemetryRepository keyTelemetryRepository;

    @Autowired
    private UserRewardLedgerRepository userRewardLedgerRepository;

    @Autowired
    private UserGamificationRepository userGamificationRepository;

    @Autowired
    private SessionFingerprintService sessionFingerprintService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JpaTransactionManager transactionManager;

    @MockitoBean
    private SessionPersistenceHook persistenceHook;

    @BeforeEach
    void resetHook() {
        doNothing().when(persistenceHook).onPostPersistence(any(), any());
    }

    @Test
    @DisplayName("Fresh V1-to-V4 migration creates V4 audit columns, fingerprint CHECK constraint, and index")
    void freshV1ToV4MigrationCreatesSchemaAndConstraints(@TempDir Path dir) throws Exception {
        String jdbcUrl = "jdbc:sqlite:" + dir.resolve("fresh-v4.db").toAbsolutePath();
        Flyway flyway = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("4")
                .load();
        var result = flyway.migrate();
        assertThat(result.migrationsExecuted).isEqualTo(4);
        assertThat(flyway.info().current().getVersion().getVersion()).isEqualTo("4");

        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            List<String> columns = new ArrayList<>();
            try (ResultSet rs = stmt.executeQuery("PRAGMA table_info(typing_sessions);")) {
                while (rs.next()) {
                    columns.add(rs.getString("name"));
                }
            }
            assertThat(columns).contains(
                    "corpus_type", "pause_count", "cumulative_pause_seconds",
                    "telemetry_overflow", "payload_fingerprint", "payload_fingerprint_version"
            );

            List<String> indexes = new ArrayList<>();
            try (ResultSet rs = stmt.executeQuery("PRAGMA index_list(typing_sessions);")) {
                while (rs.next()) {
                    indexes.add(rs.getString("name"));
                }
            }
            assertThat(indexes).contains("idx_typing_sessions_fingerprint");

            // Invalid negative pause_count rejected by SQLite CHECK constraint
            assertThatThrownBy(() -> stmt.executeUpdate(
                    "INSERT INTO typing_sessions (id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters, correct_characters, duration_seconds, passage, completed_at, pause_count) " +
                            "VALUES ('bad-pause', 70, 65, 95, 1, 300, 285, 60, 'p', '2026-11-26T10:00:00Z', -1);"
            )).isInstanceOf(SQLException.class);

            // Invalid short fingerprint rejected by SQLite length(payload_fingerprint)=64 CHECK constraint
            assertThatThrownBy(() -> stmt.executeUpdate(
                    "INSERT INTO typing_sessions (id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters, correct_characters, duration_seconds, passage, completed_at, payload_fingerprint) " +
                            "VALUES ('bad-fp', 70, 65, 95, 1, 300, 285, 60, 'p', '2026-11-26T10:00:00Z', 'too-short');"
            )).isInstanceOf(SQLException.class);
        }
    }

    @Test
    @DisplayName("Populated V1-to-V3 database upgrades cleanly to V4 preserving all historical data with NULL fingerprints")
    void existingV1ToV3DatabaseUpgradesCleanlyToV4WithoutFabricatingLegacyFingerprints(@TempDir Path dir) throws Exception {
        String jdbcUrl = "jdbc:sqlite:" + dir.resolve("v3-upgrade-v4.db").toAbsolutePath();

        Flyway flywayV3 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("3")
                .load();
        assertThat(flywayV3.migrate().migrationsExecuted).isEqualTo(3);

        String userId = "00000000-0000-0000-0000-000000000001";
        String legacySessionId = UUID.randomUUID().toString();
        String legacyAttemptId = UUID.randomUUID().toString();

        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            stmt.execute("PRAGMA foreign_keys = ON;");
            stmt.executeUpdate("INSERT INTO user_profile (id, display_name, created_at, updated_at) " +
                    "VALUES ('" + userId + "', 'Legacy Typist', '2026-11-20T10:00:00Z', '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO user_gamification " +
                    "(user_id, total_xp, current_level, current_tier, current_streak_days, longest_streak_days, freeze_shields_available, last_practice_date, updated_at) " +
                    "VALUES ('" + userId + "', 180, 2, 'Novice', 2, 2, 0, '2026-11-20', '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO typing_sessions " +
                    "(id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters, correct_characters, duration_seconds, passage, completed_at, session_mode, test_duration_target, is_official_benchmark, xp_earned) " +
                    "VALUES ('" + legacySessionId + "', 74.0, 70.0, 96.5, 2, 350, 338, 60.0, 'legacy passage', '2026-11-20T10:00:00Z', 'TYPING_TEST', 60, 1, 30);");
            stmt.executeUpdate("INSERT INTO user_reward_ledger " +
                    "(reward_event_id, session_id, reward_type, xp_amount, awarded_at) " +
                    "VALUES ('SESSION_" + legacySessionId + "', '" + legacySessionId + "', 'SESSION_COMPLETION', 30, '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO learning_progress " +
                    "(user_id, lesson_id, module_id, is_unlocked, is_completed, best_stars, best_wpm, best_accuracy, total_attempts, first_completed_at, last_practiced_at, updated_at) " +
                    "VALUES ('" + userId + "', 'MOD1_LES01', 'MODULE_1', 1, 1, 3, 45.0, 99.0, 1, '2026-11-20T10:00:00Z', '2026-11-20T10:00:00Z', '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO lesson_attempts " +
                    "(id, user_id, session_id, lesson_id, module_id, local_practice_date, stars_earned, is_passed, capstone_passed, gross_wpm, net_wpm, accuracy, total_errors, raw_characters, correct_characters, duration_seconds, xp_awarded, attempt_number_today, created_at) " +
                    "VALUES ('" + legacyAttemptId + "', '" + userId + "', '" + legacySessionId + "', 'MOD1_LES01', 'MODULE_1', '2026-11-20', 3, 1, 0, 74.0, 70.0, 96.5, 2, 350, 338, 60.0, 30, 1, '2026-11-20T10:00:00Z');");
        }

        Flyway flywayV4 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("4")
                .load();
        var upgrade = flywayV4.migrate();
        assertThat(upgrade.migrationsExecuted).isEqualTo(1);
        assertThat(flywayV4.info().current().getVersion().getVersion()).isEqualTo("4");

        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            try (ResultSet rs = stmt.executeQuery(
                    "SELECT net_wpm, corpus_type, pause_count, cumulative_pause_seconds, telemetry_overflow, payload_fingerprint, payload_fingerprint_version " +
                            "FROM typing_sessions WHERE id = '" + legacySessionId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getDouble("net_wpm")).isEqualTo(70.0);
                assertThat(rs.getObject("corpus_type")).isNull();
                assertThat(rs.getObject("pause_count")).isNull();
                assertThat(rs.getObject("cumulative_pause_seconds")).isNull();
                assertThat(rs.getObject("telemetry_overflow")).isNull();
                assertThat(rs.getObject("payload_fingerprint")).isNull();
                assertThat(rs.getObject("payload_fingerprint_version")).isNull();
            }

            try (ResultSet rs = stmt.executeQuery("SELECT xp_amount FROM user_reward_ledger WHERE session_id = '" + legacySessionId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getInt("xp_amount")).isEqualTo(30);
            }
            try (ResultSet rs = stmt.executeQuery("SELECT is_completed, best_stars FROM learning_progress WHERE lesson_id = 'MOD1_LES01';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getInt("best_stars")).isEqualTo(3);
            }
        }
    }

    @Test
    @DisplayName("SqliteTransactionConfig activates BEGIN IMMEDIATE on write transactions and DEFERRED on read-only transactions")
    void sqliteTransactionDialectConfiguresImmediateWriteAndDeferredReadModes() {
        TransactionTemplate writeTx = new TransactionTemplate(transactionManager);
        writeTx.setReadOnly(false);
        TransactionMode observedWriteMode = writeTx.execute(status -> jdbcTemplate.execute((Connection c) -> {
            SQLiteConnection sc = c.unwrap(SQLiteConnection.class);
            return sc.getCurrentTransactionMode();
        }));
        assertThat(observedWriteMode).isEqualTo(TransactionMode.IMMEDIATE);

        TransactionTemplate readTx = new TransactionTemplate(transactionManager);
        readTx.setReadOnly(true);
        TransactionMode observedReadMode = readTx.execute(status -> jdbcTemplate.execute((Connection c) -> {
            SQLiteConnection sc = c.unwrap(SQLiteConnection.class);
            return sc.getCurrentTransactionMode();
        }));
        assertThat(observedReadMode).isEqualTo(TransactionMode.DEFERRED);
    }

    @Test
    @DisplayName("End-to-end HTTP lifecycle: 201 create, 200 exact replay, 409 conflict on altered fields, 409 fail-closed legacy NULL")
    void endToEndHttpLifecycleAndFailClosedLegacyBehavior() throws Exception {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest initial = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                75.0, 72.0, 97.0, 2, 350, 340, 60.0,
                "Http e2e passage",
                "TYPING_TEST",
                60,
                "COMMON",
                0,
                0.0,
                List.of(
                        new KeyTelemetryDto("a", 12, 1, 600),
                        new KeyTelemetryDto(" ", 20, 0, 1000)
                ),
                false
        );

        int xpBefore = userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID)
                .map(g -> g.getTotalXp()).orElse(0);

        // 1. Initial creation -> 201 Created + stored V4 audit columns + fingerprint
        ResponseEntity<TypingSessionResponse> createdResp = restTemplate.postForEntity(
                "/api/v1/sessions", initial, TypingSessionResponse.class
        );
        assertThat(createdResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(createdResp.getBody()).isNotNull();
        int awardedXp = createdResp.getBody().xpEarned();
        assertThat(awardedXp).isGreaterThan(0);

        TypingSessionEntity persisted = typingSessionRepository.findById(sessionId).orElseThrow();
        assertThat(persisted.getCorpusType()).isEqualTo("COMMON");
        assertThat(persisted.getPauseCount()).isEqualTo(0);
        assertThat(persisted.getCumulativePauseSeconds()).isEqualTo(0.0);
        assertThat(persisted.getTelemetryOverflow()).isFalse();
        assertThat(persisted.getPayloadFingerprintVersion()).isEqualTo(1);
        assertThat(persisted.getPayloadFingerprint())
                .isEqualTo(sessionFingerprintService.computeFingerprint(initial).sha256Hex());

        // 2. Exact verified replay (reordered telemetry + "Space" alias + equivalent double JSON tokens) -> 200 OK, zero duplicate XP
        String equivalentReplayJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 75,
                  "netWpm": 72.000,
                  "accuracy": 97.0,
                  "totalErrors": 2,
                  "rawCharacters": 350,
                  "correctCharacters": 340,
                  "durationSeconds": 60,
                  "passage": "Http e2e passage",
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 60,
                  "corpusType": "COMMON",
                  "pauseCount": 0,
                  "cumulativePauseSeconds": -0.0,
                  "keyTelemetry": [
                    { "keyChar": "Space", "opportunities": 20, "errors": 0, "totalLatencyMs": 1000 },
                    { "keyChar": "a", "opportunities": 12, "errors": 1, "totalLatencyMs": 600 }
                  ],
                  "telemetryOverflow": false
                }
                """.formatted(sessionId.toString().toUpperCase());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<TypingSessionResponse> replayResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(equivalentReplayJson, headers), TypingSessionResponse.class
        );
        assertThat(replayResp.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(replayResp.getBody().xpEarned()).isEqualTo(awardedXp);
        assertThat(userRewardLedgerRepository.findBySessionId(sessionId.toString())).hasSize(1);
        assertThat(userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID).orElseThrow().getTotalXp())
                .isEqualTo(xpBefore + awardedXp);

        // 3. Altered corpusType/pauseCount/cumulativePauseSeconds with SAME isOfficialBenchmark (true) -> 409 Conflict
        TypingSessionSubmissionRequest sameOfficialConflict = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                75.0, 72.0, 97.0, 2, 350, 340, 60.0,
                "Http e2e passage",
                "TYPING_TEST",
                60,
                "QUOTES",
                2,
                59.0,
                List.of(
                        new KeyTelemetryDto("a", 12, 1, 600),
                        new KeyTelemetryDto("Space", 20, 0, 1000)
                ),
                false
        );
        ResponseEntity<String> conflictResp = restTemplate.postForEntity(
                "/api/v1/sessions", sameOfficialConflict, String.class
        );
        assertThat(conflictResp.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // 4. Legacy pre-V4 row with payload_fingerprint = NULL fails closed with 409 Conflict even on identical metrics
        UUID legacyId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO typing_sessions (
                    id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters,
                    correct_characters, duration_seconds, passage, completed_at,
                    session_mode, test_duration_target, is_official_benchmark, xp_earned,
                    corpus_type, pause_count, cumulative_pause_seconds, telemetry_overflow,
                    payload_fingerprint, payload_fingerprint_version
                ) VALUES (?, 75.0, 72.0, 97.0, 2, 350, 340, 60.0, 'Legacy text', '2026-11-20T10:00:00Z',
                          'TYPING_TEST', 60, 1, 30, NULL, NULL, NULL, NULL, NULL, NULL)
                """, legacyId.toString());

        TypingSessionSubmissionRequest legacyReplay = new TypingSessionSubmissionRequest(
                legacyId.toString(),
                75.0, 72.0, 97.0, 2, 350, 340, 60.0,
                "Legacy text",
                "TYPING_TEST",
                60,
                "STANDARD",
                0,
                0.0
        );
        ResponseEntity<String> legacyConflict = restTemplate.postForEntity(
                "/api/v1/sessions", legacyReplay, String.class
        );
        assertThat(legacyConflict.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(legacyConflict.getBody()).contains("verifiable request fingerprint");
    }

    @Test
    @DisplayName("Simultaneous identical submissions race safely across multi-connection pool with 1x201, 7x200, single DB session, and single XP award")
    void concurrentIdenticalSubmissionsProduceSingleSessionAndSingleXpReward() throws Exception {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest payload = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                80.0, 76.0, 98.0, 1, 400, 392, 60.0,
                "Concurrent identical submission passage",
                "TYPING_TEST",
                60,
                "COMMON",
                0,
                0.0,
                List.of(
                        new KeyTelemetryDto("t", 18, 1, 900),
                        new KeyTelemetryDto(" ", 30, 0, 1400)
                ),
                false
        );

        int xpBefore = userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID)
                .map(g -> g.getTotalXp()).orElse(0);

        int threads = 8;
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(threads);

        try {
            List<Future<ResponseEntity<TypingSessionResponse>>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                Callable<ResponseEntity<TypingSessionResponse>> task = () -> {
                    ready.countDown();
                    assertThat(startGate.await(5, TimeUnit.SECONDS)).isTrue();
                    return restTemplate.postForEntity("/api/v1/sessions", payload, TypingSessionResponse.class);
                };
                futures.add(executor.submit(task));
            }

            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            startGate.countDown();

            int createdCount = 0;
            int replayCount = 0;
            int expectedXp = -1;
            for (Future<ResponseEntity<TypingSessionResponse>> f : futures) {
                ResponseEntity<TypingSessionResponse> resp = f.get(15, TimeUnit.SECONDS);
                if (resp.getStatusCode() == HttpStatus.CREATED) {
                    createdCount++;
                } else if (resp.getStatusCode() == HttpStatus.OK) {
                    replayCount++;
                } else {
                    throw new AssertionError("Unexpected HTTP status during concurrent identical race: " + resp.getStatusCode());
                }
                assertThat(resp.getBody()).isNotNull();
                expectedXp = resp.getBody().xpEarned();
            }

            assertThat(createdCount).isEqualTo(1);
            assertThat(replayCount).isEqualTo(threads - 1);
            assertThat(typingSessionRepository.findById(sessionId)).isPresent();
            assertThat(userRewardLedgerRepository.findBySessionId(sessionId.toString())).hasSize(1);
            List<KeyTelemetryEntity> telemetry = keyTelemetryRepository.findBySessionId(sessionId.toString());
            assertThat(telemetry).hasSize(2);
            assertThat(userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID).orElseThrow().getTotalXp())
                    .isEqualTo(xpBefore + expectedXp);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    @DisplayName("Simultaneous conflicting submissions race safely with deterministic 201/200 for winner and 409 Conflict for losers")
    void concurrentConflictingSubmissionsRejectMismatchesWith409AndPreserveWinner() throws Exception {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest variantA = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                75.0, 72.0, 96.5, 2, 350, 338, 60.0,
                "Concurrent conflict test",
                "TYPING_TEST",
                60,
                "COMMON",
                0,
                0.0,
                List.of(new KeyTelemetryDto("k", 10, 0, 500)),
                false
        );
        TypingSessionSubmissionRequest variantB = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                75.0, 72.0, 96.5, 2, 350, 338, 60.0,
                "Concurrent conflict test",
                "TYPING_TEST",
                60,
                "QUOTES",
                2,
                55.0,
                List.of(new KeyTelemetryDto("k", 10, 0, 500)),
                false
        );

        int threads = 8;
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(threads);

        try {
            List<Future<ResponseEntity<String>>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                TypingSessionSubmissionRequest req = (i % 2 == 0) ? variantA : variantB;
                futures.add(executor.submit(() -> {
                    ready.countDown();
                    assertThat(startGate.await(5, TimeUnit.SECONDS)).isTrue();
                    return restTemplate.postForEntity("/api/v1/sessions", req, String.class);
                }));
            }

            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            startGate.countDown();

            int createdCount = 0;
            int okCount = 0;
            int conflictCount = 0;
            for (Future<ResponseEntity<String>> f : futures) {
                ResponseEntity<String> resp = f.get(15, TimeUnit.SECONDS);
                if (resp.getStatusCode() == HttpStatus.CREATED) {
                    createdCount++;
                } else if (resp.getStatusCode() == HttpStatus.OK) {
                    okCount++;
                } else if (resp.getStatusCode() == HttpStatus.CONFLICT) {
                    conflictCount++;
                } else {
                    throw new AssertionError("Unexpected HTTP status: " + resp.getStatusCode() + " body=" + resp.getBody());
                }
            }

            assertThat(createdCount).isEqualTo(1);
            assertThat(okCount).isEqualTo(3);
            assertThat(conflictCount).isEqualTo(4);
            assertThat(userRewardLedgerRepository.findBySessionId(sessionId.toString())).hasSize(1);
            assertThat(keyTelemetryRepository.findBySessionId(sessionId.toString())).hasSize(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    @DisplayName("Transaction rollback on persistence failure leaves SQLite clean and allows subsequent retry")
    void transactionRollbackCleansAllTablesAndSupportsCleanRecovery() {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                sessionId.toString(),
                72.0, 69.0, 96.0, 2, 350, 336, 60.0,
                "Rollback recovery passage",
                "TYPING_TEST",
                60,
                "STANDARD",
                1,
                4.0,
                List.of(new KeyTelemetryDto("r", 15, 2, 900)),
                false
        );

        int xpBefore = userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID)
                .map(g -> g.getTotalXp()).orElse(0);

        doThrow(new DataIntegrityViolationException("Simulated mid-transaction persistence failure"))
                .when(persistenceHook).onPostPersistence(any(), any());

        ResponseEntity<String> failedResp = restTemplate.postForEntity("/api/v1/sessions", request, String.class);
        assertThat(failedResp.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(failedResp.getBody()).contains("An unexpected error occurred");

        // Entire Tx 1 must have rolled back: zero partial rows anywhere!
        assertThat(typingSessionRepository.findById(sessionId)).isEmpty();
        assertThat(keyTelemetryRepository.findBySessionId(sessionId.toString())).isEmpty();
        assertThat(userRewardLedgerRepository.findBySessionId(sessionId.toString())).isEmpty();
        assertThat(userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID).orElseThrow().getTotalXp())
                .isEqualTo(xpBefore);

        // Now restore normal hook -> retry succeeds cleanly with 201 Created!
        doNothing().when(persistenceHook).onPostPersistence(any(), any());
        ResponseEntity<TypingSessionResponse> recovered = restTemplate.postForEntity(
                "/api/v1/sessions", request, TypingSessionResponse.class
        );
        assertThat(recovered.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(typingSessionRepository.findById(sessionId)).isPresent();
        assertThat(keyTelemetryRepository.findBySessionId(sessionId.toString())).hasSize(1);
        assertThat(userRewardLedgerRepository.findBySessionId(sessionId.toString())).hasSize(1);
    }
}
