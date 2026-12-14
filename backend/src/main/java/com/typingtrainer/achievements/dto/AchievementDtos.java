package com.typingtrainer.achievements.dto;

import java.time.Instant;
import java.util.List;

public final class AchievementDtos {

    private AchievementDtos() {}

    public record AchievementDto(
            String id,
            String title,
            String description,
            String category,
            boolean unlocked,
            Instant unlockedAt
    ) {}

    public record AchievementsResponse(
            long unlockedCount,
            long totalCount,
            List<AchievementDto> items
    ) {}
}
