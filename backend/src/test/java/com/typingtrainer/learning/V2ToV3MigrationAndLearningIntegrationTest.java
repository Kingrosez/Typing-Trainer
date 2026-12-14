package com.typingtrainer.learning;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse;
import com.typingtrainer.dashboard.service.DashboardService;
import com.typingtrainer.gamification.entity.UserGamificationEntity;
import com.typingtrainer.gamification.repository.UserGamificationRepository;
import com.typingtrainer.gamification.repository.UserRewardLedgerRepository;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.learning.dto.LearningProgressResponse;
import com.typingtrainer.learning.dto.LessonCompletionRequest;
import com.typingtrainer.learning.dto.LessonCompletionResponse;
import com.typingtrainer.learning.entity.LearningProgressId;
import com.typingtrainer.learning.repository.LearningProgressRepository;
import com.typingtrainer.learning.repository.LessonAttemptRepository;
import com.typingtrainer.learning.service.LearningService;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.SessionPersistenceHook;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class V2ToV3MigrationAndLearningIntegrationTest {

    @TempDir
    static Path tempDbDir;

    @DynamicPropertySource
    static void registerSqliteProperties(DynamicPropertyRegistry registry) {
        Path dbFile = tempDbDir.resolve("stage-253-step1-it.db");
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + dbFile.toAbsolutePath());
    }

    @Autowired
    private LearningService learningService;

    @Autowired
    private LearningProgressRepository learningProgressRepository;

    @Autowired
    private LessonAttemptRepository lessonAttemptRepository;

    @Autowired
    private TypingSessionRepository typingSessionRepository;

    @Autowired
    private KeyTelemetryRepository keyTelemetryRepository;

    @Autowired
    private UserRewardLedgerRepository userRewardLedgerRepository;

    @Autowired
    private UserGamificationRepository userGamificationRepository;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockBean
    private SessionPersistenceHook persistenceHook;

    @BeforeEach
    void resetHook() {
        doNothing().when(persistenceHook).onPostPersistence(any(), any());
    }

    @Test
    @DisplayName("Stage 2.5.3 §6: Populated V2 SQLite database upgrades cleanly to V3 preserving all historical data")
    void populatedV2DatabaseMigratesCleanlyToV3WithExistingDataIntact(@TempDir Path migrationDir) throws Exception {
        Path dbPath = migrationDir.resolve("populated-v2-upgrade.db");
        String jdbcUrl = "jdbc:sqlite:" + dbPath.toAbsolutePath();

        // 1. Migrate strictly to V2 first
        Flyway flywayV2 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("2")
                .load();
        flywayV2.migrate();

        String userId = "00000000-0000-0000-0000-000000000001";
        String legacySessionId = UUID.randomUUID().toString();
        String legacyTelemetryId = UUID.randomUUID().toString();
        String legacyRewardId = "SESSION_" + legacySessionId;

        // 2. Populate realistic V2 records before upgrading to V3
        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            stmt.execute("PRAGMA foreign_keys = ON;");

            stmt.executeUpdate("INSERT INTO user_settings (key, value) VALUES ('daily_practice_goal_minutes', '25');");
            stmt.executeUpdate("INSERT INTO user_profile (id, display_name, created_at, updated_at) " +
                    "VALUES ('" + userId + "', 'PreUpgrade Typist', '2026-11-20T10:00:00Z', '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO user_gamification " +
                    "(user_id, total_xp, current_level, current_tier, current_streak_days, longest_streak_days, freeze_shields_available, last_practice_date, updated_at) " +
                    "VALUES ('" + userId + "', 240, 2, 'Novice', 4, 4, 0, '2026-11-20', '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO typing_sessions " +
                    "(id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters, correct_characters, duration_seconds, passage, completed_at, session_mode, test_duration_target, is_official_benchmark, xp_earned) " +
                    "VALUES ('" + legacySessionId + "', 82.0, 78.5, 97.5, 3, 410, 400, 60.0, 'Historical benchmark passage', '2026-11-20T10:00:00Z', 'TYPING_TEST', 60, 1, 35);");
            stmt.executeUpdate("INSERT INTO key_telemetry " +
                    "(id, session_id, key_char, opportunities, errors, total_latency_ms, recorded_at) " +
                    "VALUES ('" + legacyTelemetryId + "', '" + legacySessionId + "', 'r', 35, 3, 4200, '2026-11-20T10:00:00Z');");
            stmt.executeUpdate("INSERT INTO user_reward_ledger " +
                    "(reward_event_id, session_id, reward_type, xp_amount, awarded_at) " +
                    "VALUES ('" + legacyRewardId + "', '" + legacySessionId + "', 'SESSION_COMPLETION', 35, '2026-11-20T10:00:00Z');");
        }

        // 3. Upgrade populated V2 database to V3 specifically (preserving V2->V3 upgrade coverage cleanly)
        Flyway flywayV3 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("3")
                .load();
        var upgradeResult = flywayV3.migrate();
        assertThat(upgradeResult.migrationsExecuted).isEqualTo(1);
        assertThat(flywayV3.info().current().getVersion().getVersion()).isEqualTo("3");

        // 4. Verify Flyway re-run is idempotent (0 additional migrations)
        var secondRun = flywayV3.migrate();
        assertThat(secondRun.migrationsExecuted).isZero();

        // 5. Verify all historical V1/V2 records survived intact and ONLY learning tables were added
        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            try (ResultSet rs = stmt.executeQuery("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")) {
                List<String> tables = new java.util.ArrayList<>();
                while (rs.next()) {
                    tables.add(rs.getString("name"));
                }
                assertThat(tables).containsExactlyInAnyOrder(
                        "flyway_schema_history",
                        "typing_sessions",
                        "user_settings",
                        "user_profile",
                        "user_gamification",
                        "user_reward_ledger",
                        "key_telemetry",
                        "learning_progress",
                        "lesson_attempts"
                );
            }

            try (ResultSet rs = stmt.executeQuery("SELECT id, net_wpm, xp_earned FROM typing_sessions WHERE id = '" + legacySessionId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getDouble("net_wpm")).isEqualTo(78.5);
                assertThat(rs.getInt("xp_earned")).isEqualTo(35);
            }

            try (ResultSet rs = stmt.executeQuery("SELECT xp_amount FROM user_reward_ledger WHERE reward_event_id = '" + legacyRewardId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getInt("xp_amount")).isEqualTo(35);
            }

            try (ResultSet rs = stmt.executeQuery("SELECT total_xp, current_streak_days FROM user_gamification WHERE user_id = '" + userId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getInt("total_xp")).isEqualTo(240);
                assertThat(rs.getInt("current_streak_days")).isEqualTo(4);
            }

            try (ResultSet rs = stmt.executeQuery("SELECT key_char, opportunities, errors FROM key_telemetry WHERE id = '" + legacyTelemetryId + "';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getString("key_char")).isEqualTo("r");
                assertThat(rs.getInt("opportunities")).isEqualTo(35);
                assertThat(rs.getInt("errors")).isEqualTo(3);
            }

            try (ResultSet rs = stmt.executeQuery("SELECT value FROM user_settings WHERE key = 'daily_practice_goal_minutes';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getString("value")).isEqualTo("25");
            }
        }
    }

    @Test
    @DisplayName("Stage 2.5.3: Transactional lesson completion, idempotency, telemetry attribution, and SQLite rollback")
    void realSqlitePersistenceIdempotencyAndAtomicRollback() {
        long sessionsBefore = typingSessionRepository.count();
        long attemptsBefore = lessonAttemptRepository.count();
        long ledgerBefore = userRewardLedgerRepository.count();

        // 1. Trigger fault during post-persistence hook -> FULL atomic SQLite rollback expected!
        UUID failedSessionId = UUID.randomUUID();
        doThrow(new RuntimeException("Simulated SQLite persistence failure after reward writes"))
                .when(persistenceHook).onPostPersistence(any(), any());

        LessonCompletionRequest rollbackRequest = new LessonCompletionRequest(
                failedSessionId.toString(),
                24.0, 22.0, 96.5, 2, 310, 300, 180.0, "ff jj rollback check",
                List.of(new KeyTelemetryDto("f", 20, 2, 1800), new KeyTelemetryDto(" ", 10, 0, 700)),
                false
        );

        assertThatThrownBy(() -> learningService.completeLesson("MOD1_LES01", rollbackRequest, ZoneId.of("UTC")))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Simulated SQLite persistence failure");

        // Verify ALL writes (typing_sessions, key_telemetry, lesson_attempts, learning_progress, reward_ledger, gamification) rolled back!
        assertThat(typingSessionRepository.count()).isEqualTo(sessionsBefore);
        assertThat(lessonAttemptRepository.count()).isEqualTo(attemptsBefore);
        assertThat(userRewardLedgerRepository.count()).isEqualTo(ledgerBefore);
        assertThat(typingSessionRepository.findById(failedSessionId)).isEmpty();
        assertThat(keyTelemetryRepository.findBySessionId(failedSessionId.toString())).isEmpty();
        assertThat(learningProgressRepository.findById(
                new LearningProgressId(GamificationService.DEFAULT_USER_ID, "MOD1_LES01"))).isEmpty();
        int xpBeforeSuccess = userGamificationRepository
                .findById(GamificationService.DEFAULT_USER_ID)
                .map(UserGamificationEntity::getTotalXp)
                .orElse(0);
        assertThat(xpBeforeSuccess).isZero();

        // 2. Now allow persistence to succeed cleanly
        doNothing().when(persistenceHook).onPostPersistence(any(), any());

        UUID successSessionId = UUID.randomUUID();
        LessonCompletionRequest validRequest = new LessonCompletionRequest(
                successSessionId.toString(),
                24.0, 22.0, 96.5, 2, 310, 300, 180.0, "ff jj success check",
                List.of(new KeyTelemetryDto("f", 20, 2, 1800), new KeyTelemetryDto(" ", 10, 0, 700)),
                false
        );

        LessonCompletionResponse created = learningService.completeLesson("MOD1_LES01", validRequest, ZoneId.of("UTC"));
        assertThat(created.idempotentReplay()).isFalse();
        assertThat(created.starsEarned()).isEqualTo(2);
        assertThat(created.xpAwarded()).isEqualTo(57); // 32 base adjusted + 25 first-time pass
        assertThat(created.unlockedLessonIds()).containsExactly("MOD1_LES02");

        // Verify SQLite entities persisted atomically
        assertThat(typingSessionRepository.findById(successSessionId)).isPresent();
        assertThat(lessonAttemptRepository.findBySessionId(successSessionId)).isPresent();
        List<KeyTelemetryEntity> savedTel = keyTelemetryRepository.findBySessionId(successSessionId.toString());
        assertThat(savedTel).extracting(KeyTelemetryEntity::getKeyChar).containsExactlyInAnyOrder("f", "Space");

        // 3. Replay exact same sessionId -> idempotent 200 equivalent with zero duplicate XP or attempts
        LessonCompletionResponse replay = learningService.completeLesson("MOD1_LES01", validRequest, ZoneId.of("UTC"));
        assertThat(replay.idempotentReplay()).isTrue();
        assertThat(replay.xpAwarded()).isEqualTo(57);
        assertThat(userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID).orElseThrow().getTotalXp())
                .isEqualTo(xpBeforeSuccess + 57);
        assertThat(lessonAttemptRepository.findAll()).filteredOn(a -> a.getSessionId().equals(successSessionId)).hasSize(1);

        // 4. Reusing same sessionId with altered metrics -> ConflictException (409)
        LessonCompletionRequest mutatedReplay = new LessonCompletionRequest(
                successSessionId.toString(),
                29.0, 27.0, 96.5, 2, 310, 300, 180.0, "ff jj success check",
                List.of(new KeyTelemetryDto("f", 20, 2, 1800), new KeyTelemetryDto(" ", 10, 0, 700)),
                false
        );
        assertThatThrownBy(() -> learningService.completeLesson("MOD1_LES01", mutatedReplay, ZoneId.of("UTC")))
                .isInstanceOf(ConflictException.class);

        // 5. Verify Dashboard & Learning progress read seamlessly without corrupting official PB benchmarks
        LearningProgressResponse progressResp = learningService.getLearningProgress(ZoneId.of("UTC"));
        assertThat(progressResp.completedLessons()).isEqualTo(1);
        DashboardSummaryResponse dash = dashboardService.getDashboardSummary(ZoneId.of("UTC"));
        assertThat(dash.userStatus().totalXp()).isEqualTo(xpBeforeSuccess + 57);
        assertThat(dash.personalBests().best60sWpm()).isNull(); // Learning Mode sessions must NOT enter official PBs
        assertThat(dash.personalBests().best15sWpm()).isNull();
    }
}
