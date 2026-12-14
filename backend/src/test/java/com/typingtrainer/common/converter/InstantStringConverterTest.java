package com.typingtrainer.common.converter;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class InstantStringConverterTest {

    private final InstantStringConverter converter = new InstantStringConverter();

    @Test
    @DisplayName("Formats and parses null safely")
    void testNullHandling() {
        assertThat(converter.convertToDatabaseColumn(null)).isNull();
        assertThat(converter.convertToEntityAttribute(null)).isNull();
    }

    @Test
    @DisplayName("Formats whole-second, millisecond, microsecond, and nanosecond timestamps with 9-digit precision")
    void testFixedPrecisionFormatting() {
        Instant wholeSecond = Instant.parse("2026-11-21T14:30:00Z");
        Instant milli = Instant.parse("2026-11-21T14:30:00.123Z");
        Instant micro = Instant.parse("2026-11-21T14:30:00.123456Z");
        Instant nano = Instant.parse("2026-11-21T14:30:00.123456789Z");

        String strWhole = converter.convertToDatabaseColumn(wholeSecond);
        String strMilli = converter.convertToDatabaseColumn(milli);
        String strMicro = converter.convertToDatabaseColumn(micro);
        String strNano = converter.convertToDatabaseColumn(nano);

        assertThat(strWhole).isEqualTo("2026-11-21T14:30:00.000000000Z");
        assertThat(strMilli).isEqualTo("2026-11-21T14:30:00.123000000Z");
        assertThat(strMicro).isEqualTo("2026-11-21T14:30:00.123456000Z");
        assertThat(strNano).isEqualTo("2026-11-21T14:30:00.123456789Z");

        // Verify all formatted strings are exactly 30 characters long
        assertThat(strWhole).hasSize(30);
        assertThat(strMilli).hasSize(30);
        assertThat(strMicro).hasSize(30);
        assertThat(strNano).hasSize(30);

        // Verify roundtrip fidelity
        assertThat(converter.convertToEntityAttribute(strWhole)).isEqualTo(wholeSecond);
        assertThat(converter.convertToEntityAttribute(strMilli)).isEqualTo(milli);
        assertThat(converter.convertToEntityAttribute(strMicro)).isEqualTo(micro);
        assertThat(converter.convertToEntityAttribute(strNano)).isEqualTo(nano);
    }

    @Test
    @DisplayName("String comparison is strictly identical to chronological Instant ordering (REV-13)")
    void testChronologicalStringOrdering() {
        long baseEpoch = 1763735400L; // e.g. 2025-11-21T14:30:00Z
        Instant t0_wholeSecond = Instant.ofEpochSecond(baseEpoch, 0);
        Instant t1_oneNano = Instant.ofEpochSecond(baseEpoch, 1);
        Instant t2_fiftyMilli = Instant.ofEpochSecond(baseEpoch, 50_000_000);
        Instant t3_hundredMilli = Instant.ofEpochSecond(baseEpoch, 100_000_000);
        Instant t4_nineHundredMilli = Instant.ofEpochSecond(baseEpoch, 900_000_000);
        Instant t5_nextSecond = Instant.ofEpochSecond(baseEpoch + 1, 0);

        List<Instant> chronological = List.of(
                t0_wholeSecond,
                t1_oneNano,
                t2_fiftyMilli,
                t3_hundredMilli,
                t4_nineHundredMilli,
                t5_nextSecond
        );

        List<String> formatted = chronological.stream()
                .map(converter::convertToDatabaseColumn)
                .toList();

        // Check pairwise string ordering
        for (int i = 0; i < formatted.size() - 1; i++) {
            String current = formatted.get(i);
            String next = formatted.get(i + 1);
            assertThat(current.compareTo(next))
                    .as("Expected %s < %s in string comparison", current, next)
                    .isLessThan(0);
        }

        // Shuffle and sort strings, then assert the sorted order matches chronological order
        List<String> shuffled = new ArrayList<>(formatted);
        Collections.shuffle(shuffled);
        Collections.sort(shuffled);
        assertThat(shuffled).isEqualTo(formatted);
    }

    @Test
    @DisplayName("Backward compatibility: Successfully parses variable-precision and whole-second legacy database records")
    void testBackwardCompatibilityParsing() {
        // Whole-second format (as found in older Flyway seed / tests)
        Instant parsedWhole = converter.convertToEntityAttribute("2026-11-19T12:00:00Z");
        assertThat(parsedWhole).isEqualTo(Instant.parse("2026-11-19T12:00:00Z"));

        // 3-digit millisecond format
        Instant parsedMilli = converter.convertToEntityAttribute("2026-11-19T12:00:00.123Z");
        assertThat(parsedMilli).isEqualTo(Instant.parse("2026-11-19T12:00:00.123Z"));

        // 6-digit microsecond format
        Instant parsedMicro = converter.convertToEntityAttribute("2026-11-19T12:00:00.123456Z");
        assertThat(parsedMicro).isEqualTo(Instant.parse("2026-11-19T12:00:00.123456Z"));
    }
}
