package com.typingtrainer.config;

import com.typingtrainer.common.converter.InstantStringConverter;
import com.typingtrainer.common.response.PagedResponse;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.RecentSessionSummaryDto;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.WpmTrendPointDto;
import com.typingtrainer.dashboard.service.DashboardService;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.TypingSessionService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;

import javax.sql.DataSource;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("default")
class SqliteTimestampOrderingAndRangeQueryIntegrationTest {

    @Autowired
    private TypingSessionRepository typingSessionRepository;

    @Autowired
    private GamificationService gamificationService;

    @Autowired
    private KeyTelemetryRepository keyTelemetryRepository;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private DataSource dataSource;

    private TypingSessionService typingSessionService;
    private final InstantStringConverter converter = new InstantStringConverter();

    @TempDir
    Path tempDir;

    private String jdbcUrl;

    @BeforeEach
    void setUp() throws Exception {
        typingSessionService = new TypingSessionService(typingSessionRepository, gamificationService, keyTelemetryRepository);

        Path dbPath = tempDir.resolve("timestamp-test.db");
        jdbcUrl = "jdbc:sqlite:" + dbPath.toAbsolutePath();

        FlywayConfig config = new FlywayConfig();
        ReflectionTestUtils.setField(config, "jdbcUrl", jdbcUrl);
        Flyway flyway = config.flyway();
        flyway.migrate();

        populateMixedDataset();
    }

