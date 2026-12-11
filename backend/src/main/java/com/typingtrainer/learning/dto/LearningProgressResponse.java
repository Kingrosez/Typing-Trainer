package com.typingtrainer.learning.dto;

import java.time.Instant;
import java.util.List;

public record LearningProgressResponse(
        String catalogVersion,
        int totalLessons,
        int completedLessons,
        int totalStarsEarned,
        int maxPossibleStars,
        double overallCompletionPercentage,
        List<ModuleProgressDto> modules,
        List<LessonProgressSummaryDto> lessons
) {
    public record ModuleProgressDto(
            String moduleId,
            int moduleNumber,
            String title,
            String description,
            double targetWpm,
            double masteryAccuracy,
            String capstoneLessonId,
            String prerequisiteModuleId,
            boolean isUnlocked,
            boolean capstonePassed,
            int completedLessons,
            int totalLessons,
            int starsEarned,
            int maxStars
    ) {}

    public record LessonProgressSummaryDto(
            String lessonId,
            int lessonNumber,
            String moduleId,
            int moduleNumber,
            int orderInModule,
            String title,
            String learningObjective,
            List<String> targetKeys,
            boolean isCapstone,
            String prerequisiteLessonId,
            double targetWpm,
            double passAccuracy,
            double masteryAccuracy,
            double threeStarAccuracy,
            boolean isUnlocked,
            boolean isCompleted,
            int bestStars,
            double bestWpm,
            double bestAccuracy,
            int totalAttempts,
            int attemptsToday,
            int remainingFullXpAttemptsToday,
            Instant firstCompletedAt,
            Instant lastPracticedAt
    ) {}
}
