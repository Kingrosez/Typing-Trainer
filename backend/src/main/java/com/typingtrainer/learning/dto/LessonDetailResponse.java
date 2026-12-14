package com.typingtrainer.learning.dto;

import com.typingtrainer.learning.curriculum.CurriculumCatalog.StageDefinition;

import java.time.Instant;
import java.util.List;

public record LessonDetailResponse(
        String catalogVersion,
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
        String practiceText,
        boolean isUnlocked,
        boolean isCompleted,
        int bestStars,
        double bestWpm,
        double bestAccuracy,
        int totalAttempts,
        int attemptsToday,
        int remainingFullXpAttemptsToday,
        Instant firstCompletedAt,
        Instant lastPracticedAt,
        String layoutId,
        List<StageDefinition> stages
) {
    /**
     * Backward-compatible 26-argument constructor preserving Stage 2.5.3 Step 1 contract callers/tests.
     */
    public LessonDetailResponse(
            String catalogVersion,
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
            String practiceText,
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
    ) {
        this(
                catalogVersion,
                lessonId,
                lessonNumber,
                moduleId,
                moduleNumber,
                orderInModule,
                title,
                learningObjective,
                targetKeys,
                isCapstone,
                prerequisiteLessonId,
                targetWpm,
                passAccuracy,
                masteryAccuracy,
                threeStarAccuracy,
                practiceText,
                isUnlocked,
                isCompleted,
                bestStars,
                bestWpm,
                bestAccuracy,
                totalAttempts,
                attemptsToday,
                remainingFullXpAttemptsToday,
                firstCompletedAt,
                lastPracticedAt,
                null,
                null
        );
    }
}
