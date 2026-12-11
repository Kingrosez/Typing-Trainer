package com.typingtrainer.learning.service;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.exception.ForbiddenOperationException;
import com.typingtrainer.dashboard.dto.DashboardSummaryResponse.UserStatusDto;
import com.typingtrainer.dashboard.service.DashboardService;
import com.typingtrainer.gamification.entity.UserRewardLedgerEntity;
import com.typingtrainer.gamification.repository.UserRewardLedgerRepository;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.LessonDefinition;
import com.typingtrainer.learning.curriculum.CurriculumCatalog.ModuleDefinition;
import com.typingtrainer.learning.curriculum.CurriculumRegistry;
import com.typingtrainer.learning.dto.LearningProgressResponse;
import com.typingtrainer.learning.dto.LearningProgressResponse.LessonProgressSummaryDto;
import com.typingtrainer.learning.dto.LearningProgressResponse.ModuleProgressDto;
import com.typingtrainer.learning.dto.LessonCompletionRequest;
import com.typingtrainer.learning.dto.LessonCompletionResponse;
import com.typingtrainer.learning.dto.LessonCompletionResponse.XpBreakdownDto;
import com.typingtrainer.learning.dto.LessonDetailResponse;
import com.typingtrainer.learning.entity.LearningProgressEntity;
import com.typingtrainer.learning.entity.LessonAttemptEntity;
import com.typingtrainer.learning.repository.LearningProgressRepository;
import com.typingtrainer.learning.repository.LessonAttemptRepository;
import com.typingtrainer.profile.entity.UserProfileEntity;
import com.typingtrainer.settings.entity.UserSettingsEntity;
import com.typingtrainer.settings.repository.UserSettingsRepository;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.telemetry.service.KeyTelemetrySupport;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.SessionPersistenceHook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class LearningService {

    public static final String SESSION_MODE_LEARNING = "LEARNING_MODE";
    public static final double PASS_ACCURACY_MIN = 90.0;
    public static final double CAPSTONE_ACCURACY_MIN = 95.0;
    public static final double THREE_STAR_ACCURACY_MIN = 98.0;
    public static final double QUALITY_GATE_MIN_SECONDS = 30.0;
    public static final double QUALITY_GATE_MIN_WORDS = 20.0;
    public static final int BONUS_FIRST_PASS_XP = 25;
    public static final int BONUS_THREE_STAR_XP = 15;
    public static final int BONUS_MODULE_MASTERY_XP = 150;

    private final CurriculumRegistry curriculumRegistry;
    private final LearningProgressRepository learningProgressRepository;
    private final LessonAttemptRepository lessonAttemptRepository;
    private final TypingSessionRepository typingSessionRepository;
    private final KeyTelemetryRepository keyTelemetryRepository;
    private final UserRewardLedgerRepository userRewardLedgerRepository;
    private final GamificationService gamificationService;
    private final SessionPersistenceHook persistenceHook;
    private final UserSettingsRepository userSettingsRepository;

    public LearningService(CurriculumRegistry curriculumRegistry,
                           LearningProgressRepository learningProgressRepository,
                           LessonAttemptRepository lessonAttemptRepository,
                           TypingSessionRepository typingSessionRepository,
                           KeyTelemetryRepository keyTelemetryRepository,
                           UserRewardLedgerRepository userRewardLedgerRepository,
                           GamificationService gamificationService) {
        this(curriculumRegistry, learningProgressRepository, lessonAttemptRepository,
                typingSessionRepository, keyTelemetryRepository, userRewardLedgerRepository,
                gamificationService, null, null);
    }

    public LearningService(CurriculumRegistry curriculumRegistry,
                           LearningProgressRepository learningProgressRepository,
                           LessonAttemptRepository lessonAttemptRepository,
                           TypingSessionRepository typingSessionRepository,
                           KeyTelemetryRepository keyTelemetryRepository,
                           UserRewardLedgerRepository userRewardLedgerRepository,
                           GamificationService gamificationService,
                           SessionPersistenceHook persistenceHook) {
        this(curriculumRegistry, learningProgressRepository, lessonAttemptRepository,
                typingSessionRepository, keyTelemetryRepository, userRewardLedgerRepository,
                gamificationService, persistenceHook, null);
    }

    @Autowired
    public LearningService(CurriculumRegistry curriculumRegistry,
                           LearningProgressRepository learningProgressRepository,
                           LessonAttemptRepository lessonAttemptRepository,
                           TypingSessionRepository typingSessionRepository,
                           KeyTelemetryRepository keyTelemetryRepository,
                           UserRewardLedgerRepository userRewardLedgerRepository,
                           GamificationService gamificationService,
                           @Autowired(required = false) SessionPersistenceHook persistenceHook,
                           @Autowired(required = false) UserSettingsRepository userSettingsRepository) {
        this.curriculumRegistry = curriculumRegistry;
        this.learningProgressRepository = learningProgressRepository;
        this.lessonAttemptRepository = lessonAttemptRepository;
        this.typingSessionRepository = typingSessionRepository;
        this.keyTelemetryRepository = keyTelemetryRepository;
        this.userRewardLedgerRepository = userRewardLedgerRepository;
        this.gamificationService = gamificationService;
        this.persistenceHook = persistenceHook != null ? persistenceHook : SessionPersistenceHook.NO_OP;
        this.userSettingsRepository = userSettingsRepository;
    }

    private int resolvePersistedDailyGoalMinutes() {
        if (userSettingsRepository != null) {
            Optional<UserSettingsEntity> stored = userSettingsRepository.findById(DashboardService.DAILY_GOAL_SETTING_KEY);
            if (stored != null && stored.isPresent()) {
                try {
                    int parsed = Integer.parseInt(stored.get().getValue().trim());
                    if (parsed >= 5 && parsed <= 240) {
                        return parsed;
                    }
                } catch (NumberFormatException ignored) {
                    // Fall back safely to default goal
                }
            }
        }
        return DashboardService.DEFAULT_DAILY_GOAL_MINUTES;
    }

    @Transactional
    public LearningProgressResponse getLearningProgress(ZoneId clientZone) {
        UUID userId = GamificationService.DEFAULT_USER_ID;
        Map<String, LearningProgressEntity> progressByLesson = ensureProgressInitialized(userId);
        String todayStr = LocalDate.now(clientZone).toString();
        Map<String, Integer> attemptsTodayByLesson = countAttemptsTodayByLesson(userId, todayStr);

        List<LessonProgressSummaryDto> lessonDtos = new ArrayList<>();
        Map<String, List<LessonProgressSummaryDto>> lessonsByModule = new HashMap<>();
        int completedTotal = 0;
        int starsTotal = 0;

        for (LessonDefinition def : curriculumRegistry.getLessons()) {
            LearningProgressEntity progress = progressByLesson.get(def.id());
            int attemptsToday = attemptsTodayByLesson.getOrDefault(def.id(), 0);
            int remainingFull = Math.max(0, 3 - attemptsToday);

            if (progress.isCompleted()) {
                completedTotal++;
            }
            starsTotal += progress.getBestStars();

            LessonProgressSummaryDto dto = new LessonProgressSummaryDto(
                    def.id(),
                    def.lessonNumber(),
                    def.moduleId(),
                    def.moduleNumber(),
                    def.orderInModule(),
                    def.title(),
                    def.learningObjective(),
                    def.targetKeys(),
                    def.isCapstone(),
                    def.prerequisiteLessonId(),
                    def.targetWpm(),
                    def.passAccuracy(),
                    def.masteryAccuracy(),
                    def.threeStarAccuracy(),
                    progress.isUnlocked(),
                    progress.isCompleted(),
                    progress.getBestStars(),
                    progress.getBestWpm(),
                    progress.getBestAccuracy(),
                    progress.getTotalAttempts(),
                    attemptsToday,
                    remainingFull,
                    progress.getFirstCompletedAt(),
                    progress.getLastPracticedAt()
            );
            lessonDtos.add(dto);
            lessonsByModule.computeIfAbsent(def.moduleId(), k -> new ArrayList<>()).add(dto);
        }

        List<ModuleProgressDto> moduleDtos = new ArrayList<>();
        for (ModuleDefinition mod : curriculumRegistry.getModules()) {
            List<LessonProgressSummaryDto> modLessons = lessonsByModule.getOrDefault(mod.id(), List.of());
            boolean modUnlocked = !modLessons.isEmpty() && modLessons.stream().anyMatch(LessonProgressSummaryDto::isUnlocked);
            LearningProgressEntity capstoneProgress = progressByLesson.get(mod.capstoneLessonId());
            boolean capstonePassed = capstoneProgress != null && capstoneProgress.isCompleted();
            int modCompleted = (int) modLessons.stream().filter(LessonProgressSummaryDto::isCompleted).count();
            int modStars = modLessons.stream().mapToInt(LessonProgressSummaryDto::bestStars).sum();

            moduleDtos.add(new ModuleProgressDto(
                    mod.id(),
                    mod.moduleNumber(),
                    mod.title(),
                    mod.description(),
                    mod.targetWpm(),
                    mod.masteryAccuracy(),
                    mod.capstoneLessonId(),
                    mod.prerequisiteModuleId(),
                    modUnlocked,
                    capstonePassed,
                    modCompleted,
                    modLessons.size(),
                    modStars,
                    modLessons.size() * 3
            ));
        }

        int totalLessons = curriculumRegistry.getLessons().size();
        int maxPossibleStars = totalLessons * 3;
        double overallPct = totalLessons > 0
                ? Math.round(((double) completedTotal / totalLessons) * 1000.0) / 10.0
                : 0.0;

        return new LearningProgressResponse(
                curriculumRegistry.getCatalogVersion(),
                totalLessons,
                completedTotal,
                starsTotal,
                maxPossibleStars,
                overallPct,
                moduleDtos,
                lessonDtos
        );
    }

    @Transactional
    public LessonDetailResponse getLessonDetail(String lessonId, ZoneId clientZone) {
        LessonDefinition def = curriculumRegistry.getLessonOrThrow(lessonId);
        UUID userId = GamificationService.DEFAULT_USER_ID;
        Map<String, LearningProgressEntity> progressByLesson = ensureProgressInitialized(userId);
        LearningProgressEntity progress = progressByLesson.get(def.id());

        String todayStr = LocalDate.now(clientZone).toString();
        int attemptsToday = lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(userId, def.id(), todayStr);
        int remainingFull = Math.max(0, 3 - attemptsToday);

        return new LessonDetailResponse(
                curriculumRegistry.getCatalogVersion(),
                def.id(),
                def.lessonNumber(),
                def.moduleId(),
                def.moduleNumber(),
                def.orderInModule(),
                def.title(),
                def.learningObjective(),
                def.targetKeys(),
                def.isCapstone(),
                def.prerequisiteLessonId(),
                def.targetWpm(),
                def.passAccuracy(),
                def.masteryAccuracy(),
                def.threeStarAccuracy(),
                def.practiceText(),
                progress.isUnlocked(),
                progress.isCompleted(),
                progress.getBestStars(),
                progress.getBestWpm(),
                progress.getBestAccuracy(),
                progress.getTotalAttempts(),
                attemptsToday,
                remainingFull,
                progress.getFirstCompletedAt(),
                progress.getLastPracticedAt(),
                def.effectiveLayoutId(),
                def.stages()
        );
    }

    @Transactional
    public LessonCompletionResponse completeLesson(String lessonId, LessonCompletionRequest request, ZoneId clientZone) {
        LessonDefinition lesson = curriculumRegistry.getLessonOrThrow(lessonId);
        UUID sessionId = parseUuidOrThrow(request.sessionId(), "Invalid sessionId UUID: " + request.sessionId());
        if (request.correctCharacters() > request.rawCharacters()) {
            throw new IllegalArgumentException("Correct characters cannot exceed raw characters");
        }

        UUID userId = GamificationService.DEFAULT_USER_ID;
        Map<String, LearningProgressEntity> progressByLesson = ensureProgressInitialized(userId);

        // 1. Idempotency & cross-mode session conflict detection
        Optional<LessonAttemptEntity> existingAttemptOpt = lessonAttemptRepository.findBySessionId(sessionId);
        if (existingAttemptOpt.isPresent()) {
            LessonAttemptEntity existingAttempt = existingAttemptOpt.get();
            if (!isAttemptPayloadIdentical(existingAttempt, lessonId, request)) {
                throw new ConflictException("Conflicting lesson completion payload for session ID: " + sessionId);
            }
            return buildReplayResponse(existingAttempt, lesson, progressByLesson, userId);
        }

        if (typingSessionRepository.findById(sessionId).isPresent()) {
            throw new ConflictException("Session ID already exists for another session mode: " + sessionId);
        }

        // 2. Enforce unlock prerequisite state before recording attempt
        LearningProgressEntity progress = progressByLesson.get(lesson.id());
        if (progress == null || !progress.isUnlocked()) {
            throw new ForbiddenOperationException("Lesson " + lesson.id() + " is locked until prerequisites are completed");
        }

        // 3. Evaluate deterministic stars, lesson pass, and module capstone gating (D5 §2)
        int starsEarned = evaluateStars(request.accuracy(), request.netWpm(), lesson.targetWpm());
        boolean capstonePassed = lesson.isCapstone()
                && starsEarned >= 2
                && request.accuracy() >= CAPSTONE_ACCURACY_MIN
                && request.netWpm() >= lesson.targetWpm();
        boolean isPassed = lesson.isCapstone() ? capstonePassed : starsEarned >= 1;

        Instant completedAt = Instant.now();
        List<KeyTelemetryEntity> telemetryEntities = KeyTelemetrySupport.validateAndBuildEntities(
                sessionId, request.keyTelemetry(), request.telemetryOverflow(), completedAt
        );

        // 4. Calculate authoritative XP via GamificationService + D5 diminishing returns & milestones
        LocalDate localDate = LocalDate.now(clientZone);
        String localPracticeDate = localDate.toString();
        int priorAttemptsToday = lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate(
                userId, lesson.id(), localPracticeDate
        );
        int attemptNumberToday = priorAttemptsToday + 1;
        double diminishingFactor = getDiminishingReturnsFactor(attemptNumberToday);

        double wordsTyped = request.correctCharacters() / 5.0;
        boolean qualityGateMet = request.durationSeconds() >= QUALITY_GATE_MIN_SECONDS
                && wordsTyped >= QUALITY_GATE_MIN_WORDS;

        int rawBaseXp = gamificationService.calculateBaseXp(request.correctCharacters(), request.durationSeconds());
        double accuracyMultiplier = gamificationService.getAccuracyMultiplier(request.accuracy());
        int adjustedBaseXp = gamificationService.calculateAdjustedBaseXp(rawBaseXp, request.accuracy());
        int diminishedBaseXp = qualityGateMet
                ? gamificationService.applyDiminishingReturns(adjustedBaseXp, attemptNumberToday)
                : 0;

        // 5. Persist underlying typing session + telemetry for unified Dashboard & D6 analytics
        String passageText = request.passage() != null && !request.passage().isBlank()
                ? request.passage()
                : lesson.practiceText();

        // Save TypingSession first cleanly so FK on lesson_attempts & key_telemetry succeeds
        int sessionTotalXp = diminishedBaseXp;
        TypingSessionEntity sessionEntity = new TypingSessionEntity(
                sessionId,
                request.grossWpm(),
                request.netWpm(),
                request.accuracy(),
                request.totalErrors(),
                request.rawCharacters(),
                request.correctCharacters(),
                request.durationSeconds(),
                passageText,
                completedAt,
                SESSION_MODE_LEARNING,
                0, // defaults cleanly to 60 in entity ctor guard; Learning never enters 15s/60s benchmarks
                false,
                sessionTotalXp
        );
        typingSessionRepository.save(sessionEntity);

        if (!telemetryEntities.isEmpty()) {
            keyTelemetryRepository.saveAll(telemetryEntities);
        }

        // 6. Award XP idempotently via UserRewardLedger
        if (diminishedBaseXp > 0) {
            gamificationService.awardReward(
                    userId,
                    "SESSION_" + sessionId,
                    sessionId.toString(),
                    "LEARNING_BASE_XP",
                    diminishedBaseXp
            );
        }

        int firstTimeBonusXp = 0;
        if (starsEarned >= 1 && gamificationService.awardReward(
                userId,
                "LESSON_FIRST_PASS_" + userId + "_" + lesson.id(),
                sessionId.toString(),
                "LESSON_FIRST_PASS",
                BONUS_FIRST_PASS_XP
        )) {
            firstTimeBonusXp = BONUS_FIRST_PASS_XP;
        }

        int threeStarBonusXp = 0;
        if (starsEarned == 3 && gamificationService.awardReward(
                userId,
                "LESSON_3STAR_" + userId + "_" + lesson.id(),
                sessionId.toString(),
                "LESSON_3STAR",
                BONUS_THREE_STAR_XP
        )) {
            threeStarBonusXp = BONUS_THREE_STAR_XP;
        }

        int moduleMasteryBonusXp = 0;
        if (lesson.isCapstone() && capstonePassed && gamificationService.awardReward(
                userId,
                "MODULE_MASTERY_" + userId + "_" + lesson.moduleId(),
                sessionId.toString(),
                "MODULE_MASTERY",
                BONUS_MODULE_MASTERY_XP
        )) {
            moduleMasteryBonusXp = BONUS_MODULE_MASTERY_XP;
        }

        // Daily goal evaluation uses cumulative practice seconds across ALL session modes
        int dailyGoalMinutes = resolvePersistedDailyGoalMinutes();
        Instant startOfDay = localDate.atStartOfDay(clientZone).toInstant();
        double completedSecondsToday = typingSessionRepository.findSessionsSince(startOfDay).stream()
                .mapToDouble(TypingSessionEntity::getDurationSeconds)
                .sum();
        int dailyGoalBonusXp = 0;
        if (gamificationService.checkAndAwardDailyGoalBonus(
                userId, localDate, completedSecondsToday, dailyGoalMinutes
        )) {
            dailyGoalBonusXp = GamificationService.DAILY_GOAL_BONUS_XP;
        }
        if (completedSecondsToday >= dailyGoalMinutes * 60.0) {
            gamificationService.evaluateDailyStreak(userId, localDate, true);
        }

        int totalXpAwarded = diminishedBaseXp + firstTimeBonusXp + threeStarBonusXp + moduleMasteryBonusXp + dailyGoalBonusXp;

        // 7. Save immutable lesson attempt log
        LessonAttemptEntity attemptEntity = new LessonAttemptEntity(
                UUID.randomUUID(),
                userId,
                sessionId,
                lesson.id(),
                lesson.moduleId(),
                localPracticeDate,
                starsEarned,
                isPassed,
                capstonePassed,
                request.grossWpm(),
                request.netWpm(),
                request.accuracy(),
                request.totalErrors(),
                request.rawCharacters(),
                request.correctCharacters(),
                request.durationSeconds(),
                totalXpAwarded,
                attemptNumberToday,
                completedAt
        );
        lessonAttemptRepository.save(attemptEntity);

        // 8. Monotonically update progress & strictly unlock dependents only on valid pass/capstone mastery
        progress.setTotalAttempts(progress.getTotalAttempts() + 1);
        progress.setLastPracticedAt(completedAt);
        progress.setBestStars(Math.max(progress.getBestStars(), starsEarned));
        progress.setBestWpm(Math.max(progress.getBestWpm(), request.netWpm()));
        progress.setBestAccuracy(Math.max(progress.getBestAccuracy(), request.accuracy()));
        if (isPassed) {
            if (!progress.isCompleted()) {
                progress.setCompleted(true);
                progress.setFirstCompletedAt(completedAt);
            }
        }
        progress.setUpdatedAt(completedAt);
        learningProgressRepository.save(progress);

        List<String> unlockedLessonIds = new ArrayList<>();
        if (isPassed) {
            for (LessonDefinition nextDef : curriculumRegistry.getLessonsUnlockedBy(lesson.id())) {
                LearningProgressEntity nextProgress = progressByLesson.get(nextDef.id());
                if (nextProgress != null && !nextProgress.isUnlocked()) {
                    nextProgress.setUnlocked(true);
                    nextProgress.setUpdatedAt(completedAt);
                    learningProgressRepository.save(nextProgress);
                    unlockedLessonIds.add(nextDef.id());
                }
            }
        }

        persistenceHook.onPostPersistence(sessionEntity, null);

        UserStatusDto updatedStatus = gamificationService.getUserStatus(userId);
        XpBreakdownDto breakdown = new XpBreakdownDto(
                rawBaseXp,
                accuracyMultiplier,
                adjustedBaseXp,
                diminishedBaseXp,
                qualityGateMet,
                firstTimeBonusXp,
                threeStarBonusXp,
                moduleMasteryBonusXp,
                dailyGoalBonusXp
        );

        return new LessonCompletionResponse(
                sessionId.toString(),
                lesson.id(),
                lesson.moduleId(),
                starsEarned,
                progress.getBestStars(),
                progress.isCompleted(),
                isPassed,
                capstonePassed,
                unlockedLessonIds,
                totalXpAwarded,
                breakdown,
                attemptNumberToday,
                diminishingFactor,
                false,
                updatedStatus
        );
    }

    /**
     * Authoritative D5 §2 Star-Rating Decision Table.
     */
    public static int evaluateStars(double accuracy, double netWpm, double targetWpm) {
        if (accuracy < PASS_ACCURACY_MIN) {
            return 0;
        }
        if (accuracy >= THREE_STAR_ACCURACY_MIN) {
            return netWpm >= targetWpm ? 3 : 2;
        }
        if (accuracy >= CAPSTONE_ACCURACY_MIN) {
            return netWpm >= targetWpm ? 2 : 1;
        }
        return 1;
    }

    public static double getDiminishingReturnsFactor(int attemptNumberToday) {
        if (attemptNumberToday <= 3) {
            return 1.0;
        }
        if (attemptNumberToday <= 5) {
            return 0.5;
        }
        return 0.0;
    }

    private Map<String, LearningProgressEntity> ensureProgressInitialized(UUID userId) {
        gamificationService.getOrCreateGamification(userId);

        List<LearningProgressEntity> existing = learningProgressRepository.findByUserId(userId);
        Map<String, LearningProgressEntity> map = new HashMap<>();
        for (LearningProgressEntity entity : existing) {
            map.put(entity.getLessonId(), entity);
        }

        Instant now = Instant.now();
        List<LearningProgressEntity> missing = new ArrayList<>();
        for (LessonDefinition def : curriculumRegistry.getLessons()) {
            if (!map.containsKey(def.id())) {
                boolean initialUnlock = def.prerequisiteLessonId() == null;
                LearningProgressEntity created = new LearningProgressEntity(
                        userId, def.id(), def.moduleId(), initialUnlock, now
                );
                missing.add(created);
                map.put(def.id(), created);
            }
        }
        if (!missing.isEmpty()) {
            learningProgressRepository.saveAll(missing);
        }
        return map;
    }

    private Map<String, Integer> countAttemptsTodayByLesson(UUID userId, String localPracticeDate) {
        List<LessonAttemptEntity> todayAttempts = lessonAttemptRepository.findByUserIdAndLocalPracticeDate(userId, localPracticeDate);
        Map<String, Integer> counts = new HashMap<>();
        for (LessonAttemptEntity attempt : todayAttempts) {
            counts.merge(attempt.getLessonId(), 1, Integer::sum);
        }
        return counts;
    }

    private boolean isAttemptPayloadIdentical(LessonAttemptEntity existing, String lessonId, LessonCompletionRequest request) {
        if (!existing.getLessonId().equals(lessonId)) return false;
        if (Double.compare(existing.getGrossWpm(), request.grossWpm()) != 0) return false;
        if (Double.compare(existing.getNetWpm(), request.netWpm()) != 0) return false;
        if (Double.compare(existing.getAccuracy(), request.accuracy()) != 0) return false;
        if (existing.getTotalErrors() != request.totalErrors()) return false;
        if (existing.getRawCharacters() != request.rawCharacters()) return false;
        if (existing.getCorrectCharacters() != request.correctCharacters()) return false;
        if (Double.compare(existing.getDurationSeconds(), request.durationSeconds()) != 0) return false;

        if (request.passage() != null && !request.passage().isBlank()) {
            Optional<TypingSessionEntity> linkedSession = typingSessionRepository.findById(existing.getSessionId());
            if (linkedSession.isPresent() && !linkedSession.get().getPassage().equals(request.passage())) {
                return false;
            }
        }

        List<KeyTelemetryEntity> existingTelemetry = keyTelemetryRepository.findBySessionId(existing.getSessionId().toString());
        return KeyTelemetrySupport.matchesPersistedTelemetry(
                existingTelemetry, request.keyTelemetry(), request.telemetryOverflow()
        );
    }

    private LessonCompletionResponse buildReplayResponse(
            LessonAttemptEntity attempt,
            LessonDefinition lesson,
            Map<String, LearningProgressEntity> progressByLesson,
            UUID userId
    ) {
        LearningProgressEntity progress = progressByLesson.get(lesson.id());
        List<UserRewardLedgerEntity> ledgerEntries = userRewardLedgerRepository.findBySessionId(attempt.getSessionId().toString());

        int diminishedBaseXp = 0;
        int firstTimeBonusXp = 0;
        int threeStarBonusXp = 0;
        int moduleMasteryBonusXp = 0;
        for (UserRewardLedgerEntity entry : ledgerEntries) {
            switch (entry.getRewardType()) {
                case "LEARNING_BASE_XP" -> diminishedBaseXp += entry.getXpAmount();
                case "LESSON_FIRST_PASS" -> firstTimeBonusXp += entry.getXpAmount();
                case "LESSON_3STAR" -> threeStarBonusXp += entry.getXpAmount();
                case "MODULE_MASTERY" -> moduleMasteryBonusXp += entry.getXpAmount();
                default -> { }
            }
        }

        int sessionSum = diminishedBaseXp + firstTimeBonusXp + threeStarBonusXp + moduleMasteryBonusXp;
        int dailyGoalBonusXp = Math.max(0, attempt.getXpAwarded() - sessionSum);

        int rawBaseXp = gamificationService.calculateBaseXp(attempt.getCorrectCharacters(), attempt.getDurationSeconds());
        double accuracyMultiplier = gamificationService.getAccuracyMultiplier(attempt.getAccuracy());
        int adjustedBaseXp = gamificationService.calculateAdjustedBaseXp(rawBaseXp, attempt.getAccuracy());
        boolean qualityGateMet = attempt.getDurationSeconds() >= QUALITY_GATE_MIN_SECONDS
                && (attempt.getCorrectCharacters() / 5.0) >= QUALITY_GATE_MIN_WORDS;

        XpBreakdownDto breakdown = new XpBreakdownDto(
                rawBaseXp,
                accuracyMultiplier,
                adjustedBaseXp,
                diminishedBaseXp,
                qualityGateMet,
                firstTimeBonusXp,
                threeStarBonusXp,
                moduleMasteryBonusXp,
                dailyGoalBonusXp
        );

        List<String> unlockedLessonIds = new ArrayList<>();
        if (attempt.isPassed()) {
            for (LessonDefinition dep : curriculumRegistry.getLessonsUnlockedBy(lesson.id())) {
                LearningProgressEntity depProgress = progressByLesson.get(dep.id());
                if (depProgress != null && depProgress.isUnlocked()) {
                    unlockedLessonIds.add(dep.id());
                }
            }
        }

        return new LessonCompletionResponse(
                attempt.getSessionId().toString(),
                lesson.id(),
                lesson.moduleId(),
                attempt.getStarsEarned(),
                progress != null ? progress.getBestStars() : attempt.getStarsEarned(),
                progress != null && progress.isCompleted(),
                attempt.isPassed(),
                attempt.isCapstonePassed(),
                unlockedLessonIds,
                attempt.getXpAwarded(),
                breakdown,
                attempt.getAttemptNumberToday(),
                getDiminishingReturnsFactor(attempt.getAttemptNumberToday()),
                true,
                gamificationService.getUserStatus(userId)
        );
    }

    private UUID parseUuidOrThrow(String rawUuid, String errorMessage) {
        try {
            return UUID.fromString(rawUuid);
        } catch (Exception ex) {
            throw new IllegalArgumentException(errorMessage);
        }
    }
}
