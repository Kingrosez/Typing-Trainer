package com.typingtrainer.typing.controller;

import com.typingtrainer.common.response.PagedResponse;
import com.typingtrainer.typing.dto.SessionSubmissionOutcome;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.service.TypingSessionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TypingSessionController.class)
class TypingSessionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TypingSessionService typingSessionService;

    @Test
    void getRecentSessions_returnsPagedResponse() throws Exception {
        TypingSessionResponse session = new TypingSessionResponse(
                UUID.randomUUID().toString(), 65.0, 60.0, 95.5,
                3, 300, 285, 60.0, "test passage", Instant.now()
        );
        PagedResponse<TypingSessionResponse> pagedResponse = new PagedResponse<>(
                List.of(session), 0, 20, 1, 1
        );

        when(typingSessionService.getRecentSessions(anyInt(), anyInt(), anyString()))
                .thenReturn(pagedResponse);

        mockMvc.perform(get("/api/v1/sessions")
                        .param("page", "0")
                        .param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void getSession_returnsSessionWhenFound() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        TypingSessionResponse session = new TypingSessionResponse(
                sessionId, 65.0, 60.0, 95.5,
                3, 300, 285, 60.0, "test passage", Instant.now()
        );

        when(typingSessionService.getSession(sessionId))
                .thenReturn(Optional.of(session));

        mockMvc.perform(get("/api/v1/sessions/{id}", sessionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sessionId))
                .andExpect(jsonPath("$.grossWpm").value(65.0));
    }

    @Test
    void getSession_returns404WhenNotFound() throws Exception {
        String sessionId = UUID.randomUUID().toString();

        when(typingSessionService.getSession(sessionId))
                .thenReturn(Optional.empty());

        mockMvc.perform(get("/api/v1/sessions/{id}", sessionId))
                .andExpect(status().isNotFound());
    }

    @Test
    void submitSession_createsNewSession() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        TypingSessionResponse response = new TypingSessionResponse(
                sessionId, 65.0, 60.0, 95.5,
                3, 300, 285, 60.0, "test passage", Instant.now()
        );

        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenReturn(new SessionSubmissionOutcome(response, true));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 65.0,
                    "netWpm": 60.0,
                    "accuracy": 95.5,
                    "totalErrors": 3,
                    "rawCharacters": 300,
                    "correctCharacters": 285,
                    "durationSeconds": 60.0,
                    "passage": "test passage"
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(sessionId));
    }

    @Test
    void submitSession_exactVerifiedReplay_returns200Ok() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        TypingSessionResponse response = new TypingSessionResponse(
                sessionId, 65.0, 60.0, 95.5,
                3, 300, 285, 60.0, "test passage", Instant.now(),
                "TYPING_TEST", 30, true
        );

        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenReturn(new SessionSubmissionOutcome(response, true))
                .thenReturn(new SessionSubmissionOutcome(response, false));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 65.0,
                    "netWpm": 60.0,
                    "accuracy": 95.5,
                    "totalErrors": 3,
                    "rawCharacters": 300,
                    "correctCharacters": 285,
                    "durationSeconds": 60.0,
                    "passage": "test passage"
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(sessionId));

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sessionId))
                .andExpect(jsonPath("$.xpEarned").value(30));
    }

    @Test
    void submitSession_rejectsInvalidRequest() throws Exception {
        String requestBody = """
                {
                    "sessionId": "",
                    "grossWpm": -1,
                    "netWpm": 60.0,
                    "accuracy": 95.5,
                    "totalErrors": 3,
                    "rawCharacters": 300,
                    "correctCharacters": 285,
                    "durationSeconds": 60.0,
                    "passage": ""
                }
                """;

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest());
    }

    @Test
    void submitSession_withValidTelemetry_returnsCreated() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        TypingSessionResponse response = new TypingSessionResponse(
                sessionId, 70.0, 65.0, 96.0,
                2, 350, 336, 60.0, "test passage", Instant.now()
        );

        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenReturn(new SessionSubmissionOutcome(response, true));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "e", "opportunities": 15, "errors": 2, "totalLatencyMs": 1200 },
                        { "keyChar": " ", "opportunities": 20, "errors": 0, "totalLatencyMs": 1500 }
                    ],
                    "telemetryOverflow": false
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(sessionId));
    }

    @Test
    void submitSession_withMoreThan100TelemetryItems_returns400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();

        StringBuilder telemetryJson = new StringBuilder("[");
        for (int i = 0; i < 101; i++) {
            if (i > 0) telemetryJson.append(",");
            telemetryJson.append(String.format("{\"keyChar\": \"k%d\", \"opportunities\": 1, \"errors\": 0, \"totalLatencyMs\": 50}", i));
        }
        telemetryJson.append("]");

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": %s
                }
                """.formatted(sessionId, telemetryJson.toString());

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Key telemetry batch cannot exceed 100 unique keys")));
    }

    @Test
    void submitSession_withErrorsExceedingOpportunities_returns400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "x", "opportunities": 2, "errors": 5, "totalLatencyMs": 300 }
                    ]
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Errors cannot exceed opportunities")));
    }

    @Test
    void submitSession_withNegativeTelemetryValues_returns400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "x", "opportunities": -1, "errors": 0, "totalLatencyMs": 100 }
                    ]
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest());
    }

    @Test
    void submitSession_withDuplicateKeyChar_returns400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenThrow(new IllegalArgumentException("Duplicate key telemetry entries detected for key: e"));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "e", "opportunities": 10, "errors": 1, "totalLatencyMs": 800 },
                        { "keyChar": "e", "opportunities": 5, "errors": 0, "totalLatencyMs": 400 }
                    ]
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Duplicate key telemetry entries detected for key: e")));
    }

    @Test
    void submitSession_withUnsupportedUnicodeKeyChar_returns400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "é", "opportunities": 10, "errors": 1, "totalLatencyMs": 800 }
                    ]
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isBadRequest());
    }

    @Test
    void submitSession_withSupportedWhitespaceAndControlKeys_returns201Created() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        TypingSessionResponse mockResponse = new TypingSessionResponse(
                sessionId, 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "test passage",
                Instant.now(), "TYPING_TEST", 30, true
        );
        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenReturn(new SessionSubmissionOutcome(mockResponse, true));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 2,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "passage": "test passage",
                    "keyTelemetry": [
                        { "keyChar": "Space", "opportunities": 15, "errors": 0, "totalLatencyMs": 800 },
                        { "keyChar": "Enter", "opportunities": 5, "errors": 0, "totalLatencyMs": 400 },
                        { "keyChar": "Tab", "opportunities": 2, "errors": 0, "totalLatencyMs": 200 }
                    ]
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(sessionId));
    }

    @Test
    void submitSession_withConflictingPayload_returns409Conflict() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenThrow(new com.typingtrainer.common.exception.ConflictException("Conflicting session submission payload for session ID: " + sessionId));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 90.0,
                    "netWpm": 85.0,
                    "accuracy": 98.0,
                    "totalErrors": 0,
                    "rawCharacters": 350,
                    "correctCharacters": 350,
                    "durationSeconds": 60.0,
                    "passage": "test passage"
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Conflicting session submission payload for session ID: " + sessionId)));
    }

    @Test
    void submitSession_malformedJsonOrInvalidFieldTypes_return400BadRequest() throws Exception {
        String sessionId = UUID.randomUUID().toString();

        // 1. Malformed JSON syntax
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ \"sessionId\": "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 2. String value supplied for numeric field ("72.0" must NOT coerce silently)
        String stringForDouble = """
                {
                    "sessionId": "%s",
                    "grossWpm": "72.0",
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 1,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0
                }
                """.formatted(sessionId);
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(stringForDouble))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 3. Decimal number supplied for integer field (testDurationTarget: 60.5)
        String floatForInt = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 1,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "testDurationTarget": 60.5
                }
                """.formatted(sessionId);
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(floatForInt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 4. Number supplied for String field (sessionMode: 123)
        String intForString = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 1,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0,
                    "sessionMode": 123
                }
                """.formatted(sessionId);
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(intForString))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 5. Missing required metric fields must not default to primitive 0/0.0
        String missingRequiredMetrics = """
                {
                    "sessionId": "%s"
                }
                """.formatted(sessionId);
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(missingRequiredMetrics))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 6. Invalid bounds: accuracy > 100, negative pauseCount, testDurationTarget = 0, durationSeconds = 0
        String outOfBounds = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 100.5,
                    "totalErrors": 1,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 0.0,
                    "testDurationTarget": 0,
                    "pauseCount": -1,
                    "cumulativePauseSeconds": -0.5
                }
                """.formatted(sessionId);
        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(outOfBounds))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void submitSession_unexpectedPersistenceError_returnsSanitized500() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        when(typingSessionService.submitSessionWithOutcome(any()))
                .thenThrow(new DataIntegrityViolationException("Unrelated FK failure in C:\\secret\\db\\typing-trainer.db"));

        String requestBody = """
                {
                    "sessionId": "%s",
                    "grossWpm": 70.0,
                    "netWpm": 65.0,
                    "accuracy": 96.0,
                    "totalErrors": 1,
                    "rawCharacters": 350,
                    "correctCharacters": 336,
                    "durationSeconds": 60.0
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("An unexpected error occurred"));
    }
}
