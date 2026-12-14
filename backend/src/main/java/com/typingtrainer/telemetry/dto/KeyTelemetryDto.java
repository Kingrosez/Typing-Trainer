package com.typingtrainer.telemetry.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictIntegerDeserializer;
import com.typingtrainer.common.json.StrictJsonDeserializers.StrictStringDeserializer;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Data Transfer Object for character telemetry submitted with a typing session (Stage 2.5.1 / REV-01).
 *
 * Enforces:
 * - Decision D-01: Only the approved 97 standard US QWERTY inputs are accepted:
 *   * 95 printable ASCII characters (ASCII 32 through 126 inclusive, including space ' ')
 *   * 2 whitespace control inputs: Enter ('\n', ASCII 10) and Tab ('\t', ASCII 9)
 *   * Accepted semantic token aliases: "Enter", "Tab", "Space"
 *   * Arbitrary Unicode characters, surrogate pairs, and non-whitelisted strings are rejected.
 * - Non-null, non-negative opportunities, errors, and total latency.
 * - Errors cannot exceed opportunities (errors <= opportunities).
 * - Canonical Key Normalization (REV-12): " " -> "Space", "\n" -> "Enter", "\t" -> "Tab".
 */
public record KeyTelemetryDto(
        @NotNull(message = "Key character is required")
        @Size(min = 1, max = 10, message = "Key character must not be empty and cannot exceed 10 characters")
        @JsonDeserialize(using = StrictStringDeserializer.class)
        String keyChar,

        @NotNull(message = "Opportunities are required")
        @Min(value = 0, message = "Opportunities must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer opportunities,

        @NotNull(message = "Errors are required")
        @Min(value = 0, message = "Errors must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer errors,

        @NotNull(message = "Total latency is required")
        @Min(value = 0, message = "Total latency must be non-negative")
        @JsonDeserialize(using = StrictIntegerDeserializer.class)
        Integer totalLatencyMs
) {
    /**
     * Whitelist validator for the 97 standard US QWERTY inputs (Decision D-01).
     *
     * @param keyChar Key string identifier.
     * @return true if keyChar is in the approved 97-key standard set or accepted alias.
     */
    public static boolean isValidKeyChar(String keyChar) {
        if (keyChar == null) {
            return false;
        }
        if ("Enter".equals(keyChar) || "Tab".equals(keyChar) || "Space".equals(keyChar)) {
            return true;
        }
        if (keyChar.length() == 1) {
            char c = keyChar.charAt(0);
            return (c >= 32 && c <= 126) || c == '\n' || c == '\t';
        }
        return false;
    }

    /**
     * Normalizes accepted semantic key aliases to their single canonical representation (REV-12):
     * - " " and "Space" -> "Space"
     * - "\n" and "Enter" -> "Enter"
     * - "\t" and "Tab" -> "Tab"
     * - All other valid characters remain unchanged.
     */
    public static String normalizeKeyChar(String keyChar) {
        if (keyChar == null) {
            return null;
        }
        if (" ".equals(keyChar) || "Space".equals(keyChar)) {
            return "Space";
        }
        if ("\n".equals(keyChar) || "Enter".equals(keyChar)) {
            return "Enter";
        }
        if ("\t".equals(keyChar) || "Tab".equals(keyChar)) {
            return "Tab";
        }
        return keyChar;
    }

    @AssertTrue(message = "Errors cannot exceed opportunities")
    public boolean isErrorsValid() {
        return opportunities == null || errors == null || errors <= opportunities;
    }

    @AssertTrue(message = "Key character must be one of the approved 97 US QWERTY inputs")
    public boolean isKeyCharValid() {
        return isValidKeyChar(keyChar);
    }
}
