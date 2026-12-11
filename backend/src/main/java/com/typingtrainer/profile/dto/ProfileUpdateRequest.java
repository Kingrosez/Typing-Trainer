package com.typingtrainer.profile.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "Display name is required")
        @Size(max = 50, message = "Display name must not exceed 50 characters")
        String displayName
) {}
