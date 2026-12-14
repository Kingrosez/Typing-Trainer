package com.typingtrainer.config;

import com.typingtrainer.common.converter.InstantStringConverter;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class SqliteMixedTimestampOrderingIntegrationTest {

    @TempDir
    Path tempDir;

    private String jdbcUrl;
    private final InstantStringConverter converter = new InstantStringConverter();

    @BeforeEach
    void setUp() {
        Path dbPath = tempDir.resolve("mixed-timestamps.db");
        jdbcUrl = "jdbc:sqlite:" + dbPath.toAbsolutePath();

        FlywayConfig config = new FlywayConfig();
        ReflectionTestUtils.setField(config, "jdbcUrl", jdbcUrl);
        Flyway flyway = config.flyway();
        flyway.migrate();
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

    @Test
    @DisplayName("REV-13: Verifies SQLite text ORDER BY behavior with mixed legacy and fixed-9-decimal timestamps")
    void testMixedTimestampOrderingInSqlite() throws Exception {
        try (Connection conn = DriverManager.getConnection(jdbcUrl)) {
            // Insert mixed timestamps:
            // 1. T_PREV (1 second earlier)
            insertRawSession(conn, UUID.randomUUID().toString(), "2026-11-21T14:29:59.000000000Z");
            // 2. T_LEGACY_SEC (Legacy whole second, 20 chars)
            insertRawSession(conn, "ID_LEGACY_SEC", "2026-11-21T14:30:00Z");
            // 3. T_FIXED_SEC (Fixed whole second, 30 chars)
            insertRawSession(conn, "ID_FIXED_SEC", "2026-11-21T14:30:00.000000000Z");
            // 4. T_LEGACY_MS (Legacy millisecond, 24 chars)
            insertRawSession(conn, "ID_LEGACY_MS", "2026-11-21T14:30:00.050Z");
            // 5. T_FIXED_MS (Fixed millisecond, 30 chars)
            insertRawSession(conn, "ID_FIXED_MS", "2026-11-21T14:30:00.050000000Z");
            // 6. T_LEGACY_US (Legacy microsecond, 27 chars)
            insertRawSession(conn, "ID_LEGACY_US", "2026-11-21T14:30:00.123456Z");
            // 7. T_FIXED_US (Fixed microsecond, 30 chars)
            insertRawSession(conn, "ID_FIXED_US", "2026-11-21T14:30:00.123456000Z");
            // 8. T_NANO (Nanosecond, 30 chars)
            insertRawSession(conn, "ID_NANO", "2026-11-21T14:30:00.123456789Z");
            // 9. T_NEXT (1 second later)
            insertRawSession(conn, UUID.randomUUID().toString(), "2026-11-21T14:30:01.000000000Z");

            // Query 1: Standard ORDER BY completed_at ASC
            List<String> rawSorted = new ArrayList<>();
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT completed_at FROM typing_sessions ORDER BY completed_at ASC")) {
                while (rs.next()) {
                    rawSorted.add(rs.getString(1));
                }
            }

            // A. Inter-second ordering is 100% correct across all formats
            assertThat(rawSorted.get(0)).isEqualTo("2026-11-21T14:29:59.000000000Z");
            assertThat(rawSorted.get(rawSorted.size() - 1)).isEqualTo("2026-11-21T14:30:01.000000000Z");

            // B. Demonstrating exact intra-second ASCII collation anomaly:
            // In ASCII, '.' (46) < 'Z' (90), so fixed strings with '.' sort before legacy strings with 'Z'
            // Thus, '2026-11-21T14:30:00Z' sorts after all '2026-11-21T14:30:00.xxxxxxxxxZ' strings in raw SQL.
            int indexLegacySec = rawSorted.indexOf("2026-11-21T14:30:00Z");
            int indexNano = rawSorted.indexOf("2026-11-21T14:30:00.123456789Z");
            assertThat(indexLegacySec).isGreaterThan(indexNano);

            // Query 2: Range query across multi-second / daily boundaries (the primary production access pattern)
            List<String> rangeResults = new ArrayList<>();
            try (PreparedStatement stmt = conn.prepareStatement(
                    "SELECT completed_at FROM typing_sessions WHERE completed_at >= ? AND completed_at <= ? ORDER BY completed_at ASC")) {
                stmt.setString(1, "2026-11-21T14:29:58.000000000Z");
                stmt.setString(2, "2026-11-21T14:30:02.000000000Z");
                try (ResultSet rs = stmt.executeQuery()) {
                    while (rs.next()) {
                        rangeResults.add(rs.getString(1));
                    }
                }
            }
            assertThat(rangeResults).hasSize(9); // All 9 mixed records correctly included in the range

            // Query 3: Using SQLite built-in date normalization strftime('%Y-%m-%dT%H:%M:%fZ', completed_at)
            // Proves that SQLite native function normalizes mixed formats to millisecond precision without schema migrations
            List<String> normalizedSorted = new ArrayList<>();
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(
                         "SELECT completed_at FROM typing_sessions ORDER BY strftime('%Y-%m-%dT%H:%M:%fZ', completed_at) ASC, completed_at ASC")) {
                while (rs.next()) {
                    normalizedSorted.add(rs.getString(1));
                }
            }
            // Under SQLite strftime normalization, legacy '2026-11-21T14:30:00Z' normalizes to '...:00.000Z'
            // and correctly sorts at the start of second 14:30:00, before 14:30:00.050Z and 14:30:00.123456Z!
            int normIndexLegacySec = normalizedSorted.indexOf("2026-11-21T14:30:00Z");
            int normIndexNano = normalizedSorted.indexOf("2026-11-21T14:30:00.123456789Z");
            assertThat(normIndexLegacySec).isLessThan(normIndexNano);
        }
    }

    @Test
    @DisplayName("REV-13: Verifies InstantStringConverter parses all legacy and newly formatted timestamps")
    void testConverterParsesAllMixedFormats() {
        List<String> mixed = List.of(
                "2026-11-21T14:30:00Z",
                "2026-11-21T14:30:00.050Z",
                "2026-11-21T14:30:00.123456Z",
                "2026-11-21T14:30:00.123456789Z",
                "2026-11-21T14:30:00.000000000Z",
                "2026-11-21T14:30:00.050000000Z",
                "2026-11-21T14:30:00.123456000Z"
        );

        for (String ts : mixed) {
            Instant parsed = converter.convertToEntityAttribute(ts);
            assertThat(parsed).isNotNull();
            // Re-formatting produces deterministic 30-char fixed 9-decimal UTC string
            String converted = converter.convertToDatabaseColumn(parsed);
            assertThat(converted).hasSize(30).endsWith("Z");
        }
    }
}