    private void insertRawSession(Connection conn, String id, String completedAt) throws Exception {
        String sql = """
            INSERT INTO typing_sessions (
                id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters,
                correct_characters, duration_seconds, passage, completed_at,
                session_mode, test_duration_target, is_official_benchmark, xp_earned
            ) VALUES (?, 70.0, 65.0, 95.0, 1, 300, 285, 60.0, 'test passage', ?, 'TYPING_TEST', 60, 1, 30)
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, id);
            stmt.setString(2, completedAt);
            stmt.executeUpdate();
        }
    }

    private void populateMixedDataset() throws Exception {
        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {
            // Mandated dataset around second 14:30:00:
            insertRawSession(conn, "ID_LEGACY_00_SEC", "2026-11-21T14:30:00Z");                   // 1. Legacy whole-second
            insertRawSession(conn, "ID_FIXED_00_NANO", "2026-11-21T14:30:00.000000001Z");          // 2. Fixed 1ns
            insertRawSession(conn, "ID_FIXED_00_MILLI", "2026-11-21T14:30:00.050000000Z");        // 3. Fixed 50ms
            insertRawSession(conn, "ID_FIXED_00_100MS", "2026-11-21T14:30:00.100000000Z");        // 4. Fixed 100ms
            insertRawSession(conn, "ID_FIXED_00_999MS", "2026-11-21T14:30:00.999999999Z");        // 5. Fixed 999.999999ms
            insertRawSession(conn, "ID_LEGACY_01_SEC", "2026-11-21T14:30:01Z");                   // 6. Legacy whole-second next

            // Additional legacy formats in the same window:
            insertRawSession(conn, "ID_LEGACY_00_MILLI", "2026-11-21T14:30:00.050Z");             // 7. Legacy 50ms
            insertRawSession(conn, "ID_LEGACY_00_MICRO", "2026-11-21T14:30:00.123456Z");          // 8. Legacy 123456us
            insertRawSession(conn, "ID_LEGACY_00_NANO", "2026-11-21T14:30:00.123456789Z");        // 9. Legacy nanosecond

            // Bounding prior and next seconds:
            insertRawSession(conn, "ID_PRIOR_SEC", "2026-11-21T14:29:59.000000000Z");
            insertRawSession(conn, "ID_NEXT_SEC", "2026-11-21T14:30:02.000000000Z");

            // Midnight boundary dataset:
            insertRawSession(conn, "ID_MIDNIGHT_BEFORE", "2026-11-21T23:59:59.999999999Z");
            insertRawSession(conn, "ID_MIDNIGHT_LEGACY", "2026-11-22T00:00:00Z");
            insertRawSession(conn, "ID_MIDNIGHT_FIXED", "2026-11-22T00:00:00.000000000Z");
            insertRawSession(conn, "ID_MIDNIGHT_AFTER", "2026-11-22T00:00:00.000000001Z");
        }
    }

    @Test
    @DisplayName("Work Item A (Ordering): Verifies raw SQLite ORDER BY, strftime limitations, and Java in-memory sorting")
    void testSqliteOrderingBehaviorAndLimitations() throws Exception {
        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {
            // 1. Raw SQLite ORDER BY completed_at ASC within second 14:30:00
            List<String> rawAsc = new ArrayList<>();
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT completed_at FROM typing_sessions WHERE completed_at LIKE '2026-11-21T14:30:00%' ORDER BY completed_at ASC")) {
                while (rs.next()) {
                    rawAsc.add(rs.getString(1));
                }
            }

            // Verify SQLite TEXT ASCII collation limitation:
            // In ASCII, '.' (code 46) < 'Z' (code 90).
            // Therefore, '2026-11-21T14:30:00Z' (index 19 is 'Z') sorts AFTER '2026-11-21T14:30:00.999999999Z' (index 19 is '.')
            int idxLegacySec = rawAsc.indexOf("2026-11-21T14:30:00Z");
            int idx999Ms = rawAsc.indexOf("2026-11-21T14:30:00.999999999Z");
            assertThat(idxLegacySec).isGreaterThan(idx999Ms);

            // 2. Inter-second ordering in SQLite TEXT is 100% correct
            List<String> interSecond = new ArrayList<>();
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT completed_at FROM typing_sessions WHERE id IN ('ID_PRIOR_SEC', 'ID_LEGACY_00_SEC', 'ID_LEGACY_01_SEC', 'ID_NEXT_SEC') ORDER BY completed_at ASC")) {
                while (rs.next()) {
                    interSecond.add(rs.getString(1));
                }
            }
            assertThat(interSecond).containsExactly(
                    "2026-11-21T14:29:59.000000000Z",
                    "2026-11-21T14:30:00Z",
                    "2026-11-21T14:30:01Z",
                    "2026-11-21T14:30:02.000000000Z"
            );

            // 3. SQLite strftime('%Y-%m-%dT%H:%M:%fZ') limitation:
            // Demonstrates that SQLite %f normalizes to millisecond precision, but loses nanosecond precision
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT completed_at, strftime('%Y-%m-%dT%H:%M:%fZ', completed_at) FROM typing_sessions WHERE id IN ('ID_FIXED_00_NANO', 'ID_LEGACY_00_SEC')")) {
                while (rs.next()) {
                    String raw = rs.getString(1);
                    String strftimeVal = rs.getString(2);
                    // Both 14:30:00Z and 14:30:00.000000001Z normalize to the exact same millisecond string '2026-11-21T14:30:00.000Z'
                    assertThat(strftimeVal).isEqualTo("2026-11-21T14:30:00.000Z");
                }
            }

            // 4. Java In-Memory Sorting Resolution:
            // Proves that parsing strings into java.time.Instant preserves 100% exact nanosecond chronological order
            List<Instant> javaSorted = rawAsc.stream()
                    .map(converter::convertToEntityAttribute)
                    .sorted()
                    .toList();

            // The legacy second (nano = 0) is chronologically the earliest instant in that second
            assertThat(javaSorted.get(0)).isEqualTo(Instant.parse("2026-11-21T14:30:00Z"));
            assertThat(javaSorted.get(1)).isEqualTo(Instant.parse("2026-11-21T14:30:00.000000001Z"));
            assertThat(javaSorted.get(javaSorted.size() - 1)).isEqualTo(Instant.parse("2026-11-21T14:30:00.999999999Z"));
        }
    }

    @Test
    @DisplayName("Work Item A (Range Queries): Verifies inclusive, exclusive, sub-second, and midnight boundary behavior")
    void testSqliteRangeQueryBehaviors() throws Exception {
        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {

            // 1. Inclusive whole-second range across multiple seconds
            List<String> rangeMultiSec = queryRange(conn, "2026-11-21T14:29:58.000000000Z", "2026-11-21T14:30:03.000000000Z", true);
            assertThat(rangeMultiSec).hasSize(11); // 9 within 14:30:00 + 1 prior + 1 next

            // 2. Midnight / Date boundary crossing (2026-11-21 to 2026-11-22)
            List<String> rangeMidnight = queryRange(conn, "2026-11-21T23:59:58.000000000Z", "2026-11-22T00:00:02.000000000Z", true);
            assertThat(rangeMidnight).hasSize(4);
            assertThat(rangeMidnight).contains(
                    "2026-11-21T23:59:59.999999999Z",
                    "2026-11-22T00:00:00Z",
                    "2026-11-22T00:00:00.000000000Z",
                    "2026-11-22T00:00:00.000000001Z"
            );

            // 3. Inclusive vs Exclusive boundaries at millisecond level
            // Inclusive >= 2026-11-21T14:30:00.050000000Z
            List<String> inclusiveMilli = queryRange(conn, "2026-11-21T14:30:00.050000000Z", "2026-11-21T14:30:00.999999999Z", true);
            assertThat(inclusiveMilli).contains("2026-11-21T14:30:00.050000000Z");

            // Exclusive > 2026-11-21T14:30:00.050000000Z
            List<String> exclusiveMilli = queryRange(conn, "2026-11-21T14:30:00.050000000Z", "2026-11-21T14:30:00.999999999Z", false);
            assertThat(exclusiveMilli).doesNotContain("2026-11-21T14:30:00.050000000Z");

            // 4. Nanosecond boundary query
            List<String> nanoBound = queryRange(conn, "2026-11-21T14:30:00.000000001Z", "2026-11-21T14:30:00.000000001Z", true);
            assertThat(nanoBound).containsExactly("2026-11-21T14:30:00.000000001Z");
        }
    }

    private List<String> queryRange(Connection conn, String lower, String upper, boolean inclusive) throws Exception {
        String opLower = inclusive ? ">=" : ">";
        String opUpper = inclusive ? "<=" : "<";
        String sql = "SELECT completed_at FROM typing_sessions WHERE completed_at " + opLower + " ? AND completed_at " + opUpper + " ?";
        List<String> results = new ArrayList<>();
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, lower);
            stmt.setString(2, upper);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    results.add(rs.getString(1));
                }
            }
        }
        return results;
    }

    @Test
    @DisplayName("Work Item A (Application Behavior): Verifies TypingSessionService in-memory sort preserves nanosecond chronology")
    void testApplicationServicePreservesExactChronology() {
        // Clear repository and insert mixed dataset via Spring Data / JPA
        typingSessionRepository.deleteAll();

        List<TypingSessionEntity> testEntities = List.of(
                new TypingSessionEntity(UUID.randomUUID(), 70.0, 65.0, 95.0, 1, 300, 285, 60.0, "p", Instant.parse("2026-11-21T14:30:00Z")),
                new TypingSessionEntity(UUID.randomUUID(), 71.0, 66.0, 96.0, 0, 305, 290, 60.0, "p", Instant.parse("2026-11-21T14:30:00.000000001Z")),
                new TypingSessionEntity(UUID.randomUUID(), 72.0, 67.0, 97.0, 0, 310, 295, 60.0, "p", Instant.parse("2026-11-21T14:30:00.050000000Z")),
                new TypingSessionEntity(UUID.randomUUID(), 73.0, 68.0, 98.0, 0, 315, 300, 60.0, "p", Instant.parse("2026-11-21T14:30:00.999999999Z")),
                new TypingSessionEntity(UUID.randomUUID(), 74.0, 69.0, 99.0, 0, 320, 305, 60.0, "p", Instant.parse("2026-11-21T14:30:01Z"))
        );
        typingSessionRepository.saveAll(testEntities);

        // Fetch via service with sort=completedAt,desc
        PagedResponse<TypingSessionResponse> pagedDesc = typingSessionService.getRecentSessions(0, 10, "completedAt,desc");
        List<Instant> descTimestamps = pagedDesc.items().stream()
                .map(TypingSessionResponse::completedAt)
                .toList();

        // Must be strictly descending by Instant
        List<Instant> expectedDesc = new ArrayList<>(descTimestamps);
        expectedDesc.sort(Comparator.reverseOrder());
        assertThat(descTimestamps).isEqualTo(expectedDesc);

        // Fetch via service with sort=completedAt,asc
        PagedResponse<TypingSessionResponse> pagedAsc = typingSessionService.getRecentSessions(0, 10, "completedAt,asc");
        List<Instant> ascTimestamps = pagedAsc.items().stream()
                .map(TypingSessionResponse::completedAt)
                .toList();

        // Must be strictly ascending by Instant
        List<Instant> expectedAsc = new ArrayList<>(ascTimestamps);
        expectedAsc.sort(Comparator.naturalOrder());
        assertThat(ascTimestamps).isEqualTo(expectedAsc);
    }

    private void insertRawSessionToSpringDb(String id, double netWpm, String completedAt) throws Exception {
        String sql = """
            INSERT INTO typing_sessions (
                id, gross_wpm, net_wpm, accuracy, total_errors, raw_characters,
                correct_characters, duration_seconds, passage, completed_at,
                session_mode, test_duration_target, is_official_benchmark, xp_earned
            ) VALUES (?, ?, ?, 95.0, 1, 300, 285, 60.0, 'test passage', ?, 'TYPING_TEST', 60, 1, 30)
            """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, id);
            stmt.setDouble(2, netWpm + 5.0);
            stmt.setDouble(3, netWpm);
            stmt.setString(4, completedAt);
            stmt.executeUpdate();
        }
    }

    @Test
    @DisplayName("Work Item A (Multi-Page Pagination): Verifies global chronological ordering, page membership, deduplication, and completeness across pages")
    void testMultiPagePaginationGlobalChronologicalOrderingAndDeduplication() throws Exception {
        // 1. Clean Spring database
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.executeUpdate("DELETE FROM key_telemetry");
            stmt.executeUpdate("DELETE FROM user_reward_ledger");
            stmt.executeUpdate("DELETE FROM typing_sessions");
        }

        // 2. Define 15 UUIDs with deterministic ordering
        String id01 = "00000000-0000-0000-0000-000000000001"; // 14:28:00Z (legacy whole-second)
        String id02 = "00000000-0000-0000-0000-000000000002"; // 14:29:00.000000000Z (fixed 9-decimal)
        String id03 = "00000000-0000-0000-0000-000000000003"; // 14:29:59.000000000Z (fixed 9-decimal)
        String id04 = "00000000-0000-0000-0000-000000000004"; // 14:30:00Z (legacy whole-second: 0ns)
        String id05 = "00000000-0000-0000-0000-000000000005"; // 14:30:00.000000001Z (fixed 1ns)
        String id06 = "00000000-0000-0000-0000-000000000006"; // 14:30:00.050Z (legacy 50ms)
        String id07 = "00000000-0000-0000-0000-000000000007"; // 14:30:00.050000000Z (fixed 50ms - identical instant to id06!)
        String id08 = "00000000-0000-0000-0000-000000000008"; // 14:30:00.100000000Z (fixed 100ms)
        String id09 = "00000000-0000-0000-0000-000000000009"; // 14:30:00.500000000Z (fixed 500ms)
        String id10 = "00000000-0000-0000-0000-000000000010"; // 14:30:00.999999999Z (fixed 999.999999ms)
        String id11 = "00000000-0000-0000-0000-000000000011"; // 14:30:01Z (legacy whole-second)
        String id12 = "00000000-0000-0000-0000-000000000012"; // 14:30:01.500000000Z (fixed 500ms)
        String id13 = "00000000-0000-0000-0000-000000000013"; // 14:30:02Z (legacy whole-second)
        String id14 = "00000000-0000-0000-0000-000000000014"; // 14:31:00.000000000Z (fixed 9-decimal)
        String id15 = "00000000-0000-0000-0000-000000000015"; // 14:32:00Z (legacy whole-second)

        // 3. Insert in intentionally scrambled order to verify independent sorting
        insertRawSessionToSpringDb(id04, 46.0, "2026-11-21T14:30:00Z");
        insertRawSessionToSpringDb(id10, 58.0, "2026-11-21T14:30:00.999999999Z");
        insertRawSessionToSpringDb(id01, 40.0, "2026-11-21T14:28:00Z");
        insertRawSessionToSpringDb(id15, 70.0, "2026-11-21T14:32:00Z");
        insertRawSessionToSpringDb(id07, 52.0, "2026-11-21T14:30:00.050000000Z");
        insertRawSessionToSpringDb(id12, 62.0, "2026-11-21T14:30:01.500000000Z");
        insertRawSessionToSpringDb(id02, 42.0, "2026-11-21T14:29:00.000000000Z");
        insertRawSessionToSpringDb(id06, 50.0, "2026-11-21T14:30:00.050Z");
        insertRawSessionToSpringDb(id14, 66.0, "2026-11-21T14:31:00.000000000Z");
        insertRawSessionToSpringDb(id08, 54.0, "2026-11-21T14:30:00.100000000Z");
        insertRawSessionToSpringDb(id03, 44.0, "2026-11-21T14:29:59.000000000Z");
        insertRawSessionToSpringDb(id13, 64.0, "2026-11-21T14:30:02Z");
        insertRawSessionToSpringDb(id05, 48.0, "2026-11-21T14:30:00.000000001Z");
        insertRawSessionToSpringDb(id11, 60.0, "2026-11-21T14:30:01Z");
        insertRawSessionToSpringDb(id09, 56.0, "2026-11-21T14:30:00.500000000Z");

        // 4. Verify Page 0 (Globally newest 5 records, descending)
        PagedResponse<TypingSessionResponse> page0 = typingSessionService.getRecentSessions(0, 5, "completedAt,desc");
        assertThat(page0.page()).isEqualTo(0);
        assertThat(page0.size()).isEqualTo(5);
        assertThat(page0.totalItems()).isEqualTo(15);
        assertThat(page0.totalPages()).isEqualTo(3);
        assertThat(page0.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id15, id14, id13, id12, id11);

        // 5. Verify Page 1 (Next 5 records, descending)
        PagedResponse<TypingSessionResponse> page1 = typingSessionService.getRecentSessions(1, 5, "completedAt,desc");
        assertThat(page1.page()).isEqualTo(1);
        assertThat(page1.size()).isEqualTo(5);
        assertThat(page1.totalItems()).isEqualTo(15);
        assertThat(page1.totalPages()).isEqualTo(3);
        // Equal instant (50ms) tie-breaker: id07 > id06, so id07 precedes id06 in DESC sort
        assertThat(page1.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id10, id09, id08, id07, id06);

        // 6. Verify Page 2 (Final 5 records, descending)
        PagedResponse<TypingSessionResponse> page2 = typingSessionService.getRecentSessions(2, 5, "completedAt,desc");
        assertThat(page2.page()).isEqualTo(2);
        assertThat(page2.size()).isEqualTo(5);
        assertThat(page2.totalItems()).isEqualTo(15);
        assertThat(page2.totalPages()).isEqualTo(3);
        // id04 is legacy whole-second (0ns), strictly older than id05 (1ns)
        assertThat(page2.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id05, id04, id03, id02, id01);

        // 7. Verify zero duplicates and zero missing records across all pages
        Set<String> seenIds = new HashSet<>();
        int accumulatedCount = 0;
        for (int p = 0; p < 3; p++) {
            PagedResponse<TypingSessionResponse> page = typingSessionService.getRecentSessions(p, 5, "completedAt,desc");
            for (TypingSessionResponse item : page.items()) {
                boolean added = seenIds.add(item.id());
                assertThat(added).as("Duplicate session detected across pages: " + item.id()).isTrue();
                accumulatedCount++;
            }
        }
        assertThat(accumulatedCount).isEqualTo(15);
        assertThat(seenIds).hasSize(15);

        // 8. Verify out of bounds page handling
        PagedResponse<TypingSessionResponse> page3 = typingSessionService.getRecentSessions(3, 5, "completedAt,desc");
        assertThat(page3.items()).isEmpty();
        assertThat(page3.totalItems()).isEqualTo(15);
        assertThat(page3.totalPages()).isEqualTo(3);

        // 9. Verify ascending sort pagination and tie-breaker
        PagedResponse<TypingSessionResponse> ascPage0 = typingSessionService.getRecentSessions(0, 5, "completedAt,asc");
        assertThat(ascPage0.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id01, id02, id03, id04, id05);

        PagedResponse<TypingSessionResponse> ascPage1 = typingSessionService.getRecentSessions(1, 5, "completedAt,asc");
        // In ASC sort, tie-breaker id06 < id07, so id06 precedes id07
        assertThat(ascPage1.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id06, id07, id08, id09, id10);

        PagedResponse<TypingSessionResponse> ascPage2 = typingSessionService.getRecentSessions(2, 5, "completedAt,asc");
        assertThat(ascPage2.items().stream().map(TypingSessionResponse::id).toList())
                .containsExactly(id11, id12, id13, id14, id15);
    }

    @Test
    @DisplayName("Work Item A (Dashboard Selection): Verifies dashboard recent5, trailing15, trailing30, and currentSessionWpm selection")
    void testDashboardRecentSessionsGlobalOrderingAndTrendConsistency() throws Exception {
        // 1. Clean Spring database
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.executeUpdate("DELETE FROM key_telemetry");
            stmt.executeUpdate("DELETE FROM user_reward_ledger");
            stmt.executeUpdate("DELETE FROM typing_sessions");
        }

        // 2. Define 15 UUIDs matching previous test
        String id01 = "00000000-0000-0000-0000-000000000001";
        String id02 = "00000000-0000-0000-0000-000000000002";
        String id03 = "00000000-0000-0000-0000-000000000003";
        String id04 = "00000000-0000-0000-0000-000000000004";
        String id05 = "00000000-0000-0000-0000-000000000005";
        String id06 = "00000000-0000-0000-0000-000000000006";
        String id07 = "00000000-0000-0000-0000-000000000007";
        String id08 = "00000000-0000-0000-0000-000000000008";
        String id09 = "00000000-0000-0000-0000-000000000009";
        String id10 = "00000000-0000-0000-0000-000000000010";
        String id11 = "00000000-0000-0000-0000-000000000011";
        String id12 = "00000000-0000-0000-0000-000000000012";
        String id13 = "00000000-0000-0000-0000-000000000013";
        String id14 = "00000000-0000-0000-0000-000000000014";
        String id15 = "00000000-0000-0000-0000-000000000015";

        insertRawSessionToSpringDb(id04, 46.0, "2026-11-21T14:30:00Z");
        insertRawSessionToSpringDb(id10, 58.0, "2026-11-21T14:30:00.999999999Z");
        insertRawSessionToSpringDb(id01, 40.0, "2026-11-21T14:28:00Z");
        insertRawSessionToSpringDb(id15, 70.0, "2026-11-21T14:32:00Z");
        insertRawSessionToSpringDb(id07, 52.0, "2026-11-21T14:30:00.050000000Z");
        insertRawSessionToSpringDb(id12, 62.0, "2026-11-21T14:30:01.500000000Z");
        insertRawSessionToSpringDb(id02, 42.0, "2026-11-21T14:29:00.000000000Z");
        insertRawSessionToSpringDb(id06, 50.0, "2026-11-21T14:30:00.050Z");
        insertRawSessionToSpringDb(id14, 66.0, "2026-11-21T14:31:00.000000000Z");
        insertRawSessionToSpringDb(id08, 54.0, "2026-11-21T14:30:00.100000000Z");
        insertRawSessionToSpringDb(id03, 44.0, "2026-11-21T14:29:59.000000000Z");
        insertRawSessionToSpringDb(id13, 64.0, "2026-11-21T14:30:02Z");
        insertRawSessionToSpringDb(id05, 48.0, "2026-11-21T14:30:00.000000001Z");
        insertRawSessionToSpringDb(id11, 60.0, "2026-11-21T14:30:01Z");
        insertRawSessionToSpringDb(id09, 56.0, "2026-11-21T14:30:00.500000000Z");

        // 3. Request dashboard summary
        DashboardSummaryResponse dashboard = dashboardService.getDashboardSummary(ZoneId.of("UTC"));

        // 4. Verify recent5 returns the globally newest 5 records
        List<String> recent5Ids = dashboard.recentSessions().stream()
                .map(RecentSessionSummaryDto::id)
                .toList();
        assertThat(recent5Ids).containsExactly(id15, id14, id13, id12, id11);

        // 5. Verify wpmTrend returns trailing 15 in ascending chronological order (from oldest to newest)
        List<String> trendIds = dashboard.wpmTrend().stream()
                .map(WpmTrendPointDto::sessionId)
                .toList();
        assertThat(trendIds).containsExactly(
                id01, id02, id03, id04, id05, id06, id07, id08, id09, id10, id11, id12, id13, id14, id15
        );

        // 6. Verify primary metrics currentSessionWpm reflects newest session (id15 netWpm = 70.0)
        assertThat(dashboard.primaryMetrics().currentSessionWpm()).isEqualTo(70.0);
    }
}
