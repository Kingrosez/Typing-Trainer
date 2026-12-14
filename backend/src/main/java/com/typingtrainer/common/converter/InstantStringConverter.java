package com.typingtrainer.common.converter;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.temporal.ChronoField;
import java.util.Locale;

/**
 * Standard JPA AttributeConverter mapping java.time.Instant to fixed-precision UTC ISO-8601 strings.
 *
 * Ensures:
 * - Constant length (30 chars) with 9 decimal digits of fractional seconds: uuuu-MM-dd'T'HH:mm:ss.SSSSSSSSS'Z'
 * - Guarantees lexicographical string sorting in SQLite is mathematically identical to chronological ordering
 *   across whole-second, millisecond, microsecond, and nanosecond timestamps.
 * - Parses both fixed-precision and legacy variable-precision ISO-8601 strings seamlessly.
 */
@Converter(autoApply = true)
public class InstantStringConverter implements AttributeConverter<Instant, String> {

    private static final DateTimeFormatter FIXED_PRECISION_UTC_FORMATTER = new DateTimeFormatterBuilder()
            .appendPattern("uuuu-MM-dd'T'HH:mm:ss")
            .appendFraction(ChronoField.NANO_OF_SECOND, 9, 9, true)
            .appendLiteral('Z')
            .toFormatter(Locale.ROOT)
            .withZone(ZoneOffset.UTC);

    @Override
    public String convertToDatabaseColumn(Instant attribute) {
        return attribute != null ? FIXED_PRECISION_UTC_FORMATTER.format(attribute) : null;
    }

    @Override
    public Instant convertToEntityAttribute(String dbData) {
        return dbData != null ? Instant.parse(dbData) : null;
    }
}
