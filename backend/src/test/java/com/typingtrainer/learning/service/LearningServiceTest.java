package com.typingtrainer.learning.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.exception.ForbiddenOperationException;
import com.typingtrainer.gamification.entity.UserGamificationEntity;
import com.typingtrainer.gamification.repository.UserGamificationRepository;
import com.typingtrainer.gamification.repository.UserRewardLedgerRepository;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.learning.curriculum.CurriculumRegistry;
import com.typingtrainer.learning.dto.LessonCompletionRequest;
import com.typingtrainer.learning.dto.LessonCompletionResponse;
import com.typingtrainer.learning.entity.LearningProgressEntity;
import com.typingtrainer.learning.entity.LessonAttemptEntity;
import com.typingtrainer.learning.repository.LearningProgressRepository;
import com.typingtrainer.learning.repository.LessonAttemptRepository;
import com.typingtrainer.profile.entity.UserProfileEntity;
import com.typingtrainer.profile.repository.UserProfileRepository;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LearningServiceTest {

    @Mock
    private LearningProgressRepository learningProgressRepository;
    @Mock
    private LessonAttemptRepository lessonAttemptRepository;
    @Mock
    private TypingSessionRepository typingSessionRepository;
    @Mock
    private KeyTelemetryRepository keyTelemetryRepository;
    @Mock
    private UserRewardLedgerRepository userRewardLedgerRepository;
    @Mock
    private UserProfileRepository userProfileRepository;
    @Mock
    private UserGamificationRepository userGamificationRepository;

    private CurriculumRegistry curriculumRegistry;
    private GamificationService gamificationService;
    private LearningService learningService;

    private final UUID defaultUserId = GamificationService.DEFAULT_USER_ID;

    @BeforeEach
    void setUp() {
        curriculumRegistry = new CurriculumRegistry(new ObjectMapper());
        gamificationService = new GamificationService(
                userProfileRepository, userGamificationRepository, userRewardLedgerRepository
        );
        learningService = new LearningService(
                curriculumRegistry, learningProgressRepository, lessonAttemptRepository,
                typingSessionRepository, keyTelemetryRepository, userRewardLedgerRepository,
                gamificationService
        );

        lenient().when(userProfileRepository.findById(defaultUserId))
                .thenReturn(Optional.of(new UserProfileEntity(defaultUserId, "Typist", Instant.now(), Instant.now())));
        lenient().when(userGamificationRepository.findById(defaultUserId))
                .thenReturn(Optional.of(new UserGamificationEntity(
                        defaultUserId, 0, 1, "Novice", 0, 0, 0, null, Instant.now()
                )));
        lenient().when(userGamificationRepository.save(any(UserGamificationEntity.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    @ParameterizedTest(name = "acc={0}, wpm={1}, target={2} -> stars={3}")
    @CsvSource({
            "89.9, 60.0, 20.0, 0",
            "90.0, 10.0, 20.0, 1",
            "94.9, 50.0, 20.0, 1",
            "95.0, 19.9, 20.0, 1",
            "95.0, 20.0, 20.0, 2",
            "97.9, 25.0, 20.0, 2",
            "98.0, 19.9, 20.0, 2",
            "98.0, 20.0, 20.0, 3",
            "99.5, 40.0, 30.0, 3"
    })
    void evaluateStars_matchesExhaustiveD5TruthTable(double acc, double wpm, double targetWpm, int expectedStars) {
        assertThat(LearningService.evaluateStars(acc, wpm, targetWpm)).isEqualTo(expectedStars);
    }

    @Test
    void completeLesson_blocksLockedLessonWith403() {
        List<LearningProgressEntity> seeded = seedProgress("MOD1_LES01");
        when(learningProgressRepository.findByUserId(defaultUserId)).thenReturn(seeded);

        LessonCompletionRequest request = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 25.0, 24.0, 96.0, 1, 310, 300, 180.0, "text"
        );

        assertThatThrownBy(() -> learningService.completeLesson("MOD1_LES02", request, ZoneId.of("UTC")))
                .isInstanceOf(ForbiddenOperationException.class)
                .hasMessageContaining("locked");

        verify(typingSessionRepository, never()).save(any());
        verify(lessonAttemptRepository, never()).save(any());
    }

    @Test
    void completeLesson_capstoneRequiresBothAccuracyAndSpeedTargetBeforeUnlockingNextModule() {
        List<LearningProgressEntity> seeded = seedProgress("MOD1_LES08"); // Capstone Lesson 08 unlocked
        Map<String, LearningProgressEntity> byId = new HashMap<>();
        seeded.forEach(p -> byId.put(p.getLessonId(), p));

        when(learningProgressRepository.findByUserId(defaultUserId)).thenReturn(seeded);
        when(lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(any(), any(), any())).thenReturn(0);
        when(userRewardLedgerRepository.findByRewardEventId(any())).thenReturn(Optional.empty());

        // Case 1: High accuracy (98.5% -> 2 stars!) BUT netWpm 19.9 < 20.0 target -> Module 2 MUST stay locked!
        LessonCompletionRequest speedShortRequest = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 21.0, 19.9, 98.5, 0, 300, 300, 180.0, "cap"
        );
        LessonCompletionResponse shortResp = learningService.completeLesson("MOD1_LES08", speedShortRequest, ZoneId.of("UTC"));

        assertThat(shortResp.starsEarned()).isEqualTo(2);
        assertThat(shortResp.isPassed()).isFalse();
        assertThat(shortResp.capstonePassed()).isFalse();
        assertThat(shortResp.unlockedLessonIds()).isEmpty();
        assertThat(byId.get("MOD2_LES09").isUnlocked()).isFalse();
        assertThat(shortResp.xpBreakdown().moduleMasteryBonusXp()).isZero();

        // Case 2: Pass Capstone (>= 95% accuracy AND >= 20.0 WPM) -> Unlocks MOD2_LES09 & grants +150 Module Bonus!
        LessonCompletionRequest passingRequest = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 25.0, 22.0, 96.0, 1, 310, 300, 180.0, "cap"
        );
        LessonCompletionResponse passResp = learningService.completeLesson("MOD1_LES08", passingRequest, ZoneId.of("UTC"));

        assertThat(passResp.starsEarned()).isEqualTo(2);
        assertThat(passResp.isPassed()).isTrue();
        assertThat(passResp.capstonePassed()).isTrue();
        assertThat(passResp.unlockedLessonIds()).containsExactly("MOD2_LES09");
        assertThat(byId.get("MOD2_LES09").isUnlocked()).isTrue();
        assertThat(passResp.xpBreakdown().moduleMasteryBonusXp()).isEqualTo(150);
    }

    @Test
    void completeLesson_m4Po06RetainsTwoStarMasteryRequirementAndDoesNotMarkOneStarCapstoneCompleted() {
        List<LearningProgressEntity> seeded = seedProgress("MOD1_LES08"); // Capstone Lesson 08 unlocked
        Map<String, LearningProgressEntity> byId = new HashMap<>();
        seeded.forEach(p -> byId.put(p.getLessonId(), p));

        when(learningProgressRepository.findByUserId(defaultUserId)).thenReturn(seeded);
        when(lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(any(), any(), any())).thenReturn(0);
        when(userRewardLedgerRepository.findByRewardEventId(any())).thenReturn(Optional.empty());

        // 1-star attempt on Capstone (92.5% Acc >= 90%, netWpm 24.0 >= 20.0 target):
        // M4-PO-06 keeps isPassed=false, capstonePassed=false, is_completed=false, and next module locked.
        LessonCompletionRequest oneStarAccCapstone = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 25.0, 24.0, 92.5, 5, 320, 296, 180.0, "cap"
        );
        LessonCompletionResponse oneStarResp = learningService.completeLesson(
                "MOD1_LES08", oneStarAccCapstone, ZoneId.of("UTC")
        );

        assertThat(oneStarResp.starsEarned()).isEqualTo(1);
        assertThat(oneStarResp.isPassed()).isFalse();
        assertThat(oneStarResp.capstonePassed()).isFalse();
        assertThat(oneStarResp.unlockedLessonIds()).isEmpty();
        assertThat(oneStarResp.xpBreakdown().moduleMasteryBonusXp()).isZero();
        assertThat(byId.get("MOD1_LES08").getBestStars()).isEqualTo(1);
        assertThat(byId.get("MOD1_LES08").getTotalAttempts()).isEqualTo(1);
        assertThat(byId.get("MOD1_LES08").isCompleted()).isFalse();
        assertThat(byId.get("MOD1_LES08").getFirstCompletedAt()).isNull();
        assertThat(byId.get("MOD2_LES09").isUnlocked()).isFalse();

        // Speed-short Capstone (96.0% Acc, netWpm 19.9 < 20.0 target -> 1 star): also incomplete & locked
        LessonCompletionRequest speedShortOneStar = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 20.5, 19.9, 96.0, 2, 310, 298, 180.0, "cap"
        );
        LessonCompletionResponse shortResp = learningService.completeLesson(
                "MOD1_LES08", speedShortOneStar, ZoneId.of("UTC")
        );

        assertThat(shortResp.starsEarned()).isEqualTo(1);
        assertThat(shortResp.isPassed()).isFalse();
        assertThat(shortResp.capstonePassed()).isFalse();
        assertThat(byId.get("MOD1_LES08").isCompleted()).isFalse();
        assertThat(byId.get("MOD2_LES09").isUnlocked()).isFalse();
    }

    @Test
    void completeLesson_enforcesMinimumQualityGateAndDiminishingReturns() {
        List<LearningProgressEntity> seeded = seedProgress("MOD1_LES01");
        when(learningProgressRepository.findByUserId(defaultUserId)).thenReturn(seeded);
        when(userRewardLedgerRepository.findByRewardEventId(any())).thenReturn(Optional.empty());

        // Quality gate fail (< 30s or < 20 words) -> 0 Base XP even on 1st attempt of day
        when(lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(any(), any(), any())).thenReturn(0);
        LessonCompletionRequest shortDrill = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 30.0, 30.0, 99.0, 0, 50, 50, 20.0, "ff jj"
        );
        LessonCompletionResponse shortResp = learningService.completeLesson("MOD1_LES01", shortDrill, ZoneId.of("UTC"));
        assertThat(shortResp.xpBreakdown().qualityGateMet()).isFalse();
        assertThat(shortResp.xpBreakdown().diminishedBaseXp()).isZero();
        assertThat(shortResp.xpBreakdown().firstTimeBonusXp()).isEqualTo(25);
        assertThat(shortResp.xpBreakdown().threeStarBonusXp()).isEqualTo(15);

        // Attempt 4 of day (priorAttemptsToday = 3 -> attemptNumberToday = 4 -> 50% diminishing factor)
        when(lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(any(), any(), any())).thenReturn(3);
        LessonCompletionRequest attempt4 = new LessonCompletionRequest(
                UUID.randomUUID().toString(), 24.0, 22.0, 96.5, 2, 310, 300, 180.0, "ff jj"
        );
        LessonCompletionResponse resp4 = learningService.completeLesson("MOD1_LES01", attempt4, ZoneId.of("UTC"));
        assertThat(resp4.attemptNumberToday()).isEqualTo(4);
        assertThat(resp4.diminishingReturnsFactor()).isEqualTo(0.5);
        assertThat(resp4.xpBreakdown().adjustedBaseXp()).isEqualTo(32); // 27 * 1.20 = 32
        assertThat(resp4.xpBreakdown().diminishedBaseXp()).isEqualTo(16); // 32 * 0.5 = 16

        // Attempt 6 of day (priorAttemptsToday = 5 -> attemptNumberToday = 6 -> 0 Base XP)
        when(lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(any(), any(), any())).thenReturn(5);
        LessonCompletionResponse resp6 = learningService.completeLesson("MOD1_LES01",
                new LessonCompletionRequest(UUID.randomUUID().toString(), 24.0, 22.0, 96.5, 2, 310, 300, 180.0, "ff jj"),
                ZoneId.of("UTC"));
        assertThat(resp6.attemptNumberToday()).isEqualTo(6);
        assertThat(resp6.diminishingReturnsFactor()).isZero();
        assertThat(resp6.xpBreakdown().diminishedBaseXp()).isZero();
    }

    @Test
    void completeLesson_conflictingSessionIdThrowsConflictException() {
        List<LearningProgressEntity> seeded = seedProgress("MOD1_LES01");
        when(learningProgressRepository.findByUserId(defaultUserId)).thenReturn(seeded);

        UUID existingSessionId = UUID.randomUUID();
        LessonAttemptEntity stored = new LessonAttemptEntity(
                UUID.randomUUID(), defaultUserId, existingSessionId, "MOD1_LES01", "MODULE_1",
                "2026-11-25", 2, true, false, 24.0, 22.0, 96.5, 2, 310, 300, 180.0, 57, 1, Instant.now()
        );
        when(lessonAttemptRepository.findBySessionId(existingSessionId)).thenReturn(Optional.of(stored));

        // Different netWpm (28.0 vs 22.0) with same sessionId -> 409 Conflict
        LessonCompletionRequest conflictReq = new LessonCompletionRequest(
                existingSessionId.toString(), 29.0, 28.0, 96.5, 2, 310, 300, 180.0, "ff jj"
        );
        assertThatThrownBy(() -> learningService.completeLesson("MOD1_LES01", conflictReq, ZoneId.of("UTC")))
                .isInstanceOf(ConflictException.class);
    }

    private List<LearningProgressEntity> seedProgress(String unlockedUpToId) {
        int targetNum = curriculumRegistry.getLessonOrThrow(unlockedUpToId).lessonNumber();
        Instant now = Instant.now();
        return curriculumRegistry.getLessons().stream()
                .map(def -> new LearningProgressEntity(
                        defaultUserId, def.id(), def.moduleId(), def.lessonNumber() <= targetNum, now
                ))
                .toList();
    }
}
