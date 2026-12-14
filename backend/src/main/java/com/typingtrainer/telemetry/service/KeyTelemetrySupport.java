package com.typingtrainer.telemetry.service;

import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class KeyTelemetrySupport {

    public static final int MAX_UNIQUE_KEYS = 100;

    private KeyTelemetrySupport() {
    }

    /**
     * Validates telemetry entries unconditionally (including duplicate normalized keys, bounds,
     * 97-key whitelist, and 100-key ceiling), even when telemetryOverflow = true.
     */
    public static void validateTelemetryEntries(List<KeyTelemetryDto> keyTelemetry) {
        if (keyTelemetry == null || keyTelemetry.isEmpty()) {
            return;
        }

        if (keyTelemetry.size() > MAX_UNIQUE_KEYS) {
            throw new IllegalArgumentException("Key telemetry batch cannot exceed 100 unique keys");
        }

        Set<String> seenKeys = new HashSet<>();
        for (KeyTelemetryDto dto : keyTelemetry) {
            if (dto == null || !KeyTelemetryDto.isValidKeyChar(dto.keyChar())) {
                throw new IllegalArgumentException("Unsupported key character identifier: " + (dto != null ? dto.keyChar() : null));
            }
            if (dto.opportunities() == null || dto.errors() == null || dto.totalLatencyMs() == null) {
                throw new IllegalArgumentException("Telemetry numeric fields cannot be null for key: " + dto.keyChar());
            }
            if (dto.opportunities() < 0 || dto.errors() < 0 || dto.totalLatencyMs() < 0) {
                throw new IllegalArgumentException("Telemetry values cannot be negative for key: " + dto.keyChar());
            }
            if (dto.errors() > dto.opportunities()) {
                throw new IllegalArgumentException("Errors cannot exceed opportunities for key: " + dto.keyChar());
            }

            String normalizedKey = KeyTelemetryDto.normalizeKeyChar(dto.keyChar());
            if (!seenKeys.add(normalizedKey)) {
                throw new IllegalArgumentException("Duplicate key telemetry entries detected for key: " + normalizedKey);
            }
        }
    }

    /**
     * Validates and normalizes key telemetry entries using REV-12 canonical rules and D-01 100-key caps.
     * Validation ALWAYS runs even when telemetryOverflow = true; entity insertion is skipped on overflow.
     */
    public static List<KeyTelemetryEntity> validateAndBuildEntities(
            UUID sessionId,
            List<KeyTelemetryDto> keyTelemetry,
            Boolean telemetryOverflow,
            Instant recordedAt
    ) {
        validateTelemetryEntries(keyTelemetry);

        boolean shouldPersistTelemetry = keyTelemetry != null && !keyTelemetry.isEmpty() && !Boolean.TRUE.equals(telemetryOverflow);
        if (!shouldPersistTelemetry) {
            return List.of();
        }

        List<KeyTelemetryEntity> entities = new ArrayList<>(keyTelemetry.size());
        for (KeyTelemetryDto dto : keyTelemetry) {
            String normalizedKey = KeyTelemetryDto.normalizeKeyChar(dto.keyChar());
            entities.add(new KeyTelemetryEntity(
                    UUID.randomUUID(),
                    sessionId.toString(),
                    normalizedKey,
                    dto.opportunities(),
                    dto.errors(),
                    dto.totalLatencyMs(),
                    recordedAt
            ));
        }

        return entities;
    }

    /**
     * Compares persisted key telemetry rows with an incoming submission payload for idempotency verification.
     */
    public static boolean matchesPersistedTelemetry(
            List<KeyTelemetryEntity> existingTelemetry,
            List<KeyTelemetryDto> requestTelemetry,
            Boolean telemetryOverflow
    ) {
        boolean requestHasTelemetry = requestTelemetry != null && !requestTelemetry.isEmpty()
                && !Boolean.TRUE.equals(telemetryOverflow);

        if (existingTelemetry.isEmpty() && !requestHasTelemetry) {
            return true;
        }

        if (existingTelemetry.size() != (requestHasTelemetry ? requestTelemetry.size() : 0)) {
            return false;
        }

        for (KeyTelemetryDto dto : requestTelemetry) {
            String normKey = KeyTelemetryDto.normalizeKeyChar(dto.keyChar());
            boolean match = existingTelemetry.stream().anyMatch(e ->
                    KeyTelemetryDto.normalizeKeyChar(e.getKeyChar()).equals(normKey)
                            && e.getOpportunities() == dto.opportunities()
                            && e.getErrors() == dto.errors()
                            && e.getTotalLatencyMs() == dto.totalLatencyMs()
            );
            if (!match) {
                return false;
            }
        }

        return true;
    }
}
