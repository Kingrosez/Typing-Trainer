package com.typingtrainer.typing.dto;

/**
 * Wraps the persisted session response alongside whether a new resource was created
 * (HTTP 201) or an exact verified replay was served (HTTP 200).
 */
public record SessionSubmissionOutcome(
        TypingSessionResponse response,
        boolean created
) {
}
