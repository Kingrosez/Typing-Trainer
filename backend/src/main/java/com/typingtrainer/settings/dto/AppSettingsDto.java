package com.typingtrainer.settings.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AppSettingsDto(
        @NotBlank(message = "Theme is required")
        String theme,

        @NotNull(message = "soundEnabled is required")
        Boolean soundEnabled,

        @NotNull(message = "showKeyboard is required")
        Boolean showKeyboard,

        @NotNull(message = "showLiveWpm is required")
        Boolean showLiveWpm,

        @NotNull(message = "defaultTestDurationSeconds is required")
        @Min(value = 15, message = "Default duration must be at least 15 seconds")
        @Max(value = 600, message = "Default duration must not exceed 600 seconds")
        Integer defaultTestDurationSeconds,

        @NotBlank(message = "keyboardLayout is required")
        String keyboardLayout,

        @NotNull(message = "reducedMotion is required")
        Boolean reducedMotion,

        String visualRendererMode,

        @Min(value = 5, message = "Daily practice goal must be at least 5 minutes")
        @Max(value = 240, message = "Daily practice goal must not exceed 240 minutes")
        Integer dailyPracticeGoalMinutes
) {
    public AppSettingsDto(
            String theme,
            Boolean soundEnabled,
            Boolean showKeyboard,
            Boolean showLiveWpm,
            Integer defaultTestDurationSeconds,
            String keyboardLayout,
            Boolean reducedMotion
    ) {
        this(
                theme,
                soundEnabled,
                showKeyboard,
                showLiveWpm,
                defaultTestDurationSeconds,
                keyboardLayout,
                reducedMotion,
                "AUTO",
                null
        );
    }
}
