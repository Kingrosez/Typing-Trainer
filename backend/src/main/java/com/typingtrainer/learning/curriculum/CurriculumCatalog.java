package com.typingtrainer.learning.curriculum;

import java.util.List;

public record CurriculumCatalog(
        String catalogVersion,
        List<ModuleDefinition> modules,
        List<LessonDefinition> lessons
) {
    public static final String DEFAULT_LAYOUT_ID = "CUR-03-BUNDLE-1";

    public record ModuleDefinition(
            String id,
            int moduleNumber,
            String title,
            String description,
            double targetWpm,
            double masteryAccuracy,
            String capstoneLessonId,
            String prerequisiteModuleId
    ) {}

    public record KeyChordSpec(
            String key,
            List<String> requiredModifiers,
            String expectedHand,
            String expectedFinger
    ) {}

    public record StageDefinition(
            int stageNumber,
            String title,
            String focusPrompt,
            String practiceText,
            List<KeyChordSpec> targetChords
    ) {}

    public record LessonDefinition(
            String id,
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
            String layoutId,
            List<StageDefinition> stages
    ) {
        public LessonDefinition(
                String id,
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
                String practiceText
        ) {
            this(
                    id,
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
                    null,
                    null
            );
        }

        public String effectiveLayoutId() {
            return (layoutId == null || layoutId.isBlank()) ? DEFAULT_LAYOUT_ID : layoutId;
        }
    }
}
