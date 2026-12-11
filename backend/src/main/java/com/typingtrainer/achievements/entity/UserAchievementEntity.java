package com.typingtrainer.achievements.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "user_achievements")
public class UserAchievementEntity {

    @Id
    @Column(name = "achievement_id", nullable = false, unique = true)
    private String achievementId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "unlocked_at", nullable = false, columnDefinition = "TEXT")
    private Instant unlockedAt;

    protected UserAchievementEntity() {
        // JPA
    }

    public UserAchievementEntity(String achievementId, Instant unlockedAt) {
        this.achievementId = achievementId;
        this.unlockedAt = unlockedAt;
    }

    public String getAchievementId() {
        return achievementId;
    }

    public Instant getUnlockedAt() {
        return unlockedAt;
    }
}
