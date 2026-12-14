package com.typingtrainer.typing.service;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.response.PagedResponse;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.telemetry.service.KeyTelemetrySupport;
import com.typingtrainer.typing.dto.SessionSubmissionOutcome;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.SessionFingerprintService.CanonicalFingerprintResult;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class TypingSessionService {

    private final TypingSessionRepository typingSessionRepository;
    private final GamificationService gamificationService;
    private final KeyTelemetryRepository keyTelemetryRepository;
    private final SessionFingerprintService sessionFingerprintService;
    private final SessionPersistenceHook persistenceHook;
    private final TransactionTemplate writeTransactionTemplate;
    private final TransactionTemplate readTransactionTemplate;

    public TypingSessionService(TypingSessionRepository typingSessionRepository,
                                GamificationService gamificationService,
                                KeyTelemetryRepository keyTelemetryRepository) {
        this(typingSessionRepository, gamificationService, keyTelemetryRepository,
                new SessionFingerprintService(), null, null);
    }

    public TypingSessionService(TypingSessionRepository typingSessionRepository,
                                GamificationService gamificationService,
                                KeyTelemetryRepository keyTelemetryRepository,
                                SessionPersistenceHook persistenceHook) {
        this(typingSessionRepository, gamificationService, keyTelemetryRepository,
                new SessionFingerprintService(), persistenceHook, null);
    }

    @Autowired
    public TypingSessionService(TypingSessionRepository typingSessionRepository,
                                GamificationService gamificationService,
                                KeyTelemetryRepository keyTelemetryRepository,
                                SessionFingerprintService sessionFingerprintService,
                                @Autowired(required = false) SessionPersistenceHook persistenceHook,
                                @Autowired(required = false) PlatformTransactionManager transactionManager) {
        this.typingSessionRepository = typingSessionRepository;
        this.gamificationService = gamificationService;
        this.keyTelemetryRepository = keyTelemetryRepository;
        this.sessionFingerprintService = sessionFingerprintService != null
                ? sessionFingerprintService
                : new SessionFingerprintService();
        this.persistenceHook = persistenceHook != null ? persistenceHook : SessionPersistenceHook.NO_OP;
        if (transactionManager != null) {
            TransactionTemplate writeTx = new TransactionTemplate(transactionManager);
            writeTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            writeTx.setReadOnly(false);
            this.writeTransactionTemplate = writeTx;

            TransactionTemplate readTx = new TransactionTemplate(transactionManager);
            readTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            readTx.setReadOnly(true);
            this.readTransactionTemplate = readTx;
        } else {
            this.writeTransactionTemplate = null;
            this.readTransactionTemplate = null;
        }
    }

    public PagedResponse<TypingSessionResponse> getRecentSessions(int page, int size, String sort) {
        String[] sortParts = sort.split(",");
        String sortField = sortParts[0];
        Sort.Direction direction = sortParts.length > 1 && "desc".equalsIgnoreCase(sortParts[1])
                ? Sort.Direction.DESC : Sort.Direction.ASC;

        int boundedSize = Math.max(1, Math.min(size, 100));
        int pageNumber = Math.max(0, page);

        // Retrieve candidate dataset
        List<TypingSessionEntity> allSessions = typingSessionRepository.findAll();
        if (allSessions == null) {
            allSessions = List.of();
        }

        // Build deterministic comparator: primary field + secondary tie-breaker by ID
        java.util.Comparator<TypingSessionEntity> comparator;
        if ("completedAt".equalsIgnoreCase(sortField)) {
            java.util.Comparator<Instant> instantComp = direction == Sort.Direction.DESC
                    ? java.util.Comparator.reverseOrder() : java.util.Comparator.naturalOrder();
            java.util.Comparator<UUID> idComp = direction == Sort.Direction.DESC
                    ? java.util.Comparator.reverseOrder() : java.util.Comparator.naturalOrder();

            comparator = java.util.Comparator.comparing(TypingSessionEntity::getCompletedAt, instantComp)
                    .thenComparing(TypingSessionEntity::getId, idComp);
        } else {
            comparator = switch (sortField.toLowerCase(java.util.Locale.ROOT)) {
                case "netwpm" -> java.util.Comparator.comparingDouble(TypingSessionEntity::getNetWpm);
                case "grosswpm" -> java.util.Comparator.comparingDouble(TypingSessionEntity::getGrossWpm);
                case "accuracy" -> java.util.Comparator.comparingDouble(TypingSessionEntity::getAccuracy);
                case "durationseconds" -> java.util.Comparator.comparingDouble(TypingSessionEntity::getDurationSeconds);
                default -> java.util.Comparator.comparing(TypingSessionEntity::getCompletedAt);
            };
            if (direction == Sort.Direction.DESC) {
                comparator = comparator.reversed();
            }
            comparator = comparator.thenComparing(TypingSessionEntity::getId);
        }

        // 1. Sort globally using Instant.compareTo() and tie-breaker ID before pagination
        List<TypingSessionEntity> sortedAll = allSessions.stream()
                .sorted(comparator)
                .toList();

        // 2. Compute pagination metrics
        long totalElements = sortedAll.size();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / boundedSize);

        // 3. Slice page boundaries after global sorting
        int fromIndex = pageNumber * boundedSize;
        List<TypingSessionResponse> pageContent;
        if (fromIndex >= totalElements) {
            pageContent = List.of();
        } else {
            int toIndex = (int) Math.min(fromIndex + boundedSize, totalElements);
            pageContent = sortedAll.subList(fromIndex, toIndex).stream()
                    .map(this::toResponse)
                    .toList();
        }

        return new PagedResponse<>(
                pageContent,
                pageNumber,
                boundedSize,
                totalElements,
                totalPages
        );
    }

    public Optional<TypingSessionResponse> getSession(String id) {
        return typingSessionRepository.findById(UUID.fromString(id))
                .map(this::toResponse);
    }

    /**
     * Determines whether a test session qualifies as an official benchmark for Personal Best records
     * per approved PO-253-07 Option B (Sprint and Standard Benchmark Eligibility Parity) and REV-13 duration gate:
     * 1. Official 60-Second Standard Benchmark (personalBest category: best60sWpm):
     *    - non-blank sessionMode == TYPING_TEST (or TYPING-TEST), duration target == 60,
     *      durationSeconds >= 59.0 (target - 1.0s scheduling tolerance), approved standard corpus
     *      (STANDARD, COMMON, COMMON_WORDS, QUOTES, SENTENCES; CODE, CUSTOM & blank excluded),
     *      accuracy >= 95.0%, 0 <= pauseCount <= 2, 0.0 <= cumulativePauseSeconds <= 60.0s.
     * 2. Official 15-Second Sprint Benchmark (personalBest category: best15sWpm):
     *    - non-blank sessionMode == TYPING_TEST (or TYPING-TEST), duration target == 15,
     *      durationSeconds >= 14.0 (target - 1.0s scheduling tolerance), approved standard corpus
     *      (CODE, CUSTOM & blank excluded), accuracy >= 95.0%, with no pause-count or cumulative
     *      pause-duration restriction.
     * 3. Excluded modes, corpora & blanks: CODE, CUSTOM, blank/whitespace strings, LEARNING_MODE,
     *    DEVELOPER_MODE, insufficient elapsed duration, and non-15/60 target durations.
     */
    public boolean evaluateBenchmarkEligibility(double accuracy, int durationTarget, String corpusType,
                                                int pauseCount, double cumulativePauseSeconds) {
        return evaluateBenchmarkEligibility(
                accuracy, durationTarget, corpusType, pauseCount, cumulativePauseSeconds,
                "TYPING_TEST", (double) durationTarget
        );
    }

    public boolean evaluateBenchmarkEligibility(double accuracy, int durationTarget, String corpusType,
                                                int pauseCount, double cumulativePauseSeconds, String sessionMode) {
        return evaluateBenchmarkEligibility(
                accuracy, durationTarget, corpusType, pauseCount, cumulativePauseSeconds,
                sessionMode, (double) durationTarget
        );
    }

    public boolean evaluateBenchmarkEligibility(double accuracy, int durationTarget, String corpusType,
                                                int pauseCount, double cumulativePauseSeconds, String sessionMode,
                                                double durationSeconds) {
        if (sessionMode == null || sessionMode.isBlank()) {
            return false;
        }
        String normalizedMode = sessionMode.trim().toUpperCase(java.util.Locale.ROOT);
        if (!"TYPING_TEST".equals(normalizedMode) && !"TYPING-TEST".equals(normalizedMode)) {
            return false;
        }
        if (!Double.isFinite(accuracy) || accuracy < 95.0) return false;
        if (!isApprovedBenchmarkCorpus(corpusType)) return false;
        if (!Double.isFinite(durationSeconds)) return false;

        if (durationTarget == 15) {
            return durationSeconds >= 14.0;
        } else if (durationTarget == 60) {
            if (durationSeconds < 59.0) return false;
            if (pauseCount < 0 || pauseCount > 2) return false;
            if (!Double.isFinite(cumulativePauseSeconds) || cumulativePauseSeconds < 0.0 || cumulativePauseSeconds > 60.0) {
                return false;
            }
            return true;
        }

        return false;
    }

    public static boolean isApprovedBenchmarkCorpus(String corpusType) {
        if (corpusType == null || corpusType.isBlank()) {
            return false;
        }
        String normalized = corpusType.trim().toUpperCase(java.util.Locale.ROOT);
        return "STANDARD".equals(normalized)
                || "COMMON".equals(normalized)
                || "COMMON_WORDS".equals(normalized)
                || "QUOTES".equals(normalized)
                || "SENTENCES".equals(normalized);
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public TypingSessionResponse submitSession(TypingSessionSubmissionRequest request) {
        return submitSessionWithOutcome(request).response();
    }

    /**
     * Persists a typing session using canonical SHA-256 request fingerprinting and
     * atomic SQLite write transactions:
     * 1. Pre-validates request, telemetry entries (including overflow batches), and computes SHA-256 fingerprint.
     * 2. Executes Transaction 1 (BEGIN IMMEDIATE in SQLite): looks up sessionId; fails closed (409) on
     *    legacy NULL fingerprint or fingerprint mismatch, returns 200 outcome on exact replay, or inserts
     *    session + telemetry + reward ledger atomically and returns 201 outcome.
     * 3. On DataIntegrityViolationException race, Tx 1 rolls back cleanly and Transaction 2 performs a fresh
     *    read-only lookup to return 200 (matching fingerprint), 409 (mismatch/legacy NULL), or rethrow if unrelated.
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public SessionSubmissionOutcome submitSessionWithOutcome(TypingSessionSubmissionRequest request) {
        UUID sessionId = UUID.fromString(request.sessionId());

        String passage = request.passage() != null ? request.passage() : "";
        String sessionMode = request.sessionMode() != null ? request.sessionMode() : "TYPING_TEST";
        int durationTarget = request.testDurationTarget() != null ? request.testDurationTarget() : 60;
        if (durationTarget <= 0) {
            throw new IllegalArgumentException("Test duration target must be positive");
        }
        String corpusType = request.corpusType() != null ? request.corpusType() : "STANDARD";
        int pauseCount = request.pauseCount() != null ? request.pauseCount() : 0;
        if (pauseCount < 0) {
            throw new IllegalArgumentException("Pause count must be non-negative");
        }
        double cumulativePause = request.cumulativePauseSeconds() != null ? request.cumulativePauseSeconds() : 0.0;
        if (!Double.isFinite(cumulativePause) || cumulativePause < 0.0) {
            throw new IllegalArgumentException("Cumulative pause seconds must be finite and non-negative");
        }
        if (request.durationSeconds() == null || !Double.isFinite(request.durationSeconds()) || request.durationSeconds() <= 0.0) {
            throw new IllegalArgumentException("Duration must be positive");
        }
        boolean telemetryOverflow = Boolean.TRUE.equals(request.telemetryOverflow());

        // Validate key telemetry ALWAYS (even when telemetryOverflow == true) before fingerprinting
        KeyTelemetrySupport.validateTelemetryEntries(request.keyTelemetry());

        CanonicalFingerprintResult fingerprint = sessionFingerprintService.computeFingerprint(request);

        boolean isOfficial = evaluateBenchmarkEligibility(
                request.accuracy(),
                durationTarget,
                corpusType,
                pauseCount,
                cumulativePause,
                sessionMode,
                request.durationSeconds()
        );

        int baseXp = gamificationService.calculateBaseXp(request.correctCharacters(), request.durationSeconds());
        int adjustedXp = gamificationService.calculateAdjustedBaseXp(baseXp, request.accuracy());
        Instant completedAt = Instant.now();

        List<KeyTelemetryEntity> telemetryEntities = KeyTelemetrySupport.validateAndBuildEntities(
                sessionId, request.keyTelemetry(), telemetryOverflow, completedAt
        );

        try {
            return executeWriteTransaction(() -> {
                Optional<TypingSessionEntity> existing = typingSessionRepository.findById(sessionId);
                if (existing.isPresent()) {
                    return resolveExistingSessionOutcome(existing.get(), fingerprint.sha256Hex(), sessionId);
                }

                TypingSessionEntity entity = new TypingSessionEntity(
                        sessionId,
                        request.grossWpm(),
                        request.netWpm(),
                        request.accuracy(),
                        request.totalErrors(),
                        request.rawCharacters(),
                        request.correctCharacters(),
                        request.durationSeconds(),
                        passage,
                        completedAt,
                        sessionMode,
                        durationTarget,
                        isOfficial,
                        adjustedXp,
                        corpusType,
                        pauseCount,
                        cumulativePause,
                        telemetryOverflow,
                        fingerprint.sha256Hex(),
                        fingerprint.version()
                );

                TypingSessionEntity saved = typingSessionRepository.save(entity);
                typingSessionRepository.flush();

                if (!telemetryEntities.isEmpty()) {
                    keyTelemetryRepository.saveAll(telemetryEntities);
                }

                String rewardEventId = "SESSION_" + sessionId;
                gamificationService.awardReward(
                        GamificationService.DEFAULT_USER_ID,
                        rewardEventId,
                        sessionId.toString(),
                        "SESSION_COMPLETION",
                        adjustedXp
                );

                persistenceHook.onPostPersistence(saved, request);

                return new SessionSubmissionOutcome(toResponse(saved), true);
            });
        } catch (DataIntegrityViolationException raceOrConstraintEx) {
            // Tx 1 has completely rolled back; execute a fresh read-only transaction (Tx 2).
            Optional<TypingSessionEntity> committed = executeReadTransaction(
                    () -> typingSessionRepository.findById(sessionId)
            );
            if (committed.isPresent()) {
                return resolveExistingSessionOutcome(committed.get(), fingerprint.sha256Hex(), sessionId);
            }
            // Genuine unrelated constraint/persistence error: do not misclassify as 409 Conflict.
            throw raceOrConstraintEx;
        }
    }

    private SessionSubmissionOutcome resolveExistingSessionOutcome(
            TypingSessionEntity existing,
            String incomingFingerprint,
            UUID sessionId
    ) {
        String existingFingerprint = existing.getPayloadFingerprint();
        if (existingFingerprint == null || existingFingerprint.isBlank()) {
            throw new ConflictException(
                    "Existing session lacks a verifiable request fingerprint (legacy record): " + sessionId
            );
        }
        if (!existingFingerprint.equals(incomingFingerprint)) {
            throw new ConflictException("Conflicting session submission payload for session ID: " + sessionId);
        }
        return new SessionSubmissionOutcome(toResponse(existing), false);
    }

    private <T> T executeWriteTransaction(java.util.function.Supplier<T> action) {
        if (writeTransactionTemplate != null) {
            return writeTransactionTemplate.execute(status -> action.get());
        }
        return action.get();
    }

    private <T> T executeReadTransaction(java.util.function.Supplier<T> action) {
        if (readTransactionTemplate != null) {
            return readTransactionTemplate.execute(status -> action.get());
        }
        return action.get();
    }

    private TypingSessionResponse toResponse(TypingSessionEntity entity) {
        return new TypingSessionResponse(
                entity.getId().toString(),
                entity.getGrossWpm(),
                entity.getNetWpm(),
                entity.getAccuracy(),
                entity.getTotalErrors(),
                entity.getRawCharacters(),
                entity.getCorrectCharacters(),
                entity.getDurationSeconds(),
                entity.getPassage(),
                entity.getCompletedAt(),
                entity.getSessionMode(),
                entity.getXpEarned(),
                entity.isOfficialBenchmark()
        );
    }
}
