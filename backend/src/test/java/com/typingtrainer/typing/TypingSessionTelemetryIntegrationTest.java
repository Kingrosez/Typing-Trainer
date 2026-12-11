package com.typingtrainer.typing;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.gamification.entity.UserGamificationEntity;
import com.typingtrainer.gamification.repository.UserGamificationRepository;
import com.typingtrainer.gamification.repository.UserRewardLedgerRepository;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import com.typingtrainer.typing.service.TypingSessionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.ActiveProfiles;
import com.typingtrainer.typing.service.SessionPersistenceHook;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("default")
class TypingSessionTelemetryIntegrationTest {

    @Autowired
    private TypingSessionService typingSessionService;

    @Autowired
    private TypingSessionRepository typingSessionRepository;

    @Autowired
    private KeyTelemetryRepository keyTelemetryRepository;

    @Autowired
    private UserRewardLedgerRepository userRewardLedgerRepository;

    @Autowired
    private UserGamificationRepository userGamificationRepository;

    @Autowired
    private GamificationService gamificationService;

    @MockBean
    private SessionPersistenceHook sessionPersistenceHook;

    @Test
    @DisplayName("Persists session, XP, and key telemetry atomically into SQLite, verifying timestamps and query retrieval")
    void testAtomicPersistenceWithTelemetry() {
        UUID sessionId = UUID.randomUUID();
        List<KeyTelemetryDto> telemetryList = List.of(
                new KeyTelemetryDto("a", 10, 1, 800),
                new KeyTelemetryDto("b", 8, 0, 600),
                new KeyTelemetryDto("c", 15, 2, 1100),
                new KeyTelemetryDto(" ", 25, 0, 1200), // Should normalize to "Space"
                new KeyTelemetryDto("Enter", 5, 0, 400)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                sessionId.toString(), 75.0, 70.0, 96.0, 3, 350, 336, 60.0, "integration test passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, telemetryList, false
        );

        Instant beforeSubmit = Instant.now().minusSeconds(5);
        TypingSessionResponse response = typingSessionService.submitSession(request);

        assertThat(response).isNotNull();
        assertThat(response.id()).isEqualTo(sessionId.toString());

        // 1. Verify TypingSession in SQLite and InstantStringConverter timestamp fidelity
        Optional<TypingSessionEntity> sessionOpt = typingSessionRepository.findById(sessionId);
        assertThat(sessionOpt).isPresent();
        assertThat(sessionOpt.get().getNetWpm()).isEqualTo(70.0);
        assertThat(sessionOpt.get().getCompletedAt()).isAfterOrEqualTo(beforeSubmit);

        // 2. Verify KeyTelemetry records in SQLite with canonical normalization ("Space")
        List<KeyTelemetryEntity> telemetryRows = keyTelemetryRepository.findBySessionId(sessionId.toString());
        assertThat(telemetryRows).hasSize(5);
        assertThat(telemetryRows).extracting(KeyTelemetryEntity::getKeyChar)
                .containsExactlyInAnyOrder("a", "b", "c", "Space", "Enter");
        assertThat(telemetryRows.get(0).getRecordedAt()).isAfterOrEqualTo(beforeSubmit);

        // 3. Verify XP Ledger in SQLite
        String rewardEventId = "SESSION_" + sessionId;
        assertThat(userRewardLedgerRepository.findById(rewardEventId)).isPresent();

        // 4. Verify query filtering across Instant boundaries in SQLite
        List<TypingSessionEntity> recentSessions = typingSessionRepository.findSessionsSince(beforeSubmit);
        assertThat(recentSessions).extracting(TypingSessionEntity::getId).contains(sessionId);

        List<String> observedKeys = keyTelemetryRepository.findObservedKeysSince(beforeSubmit);
        assertThat(observedKeys).contains("a", "b", "c", "Space", "Enter");
    }

