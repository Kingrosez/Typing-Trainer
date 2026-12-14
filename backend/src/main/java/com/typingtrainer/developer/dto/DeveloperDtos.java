package com.typingtrainer.developer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class DeveloperDtos {

    private DeveloperDtos() {}

    public record DeveloperSnippetDto(
            String id,
            String title,
            String language,
            String content,
            boolean bundled,
            Instant createdAt
    ) {}

    public record CreateDeveloperSnippetRequest(
            @NotBlank(message = "Snippet title is required")
            @Size(max = 120, message = "Title must not exceed 120 characters")
            String title,

            @NotBlank(message = "Language is required")
            String language,

            @NotBlank(message = "Code snippet content is required")
            @Size(min = 10, max = 100000, message = "Snippet content must be between 10 and 100000 characters")
            String content
    ) {}
}
