package com.typingtrainer.learning.controller;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.exception.ForbiddenOperationException;
import com.typingtrainer.common.exception.ResourceNotFoundException;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.UserStatusDto;
import com.typingtrainer.learning.dto.LearningProgressResponse;
import com.typingtrainer.learning.dto.LessonCompletionResponse;
import com.typingtrainer.learning.dto.LessonCompletionResponse.XpBreakdownDto;
import com.typingtrainer.learning.dto.LessonDetailResponse;
import com.typingtrainer.learning.service.LearningService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(LearningController.class)
class LearningControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LearningService learningService;

    @Test
    void getProgress_returns200() throws Exception {
        LearningProgressResponse progress = new LearningProgressResponse(
                "1.0.0", 32, 1, 3, 96, 3.1, List.of(), List.of()
        );
        when(learningService.getLearningProgress(any(ZoneId.class))).thenReturn(progress);

        mockMvc.perform(get("/api/v1/learning/progress")
                        .header("X-Timezone", "America/New_York"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.catalogVersion").value("1.0.0"))
                .andExpect(jsonPath("$.totalLessons").value(32))
                .andExpect(jsonPath("$.completedLessons").value(1));
    }

    @Test
    void getLesson_returns200WhenFoundAnd404WhenUnknown() throws Exception {
        LessonDetailResponse detail = new LessonDetailResponse(
                "1.0.0", "MOD1_LES01", 1, "MODULE_1", 1, 1, "Tactile Anchors (F & J)",
                "Desc", List.of("f", "j"), false, null, 20.0, 90.0, 95.0, 98.0,
                "ff jj", true, false, 0, 0.0, 0.0, 0, 0, 3, null, null
        );
        when(learningService.getLessonDetail(eq("MOD1_LES01"), any(ZoneId.class))).thenReturn(detail);
        when(learningService.getLessonDetail(eq("BAD_LESSON"), any(ZoneId.class)))
                .thenThrow(new ResourceNotFoundException("Unknown learning lesson ID: BAD_LESSON"));

        mockMvc.perform(get("/api/v1/learning/lessons/MOD1_LES01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessonId").value("MOD1_LES01"));

        mockMvc.perform(get("/api/v1/learning/lessons/BAD_LESSON"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void completeLesson_returns201NewAnd200Replay() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        UserStatusDto statusDto = new UserStatusDto("Typist", 1, "Novice", 57, 57, 120, 47.5, 0, 0, 0);
        XpBreakdownDto xp = new XpBreakdownDto(27, 1.2, 32, 32, true, 25, 0, 0, 0);

        LessonCompletionResponse createdResp = new LessonCompletionResponse(
                sessionId, "MOD1_LES01", "MODULE_1", 2, 2, true, true, false,
                List.of("MOD1_LES02"), 57, xp, 1, 1.0, false, statusDto
        );
        LessonCompletionResponse replayResp = new LessonCompletionResponse(
                sessionId, "MOD1_LES01", "MODULE_1", 2, 2, true, true, false,
                List.of("MOD1_LES02"), 57, xp, 1, 1.0, true, statusDto
        );

        when(learningService.completeLesson(eq("MOD1_LES01"), any(), any(ZoneId.class)))
                .thenReturn(createdResp)
                .thenReturn(replayResp);

        String body = """
                {
                  "sessionId": "%s",
                  "grossWpm": 24.0,
                  "netWpm": 22.0,
                  "accuracy": 96.5,
                  "totalErrors": 2,
                  "rawCharacters": 310,
                  "correctCharacters": 300,
                  "durationSeconds": 180.0,
                  "passage": "ff jj"
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES01/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.xpAwarded").value(57))
                .andExpect(jsonPath("$.idempotentReplay").value(false))
                .andExpect(jsonPath("$.unlockedLessonIds[0]").value("MOD1_LES02"));

        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES01/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idempotentReplay").value(true));
    }

    @Test
    void completeLesson_mapsForbiddenConflictAndValidationErrors() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        when(learningService.completeLesson(eq("MOD1_LES02"), any(), any(ZoneId.class)))
                .thenThrow(new ForbiddenOperationException("Lesson locked"));
        when(learningService.completeLesson(eq("MOD1_LES01"), any(), any(ZoneId.class)))
                .thenThrow(new ConflictException("Conflicting payload"));

        String validBody = """
                {
                  "sessionId": "%s",
                  "grossWpm": 24.0,
                  "netWpm": 22.0,
                  "accuracy": 96.5,
                  "totalErrors": 2,
                  "rawCharacters": 310,
                  "correctCharacters": 300,
                  "durationSeconds": 180.0
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES02/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES01/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                .andExpect(status().isConflict());

        String invalidBody = """
                {
                  "sessionId": "",
                  "grossWpm": -5.0,
                  "netWpm": 22.0,
                  "accuracy": 105.0,
                  "totalErrors": 0,
                  "rawCharacters": 300,
                  "correctCharacters": 300,
                  "durationSeconds": 0.0
                }
                """;
        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES01/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidBody))
                .andExpect(status().isBadRequest());
    }

    @Test
    void completeLesson_serializesOneStarCapstoneIncompletePerM4Po06() throws Exception {
        String sessionId = UUID.randomUUID().toString();
        UserStatusDto statusDto = new UserStatusDto("Typist", 1, "Novice", 57, 57, 120, 47.5, 0, 0, 0);
        XpBreakdownDto xp = new XpBreakdownDto(27, 1.0, 27, 27, true, 25, 0, 0, 0);

        LessonCompletionResponse oneStarCapstoneResp = new LessonCompletionResponse(
                sessionId, "MOD1_LES08", "MODULE_1", 1, 1, false, false, false,
                List.of(), 52, xp, 1, 1.0, false, statusDto
        );

        when(learningService.completeLesson(eq("MOD1_LES08"), any(), any(ZoneId.class)))
                .thenReturn(oneStarCapstoneResp);

        String body = """
                {
                  "sessionId": "%s",
                  "grossWpm": 25.0,
                  "netWpm": 24.0,
                  "accuracy": 92.5,
                  "totalErrors": 5,
                  "rawCharacters": 320,
                  "correctCharacters": 296,
                  "durationSeconds": 180.0,
                  "passage": "cap"
                }
                """.formatted(sessionId);

        mockMvc.perform(post("/api/v1/learning/lessons/MOD1_LES08/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.starsEarned").value(1))
                .andExpect(jsonPath("$.isPassed").value(false))
                .andExpect(jsonPath("$.capstonePassed").value(false))
                .andExpect(jsonPath("$.unlockedLessonIds").isEmpty());
    }
}
