package com.typingtrainer.typing.service;

import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.entity.TypingSessionEntity;

/**
 * Optional persistence hook for test-specific fault injection during session persistence.
 * In production, this defaults to NO_OP and cannot be modified at runtime.
 */
@FunctionalInterface
public interface SessionPersistenceHook {

    SessionPersistenceHook NO_OP = (session, request) -> {};

    /**
     * Invoked within the active transaction immediately after session, telemetry, and XP writes.
     *
     * @param session the saved typing session entity
     * @param request the incoming submission request
     */
    void onPostPersistence(TypingSessionEntity session, TypingSessionSubmissionRequest request);
}
