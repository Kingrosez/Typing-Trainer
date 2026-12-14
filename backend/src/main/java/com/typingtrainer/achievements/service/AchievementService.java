package com.typingtrainer.achievements.service;

import com.typingtrainer.achievements.dto.AchievementDtos.AchievementDto;
import com.typingtrainer.achievements.dto.AchievementDtos.AchievementsResponse;
import com.typingtrainer.achievements.entity.UserAchievementEntity;
import com.typingtrainer.achievements.repository.UserAchievementRepository;
import com.typingtrainer.gamification.entity.UserGamificationEntity;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.learning.entity.LearningProgressEntity;
import com.typingtrainer.learning.repository.LearningProgressRepository;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AchievementService {

    private record AchievementDef(
            String id,
            String title,
            String description,
            String category
    ) {}

    private static final List<AchievementDef> CATALOG = List.of(
            new AchievementDef("first-session", "First Steps", "Complete your first typing session in any mode.", "Milestone"),
            new AchievementDef("ten-sessions", "Consistent Practitioner", "Complete at least 10 persisted typing sessions.", "Milestone"),
            new AchievementDef("accuracy-ace", "Precision Tactician", "Achieve >= 98.0% accuracy with at least 50 characters typed.", "Accuracy"),
            new AchievementDef("speed-50", "Half-Century Cruiser", "Reach >= 50 Net WPM with at least 90% accuracy.", "Velocity"),
            new AchievementDef("speed-80", "Velocity Vanguard", "Reach >= 80 Net WPM with at least 95% accuracy.", "Velocity"),
            new AchievementDef("home-row-graduate", "Home Row Graduate", "Pass the Module 1 Capstone (MOD1_LES08).", "Curriculum"),
            new AchievementDef("top-row-navigator", "Top Row Navigator", "Pass the Module 2 Capstone (MOD2_LES16).", "Curriculum"),
            new AchievementDef("three-row-sprinter", "Three-Row Sprinter", "Pass the Module 3 Capstone (MOD3_LES24).", "Curriculum"),
            new AchievementDef("certified-typist", "Grand Certified Typist", "Pass the Module 4 Grand Capstone (MOD4_LES32).", "Curriculum"),
            new AchievementDef("developer-architect", "Code Architect", "Complete at least 3 Developer Mode coding sessions.", "Developer"),
            new AchievementDef("streak-3", "Three-Day Cadence", "Build a 3-day active daily goal streak.", "Habit"),
            new AchievementDef("streak-7", "Unbroken Week", "Build a 7-day active daily goal streak.", "Habit")
    );

    private final UserAchievementRepository achievementRepository;
    private final TypingSessionRepository typingSessionRepository;
    private final LearningProgressRepository learningProgressRepository;
    private final GamificationService gamificationService;

    public AchievementService(
            UserAchievementRepository achievementRepository,
            TypingSessionRepository typingSessionRepository,
            LearningProgressRepository learningProgressRepository,
            GamificationService gamificationService
    ) {
        this.achievementRepository = achievementRepository;
        this.typingSessionRepository = typingSessionRepository;
        this.learningProgressRepository = learningProgressRepository;
        this.gamificationService = gamificationService;
    }

    @Transactional
    public AchievementsResponse evaluateAndList() {
        UUID userId = GamificationService.DEFAULT_USER_ID;
        UserGamificationEntity gamification = gamificationService.getOrCreateGamification(userId);
        List<TypingSessionEntity> sessions = typingSessionRepository.findAll();
        if (sessions == null) {
            sessions = List.of();
        }

        Map<String, LearningProgressEntity> progressByLesson = new HashMap<>();
        for (LearningProgressEntity entity : learningProgressRepository.findByUserId(userId)) {
            progressByLesson.put(entity.getLessonId(), entity);
        }

        Map<String, UserAchievementEntity> unlockedMap = new HashMap<>();
        for (UserAchievementEntity entity : achievementRepository.findAll()) {
            unlockedMap.put(entity.getAchievementId(), entity);
        }

        Instant now = Instant.now();
        long devCount = sessions.stream()
                .filter(s -> "DEVELOPER_MODE".equalsIgnoreCase(s.getSessionMode()))
                .count();
        boolean hasAccuracyAce = sessions.stream()
                .anyMatch(s -> s.getRawCharacters() >= 50 && s.getAccuracy() >= 98.0);
        boolean hasSpeed50 = sessions.stream()
                .anyMatch(s -> s.getAccuracy() >= 90.0 && s.getNetWpm() >= 50.0);
        boolean hasSpeed80 = sessions.stream()
                .anyMatch(s -> s.getAccuracy() >= 95.0 && s.getNetWpm() >= 80.0);
        int longestStreak = Math.max(
                gamification.getCurrentStreakDays(),
                gamification.getLongestStreakDays()
        );

        Map<String, Boolean> conditions = Map.ofEntries(
                Map.entry("first-session", !sessions.isEmpty()),
                Map.entry("ten-sessions", sessions.size() >= 10),
                Map.entry("accuracy-ace", hasAccuracyAce),
                Map.entry("speed-50", hasSpeed50),
                Map.entry("speed-80", hasSpeed80),
                Map.entry("home-row-graduate", isLessonCompleted(progressByLesson, "MOD1_LES08")),
                Map.entry("top-row-navigator", isLessonCompleted(progressByLesson, "MOD2_LES16")),
                Map.entry("three-row-sprinter", isLessonCompleted(progressByLesson, "MOD3_LES24")),
                Map.entry("certified-typist", isLessonCompleted(progressByLesson, "MOD4_LES32")),
                Map.entry("developer-architect", devCount >= 3),
                Map.entry("streak-3", longestStreak >= 3),
                Map.entry("streak-7", longestStreak >= 7)
        );

        List<AchievementDto> items = new ArrayList<>();
        long unlockedCount = 0;

        for (AchievementDef def : CATALOG) {
            UserAchievementEntity existing = unlockedMap.get(def.id());
            if (existing == null && Boolean.TRUE.equals(conditions.get(def.id()))) {
                existing = achievementRepository.save(new UserAchievementEntity(def.id(), now));
                unlockedMap.put(def.id(), existing);
            }
            boolean isUnlocked = existing != null;
            if (isUnlocked) {
                unlockedCount++;
            }
            items.add(new AchievementDto(
                    def.id(),
                    def.title(),
                    def.description(),
                    def.category(),
                    isUnlocked,
                    isUnlocked ? existing.getUnlockedAt() : null
            ));
        }

        return new AchievementsResponse(unlockedCount, CATALOG.size(), items);
    }

    private boolean isLessonCompleted(Map<String, LearningProgressEntity> progressByLesson, String lessonId) {
        LearningProgressEntity progress = progressByLesson.get(lessonId);
        return progress != null && progress.isCompleted();
    }
}
