package com.typingtrainer.exercises.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class ExerciseDtos {

    private ExerciseDtos() {}

    public record ExerciseDto(
            String id,
            String title,
            String category,
            String level,
            String content,
            String language,
            List<String> tags,
            boolean bundled,
            Instant createdAt
    ) {}

    public record CreateExerciseRequest(
            @NotBlank(message = "Exercise title is required")
            @Size(max = 120, message = "Title must not exceed 120 characters")
            String title,

            @NotBlank(message = "Category is required")
            String category,

            @NotBlank(message = "Level is required")
            String level,

            @NotBlank(message = "Exercise content is required")
            @Size(min = 10, max = 50000, message = "Exercise content must be between 10 and 50000 characters")
            String content,

            String language,

            @Size(max = 10, message = "Maximum 10 tags allowed")
            List<String> tags
    ) {}
}
