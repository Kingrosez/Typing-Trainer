package com.typingtrainer.profile.dto;

import java.time.Instant;

public record ProfileDto(
        String id,
        String displayName,
        Instant createdAt,
        Instant updatedAt
) {}
