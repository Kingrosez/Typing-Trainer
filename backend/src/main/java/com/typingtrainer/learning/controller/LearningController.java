package com.typingtrainer.learning.controller;

import com.typingtrainer.learning.dto.LearningProgressResponse;
import com.typingtrainer.learning.dto.LessonCompletionRequest;
import com.typingtrainer.learning.dto.LessonCompletionResponse;
import com.typingtrainer.learning.dto.LessonDetailResponse;
import com.typingtrainer.learning.service.LearningService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZoneId;

@RestController
@RequestMapping("/api/v1/learning")
@Validated
public class LearningController {

    private final LearningService learningService;

    public LearningController(LearningService learningService) {
        this.learningService = learningService;
    }

    @GetMapping("/progress")
    public ResponseEntity<LearningProgressResponse> getProgress(
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        ZoneId zone = resolveZone(timezoneHeader);
        return ResponseEntity.ok(learningService.getLearningProgress(zone));
    }

    @GetMapping("/lessons/{lessonId}")
    public ResponseEntity<LessonDetailResponse> getLesson(
            @PathVariable String lessonId,
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        ZoneId zone = resolveZone(timezoneHeader);
        return ResponseEntity.ok(learningService.getLessonDetail(lessonId, zone));
    }

    @PostMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<LessonCompletionResponse> completeLesson(
            @PathVariable String lessonId,
            @Valid @RequestBody LessonCompletionRequest request,
            @RequestHeader(value = "X-Timezone", required = false) String timezoneHeader
    ) {
        ZoneId zone = resolveZone(timezoneHeader);
        LessonCompletionResponse response = learningService.completeLesson(lessonId, request, zone);
        HttpStatus status = response.idempotentReplay() ? HttpStatus.OK : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(response);
    }

    private ZoneId resolveZone(String timezoneHeader) {
        if (timezoneHeader != null && !timezoneHeader.isBlank()) {
            try {
                return ZoneId.of(timezoneHeader.trim());
            } catch (Exception ignored) {
                // fall back safely to system default
            }
        }
        return ZoneId.systemDefault();
    }
}
