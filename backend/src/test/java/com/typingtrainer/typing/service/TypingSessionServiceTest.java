package com.typingtrainer.typing.service;

import com.typingtrainer.common.exception.ConflictException;
import com.typingtrainer.common.response.PagedResponse;
import com.typingtrainer.gamification.service.GamificationService;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.telemetry.entity.KeyTelemetryEntity;
import com.typingtrainer.telemetry.repository.KeyTelemetryRepository;
import com.typingtrainer.telemetry.service.KeyTelemetrySupport;
import com.typingtrainer.typing.dto.SessionSubmissionOutcome;
import com.typingtrainer.typing.dto.TypingSessionResponse;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.entity.TypingSessionEntity;
import com.typingtrainer.typing.repository.TypingSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TypingSessionServiceTest {

    @Mock
    private TypingSessionRepository repository;

    @Mock
    private GamificationService gamificationService;

    @Mock
    private KeyTelemetryRepository keyTelemetryRepository;

    private SessionFingerprintService fingerprintService;
    private TypingSessionService service;

    @BeforeEach
    void setUp() {
        fingerprintService = new SessionFingerprintService();
        service = new TypingSessionService(repository, gamificationService, keyTelemetryRepository);
    }

    private TypingSessionEntity fingerprintedEntity(TypingSessionSubmissionRequest request, boolean official, int xp) {
        String hash = fingerprintService.computeFingerprint(request).sha256Hex();
        return new TypingSessionEntity(
                UUID.fromString(request.sessionId()),
                request.grossWpm(),
                request.netWpm(),
                request.accuracy(),
                request.totalErrors(),
                request.rawCharacters(),
                request.correctCharacters(),
                request.durationSeconds(),
                request.passage() != null ? request.passage() : "",
                Instant.now(),
                request.sessionMode() != null ? request.sessionMode() : "TYPING_TEST",
                request.testDurationTarget() != null ? request.testDurationTarget() : 60,
                official,
                xp,
                request.corpusType() != null ? request.corpusType() : "STANDARD",
                request.pauseCount() != null ? request.pauseCount() : 0,
                request.cumulativePauseSeconds() != null ? request.cumulativePauseSeconds() : 0.0,
                Boolean.TRUE.equals(request.telemetryOverflow()),
                hash,
                SessionFingerprintService.FINGERPRINT_VERSION
        );
    }

    @Test
    void getRecentSessions_returnsPagedResponse() {
        UUID id = UUID.randomUUID();
        TypingSessionEntity entity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample text", Instant.now(),
                "TYPING_TEST", 60, true, 45
        );
        Page<TypingSessionEntity> page = new PageImpl<>(List.of(entity));

        when(repository.findAll()).thenReturn(List.of(entity));

        PagedResponse<TypingSessionResponse> result = service.getRecentSessions(0, 10, "completedAt,desc");

        assertThat(result.items()).hasSize(1);
        TypingSessionResponse item = result.items().get(0);
        assertThat(item.id()).isEqualTo(id.toString());
        assertThat(item.sessionMode()).isEqualTo("TYPING_TEST");
        assertThat(item.xpEarned()).isEqualTo(45);
        assertThat(item.isOfficialBenchmark()).isTrue();
        assertThat(result.totalItems()).isEqualTo(1);
    }

    @Test
    void getSession_returnsSessionWhenExists() {
        UUID id = UUID.randomUUID();
        TypingSessionEntity entity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample text", Instant.now()
        );

        when(repository.findById(id)).thenReturn(Optional.of(entity));

        Optional<TypingSessionResponse> result = service.getSession(id.toString());

        assertThat(result).isPresent();
        assertThat(result.get().id()).isEqualTo(id.toString());
    }

    @Test
    void getSession_returnsEmptyWhenNotFound() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());

        Optional<TypingSessionResponse> result = service.getSession(id.toString());

        assertThat(result).isEmpty();
    }

    @Test
    void submitSession_savesAndReturnsResponse() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );

        when(repository.findById(id)).thenReturn(Optional.empty());
        when(gamificationService.calculateBaseXp(336, 60.0)).thenReturn(25);
        when(gamificationService.calculateAdjustedBaseXp(25, 96.0)).thenReturn(30);

        TypingSessionEntity savedEntity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage", Instant.now(),
                "TYPING_TEST", 60, true, 30
        );
        when(repository.save(any(TypingSessionEntity.class))).thenReturn(savedEntity);

        TypingSessionResponse response = service.submitSession(request);

        assertThat(response.id()).isEqualTo(id.toString());
        assertThat(response.netWpm()).isEqualTo(65.0);
        verify(repository).save(any(TypingSessionEntity.class));
        verify(gamificationService).awardReward(any(), any(), eq(id.toString()), eq("SESSION_COMPLETION"), eq(30));
    }

    @Test
    void submitSession_isIdempotent_returnsExistingWhenAlreadySubmitted() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );

        TypingSessionEntity existingEntity = fingerprintedEntity(request, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(existingEntity));

        SessionSubmissionOutcome outcome = service.submitSessionWithOutcome(request);

        assertThat(outcome.created()).isFalse();
        assertThat(outcome.response().id()).isEqualTo(id.toString());
        verify(repository, never()).save(any());
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());
    }

    @Test
    void submitSession_withValidTelemetry_persistsTelemetryBatch() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> telemetryList = List.of(
                new KeyTelemetryDto("e", 15, 2, 1200),
                new KeyTelemetryDto("t", 12, 0, 950),
                new KeyTelemetryDto(" ", 20, 1, 1500)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 3, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, telemetryList, false
        );

        when(repository.findById(id)).thenReturn(Optional.empty());
        when(gamificationService.calculateBaseXp(336, 60.0)).thenReturn(25);
        when(gamificationService.calculateAdjustedBaseXp(25, 96.0)).thenReturn(30);

        TypingSessionEntity savedEntity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 3, 350, 336, 60.0, "sample passage", Instant.now(),
                "TYPING_TEST", 60, true, 30
        );
        when(repository.save(any(TypingSessionEntity.class))).thenReturn(savedEntity);

        TypingSessionResponse response = service.submitSession(request);

        assertThat(response.id()).isEqualTo(id.toString());
        verify(repository).save(any(TypingSessionEntity.class));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<KeyTelemetryEntity>> captor = ArgumentCaptor.forClass(List.class);
        verify(keyTelemetryRepository).saveAll(captor.capture());

        List<KeyTelemetryEntity> savedTelemetry = captor.getValue();
        assertThat(savedTelemetry).hasSize(3);
        assertThat(savedTelemetry).extracting(KeyTelemetryEntity::getKeyChar)
                .containsExactlyInAnyOrder("e", "t", "Space");
        assertThat(savedTelemetry).allMatch(t -> t.getSessionId().equals(id.toString()));
    }

    @Test
    void submitSession_withEmptyTelemetry_skipsTelemetryPersistence() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, List.of(), false
        );

        when(repository.findById(id)).thenReturn(Optional.empty());
        when(gamificationService.calculateBaseXp(336, 60.0)).thenReturn(25);
        when(gamificationService.calculateAdjustedBaseXp(25, 96.0)).thenReturn(30);

        TypingSessionEntity savedEntity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage", Instant.now(),
                "TYPING_TEST", 60, true, 30
        );
        when(repository.save(any(TypingSessionEntity.class))).thenReturn(savedEntity);

        TypingSessionResponse response = service.submitSession(request);

        assertThat(response.id()).isEqualTo(id.toString());
        verify(repository).save(any(TypingSessionEntity.class));
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_withTelemetryOverflow_preservesMetricsAndSkipsTelemetry() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, null, true
        );

        when(repository.findById(id)).thenReturn(Optional.empty());
        when(gamificationService.calculateBaseXp(336, 60.0)).thenReturn(25);
        when(gamificationService.calculateAdjustedBaseXp(25, 96.0)).thenReturn(30);

        TypingSessionEntity savedEntity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage", Instant.now(),
                "TYPING_TEST", 60, true, 30
        );
        when(repository.save(any(TypingSessionEntity.class))).thenReturn(savedEntity);

        TypingSessionResponse response = service.submitSession(request);

        assertThat(response.id()).isEqualTo(id.toString());
        verify(repository).save(any(TypingSessionEntity.class));
        verify(gamificationService).awardReward(any(), any(), eq(id.toString()), eq("SESSION_COMPLETION"), eq(30));
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_withDuplicateKeyInBatch_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> duplicateTelemetry = List.of(
                new KeyTelemetryDto("e", 10, 1, 800),
                new KeyTelemetryDto("e", 5, 0, 400)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 1, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, duplicateTelemetry, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: e");

        verify(repository, never()).findById(any());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());
    }

    @Test
    void submitSession_withErrorsExceedingOpportunities_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> invalidTelemetry = List.of(
                new KeyTelemetryDto("x", 2, 5, 300)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 5, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, invalidTelemetry, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Errors cannot exceed opportunities for key: x");

        verify(repository, never()).findById(any());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_withUnsupportedKeyChar_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> invalidTelemetry = List.of(
                new KeyTelemetryDto("é", 10, 1, 800)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 1, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, invalidTelemetry, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unsupported key character identifier: é");

        verify(repository, never()).findById(any());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_withExceeding100Keys_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> batch101 = new ArrayList<>();
        for (int i = 0; i < 101; i++) {
            batch101.add(new KeyTelemetryDto("k" + i, 1, 0, 50));
        }

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, batch101, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Key telemetry batch cannot exceed 100 unique keys");

        verify(repository, never()).findById(any());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_isIdempotent_doesNotReinsertTelemetry() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 1, 900)), false
        );

        TypingSessionEntity existingEntity = fingerprintedEntity(request, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(existingEntity));

        SessionSubmissionOutcome outcome = service.submitSessionWithOutcome(request);

        assertThat(outcome.created()).isFalse();
        assertThat(outcome.response().id()).isEqualTo(id.toString());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());
    }

    @Test
    void submitSession_withConflictingPayload_throwsConflictException() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest original = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 1, 900)), false
        );
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 90.0, 85.0, 98.0, 0, 350, 350, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 1, 900)), false
        );

        TypingSessionEntity existingEntity = fingerprintedEntity(original, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(existingEntity));

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(com.typingtrainer.common.exception.ConflictException.class)
                .hasMessageContaining("Conflicting session submission payload for session ID: " + id);

        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());
    }

    @Test
    @DisplayName("REV-11: Changing each individual meaningful field produces ConflictException")
    void submitSession_changingIndividualMeaningfulFields_throwsConflictException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> baseTelemetry = List.of(new KeyTelemetryDto("a", 10, 1, 900));
        TypingSessionSubmissionRequest baseReq = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        TypingSessionEntity baseEntity = fingerprintedEntity(baseReq, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(baseEntity));

        // 1. Changing grossWpm
        TypingSessionSubmissionRequest req1 = new TypingSessionSubmissionRequest(
                id.toString(), 71.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req1)).isInstanceOf(ConflictException.class);

        // 2. Changing netWpm
        TypingSessionSubmissionRequest req2 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 66.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req2)).isInstanceOf(ConflictException.class);

        // 3. Changing accuracy
        TypingSessionSubmissionRequest req3 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 95.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req3)).isInstanceOf(ConflictException.class);

        // 4. Changing durationSeconds
        TypingSessionSubmissionRequest req4 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 59.5, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req4)).isInstanceOf(ConflictException.class);

        // 5. Changing totalErrors
        TypingSessionSubmissionRequest req5 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 3, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req5)).isInstanceOf(ConflictException.class);

        // 6. Changing rawCharacters
        TypingSessionSubmissionRequest req6 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 351, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req6)).isInstanceOf(ConflictException.class);

        // 7. Changing correctCharacters
        TypingSessionSubmissionRequest req7 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 337, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req7)).isInstanceOf(ConflictException.class);

        // 8. Changing passage
        TypingSessionSubmissionRequest req8 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "altered passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req8)).isInstanceOf(ConflictException.class);

        // 9. Changing sessionMode
        TypingSessionSubmissionRequest req9 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "LEARNING_MODE", 60, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req9)).isInstanceOf(ConflictException.class);

        // 10. Changing testDurationTarget
        TypingSessionSubmissionRequest req10 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 15, "STANDARD", 0, 0.0, baseTelemetry, false
        );
        assertThatThrownBy(() -> service.submitSession(req10)).isInstanceOf(ConflictException.class);

        // 11. Changing telemetry errors
        TypingSessionSubmissionRequest req11 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 2, 900)), false
        );
        assertThatThrownBy(() -> service.submitSession(req11)).isInstanceOf(ConflictException.class);

        // 12. Changing telemetry opportunities
        TypingSessionSubmissionRequest req12 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 11, 1, 900)), false
        );
        assertThatThrownBy(() -> service.submitSession(req12)).isInstanceOf(ConflictException.class);

        // 13. Changing telemetry latency
        TypingSessionSubmissionRequest req13 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 1, 950)), false
        );
        assertThatThrownBy(() -> service.submitSession(req13)).isInstanceOf(ConflictException.class);

        // 14. Adding an extra telemetry key
        TypingSessionSubmissionRequest req14 = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 1, 900), new KeyTelemetryDto("b", 5, 0, 400)), false
        );
        assertThatThrownBy(() -> service.submitSession(req14)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("REV-11 / REV-12: Equivalent normalized telemetry aliases match idempotently without throwing ConflictException")
    void submitSession_withEquivalentSemanticAlias_matchesIdempotently() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest original = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("Space", 20, 0, 1500)), false
        );
        TypingSessionEntity baseEntity = fingerprintedEntity(original, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(baseEntity));

        // Incoming submission uses semantic alias literal space " "
        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto(" ", 20, 0, 1500)), false
        );

        SessionSubmissionOutcome outcome = service.submitSessionWithOutcome(request);

        assertThat(outcome.created()).isFalse();
        assertThat(outcome.response().id()).isEqualTo(id.toString());
        verify(repository, never()).save(any());
        verify(keyTelemetryRepository, never()).saveAll(any());
    }

    @Test
    void submitSession_withSpaceAliasesDuplicate_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> duplicateSpace = List.of(
                new KeyTelemetryDto(" ", 10, 0, 400),
                new KeyTelemetryDto("Space", 5, 0, 200)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, duplicateSpace, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Space");
        verify(repository, never()).findById(any());
    }

    @Test
    void submitSession_withEnterAliasesDuplicate_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> duplicateEnter = List.of(
                new KeyTelemetryDto("\n", 5, 0, 200),
                new KeyTelemetryDto("Enter", 2, 0, 100)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, duplicateEnter, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Enter");
        verify(repository, never()).findById(any());
    }

    @Test
    void submitSession_withTabAliasesDuplicate_throwsIllegalArgumentException() {
        UUID id = UUID.randomUUID();
        List<KeyTelemetryDto> duplicateTab = List.of(
                new KeyTelemetryDto("\t", 3, 0, 150),
                new KeyTelemetryDto("Tab", 1, 0, 50)
        );

        TypingSessionSubmissionRequest request = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0, duplicateTab, false
        );

        assertThatThrownBy(() -> service.submitSession(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Tab");
        verify(repository, never()).findById(any());
    }

    @Test
    @DisplayName("PO-253-07 Option B: evaluateBenchmarkEligibility enforces 15s Sprint and 60s Standard rules and exclusions")
    void testBenchmarkEligibilityRules() {
        // Official qualifying 60s Standard runs (<= 2 pauses, <= 60.0s cumulative paused, >= 95.0%)
        assertThat(service.evaluateBenchmarkEligibility(95.0, 60, "STANDARD", 2, 60.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(98.5, 60, "COMMON_WORDS", 0, 0.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(95.0, 60, "QUOTES", 1, 30.0, "TYPING_TEST")).isTrue();

        // Official qualifying 15s Sprint runs (NO pause-count or cumulative pause-duration limits)
        assertThat(service.evaluateBenchmarkEligibility(95.0, 15, "STANDARD", 0, 0.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON_WORDS", 0, 0.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(95.0, 15, "COMMON", 3, 10.0, "TYPING_TEST")).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(96.5, 15, "QUOTES", 5, 75.0, "TYPING_TEST")).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(95.0, 15, "STANDARD", 0, 60.01, "TYPING_TEST")).isTrue();

        // Disqualified: accuracy < 95.0% for both 60s and 15s
        assertThat(service.evaluateBenchmarkEligibility(94.99, 60, "STANDARD", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(94.99, 15, "STANDARD", 0, 0.0)).isFalse();

        // Disqualified: unapproved durations (e.g. 30s, 45s, 120s)
        assertThat(service.evaluateBenchmarkEligibility(99.0, 30, "STANDARD", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 45, "STANDARD", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 120, "STANDARD", 0, 0.0)).isFalse();

        // Disqualified: CODE, CUSTOM, and unapproved corpora across BOTH 60s and 15s
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "CUSTOM", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "CUSTOM", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "CODE", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "CODE", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "RANDOM", 0, 0.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "RANDOM", 0, 0.0)).isFalse();

        // Disqualified: Non-TYPING_TEST session modes excluded across BOTH 60s and 15s
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "DEVELOPER_MODE")).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "LEARNING_MODE")).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "STANDARD", 0, 0.0, "DEVELOPER_MODE")).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "STANDARD", 0, 0.0, "LEARNING_MODE")).isFalse();

        // Disqualified 60s only: pause count > 2 or cumulative pause > 60.0s
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 3, 10.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 1, 60.01)).isFalse();

        // OBS-REV02-03: Reject blank / whitespace-only corpusType and sessionMode values
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "", 0, 0.0, "TYPING_TEST", 15.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "   ", 0, 0.0, "TYPING_TEST", 15.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "", 0, 0.0, "TYPING_TEST", 60.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "   ", 0, 0.0, "TYPING_TEST", 60.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "", 15.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "   ", 15.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "", 60.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "   ", 60.0)).isFalse();
        assertThat(TypingSessionService.isApprovedBenchmarkCorpus(null)).isFalse();
        assertThat(TypingSessionService.isApprovedBenchmarkCorpus("")).isFalse();
        assertThat(TypingSessionService.isApprovedBenchmarkCorpus("   ")).isFalse();

        // OBS-REV02-03: Actual session duration enforcement (14.0s for Sprint, 59.0s for Standard)
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "TYPING_TEST", 14.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "TYPING_TEST", 15.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "TYPING_TEST", 13.99)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 15, "COMMON", 0, 0.0, "TYPING_TEST", 5.0)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "TYPING_TEST", 59.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "TYPING_TEST", 60.0)).isTrue();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "TYPING_TEST", 58.99)).isFalse();
        assertThat(service.evaluateBenchmarkEligibility(99.0, 60, "STANDARD", 0, 0.0, "TYPING_TEST", 10.0)).isFalse();
    }

    @Test
    @DisplayName("OBS-REV02-03: submitSessionWithOutcome preserves omitted optional defaults while rejecting blank strings and short durations from official status")
    void submitSession_enforcesDurationAndRejectsBlanksWhilePreservingOmittedDefaults() {
        when(repository.findById(any())).thenReturn(Optional.empty());
        when(gamificationService.calculateBaseXp(anyInt(), anyDouble())).thenReturn(20);
        when(gamificationService.calculateAdjustedBaseXp(anyInt(), anyDouble())).thenReturn(24);
        when(repository.save(any(TypingSessionEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        // 1. Omitted optional fields (null sessionMode, null testDurationTarget -> 60, null corpusType -> STANDARD, null pauses) + boundary 59.0s -> official
        TypingSessionSubmissionRequest omittedDefaultsBoundary = new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 74.0, 72.0, 96.0, 1, 350, 336, 59.0,
                null, null, null, null, null, null, null, null
        );
        assertThat(service.submitSessionWithOutcome(omittedDefaultsBoundary).response().isOfficialBenchmark()).isTrue();

        // 2. Crafted Sprint with insufficient actual duration (13.9s < 14.0s) -> persists cleanly with isOfficialBenchmark = false
        TypingSessionSubmissionRequest shortSprint = new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 110.0, 108.0, 99.0, 0, 100, 99, 13.9,
                "short sprint", "TYPING_TEST", 15, "COMMON", 0, 0.0
        );
        assertThat(service.submitSessionWithOutcome(shortSprint).response().isOfficialBenchmark()).isFalse();

        // 3. Crafted Standard with insufficient actual duration (58.9s < 59.0s) -> persists cleanly with isOfficialBenchmark = false
        TypingSessionSubmissionRequest shortStandard = new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 88.0, 86.0, 99.0, 0, 300, 297, 58.9,
                "short standard", "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );
        assertThat(service.submitSessionWithOutcome(shortStandard).response().isOfficialBenchmark()).isFalse();

        // 4. Blank & whitespace-only corpusType / sessionMode -> persists cleanly with isOfficialBenchmark = false
        TypingSessionSubmissionRequest blankCorpus = new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 88.0, 86.0, 99.0, 0, 300, 297, 60.0,
                "p", "TYPING_TEST", 60, "   ", 0, 0.0
        );
        TypingSessionSubmissionRequest blankMode = new TypingSessionSubmissionRequest(
                UUID.randomUUID().toString(), 88.0, 86.0, 99.0, 0, 300, 297, 15.0,
                "p", "", 15, "COMMON", 0, 0.0
        );
        assertThat(service.submitSessionWithOutcome(blankCorpus).response().isOfficialBenchmark()).isFalse();
        assertThat(service.submitSessionWithOutcome(blankMode).response().isOfficialBenchmark()).isFalse();
    }

    @Test
    @DisplayName("GAP-10 / REV-01: Replay altering corpus/pause classification or fields throws ConflictException even when isOfficialBenchmark matches")
    void submitSession_replayAlteringCorpusOrPause_throwsConflictException() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest original = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "COMMON", 0, 0.0
        );
        TypingSessionEntity officialEntity = fingerprintedEntity(original, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(officialEntity));

        // 1. Official -> Unofficial (CODE)
        TypingSessionSubmissionRequest codeReplay = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "CODE", 0, 0.0
        );
        assertThatThrownBy(() -> service.submitSession(codeReplay))
                .isInstanceOf(ConflictException.class);

        // 2. Official -> Unofficial (exceeded pauses)
        TypingSessionSubmissionRequest pausedOutReplay = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "COMMON", 3, 10.0
        );
        assertThatThrownBy(() -> service.submitSession(pausedOutReplay))
                .isInstanceOf(ConflictException.class);

        // 3. Previously false-positive case: Official -> Official (COMMON/0 vs QUOTES/2 pauses/59s)
        TypingSessionSubmissionRequest sameOfficialDifferentInputs = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "QUOTES", 2, 59.0
        );
        assertThatThrownBy(() -> service.submitSession(sameOfficialDifferentInputs))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("REV-01: Legacy pre-V4 session without payloadFingerprint fails closed with ConflictException")
    void submitSession_legacyNullFingerprint_failsClosedWith409() {
        UUID id = UUID.randomUUID();
        TypingSessionEntity legacyEntity = new TypingSessionEntity(
                id, 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage", Instant.now(),
                "TYPING_TEST", 60, true, 30
        );
        when(repository.findById(id)).thenReturn(Optional.of(legacyEntity));

        TypingSessionSubmissionRequest retry = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );

        assertThatThrownBy(() -> service.submitSession(retry))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("verifiable request fingerprint");
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());
    }

    @Test
    @DisplayName("REV-01: Telemetry overflow does NOT bypass duplicate normalized key validation or payload comparison")
    void submitSession_overflowRejectsDuplicatesAndDetectsTelemetryDiffs() {
        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest overflowDuplicate = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto(" ", 10, 0, 400), new KeyTelemetryDto("Space", 5, 0, 200)),
                true
        );

        assertThatThrownBy(() -> service.submitSession(overflowDuplicate))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate key telemetry entries detected for key: Space");

        TypingSessionSubmissionRequest origOverflow = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 5, 0, 200)), true
        );
        TypingSessionEntity entity = fingerprintedEntity(origOverflow, true, 30);
        when(repository.findById(id)).thenReturn(Optional.of(entity));

        TypingSessionSubmissionRequest alteredOverflow = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 0, 350, 336, 60.0, "sample passage",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("b", 5, 0, 200)), true
        );
        assertThatThrownBy(() -> service.submitSession(alteredOverflow))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("REV-01: Concurrent DataIntegrityViolationException rolls back Tx 1 cleanly before fresh readOnly Tx 2 lookup")
    void submitSession_raceIntegrityViolation_rollsBackTx1AndRecoversViaFreshReadOnlyTx2() {
        List<Boolean> startedReadOnlyFlags = new ArrayList<>();
        List<String> txOutcomes = new ArrayList<>();
        org.springframework.transaction.PlatformTransactionManager recordingTxManager =
                new org.springframework.transaction.support.AbstractPlatformTransactionManager() {
                    @Override
                    protected Object doGetTransaction() {
                        return new Object();
                    }

                    @Override
                    protected void doBegin(Object transaction, org.springframework.transaction.TransactionDefinition definition) {
                        startedReadOnlyFlags.add(definition.isReadOnly());
                    }

                    @Override
                    protected void doCommit(org.springframework.transaction.support.DefaultTransactionStatus status) {
                        txOutcomes.add("COMMIT");
                    }

                    @Override
                    protected void doRollback(org.springframework.transaction.support.DefaultTransactionStatus status) {
                        txOutcomes.add("ROLLBACK");
                    }
                };

        TypingSessionService txService = new TypingSessionService(
                repository, gamificationService, keyTelemetryRepository,
                fingerprintService, null, recordingTxManager
        );

        UUID id = UUID.randomUUID();
        TypingSessionSubmissionRequest req = new TypingSessionSubmissionRequest(
                id.toString(), 70.0, 65.0, 96.0, 2, 350, 336, 60.0, "race passage",
                "TYPING_TEST", 60, "COMMON", 0, 0.0
        );
        TypingSessionEntity winnerEntity = fingerprintedEntity(req, true, 30);

        when(gamificationService.calculateBaseXp(336, 60.0)).thenReturn(25);
        when(gamificationService.calculateAdjustedBaseXp(25, 96.0)).thenReturn(30);

        // Case 1: Race winner persisted identical payload -> Tx 1 rolls back, Tx 2 (readOnly) returns 200 OK outcome
        when(repository.findById(id)).thenReturn(Optional.empty()).thenReturn(Optional.of(winnerEntity));
        when(repository.save(any(TypingSessionEntity.class)))
                .thenThrow(new org.springframework.dao.DataIntegrityViolationException("UNIQUE constraint failed: typing_sessions.id"));

        SessionSubmissionOutcome recoveredOutcome = txService.submitSessionWithOutcome(req);
        assertThat(recoveredOutcome.created()).isFalse();
        assertThat(recoveredOutcome.response().id()).isEqualTo(id.toString());
        assertThat(startedReadOnlyFlags).containsExactly(false, true);
        assertThat(txOutcomes).containsExactly("ROLLBACK", "COMMIT");
        verify(gamificationService, never()).awardReward(any(), any(), any(), any(), anyInt());

        // Case 2: Unrelated DataIntegrityViolationException (row absent in Tx 2) propagates untouched rather than 409
        startedReadOnlyFlags.clear();
        txOutcomes.clear();
        when(repository.findById(id)).thenReturn(Optional.empty()).thenReturn(Optional.empty());
        assertThatThrownBy(() -> txService.submitSessionWithOutcome(req))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        assertThat(startedReadOnlyFlags).containsExactly(false, true);
        assertThat(txOutcomes).containsExactly("ROLLBACK", "COMMIT");
    }
}
