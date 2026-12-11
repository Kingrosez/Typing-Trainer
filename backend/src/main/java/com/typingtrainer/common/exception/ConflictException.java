package com.typingtrainer.common.exception;

/**
 * Thrown when an idempotent resource submission conflicts with an existing persisted resource (REV-11).
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