    @Test
    @DisplayName("Idempotent submission with identical payload returns existing session without duplicate XP or telemetry (REV-11)")
    void testIdempotentSubmissionPreventsDuplicateTelemetry() {
        UUID sessionId = UUID.randomUUID();
        List<KeyTelemetryDto> telemetryList = List.of(
                new KeyTelemetryDto("x", 5, 0, 400),
                new KeyTelemetryDto("y", 6, 1, 500)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                sessionId.toString(), 65.0, 60.0, 95.0, 1, 300, 285, 60.0, "idempotency test passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, telemetryList, false
        );

        // First submission
        TypingSessionResponse firstResponse = typingSessionService.submitSession(request);
        assertThat(firstResponse.id()).isEqualTo(sessionId.toString());

        int initialCount = keyTelemetryRepository.findBySessionId(sessionId.toString()).size();
        assertThat(initialCount).isEqualTo(2);

        int initialTotalXp = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();

        // Second submission with identical payload
        TypingSessionResponse secondResponse = typingSessionService.submitSession(request);
        assertThat(secondResponse.id()).isEqualTo(sessionId.toString());

        int countAfterSecond = keyTelemetryRepository.findBySessionId(sessionId.toString()).size();
        assertThat(countAfterSecond).isEqualTo(2);

        int totalXpAfterSecond = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();
        assertThat(totalXpAfterSecond).isEqualTo(initialTotalXp);
    }

    @Test
    @DisplayName("Idempotent submission with conflicting payload returns HTTP 409 Conflict (REV-11)")
    void testConflictingSubmissionReturns409Conflict() {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest originalRequest = new TypingSessionSubmissionRequest(
                sessionId.toString(), 65.0, 60.0, 95.0, 1, 300, 285, 60.0, "conflict passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, null, false
        );

        typingSessionService.submitSession(originalRequest);

        int xpBeforeConflict = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();

        // Conflicting submission: altered netWpm and totalErrors
        TypingSessionSubmissionRequest conflictingRequest = new TypingSessionSubmissionRequest(
                sessionId.toString(), 95.0, 90.0, 99.0, 0, 300, 300, 60.0, "conflict passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, null, false
        );

        assertThatThrownBy(() -> typingSessionService.submitSession(conflictingRequest))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Conflicting session submission payload for session ID: " + sessionId);

        // Verify original persisted data was NOT mutated
        Optional<TypingSessionEntity> session = typingSessionRepository.findById(sessionId);
        assertThat(session).isPresent();
        assertThat(session.get().getNetWpm()).isEqualTo(60.0);
        assertThat(session.get().getGrossWpm()).isEqualTo(65.0);
        assertThat(session.get().getTotalErrors()).isEqualTo(1);

        // Verify XP was NOT modified
        int xpAfterConflict = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();
        assertThat(xpAfterConflict).isEqualTo(xpBeforeConflict);

        // Verify reward ledger contains exactly 1 entry for this session
        String rewardEventId = "SESSION_" + sessionId;
        assertThat(userRewardLedgerRepository.findById(rewardEventId)).isPresent();
    }

    @Test
    @DisplayName("Equivalent normalized telemetry aliases match idempotently in SQLite (REV-11 / REV-12)")
    void testEquivalentNormalizedTelemetryAliasesMatchIdempotently() {
        UUID sessionId = UUID.randomUUID();
        // 1. Initial submission using literal space " "
        TypingSessionSubmissionRequest req1 = new TypingSessionSubmissionRequest(
                sessionId.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "alias idempotency passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto(" ", 15, 0, 1000)), false
        );

        TypingSessionResponse res1 = typingSessionService.submitSession(req1);
        assertThat(res1.id()).isEqualTo(sessionId.toString());

        int initialXp = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();

        // 2. Replay submission using canonical token "Space" instead of " "
        TypingSessionSubmissionRequest req2 = new TypingSessionSubmissionRequest(
                sessionId.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "alias idempotency passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("Space", 15, 0, 1000)), false
        );

        TypingSessionResponse res2 = typingSessionService.submitSession(req2);
        assertThat(res2.id()).isEqualTo(sessionId.toString());

        // Verify zero additional XP or telemetry records
        int xpAfterReplay = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID).getTotalXp();
        assertThat(xpAfterReplay).isEqualTo(initialXp);

