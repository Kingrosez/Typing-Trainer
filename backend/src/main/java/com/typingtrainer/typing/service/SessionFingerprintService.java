package com.typingtrainer.typing.service;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonGenerator;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Deterministic canonical SHA-256 request fingerprinter for session idempotency (REV-01 v1).
 */
@Service
public class SessionFingerprintService {

    public static final int FINGERPRINT_VERSION = 1;

    private static final JsonFactory JSON_FACTORY = new JsonFactory();

    public record CanonicalFingerprintResult(
            int version,
            String canonicalJson,
            String sha256Hex
    ) {
    }

    public record NormalizedTelemetryItem(
            String keyChar,
            int opportunities,
            int errors,
            int totalLatencyMs
    ) {
    }

    public CanonicalFingerprintResult computeFingerprint(TypingSessionSubmissionRequest request) {
        String canonicalJson = buildCanonicalJson(request);
        String sha256Hex = sha256Hex(canonicalJson.getBytes(StandardCharsets.UTF_8));
        return new CanonicalFingerprintResult(FINGERPRINT_VERSION, canonicalJson, sha256Hex);
    }

    public String buildCanonicalJson(TypingSessionSubmissionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Session submission request cannot be null");
        }

        UUID parsedSessionId = UUID.fromString(request.sessionId());
        String canonicalSessionId = parsedSessionId.toString().toLowerCase(Locale.ROOT);

        double accuracy = requireFinite(request.accuracy(), "accuracy");
        String corpusType = request.corpusType() != null ? request.corpusType() : "STANDARD";
        int correctCharacters = requireNonNull(request.correctCharacters(), "correctCharacters");
        double cumulativePauseSeconds = requireFinite(
                request.cumulativePauseSeconds() != null ? request.cumulativePauseSeconds() : 0.0,
                "cumulativePauseSeconds"
        );
        double durationSeconds = requireFinite(request.durationSeconds(), "durationSeconds");
        double grossWpm = requireFinite(request.grossWpm(), "grossWpm");
        double netWpm = requireFinite(request.netWpm(), "netWpm");
        String passage = request.passage() != null ? request.passage() : "";
        int pauseCount = request.pauseCount() != null ? request.pauseCount() : 0;
        int rawCharacters = requireNonNull(request.rawCharacters(), "rawCharacters");
        String sessionMode = request.sessionMode() != null ? request.sessionMode() : "TYPING_TEST";
        boolean telemetryOverflow = Boolean.TRUE.equals(request.telemetryOverflow());
        int testDurationTarget = request.testDurationTarget() != null ? request.testDurationTarget() : 60;
        int totalErrors = requireNonNull(request.totalErrors(), "totalErrors");

        List<NormalizedTelemetryItem> sortedTelemetry = canonicalizeTelemetry(request.keyTelemetry());

        ByteArrayOutputStream out = new ByteArrayOutputStream(512);
        try (JsonGenerator gen = JSON_FACTORY.createGenerator(out)) {
            gen.writeStartObject();
            // Strictly lexicographical root field order (v1 canonical schema):
            writeCanonicalDecimalField(gen, "accuracy", accuracy);
            gen.writeStringField("corpusType", corpusType);
            gen.writeNumberField("correctCharacters", correctCharacters);
            writeCanonicalDecimalField(gen, "cumulativePauseSeconds", cumulativePauseSeconds);
            writeCanonicalDecimalField(gen, "durationSeconds", durationSeconds);
            writeCanonicalDecimalField(gen, "grossWpm", grossWpm);

            gen.writeArrayFieldStart("keyTelemetry");
            for (NormalizedTelemetryItem item : sortedTelemetry) {
                gen.writeStartObject();
                gen.writeNumberField("errors", item.errors());
                gen.writeStringField("keyChar", item.keyChar());
                gen.writeNumberField("opportunities", item.opportunities());
                gen.writeNumberField("totalLatencyMs", item.totalLatencyMs());
                gen.writeEndObject();
            }
            gen.writeEndArray();

            writeCanonicalDecimalField(gen, "netWpm", netWpm);
            gen.writeStringField("passage", passage);
            gen.writeNumberField("pauseCount", pauseCount);
            gen.writeNumberField("rawCharacters", rawCharacters);
            gen.writeStringField("sessionId", canonicalSessionId);
            gen.writeStringField("sessionMode", sessionMode);
            gen.writeBooleanField("telemetryOverflow", telemetryOverflow);
            gen.writeNumberField("testDurationTarget", testDurationTarget);
            gen.writeNumberField("totalErrors", totalErrors);
            gen.writeNumberField("version", FINGERPRINT_VERSION);
            gen.writeEndObject();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to serialize canonical session payload", ex);
        }

        return out.toString(StandardCharsets.UTF_8);
    }

    /**
     * Telemetry encounter order is semantically irrelevant (frontend accumulates in a Map;
     * SQLite key_telemetry stores rows unordered keyed by normalized keyChar).
     * Canonicalizes key aliases and sorts deterministically across the full 4-field tuple
     * while retaining all supplied entries even when telemetryOverflow = true.
     */
    public List<NormalizedTelemetryItem> canonicalizeTelemetry(List<KeyTelemetryDto> keyTelemetry) {
        if (keyTelemetry == null || keyTelemetry.isEmpty()) {
            return List.of();
        }
        return keyTelemetry.stream()
                .map(dto -> new NormalizedTelemetryItem(
                        KeyTelemetryDto.normalizeKeyChar(dto.keyChar()),
                        requireNonNull(dto.opportunities(), "opportunities"),
                        requireNonNull(dto.errors(), "errors"),
                        requireNonNull(dto.totalLatencyMs(), "totalLatencyMs")
                ))
                .sorted(Comparator
                        .comparing(NormalizedTelemetryItem::keyChar)
                        .thenComparingInt(NormalizedTelemetryItem::opportunities)
                        .thenComparingInt(NormalizedTelemetryItem::errors)
                        .thenComparingInt(NormalizedTelemetryItem::totalLatencyMs))
                .toList();
    }

    public static String formatCanonicalDecimal(double value) {
        if (!Double.isFinite(value)) {
            throw new IllegalArgumentException("Floating-point value must be finite");
        }
        double normalized = (value == 0.0) ? 0.0 : value;
        BigDecimal bd = BigDecimal.valueOf(normalized).stripTrailingZeros();
        if (bd.scale() <= 0) {
            bd = bd.setScale(1);
        }
        return bd.toPlainString();
    }

    private static void writeCanonicalDecimalField(JsonGenerator gen, String fieldName, double value) throws IOException {
        gen.writeFieldName(fieldName);
        gen.writeRawValue(formatCanonicalDecimal(value));
    }

    private static double requireFinite(Double value, String fieldName) {
        if (value == null || !Double.isFinite(value)) {
            throw new IllegalArgumentException("Required finite floating-point field missing or non-finite: " + fieldName);
        }
        return value;
    }

    private static int requireNonNull(Integer value, String fieldName) {
        if (value == null) {
            throw new IllegalArgumentException("Required integer field missing: " + fieldName);
        }
        return value;
    }

    private static String sha256Hex(byte[] utf8Bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(utf8Bytes);
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }
}
