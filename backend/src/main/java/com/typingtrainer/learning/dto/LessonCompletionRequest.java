package com.typingtrainer.learning.dto;

import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record LessonCompletionRequest(
        @NotBlank(message = "Session ID is required")
        String sessionId,

        @Min(value = 0, message = "Gross WPM must be non-negative")
        double grossWpm,

        @Min(value = 0, message = "Net WPM must be non-negative")
        double netWpm,

        @DecimalMin(value = "0.0", message = "Accuracy must be non-negative")
        @DecimalMax(value = "100.0", message = "Accuracy must not exceed 100.0")
        double accuracy,

        @Min(value = 0, message = "Total errors must be non-negative")
        int totalErrors,

        @Min(value = 0, message = "Raw characters must be non-negative")
        int rawCharacters,

        @Min(value = 0, message = "Correct characters must be non-negative")
        int correctCharacters,

        @DecimalMin(value = "0.0", inclusive = false, message = "Duration must be greater than zero")
        double durationSeconds,

        @Size(max = 10000, message = "Passage must not exceed 10000 characters")
        String passage,

        @Valid
        @Size(max = 100, message = "Key telemetry batch cannot exceed 100 unique keys")
        List<KeyTelemetryDto> keyTelemetry,

        Boolean telemetryOverflow
) {
    public LessonCompletionRequest(
            String sessionId, double grossWpm, double netWpm, double accuracy,
            int totalErrors, int rawCharacters, int correctCharacters, double durationSeconds,
            String passage
    ) {
        this(sessionId, grossWpm, netWpm, accuracy, totalErrors, rawCharacters,
                correctCharacters, durationSeconds, passage, null, null);
    }
}