        List<KeyTelemetryEntity> telemetry = keyTelemetryRepository.findBySessionId(sessionId.toString());
        assertThat(telemetry).hasSize(1);
        assertThat(telemetry.get(0).getKeyChar()).isEqualTo("Space");
    }

    @Test
    @DisplayName("Canonical key normalization rejects duplicate logical keys even when different aliases are supplied (REV-12)")
    void testDuplicateLogicalKeyAliasesRejected() {
        // Pair 1: " " and "Space"
        UUID id1 = UUID.randomUUID();
        TypingSessionSubmissionRequest req1 = new TypingSessionSubmissionRequest(
                id1.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto(" ", 10, 0, 500), new KeyTelemetryDto("Space", 5, 0, 250)),
                false
        );
        assertThatThrownBy(() -> typingSessionService.submitSession(req1))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Space");

        // Pair 2: "\n" and "Enter"
        UUID id2 = UUID.randomUUID();
        TypingSessionSubmissionRequest req2 = new TypingSessionSubmissionRequest(
                id2.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("\n", 4, 0, 200), new KeyTelemetryDto("Enter", 2, 0, 100)),
                false
        );
        assertThatThrownBy(() -> typingSessionService.submitSession(req2))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Enter");

        // Pair 3: "\t" and "Tab"
        UUID id3 = UUID.randomUUID();
        TypingSessionSubmissionRequest req3 = new TypingSessionSubmissionRequest(
                id3.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("\t", 3, 0, 150), new KeyTelemetryDto("Tab", 1, 0, 50)),
                false
        );
        assertThatThrownBy(() -> typingSessionService.submitSession(req3))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Tab");
    }

    @Test
    @DisplayName("Telemetry overflow preserves session metrics and XP without saving telemetry records")
    void testTelemetryOverflowPreservesSessionWithoutTelemetry() {
        UUID sessionId = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                sessionId.toString(), 80.0, 75.0, 98.0, 1, 400, 392, 60.0, "overflow test passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, null, true
        );

        TypingSessionResponse response = typingSessionService.submitSession(request);
        assertThat(response.id()).isEqualTo(sessionId.toString());

        // Verify session saved
        assertThat(typingSessionRepository.findById(sessionId)).isPresent();

        // Verify zero telemetry rows saved for this session
        long telemetryCount = keyTelemetryRepository.findBySessionId(sessionId.toString()).size();
        assertThat(telemetryCount).isEqualTo(0);

        // Verify XP awarded
        String rewardEventId = "SESSION_" + sessionId;
        assertThat(userRewardLedgerRepository.findById(rewardEventId)).isPresent();
    }

    @Test
    @DisplayName("Transactional integrity: Genuine SQLite rollback rolls back session, telemetry, XP ledger, and profile XP (REV-10)")
    void testTransactionRollbackOnFailure() {
        UUID sessionId = UUID.randomUUID();
        List<KeyTelemetryDto> telemetryList = List.of(
                new KeyTelemetryDto("z", 10, 1, 700),
                new KeyTelemetryDto("q", 5, 0, 400)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                sessionId.toString(), 85.0, 80.0, 97.0, 1, 400, 390, 60.0, "genuine rollback passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, telemetryList, false
        );

        // Baseline user XP before the transaction
        UserGamificationEntity initialGamification = gamificationService.getOrCreateGamification(GamificationService.DEFAULT_USER_ID);
        int initialTotalXp = initialGamification.getTotalXp();

        // Inject controlled failure after XP ledger and profile persistence, but before transaction completion
        doThrow(new IllegalStateException("Simulated post-persistence transaction failure"))
                .when(sessionPersistenceHook).onPostPersistence(any(), any());

        assertThatThrownBy(() -> typingSessionService.submitSession(request))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Simulated post-persistence transaction failure");

        // Verify complete rollback in real SQLite:
        // 1. Typing session row must NOT exist in SQLite
        assertThat(typingSessionRepository.findById(sessionId)).isEmpty();

        // 2. Telemetry records must NOT exist in SQLite
        List<KeyTelemetryEntity> telemetryRows = keyTelemetryRepository.findBySessionId(sessionId.toString());
        assertThat(telemetryRows).isEmpty();

        // 3. XP reward ledger entry must NOT exist in SQLite
        String rewardEventId = "SESSION_" + sessionId;
        assertThat(userRewardLedgerRepository.findById(rewardEventId)).isEmpty();

        // 4. User profile gamification total XP must NOT have been incremented (rolled back to baseline)
        UserGamificationEntity postGamification = userGamificationRepository.findById(GamificationService.DEFAULT_USER_ID).orElseThrow();
        assertThat(postGamification.getTotalXp()).isEqualTo(initialTotalXp);
    }
}
