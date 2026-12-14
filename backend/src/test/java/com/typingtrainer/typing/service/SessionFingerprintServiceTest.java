package com.typingtrainer.typing.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.typingtrainer.telemetry.dto.KeyTelemetryDto;
import com.typingtrainer.typing.dto.TypingSessionSubmissionRequest;
import com.typingtrainer.typing.service.SessionFingerprintService.CanonicalFingerprintResult;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SessionFingerprintServiceTest {

    private final SessionFingerprintService service = new SessionFingerprintService();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private TypingSessionSubmissionRequest baseRequest(String sessionId) {
        return new TypingSessionSubmissionRequest(
                sessionId,
                72.0,
                68.5,
                96.5,
                2,
                350,
                336,
                60.0,
                "The quick brown fox",
                "TYPING_TEST",
                60,
                "COMMON",
                1,
                3.5,
                List.of(
                        new KeyTelemetryDto(" ", 20, 0, 1200),
                        new KeyTelemetryDto("e", 15, 2, 950)
                ),
                false
        );
    }

    @Test
    void identicalRequestsProduceIdenticalDeterministicSha256AndVersion1() {
        String id = UUID.randomUUID().toString();
        CanonicalFingerprintResult r1 = service.computeFingerprint(baseRequest(id));
        CanonicalFingerprintResult r2 = service.computeFingerprint(baseRequest(id));

        assertThat(r1.version()).isEqualTo(1);
        assertThat(r1.sha256Hex()).hasSize(64).matches("[0-9a-f]{64}");
        assertThat(r1.sha256Hex()).isEqualTo(r2.sha256Hex());
        assertThat(r1.canonicalJson()).isEqualTo(r2.canonicalJson());
    }

    @Test
    void everySingleIdentityRelevantFieldChangesFingerprintWhenModified() {
        String id = UUID.randomUUID().toString();
        TypingSessionSubmissionRequest base = baseRequest(id);
        String baseHash = service.computeFingerprint(base).sha256Hex();

        List<TypingSessionSubmissionRequest> mutatedRequests = List.of(
                // 1. sessionId
                new TypingSessionSubmissionRequest(UUID.randomUUID().toString(), base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 2. grossWpm
                new TypingSessionSubmissionRequest(id, 72.1, base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 3. netWpm
                new TypingSessionSubmissionRequest(id, base.grossWpm(), 68.5001, base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 4. accuracy
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), 96.49, base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 5. totalErrors
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), 3, base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 6. rawCharacters
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), 351, base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 7. correctCharacters
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), 337, base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 8. durationSeconds
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), 59.9, base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 9. passage
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), "The quick brown fox ", base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 10. sessionMode
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), "DEVELOPER_MODE", base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 11. testDurationTarget
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), 15, base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 12. corpusType
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), "QUOTES", base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 13. pauseCount
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), 2, base.cumulativePauseSeconds(), base.keyTelemetry(), base.telemetryOverflow()),
                // 14. cumulativePauseSeconds
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), 3.6, base.keyTelemetry(), base.telemetryOverflow()),
                // 15. telemetryOverflow
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), base.keyTelemetry(), true),
                // 16. keyTelemetry keyChar changed
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), List.of(new KeyTelemetryDto(" ", 20, 0, 1200), new KeyTelemetryDto("a", 15, 2, 950)), false),
                // 17. keyTelemetry opportunities changed
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), List.of(new KeyTelemetryDto(" ", 20, 0, 1200), new KeyTelemetryDto("e", 16, 2, 950)), false),
                // 18. keyTelemetry errors changed
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), List.of(new KeyTelemetryDto(" ", 20, 0, 1200), new KeyTelemetryDto("e", 15, 1, 950)), false),
                // 19. keyTelemetry totalLatencyMs changed
                new TypingSessionSubmissionRequest(id, base.grossWpm(), base.netWpm(), base.accuracy(), base.totalErrors(), base.rawCharacters(), base.correctCharacters(), base.durationSeconds(), base.passage(), base.sessionMode(), base.testDurationTarget(), base.corpusType(), base.pauseCount(), base.cumulativePauseSeconds(), List.of(new KeyTelemetryDto(" ", 20, 0, 1200), new KeyTelemetryDto("e", 15, 2, 951)), false)
        );

        for (TypingSessionSubmissionRequest mutated : mutatedRequests) {
            assertThat(service.computeFingerprint(mutated).sha256Hex()).isNotEqualTo(baseHash);
        }
    }

    @Test
    void numericCanonicalizationNormalizesNegativeZeroAndEquivalentDoubles() throws Exception {
        String id = UUID.randomUUID().toString();
        String jsonA = """
                {
                  "sessionId": "%s",
                  "grossWpm": 72,
                  "netWpm": 72.0,
                  "accuracy": 100.0,
                  "totalErrors": 0,
                  "rawCharacters": 300,
                  "correctCharacters": 300,
                  "durationSeconds": 60.0,
                  "passage": "text",
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 60,
                  "corpusType": "STANDARD",
                  "pauseCount": 0,
                  "cumulativePauseSeconds": -0.0,
                  "keyTelemetry": null,
                  "telemetryOverflow": false
                }
                """.formatted(id);
        String jsonB = """
                {
                  "sessionId": "%s",
                  "grossWpm": 72.000,
                  "netWpm": 72,
                  "accuracy": 100,
                  "totalErrors": 0,
                  "rawCharacters": 300,
                  "correctCharacters": 300,
                  "durationSeconds": 60,
                  "passage": "text",
                  "sessionMode": "TYPING_TEST",
                  "testDurationTarget": 60,
                  "corpusType": "STANDARD",
                  "pauseCount": 0,
                  "cumulativePauseSeconds": 0.0,
                  "keyTelemetry": [],
                  "telemetryOverflow": null
                }
                """.formatted(id.toUpperCase());

        TypingSessionSubmissionRequest reqA = objectMapper.readValue(jsonA, TypingSessionSubmissionRequest.class);
        TypingSessionSubmissionRequest reqB = objectMapper.readValue(jsonB, TypingSessionSubmissionRequest.class);

        CanonicalFingerprintResult resA = service.computeFingerprint(reqA);
        CanonicalFingerprintResult resB = service.computeFingerprint(reqB);

        assertThat(resA.canonicalJson()).contains("\"grossWpm\":72.0");
        assertThat(resA.canonicalJson()).contains("\"cumulativePauseSeconds\":0.0");
        assertThat(resA.canonicalJson()).contains("\"testDurationTarget\":60");
        assertThat(resA.canonicalJson()).isEqualTo(resB.canonicalJson());
        assertThat(resA.sha256Hex()).isEqualTo(resB.sha256Hex());

        // Precision separation: 95.0 != 95.0001
        TypingSessionSubmissionRequest precA = new TypingSessionSubmissionRequest(
                id, 72.0, 72.0, 95.0, 0, 300, 300, 60.0, "text",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );
        TypingSessionSubmissionRequest precB = new TypingSessionSubmissionRequest(
                id, 72.0, 72.0, 95.0001, 0, 300, 300, 60.0, "text",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0
        );
        assertThat(service.computeFingerprint(precA).sha256Hex())
                .isNotEqualTo(service.computeFingerprint(precB).sha256Hex());
    }

    @Test
    void nullToDefaultEquivalenceAndDistinctNonEquivalentCases() {
        String id = UUID.randomUUID().toString();
        TypingSessionSubmissionRequest omittedDefaults = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 95.0, 1, 300, 285, 60.0,
                null, null, null, null, null, null, null, null
        );
        TypingSessionSubmissionRequest explicitDefaults = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 95.0, 1, 300, 285, 60.0,
                "", "TYPING_TEST", 60, "STANDARD", 0, 0.0, List.of(), false
        );

        assertThat(service.computeFingerprint(omittedDefaults).sha256Hex())
                .isEqualTo(service.computeFingerprint(explicitDefaults).sha256Hex());

        // Blank sessionMode ("") vs null/TYPING_TEST must remain distinct
        TypingSessionSubmissionRequest blankMode = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 95.0, 1, 300, 285, 60.0,
                "", "", 60, "STANDARD", 0, 0.0, List.of(), false
        );
        assertThat(service.computeFingerprint(blankMode).sha256Hex())
                .isNotEqualTo(service.computeFingerprint(explicitDefaults).sha256Hex());

        // Casing differences on sessionMode / corpusType / invalid values must not collapse
        TypingSessionSubmissionRequest lowercaseMode = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 95.0, 1, 300, 285, 60.0,
                "", "typing_test", 60, "STANDARD", 0, 0.0, List.of(), false
        );
        TypingSessionSubmissionRequest lowercaseCorpus = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 95.0, 1, 300, 285, 60.0,
                "", "TYPING_TEST", 60, "standard", 0, 0.0, List.of(), false
        );
        assertThat(service.computeFingerprint(lowercaseMode).sha256Hex())
                .isNotEqualTo(service.computeFingerprint(explicitDefaults).sha256Hex());
        assertThat(service.computeFingerprint(lowercaseCorpus).sha256Hex())
                .isNotEqualTo(service.computeFingerprint(explicitDefaults).sha256Hex());
    }

    @Test
    void telemetryOrderAndAliasesCanonicalizeWhileOverflowRetainsSuppliedTelemetry() {
        String id = UUID.randomUUID().toString();
        TypingSessionSubmissionRequest orderA = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 1, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(
                        new KeyTelemetryDto(" ", 10, 0, 400),
                        new KeyTelemetryDto("e", 12, 1, 600),
                        new KeyTelemetryDto("\n", 2, 0, 100)
                ),
                false
        );
        TypingSessionSubmissionRequest orderB = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 1, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(
                        new KeyTelemetryDto("e", 12, 1, 600),
                        new KeyTelemetryDto("Enter", 2, 0, 100),
                        new KeyTelemetryDto("Space", 10, 0, 400)
                ),
                false
        );
        assertThat(service.computeFingerprint(orderA).sha256Hex())
                .isEqualTo(service.computeFingerprint(orderB).sha256Hex());

        // When telemetryOverflow=true, supplied telemetry MUST still be included in fingerprint!
        TypingSessionSubmissionRequest overflowWithEmpty = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 1, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(), true
        );
        TypingSessionSubmissionRequest overflowWithEntryA = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 1, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("a", 10, 0, 400)), true
        );
        TypingSessionSubmissionRequest overflowWithEntryB = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 1, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, 0.0,
                List.of(new KeyTelemetryDto("b", 10, 0, 400)), true
        );

        String hashEmpty = service.computeFingerprint(overflowWithEmpty).sha256Hex();
        String hashA = service.computeFingerprint(overflowWithEntryA).sha256Hex();
        String hashB = service.computeFingerprint(overflowWithEntryB).sha256Hex();
        assertThat(hashEmpty).isNotEqualTo(hashA);
        assertThat(hashA).isNotEqualTo(hashB);
        assertThat(hashEmpty).isNotEqualTo(hashB);
    }

    @Test
    void nonFiniteNumericValuesAreRejectedBeforeHashing() {
        String id = UUID.randomUUID().toString();
        assertThatThrownBy(() -> SessionFingerprintService.formatCanonicalDecimal(Double.NaN))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> SessionFingerprintService.formatCanonicalDecimal(Double.POSITIVE_INFINITY))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> SessionFingerprintService.formatCanonicalDecimal(Double.NEGATIVE_INFINITY))
                .isInstanceOf(IllegalArgumentException.class);

        TypingSessionSubmissionRequest nanPause = new TypingSessionSubmissionRequest(
                id, 70.0, 65.0, 96.0, 0, 300, 288, 60.0, "p",
                "TYPING_TEST", 60, "STANDARD", 0, Double.NaN, null, false
        );
        assertThatThrownBy(() -> service.computeFingerprint(nanPause))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
