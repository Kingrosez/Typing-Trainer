package com.typingtrainer.dashboard;

import com.typingtrainer.dashboard.dto.DashboardSummaryResponse;
import com.typingtrainer.dashboard.service.DashboardService;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.service.TypingSessionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Path;
import java.time.ZoneId;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end SQLite integration tests proving PO-253-07 Option B benchmark eligibility
 * and complete personal-best category isolation (best15sWpm vs best60sWpm / bestWpm)
 * across TypingSessionService, TypingSessionRepository, and DashboardService.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class DashboardBenchmarkSeparationIntegrationTest {

    @TempDir
    static Path tempDbDir;

    @DynamicPropertySource
    static void registerSqliteProperties(DynamicPropertyRegistry registry) {
        Path dbFile = tempDbDir.resolve("rev02-benchmark-it.db");
        registry.add("spring.datasource.url", () -> "jdbc:sqlite:" + dbFile.toAbsolutePath());
    }

    @Autowired
    private TypingSessionService typingSessionService;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    @DisplayName("PO-253-07 Option B: Sprint (best15sWpm) and Standard (best60sWpm) stay disjoint in SQLite while exclusions never qualify")
    void sprintAndStandardPersonalBestsRemainIsolatedWithApprovedExclusions() {
        // 1. Valid 15s Sprint with >2 pauses (4) and >60s paused (75.0s) @ 95.0% -> qualifies for best15sWpm ONLY
        TypingSessionResponse sprintQualifying = typingSessionService.submitSession(
                new TypingSessionSubmissionRequest(
                        UUID.randomUUID().toString(),
                        102.0, 96.4, 95.0, 2, 120, 114, 15.0,
                        "sprint qualifying passage",
                        "TYPING_TEST",
                        15,
                        "COMMON",
                        4,
                        75.0
                )
        );
        assertThat(sprintQualifying.isOfficialBenchmark()).isTrue();

        // 2. Valid 60s Standard at boundary (95.0% accuracy, 2 pauses, 60.0s paused) -> qualifies for best60sWpm ONLY
        TypingSessionResponse standardQualifying = typingSessionService.submitSession(
                new TypingSessionSubmissionRequest(
                        UUID.randomUUID().toString(),
                        76.0, 72.3, 95.0, 4, 380, 361, 60.0,
                        "standard qualifying passage",
                        "TYPING_TEST",
                        60,
                        "QUOTES",
                        2,
                        60.0
                )
        );
        assertThat(standardQualifying.isOfficialBenchmark()).isTrue();

        // 3. Faster runs that MUST NOT qualify or contaminate either category:
        //    a) 60s with 3 pauses (exceeds 60s max 2 pauses)
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 90.0, 88.0, 99.0, 1, 450, 445, 60.0, "p",
                "TYPING_TEST", 60, "COMMON", 3, 10.0
        )).isOfficialBenchmark()).isFalse();

        //    b) 60s with 60.1s paused (exceeds 60s max 60.0s paused)
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 90.0, 87.0, 99.0, 1, 450, 445, 60.0, "p",
                "TYPING_TEST", 60, "COMMON", 1, 60.1
        )).isOfficialBenchmark()).isFalse();

        //    c) 15s & 60s below 95.0% accuracy
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 130.0, 120.0, 94.9, 5, 160, 152, 15.0, "p",
                "TYPING_TEST", 15, "COMMON", 0, 0.0
        )).isOfficialBenchmark()).isFalse();
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 95.0, 89.0, 94.9, 5, 450, 427, 60.0, "p",
                "TYPING_TEST", 60, "COMMON", 0, 0.0
        )).isOfficialBenchmark()).isFalse();

        //    d) CODE, CUSTOM, RANDOM corpora across 15s & 60s
        for (int dur : new int[]{15, 60}) {
            for (String corpus : new String[]{"CODE", "CUSTOM", "RANDOM"}) {
                assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                        UUID.randomUUID().toString(), 115.0, 110.0, 99.5, 0, 200, 199, dur, "p",
                        "TYPING_TEST", dur, corpus, 0, 0.0
                )).isOfficialBenchmark()).isFalse();
            }
        }

        //    e) LEARNING_MODE & DEVELOPER_MODE across 15s & 60s
        for (int dur : new int[]{15, 60}) {
            for (String mode : new String[]{"LEARNING_MODE", "DEVELOPER_MODE"}) {
                assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                        UUID.randomUUID().toString(), 115.0, 112.0, 99.5, 0, 200, 199, dur, "p",
                        mode, dur, "COMMON", 0, 0.0
                )).isOfficialBenchmark()).isFalse();
            }
        }

        //    f) OBS-REV02-03: Blank/whitespace corpusType & sessionMode + insufficient actual duration across 15s & 60s
        for (String blankVal : new String[]{"", "   "}) {
            assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                    UUID.randomUUID().toString(), 125.0, 120.0, 99.5, 0, 200, 199, 15.0, "p",
                    "TYPING_TEST", 15, blankVal, 0, 0.0
            )).isOfficialBenchmark()).isFalse();
            assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                    UUID.randomUUID().toString(), 125.0, 120.0, 99.5, 0, 200, 199, 60.0, "p",
                    blankVal, 60, "STANDARD", 0, 0.0
            )).isOfficialBenchmark()).isFalse();
        }
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 140.0, 135.0, 99.5, 0, 200, 199, 13.9, "p",
                "TYPING_TEST", 15, "COMMON", 0, 0.0
        )).isOfficialBenchmark()).isFalse();
        assertThat(typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 140.0, 135.0, 99.5, 0, 200, 199, 58.9, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        )).isOfficialBenchmark()).isFalse();

        //    g) Boundary actual durations (14.0s Sprint, 59.0s Standard with omitted optional fields) qualify in SQLite
        TypingSessionResponse boundarySprint = typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 101.0, 96.4, 96.0, 1, 150, 144, 14.0, "p",
                "TYPING_TEST", 15, "COMMON", 0, 0.0
        ));
        assertThat(boundarySprint.isOfficialBenchmark()).isTrue();
        TypingSessionResponse omittedDefaultsStandard = typingSessionService.submitSession(new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 75.0, 72.3, 96.0, 1, 350, 336, 59.0,
                null, null, null, null, null, null, null, null
        ));
        assertThat(omittedDefaultsStandard.isOfficialBenchmark()).isTrue();

        // 4. Verify Dashboard keeps Sprint (96.4) and Standard (72.3) strictly separated
        DashboardSummaryResponse summary = dashboardService.getDashboardSummary(ZoneId.of("UTC"));
        assertThat(summary.personalBests().best15sWpm()).isEqualTo(96.4);
        assertThat(summary.personalBests().best60sWpm()).isEqualTo(72.3);
        assertThat(summary.primaryMetrics().bestWpm()).isEqualTo(72.3);
    }

    @Test
    @DisplayName("OBS-REV02-03 REST: crafted short-duration & blank corpus/mode requests fail eligibility while omitted defaults pass cleanly")
    void restControllerEnforcesDurationAndRejectsBlanksWhilePreservingOmittedDefaults() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        // 1. Crafted Sprint with insufficient actual duration (5.0s < 14.0s) -> 201 Created, isOfficialBenchmark = false
        String craftedShortSprintJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 180.0,
                  "netWpm": 175.0,
                  "accuracy": 99.0,
                  "totalErrors": 0,
                  "rawCharacters": 150,
                  "correctCharacters": 149,
                  "durationSeconds": 5.0,
                  "passage": "crafted sprint",
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 15,
                  "corpusType": "COMMON",
                  "pauseCount": 0,
                  "cumulativePauseSeconds": 0.0
                }
                """.formatted(UUID.randomUUID());
        ResponseEntity<TypingSessionResponse> shortSprintResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(craftedShortSprintJson, headers), TypingSessionResponse.class
        );
        assertThat(shortSprintResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(shortSprintResp.getBody()).isNotNull();
        assertThat(shortSprintResp.getBody().isOfficialBenchmark()).isFalse();

        // 2. Crafted Standard with insufficient actual duration (58.4s < 59.0s) -> 201 Created, isOfficialBenchmark = false
        String craftedShortStandardJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 160.0,
                  "netWpm": 155.0,
                  "accuracy": 99.0,
                  "totalErrors": 0,
                  "rawCharacters": 400,
                  "correctCharacters": 396,
                  "durationSeconds": 58.4,
                  "passage": "crafted standard",
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 60,
                  "corpusType": "STANDARD",
                  "pauseCount": 0,
                  "cumulativePauseSeconds": 0.0
                }
                """.formatted(UUID.randomUUID());
        ResponseEntity<TypingSessionResponse> shortStdResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(craftedShortStandardJson, headers), TypingSessionResponse.class
        );
        assertThat(shortStdResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(shortStdResp.getBody()).isNotNull();
        assertThat(shortStdResp.getBody().isOfficialBenchmark()).isFalse();

        // 3. Whitespace corpusType & blank sessionMode over HTTP -> 201 Created, isOfficialBenchmark = false
        String whitespaceCorpusJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 150.0,
                  "netWpm": 145.0,
                  "accuracy": 98.0,
                  "totalErrors": 1,
                  "rawCharacters": 200,
                  "correctCharacters": 196,
                  "durationSeconds": 15.0,
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 15,
                  "corpusType": "   "
                }
                """.formatted(UUID.randomUUID());
        ResponseEntity<TypingSessionResponse> blankCorpusResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(whitespaceCorpusJson, headers), TypingSessionResponse.class
        );
        assertThat(blankCorpusResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(blankCorpusResp.getBody()).isNotNull();
        assertThat(blankCorpusResp.getBody().isOfficialBenchmark()).isFalse();

        String blankModeJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 150.0,
                  "netWpm": 145.0,
                  "accuracy": 98.0,
                  "totalErrors": 1,
                  "rawCharacters": 350,
                  "correctCharacters": 343,
                  "durationSeconds": 60.0,
                  "sessionMode": "",
                  "testDurationTarget": 60,
                  "corpusType": "STANDARD"
                }
                """.formatted(UUID.randomUUID());
        ResponseEntity<TypingSessionResponse> blankModeResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(blankModeJson, headers), TypingSessionResponse.class
        );
        assertThat(blankModeResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(blankModeResp.getBody()).isNotNull();
        assertThat(blankModeResp.getBody().isOfficialBenchmark()).isFalse();

        // 4. Omitted optional JSON fields + boundary 59.0s -> resolves defaults and qualifies cleanly (isOfficialBenchmark = true)
        String omittedOptionalsJson = """
                {
                  "sessionId": "%s",
                  "grossWpm": 74.0,
                  "netWpm": 70.0,
                  "accuracy": 96.5,
                  "totalErrors": 2,
                  "rawCharacters": 350,
                  "correctCharacters": 338,
                  "durationSeconds": 59.0
                }
                """.formatted(UUID.randomUUID());
        ResponseEntity<TypingSessionResponse> omittedResp = restTemplate.postForEntity(
                "/api/v1/sessions", new HttpEntity<>(omittedOptionalsJson, headers), TypingSessionResponse.class
        );
        assertThat(omittedResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(omittedResp.getBody()).isNotNull();
        assertThat(omittedResp.getBody().isOfficialBenchmark()).isTrue();
    }
}
