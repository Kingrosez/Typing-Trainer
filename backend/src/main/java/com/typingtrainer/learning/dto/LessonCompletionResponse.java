package com.typingtrainer.learning.dto;

import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.UserStatusDto;

import java.util.List;

public record LessonCompletionResponse(
        String sessionId,
        String lessonId,
        String moduleId,
        int starsEarned,
        int bestStars,
        boolean isCompleted,
        boolean isPassed,
        boolean capstonePassed,
        List<String> unlockedLessonIds,
        int xpAwarded,
        XpBreakdownDto xpBreakdown,
        int attemptNumberToday,
        double diminishingReturnsFactor,
        boolean idempotentReplay,
        UserStatusDto updatedUserStatus
) {
    public record XpBreakdownDto(
            int baseXp,
            double accuracyMultiplier,
            int adjustedBaseXp,
            int diminishedBaseXp,
            boolean qualityGateMet,
            int firstTimeBonusXp,
            int threeStarBonusXp,
            int moduleMasteryBonusXp,
            int dailyGoalBonusXp
    ) {}
}
