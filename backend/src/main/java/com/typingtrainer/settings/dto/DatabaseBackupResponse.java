package com.typingtrainer.settings.dto;

import java.time.Instant;

public record DatabaseBackupResponse(
        String fileName,
        long sizeBytes,
        Instant createdAt
) {}
