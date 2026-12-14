package com.typingtrainer.features;

import com.typingtrainer.achievements.dto.AchievementDtos.AchievementsResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.AnalyticsOverviewResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.TrendsResponse;
import com.typingtrainer.analytics.dto.AnalyticsDtos.WeakKeysResponse;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse;
import com.typingtrainer.developer.dto.DeveloperDtos.CreateDeveloperSnippetRequest;
import com.typingtrainer.developer.dto.DeveloperDtos.DeveloperSnippetDto;
import com.typingtrainer.exercises.dto.ExerciseDtos.CreateExerciseRequest;
import com.typingtrainer.exercises.dto.ExerciseDtos.ExerciseDto;
import com.typingtrainer.games.dto.GameDtos.GameScoreDto;
import com.typingtrainer.games.dto.GameDtos.GameScoreRequest;
import com.typingtrainer.learning.dto.LessonDetailResponse;
import com.typingtrainer.profile.dto.ProfileDto;
import com.typingtrainer.profile.dto.ProfileUpdateRequest;
import com.typingtrainer.settings.dto.AppSettingsDto;
import com.typingtrainer.settings.dto.DatabaseBackupResponse;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class V4ToV5MigrationAndFeaturesIntegrationTest {

    @TempDir
    static Path tempDbDir;

    @DynamicPropertySource
    static void registerSqliteProperties(DynamicPropertyRegistry registry) {
        Path dbFile = tempDbDir.resolve("features-v5-it.db");
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + dbFile.toAbsolutePath());
    }

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    @DisplayName("Populated V1-V4 database upgrades cleanly to V5 preserving all existing data")
    void existingV4DatabaseUpgradesCleanlyToV5(@TempDir Path dir) throws Exception {
        String jdbcUrl = "jdbc:sqlite:" + dir.resolve("v4-to-v5.db").toAbsolutePath();

        Flyway flywayV4 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .target("4")
                .load();
        assertThat(flywayV4.migrate().migrationsExecuted).isEqualTo(4);

        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            stmt.executeUpdate("INSERT INTO user_settings (key, value) VALUES ('daily_practice_goal_minutes', '35');");
        }

        Flyway flywayV5 = Flyway.configure()
                .dataSource(jdbcUrl, null, null)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .load();
        var upgrade = flywayV5.migrate();
        assertThat(upgrade.migrationsExecuted).isEqualTo(1);
        assertThat(flywayV5.info().current().getVersion().getVersion()).isEqualTo("5");

        try (Connection conn = DriverManager.getConnection(jdbcUrl);
             Statement stmt = conn.createStatement()) {
            List<String> tables = new ArrayList<>();
            try (ResultSet rs = stmt.executeQuery("SELECT name FROM sqlite_master WHERE type='table';")) {
                while (rs.next()) {
                    tables.add(rs.getString("name"));
                }
            }
            assertThat(tables).contains(
                    "user_achievements",
                    "custom_exercises",
                    "developer_snippets",
                    "game_high_scores",
                    "user_settings"
            );

            try (ResultSet rs = stmt.executeQuery("SELECT value FROM user_settings WHERE key='daily_practice_goal_minutes';")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getString("value")).isEqualTo("35");
            }
        }
    }

    @Test
    @DisplayName("GAP-11: Profile, Settings, Daily Goal persistence, and SQLite backup succeed end-to-end")
    void settingsProfileAndBackupPersistAcrossRequests() {
        ResponseEntity<ProfileDto> updatedProfile = restTemplate.exchange(
                "/api/v1/profile",
                HttpMethod.PUT,
                new HttpEntity<>(new ProfileUpdateRequest("  Lead Typist  ")),
                ProfileDto.class
        );
        assertThat(updatedProfile.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updatedProfile.getBody().displayName()).isEqualTo("Lead Typist");

        ResponseEntity<AppSettingsDto> updatedSettings = restTemplate.exchange(
                "/api/v1/settings",
                HttpMethod.PUT,
                new HttpEntity<>(new AppSettingsDto(
                        "LIGHT", true, true, true, 30, "DVORAK", false, "THREE_D", 45
                )),
                AppSettingsDto.class
        );
        assertThat(updatedSettings.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updatedSettings.getBody().keyboardLayout()).isEqualTo("DVORAK");
        assertThat(updatedSettings.getBody().dailyPracticeGoalMinutes()).isEqualTo(45);

        ResponseEntity<DashboardSummaryResponse> summary = restTemplate.getForEntity(
                "/api/v1/dashboard/summary",
                DashboardSummaryResponse.class
        );
        assertThat(summary.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(summary.getBody().userStatus().displayName()).isEqualTo("Lead Typist");
        assertThat(summary.getBody().dailyGoal().targetMinutes()).isEqualTo(45);

        ResponseEntity<DatabaseBackupResponse> backup = restTemplate.postForEntity(
                "/api/v1/settings/backup",
                HttpEntity.EMPTY,
                DatabaseBackupResponse.class
        );
        assertThat(backup.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(backup.getBody().fileName()).startsWith("typing-trainer-backup-");
        assertThat(backup.getBody().sizeBytes()).isGreaterThan(0);
    }

    @Test
    @DisplayName("Analytics, Achievements, Exercises, Developer snippets, Game scores, and Module 4 stages operate cleanly")
    void endToEndFeatureApisOperateAgainstSqlite() {
        // 1. Persist a qualifying typing session with key telemetry
        String sessionId = UUID.randomUUID().toString();
        TypingSessionSubmissionRequest sessionReq = new TypingSessionSubmissionRequest(
                sessionId,
                84.0,
                82.0,
                98.5,
                2,
                250,
                246,
                60.0,
                "Accuracy builds sustainable typing speed in every session.",
                "TYPING_TEST",
                60,
                "STANDARD",
                0,
                0.0,
                List.of(new KeyTelemetryDto("q", 25, 4, 3000)),
                false
        );
        ResponseEntity<TypingSessionResponse> createdSession = restTemplate.postForEntity(
                "/api/v1/sessions", sessionReq, TypingSessionResponse.class
        );
        assertThat(createdSession.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        // 2. Analytics endpoints reflect persisted telemetry & session
        ResponseEntity<AnalyticsOverviewResponse> overview = restTemplate.getForEntity(
                "/api/v1/analytics/overview?period=ALL_TIME", AnalyticsOverviewResponse.class
        );
        assertThat(overview.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(overview.getBody().totalSessions()).isGreaterThanOrEqualTo(1);

        ResponseEntity<TrendsResponse> trends = restTemplate.getForEntity(
                "/api/v1/analytics/trends?groupBy=DAY", TrendsResponse.class
        );
        assertThat(trends.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(trends.getBody().items()).isNotEmpty();

        ResponseEntity<WeakKeysResponse> weakKeys = restTemplate.getForEntity(
                "/api/v1/analytics/weak-keys?minimumAttempts=20", WeakKeysResponse.class
        );
        assertThat(weakKeys.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(weakKeys.getBody().items()).anyMatch(k -> "q".equals(k.key()) && k.attempts() >= 25);

        // 3. Achievements evaluate deterministically from SQLite
        ResponseEntity<AchievementsResponse> achievements = restTemplate.getForEntity(
                "/api/v1/achievements", AchievementsResponse.class
        );
        assertThat(achievements.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(achievements.getBody().items())
                .anyMatch(a -> "first-session".equals(a.id()) && a.unlocked())
                .anyMatch(a -> "speed-80".equals(a.id()) && a.unlocked());

        // 4. Custom exercises create + conflict protection on bundled exercise delete
        ResponseEntity<ExerciseDto> customEx = restTemplate.postForEntity(
                "/api/v1/exercises",
                new CreateExerciseRequest("Custom Warmup", "CUSTOM", "INTERMEDIATE", "quick brown fox practice drill passage", "en", List.of("custom")),
                ExerciseDto.class
        );
        assertThat(customEx.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<Void> bundledDelete = restTemplate.exchange(
                "/api/v1/exercises/punctuation-01", HttpMethod.DELETE, new HttpEntity<>(new HttpHeaders()), Void.class
        );
        assertThat(bundledDelete.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        ResponseEntity<Void> customDelete = restTemplate.exchange(
                "/api/v1/exercises/" + customEx.getBody().id(), HttpMethod.DELETE, HttpEntity.EMPTY, Void.class
        );
        assertThat(customDelete.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);

        // 5. Developer snippet create & Game high score submission
        ResponseEntity<DeveloperSnippetDto> snippet = restTemplate.postForEntity(
                "/api/v1/developer/snippets",
                new CreateDeveloperSnippetRequest("Sample Rust", "rust", "fn main() { println!(\"ok\"); }"),
                DeveloperSnippetDto.class
        );
        assertThat(snippet.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<GameScoreDto> gameScore = restTemplate.postForEntity(
                "/api/v1/games/scores",
                new GameScoreRequest("meteor-descent", 1450, 72.0, 96.5),
                GameScoreDto.class
        );
        assertThat(gameScore.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(gameScore.getBody().score()).isEqualTo(1450);

        // 6. Module 4 lesson detail exposes 5 M4-PO-02 Option C stages & CUR-03-BUNDLE-1 layoutId
        ResponseEntity<LessonDetailResponse> mod4Lesson = restTemplate.getForEntity(
                "/api/v1/learning/lessons/MOD4_LES25", LessonDetailResponse.class
        );
        assertThat(mod4Lesson.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(mod4Lesson.getBody().layoutId()).isEqualTo("CUR-03-BUNDLE-1");
        assertThat(mod4Lesson.getBody().stages()).hasSize(5);

        // 7. Bundled developer list readable
        ResponseEntity<List<DeveloperSnippetDto>> snippets = restTemplate.exchange(
                "/api/v1/developer/snippets",
                HttpMethod.GET,
                HttpEntity.EMPTY,
                new ParameterizedTypeReference<>() {}
        );
        assertThat(snippets.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(snippets.getBody().size()).isGreaterThanOrEqualTo(6);
    }
}
