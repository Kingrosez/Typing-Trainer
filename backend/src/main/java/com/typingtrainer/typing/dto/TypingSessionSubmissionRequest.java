package com.typingtrainer.typing.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictBooleanDeserializer;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictFiniteDoubleDeserializer;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictIntegerDeserializer;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictStringDeserializer;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record TypingSessionSubmissionRequest(
        @NotBlank(message = "Session ID is required")
        @JsonDeserialize(using = StrictStringDeserializer.class)
        String sessionId,

        @NotNull(message = "Gross WPM is required")
        @DecimalMin(value = "0.0", message = "Gross WPM must be non-negative")
        @JsonDeserialize(using = StrictFiniteDoubleDeserializer.class)
        Double grossWpm,

        @NotNull(message = "Net WPM is required")
        @DecimalMin(value = "0.0", message = "Net WPM must be non-negative")
        @JsonDeserialize(using = StrictFiniteDoubleDeserializer.class)
        Double netWpm,

        @NotNull(message = "Accuracy is required")
        @DecimalMin(value = "0.0", message = "Accuracy must be non-negative")
        @DecimalMax(value = "100.0", message = "Accuracy must not exceed 100.0")
        @JsonDeserialize(using = StrictFiniteDoubleDeserializer.class)
        Double accuracy,

        @NotNull(message = "Total errors are required")
        @Min(value = 0, message = "Total errors must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer totalErrors,

        @NotNull(message = "Raw characters are required")
        @Min(value = 0, message = "Raw characters must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer rawCharacters,

        @NotNull(message = "Correct characters are required")
        @Min(value = 0, message = "Correct characters must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer correctCharacters,

        @NotNull(message = "Duration seconds are required")
        @DecimalMin(value = "0.0", inclusive = false, message = "Duration must be positive")
        @JsonDeserialize(using = StrictFiniteDoubleDeserializer.class)
        Double durationSeconds,

        @Size(max = 10000, message = "Passage must not exceed 10000 characters")
        @JsonDeserialize(using = StrictStringDeserializer.class)
        String passage,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        String sessionMode,

        @Min(value = 1, message = "Test duration target must be positive")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer testDurationTarget,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        String corpusType,

        @Min(value = 0, message = "Pause count must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer pauseCount,

        @DecimalMin(value = "0.0", message = "Cumulative pause seconds must be non-negative")
        @JsonDeserialize(using = StrictFiniteDoubleDeserializer.class)
        Double cumulativePauseSeconds,

        @Valid
        @Size(max = 100, message = "Key telemetry batch cannot exceed 100 unique keys")
        List<KeyTelemetryDto> keyTelemetry,

        @JsonDeserialize(using = StrictBooleanDeserializer.class)
        Boolean telemetryOverflow
) {
    /**
     * Backward-compatible convenience constructor for clients and tests that do not submit telemetry.
     */
    public TypingSessionSubmissionRequest(
            String sessionId, double grossWpm, double netWpm, double accuracy,
            int totalErrors, int rawCharacters, int correctCharacters, double durationSeconds,
            String passage, String sessionMode, Integer testDurationTarget,
            String corpusType, Integer pauseCount, Double cumulativePauseSeconds
    ) {
        this(sessionId, grossWpm, netWpm, accuracy, totalErrors, rawCharacters, correctCharacters,
                durationSeconds, passage, sessionMode, testDurationTarget, corpusType,
                pauseCount, cumulativePauseSeconds, null, null);
    }
}

