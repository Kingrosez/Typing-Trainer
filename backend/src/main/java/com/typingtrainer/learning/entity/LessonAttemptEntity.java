package com.typingtrainer.learning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "lesson_attempts")
public class LessonAttemptEntity {

    @Id
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "id", nullable = false, unique = true, columnDefinition = "TEXT")
    private UUID id;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "user_id", nullable = false, columnDefinition = "TEXT")
    private UUID userId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "session_id", nullable = false, unique = true, columnDefinition = "TEXT")
    private UUID sessionId;

    @Column(name = "lesson_id", nullable = false, columnDefinition = "TEXT")
    private String lessonId;

    @Column(name = "module_id", nullable = false, columnDefinition = "TEXT")
    private String moduleId;

    @Column(name = "local_practice_date", nullable = false, columnDefinition = "TEXT")
    private String localPracticeDate;

    @Column(name = "stars_earned", nullable = false)
    private int starsEarned;

    @Column(name = "is_passed", nullable = false)
    private boolean passed;

    @Column(name = "capstone_passed", nullable = false)
    private boolean capstonePassed;

    @Column(name = "gross_wpm", nullable = false)
    private double grossWpm;

    @Column(name = "net_wpm", nullable = false)
    private double netWpm;

    @Column(name = "accuracy", nullable = false)
    private double accuracy;

    @Column(name = "total_errors", nullable = false)
    private int totalErrors;

    @Column(name = "raw_characters", nullable = false)
    private int rawCharacters;

    @Column(name = "correct_characters", nullable = false)
    private int correctCharacters;

    @Column(name = "duration_seconds", nullable = false)
    private double durationSeconds;

    @Column(name = "xp_awarded", nullable = false)
    private int xpAwarded;

    @Column(name = "attempt_number_today", nullable = false)
    private int attemptNumberToday;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "created_at", nullable = false, columnDefinition = "TEXT")
    private Instant createdAt;

    protected LessonAttemptEntity() {
        // JPA
    }

    public LessonAttemptEntity(UUID id, UUID userId, UUID sessionId, String lessonId, String moduleId,
                               String localPracticeDate, int starsEarned, boolean passed, boolean capstonePassed,
                               double grossWpm, double netWpm, double accuracy, int totalErrors,
                               int rawCharacters, int correctCharacters, double durationSeconds,
                               int xpAwarded, int attemptNumberToday, Instant createdAt) {
        this.id = id;
        this.userId = userId;
        this.sessionId = sessionId;
        this.lessonId = lessonId;
        this.moduleId = moduleId;
        this.localPracticeDate = localPracticeDate;
        this.starsEarned = starsEarned;
        this.passed = passed;
        this.capstonePassed = capstonePassed;
        this.grossWpm = grossWpm;
        this.netWpm = netWpm;
        this.accuracy = accuracy;
        this.totalErrors = totalErrors;
        this.rawCharacters = rawCharacters;
        this.correctCharacters = correctCharacters;
        this.durationSeconds = durationSeconds;
        this.xpAwarded = xpAwarded;
        this.attemptNumberToday = attemptNumberToday;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public UUID getSessionId() { return sessionId; }
    public String getLessonId() { return lessonId; }
    public String getModuleId() { return moduleId; }
    public String getLocalPracticeDate() { return localPracticeDate; }
    public int getStarsEarned() { return starsEarned; }
    public boolean isPassed() { return passed; }
    public boolean isCapstonePassed() { return capstonePassed; }
    public double getGrossWpm() { return grossWpm; }
    public double getNetWpm() { return netWpm; }
    public double getAccuracy() { return accuracy; }
    public int getTotalErrors() { return totalErrors; }
    public int getRawCharacters() { return rawCharacters; }
    public int getCorrectCharacters() { return correctCharacters; }
    public double getDurationSeconds() { return durationSeconds; }
    public int getXpAwarded() { return xpAwarded; }
    public int getAttemptNumberToday() { return attemptNumberToday; }
    public Instant getCreatedAt() { return createdAt; }
}
