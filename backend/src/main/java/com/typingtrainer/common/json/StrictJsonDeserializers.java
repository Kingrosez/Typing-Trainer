package com.typingtrainer.common.json;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.exc.InvalidFormatException;

import java.io.IOException;
import java.math.BigInteger;

/**
 * Strict Jackson deserializers preventing silent type coercion (e.g. "72" -> 72.0,
 * 60.5 -> 60, 123 -> "123", "true" -> true) or non-finite numeric values on session DTOs.
 */
public final class StrictJsonDeserializers {

    private StrictJsonDeserializers() {
    }

    public static final class StrictFiniteDoubleDeserializer extends JsonDeserializer<Double> {
        @Override
        public Double deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            JsonToken token = p.currentToken();
            if (token == JsonToken.VALUE_NULL) {
                return null;
            }
            if (token != JsonToken.VALUE_NUMBER_INT && token != JsonToken.VALUE_NUMBER_FLOAT) {
                throw InvalidFormatException.from(p, "Expected JSON number for floating-point field", p.getText(), Double.class);
            }
            double value = p.getDoubleValue();
            if (!Double.isFinite(value)) {
                throw InvalidFormatException.from(p, "Non-finite floating-point value is not allowed", value, Double.class);
            }
            return value;
        }
    }

    public static final class StrictIntegerDeserializer extends JsonDeserializer<Integer> {
        @Override
        public Integer deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            JsonToken token = p.currentToken();
            if (token == JsonToken.VALUE_NULL) {
                return null;
            }
            if (token != JsonToken.VALUE_NUMBER_INT) {
                throw InvalidFormatException.from(p, "Expected whole JSON integer", p.getText(), Integer.class);
            }
            BigInteger bigInt = p.getBigIntegerValue();
            if (bigInt.compareTo(BigInteger.valueOf(Integer.MIN_VALUE)) < 0
                    || bigInt.compareTo(BigInteger.valueOf(Integer.MAX_VALUE)) > 0) {
                throw InvalidFormatException.from(p, "Integer value out of 32-bit range", bigInt, Integer.class);
            }
            return bigInt.intValueExact();
        }
    }

    public static final class StrictStringDeserializer extends JsonDeserializer<String> {
        @Override
        public String deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            JsonToken token = p.currentToken();
            if (token == JsonToken.VALUE_NULL) {
                return null;
            }
            if (token != JsonToken.VALUE_STRING) {
                throw InvalidFormatException.from(p, "Expected JSON string value", p.getText(), String.class);
            }
            return p.getValueAsString();
        }
    }

    public static final class StrictBooleanDeserializer extends JsonDeserializer<Boolean> {
        @Override
        public Boolean deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            JsonToken token = p.currentToken();
            if (token == JsonToken.VALUE_NULL) {
                return null;
            }
            if (token == JsonToken.VALUE_TRUE) {
                return Boolean.TRUE;
            }
            if (token == JsonToken.VALUE_FALSE) {
                return Boolean.FALSE;
            }
            throw InvalidFormatException.from(p, "Expected JSON boolean value", p.getText(), Boolean.class);
        }
    }
}
