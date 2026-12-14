package com.typingtrainer.learning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "learning_progress")
@IdClass(LearningProgressId.class)
public class LearningProgressEntity {

    @Id
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "user_id", nullable = false, columnDefinition = "TEXT")
    private UUID userId;

    @Id
    @Column(name = "lesson_id", nullable = false, columnDefinition = "TEXT")
    private String lessonId;

    @Column(name = "module_id", nullable = false, columnDefinition = "TEXT")
    private String moduleId;

    @Column(name = "is_unlocked", nullable = false)
    private boolean unlocked = false;

    @Column(name = "is_completed", nullable = false)
    private boolean completed = false;

    @Column(name = "best_stars", nullable = false)
    private int bestStars = 0;

    @Column(name = "best_wpm", nullable = false)
    private double bestWpm = 0.0;

    @Column(name = "best_accuracy", nullable = false)
    private double bestAccuracy = 0.0;

    @Column(name = "total_attempts", nullable = false)
    private int totalAttempts = 0;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "first_completed_at", columnDefinition = "TEXT")
    private Instant firstCompletedAt;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "last_practiced_at", columnDefinition = "TEXT")
    private Instant lastPracticedAt;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "updated_at", nullable = false, columnDefinition = "TEXT")
    private Instant updatedAt;

    protected LearningProgressEntity() {
        // JPA
    }

    public LearningProgressEntity(UUID userId, String lessonId, String moduleId,
                                  boolean unlocked, Instant updatedAt) {
        this.userId = userId;
        this.lessonId = lessonId;
        this.moduleId = moduleId;
        this.unlocked = unlocked;
        this.updatedAt = updatedAt;
    }

    public UUID getUserId() { return userId; }
    public String getLessonId() { return lessonId; }
    public String getModuleId() { return moduleId; }
    public boolean isUnlocked() { return unlocked; }
    public void setUnlocked(boolean unlocked) { this.unlocked = unlocked; }
    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }
    public int getBestStars() { return bestStars; }
    public void setBestStars(int bestStars) { this.bestStars = bestStars; }
    public double getBestWpm() { return bestWpm; }
    public void setBestWpm(double bestWpm) { this.bestWpm = bestWpm; }
    public double getBestAccuracy() { return bestAccuracy; }
    public void setBestAccuracy(double bestAccuracy) { this.bestAccuracy = bestAccuracy; }
    public int getTotalAttempts() { return totalAttempts; }
    public void setTotalAttempts(int totalAttempts) { this.totalAttempts = totalAttempts; }
    public Instant getFirstCompletedAt() { return firstCompletedAt; }
    public void setFirstCompletedAt(Instant firstCompletedAt) { this.firstCompletedAt = firstCompletedAt; }
    public Instant getLastPracticedAt() { return lastPracticedAt; }
    public void setLastPracticedAt(Instant lastPracticedAt) { this.lastPracticedAt = lastPracticedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
