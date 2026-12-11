# Stage 2.5.3 — Step 1 Final Technical Review & Evidence Reconciliation Report

**Project:** Typing Trainer (Offline-First Windows Desktop Application)  
**Stage / Step:** Stage 2.5.3 — Step 1 *(Learning Mode Foundation + PO-Authorized `REV-01` Implementation)*  
**Current Execution Scope:** **Authorized `REV-01` Only** (`Session Payload Idempotency & V4 Fingerprinting`) — Implemented & verified via backend Maven tests; **`REV-02`**, **`REV-03`**, and **Step 2** NOT implemented  
**Step 1 Overall Recommendation:** **`NOT ACCEPTED`** *(Historical `2026-11-26` baseline pending `REV-01` closure & `REV-02` FE fixes; as of `2026-11-27`, both `REV-01` and `REV-02` are **ACCEPTED WITH NON-BLOCKING OBSERVATIONS**, while Step 1 remains **`NOT ACCEPTED`** pending `REV-03` desktop packaging/UI fixes and `18` manual `WIN-KBD-01..09` / `WIN-LIFE-01..09` execution gates — see Section 13)*  
**Step 2 Gate:** **Stage 2.5.3 Step 2 is `NOT AUTHORIZED`** *(has NOT started; `PO-253-02` = **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`** as of `2026-11-30` for Option A + `D01`–`D06` planning only; Step 2 and Steps 3–4 remain **`NOT AUTHORIZED`**)*  
**Date:** 2026-11-26 *(Historical `REV-01` pass baseline; Governance Reconciliation updated `2026-11-27` and `2026-11-30` in Section 13)*  

> **Governance Reconciliation Notice (`2026-11-30` — see Section 13, [STAGE_2_5_3_REV_02_COMPLETION_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md), & [STAGE_2_5_3_PO_253_02_DECISION_RECORD.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md)):** Historical Sections 1–12 below are preserved verbatim as the `REV-01` audit baseline (`2026-11-26` / early `2026-11-27`). As of **`2026-11-30`**, **`REV-01` is ACCEPTED WITH NON-BLOCKING OBSERVATIONS** (`2026-11-27`; `REV01-AUD-OB01`..`06` retained as non-blocking backlog; zero source/V4 remediation required), **`REV-02` is ACCEPTED WITH NON-BLOCKING OBSERVATIONS** (`2026-11-27`; `OBS-REV02-01` & `OBS-REV02-03` resolved; separate `API_CONTRACT.md` §10 correction completed), **`PO-253-02` is `APPROVED FOR DESIGN AND TECHNICAL PLANNING`** (`2026-11-30`; Option A semantic SVG + `PO-253-02-D01`–`D06` — planning only, does **not** authorize implementation), **`REV-03` remains `NOT AUTHORIZED`**, Windows packaged-runtime & `18` `WIN-*` gates remain **PENDING**, **`Stage 2.5.3 Step 1` remains `NOT ACCEPTED`** *(formal `REV-01` and `REV-02` acceptances and `PO-253-02` planning approval do not constitute Step 1 acceptance)*, **`Stage 2.5.3 Step 2` remains `NOT AUTHORIZED`**, and **`Stage 2.5.3 Steps 3–4` remain `NOT AUTHORIZED`**.  

---

## Evidence Classification Legend

Every technical conclusion in this review is explicitly classified under one of these five statuses:

1. **`Implemented and verified`**: Source/schema/test code directly inspected in this review AND behavior supported by directly inspected deterministic test assertions (note: automated test suites were **not re-executed** during this read-only review pass; runtime execution status is separated explicitly in Section 7).
2. **`Implemented but not independently verified`**: Source/packaging code exists in the repository, but end-to-end runtime execution or live integration has not been executed or independently proven in this review.
3. **`Proposed but not implemented`**: Architectural design, schema migration (`V4`), DTO/validation fixes, `REV-02` parity edits, or `REV-03` fixes awaiting explicit Product Owner implementation authorization.
4. **`Pending manual verification`**: Requires execution in a live packaged Windows GUI / WebView2 process (`PENDING MANUAL VERIFICATION`).
5. **`Awaiting Product Owner approval`**: Governance/design gate awaiting Product Owner decision (`Step 1 acceptance`, `PO-253-02 Figma review`, `REV-01 V4 implementation authorization`, `REV-02 Option B implementation authorization`).

---

## 1. Executive Summary

### 1.1 Automated Execution Boundary *(Authorized `REV-01` Execution Pass)*

- **Executed in this pass (`REV-01` backend suite only):** `backend\mvnw.cmd -f backend/pom.xml test -o` — **`Tests run: 142, Failures: 0, Errors: 0, Skipped: 0`** (`BUILD SUCCESS`, observed `2026-11-26`, total time `06:34 min` after final backend code/test edit; full breakdown in Section 11.8).
- **Not executed in this pass (`Pending` / out of `REV-01` scope):** Frontend Vitest suite (`desktop/`), Rust Cargo build/tests (`src-tauri/`), packaged MSI/NSIS Windows runtime tests, and all `18` manual Windows GUI checks (`WIN-KBD-01..09`, `WIN-LIFE-01..09`). Furthermore, no `smoke_learning_api*` script exists in the repository.

### 1.2 Summary by Review Workstream

- **Learning Mode Foundation & `GAP-09` (`Implemented and verified` backend / `Pending` FE & desktop runtime checks):**
  - [V3__create_learning_mode_schema.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) is untouched and strictly learning-only (`learning_progress`, `lesson_attempts`), preserving V1/V2 tables (`PO-253-01`).
  - [CurriculumRegistryTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java#L19-L48) (`5` tests), [LearningControllerTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/controller/LearningControllerTest.java) (`4` tests), [LearningServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java) (`13` tests), [GamificationServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/gamification/service/GamificationServiceTest.java) (`9` tests), and [V2ToV3MigrationAndLearningIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java#L99-L150) (`2` tests, scoped to `.target("3")`) all pass in the latest `mvn test -o` run.
  - `GAP-09` client XP estimate parity matches `GamificationService` ([resultsAnalytics.ts#L193-L253](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/utils/resultsAnalytics.ts#L193-L253), [TypingTestResults.tsx#L162-L175](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L162-L175), [gap09Gap10Parity.test.ts#L12-L73](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/gap09Gap10Parity.test.ts#L12-L73)); `GAP-07` weak-key CTAs stay disabled/informational ([SkillDrills.tsx#L45-L78](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/SkillDrills.tsx#L45-L78), [TypingTestResults.tsx#L849-L860,L962-L973](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L849-L860)) *(FE tests not executed in REV-01 pass)*.
- **`REV-01` Idempotency & V4 SHA-256 Implementation (`Historically awaiting PO closure 2026-11-26` → `ACCEPTED WITH NON-BLOCKING OBSERVATIONS on 2026-11-27` — see Section 13):**
  - Product Owner authorized `REV-01` only. Implemented [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql), canonical v1 SHA-256 fingerprinting ([SessionFingerprintService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java)), strict Jackson deserialization ([StrictJsonDeserializers.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/json/StrictJsonDeserializers.java)), unconditional overflow telemetry validation ([KeyTelemetrySupport.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java)), SQLite `BEGIN IMMEDIATE` / rollback-safe `REQUIRES_NEW` write+read transaction coordination ([SqliteTransactionConfig.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java), [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java)), `201 Created` / `200 OK` / `409 Conflict` / `400` / sanitized `500` mapping, and `46` typing-module tests + `7` `V3ToV4MigrationAndIdempotencyIntegrationTest` tests (full report in **Section 11**; historical Section 2.1 notes below record the pre-REV-01 baseline that motivated this fix).
- **`REV-02` Option B Eligibility & PB Alignment (`Historically Confirmed FE Defects 2026-11-26` → `ACCEPTED WITH NON-BLOCKING OBSERVATIONS on 2026-11-27` — see Section 13):**
  - Backend ([TypingSessionService.java#L141-L170](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L141-L170), [DashboardService.java#L113-L115,L197-L228](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/dashboard/service/DashboardService.java#L113-L115)) and Dashboard showcase ([PersonalBestShowcase.tsx#L106-L183](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/PersonalBestShowcase.tsx#L106-L183)) already implement **Approved Option B** (save for stale javadoc at `#L132` and missing `15s >2 pause` tests).
  - **Five frontend implementation files** (`standardCorpora.ts`, `resultsAnalytics.ts`, `TypingTestConfigurator.tsx`, `TypingTestResults.tsx`, `TypingTestArena.tsx`) still actively reject `15s Sprint` or hardcode `60s`-only copy, creating an active FE↔BE mismatch. Section 3 provides the file-by-file reconciliation.
- **`REV-03` WebView2 Protection & Packaged Lifecycle (`Confirmed Packaging/UI Defects + 18 Pending Manual Gates`):**
  - `webview2-com` (`0.39`) + `ICoreWebView2Settings3::SetAreBrowserAcceleratorKeysEnabled(false)` and capture-phase JS `F5`/`Ctrl+R` prevention exist in source, **but**:
    1. `tauri.conf.json` **omits `bundle.resources`** (real packaging defect blocking standalone MSI/exe backend resolution).
    2. `manager.rs#L85` **pipes `stderr` without a reader** (real OS pipe-buffer deadlock & lost-diagnostic defect).
    3. `manager.rs#L104` uses a **`45s` synchronous handshake timeout** (operational risk on cold JVM/Flyway launch).
    4. `StatusBar.tsx#L88-L94` displays a **static `"SQLite: Ready"`** indicator even when the backend is `Offline`/`Error` (confirmed observability defect).
    5. `TypingTestArena.tsx` modals label `"Keep Typing (Esc)"` (`#L840`) / `"Resume Test (Esc / Space)"` (`#L793`) while `useKeystrokeCapture` is inactive during `PAUSED` (`#L163-L164`) and no window `Escape` listener handles modal dismissal.
  - All **`9` `WIN-KBD-01..09`** and all **`9` `WIN-LIFE-01..09`** checks remain **`PENDING MANUAL VERIFICATION`**.

---

## 2. `REV-01` — Technical Review & V4 SHA-256 Request Fingerprint Assessment

### 2.1 Verified Current Behavior & Confirmed Limitations *(Implemented + Defect Findings)*

- **Exact fields currently compared (`Implemented but incomplete` — [TypingSessionService.java#L250-L279](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L250-L279)):** `grossWpm`, `netWpm`, `accuracy`, `totalErrors`, `rawCharacters`, `correctCharacters`, `durationSeconds`, `passage` (`null` → `""`), `sessionMode` (`null` → `"TYPING_TEST"` via `equalsIgnoreCase`), `testDurationTarget` (`null` or `<=0` → `60`), recomputed boolean `isOfficialBenchmark`, and `key_telemetry` rows via `KeyTelemetrySupport.matchesPersistedTelemetry`.
- **Fields not persisted in V1–V3 schema ([TypingSessionEntity.java#L10-L57](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/entity/TypingSessionEntity.java#L10-L57)):** `corpusType`, `pauseCount`, `cumulativePauseSeconds`, and `telemetryOverflow`.
- **Confirmed current idempotency & validation bugs inspected in code:**
  1. **False-positive replay collisions:** Two conflicting payloads with the same `isOfficialBenchmark` (`true` for `COMMON`/0 pauses vs `QUOTES`/2 pauses/`59.0s`; `false` for `CODE`/0 pauses vs `CUSTOM`/4 pauses/`75.0s`) pass `isPayloadIdentical()` and replay without `409 Conflict`.
  2. **Telemetry overflow blind spot ([KeyTelemetrySupport.java#L29,L79-L84](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L29)):** When `telemetryOverflow == true`, `matchesPersistedTelemetry` returns `true` against any 0-row session regardless of what `keyTelemetry` entries were supplied, and `validateAndBuildEntities` skips its duplicate normalized key check (`#L47-L49`).
  3. **`testDurationTarget <= 0` self-conflict bug (`#L190` vs `Entity#L85` vs `#L253`):** On initial submission of `testDurationTarget: 0`, `submitSession` (`#L190`) evaluates eligibility with `0` (`false`), then `TypingSessionEntity` (`#L85`) persists `60`. An identical retry (`testDurationTarget: 0`) evaluates `#L253` (`<= 0` → `60`, `officialBenchmark = true`) and rejects an **identical replay** with `409 Conflict`!
  4. **Unconditional `201 Created` on replay ([TypingSessionController.java#L41-L46](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/controller/TypingSessionController.java#L41-L46)):** Returns `201 Created` on both initial creation and replay, diverging from [LearningController.java#L58](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java#L58) (`200 OK` vs `201 Created`) and `RESULTS_SCREEN_SPECIFICATION.md#L169`.
  5. **Primitive validation & exception-mapping gaps:** `TypingSessionSubmissionRequest` uses primitive `double`/`int` for metrics (`#L15-L34`), `@Min(0)` on `durationSeconds` (`#L33`, allows `0.0`), lacks `@DecimalMax("100.0")` on `accuracy`, lacks `@Min(0)`/`@Min(1)` on `pauseCount`/`cumulativePauseSeconds`/`testDurationTarget`, and [GlobalExceptionHandler.java#L91-L101](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L91-L101) catches unmapped `HttpMessageNotReadableException` and `DataIntegrityViolationException` as **`500 Internal Server Error`**.

### 2.2 Complete Request-Field Coverage Matrix *(Derived Directly from Implementation & Contract)*

Derived from [TypingSessionSubmissionRequest.java#L11-L54](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L11-L54) and nested [KeyTelemetryDto.java#L21-L86](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L21-L86) (`16` top-level fields + `4` nested element fields = `20` total payload fields). Note: [API_CONTRACT.md#L424-L478](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L424-L478) contains an obsolete draft `POST /sessions` JSON example (`mode`, `sourceType`, `elapsedSeconds`, `keyStats`, `completedAt`), whereas implemented DTOs & §10.2 use the `16` fields below (matching [types.ts#L68-L85](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/services/api/types.ts#L68-L85)):

| # | Field Name | Actual Java Type | Nullable? | Current Default Behavior | Current Validation Behavior | Include in Fingerprint? | Proposed V4 Canonicalization Rule | Source Evidence |
|---|---|---|---|---|---|---|---|---|
| 1 | `sessionId` | `String` (UUID) | Effectively No | None | `@NotBlank`; `UUID.fromString()` in service (`400` on invalid UUID) | **Yes** *(Canonical key + PK)* | Parse via `UUID.fromString(sessionId)` → `.toString().toLowerCase(Locale.ROOT)` (case-normalized UUID matching DB PK) | [Req#L12-L13](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L12-L13), [Svc#L174](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L174) |
| 2 | `grossWpm` | `double` *(primitive)* | **Risk:** coerces omitted/`null` to `0.0` unless boxed | None (Jackson `0.0` default) | `@Min(0)` only *(no `@NotNull`, no `isFinite` check)* | **Yes** | Upgrade V4 DTO/config to reject omitted/`null`/non-finite (`400`); normalize `-0.0`→`0.0`; unquoted JSON decimal | [Req#L15-L16](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L15-L16) |
| 3 | `netWpm` | `double` *(primitive)* | Same as `#2` | Same as `#2` | `@Min(0)` only | **Yes** | Same as `#2` (`BigDecimal.valueOf(d)` with min scale `1`, exact precision) | [Req#L18-L19](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L18-L19) |
| 4 | `accuracy` | `double` *(primitive)* | Same as `#2` | Same as `#2` | `@Min(0)` *(missing `@DecimalMax("100.0")`, differs from `LessonCompletionRequest#L24`)* | **Yes** | Same as `#2`; align `@DecimalMax("100.0")` & non-finite rejection | [Req#L21-L22](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L21-L22) |
| 5 | `totalErrors` | `int` *(primitive)* | Same as `#2` (`0`) | Same as `#2` | `@Min(0)` only | **Yes** | Box/enforce presence (`400` on omitted/`null`/float coercion); canonical base-10 integer | [Req#L24-L25](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L24-L25) |
| 6 | `rawCharacters` | `int` *(primitive)* | Same as `#2` (`0`) | Same as `#2` | `@Min(0)` only | **Yes** | Same as `#5` | [Req#L27-L28](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L27-L28) |
| 7 | `correctCharacters` | `int` *(primitive)* | Same as `#2` (`0`) | Same as `#2` | `@Min(0)` *(note `LearningService#L240` rejects `correct > raw`; `TypingSessionService` does not yet)* | **Yes** | Same as `#5` | [Req#L30-L31](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L30-L31) |
| 8 | `durationSeconds` | `double` *(primitive)* | Same as `#2` (`0.0`) | Same as `#2` | `@Min(0)` *(allows `0.0` despite message `"Duration must be positive"`)* | **Yes** | Same as `#2`; tighten to `@DecimalMin(inclusive = false)` | [Req#L33-L34](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L33-L34) |
| 9 | `passage` | `String` | **Yes** | `null` → `""` (`Svc#L188,L251`) | `@Size(max = 10000)` | **Yes** | Canonicalize `null` → `""`; preserve exact characters/whitespace/case verbatim (`""` == `null` per existing service) | [Req#L36-L37](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L36-L37), [Svc#L188](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L188) |
| 10 | `sessionMode` | `String` | **Yes** | `null` → `"TYPING_TEST"` (`Svc#L189`); blank `""` stored verbatim (`Entity#L84`) | None currently | **Yes** | Canonicalize `null` → `"TYPING_TEST"`; **keep blank `""` distinct from `null`** and **preserve casing** unless entity/SQLite `findTopByMode` (`Repo#L34`) also normalizes uppercase consistently | [Req#L39](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L39), [Svc#L189,L263](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L189), [Repo#L34](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/repository/TypingSessionRepository.java#L34) |
| 11 | `testDurationTarget` | `Integer` | **Yes** | `null` → `60` (`Svc#L190`); **bug on `<= 0`** | None *(no `@Min(1)`!)* | **Yes** | Canonicalize `null` → `60`; add `@Min(1)` (`400`) or preserve `<= 0` distinctly matching fixed eligibility/entity behavior | [Req#L41](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L41), [Svc#L190,L253](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L190), [Entity#L85](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/entity/TypingSessionEntity.java#L85) |
| 12 | `corpusType` | `String` | **Yes** | `null` → `"STANDARD"` (`Svc#L191,L266`) | None | **Yes** | Canonicalize `null` → `"STANDARD"`; if non-null blank `""` preserve `""` distinctly from `null`; if non-blank preserve or `.trim().toUpperCase(Locale.ROOT)` only matching normalized persistence | [Req#L43](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L43), [Svc#L160-L170,L191](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L160-L170) |
| 13 | `pauseCount` | `Integer` | **Yes** | `null` → `0` (`Svc#L192,L267`) | None *(negative allowed today!)* | **Yes** | Add `@Min(0)`; canonicalize `null` → `0` | [Req#L45](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L45), [Svc#L192](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L192) |
| 14 | `cumulativePauseSeconds` | `Double` | **Yes** | `null` → `0.0` (`Svc#L193,L268`) | None *(negative allowed today!)* | **Yes** | Add `@DecimalMin("0.0")` & `isFinite`; canonicalize `null` and `-0.0` → `0.0` | [Req#L47](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L47), [Svc#L193](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L193) |
| 15 | `keyTelemetry` | `List<KeyTelemetryDto>` | **Yes** | `null` and `[]` treated identically (`Support#L29`) | `@Valid`, `@Size(max = 100)`; duplicate normalized key rejected (`400`) only when overflow=`false` | **Yes** | Canonicalize `null` → `[]`; normalize aliases (`KeyTelemetryDto.normalizeKeyChar`), validate duplicates even on overflow=`true`, sort deterministically (Sec 2.4) | [Req#L49-L51](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L49-L51), [Support#L29-L55](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L29-L55) |
| 16 | `telemetryOverflow` | `Boolean` | **Yes** | `null` → `false` (`Support#L29,L80`) | None | **Yes** | Canonicalize `null` → `false` (`Boolean.TRUE.equals(...)`) | [Req#L53](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java#L53), [Support#L29](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L29) |
| 17 | `keyTelemetry[].keyChar` | `String` | No | Alias normalized (`" "`→`"Space"`, `"\n"`→`"Enter"`, `"\t"`→`"Tab"`) | `@NotNull`, `@Size(1..10)`, `isKeyCharValid()` (97-key whitelist) | **Yes** | Canonicalize via `KeyTelemetryDto.normalizeKeyChar(keyChar)` | [KeyDto#L22-L76](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L22-L76) |
| 18 | `keyTelemetry[].opportunities` | `int` | **Risk:** primitive (`0`) | Jackson `0` if omitted/null | `@Min(0)` & `errors <= opportunities` | **Yes** | Enforce non-null int; canonical base-10 integer | [KeyDto#L26-L27](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L26-L27) |
| 19 | `keyTelemetry[].errors` | `int` | **Risk:** primitive (`0`) | Jackson `0` if omitted/null | `@Min(0)` & `@AssertTrue errors <= opportunities` | **Yes** | Same as `#18` | [KeyDto#L29-L30,L78-L81](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L29-L30) |
| 20 | `keyTelemetry[].totalLatencyMs` | `int` | **Risk:** primitive (`0`) | Jackson `0` if omitted/null | `@Min(0)` | **Yes** | Same as `#18` | [KeyDto#L32-L33](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L32-L33) |

### 2.3 Canonical JSON & Normalization Verification (All 10 Edge Cases)

Audited directly against Spring Boot 3.4.1 / Jackson / Java `record` DTO semantics:

1. **Omitted vs explicit `null` fields:** For boxed/reference fields (`passage`, `sessionMode`, `testDurationTarget`, `corpusType`, `pauseCount`, `cumulativePauseSeconds`, `keyTelemetry`, `telemetryOverflow`), Jackson produces `null` identically for omitted keys and explicit `"field": null`. For **primitive** metrics (`grossWpm`..`durationSeconds`, telemetry ints), Jackson's default `FAIL_ON_NULL_FOR_PRIMITIVES = false` silently coerces omitted/`null` to `0`/`0.0`. **V4 Fix:** box required numeric fields with `@NotNull` (or enable `FAIL_ON_NULL_FOR_PRIMITIVES = true` + `@NotNull` on `Double`/`Integer`), rejecting missing metrics with `400`.
2. **Omitted vs explicit default values:** Only canonicalize `null` to defaults where the API contract/service makes them equivalent (`passage` `null`→`""`, `pauseCount` `null`→`0`, `cumulativePauseSeconds` `null`→`0.0`, `telemetryOverflow` `null`→`false`, `keyTelemetry` `null`→`[]`, `testDurationTarget` `null`→`60` once `<=0` is rejected `@Min(1)`).
3. **Empty strings vs `null`:** `passage` `null` equals `""` per `#L188` & `#L251`. By contrast, `sessionMode` `""` and `corpusType` `""` MUST **NOT** be collapsed to `null` (default) unless explicit `@NotBlank` / service normalization requires it, because `TypingSessionEntity#L84` currently persists non-null blank strings literally while SQL queries match exact strings.
4. **Integer vs decimal JSON numbers:** Keep integer DTO fields (`int`/`Integer`) serialized as integer JSON tokens (`60`) and floating-point fields (`double`/`Double`) as decimal JSON tokens with `.0` when whole (`72.0`).
5. **`72`, `72.0`, `72.000`:** In Java `double`/`Double` fields (`grossWpm`, `netWpm`, `accuracy`, `durationSeconds`, `cumulativePauseSeconds`), JSON `72`, `72.0`, and `72.000` deserialize to IEEE-754 `72.0d`. Formatted via `BigDecimal.valueOf(d)` (preserving at least scale `1`: if `scale() <= 0`, `.setScale(1)`, else `.stripTrailingZeros()`, `.toPlainString()`), all three produce unquoted `72.0`. Conversely, integer fields (`testDurationTarget`, counts) MUST disable float-to-int truncation (`CoercionConfig` / `@Digits`) rather than accepting `60.9` silently.
6. **Negative zero (`-0.0`):** `Double.compare(-0.0, 0.0)` returns `-1` in Java! **Explicit normalization required:** `double normalized = (d == 0.0) ? 0.0 : d;` before `BigDecimal.valueOf(...)`, so `-0.0` and `0.0` both canonicalize to `0.0`.
7. **Floating-point precision:** Preserve exact IEEE-754 decimal expansion via `BigDecimal.valueOf(double)` (`Double.toString` precision — e.g. `95.0` vs `95.0001` remain distinct; never round before hashing).
8. **Non-finite numbers (`NaN`, `Infinity`, `-Infinity`):** Default Jackson rejects unquoted `NaN`/`Infinity` via `HttpMessageNotReadableException` (**currently returning `500` in `GlobalExceptionHandler`!**), and `"NaN"` coercion can throw parse errors. **V4 Fix:** explicitly map `HttpMessageNotReadableException` → `400 Bad Request` AND validate `Double.isFinite(...)` before canonical serialization.
9. **String values vs numeric values:** In canonical pre-hash JSON, strings MUST be JSON-quoted (`"72"`) and numbers MUST be unquoted (`72.0`). Furthermore, **caveat in current Jackson config:** Jackson defaults allow coercing JSON string `"72.0"` into `double`/`int` fields (`MapperFeature.ALLOW_COERCION_OF_SCALARS=true`)! Unless V4 configures Jackson `CoercionAction.Fail` for `String` → numeric primitives/wrappers, `"grossWpm": "72"` and `"grossWpm": 72` could silently coerce to identical Java doubles. Document and lock down scalar coercion in V4.
10. **Enum casing and invalid enum values:** Neither `sessionMode` nor `corpusType` is a Java `enum`; both are free `String` fields. Today, `TypingSessionService.isPayloadIdentical#L263` uses `equalsIgnoreCase` for `sessionMode`, while `TypingSessionRepository#L34` (`WHERE s.sessionMode = :mode`) is **case-sensitive** in SQLite! Do **not** blindly lowercase/uppercase invalid or arbitrary strings unless the service/controller also rejects invalid modes/corpora OR canonicalizes persisted values identically before saving.

### 2.4 Telemetry Canonicalization Verification

- **Is ordering semantically irrelevant? YES (`Confirmed`):**
  - Frontend [telemetryCollector.ts#L26-L130](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/telemetryCollector.ts#L26-L130) accumulates entries in a `Map<string, KeyRecord>` iterated in arbitrary first-encounter typing order.
  - [TypingTestResults.tsx#L187-L194](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L187-L194) and [KeyTelemetryDto.java#L62-L76](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L62-L76) normalize `" "`→`"Space"`, `"\n"`→`"Enter"`, `"\t"`→`"Tab"`, and [KeyTelemetryEntity.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/entity/KeyTelemetryEntity.java) has **no ordering/position column**. `KeyTelemetrySupport.matchesPersistedTelemetry` (`#L90-L101`) verifies unordered map equality.
- **Deterministic V4 ordering rule:**
  1. Run full validation (including whitelist, bounds, and duplicate-normalized-key check) on `keyTelemetry` **regardless** of `telemetryOverflow` flag (removing `#L29`/`#L79` bypass on duplicate check). Duplicate normalized keys (e.g., `" "` + `"Space"`) reject with `400 Bad Request`.
  2. Map each item `{ keyChar: normalizeKeyChar(keyChar), opportunities, errors, totalLatencyMs }`.
  3. Sort ascending by full tuple `(keyChar, opportunities, errors, totalLatencyMs)`.
- **Overflow preservation (`telemetryOverflow = true`):**
  - **CRITICAL:** Even if `telemetryOverflow = true` causes `validateAndBuildEntities` to skip inserting `key_telemetry` rows per `D-01`, canonical V4 hashing **MUST include both `telemetryOverflow` AND all normalized/sorted `keyTelemetry` elements**. A retry switching `{ telemetryOverflow: true, keyTelemetry: [] }` vs `{ telemetryOverflow: true, keyTelemetry: [{ keyChar: 'a', ... }] }` has a distinct payload and **MUST return `409 Conflict`**.

### 2.5 Transaction, `BEGIN IMMEDIATE`, and Concurrency Safety Analysis

- **Technical Assessment of Proposed `BEGIN IMMEDIATE` in Spring / Hibernate / `sqlite-jdbc`:**
  - `backend/pom.xml` uses Spring Boot `3.4.1`, `org.xerial:sqlite-jdbc`, and `hibernate-community-dialects` (`SQLiteDialect`), with `application.yml#L8` (`hikari.maximum-pool-size: 1`) and `connection-init-sql` setting `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`.
  - **Critical finding:** In `JpaTransactionManager` + `sqlite-jdbc`, Spring acquires the JDBC connection and starts transactions with `Connection.setAutoCommit(false)` (defaulting to SQLite `DEFERRED` transaction mode unless configured otherwise). Issuing a raw `BEGIN IMMEDIATE` via `JdbcTemplate` **inside** an active Spring `@Transactional` / `TransactionTemplate` block causes SQLite error `cannot start a transaction within a transaction` once Hibernate or JDBC has opened an implicit/deferred transaction!
  - **Why `maximum-pool-size: 1` is NOT a primary concurrency guarantee:** Pool size `1` only throttles single-JVM Hikari checkouts; multi-threaded tests using separate DataSources, external SQLite readers/writers under WAL, or any future pool enlargement >1 expose classic `findById` → `save` TOCTOU races and `SQLITE_BUSY` deadlocks on read-to-write lock upgrades (`SQLite` rejects deferred lock upgrades immediately without waiting on `busy_timeout`!).
  - **Safe V4 Introduction Sequence:**
    1. **Configure SQLite `IMMEDIATE` transaction mode cleanly at the driver/TM boundary** (e.g., `SQLiteConfig` `transaction_mode = IMMEDIATE` on the write `DataSource` or custom `JpaTransactionManager` hook issuing `BEGIN IMMEDIATE` prior to Hibernate session start, **NOT** ad-hoc SQL inside an existing Hibernate transaction).
    2. Pre-validate request, compute V4 SHA-256 `payload_fingerprint`, normalize `keyTelemetry`, and evaluate `isOfficialBenchmark` **before** opening the DB write transaction.
    3. **Execute Transaction 1 (`TransactionTemplate` `PROPAGATION_REQUIRED`):**
       - Query `typingSessionRepository.findById(sessionId)`:
         - **Present:** Compare `payload_fingerprint`:
           - `null` (legacy V1–V3 row) → throw `ConflictException` (`409`).
           - Mismatch → throw `ConflictException` (`409`).
           - Exact match → return `SessionSubmissionOutcome(response, created = false)` → **`200 OK`**.
         - **Absent:** Persist `TypingSessionEntity`, save normalized `key_telemetry` batch (when `!overflow && !empty`), and call `gamificationService.awardReward(...)` (`reward_event_id = "SESSION_" + sessionId`, enforced by `user_reward_ledger.reward_event_id PK`) inside the **same transaction**, returning `created = true` → **`201 Created`**.
    4. **Concurrent Race Recovery + PersistenceContext Safety:**
       - If concurrent writers somehow race on `typing_sessions.id PK`, `saveAndFlush()` throws `DataIntegrityViolationException`, poisoning Tx 1's Hibernate `EntityManager`. Do **NOT** continue reading on the same tainted `EntityManager`!
       - Catch `DataIntegrityViolationException` outside Tx 1 (letting Tx 1 roll back completely — guaranteeing **zero** orphaned `key_telemetry` or `user_reward_ledger` rows), then execute **Transaction 2 (`TransactionTemplate` read-only / `PROPAGATION_REQUIRES_NEW`)** calling fresh `findById(sessionId)`: match → **`200 OK`**, mismatch/`NULL` → **`409 Conflict`**.
    5. **Database Final Safety Net:** Primary/Unique keys (`typing_sessions.id PK`, `user_reward_ledger.reward_event_id PK`, `lesson_attempts.session_id UNIQUE` + `FK CASCADE` with `PRAGMA foreign_keys = ON`) remain the final atomic barrier. Also map `DataIntegrityViolationException` cleanly in `GlobalExceptionHandler` as fallback protection.

### 2.6 Legacy V1–V3 Compatibility Policy

- Pre-V4 rows omitted `corpus_type`, `pause_count`, `cumulative_pause_seconds`, and `telemetry_overflow`; those fields are **unrecoverable**.
- V4 migration (`V4__add_session_audit_and_fingerprint.sql`) **MUST keep `payload_fingerprint TEXT NULL`** (no fabricated backfill of `"STANDARD"`, `0`, `0.0`, `false` onto historical V1–V3 rows).
- **Mandatory fail-closed behavior:** Any `POST /api/v1/sessions` retry referencing a legacy row whose `payload_fingerprint IS NULL` **MUST fail closed with `HTTP 409 Conflict`**, preventing both silent corruption and false-positive `200`/`201` replays.

### 2.7 Required V4 Tests & Unresolved Risks *(To Implement Only Upon PO V4 Authorization)*

- **Unresolved technical risks identified in this review:**
  1. **Jackson scalar coercion risk:** Current config permits `"72"` strings into `double`/`int` fields and coerces missing primitives to `0`/`0.0`. Must tighten `typing` request deserialization/validation carefully without breaking existing JS numeric payloads (`JSON.stringify` emits numbers, never strings, in `apiClient.ts#L68`).
  2. **`LearningService` parallel idempotency (`isAttemptPayloadIdentical`):** Notice [LearningService.java#L538-L559](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L538-L559) checks `telemetryOverflow` via the same `KeyTelemetrySupport.matchesPersistedTelemetry` (`#L556`) and leaves `passage` unchecked when blank/null (`#L548`); when V4 adds `payload_fingerprint`, consider extending fingerprint coverage or tightening `KeyTelemetrySupport` uniformly.
- **Required V4 tests (not yet present/not implemented):**
  - Parameterized canonical equivalence & inequality unit tests covering all 10 JSON/numeric cases (`-0.0 == 0.0`, `72 == 72.0` float vs `int` distinction, `NaN`/`Infinity`→`400`, string `"72"` rejection/distinction, reordered `keyTelemetry` equivalence, `" "` vs `"Space"` equivalence, `telemetryOverflow=true` with distinct arrays→`409`, blank `sessionMode ""` vs `null`→`409`).
  - Controller MockMvc tests (`201 Created` new vs `200 OK` verified replay vs `409 Conflict` mismatch & legacy `NULL`).
  - SQLite integration tests proving: (a) altered `corpusType`/`pauseCount`/`cumulativePauseSeconds` triggers `409`, (b) V3→V4 populated upgrade leaves legacy `payload_fingerprint IS NULL` and retries fail closed `409`, (c) simulated concurrent duplicate race (`DataIntegrityViolationException` / rollback) yields exactly `1` session, `1` ledger row, `0` duplicate XP, and clean `200`/`409`.

---

## 3. `REV-02` — Option B Implementation-Parity Assessment

> **Historical Baseline Note (Updated `2026-11-27` — see Section 13):** Subsections 3.1–3.2 preserve the pre-`REV-02` gap baseline documented prior to `REV-02` implementation. `REV-02` was subsequently implemented, remediated (`OBS-REV02-01`, `OBS-REV02-03`), independently audited, and **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** by the Product Owner on `2026-11-27` (see Section 13 and [STAGE_2_5_3_REV_02_COMPLETION_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md)).

**Approved Policy (`PO-253-07` Option B):**
- **15s Sprint:** No pause-count or cumulative pause-duration limit; `>= 95.0%` accuracy; approved standard corpus (`common`/`quotes`; `STANDARD`/`COMMON`/`COMMON_WORDS`/`QUOTES`/`SENTENCES`); `TYPING_TEST` mode only; separate **`best15sWpm`** record.
- **60s Standard:** `<= 2` pauses; `<= 60.0s` cumulative pause duration; `>= 95.0%` accuracy; approved standard corpus; `TYPING_TEST` mode only; separate **`best60sWpm`** record.
- **Universal Rules:** `CODE`, `CUSTOM`, `LEARNING_MODE`, `DEVELOPER_MODE`, `30s`, `120s`, and custom durations excluded; `15s` and `60s` PB categories must never overwrite or compare against one another.

### 3.1 Cross-Layer Parity & Discrepancy Classification Matrix

| Area / File | Lines / Symbols | Classification | Detailed Technical Findings |
|---|---|---|---|
| **1. Backend Eligibility** [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java) | `#L141-L170` (`evaluateBenchmarkEligibility`, `isApprovedBenchmarkCorpus`) | **`Already correctly implemented`** | `sessionMode` checked non-blank == `TYPING_TEST`; `accuracy >= 95.0`; `isApprovedBenchmarkCorpus` excludes `CODE`/`CUSTOM`; `durationTarget == 15` returns `true` with zero pause checks; `durationTarget == 60` checks `pauseCount <= 2` & `cumulativePauseSeconds <= 60.0`; all other durations return `false`. |
| Same file (Javadoc) | `#L132` | **`Documentation-only inconsistency`** | Comment `#L132` still reads *"Pending PO-253-07 clarification regarding 15-second Sprint pause thresholds..."*. |
| **2. Backend Queries** [TypingSessionRepository.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/repository/TypingSessionRepository.java) | `#L21-L40` (`findTopBenchmark`) | **`Already correctly implemented`** *(with minor defense-in-depth note / `Requires additional evidence`)* | Queries `WHERE s.testDurationTarget = :duration AND s.accuracy >= :minAccuracy AND s.officialBenchmark = true ORDER BY s.netWpm DESC`. Separating `:duration = 15` vs `:duration = 60` keeps categories disjoint; relies on `submitSession` storing `officialBenchmark = false` for non-`TYPING_TEST` modes (adding `AND s.sessionMode = 'TYPING_TEST'` + SQLite integration proof strengthens defense-in-depth). |
| **3. Dashboard Summary** [DashboardService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/dashboard/service/DashboardService.java) | `#L113-L115`, `#L197-L228` | **`Already correctly implemented`** | Queries `findTopBenchmark(15, 95.0, PageRequest.of(0, 1))` → `best15sWpm` independently from `findTopBenchmark(60, 95.0, PageRequest.of(0, 1))` → `best60sWpm` and `PrimaryMetricsDto.bestWpm` (`60s` headline). Zero cross-contamination. |
| **4. Dashboard Showcase** [PersonalBestShowcase.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/PersonalBestShowcase.tsx) | `#L106-L183` | **`Already correctly implemented`** *(Correction to prior 19-file list)* | Card 1 (`#L113-L147`) renders `15s Sprint` (`best15sWpm`, `'Sprint'`, `'≥95% required'`); Card 2 (`#L149-L183`) renders `60s Benchmark` (`best60sWpm`, `'Official'`, `'Standard corpus'`); empty-state text (`#L107`) reads *"Complete a 15s speed sprint, 60s test, or code drill with ≥95% accuracy..."*. Prior plan unnecessarily listed structural edits here — **no functional change needed**. *(Only optional tooltip copy if clarifying `No pause limit on 15s` vs `<=2 pauses on 60s` is desired.)* |
| **5. Dashboard Headline Card** [PrimaryMetricCards.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/PrimaryMetricCards.tsx) | `#L30-L59` | **`Already correctly implemented`** *(Consistent with D3/D4)* | Explicitly badges `BEST WPM` as `"60s PB"` / `"Official 60s test (≥ 95% Acc)"`, accurately matching `DashboardService.primaryMetrics.bestWpm`. |
| **6. Configurator Metadata** [standardCorpora.ts](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/corpora/standardCorpora.ts) | `#L19-L26` (`DURATION_OPTIONS`), `#L200-L207` (`isOfficialBenchmarkEligible`) | **`Confirmed implementation defect`** | Sets `preset: 15` `isBenchmark: false`; `isOfficialBenchmarkEligible(duration, corpus)` returns `duration === 60 && (corpus === 'common' \|\| corpus === 'quotes')`, blocking `15s` Sprint. |
| **7. Results Analytics** [resultsAnalytics.ts](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/utils/resultsAnalytics.ts) | `#L120-L182` (`PersonalBestCheckResult`, `evaluatePersonalBest`) | **`Confirmed implementation defect`** | Rejects `duration !== 60` (`#L144-L150`: `'Sprint mode (15s duration — PB requires 60s benchmark)'`), accepts only `previousBest60sWpm`, and does not split Option B pause gates (`60s` only) or compare `15s` against `previousBest15sWpm`. Also `#L153-L159` only blacklists `'custom'`/`'code'` instead of strictly whitelisting `['common', 'quotes']`. |
| **8. Configurator UI** [TypingTestConfigurator.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestConfigurator.tsx) | `#L261`, `#L301-L310`, `#L317-L319`, `#L361`, `#L603` | **`Confirmed implementation defect`** | Relies on `isOfficialBenchmarkEligible(duration, corpus)` (`15s` gets no `official-pb-indicator` or card trophy), `official-pb-indicator` copy/title mentions only All-Time / generic PB (`#L305-L308`), and `#L603` labels both `{duration}s Benchmark` without distinguishing `15s Sprint PB` vs `Official 60s PB`. |
| **9. Results UI** [TypingTestResults.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx) | `#L8`, `#L53`, `#L83-L117`, `#L146-L159`, `#L434,L440,L462,L465` | **`Confirmed implementation defect`** | Only accepts/fetches `best60sWpm` (`#L53`, `#L106`, ignores `summary.personalBests?.best15sWpm`), passes only `previousBest60sWpm` to `evaluatePersonalBest` (`#L156`), and hardcodes `"NEW ALL-TIME PERSONAL BEST!"`, `"inaugural official 60s benchmark record"` (`#L440`), `"Official 60s Benchmark Completed"` (`#L462`). *(Note: `TypingTestRoute.tsx#L100-L116` delegates PB baseline loading to `TypingTestResults` cleanly without overriding it — once `TypingTestResults` reads `best15sWpm` & `best60sWpm`, route handoff aligns.)* |
| **10. Arena Completed UI** [TypingTestArena.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx) + [useTypingEngineStore.ts#L629-L644](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L629-L644) | `TypingTestArena.tsx#L332-L337`; `useTypingEngineStore.ts#L630-L644` | **`Confirmed implementation defect`** | `TypingTestArena.tsx#L335` hardcodes `"Official 60s Benchmark Run"` even when `config.duration === 15`. *(Inspecting `useTypingEngineStore.ts#L630-L644` also reveals secondary dead/stale logic: `buildPayload` sets `isTargetDuration` including `120`! `TypingTestResults` currently overwrites/recomputes backend submission fields from `config`, avoiding sending `store`'s `isOfficialBenchmark`, but `TypingTestArena` uses `config.isOfficialBenchmark` from `standardCorpora.ts`.)* |
| **11. Analytics Page** [Analytics.tsx](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/Analytics.tsx) | `#L1-L85` | **`Requires additional evidence` / Deferred Stage** | Static Stage placeholder UI (`0 WPM`, `"Start a Benchmark Test"`, Stage 2.5.4+ scope); contains no PB calculation or pause logic today. |
| **12. Test Files** *(see §3.2)* | `standardCorpora.test.ts`, `TypingTestConfigurator.test.tsx`, `TypingTestResults.test.tsx`, `gap09Gap10Parity.test.ts`, `TypingSessionServiceTest.java` | **`Confirmed implementation defect` / Missing coverage** | 4 FE tests currently lock in old `15s = false` behavior; BE `TypingSessionServiceTest` tests `15s` only at `(0, 0.0)`. |
| **13. Design & Contract Docs** *(5 docs)* | `TEST_CONFIGURATION_SPECIFICATION.md#L68,L75`, `RESULTS_SCREEN_SPECIFICATION.md#L149-L152`, `STAGE_2_5_DISCOVERY_REPORT.md#L115`, `STAGE_2_5_ACCEPTANCE_CRITERIA.md#L131`, `API_CONTRACT.md#L565,L942` | **`Documentation-only inconsistency`** | Spec/planning docs conflict on 15s status (`Unofficial Sprint` vs `Official Sprint PB`, `<=2 pauses` applied to both vs 60s only) and still mark `PO-253-07` open. Update alongside authorized FE parity implementation. |

### 3.2 Missing / Misaligned Automated Regression Tests *(Inspected Without Modification)*

Audited against all 8 Option B regression criteria:

1. **Sprint qualifies with `> 2` pauses:** **MISSING** on both BE (`TypingSessionServiceTest.java#L590-L592` passes only `pauseCount=0, cumulativePauseSeconds=0.0`) and FE (`resultsAnalytics` rejects 15s entirely).
2. **Sprint qualifies with `> 60s` cumulative pause duration:** **MISSING** on both BE and FE.
3. **Standard (`60s`) rejected with `> 2` pauses:** **Covered in code** ([TypingSessionServiceTest.java#L615](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java#L615), [gap09Gap10Parity.test.ts#L80](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/gap09Gap10Parity.test.ts#L80), [TypingTestResults.test.tsx#L200-L205](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/TypingTestResults.test.tsx#L200-L205)).
4. **Standard (`60s`) rejected with `> 60s` cumulative pause:** **Covered in code** ([TypingSessionServiceTest.java#L618](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java#L618), [gap09Gap10Parity.test.ts#L81](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/gap09Gap10Parity.test.ts#L81)); missing pause `>60.0s` UI test in `TypingTestResults.test.tsx`.
5. **Sprint (`best15sWpm`) and Standard (`best60sWpm`) PBs remain separate:** Partially tested in mocked unit tests ([DashboardServiceTest.java#L190-L228](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/dashboard/service/DashboardServiceTest.java#L190-L228), [PersonalBestShowcase.test.tsx#L7-L47](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/__tests__/PersonalBestShowcase.test.tsx#L7-L47)); **MISSING** SQLite `DashboardService` integration test proving high `15s` WPM doesn't affect `best60sWpm`/`bestWpm`, and **MISSING** `TypingTestResults` test comparing `15s` against `previousBest15sWpm` vs `previousBest60sWpm`.
6. **Ineligible corpora (`CODE`, `CUSTOM`) excluded across 15s & 60s:** Covered ([TypingSessionServiceTest.java#L603-L608](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java#L603-L608), [gap09Gap10Parity.test.ts#L82-L83,L106-L109](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/gap09Gap10Parity.test.ts#L82-L83), [TypingTestResults.test.tsx#L173-L189](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/TypingTestResults.test.tsx#L173-L189)).
7. **Ineligible session modes (`LEARNING_MODE`, `DEVELOPER_MODE`) excluded:** Tested for `60s` (`TypingSessionServiceTest.java#L611-L612`); **MISSING** for `15s` Sprint mode exclusion.
8. **Frontend & backend eligibility agree:** **FAILING BY DESIGN UNTIL ALIGNED** (`standardCorpora.test.ts#L28`, `TypingTestConfigurator.test.tsx#L60`, `TypingTestResults.test.tsx#L162-L171`, `gap09Gap10Parity.test.ts` assert `15s` ineligible, contradicting backend `TypingSessionService`; `TypingTestArena.test.tsx` also lacks a `15s` vs `60s` completed badge test).

---

## 4. `REV-03` — Windows WebView2 Keyboard Protection & Packaged Lifecycle Assessment

### 4.1 Keyboard Protection Source & Test Audit

- **Native Windows WebView2 COM configuration (`Implemented but not independently verified` on live GUI):**
  - [Cargo.toml#L29-L31](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/Cargo.toml#L29-L31) scopes `webview2-com = "0.39"` and `windows-core = "0.62"` strictly under `[target.'cfg(windows)'.dependencies]`.
  - [lib.rs#L29-L58](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L29-L58) obtains the main webview in `setup`, casts `ICoreWebView2Settings` → `ICoreWebView2Settings3`, and invokes `settings3.SetAreBrowserAcceleratorKeysEnabled(false)` (logging via `log::warn!` on failure without panicking). Rust unit test `webview2_settings3_interface_is_linked` (`#L102-L109`) only checks non-zero COM GUID linkage, **NOT** runtime WebView2 accelerator suppression.
- **Per-shortcut implementation & companion test boundaries (`DOM/jsdom` evidence only):**
  1. **`F5` & `Ctrl+R` reload prevention:** [useKeyboardShortcuts.ts#L15-L23,L126](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23) attaches capture-phase `handleReloadCapture` preventing `F5` and `(Ctrl|Meta) && !altKey && key.toLowerCase() === 'r'` without calling `stopPropagation()`. Companion DOM tests: [useKeyboardShortcuts.test.ts#L134-L152](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/__tests__/useKeyboardShortcuts.test.ts#L134-L152), [TypingTestArena.test.tsx#L510-L532](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/TypingTestArena.test.tsx#L510-L532). *(Not proven on native Win32 WebView2 accelerator dispatch until manual execution.)*
  2. **Normal typing:** [useKeystrokeCapture.ts#L40-L77](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/hooks/useKeystrokeCapture.ts#L40-L77) scopes keystroke listening to `containerRef` (`Space`/`Backspace`/`Tab`/`Enter` scroll prevented; IME composition suppressed). `useKeyboardShortcuts.ts#L31-L55` suppresses nav shortcuts inside `<input>`/`<textarea>`/`contentEditable` and `[role="dialog"]`. Companion DOM tests: `useKeyboardShortcuts.test.ts#L78-L120`, `TypingTestArena.test.tsx#L145-L185,L252-L290,L484-L490`.
  3. **`F1` handling:** Capture guard skips `F1`; nothing prevents default on `F1`. Companion DOM tests: `useKeyboardShortcuts.test.ts#L155-L164`, `TypingTestArena.test.tsx#L492-L497`. *(Native Edge/WebView2 F1 help/feedback accelerator behavior inside `SetAreBrowserAcceleratorKeysEnabled(false)` requires live GUI check `WIN-KBD-04`.)*
  4. **`Escape` handling — Confirmed Partial Defect / UX Caveat Discovered in Review:**
     - `CommandPalette.tsx#L241-L265` binds a `window` `keydown` listener closing the palette cleanly on `Escape`.
     - `TypingTestResults.tsx#L287-L292` returns to Dashboard `/` on `Escape`.
     - `useKeystrokeCapture.ts#L47-L53` fires `onEscape` inside `TypingTestArena` (`#L166-L172`) to pause `RUNNING` tests (`pause-modal` opens, tested in `TypingTestArena.test.tsx#L196-L200,L500`).
     - **DISCREPANCY (`Confirmed defect / modal Escape gap`):** Once paused, `TypingTestArena.tsx#L163-L164` sets `useKeystrokeCapture` `isActive = engineState === 'RUNNING' || 'IDLE' || 'COUNTDOWN'` (i.e., **`false` during `PAUSED`**!) and `handleGlobalKeyDown` (`#L211-L245`) does NOT listen for `Escape`. Therefore, pressing hardware **`Escape`** while `pause-modal` (`"Resume Test (Esc / Space)"` `#L793`) OR `restart-confirm-modal` (`"Keep Typing (Esc)"` `#L840`) is open has **no bound Escape handler**! Existing Test 8 & Test 22 clicked the buttons rather than pressing `Escape`!
  5. **`Ctrl+1` through `Ctrl+8`:** [useKeyboardShortcuts.ts#L85-L123](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L85-L123) navigates to the 8 routes; Test [useKeyboardShortcuts.test.ts#L34-L63](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/__tests__/useKeyboardShortcuts.test.ts#L34-L63) asserts DOM navigation only.
  6. **Restart confirmation (`>10s`), cancellation, and confirmation:** [TypingTestArena.tsx#L151-L159](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L151-L159) pauses the session cleanly (`engineStore.pauseSession()`) when `engineState === 'RUNNING' && activeSeconds > 10` and opens `restart-confirm-modal` (`#L817-L854`); clicking `"Keep Typing (Esc)"` (`#L833-L840`) dismisses modal, calls `engineStore.resumeSession()`, and focuses canvas; clicking `"Discard & Restart"` (`#L843-L850`) runs `handleRestart()` clearing back to `IDLE`. Companion DOM Test 22 (`TypingTestArena.test.tsx#L505-L538`) tests button-click cancel/confirm in jsdom only (no Esc key test in modal).

### 4.2 Packaged Application Lifecycle Investigation (All 4 Reported Issues)

| # | Reported Issue | Actual Inspection Evidence | Classification | Operational Impact | Smallest Safe Recommended Correction *(Not Implemented)* |
|---|---|---|---|---|---|
| **1** | `tauri.conf.json` omits `bundle.resources` | [tauri.conf.json#L30-L48](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/tauri.conf.json#L30-L48) defines `"active": true`, `"targets": ["msi"]`, `"icon"`, `"windows"`, with **no `"resources"`**. Meanwhile [manager.rs#L147-L159](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/backend/manager.rs#L147-L159) expects `<exe_dir>/resources/typing-trainer-backend.jar` (`is_jar = true`), and fallback (`#L62-L65`) assumes repo relative `..\backend\target\typing-trainer-backend-0.1.0-SNAPSHOT.jar`. *(Also note `#L52` spawns bare `"java"`, assuming JRE availability or bundled runtime per `AGENTS.md §2`.)* | **Real defect** | Installed `.msi` or standalone `app.exe` outside `desktop/src-tauri` fails to locate the JAR, falls back to missing `..\backend` path, and fails startup (`WIN-LIFE-01`/`02`). | Add `"resources"` in `tauri.conf.json` mapping staged backend JAR to `"resources/typing-trainer-backend.jar"` (plus stage/bundle JRE or verify Java path in packaged installer). |
| **2** | `manager.rs` uses `45s` backend handshake timeout | [manager.rs#L104](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/backend/manager.rs#L104) calls `read_port_handshake(stdout, Duration::from_secs(45))` blocking Tauri command `start_backend` synchronously (`#L83-L85`, called by [useBackendHealth.ts#L33](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useBackendHealth.ts#L33)) and immediately `child_proc.kill()`s at `#L107` after `45s`. | **Potential risk** | Cold JVM + Flyway migration + Hibernate validation on slower or AV-scanned Windows desktops may exceed `45s`, prematurely killing a healthy starting backend (`WIN-LIFE-02`/`08`). | Increase handshake timeout headroom (e.g., `60–90s`) or support async progress polling while `java.exe` remains alive. |
| **3** | Backend `stderr` piped without reader | [manager.rs#L84-L85](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/backend/manager.rs#L84-L85) sets both `cmd.stdout(Stdio::piped())` and `cmd.stderr(Stdio::piped())`. Lines `#L98-L101` take **only `stdout`**; `stderr` is never taken or drained anywhere in `manager.rs`. | **Real defect** | On Windows, an unread `stderr` OS pipe fills its finite kernel buffer on verbose Spring/Hibernate/Flyway warnings or errors, **deadlocking** the backend JVM (`WIN-LIFE-02`/`08`/`09`), while hiding failure root causes from Tauri logs. | Take `child_proc.stderr.take()` after `spawn()` and spawn a lightweight background reader thread draining/logging lines safely (without leaking tokens/sensitive paths). |
| **4** | `StatusBar.tsx` displays static `"SQLite: Ready"` | [StatusBar.tsx#L88-L94](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/StatusBar.tsx#L88-L94) hardcodes green `"SQLite: Ready"` (`text-emerald-600`, static `<span>`) disconnected from `backendState` (`Online`/`Starting`/`Offline`/`Error`) or `/api/v1/system/info` (`healthService.ts#L9-L11`). | **Confirmed implementation defect** | During `Backend startup failure` (`WIN-LIFE-08`) or `SQLite init failure` (`WIN-LIFE-09`), `Backend: Offline` turns red while the UI still claims green `"SQLite: Ready"`, misleading diagnostics. | Bind SQLite badge color and label to `backendState` (`Ready` only when `Online`; `Checking` when `Starting`/`Reconnecting`; `Unavailable` when `Offline`/`Error`). |

### 4.3 Live Windows Keyboard Verification Checklist (`WIN-KBD-01` .. `WIN-KBD-09`)

> All `9` live WebView2 keyboard checks remain unexecuted in a packaged Windows GUI window. Companion DOM/Rust unit tests are listed separately and **do not constitute live Windows verification**.

| Test ID | Scope & Procedure Summary | Companion Automated Coverage *(Non-GUI Only)* | Manual Live Windows Verification Status |
|---|---|---|---|
| **WIN-KBD-01** | Press hardware `F5` on `/` and in active `SCR-202` (`<=10s` elapsed) in built `app.exe`. | `useKeyboardShortcuts.test.ts#L139-L141`; `lib.rs` `ICoreWebView2Settings3` COM code. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-02** | Press `Ctrl+R` (CapsLock OFF & ON) on `/` and inside `SCR-202` (`<=10s`). | `useKeyboardShortcuts.test.ts#L143-L149`; `TypingTestArena.test.tsx#L522-L532`. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-03** | Type letters, spaces, punctuation, digits, `Enter`, `Tab` inside `SCR-202` & `SCR-201` `<textarea>`. | `TypingTestArena.test.tsx#L145-L185,L252-L290`; `useKeyboardShortcuts.test.ts#L78-L108`. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-04** | Press hardware `F1` on `/` and active `SCR-202` under native WebView2 accelerator suppression. | `useKeyboardShortcuts.test.ts#L155-L163`; `TypingTestArena.test.tsx#L492-L497`. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-05** | Press `Escape` in active `SCR-202` (pauses), inside Command Palette (closes), and in pause/confirm modals *(inspect §4.1 modal `Esc` defect)*. | `TypingTestArena.test.tsx#L195-L200` (Arena pause); `CommandPalette.tsx#L242-L245` (code). | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-06** | Press `Ctrl+1` .. `Ctrl+8` outside `<input>`/`<textarea>`/`[role="dialog"]`. | `useKeyboardShortcuts.test.ts#L34-L63`. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-07** | Type past `>10s` in `SCR-202`, press `F5` and `Ctrl+R`, verify `restart-confirm-modal` opens without reload. | `TypingTestArena.test.tsx#L505-L532`. | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-08** | Click `"Keep Typing (Esc)"` (and test hardware `Esc`) in `restart-confirm-modal`, verify resumed progress & focus. | `TypingTestArena.test.tsx#L519-L520` (button click only; hardware `Esc` unimplemented while paused). | **PENDING MANUAL VERIFICATION** |
| **WIN-KBD-09** | Click `"Discard & Restart"` in `restart-confirm-modal`, verify clean reset without orphaned/partial session save. | `TypingTestArena.test.tsx#L534-L537`. | **PENDING MANUAL VERIFICATION** |

### 4.4 Packaged Application Lifecycle Verification Checklist (`WIN-LIFE-01` .. `WIN-LIFE-09`)

| Test ID | Preconditions & Execution Target | Inspectable Code Risk Affecting Gate | Verification Status |
|---|---|---|---|
| **WIN-LIFE-01** | Launch built packaged `app.exe` (`1440×900` window opens cleanly). | Blocked unless JAR & frontend/runtime staged together (`tauri.conf.json` missing `bundle.resources`). | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-02** | Backend child `java.exe` startup + `127.0.0.1:<port>` bind + `JobObject` PID assignment + `[TYPING_TRAINER_BACKEND_PORT]` handshake. | `bundle.resources` missing (#1), `45s` timeout (#2), unread `stderr` pipe (#3). | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-03** | Clean/V2 SQLite DB creation/migration in `%APPDATA%\TypingTrainer\data\typing-trainer.db` (`WAL`, `busy_timeout=5000`, `foreign_keys=ON`). | Verified in `FlywayConfig.java#L24-L80` code only; packaged run unexecuted. | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-04** | Frontend `useBackendHealth` reaches `Online`, `X-Request-Token` passes, Dashboard + session persistence round-trip live DB. | `useBackendHealth.ts#L22-L54`, `apiClient.ts`, `RequestTokenFilter.java`. | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-05** | Normal window close (`WindowEvent::Destroyed` → `state.backend.shutdown()`, `lib.rs#L62-L69`). | `manager.rs#L135-L144` calls `child.kill()` without wait (`WIN-LIFE-06` check). | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-06** | Verify zero orphaned `java.exe` / freed loopback port after normal & abrupt `app.exe` termination (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`). | `job_object.rs#L38-L100` (`CreateJobObjectW` + `SetInformationJobObject`). | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-07** | Immediate second launch of `app.exe` opens clean new ephemeral port, zero `SQLITE_BUSY`, retained persisted sessions. | Relies on clean shutdown & SQLite WAL release. | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-08** | Backend startup failure test (missing JAR / broken `java` / forced timeout): UI stays stable (`Offline`), offers Retry. | `StatusBar.tsx#L88-L94` still falsely displays `"SQLite: Ready"` while `Backend: Offline`. | **PENDING MANUAL VERIFICATION** |
| **WIN-LIFE-09** | SQLite initialization failure test (unwritable path / locked/corrupt DB): JVM exits non-zero cleanly, zero hung processes, safe UI error. | Unread `stderr` pipe (#3) & static `"SQLite: Ready"` (#4) impair fault diagnostics/UX. | **PENDING MANUAL VERIFICATION** |

---

## 5. Outstanding Defects & Technical Risks Register

1. **[Historically Blocking / `REV-02` Defect — RESOLVED & PO-ACCEPTED `2026-11-27`, see Section 13]** `standardCorpora.ts`, `resultsAnalytics.ts`, `TypingTestConfigurator.tsx`, `TypingTestResults.tsx`, and `TypingTestArena.tsx` reject `15s Sprint` benchmark eligibility (`< 60s` blocked), contradicting approved `PO-253-07` Option B and backend `TypingSessionService` / `DashboardService`. *(Subsequently resolved and PO-accepted under `REV-02`; see Section 13.)*
2. **[Blocking / `REV-03` Defect]** `tauri.conf.json` lacks `"resources"` mapping for `<exe_dir>/resources/typing-trainer-backend.jar`; standalone packaged `app.exe` builds cannot locate the backend JAR outside dev CWD.
3. **[Blocking / `REV-03` Defect]** `manager.rs#L85` pipes `stderr` without a draining reader thread (JVM pipe-buffer deadlock & silent startup-failure diagnostics risk).
4. **[Blocking / `REV-03` Risk]** `manager.rs#L104` hardcodes a `45s` port-handshake timeout with immediate `child_proc.kill()`, creating cold-boot failure risk.
5. **[Minor / `REV-03` Defect]** `StatusBar.tsx#L88-L94` hardcodes green `"SQLite: Ready"` regardless of `useBackendHealth` `Offline`/`Error` states.
6. **[Minor / `REV-03` UX Defect]** `TypingTestArena.tsx#L793,L840` modal button labels advertise `(Esc)` (`Resume Test (Esc / Space)`, `Keep Typing (Esc)`), while `Escape` has no active listener when `engineState === 'PAUSED'`.
7. **[Historically Resolved in `REV-01` — PO-ACCEPTED `2026-11-27` WITH NON-BLOCKING OBSERVATIONS, see Section 13]** V4 schema (`V4__add_session_audit_and_fingerprint.sql`), canonical SHA-256 fingerprinting v1 (`SessionFingerprintService`), unconditional overflow telemetry validation (`KeyTelemetrySupport`), `testDurationTarget >= 1` validation (`testDurationTarget <= 0` rejected with `400`), `201 Created` vs `200 OK` vs fail-closed `409 Conflict` (`TypingSessionController`, `TypingSessionService`), SQLite `BEGIN IMMEDIATE` + Tx1/Tx2 race recovery (`SqliteTransactionConfig`), and strict `400`/`500` exception mapping (`GlobalExceptionHandler`) are **Implemented and verified** in the backend suite (Section 11) and formally **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** on `2026-11-27`.
8. **[Partially Open / Legacy Spec Drift — `REV-02` & `API_CONTRACT.md` §10 COMPLETED `2026-11-27`, see Section 13]** `API_CONTRACT.md` (`POST /sessions`, §10.2 `REV-01`, §18 #10) and `DATABASE.md` (`V4` migration & concurrency sections) have been synchronized for `REV-01`; `TypingSessionService.java#L168` javadoc and D4/planning docs regarding `REV-02` Option B remain untouched pending `REV-02` authorization. *(Subsequently completed: `REV-02` docs and `API_CONTRACT.md` §10 `58.4` → `59.4` example updated on `2026-11-27`; legacy illustrative text in `RESULTS_SCREEN_SPECIFICATION.md#L164-L171` retained as non-blocking informational item in Section 13.)*

---

## 6. Missing Automated Tests Summary

- **Backend `REV-01` tests (now added & verified in Section 11):**
  - `SessionFingerprintServiceTest` (`6` tests), `V3ToV4MigrationAndIdempotencyIntegrationTest` (`7` multi-connection SQLite WAL concurrency, upgrade, `BEGIN IMMEDIATE`, `201`/`200`/`409`, and rollback recovery tests), expanded `TypingSessionControllerTest` (`16` tests covering `200 OK` replay, strict JSON deserializers, validation bounds, and sanitized `500`), and expanded `TypingSessionServiceTest` (`24` tests covering `409` same-benchmark conflicts, legacy `NULL` fail-closed `409`, overflow batches, and Tx1 rollback + Tx2 read-only race recovery).
- **Backend remaining `REV-02` tests *(Historically missing `2026-11-26`; subsequently added & PO-accepted `2026-11-27` — see Section 13)*:**
  - `TypingSessionServiceTest`: `15s` Sprint qualifying with `pauseCount > 2` (e.g. `4`) and `cumulativePauseSeconds > 60.0` (e.g. `75.0`); `15s` Sprint exclusion for `DEVELOPER_MODE` / `LEARNING_MODE`.
  - `DashboardService` / `TypingSessionRepository` integration test: verify real SQLite `findTopBenchmark(15)` and `findTopBenchmark(60)` stay isolated when faster `15s` Sprint exists.
- **Frontend missing/contradictory tests *(Historical `2026-11-26` baseline: `REV-02` test gaps subsequently added & PO-accepted `2026-11-27` per Section 13; `REV-03` modal `Escape` gaps remain `NOT AUTHORIZED`)*:**
  - `standardCorpora.test.ts#L28`: asserts `15s` is `false` (must flip to `true` upon Option B authorization).
  - `TypingTestConfigurator.test.tsx#L60`: asserts `official-pb-indicator` absent for `15s`.
  - `TypingTestResults.test.tsx#L162-L171`: asserts `15s` Sprint is strictly ineligible (missing `15s` `>2` pause / `>60s` pass tests, missing `best15sWpm` vs `best60sWpm` isolation tests, missing `60s` `>60s` cumulative pause rejection UI test).
  - `gap09Gap10Parity.test.ts#L76-L101`: missing `15s` Option B qualifying matrix rows.
  - `TypingTestArena.test.tsx`: missing `15s` Sprint vs `60s` Benchmark completed-view badge check + hardware `Escape` test in `pause-modal` / `restart-confirm-modal`.
- **Verification note on `vitest.config.ts`:** [desktop/vitest.config.ts#L13-L17](file:///d:/Windows%20app/Typing%20Trainer/desktop/vitest.config.ts#L13-L17) retains deprecated Vitest 5 `poolOptions.forks.maxForks: 4` syntax rather than top-level `maxWorkers`; document carefully before future CI/suite runs.

---

## 7. Automated & Manual Verification Status Ledger

- **Backend Maven Test Suite (`Implemented and verified`):** Executed `backend\mvnw.cmd -f backend/pom.xml test -o` after all backend/test edits (`2026-11-26`): **`Tests run: 142, Failures: 0, Errors: 0, Skipped: 0`**, `BUILD SUCCESS` (total time `06:34 min`). Full class-by-class observed output is recorded in Section 11.8.
- **Frontend (`Vitest`), Desktop (`Cargo`), and Packaged Windows (`MSI`/`NSIS`) Builds *(Historically `NOT EXECUTED` in `REV-01` pass)*:** See **Section 13** for `2026-11-27` `REV-02` verified post-audit automated runs (`Backend Maven: 145 passed`, `Frontend tsc: 0`, `Frontend Vitest: 32 files / 333 passed`). Desktop (`Cargo`), packaged `MSI`/`NSIS` builds, Playwright E2E, and live Windows verification remain **PENDING** (`REV-03: NOT AUTHORIZED`).
- **Manual Windows WebView2 & Packaged Lifecycle Checks (`WIN-KBD-01`..`09` & `WIN-LIFE-01`..`09`):** **`18 / 18` `PENDING MANUAL VERIFICATION`** (Tables 4.3 & 4.4).
- **Deferred Scope Preserved Untouched:** `GAP-11` (`daily_practice_goal_minutes`), `GAP-12`, `GAP-07` Skill Drills, `GAP-08` IndexedDB outbox, `GAP-01`/`GAP-03`, `REV-02`, `REV-03`, and Stage 2.5.3 Steps 2–4.

---

## 8. Product Owner Decision Register & Remaining PO Decisions

| Decision ID | Decision Topic | Current Governance Status |
|---|---|---|
| **PO-253-01** | Flyway V3 exclusively Learning Mode (`learning_progress`, `lesson_attempts` only); future V4 separate | Preserved (`V3__create_learning_mode_schema.sql` untouched; **`REV-01` V4 authorized & implemented** in `V4__add_session_audit_and_fingerprint.sql`). |
| **PO-253-02** | Review Figma before selecting hand visualization technology | **`APPROVED FOR DESIGN AND TECHNICAL PLANNING` (`2026-11-30`)** *(Option A semantic SVG + `D01`–`D06` recorded in [STAGE_2_5_3_PO_253_02_DECISION_RECORD.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md); planning only — Step 2 **`NOT AUTHORIZED`**).* |
| **PO-253-03** | Keep `/learning-mode` & compatibility redirects | Preserved (routing untouched; UI deferred to Steps 2–4). |
| **PO-253-04** | Standardize Learning API under `/api/v1/learning` | Implemented & passing backend tests in `LearningController` / `LearningService` (`201`/`200`/`400`/`403`/`404`/`409`). |
| **PO-253-05** | Address `GAP-13`, `GAP-10`, `GAP-09` as prerequisites; defer `GAP-11` | `GAP-09` & `GAP-11` preserved cleanly; **`REV-01` idempotency implemented & verified**; `REV-02` & `REV-03` remain open awaiting authorization/manual gates. |
| **PO-253-06** | Versioned JSON lesson catalog (`lessons-v1.json`) + SQLite learner progress | Implemented & passing backend tests in `CurriculumRegistry` & `LearningService`. |
| **PO-253-07** | **`REV-02` Approved Option B** (`15s` Sprint no pause limit; `60s` Standard `<=2` pauses / `<=60s`; separate `best15sWpm` vs `best60sWpm`) | **Policy Approved (`Option B`); subsequently implemented, audited, and PO-ACCEPTED (`2026-11-27`) — see Section 13.** |
| **PO-253-08** | Weak-key CTA disabled / informational until Phase 6 (`GAP-07`) | Preserved across `TypingTestResults.tsx` & `SkillDrills.tsx`. |
| **PO-253-09** | Built-in Tauri APIs first; `webview2-com` scoped to Windows when compiler requires | Implemented in `Cargo.toml` & `lib.rs`; packaged/live verification still pending (`REV-03`). |

### Decisions & Authorizations Still Required From Product Owner

1. **`REV-01` Implementation Review & Closure:** Review and formally close **REV-01** (`V4` migration + canonical SHA-256 idempotency) based on Section 11 & Section 12 evidence. *(**COMPLETED & PO-ACCEPTED `2026-11-27` WITH NON-BLOCKING OBSERVATIONS (`REV01-AUD-OB01`..`06`) — see Section 13.**)*
2. **`REV-02` Option B Implementation Authorization:** Authorize fixing the confirmed FE/test/doc parity gaps (`standardCorpora.ts`, `resultsAnalytics.ts`, `TypingTestConfigurator.tsx`, `TypingTestResults.tsx`, `TypingTestArena.tsx`, test suites, specs). *(**COMPLETED & PO-ACCEPTED `2026-11-27` with non-blocking observations — see Section 13.**)*
3. **`REV-03` Packaging & Modal Fix Authorization + Live Test Sign-Off:** Authorize fixing `tauri.conf.json` (`bundle.resources`), `manager.rs` (`stderr` drain thread + timeout headroom), `StatusBar.tsx` dynamic SQLite status, and modal `Escape` handling prior to executing `WIN-KBD-01..09` and `WIN-LIFE-01..09` in packaged Windows GUI.
4. **Step 1 Overall Acceptance Disposition:** Formal acceptance remains withheld (`NOT ACCEPTED`) until `REV-03` and live Windows runtime gates complete. *(Both `REV-01` and `REV-02` accepted `2026-11-27`; Step 1 itself remains **`NOT ACCEPTED`** — see Section 13.)*
5. **`PO-253-02` Hand-Visualization Review & Next-Stage Gate:** Figma review and `PO-253-02` decision recording are **completed** as **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`** (`2026-11-30`; Option A semantic SVG + `D01`–`D06` — see Section 13). Explicit Product Owner authorization is still required before starting **Stage 2.5.3 Step 2** (`NOT AUTHORIZED`).

---

## 9. Final Step 1 Acceptance Recommendation

### Overall Step 1 Verdict: **`NOT ACCEPTED`** *(Historical `2026-11-26` baseline; both `REV-01` & `REV-02` PO-ACCEPTED `2026-11-27` with non-blocking observations while Step 1 remains `NOT ACCEPTED` — see Section 13)*

**Technical Rationale:**
With **REV-01** now implemented and verified against the backend test suite (`142 / 142` passing), plus the Learning Mode `V3` schema, JSON catalog, Learning endpoints, and `GAP-09` XP parity implementation, **Step 1 overall still cannot be accepted** until the remaining non-REV-01 blockers are authorized and verified:
1. **[Historically Blocking / `REV-02` — RESOLVED & PO-ACCEPTED `2026-11-27`, see Section 13]:** Five typing-test frontend modules actively reject `15s Sprint` while backend `TypingSessionService` and Dashboard `W-09` already treat qualifying `15s Sprint` as official, leaving tests misaligned and missing `>2` pause regression coverage. *(Resolved under `REV-02`, audited, and PO-accepted `2026-11-27`.)*
2. **Confirmed Desktop Packaging & Lifecycle Defects (`REV-03` — Still `NOT AUTHORIZED`):** `tauri.conf.json` omits `bundle.resources` for the backend JAR, `manager.rs` pipes `stderr` without a reader (deadlock/blindness risk), `StatusBar.tsx` displays static `"SQLite: Ready"` during failures, pause/restart modal `Escape` labels lack active handlers, and **none** of the `18` `WIN-KBD-01..09` / `WIN-LIFE-01..09` live Windows GUI & packaged lifecycle checks have been executed. *(Step 1 therefore remains **NOT ACCEPTED**.)*

---

## 10. Scope & Isolation Compliance Statement

- **Authorized REV-01 Changes Only:** Modified/created only backend Java sources, Flyway `V4` migration SQL, backend unit/integration tests, and REV-01 sections in [API_CONTRACT.md](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md), [DATABASE.md](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md), and [STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md).
- **Zero Prohibited Changes:** `V1`–`V3` SQL migrations, `pom.xml`, `Cargo.toml`, `application.yml`, `desktop/` frontend sources, `src-tauri/` Rust/Tauri packaging sources, REV-02 specs, REV-03 docs, and Git history were untouched. Stage 2.5.3 Step 2 has **not** started.

---

## 11. `REV-01` Implementation Completion Report *(Authorized `REV-01` Execution)*

### 11.1 Executive Summary & Evidence Status Matrix

`REV-01` replaces the incomplete attribute-comparison check (`isPayloadIdentical()`) in `POST /api/v1/sessions` with an additive Flyway `V4` audit + SHA-256 fingerprint schema, deterministic v1 canonical JSON hashing across all 20 identity-relevant fields, strict JSON deserialization and unconditional telemetry validation, SQLite `BEGIN IMMEDIATE` transaction mode coordination with clean Tx1-rollback/Tx2-reread race handling, fail-closed `409 Conflict` behavior for mismatched or legacy `NULL`-fingerprint rows, and accurate `201 Created` vs `200 OK` HTTP status reporting.

| Workstream / Gate | Status Classification | Verification Basis |
|---|---|---|
| Flyway `V4__add_session_audit_and_fingerprint.sql` (schema + CHECKs + index, zero legacy backfill) | **`Implemented and verified`** | Fresh V1->V4 + populated V1–V3->V4 integration tests (`V3ToV4MigrationAndIdempotencyIntegrationTest`) + `V1`–`V3` preserved (`V2ToV3MigrationAndLearningIntegrationTest` scoped to `.target("3")`) |
| Canonical SHA-256 request fingerprinter v1 (`SessionFingerprintService`) | **`Implemented and verified`** | `SessionFingerprintServiceTest` (`6` unit tests covering all `19` field mutations + normalization + sorting) |
| Strict JSON deserialization & Bean Validation (`StrictJsonDeserializers`, `TypingSessionSubmissionRequest`, `KeyTelemetryDto`, `KeyTelemetrySupport`) | **`Implemented and verified`** | `TypingSessionControllerTest` (`16` MockMvc tests), `TypingSessionServiceTest` (`24` unit tests), `TypingSessionTelemetryIntegrationTest` (`7` tests) |
| SQLite `BEGIN IMMEDIATE` & Tx1/Tx2 concurrency recovery (`SqliteTransactionConfig`, `TypingSessionService`) | **`Implemented and verified`** | `sqliteTransactionDialectConfiguresImmediateWriteAndDeferredReadModes`, `8`-thread concurrent identical & conflicting races, and `PersistenceHook` rollback recovery test (`V3ToV4MigrationAndIdempotencyIntegrationTest`) |
| HTTP `201 Created` / `200 OK` / `409 Conflict` / `400` / sanitized `500` responses | **`Implemented and verified`** | `TypingSessionControllerTest`, `TypingSessionServiceTest`, `V3ToV4MigrationAndIdempotencyIntegrationTest` |
| API & DB documentation updates (`API_CONTRACT.md`, `DATABASE.md`) | **`Implemented and verified`** | Directly inspected edits against implemented DTOs, status codes, SQL DDL, and transaction code |
| Frontend Vitest / Rust Cargo / `REV-02` / `REV-03` / `18` Manual `WIN-*` tests | **`Pending` / `Blocked`** | Out of `REV-01` authorization scope; not modified or executed |

### 11.2 Flyway V4 Database Migration ([V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql))

Adds six nullable columns and one index to `typing_sessions` without modifying `V1`, `V2`, `V3`, or any pre-existing row:

- `corpus_type TEXT NULL`
- `pause_count INTEGER NULL CHECK (pause_count IS NULL OR pause_count >= 0)`
- `cumulative_pause_seconds REAL NULL CHECK (cumulative_pause_seconds IS NULL OR cumulative_pause_seconds >= 0.0)`
- `telemetry_overflow BOOLEAN NULL CHECK (telemetry_overflow IS NULL OR telemetry_overflow IN (0, 1))`
- `payload_fingerprint TEXT NULL CHECK (payload_fingerprint IS NULL OR length(payload_fingerprint) = 64)`
- `payload_fingerprint_version INTEGER NULL CHECK (payload_fingerprint_version IS NULL OR payload_fingerprint_version >= 1)`
- `CREATE INDEX IF NOT EXISTS idx_typing_sessions_fingerprint ON typing_sessions(payload_fingerprint);`

### 11.3 Canonical SHA-256 Request Fingerprint Specification (`v1`)

Implemented in [SessionFingerprintService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java) (`FINGERPRINT_VERSION = 1`):

- **Covered top-level fields (`16`) + `version` (`1`):** `accuracy`, `corpusType`, `correctCharacters`, `cumulativePauseSeconds`, `durationSeconds`, `grossWpm`, `keyTelemetry`, `netWpm`, `passage`, `pauseCount`, `rawCharacters`, `sessionId`, `sessionMode`, `telemetryOverflow`, `testDurationTarget`, `totalErrors`, `version`.
- **Covered nested telemetry item fields (`4` per entry):** `errors`, `keyChar`, `opportunities`, `totalLatencyMs`.
- **Serialization structure:** Compact UTF-8 JSON emitted via Jackson `JsonGenerator` with strictly lexicographical root keys and lexicographical nested telemetry keys, hashed with `MessageDigest.getInstance("SHA-256")` to 64 lowercase hex characters.

### 11.4 Request Canonicalization, Validation & Telemetry Overflow Rules

1. **Strict Type Deserialization ([StrictJsonDeserializers.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/json/StrictJsonDeserializers.java)):**
   - Rejects string-to-number coercion (`"72.0"` -> `400`), float-to-integer truncation (`60.5` -> `400`), integer-to-string coercion (`123` -> `400`), non-boolean coercions (`"true"` -> `400`), 32-bit integer overflows, and non-finite `Double` (`NaN`/`Infinity`).
2. **Bean Validation & Pre-Transaction Checks ([TypingSessionSubmissionRequest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java), [KeyTelemetryDto.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java)):**
   - Boxes required metrics (`grossWpm`, `netWpm`, `accuracy`, `totalErrors`, `rawCharacters`, `correctCharacters`, `durationSeconds`) with `@NotNull` so missing fields reject with `400` rather than defaulting to `0`/`0.0`.
   - Enforces `accuracy <= 100.0`, `durationSeconds > 0` (`inclusive = false`), `testDurationTarget >= 1` (`testDurationTarget <= 0` rejected with `400`, fixing the self-conflict bug), `pauseCount >= 0`, `cumulativePauseSeconds >= 0.0`, `passage` max `10000`, `keyTelemetry` max `100`, 97-key whitelist, and `errors <= opportunities`.
3. **Canonical Normalization Rules (`SessionFingerprintService`):**
   - `sessionId` parsed with `UUID.fromString` and lowercased (`Locale.ROOT`).
   - Finite floating-point values map `-0.0` -> `0.0` and format via `BigDecimal.valueOf(normalized).stripTrailingZeros()` with `scale <= 0` promoted to `.setScale(1)` + `.toPlainString()` (`72`, `72.0`, `72.000` -> `72.0`, while `95.0` vs `95.0001` remain distinct).
   - Null optional defaults: `passage` -> `""`, `sessionMode` -> `"TYPING_TEST"`, `testDurationTarget` -> `60`, `corpusType` -> `"STANDARD"`, `pauseCount` -> `0`, `cumulativePauseSeconds` -> `0.0`, `telemetryOverflow` -> `false`, `keyTelemetry` -> `[]`. Exact empty/blank values (e.g., `sessionMode: ""`) and case differences remain distinct from `"TYPING_TEST"`.
   - Key telemetry: encounter order is ignored; `keyChar` aliases normalize (`" "` -> `"Space"`, `"\n"` -> `"Enter"`, `"\t"` -> `"Tab"`); entries sort lexicographically by `(keyChar, opportunities, errors, totalLatencyMs)`.
4. **Overflow Telemetry Integrity ([KeyTelemetrySupport.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java)):**
   - `validateTelemetryEntries` runs unconditionally even when `telemetryOverflow == true` (rejecting invalid keys, bounds, >100 entries, or duplicate normalized keys with `400`), all supplied telemetry entries are included in the SHA-256 fingerprint, `key_telemetry` row insertion is skipped on overflow, and `telemetry_overflow` stores `true`.

### 11.5 SQLite Transaction & Concurrency Architecture

- **SQLite `BEGIN IMMEDIATE` ([SqliteTransactionConfig.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java)):** Registers `SqliteImmediateJpaDialect` (`BeanPostProcessor` on `LocalContainerEntityManagerFactoryBean` and `JpaTransactionManager`). When `physicalConn.getAutoCommit()` is `true` and the unwrap targets `SQLiteConnection` under `ConnectionReleaseMode.ON_CLOSE`, it sets `TransactionMode.IMMEDIATE` for write transactions (`!definition.isReadOnly()`) and `TransactionMode.DEFERRED` for read-only transactions before `super.beginTransaction(...)` lets Hibernate acquire the SQLite transaction via `setAutoCommit(false)` — preventing nested `BEGIN` statements and `SQLITE_BUSY` write-upgrade deadlocks.
- **Two-Transaction Race Recovery ([TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java)):**
  - `submitSessionWithOutcome` uses `@Transactional(propagation = Propagation.NOT_SUPPORTED)` so no outer transaction spans retry cleanup.
  - Pre-validates payload, telemetry, and computes canonical SHA-256 before opening any database transaction.
  - **Tx 1 (`writeTransactionTemplate`, `PROPAGATION_REQUIRES_NEW`, `readOnly = false`):** Queries `findById(sessionId)`, evaluates `resolveExistingSessionOutcome` if present, or persists `TypingSessionEntity` (plus `flush()`), `key_telemetry`, `gamificationService.awardReward`, and `persistenceHook.onPostPersistence` atomically, returning `SessionSubmissionOutcome(response, true)`.
  - **Race Recovery (`DataIntegrityViolationException` -> Tx 2):** Upon Tx 1 rollback, **Tx 2 (`readTransactionTemplate`, `PROPAGATION_REQUIRES_NEW`, `readOnly = true`)** queries `findById(sessionId)` cleanly without Hibernate dirty-session reuse: if committed by a concurrent writer, returns `200 OK` (fingerprint match) or throws `409 ConflictException` (mismatch / `NULL`); if absent, rethrows the unrelated persistence exception so `GlobalExceptionHandler` returns sanitized `500`.

### 11.6 Legacy Compatibility Policy

- Existing V1–V3 rows are left completely intact during V4 migration with `NULL` across all six V4 columns (zero fabricated audit history).
- Replaying a `POST /api/v1/sessions` request against an existing `sessionId` whose stored `payload_fingerprint` is `NULL` or blank fails closed with `409 Conflict` (`"Existing session lacks a verifiable request fingerprint (legacy record): <sessionId>"`), rather than returning an unverified `200 OK`. All read APIs (`GET /api/v1/sessions*`), dashboard summaries, and learning progress remain unaffected.

### 11.7 HTTP Response & Exception Semantics

- `201 Created`: Initial persistence of `sessionId` (`TypingSessionController.submitSession`).
- `200 OK`: Exact verified replay where computed v1 SHA-256 equals persisted `payload_fingerprint` (idempotent response; zero duplicate rows or XP).
- `409 RESOURCE_CONFLICT`: Fingerprint mismatch (`409`) or legacy pre-V4 row with `payload_fingerprint IS NULL`/blank (`409`).
- `400`: Malformed JSON, coercion/non-finite deserialization failures (`HttpMessageNotReadableException`), query type mismatch (`MethodArgumentTypeMismatchException`), Jakarta Bean Validation / `ConstraintViolationException`, or `IllegalArgumentException`.
- `500 Internal Server Error`: Unrelated `DataIntegrityViolationException` or unexpected runtime errors return sanitized `"An unexpected error occurred"` without filesystem paths, SQL snippets, or stack traces ([GlobalExceptionHandler.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java)).

### 11.8 Executed Automated Tests & Exact Observed Results

Executed command after final backend/test edit (`2026-11-26`):

```powershell
backend\mvnw.cmd -f backend/pom.xml test -o
```

Observed result: **`Tests run: 142, Failures: 0, Errors: 0, Skipped: 0`** — **`BUILD SUCCESS`** (`Total time: 06:34 min`).

| Test Class | Tests Run | Failures | Errors | Skipped | Key REV-01 / Regression Coverage |
|---|---:|---:|---:|---:|---|
| `InstantStringConverterTest` | 4 | 0 | 0 | 0 | ISO-8601 converter baseline |
| `BackendStartupListenerTest` | 2 | 0 | 0 | 0 | Loopback handshake startup baseline |
| `RequestTokenFilterTest` | 7 | 0 | 0 | 0 | Per-launch token & Origin checks |
| `SqliteMixedTimestampOrderingIntegrationTest` | 2 | 0 | 0 | 0 | SQLite timestamp ordering on V4 schema |
| `SqlitePersistenceTest` | 1 | 0 | 0 | 0 | Nested DB dir creation & V1–V4 Flyway migration |
| `SqliteTimestampOrderingAndRangeQueryIntegrationTest` | 5 | 0 | 0 | 0 | Range query ordering on V4 schema |
| `DashboardControllerTest` | 2 | 0 | 0 | 0 | Dashboard API controller |
| `DashboardServiceTest` | 9 | 0 | 0 | 0 | Dashboard aggregation |
| `GamificationServiceTest` | 9 | 0 | 0 | 0 | Authoritative XP & diminishing returns |
| `HealthControllerTest` | 2 | 0 | 0 | 0 | Minimal health endpoint |
| `LearningControllerTest` | 4 | 0 | 0 | 0 | Learning REST endpoints |
| `CurriculumRegistryTest` | 5 | 0 | 0 | 0 | Immutable `lessons-v1.json` catalog |
| `LearningServiceTest` | 13 | 0 | 0 | 0 | Learning progress, stars, XP idempotency |
| `V2ToV3MigrationAndLearningIntegrationTest` | 2 | 0 | 0 | 0 | V2->V3 migration (scoped `.target("3")`) + Learning TX rollback |
| `D6ErrorAttributionAndMasteryTest` | 6 | 0 | 0 | 0 | Recommendation attribution |
| `RecommendationServiceTest` | 8 | 0 | 0 | 0 | Deterministic recommendation engine |
| `TypingSessionControllerTest` | 16 | 0 | 0 | 0 | `201`/`200`/`400`/`500`, strict JSON deserializers, validation bounds |
| `SessionFingerprintServiceTest` | 6 | 0 | 0 | 0 | All 19 field mutations, canonical numbers/UUID/nulls, unordered telemetry, overflow, `NaN`/`Infinity` |
| `TypingSessionServiceTest` | 24 | 0 | 0 | 0 | Fail-fast telemetry validation, same-`isOfficialBenchmark` `409`, legacy `NULL` `409`, overflow duplicates/diffs, Tx1-rollback/Tx2-reread recovery |
| `TypingSessionTelemetryIntegrationTest` | 7 | 0 | 0 | 0 | Telemetry storage, normalization, overflow persistence skip |
| `V3ToV4MigrationAndIdempotencyIntegrationTest` | 7 | 0 | 0 | 0 | Fresh V1->V4 + CHECKs, V1–V3->V4 populated upgrade with `NULL` fingerprints, `BEGIN IMMEDIATE`/`DEFERRED` verification, HTTP `201`/`200`/`409` + legacy `NULL` `409`, 8-thread identical (`1x201 + 7x200`) & conflicting (`1x201 + 3x200 + 4x409`) WAL concurrency races, mid-TX rollback & clean retry |
| `TypingTrainerApplicationTests` | 1 | 0 | 0 | 0 | Full Spring Boot context load against SQLite V4 |
| **Total** | **142** | **0** | **0** | **0** | **`BUILD SUCCESS`** |

### 11.9 Modified & Created Files Inventory (`REV-01` Scope)

**Backend SQL & Production Code:**
- Created [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql)
- Created [StrictJsonDeserializers.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/json/StrictJsonDeserializers.java)
- Created [SessionSubmissionOutcome.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/SessionSubmissionOutcome.java)
- Created [SessionFingerprintService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java)
- Created [SessionPersistenceHook.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionPersistenceHook.java)
- Created [SqliteTransactionConfig.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java)
- Updated [KeyTelemetryDto.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java)
- Updated [KeyTelemetrySupport.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java)
- Updated [TypingSessionSubmissionRequest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java)
- Updated [TypingSessionEntity.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/entity/TypingSessionEntity.java)
- Updated [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java)
- Updated [TypingSessionController.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/controller/TypingSessionController.java)
- Updated [GlobalExceptionHandler.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java)

**Backend Tests:**
- Created [SessionFingerprintServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/SessionFingerprintServiceTest.java)
- Created [V3ToV4MigrationAndIdempotencyIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/V3ToV4MigrationAndIdempotencyIntegrationTest.java)
- Updated [V2ToV3MigrationAndLearningIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java)
- Updated [TypingSessionControllerTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/controller/TypingSessionControllerTest.java)
- Updated [TypingSessionServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java)

**Documentation (`REV-01` Sections Only):**
- Updated [API_CONTRACT.md](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md)
- Updated [DATABASE.md](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md)
- Updated [STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md)

### 11.10 Remaining Limitations & Out-of-Scope Work

1. **Historical Pre-V4 Row Replays (`409` Fail Closed by Design):** V1–V3 rows lack `payload_fingerprint` (`NULL`) and cannot prove payload equivalence; any `POST /api/v1/sessions` retry reusing a historical V1–V3 `sessionId` fails closed with `409 Conflict` rather than silently succeeding.
2. **Client Outbox (`GAP-08`) Integration:** Frontend IndexedDB outbox retry alignment and handling of HTTP `200`/`409` responses from `POST /api/v1/sessions` remains deferred with `GAP-08` and was not touched in `REV-01`.
3. **Unresolved Non-REV-01 Step 1 Gates *(Updated `2026-11-30` — see Section 13)*:** `REV-02` was subsequently implemented, audited, and **ACCEPTED WITH NON-BLOCKING OBSERVATIONS (`2026-11-27`)**; `PO-253-02` was reviewed and recorded **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`** (`2026-11-30`, planning only); `REV-03` packaging/`stderr`/UI/modal fixes (**NOT AUTHORIZED**), Rust/Cargo & packaged runtime verification (**PENDING**), and `18` live Windows checks (`WIN-KBD-01..09`, `WIN-LIFE-01..09`, **PENDING**) remain open.

### 11.11 Direct Source & Verification Evidence Links

- Schema: [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) | [TypingSessionEntity.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/entity/TypingSessionEntity.java)
- Fingerprinting & Validation: [SessionFingerprintService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java) | [StrictJsonDeserializers.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/json/StrictJsonDeserializers.java) | [TypingSessionSubmissionRequest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java) | [KeyTelemetryDto.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java) | [KeyTelemetrySupport.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java)
- Concurrency, API & Errors: [SqliteTransactionConfig.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java) | [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java) | [SessionSubmissionOutcome.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/SessionSubmissionOutcome.java) | [TypingSessionController.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/controller/TypingSessionController.java) | [GlobalExceptionHandler.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java)
- Tests & Docs: [SessionFingerprintServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/SessionFingerprintServiceTest.java) | [TypingSessionServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java) | [TypingSessionControllerTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/controller/TypingSessionControllerTest.java) | [V3ToV4MigrationAndIdempotencyIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/V3ToV4MigrationAndIdempotencyIntegrationTest.java) | [API_CONTRACT.md](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md) | [DATABASE.md](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md)

---

## 12. `REV-01` Independent Technical Verification *(Read-Only Audit — `2026-11-27`)*

### 12.1 Executive Conclusion

An independent read-only technical audit of **`REV-01`** under Stage 2.5.3 Step 1 was conducted across backend source code, Spring ORM / Hibernate / `sqlite-jdbc` bytecode & source behavior, Flyway V1–V4 migrations, frontend telemetry contract files, backend test sources, existing Maven Surefire reports, and Git working-tree state.

- **`REV-01` Recommendation:** **`B. ACCEPT REV-01 WITH NON-BLOCKING OBSERVATIONS`**
- **Overall Stage 2.5.3 Step 1 Recommendation:** Remains **`NOT ACCEPTED`** *(for formal `2026-11-27` `REV-01` & `REV-02` Product Owner acceptances, `API_CONTRACT.md` §10 correction, and `2026-11-30` `PO-253-02` planning approval, see Section 13; `REV-03` (`NOT AUTHORIZED`), all `18` `WIN-KBD-01..09` / `WIN-LIFE-01..09` Windows manual verification gates (`PENDING`), `Stage 2.5.3 Step 2` (`NOT AUTHORIZED`), and `Steps 3–4` (`NOT AUTHORIZED`) remain open).*
- **Audit Summary:** Every mandatory `REV-01` technical requirement — V4 additive schema & zero backfill, canonical SHA-256 v1 across all 16 top-level + 4 nested telemetry fields + `version: 1`, strict JSON validation, unconditional overflow validation & hashing, SQLite `BEGIN IMMEDIATE` write isolation & `DEFERRED` reads, `NOT_SUPPORTED` + `REQUIRES_NEW` Tx1/Tx2 rollback recovery, `201`/`200`/`409`/`400`/sanitized `500` HTTP semantics, legacy `NULL` fail-closed `409`, `142` backend tests (`0` failures, `0` errors, `0` skipped, `BUILD SUCCESS`), and strict REV-01 scope boundaries — is **Verified correct**. Six low-severity non-blocking observations (`REV01-AUD-OB01`..`REV01-AUD-OB06`) were surfaced with **0** confirmed defects. No source, test, migration, config, dependency, or Git history changes were made during this audit, and Maven was not re-run because complete existing build/Surefire artifacts verified the executed test suite.

### 12.2 SQLite Transaction Lifecycle Findings (`Critical Area A`)

Verified exact execution order against [SqliteTransactionConfig.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java), `org.springframework.orm.jpa.vendor.HibernateJpaDialect` & `org.springframework.orm.jpa.JpaTransactionManager` (`spring-orm 6.2.1`), `org.sqlite.SQLiteConnection` & `org.sqlite.SQLiteConnectionConfig` (`sqlite-jdbc 3.47.1.0`), [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java), [GamificationService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java), [application.yml](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/application.yml), and [test/resources/application.yml](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/resources/application.yml):

1. **Pre-Transaction Execution ([TypingSessionService.java#L223-L263](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L223-L263)):** `submitSessionWithOutcome` runs with `@Transactional(propagation = Propagation.NOT_SUPPORTED)` (suspending any existing Spring transaction on entry). Request validation (`UUID.fromString`, numeric/duration/pause bounds, `KeyTelemetrySupport.validateTelemetryEntries`), canonical SHA-256 computation, XP calculation, and `validateAndBuildEntities` execute completely in memory before any DB transaction begins; Hibernate issues zero SQL beforehand.
2. **Tx 1 Acquisition & `BEGIN IMMEDIATE` ([SqliteTransactionConfig.java#L60-L80](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/config/SqliteTransactionConfig.java#L60-L80)):** `writeTransactionTemplate` (`PROPAGATION_REQUIRES_NEW`, `readOnly = false`, `#L72-L75`) invokes `JpaTransactionManager.doBegin`, which delegates to the `BeanPostProcessor`-wired `SqliteImmediateJpaDialect.beginTransaction`. Strictly when `logical.getConnectionHandlingMode().getReleaseMode() == ConnectionReleaseMode.ON_CLOSE && physicalConn.getAutoCommit() && physicalConn.isWrapperFor(SQLiteConnection.class)`, it configures `SQLiteConnectionConfig.setTransactionMode(TransactionMode.IMMEDIATE)`. `super.beginTransaction` then invokes `entityManager.getTransaction().begin()`, which calls `SQLiteConnection.setAutoCommit(false)` (`SQLiteConnection.java#L358-L372`), executing **`begin immediate;`** (`SQLiteConnectionConfig.beginCommandMap`) before `JpaTransactionManager.doBegin` binds the single physical JDBC connection to `TransactionSynchronizationManager`.
3. **Tx 1 Atomic Write & `DEFERRED` Reset:** Inside Tx 1 (`#L266-L313`), `findById(sessionId)` runs under the IMMEDIATE write lock; on miss, `typing_sessions` (`save` + `flush`), `key_telemetry` (`saveAll` when non-overflow), `gamificationService.awardReward` (`@Transactional` `REQUIRED` joining Tx 1), and `persistenceHook.onPostPersistence` execute atomically before `commit;` restores `autoCommit = true`. Every pooled connection explicitly sets `TransactionMode.IMMEDIATE` or `TransactionMode.DEFERRED` prior to `super.beginTransaction`, preventing stale connection modes across pooled transactions.
4. **Tx 1 Rollback -> Clean Tx 2 Read-Only Recovery (`#L314-L324`):** On `DataIntegrityViolationException`, `TransactionTemplate` rolls back Tx 1 completely (`JpaTransactionManager.doRollback`: SQLite `rollback;`, `autoCommit = true`, `EntityManager.clear()`, connection release, resource unbind). Only after full Tx 1 rollback does `executeReadTransaction` open Tx 2 (`PROPAGATION_REQUIRES_NEW`, `readOnly = true`, `#L77-L80`) under `TransactionMode.DEFERRED` (`begin;`): if `findById(sessionId)` sees a concurrent winner row, `resolveExistingSessionOutcome` returns `200 OK` or throws `409 ConflictException`; if empty, `raceOrConstraintEx` is rethrown untouched (`500`).

| Critical Area A Verification Question | Classification | Evidence |
|---|---|---|
| Write TX uses `BEGIN IMMEDIATE`; Read TX uses `DEFERRED`; pooled connection mode reset safely | **Verified correct** | `SqliteTransactionConfig.java#L62-L80`, `SQLiteConnection.setAutoCommit(false)`, `V3ToV4MigrationAndIdempotencyIntegrationTest#L244-L260` |
| Same JDBC connection held (`ON_CLOSE`), `autoCommit == true` pre-TX, zero `JpaTransactionManager` conflict | **Verified correct** | `HibernateJpaDialect.beginTransaction` & `JpaTransactionManager.doBegin/doCleanupAfterCompletion`, `BeanPostProcessor` `#L37-L58` |
| No SQL before Tx 1; `NOT_SUPPORTED` suspends outer TX; both `REQUIRES_NEW` templates independent | **Verified correct** | `TypingSessionService.java#L71-L81,L223-L324`, `GamificationService.java#L20-L21` |
| Fresh-read Tx 2 runs only after full Tx 1 rollback; unrelated DB constraint errors stay `500` | **Verified correct** | `TypingSessionService.java#L314-L324`, `TypingSessionServiceTest#L729-L790`, `V3ToV4MigrationAndIdempotencyIntegrationTest#L537-L578` |
| OSIV default (`open-in-view=true`) & SQLite serialization prior to PK collision catch (`REV01-AUD-OB01`, `REV01-AUD-OB02`) | **Verified correct** *(Low non-blocking observations)* | See `§12.11` |

### 12.3 Concurrency Test Evidence (`Critical Area A Concurrency Verification`)

Inspected [V3ToV4MigrationAndIdempotencyIntegrationTest.java#L65-L80,L390-L579](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/V3ToV4MigrationAndIdempotencyIntegrationTest.java#L65-L80):

- **Genuine Concurrent Execution (`Verified correct`):** Configured with `@SpringBootTest(webEnvironment = RANDOM_PORT)`, real Tomcat HTTP threads, Hikari `maximum-pool-size = 4` (`#L77`), and `PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;` (`#L78-L79`) on file-backed SQLite WAL. Both 8-thread races align workers via `CountDownLatch ready = new CountDownLatch(8)` and `CountDownLatch startGate = new CountDownLatch(1)` before executing concurrent `TestRestTemplate.postForEntity` calls (`#L413-L430,L490-L507`).
- **Identical Race (`#L392-L459`):** Verifies `createdCount == 1`, `replayCount == 7`, `typingSessionRepository.findById(sessionId).isPresent()`, `userRewardLedgerRepository.findBySessionId(...).hasSize(1)`, `keyTelemetryRepository.findBySessionId(...).hasSize(2)`, and `totalXp == xpBefore + expectedXp`.
- **Conflicting Race (`#L463-L533`):** `4` threads send `COMMON` (`0` pauses) and `4` threads send `QUOTES` (`2` pauses, `55.0s`) sharing the same `sessionId` and identical `isOfficialBenchmark = true`; verifies scheduling-neutral `createdCount == 1`, `okCount == 3`, `conflictCount == 4`, 1 reward ledger row, and 1 telemetry row (`REV01-AUD-OB06` notes `totalXp` isn't re-checked in this specific method beyond the reward-ledger uniqueness check, though it is explicitly verified in `#L454` and `TypingSessionTelemetryIntegrationTest#L172`).
- **Rollback & Recovery (`#L537-L578`):** `SessionPersistenceHook` throws `DataIntegrityViolationException` after writes inside Tx 1; asserts `500`, `0` rows across `typing_sessions`, `key_telemetry`, `user_reward_ledger`, unchanged `totalXp`, and subsequent `201 Created` recovery.

### 12.4 Fingerprint Canonicalization Findings (`Critical Area B`)

Inspected [SessionFingerprintService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java), [TypingSessionSubmissionRequest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java), [KeyTelemetryDto.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java), [StrictJsonDeserializers.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/json/StrictJsonDeserializers.java), [SessionFingerprintServiceTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/service/SessionFingerprintServiceTest.java), and [API_CONTRACT.md#L418-L502](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L418-L502):

- **Field Coverage & Exclusions (`Verified correct`):** Covers `"version": 1`, all `16` top-level fields (`#L84-L111`) in lexicographical key order, and all `4` nested `KeyTelemetryDto` fields (`errors`, `keyChar`, `opportunities`, `totalLatencyMs`) sorted across the 4-tuple (`#L126-L143`). Derived fields (`isOfficialBenchmark`, `xpEarned`, `completedAt`) are excluded.
- **Numeric Canonicalization Proof (`formatCanonicalDecimal(double)` at `#L145-L155`, `Verified correct`):**
  - Boxed `Double` (`StrictFiniteDoubleDeserializer`) parses finite JSON numbers (`p.getDoubleValue()`, rejecting string coercion, `NaN`, `Infinity`, and overflow such as `1e309` with `400`).
  - `normalized = (value == 0.0) ? 0.0 : value` collapses `-0.0` to `+0.0`. `BigDecimal.valueOf(normalized)` reflects the exact IEEE-754 double (`Double.toString`); `stripTrailingZeros()` is an exact rational identity; `setScale(1)` runs **strictly when `bd.scale() <= 0`** (integer-valued doubles like `0`, `72`, `100.0`), appending `.0` without rounding. Thus `formatCanonicalDecimal` is a strict bijection on normalized IEEE-754 `double` values (`72`, `72.0`, `72.000` -> `72.0`; `-0.0`, `0.0` -> `0.0`; `95.0 != 95.0001`).
- **Concrete Examples (`Verified correct`):**
  - *Equivalent:* omitted/`null` optionals (`passage`, `sessionMode`, `testDurationTarget`, `corpusType`, `pauseCount`, `cumulativePauseSeconds`, `keyTelemetry`, `telemetryOverflow`) <-> `("", "TYPING_TEST", 60, "STANDARD", 0, 0.0, [], false)`; uppercase vs lowercase `UUID`; reordered `keyTelemetry` and `" "`/`"\n"`/`"\t"` vs `"Space"`/`"Enter"`/`"Tab"`; `72` vs `72.000`; `-0.0` vs `0.0`.
  - *Non-equivalent:* `"sessionMode": ""` vs `"TYPING_TEST"` vs `"typing_test"`; `"corpusType": "standard"` vs `"STANDARD"` vs `"QUOTES"`; `pauseCount: 0` vs `1`; `cumulativePauseSeconds: 0.0` vs `0.1`; `telemetryOverflow: false` vs `true`; any `sessionId`, metric, `passage`, or telemetry stat change.
  - *(Unknown JSON properties beyond the 16 DTO keys are ignored per Spring Boot Jackson defaults — see `REV01-AUD-OB05`.)*

### 12.5 V4 Migration Integrity Findings (`Critical Area C`)

Inspected [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) and migration SHA-256 checksums:

- **Migration Safety & Data Integrity (`Verified correct`):** Additive `ALTER TABLE typing_sessions ADD COLUMN ... NULL` (`corpus_type`, `pause_count`, `cumulative_pause_seconds`, `telemetry_overflow`, `payload_fingerprint`, `payload_fingerprint_version`) + `CREATE INDEX IF NOT EXISTS idx_typing_sessions_fingerprint`. `V1`–`V3` scripts are byte-identical (`AF2CCFF...`, `FBDA3BA...`, `DD3824E...`). Legacy rows preserve `NULL` across all six columns without fabricated backfills; new rows persist all V4 columns (`length=64` lowercase hex + `version=1`); fresh V1→V4 and populated V1–V3→V4 upgrades and SQLite `CHECK` failures on negative pauses / invalid-length fingerprints pass (`V3ToV4MigrationAndIdempotencyIntegrationTest#L118-L240,L294-L301`), while Hibernate `ddl-auto: validate` passes at application startup.
- **DB Constraint Observations (`REV01-AUD-OB03`, `REV01-AUD-OB04`):** SQLite `CHECK (length(payload_fingerprint) = 64)` validates length but not lowercase hexadecimal `[0-9a-f]{64}` directly in DDL, and `payload_fingerprint` / `payload_fingerprint_version` nullability pairing is enforced in `TypingSessionService#L290-L291` rather than cross-column DDL CHECKs. Non-blocking because application code always persists both using `HexFormat.of()`, and any row lacking `payload_fingerprint` fails closed `409`.

### 12.6 Telemetry Findings (`Critical Area D`)

Inspected [KeyTelemetrySupport.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java), [KeyTelemetryDto.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java), [KeyTelemetryEntity.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/entity/KeyTelemetryEntity.java), [TypingSessionTelemetryIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/TypingSessionTelemetryIntegrationTest.java), [telemetryCollector.ts](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/telemetryCollector.ts), and [TypingTestResults.tsx#L187-L213](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L187-L213):

- **Validation, Normalization, & Overflow (`Verified correct`):**
  - `validateTelemetryEntries` (`#L24-L53`) runs unconditionally before fingerprinting (`TypingSessionService#L248`) and rejects >100 items, non-whitelisted characters, null items/fields, negative integers, `errors > opportunities`, and post-normalization duplicates (`" "`/`"Space"`, `"\n"`/`"Enter"`, `"\t"`/`"Tab"`) -> `400 Bad Request` — **even when `telemetryOverflow = true`**.
  - Encounter order is confirmed semantically irrelevant because frontend [TelemetryCollector](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/telemetryCollector.ts#L27) aggregates by target key in a JS `Map`; backend sorting across `(keyChar, opportunities, errors, totalLatencyMs)` is therefore semantically sound.
  - On `telemetryOverflow = true`, `validateAndBuildEntities` (`#L67-L70`) skips `key_telemetry` row creation while `SessionFingerprintService` hashes every supplied telemetry entry cleanly (`SessionFingerprintServiceTest#L241-L264`, `TypingSessionServiceTest#L696-L725`). Frontend overflow behavior (`keyTelemetry: undefined, telemetryOverflow: true`) matches seamlessly (`keyTelemetry` canonicalizes to `[]`).

### 12.7 HTTP & Exception Handling Findings (`Critical Area E`)

Verified across [TypingSessionController.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/controller/TypingSessionController.java), [GlobalExceptionHandler.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java), [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java), [SessionSubmissionOutcome.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/SessionSubmissionOutcome.java), [TypingSessionControllerTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/controller/TypingSessionControllerTest.java), and [V3ToV4MigrationAndIdempotencyIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/V3ToV4MigrationAndIdempotencyIntegrationTest.java):

| HTTP Scenario | Expected | Verified Behavior | Classification | Evidence |
|---|---:|---:|---|---|
| New session | 201 | 201 | **Verified correct** | `TypingSessionController#L46`, `TypingSessionControllerTest#L92`, `V3ToV4...#L289` |
| Exact verified replay | 200 | 200 | **Verified correct** | `TypingSessionController#L46`, `TypingSessionControllerTest#L124`, `V3ToV4...#L333` |
| Conflicting payload, same `sessionId` | 409 | 409 | **Verified correct** | `GlobalExceptionHandler#L122`, `TypingSessionService#L338`, `V3ToV4...#L358` |
| Legacy `NULL` fingerprint | 409 | 409 | **Verified correct** | `TypingSessionService#L333`, `TypingSessionServiceTest#L676`, `V3ToV4...#L386` |
| Invalid JSON / coercion / `NaN` / `Infinity` | 400 | 400 | **Verified correct** | `GlobalExceptionHandler#L38`, `StrictJsonDeserializers`, `TypingSessionControllerTest#L432-L500` |
| Invalid request field / bounds | 400 | 400 | **Verified correct** | `GlobalExceptionHandler#L19,L66,L80`, `TypingSessionControllerTest#L165,L501-L534` |
| Invalid / duplicate telemetry | 400 | 400 | **Verified correct** | `KeyTelemetrySupport#L24`, `TypingSessionControllerTest#L224-L364`, `TypingSessionServiceTest#L544-L598,L697-L709` |
| Unexpected internal persistence error | 500 | 500 (sanitized) | **Verified correct** | `GlobalExceptionHandler#L136`, `TypingSessionControllerTest#L537-L561`, `V3ToV4...#L555-L567` |

### 12.8 Test Execution Evidence (`Critical Area F`)

Inspected Maven output (`backend\mvnw.cmd -f backend/pom.xml test -o`, `Total time: 06:34 min`, `BUILD SUCCESS`) and all `22` Surefire `.txt` reports in `backend/target/surefire-reports/` (`2026-11-26 18:43:10` through `18:46:41`):

- **Execution Genuine (`Verified correct`):** Reported counts (`Tests run: 142, Failures: 0, Errors: 0, Skipped: 0`) match every individual `.txt` Surefire report and real SQLite WAL / Flyway V1–V4 / `ddl-auto = validate` runs without skipped assertions. Tests verify fresh V1–V4 creation, populated V1–V3→V4 upgrade preserving `NULL` legacy columns, `IMMEDIATE`/`DEFERRED` modes, 8-thread WAL concurrency, reward ledger uniqueness, full rollback recovery, all 19 mutated fingerprint fields, numeric canonicalization edge cases, and exact HTTP statuses/bodies. *(Minor test observations recorded under `REV01-AUD-OB06`.)*

### 12.9 Scope Boundary Verification (`Critical Area G`)

Verified via `git status --short`, `git log -n 3 --oneline` (`HEAD = 46b9da0`), `git diff` across migrations/configs/frontend, `git ls-files --deleted`, file timestamps vs `V4` (`26-11-2026`), and SHA-256 hashes of `V1`–`V4`:

- **Deleted files:** `0` (`git ls-files --deleted` empty).
- **Protected & Unchanged During `REV-01` (`Verified correct`):** `V1__create_initial_schema.sql` (`AF2CCFF...`), `V2__create_dashboard_schema.sql` (`FBDA3BA...`), `V3__create_learning_mode_schema.sql` (`DD3824E...`), `backend/pom.xml`, `application.yml`, `test/resources/application.yml`, `desktop/src`, `desktop/src-tauri`, `desktop/package.json`, `Cargo.toml`, `Cargo.lock`, `tauri.conf.json`, `REV-02`, and `REV-03` had **zero** modifications during `REV-01` (existing uncommitted `desktop/` and planning-doc working-tree entries precede `REV-01` because `HEAD` `46b9da0` precedes Stages 2.5.1–2.5.3).
- **`REV-01` Added Files (`8`):** `V4__add_session_audit_and_fingerprint.sql`, `StrictJsonDeserializers.java`, `SessionSubmissionOutcome.java`, `SessionFingerprintService.java`, `SessionPersistenceHook.java`, `SqliteTransactionConfig.java`, `SessionFingerprintServiceTest.java`, `V3ToV4MigrationAndIdempotencyIntegrationTest.java`.
- **`REV-01` Modified Files (`13`):** `KeyTelemetryDto.java`, `KeyTelemetrySupport.java`, `TypingSessionSubmissionRequest.java`, `TypingSessionEntity.java`, `TypingSessionService.java`, `TypingSessionController.java`, `GlobalExceptionHandler.java`, `V2ToV3MigrationAndLearningIntegrationTest.java`, `TypingSessionControllerTest.java`, `TypingSessionServiceTest.java`, `API_CONTRACT.md`, `DATABASE.md`, and `STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md` *(plus this read-only audit update in §12)*.

### 12.10 Confirmed Defects

- **None (`0` confirmed defects).** *(Note: Confirmed `REV-02` and `REV-03` Step 1 defects in Section 5 remain unchanged and out of `REV-01` scope.)*

### 12.11 Remaining Risks *(Non-Blocking Observations Register)*

| Finding ID | Severity | Classification | File Path | Relevant Lines / Methods | Supporting Test Evidence | Required Action |
|---|---|---|---|---|---|---|
| **REV01-AUD-OB01** | Low | **Non-blocking observation** *(OSIV default)* | [application.yml](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/application.yml) | Missing `spring.jpa.open-in-view: false` (`#L13-L20`) | `TypingTrainerApplicationTests` startup log; `JpaTransactionManager.doRollback` clears EM (`em.clear()`) safely and controller performs no pre-TX DB reads | Accepted non-blocking; optionally set `open-in-view: false` in future config housekeeping |
| **REV01-AUD-OB02** | Low | **Non-blocking observation** *(SQLite serializes before TX2 race catch)* | [TypingSessionService.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java) | `submitSessionWithOutcome` (`#L314-L324`) | `BEGIN IMMEDIATE` serializes writers up front in SQLite WAL (`busy_timeout=5000`); Tx2 `catch (DataIntegrityViolationException)` proven via mocked `PlatformTransactionManager` (`TypingSessionServiceTest#L729-L790`) + hook rollback test (`V3ToV4...#L537-L578`) | Accepted non-blocking defense-in-depth |
| **REV01-AUD-OB03** | Low | **Non-blocking observation** *(SQL CHECK length vs lowercase hex)* | [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) | Line `11` (`length(payload_fingerprint) = 64`) | `V3ToV4...#L159-L162` validates length CHECK; `SessionFingerprintService#L180` guarantees `[0-9a-f]{64}` via `HexFormat.of()` and `SessionFingerprintServiceTest#L51` | Accepted non-blocking (`V4` immutable; only add SQLite regex/GLOB CHECK in a future schema cleanup if out-of-band raw SQL writes are introduced) |
| **REV01-AUD-OB04** | Low | **Non-blocking observation** *(Fingerprint/version nullability pairing)* | [V4__add_session_audit_and_fingerprint.sql](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) | Lines `11-12` (`payload_fingerprint`, `payload_fingerprint_version`) | `TypingSessionService#L290-L291` sets both together; missing/blank `payload_fingerprint` fails closed `409` (`#L333`, `TypingSessionServiceTest#L676`) | Accepted non-blocking (`V4` immutable; enforced atomically by `TypingSessionService`) |
| **REV01-AUD-OB05** | Low | **Non-blocking observation** *(Unknown JSON props & `Double` resolution)* | [TypingSessionSubmissionRequest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java) | Record DTO fields (`#L19-L88`) | Spring Boot Jackson default (`FAIL_ON_UNKNOWN_PROPERTIES = false`) ignores extra JSON fields outside the 16 contract keys; `Double` matches SQLite `REAL` | Accepted non-blocking (`API_CONTRACT.md` covers all 16+4+version contract keys) |
| **REV01-AUD-OB06** | Low | **Non-blocking observation** *(Minor test-coverage & annotation notes)* | [V3ToV4MigrationAndIdempotencyIntegrationTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/V3ToV4MigrationAndIdempotencyIntegrationTest.java), [TypingSessionControllerTest.java](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/typing/controller/TypingSessionControllerTest.java) | `concurrentConflictingSubmissions...#L463-L533`, `submitSession_withDuplicateKeyChar...#L310-L338` | Conflicting race verifies 1 reward ledger row without repeating `totalXp` check (`totalXp` checked in `#L454` & `TypingSessionTelemetryIntegrationTest#L172`); controller duplicate test stubs service (`real check tested in service/IT suites`); pre-existing `@MockBean` deprecation warnings in two older IT classes | Accepted non-blocking; clean up alongside routine test maintenance |

### 12.12 Required Corrections

- **Blocking Corrections Required for `REV-01` Acceptance:** **None.**
- **Deferred / Non-Blocking Housekeeping (Outside `REV-01` Critical Path):**
  1. Consider setting `spring.jpa.open-in-view: false` in [application.yml](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/application.yml) (`REV01-AUD-OB01`).
  2. Client-side retry/outbox (`GAP-08`) continues to own frontend `200`/`409` handling when implemented.

### 12.13 Final `REV-01` Audit Recommendation

#### **`B. ACCEPT REV-01 WITH NON-BLOCKING OBSERVATIONS`**

- **Basis:** All mandatory `REV-01` technical requirements and scope constraints are **Verified correct** with `0` Confirmed Defects and only low-severity non-blocking observations (`REV01-AUD-OB01`..`REV01-AUD-OB06`).
- **Stage 2.5.3 Step 1 Overall Status:** Remains **`NOT ACCEPTED`** pending `REV-03` authorization/remediation and the `18` Windows manual verification checks *(for formal Product Owner acceptances of `REV-01` and `REV-02` on `2026-11-27` and `PO-253-02` `APPROVED FOR DESIGN AND TECHNICAL PLANNING` on `2026-11-30`, see **Section 13**)*.

---

## 13. Governance Reconciliation Addendum (`2026-11-30`)

This addendum reconciles Stage 2.5.3 governance status following completion and independent verification of `REV-01` and `REV-02`, remediation of `OBS-REV02-01` and `OBS-REV02-03`, formal Product Owner acceptance of `REV-02` and `REV-01` on `2026-11-27`, the separately authorized `API_CONTRACT.md` §10 sample correction, and the `2026-11-30` **`PO-253-02`** Figma review & planning decision record. Historical Sections 1–12 remain intact as dated technical evidence.

### 13.1 Current Verified Governance Status (`2026-11-30`)

| Workstream / Gate | Current Status | Date / Reference Basis |
| :--- | :--- | :--- |
| **`REV-01` Session Payload Idempotency & `V4`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** *(Implementation, `§12` independent audit, & PO closure **COMPLETED**; zero code or V4 migration remediation required)* | PO Acceptance Date: **`2026-11-27`**; Audit & 6 retained observations (`REV01-AUD-OB01`..`06`): [§12](#12-rev-01-independent-technical-verification-read-only-audit--2026-11-27) & [REV-02 Report §12.3](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md#L263-L274) |
| **`REV-02` Sprint & Standard Parity (`PO-253-07` Option B)** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** *(Implementation, `OBS-REV02-01` & `OBS-REV02-03` remediation, & independent read-only audit **COMPLETED**)* | PO Acceptance Date: **`2026-11-27`**; Full report: [STAGE_2_5_3_REV_02_COMPLETION_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md) |
| **`OBS-REV02-01` & `OBS-REV02-03`** | **RESOLVED** | Verified resolved in `2026-11-27` independent audit ([STAGE_2_5_3_REV_02_COMPLETION_REPORT.md §11–§12](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md#L170-L274)) |
| **`API_CONTRACT.md` §10 Sample Correction** | **COMPLETED** | Separate PO authorization `2026-11-27`: §10 request (`#L433`) and response (`#L467`) updated `durationSeconds`: `58.4` → `59.4`, keeping `testDurationTarget: 60` (`#L436`) and `isOfficialBenchmark: true` (`#L472`), consistent with `>= 59.0s` minimum eligibility |
| **`REV-03` (Desktop Packaging, Lifecycle, `StatusBar`, Modal `Esc`)** | **NOT AUTHORIZED** | Open §4.1–§4.2 / §5 defects remain unimplemented and untouched |
| **Packaged Windows Runtime Verification & `18` `WIN-*` Manual Gates** | **PENDING** | `WIN-KBD-01..09` (`9`), `WIN-LIFE-01..09` (`9`), Rust Cargo build/runtime, & Playwright desktop E2E remain unexecuted (**do not imply passing**) |
| **`PO-253-02` Figma Hand-Visualization Review & Decision** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING** *(Option A semantic SVG + `D01`–`D06`; planning only — does not authorize implementation)* | Decision Date: **`2026-11-30`**; Review: [STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md) & [STAGE_2_5_3_PO_253_02_DECISION_RECORD.md](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) |
| **Overall `Stage 2.5.3 Step 1`** | **NOT ACCEPTED** | Formal `REV-01` & `REV-02` acceptances and `PO-253-02` planning approval do not constitute acceptance of Step 1; blocked until `REV-03` authorization/completion, live Windows verification gates, & overall Step 1 PO sign-off |
| **Stage 2.5.3 `Step 2`** | **NOT AUTHORIZED** | Implementation not authorized by `PO-253-02` planning approval |
| **Stage 2.5.3 `Steps 3–4`** | **NOT AUTHORIZED** | Not started |

### 13.2 Retained Non-Blocking Backlog Items

- **Retained `REV-01` Non-Blocking Observations (`REV-01` Formally Accepted `2026-11-27`, Do Not Reopen):** All six low-severity audit observations recorded verbatim in [§12.11](#1211-remaining-risks-non-blocking-observations-register) remain retained as non-blocking backlog items with **zero** code or Flyway `V4` migration remediation required:
  1. `REV01-AUD-OB01` — OSIV configuration (`spring.jpa.open-in-view` omitted, defaulting to `true` in `application.yml`).
  2. `REV01-AUD-OB02` — SQLite transaction serialization (`BEGIN IMMEDIATE` + `maximum-pool-size: 1` serializing writers ahead of Tx 2 `DataIntegrityViolationException` catch).
  3. `REV01-AUD-OB03` — Fingerprint DDL validation (`V4` `CHECK` checks `length(payload_fingerprint) = 64` rather than lowercase hex `[0-9a-f]{64}`).
  4. `REV01-AUD-OB04` — Fingerprint and version pairing (`V4` checks `payload_fingerprint` and `payload_fingerprint_version` independently rather than cross-column pairing `CHECK`).
  5. `REV01-AUD-OB05` — Unknown JSON property handling (default Jackson `FAIL_ON_UNKNOWN_PROPERTIES = false` ignores unknown keys outside the 16 contract properties).
  6. `REV01-AUD-OB06` — Test assertion placement (`concurrentConflictingSubmissions` omits repeated `totalXp` check; controller duplicate test stubs service) and deprecated `@MockBean` usage in 2 older integration test classes.
- **Retained `REV-02` Non-Blocking Observations (`REV-02` Formally Accepted `2026-11-27`, Do Not Reopen):**
  1. `[LOW]` Overlapping in-flight `waitForPriorSubmission()` concurrency test gap ([TypingTestRoute.test.tsx#L280](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/TypingTestRoute.test.tsx#L280)), single-slot `pendingSubmissionRef` overwrite in [TypingTestRoute.tsx#L56-L72](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/TypingTestRoute.tsx#L56-L72), and missing `isMountedRef` re-check between `waitForPriorSubmission()` and `getDashboardSummary()` in [TypingTestResults.tsx#L315-L318](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L315-L318).
  2. `[LOW]` Negative/`NaN` pause guards and hardcoded `duration - 1` message offset in [resultsAnalytics.ts#L211,L230-L249](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/utils/resultsAnalytics.ts#L211) (server-side DTO/service validates bounds cleanly), and raw entity `sessionMode`/`corpusType` persistence in [TypingSessionService.java#L313,L317](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java#L313) *(with the `REV-02` completion report §6 JPQL note corrected to match [TypingSessionRepository.java#L21-L30](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/typing/repository/TypingSessionRepository.java#L21-L30))*.
  3. `[INFORMATIONAL]` Legacy Stage 2.5.1/2.5.2 illustrative `+100 XP PB Bonus` and `duplicate: true` snippet in [RESULTS_SCREEN_SPECIFICATION.md#L164-L171](file:///d:/Windows%20app/Typing%20Trainer/design/D4-typing-test/RESULTS_SCREEN_SPECIFICATION.md#L164-L171), superseded by `API_CONTRACT.md`.

### 13.3 Consolidated Automated Verification Summary *(Pre-Packaging Suites Only)*

- **Backend Maven Suite (`2026-11-27` post-remediation & independent audit runs):** `backend\mvnw.cmd -f backend/pom.xml test -o` — `Tests run: 145, Failures: 0, Errors: 0, Skipped: 0` across `23` classes (`BUILD SUCCESS`).
- **Frontend Strict Typecheck & Vitest Suite (`2026-11-27` post-remediation & independent audit runs):** `tsc --noEmit` exit `0`; targeted typing-test suites `4` files / `91` tests passed; complete Vitest suite `32` files / `333` tests passed.
- **Unverified Gates:** Packaged Windows installer/launcher runtime, Rust Cargo checks, Playwright desktop E2E, and all `18` manual checks (`WIN-KBD-01..09`, `WIN-LIFE-01..09`) remain **PENDING** (`REV-03` **NOT AUTHORIZED**; Step 1 **NOT ACCEPTED**; Step 2 and Steps 3–4 **NOT AUTHORIZED**).

---

## 14. Subsequent T5 / T1 / 3D & Option B Governance Reconciliation Note (`2026-12-10`)

> [!IMPORTANT]
> **Preserved Historical Evidence Boundary:** Sections 1–13 above reflect the `2026-11-26`–`2026-11-30` audit baseline. Subsequent authorized PO actions (`R1-LIFE-AUTH` [T5], `R1-KBD-AUTH` + `OPT-KBD-CTRL-PF` [T1], `T1+T5` IPC/CORS reconciliation, Actual 3D Integration, and **Option B R2/R3 sequencing approval**) updated several items described historically in §4 and §5:
> 1. **`T1` COM Cleanup & Modal Safety (`lib.rs`, `Cargo.toml`, `useKeyboardShortcuts.ts`, `TypingTestArena.tsx`):** Unauthorized `webview2-com` / `windows-core` COM code was surgically removed (`PO-253-09`); JS capture-phase protection (`F5`, `Ctrl+R`, `Shift+F5`, `Ctrl+Shift+R`, `Ctrl+P`, `Ctrl+F`), `role="dialog"`/`aria-modal="true"`, hardware `Esc` resume, and canvas focus restoration were implemented and tested in RTL and live WebView2 (physical hardware keyboard testing & `WIN-KBD-01..09` sign-off remain open).
> 2. **`T5` Backend Manager Lifecycle, IPC & CORS (`manager.rs`, `CorsConfig.java`, `StatusBar.tsx`):** Single-flight startup serialization, cancellation-safe state machine, bounded sanitized `stderr` draining, `kill_and_wait()`, camelCase `baseUrl` IPC serialization, `http://tauri.localhost` CORS origin, and Option A `StatusBar` labels (`Local API: Ready` / `Checking` / `Offline` without claiming SQLite verification) were implemented and verified (note: unresolved Dashboard initial mount race remains open; `.msi` `bundle.resources` / bundled JRE remain out of scope under `T4`).
> 3. **Actual 3D Integration (`PO-253-02` Narrow Supersession):** Imperative `Three.js` + local Blender `.glb` assets (`CUR-03 Bundle 1`, `CUR-02 Alt A`) were integrated alongside 2D SVG fallback.
> 4. **Unchanged Acceptance Gate:** **`Stage 2.5.3 Step 1` remains `NOT ACCEPTED`** pending formal PO sign-off and resolution of `PO-STEP1-GATES`, live physical keyboard checks, `T4` packaging/JRE, and R2/R3 landing under approved Option B (`V1 -> V2 -> V3 -> V4`). **`Steps 2–4` remain `NOT AUTHORIZED`.**

---

## 15. Authoritative Open-Item Governance Closure & Separated Manual Checklists (`2026-12-11`)

> [!IMPORTANT]
> **Single Authoritative Checklist & Scope Boundary:** Section `15` records the `2026-12-11` Product Owner resolutions on test-gate classification, `PO-PATH-APPDATA` (`%LOCALAPPDATA%`), `M4-PO-06` (`>= 2★` Capstone mastery), and `PO-DASH-RACE`. **Section `15.1` supersedes the draft `§4.3` keyboard table above for Step 1 execution**, and **Section `15.2` transfers `WIN-LIFE-01..09` out of Step 1 into a separate deferred `T4` MSI Lifecycle Checklist.** **Stage 2.5.3 Step 1 remains `NOT ACCEPTED`** until all checks in `§15.1` are executed on physical Windows hardware and signed off by the Product Owner.

### 15.1 Authoritative Stage 2.5.3 Step 1 Manual Physical Keyboard Checklist (Mandatory Acceptance Gate)

- **Execution Environment:** Built Windows Tauri desktop binary (`desktop/src-tauri/target/debug/app.exe`) using a **physical hardware keyboard** inside the live WebView2 window. Synthetic Playwright/CDP dispatch does **not** satisfy this checklist.
- **Included Identifiers Reconciled:** `WIN-KBD-01` through `WIN-KBD-09` (retaining `05a`/`05b`, `06a`/`06b`, and explicit `Ctrl+P` / `Ctrl+F` per `OPT-KBD-CTRL-PF` without weakening any criterion).

| Test ID | Purpose | Exact Physical Hardware Procedure | Expected Result | Actual Result | Evidence Required | Status |
|---|---|---|---|---|---|---|
| **`WIN-KBD-01`** | Hardware reload suppression (`F5`, `Shift+F5`) | On Dashboard `/` and inside active `SCR-202` (`<= 10s` elapsed), press physical `F5` and `Shift+F5`. | WebView2 never reloads or blanks; `StatusBar` stays `Local API: Ready`; on `SCR-202` (`<= 10s`), restarts test cleanly in-app. | `NOT EXECUTED` | Screen recording or timestamped log of `/` + `SCR-202` `<= 10s` behavior | **`NOT RUN`** |
| **`WIN-KBD-02`** | Accelerator reload suppression (`Ctrl+R`, `Ctrl+Shift+R`) | With CapsLock OFF and CapsLock ON, press `Ctrl+R` and `Ctrl+Shift+R` on `/` and inside active `SCR-202` (`<= 10s`). | Browser hard/soft reload never fires; `Ctrl+R` restarts test in-app when `<= 10s`; `Ctrl+Shift+R` reload default stays suppressed. | `NOT EXECUTED` | Tester observation + `StatusBar` port continuity check | **`NOT RUN`** |
| **`WIN-KBD-OPT-PF`** (`Ctrl+P` / `Ctrl+F`) | Native Print & Find dialog suppression (`OPT-KBD-CTRL-PF`) | On `/` and active `SCR-202`, press physical `Ctrl+P` and `Ctrl+F` (also confirm unaffected `Ctrl+Alt+P/F` and `Ctrl+Shift+P/F` do not break typing). | Windows Print dialog and WebView2 Find bar do **not** appear. | `NOT EXECUTED` | Tester observation / screenshot proving no Print/Find overlay | **`NOT RUN`** |
| **`WIN-KBD-03`** | Normal typing & input-field isolation | Inside `SCR-202` (letters, digits, punctuation, `Space`, `Backspace`, `Enter`, `Tab` in Dev Mode) and inside `SCR-201` `<textarea>`, type normal prose. | Zero dropped characters; `Space`/`Backspace`/`Tab` never scroll page; typing inside `<textarea>` does not trigger global navigation shortcuts. | `NOT EXECUTED` | Session completion screen showing typed char accuracy | **`NOT RUN`** |
| **`WIN-KBD-04`** | Native `F1` passthrough / hint toggle safety | Press physical `F1` on `/` and inside active `SCR-202`. | Edge/WebView2 help tab does not hijack window; `F1` keyboard aid toggles cleanly while focus stays intact for typing. | `NOT EXECUTED` | Screenshot / observation log of active `F1` toggle | **`NOT RUN`** |
| **`WIN-KBD-05a`** | Pause trigger (`Esc` in active Arena) | In `SCR-202` (`< 10s` active run), type several characters and press physical `Escape`. | `pause-modal` (`role="dialog"`) opens immediately, timer freezes, and partial strokes remain preserved. | `NOT EXECUTED` | Screenshot showing frozen WPM/progress in `pause-modal` | **`NOT RUN`** |
| **`WIN-KBD-05b`** | Modal/palette `Esc` resume & focus restoration | With `pause-modal` open, press physical `Escape`; repeat with `CommandPalette` (`Ctrl+K`) and inside `restart-confirm-modal`. | Active modal/palette closes cleanly; active test resumes (`RUNNING`); keyboard focus returns automatically to `arena-viewport-container` so next keystroke registers without clicking. | `NOT EXECUTED` | Immediate post-Esc typing capture confirmation | **`NOT RUN`** |
| **`WIN-KBD-06a`** | Global route navigation (`Ctrl+1`..`Ctrl+8`, `Ctrl+,`) | With no modal or `<input>`/`<textarea>` focused, press physical `Ctrl+1` through `Ctrl+8` and `Ctrl+,`. | Application routes cleanly across Dashboard, Typing Test, Learning Mode (`/learning-mode`), Skill Drills, Developer Mode, Typing Games, Analytics, Achievements, Settings. | `NOT EXECUTED` | Navigation verification log | **`NOT RUN`** |
| **`WIN-KBD-06b`** | Navigation suppression inside open modal `[role="dialog"]` | Open `pause-modal`, `restart-confirm-modal`, or `CommandPalette`, then press physical `Ctrl+1`..`Ctrl+8`. | Routes do **not** switch behind the dialog; modal remains open with progress intact. | `NOT EXECUTED` | Observation log confirming route URL unchanged | **`NOT RUN`** |
| **`WIN-KBD-07`** | Active run protection (`> 10s` elapsed) | Type past `> 10s` active elapsed time in `SCR-202`, then press `F5`, `Ctrl+R`, `Shift+F5`, `Ctrl+Shift+R`, and test pause-modal `Restart Test`. | Native reload never fires; `restart-confirm-modal` opens without discarding active progress (including from paused state). | `NOT EXECUTED` | Screenshot of `restart-confirm-modal` showing `>10s` WPM & elapsed time | **`NOT RUN`** |
| **`WIN-KBD-08`** | Restart cancellation progress & focus preservation | Inside `restart-confirm-modal`, test both clicking `"Keep Typing (Esc)"` and pressing physical `Escape`. | Modal dismisses cleanly, run resumes with exact WPM/character counts preserved, and canvas regains typing focus immediately. | `NOT EXECUTED` | Observation log + continued typing confirmation | **`NOT RUN`** |
| **`WIN-KBD-09`** | Confirmed restart clean reset | Inside `restart-confirm-modal`, click `"Discard & Restart"`. | Resets cleanly to `IDLE` (`0:00` / full preset timer), discarding active buffer with zero orphaned session persisted in SQLite Dashboard/History. | `NOT EXECUTED` | Dashboard History / SQLite row count unchanged check | **`NOT RUN`** |

---

### 15.2 Separate Deferred `T4` MSI Installer & Lifecycle Checklist (`WIN-LIFE-01`..`WIN-LIFE-09` — Out of Step 1 Scope)

> [!NOTE]
> **Governance Classification (`2026-12-11`):** `T4` (`.msi` bundler `bundle.resources` + embedded `jlink` JRE 21 image) remains **DEFERRED**. `WIN-LIFE-01` through `WIN-LIFE-09` belong strictly to `T4`, not to Step 1 physical keyboard acceptance.

- **Prerequisites (Must Be Met Before Executing `T4` Checklist):**
  1. Explicit Product Owner authorization for `T4` packaging/JRE scope.
  2. Custom `jlink` Java 21 runtime + packaged Spring Boot JAR staged into `tauri.conf.json` `bundle.resources`.
  3. Built `.msi` installed on a clean Windows test machine/VM without a global system `JAVA_HOME`/`PATH` JDK.

| Test ID | Prerequisites & Execution Instructions | Expected Result | Evidence Required | Status |
|---|---|---|---|---|
| **`WIN-LIFE-01`** | Install `.msi` on clean Windows user account; launch installed Typing Trainer shortcut (`1440×900` default window). | Window opens cleanly without missing DLL/resource errors; custom titlebar renders; zero JS console errors. | Installed app launch screenshot + Event Viewer clean check | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-02`** | Observe startup from `%ProgramFiles%` with no external Java installed; inspect child `java.exe` & Task Manager/Process Explorer. | Bundled JRE launches Spring Boot JAR on `127.0.0.1:<ephemeral>`, binds `JobObject`, emits stdout `[TYPING_TRAINER_BACKEND_PORT] port=<port>`, UI transitions `Checking` -> `Local API: Ready`. | Tauri log excerpt (redacted) + Process Explorer screenshot | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-03`** | Test both clean first launch and upgrade launch when legacy `%APPDATA%\TypingTrainer\data\typing-trainer.db` already exists. | Canonical DB initializes in **`%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db`** (`WAL`, `busy_timeout=5000`, `foreign_keys=ON`); if legacy Roaming DB existed with no Local DB yet, `prepare_database_path()` copies `.db`/non-empty `-wal` non-destructively while keeping `%APPDATA%` backup intact. | Directory listing + Flyway schema history v1–v4 screenshot/query | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-04`** | Wait for cold boot on Dashboard; complete one Typing Test (`>10s`) and inspect `Local API: Ready`, Dashboard summary, and `History`. | Dashboard auto-loads after startup without initial mount race error (`PO-DASH-RACE`); `X-Request-Token` & `http://tauri.localhost` CORS pass; session persists in SQLite. | Dashboard + SQLite query verification | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-05`** | Close main window normally via titlebar `Close` / `Alt+F4` (`WindowEvent::Destroyed`). | `BackendManager::shutdown()` sends clean kill+wait teardown; window exits promptly without hanging. | Exit code & process termination check | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-06`** | Force-kill `app.exe` via Task Manager while child JVM is alive; re-check processes & TCP listeners (`netstat`). | Win32 `JobObject` (`KILL_ON_JOB_CLOSE`) terminates child `java.exe` immediately; zero orphan Java processes or bound loopback ports remain. | `tasklist` / `Get-Process` + `netstat` output (`0` orphan `java.exe`) | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-07`** | Relaunch installed app immediately after normal & forced shutdown; inspect persisted sessions & new ephemeral port. | Clean launch on fresh port, zero `SQLITE_BUSY` errors, all prior session records intact. | Launch log + Dashboard session count match | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-08`** | Simulate broken/missing backend artifact or delayed handshake; observe UI stability and Retry recovery. | Window remains usable (`Local API: Offline`); Dashboard displays recoverable banner (not `SQLite: Ready`); Retry cleanly re-attempts startup. | Screenshot of Offline state + Retry recovery | **`NOT RUN`** *(T4 Deferred)* |
| **`WIN-LIFE-09`** | Simulate read-only/unwritable/corrupt SQLite path inside an isolated test user profile. | Backend exits non-zero cleanly without hanging JVM; bounded sanitized `stderr` logs failure safely without exposing tokens; UI surfaces clear Offline/Error state. | Sanitized stderr log + zero orphan process proof | **`NOT RUN`** *(T4 Deferred)* |

---

### 15.3 Summary of Synchronized Decisions Recorded (`2026-12-11`)
- **`PO-DASH-RACE`:** Fixed in [`AppShell.tsx`](../../../desktop/src/components/layout/AppShell.tsx), [`backendHealthContext.ts`](../../../desktop/src/hooks/backendHealthContext.ts), [`useBackendHealth.ts`](../../../desktop/src/hooks/useBackendHealth.ts), [`StatusBar.tsx`](../../../desktop/src/components/layout/StatusBar.tsx), and [`Dashboard.tsx`](../../../desktop/src/features/dashboard/Dashboard.tsx) with stale-response/unmount protection and cold-boot integration tests.
- **`PO-PATH-APPDATA`:** Resolved to canonical **`%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db`** across Rust `lib.rs` / `manager.rs` (with safe atomic copy-if-absent legacy Roaming migration) and `DATABASE.md` / `README.md` / `JAVA_PACKAGING_STRATEGY.md`.
- **`M4-PO-06`:** Backend retains `>= 2★` (`>= 95.0%` accuracy AND `>= WPM_target`) Capstone mastery requirement (`1★` attempts remain `is_completed = false`, next module locked); conflicting D5/Stage 2.5 docs and unit/MockMvc tests aligned cleanly.
- **Rust Test Execution:** Resolved via [`Cargo.toml`](../../../desktop/src-tauri/Cargo.toml) (`[lib] test = false`, `[[bin]] test = false`), [`build.rs`](../../../desktop/src-tauri/build.rs) (`cargo:rustc-link-arg-tests=`), and [`tests/backend_suite.rs`](../../../desktop/src-tauri/tests/backend_suite.rs); standard `cargo test --locked` now passes cleanly (`17 passed; 0 failed`) without host linker workarounds.

---

## 16. Master Project Completion Reconciliation (`2026-12-11`)

- **Remaining Software Implementation Completed:** Following Product Owner authorization to complete the remaining project scope, `T2`, `T3` (single-instance Win32 mutex & bounded log rotation), `T4` runtime staging (`scripts/windows/package-backend-jre.ps1`, `tauri.conf.json` `bundle.resources`, `locate_backend_runtime_with_exe()`), `GAP-08` (`CL-04 Option 2` Rust AppData JSON outbox + replay), `GAP-11` (Settings/Profile/SQLite `VACUUM INTO` backups), `G2` typing engine gaps (`GAP-01..12`), `Flyway V5` + all domain endpoints, `Module 4` 5-stage progressive curriculum, and Playwright E2E integration (`desktop/e2e/typing-trainer.spec.ts`) were implemented and verified.
- **Preserved External Release Gates:** Completion of software implementation and headless E2E **does not** auto-accept `Stage 2.5.3 Step 1` or claim clean-VM WiX installation:
  - `§15.1` (`WIN-KBD-01..09`, `WIN-KBD-OPT-PF`): **`NOT RUN`** (requires physical hardware keyboard interaction inside the desktop WebView2 window + Product Owner sign-off).
  - `§15.2` (`WIN-LIFE-01..09`): **`NOT RUN`** (WiX Toolset `wix`/`candle`/`light` and NSIS `makensis` are not installed on this workstation; building `.msi`/`.exe` installers and testing them on a clean Windows VM without Java remain externally blocked).


