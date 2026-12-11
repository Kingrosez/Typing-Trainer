package com.typingtrainer.games.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "game_high_scores")
public class GameHighScoreEntity {

    @Id
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "id", nullable = false, unique = true, columnDefinition = "TEXT")
    private UUID id;

    @Column(name = "game_id", nullable = false)
    private String gameId;

    @Column(name = "score", nullable = false)
    private int score;

    @Column(name = "wpm", nullable = false)
    private double wpm;

    @Column(name = "accuracy", nullable = false)
    private double accuracy;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "achieved_at", nullable = false, columnDefinition = "TEXT")
    private Instant achievedAt;

    protected GameHighScoreEntity() {
        // JPA
    }

    public GameHighScoreEntity(UUID id, String gameId, int score, double wpm, double accuracy, Instant achievedAt) {
        this.id = id;
        this.gameId = gameId;
        this.score = score;
        this.wpm = wpm;
        this.accuracy = accuracy;
        this.achievedAt = achievedAt;
    }

    public UUID getId() { return id; }
    public String getGameId() { return gameId; }
    public int getScore() { return score; }
    public double getWpm() { return wpm; }
    public double getAccuracy() { return accuracy; }
    public Instant getAchievedAt() { return achievedAt; }
}
