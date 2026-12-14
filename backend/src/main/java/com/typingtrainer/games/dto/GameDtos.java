package com.typingtrainer.games.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.time.Instant;
import java.util.List;

public final class GameDtos {

    private GameDtos() {}

    public record GameScoreRequest(
            @NotBlank(message = "Game ID is required")
            String gameId,

            @Min(value = 0, message = "Score must be non-negative")
            int score,

            @DecimalMin(value = "0.0", message = "WPM must be non-negative")
            double wpm,

            @DecimalMin(value = "0.0", message = "Accuracy must be non-negative")
            @DecimalMax(value = "100.0", message = "Accuracy must not exceed 100.0")
            double accuracy
    ) {}

    public record GameScoreDto(
            String id,
            String gameId,
            int score,
            double wpm,
            double accuracy,
            Instant achievedAt
    ) {}

    public record GameScoresResponse(
            List<GameScoreDto> items
    ) {}
}
