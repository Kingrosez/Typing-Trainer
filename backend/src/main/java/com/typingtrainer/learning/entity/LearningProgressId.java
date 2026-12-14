package com.typingtrainer.learning.entity;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

public class LearningProgressId implements Serializable {

    private UUID userId;
    private String lessonId;

    protected LearningProgressId() {
    }

    public LearningProgressId(UUID userId, String lessonId) {
        this.userId = userId;
        this.lessonId = lessonId;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getLessonId() {
        return lessonId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof LearningProgressId that)) return false;
        return Objects.equals(userId, that.userId) && Objects.equals(lessonId, that.lessonId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, lessonId);
    }
}
