# Stage 2.5.3 Module 4 Architectural Clarification Proposal
**Typing Trainer | Stage 2.5.3 | Product Owner Decision Support | Read-Only**

- **Date:** `2026-11-30`
- **Task Mode:** Strictly **READ-ONLY** Planning & Architectural Analysis *(No code, JSON, SQL, API, specification, dependency, test, or Git changes)*
- **Prior Proposals Referenced:** [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md), [`STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md)
- **Approved Governance Baseline:** [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md)

---

## 1. Executive Summary

This proposal resolves three foundational architectural questions underpinning pending Product Owner decisions **`M4-PO-01` through `M4-PO-05`**:

1. **Investigation A — Stage Persistence & Completion Contract:** Authoritative D5 progression rules ([`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L108-L160)) and resolved Stage 2.5.3 Step 1 API semantics ([`API_CONTRACT.md#L563,L966`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L966), [`LearningService.java#L237-L474`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L237-L474)) prove that stages `1–5` are **intra-session instructional segments**, NOT separate XP-bearing or separately persisted milestones. Retaining **atomic per-lesson persistence** keeps [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) intact with **zero Flyway migration**, protects daily diminishing returns (`1–3` full-XP attempts per `lessonId`), and naturally resolves the `30.0s` Base-XP quality gate hazard (`M4-F09`).
2. **Investigation B — Canonical 65% US-ANSI Keyboard Inventory:** [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` keys** (`14 + 14 + 13 + 12 + 7` — physically a 60% grid labeled `"65% Mechanical US-QWERTY"` without the D7 nav/arrow column), comprising **`46` dedicated printable keys (`12 + 13 + 11 + 10`) + `Spacebar` = `47` printable unshifted inputs**. Row 1 Col 1 places `Escape` where full/TKL `47`-key ANSI layouts place `` ` `` (`~`), creating a direct mismatch between [`TYPING_COMPONENTS.md#L15`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15) (`[ESC]`), [`D7_ASSET_REQUIREMENTS.md#L35-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L35-L40) (`[~`]`, no `Esc`), and [`LEARNING_MODE_UX_SPECIFICATION.md#L16`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md#L16) (`"47 primary typing keys"`). Stage 2.5.3 should explicitly bind to **`"en-US-ANSI-65"`** via `layoutId` and require PO closure on `` ` ``/`~`, `\`, `#`, and `>`.
3. **Investigation C — Hybrid Schema & API Backward Compatibility:** A **hybrid schema** adding optional `layoutId`, `targetChords[]`, and `stages[]` to [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) and additive fields to [`LessonDetailResponse`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java) preserves 100% compatibility with existing `MOD1_LES01`–`MOD4_LES32` IDs, `GET /learning/progress`, `POST /learning/lessons/{lessonId}/complete`, `GamificationService`, and `V1–V4` SQLite tables, while enabling fail-fast catalog validation (`CurriculumRegistry`) and diagnostic linting.

> **Decision Boundary:** All technical recommendations below are **proposals only**. `M4-PO-01` through `M4-PO-05` remain **`PENDING PO APPROVAL`**.

---

## 2. Sources Inspected

| Layer / Scope | Verified Repository Path | Lines / Sections Verified |
|---|---|---|
| **Planning & Audit** | [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md), [`STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md), [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) | Full files (`M4-F01`–`F13`, `M4-PO-01`–`05`, `PO-253-02-D01`–`D06`) |
| **Curriculum JSON** | [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) | `#L1-L120`, `#L454-L591` (plus deterministic script checks across all `32` lessons) |
| **Backend Curriculum & Services** | [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java), [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java), [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java), [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java) | Full files (`#L1-L38`, `#L1-L276`, `#L1-L641`, `#L1-L301`) |
| **Backend DTOs, Entities & Repos** | [`LessonDetailResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java), [`LessonCompletionRequest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java), [`LessonCompletionResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionResponse.java), [`LearningProgressResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java), [`LearningProgressEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java), [`LessonAttemptEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java) | Full files |
| **Database & Migrations** | [`DATABASE.md`](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md), [`V1__create_initial_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V1__create_initial_schema.sql), [`V2__create_dashboard_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V2__create_dashboard_schema.sql), [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) | Full SQL files; `DATABASE.md#L265-L349` |
| **Backend Tests (Read-Only)** | [`CurriculumRegistryTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java), [`LearningServiceTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java), [`LearningControllerTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/controller/LearningControllerTest.java), [`V2ToV3MigrationAndLearningIntegrationTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java) | Full files (`#L1-L124`, `#L1-L230`, `#L1-L172`, `#L1-L295`) |
| **Frontend Keyboard, Engine & Routes** | [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx), [`useTypingEngineStore.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts), [`metricCalculator.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts), [`keystrokeClassifier.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts), [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx), [`DeveloperMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx), [`App.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx), [`sessionService.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/services/api/sessionService.ts), [`types.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/services/api/types.ts) | Full files (`AppProviders.tsx` + codebase scan for `indexedDB`/`outbox`/`/learning`) |
| **API & Design Specifications** | [`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md), [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md), [`D7_ASSET_REQUIREMENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md), [`CURRICULUM_ROADMAP_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md), [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md), [`LEARNING_MODE_STATES.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md), [`LEARNING_MODE_INTERACTIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md), [`D5_COMPLETION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_COMPLETION_REPORT.md), [`NEXT_STAGE_ARCHITECTURE_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/NEXT_STAGE_ARCHITECTURE_PROPOSAL.md) | `API_CONTRACT.md#L279-L355,L561-L592,L955-L990`; full D2/D5/D7 specs |

---

## 3. Verified Current Architecture *(Facts Observed Directly in Codebase)*

1. **Curriculum Catalog Loading:** [`CurriculumRegistry`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L47-L58) loads immutable classpath JSON (`curriculum/lessons-v1.json`, `4` modules, `32` lessons) into [`CurriculumCatalog`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L5-L38) once at Spring startup and runs `validateCatalog(parsed)` (`#L116-L247`). Currently `LessonDefinition` has **no stage list, layout ID, or Shift-chord structure**.
2. **Lesson Persistence (`V3`) & Transactions:** [`LearningService.completeLesson`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L237-L474) executes an atomic `@Transactional` write updating `typing_sessions` (`session_mode = "LEARNING_MODE"`), `key_telemetry` (`<= 100` keys), `lesson_attempts` (`unique session_id`), `learning_progress` (monotonic `bestStars`, `bestWpm`, `bestAccuracy`, `isUnlocked`, `isCompleted`), `user_reward_ledger`, and `user_gamification`.
3. **Frontend Status:** [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx) is a static `4`-module preview card. No `/learning-mode/*` subroutes, `learningService.ts`, `useLearningStore.ts`, or client IndexedDB outbox (`0` occurrences of `indexedDB` / `outbox` across `desktop/src`) exist yet — IndexedDB queuing (`GAP-08`) is deferred to Stage 2.5.5 ([`NEXT_STAGE_ARCHITECTURE_PROPOSAL.md#L223`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/NEXT_STAGE_ARCHITECTURE_PROPOSAL.md#L223)).
4. **Virtual Keyboard & Engine:** [`useTypingEngineStore.ts#L117-L362`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L117-L362) tracks character-level strokes purely in memory until `completeSession()` runs; [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L182) renders `60` keys with a 9-color `FINGER_TINTS` map and single-string `normalizedTarget` matching (`#L156-L159`).

---

## 4. Investigation A: Stage Persistence & Completion Contract

### A1. Stage Lifecycle: Specifications vs. Current Implementation

| Question | Observed Specification Evidence (D5 / API) | Observed Implementation Evidence | Finding / Lifecycle Determination |
|---|---|---|---|
| **Instructional segments within a single lesson?** | **YES.** [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23) & [`LEARNING_MODE_STATES.md#L83-L99`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L83-L99) (`State 07`): *"Next stage text stream loads smoothly... Real-time accuracy and pacing metrics are carried forward without interruption"* -> `State 08` Lesson Scorecard on Stage 5 end. | Not implemented in frontend (`LearningMode.tsx` static); backend exposes 1 combined `practiceText`. | **Yes — 5 sequential pedagogical segments inside one continuous lesson run.** |
| **Independently completable / unlockable stages?** | **SUPERCEDED DRAFT:** Legacy [`API_CONTRACT.md#L300-L335`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L300-L335) (`PUT /lessons/{id}/progress`) sketched per-exercise progress, **explicitly superseded by [`API_CONTRACT.md#L563,L966`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L966)**: *"Resolved in Stage 2.5.3: updated atomically per completed lesson via `POST /api/v1/learning/lessons/{lessonId}/complete`"*. | `LearningProgressEntity` & `LearningService` (`#L414-L440`) unlock sequential *lessons* (`MOD4_LES25 -> 26`), never individual stages. | **No.** Unlocking occurs strictly per completed lesson (`stars >= 1`; Capstones `>= 2` stars & speed target). |
| **Independently resumable across app restarts?** | [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L292`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L292): *"In-flight keystrokes live in-memory. If an OS crash occurs mid-drill, uncommitted strokes are discarded."* Within a live run, `Esc` pauses/resumes via [`LEARNING_MODE_STATES.md#L61-L80`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L61-L80). | No DB table or `sessionStorage`/`IndexedDB` store persists partial stage progress. | **Intra-session pause/resume only** (`Esc`); restarting app restarts the lesson from Stage 1. |
| **Independently assessed stages?** | Partial local evaluation: [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L157`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L157) runs an in-memory remediation mini-drill after Stage 4 if any char error rate `> 15%`; Stage 5 notes a `>= 95%` check (`#L22`), creating a minor conflict with [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L28-L34`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L28-L34) (`90% = 1★ pass`). | Authoritative star/pass assessment runs once at lesson completion in [`LearningService.evaluateStars`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490). | **Local remediation / pacing check per stage; single authoritative backend grading per lesson.** |
| **Separate XP-awarding units?** | **NO.** [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L148-L157`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L148-L157) scopes Base XP, `attemptNumberToday` (`1–3` = 100%, `4–5` = 50%, `6+` = 0%), and milestones (`+25/+15/+150`) strictly per `lessonId`. | `LearningService.java#L283-L371` counts `lesson_attempts` by `(userId, lessonId, localPracticeDate)`. | **Strict NO** (awarding XP per stage would exhaust all `5` daily diminishing-returns slots in a single lesson pass!). |

### A2. Persistence Implications: 8 Scenario Evaluation

Under **Option C (Lesson-Atomic Persistence, Zero Flyway V5 Migration)** verified against [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) and [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java):

| # | Scenario | Expected Behavior (Recommended Atomic Model) | Data That Must Persist in SQLite | Existing V3 Support | DB Change Needed? | Alternative (If PO Demands Cross-Restart Stage Resume) |
|---|---|---|---|---|---|---|
| **1** | **User completes Stage 1 & exits app** | Transient UI state discarded; daily attempt counter & progress unchanged; next launch starts Stage 1. | None (`0` attempts recorded). | Supported (`no` DB write before Stage 5). | **No** | Would need `V5` `learning_stage_checkpoints` (`stage_index`, cumulative telemetry/elapsed) + checkpoint `PUT` endpoint. |
| **2** | **User resumes the lesson** | **Intra-run (`Esc` pause):** `useTypingEngineStore` resumes timer & Stage `k` seamlessly. **Post-restart:** Reloads unlocked status & best scores from `learning_progress` cleanly at Stage 1. | Lesson unlock, `bestStars`, `bestWpm`, `bestAccuracy`, `attemptsToday`. | **Yes** (`learning_progress`, `lesson_attempts`). | **No** | Same as #1 if cross-restart mid-lesson stage resume is mandated. |
| **3** | **User completes Stages 1–3 & closes app** | No premature failed/incomplete attempt row; `remainingFullXpAttemptsToday` (`3/3`) protected; clean restart at Stage 1 on reopen (~`5`-min lesson). | None (`0` partial attempt pollution). | Supported (`no` partial commit). | **No** | Same `V5` checkpoint table would be required, risking partial abandoned-telemetry ambiguity. |
| **4** | **User retries an individual stage (`F5` / `Ctrl+R`)** | Frontend resets active stage buffer (with `>10s` guard per `LEARNING_MODE_INTERACTIONS.md#L57`) and stays in lesson. No API call. | None until final completion. | N/A (pure FE state). | **No** | None (`F5` stage reset is strictly local). |
| **5** | **User fails a stage** | **Mid-lesson (e.g. Stage 4 `>15%` key error):** In-memory 20-word remediation drill runs before Stage 5. **Lesson end (`<90%` acc or Capstone `<95%/<targetWpm`):** Atomic submit logs attempt (`isPassed=false`), keeps next lesson locked, awards Base Effort XP (`0.75x`/`0.50x` if `>=30s & >=20w`). | Failed attempt logged in `typing_sessions`, `key_telemetry`, `lesson_attempts`, `totalAttempts += 1`, reduced Base XP in `user_reward_ledger`. | **Yes** (`LearningService.java#L273,L307-L427`). | **No** | N/A |
| **6** | **User completes all 5 stages** | Frontend aggregates cumulative `rawCharacters`, `correctCharacters`, `totalErrors`, `durationSeconds`, `keyTelemetry`, generates `sessionId` UUID, sends 1 `POST /lessons/{id}/complete`. | Atomic commit across `typing_sessions`, `key_telemetry`, `lesson_attempts`, `learning_progress`, `user_reward_ledger`, `user_gamification`. | **Yes** (verified in `V2ToV3MigrationAndLearningIntegrationTest#L249-L294`). | **No** | N/A |
| **7** | **User loses app state during a lesson** | **Before Stage 5 ends:** In-memory keystrokes discarded cleanly (`PEDAGOGICAL_CALC_SPEC#L292`), DB clean. **After Stage 5 ends, during network/DB fault:** Stage 2.5.3 in-view `Retry Sync` reuses same `sessionId` UUID idempotently; durable IndexedDB outbox deferred to Stage 2.5.5 (`GAP-08`). | None mid-drill; atomic commit once `POST .../complete` succeeds (`201`/`200`). | **Yes** (`uq_lesson_attempts_session` + `buildReplayResponse`). | **No** | Stage 2.5.5 (`GAP-08`) adds client IndexedDB queue (`no` SQLite change). |
| **8** | **User launches same lesson on fresh install** | `ensureProgressInitialized` (`LearningService.java#L502-L527`) seeds `32` `learning_progress` rows (`MOD1_LES01` unlocked; `LES02–32` locked). Launching `MOD4_LES25` returns `isUnlocked: false` (`403` on spoofed completion). | Initial `user_profile`, `user_gamification`, `32` `learning_progress` rows created lazily on first read. | **Yes** (`LearningServiceTest#L110-L124`). | **No** | N/A |

- **Why Lesson-Atomic Persistence Is Sufficient (`Deliverable A`):** Learning Mode lessons average `~5` minutes (`Stage 1–5`). Persisting partial checkpoints to SQLite adds a `V5` migration, extra REST roundtrips, and fragile resume clocks without pedagogical benefit, whereas lesson-atomic persistence in [`V3`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) guarantees exact XP daily caps, `1:1` Dashboard session alignment, atomic rollbacks, and **zero Flyway migrations**.

### A3. XP & Progression Determination

- Verified in [`LearningService.java#L268-L499`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L268-L499) and [`GamificationService.java#L68-L133`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L68-L133):
  - **When Awarded:** Strictly **once per completed lesson submission** (`Stages 1–5` cumulative metrics), **not per stage** and **not at intermediate checkpoints**.
  - **Quality Gate & Fail-Effort Semantics:** If a completed lesson meets `durationSeconds >= 30.0` AND `correctCharacters / 5.0 >= 20.0`, `LEARNING_BASE_XP` pays out even on `< 90%` accuracy (`0.75x` / `0.50x`) while milestone bonuses (`+25` first pass, `+15` 3-star, `+150` module mastery) and unlocks trigger **only when passed** (`stars >= 1` for regular lessons; `stars >= 2 && accuracy >= 95.0 && netWpm >= 50.0` for Capstones). Note that **accumulating Stages 1–5 (~60–240s total) resolves `M4-F09` (`<30s` zero-Base-XP cliff) cleanly without altering any XP constant or formula**.

### A4. Backward Compatibility Rules (`JSON`, `DTOs`, `API`)

- **`stages` missing & `practiceText` present (Legacy Lesson):** `CurriculumCatalog` defaults `stages` to `List.of()`; `LessonDetailResponse` returns `stages: []` + non-blank `practiceText`; frontend executes single-stage drill from `practiceText`.
- **Both `practiceText` and `stages` present (Hybrid Model — Recommended):** Backend exposes both; frontend executes structured `stages[1..5]`; `practiceText` preserves non-blank fallback compatibility (`CurriculumRegistry#L190`).
- **`stages` present & `practiceText` missing/blank:** Rejected by `CurriculumRegistry` if `practiceText` omitted from JSON (unless auto-derived cleanly), preserving compatibility with any `practiceText`-reading test/caller.
- **Invalid/incomplete `stages` (count != 5, wrong ordering, blank stage text):** Rejected fail-fast at startup in `CurriculumRegistry.validateCatalog` (`IllegalStateException`).

---

## 5. Investigation B: Canonical Keyboard Inventory

### B1. Complete Inventory Verified from `VirtualKeyboard.tsx#L17-L93` & `TYPING_COMPONENTS.md#L15-L65`

**Fact Check:** [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` physical keycaps** (`14 + 14 + 13 + 12 + 7`): **`46` dedicated printable keys across rows 1–4 (`12 + 13 + 11 + 10`) + `1` `Spacebar` = `47` printable unshifted inputs** (`13` non-printable modifiers/controls: `Esc`, `Backspace`, `Tab`, `CapsLock`, `Enter`, `L-Shift`, `R-Shift`, `L-Ctrl`, `Win`, `L-Alt`, `R-Alt`, `Fn`, `R-Ctrl`). Adding the missing `` ` `` (`~`) key yields the classic **`47` row `1–4` ANSI typing keys + `Spacebar` = `48` printable inputs**.

| Row | Position / Finger (`VirtualKeyboard` ID) | Physical Key Rendered (`#L17-L93`) | Unshifted Output | Shifted Output (`US-ANSI`) | Shift Key Needed | D2 Doc Status (`TYPING_COMPONENTS.md#L52-L63`) |
|---|---|---|---|---|---|---|
| **R1** | Col 1 (`lp`) *(Missing slot)* | **`Escape` (`Esc`)** *(replaces `` ` ``/`~`)* | *Non-printable* *(Standard full ANSI: `` ` ``)* | *N/A* *(Standard ANSI: `~`)* | `R-Shift` (`rp`) *(if `` ` `` present)* | `[ESC]` in diagram `#L15`; `` ` ``/`~` **absent** |
| **R1** | Cols 2–6 (`lp,lr,lm,li,li`) | `1`, `2`, `3`, `4`, `5` | `1, 2, 3, 4, 5` | **`! @ # $ %`** | `R-Shift` (`rp`) | Digits `1–5` mapped; shifted symbols **absent** |
| **R1** | Cols 7–13 (`ri,ri,rm,rr,rp,rp,rp`) | `6`, `7`, `8`, `9`, `0`, `-`, `=` | `6, 7, 8, 9, 0, -, =` | **`^ & * ( ) _ +`** | `L-Shift` (`lp`) | `6–0, -, =` mapped; shifted symbols **absent** |
| **R1** | Col 14 (`rp`) | `Backspace` | *Non-printable* | *Non-printable* | — | Present in diagram `#L15` |
| **R2** | Col 1 (`lp`), Cols 2–11 (`lp..rp`) | `Tab`, `q w e r t y u i o p` | `q..p` | `Q..P` | Opposite-hand `Shift` | All mapped; `Q–T` -> `R-Shift`, `Y–P` -> `L-Shift` |
| **R2** | Cols 12–14 (`rp,rp,rp`) | `[`, `]`, `\` | `[`, `]`, `\` | **`{`, `}`, `|`** | `L-Shift` (`lp`) | `[`, `]` mapped; **`\` / `{ } |` absent** from finger table `#L60` |
| **R3** | Col 1 (`lp`), Cols 2–10 (`lp..rr`) | `CapsLock`, `a s d f* g h j* k l` | `a..l` | `A..L` | Opposite-hand `Shift` | All mapped; `F`/`J` homing anchors `#L33` |
| **R3** | Cols 11–13 (`rp,rp,rp`) | `;`, `'`, `Enter` | `;`, `'`, *(CR/LF)* | **`:`, `"`** | `L-Shift` (`lp`) | `;`, `'`, `Enter` mapped; **`:`, `"` absent** |
| **R4** | Col 1 (`lp`), Col 12 (`rp`) | `Shift` (L), `Shift` (R) | *Modifier* | *Modifier* | — | **`Left Shift` missing `#L52`; `Shift` only on R-Pinky `#L60`** |
| **R4** | Cols 2–8 (`lp..ri`), Cols 9–11 (`rm,rr,rp`) | `z x c v b n m`, `,`, `.`, `/` | `z..m`, `,`, `.`, `/` | `Z..M`, **`<`, `>`, `?`** | Opposite-hand `Shift` | `z..m, ,, .` mapped; **`/` (`?`), `<`, `>` absent `#L59-L63`** |
| **R5** | Cols 1–3, **4 (`t`)**, 5–7 | `Ctrl, Win, Alt, Spacebar, Alt, Fn, Ctrl` | `' '` (Space) | `' '` | None | Diagram `#L19` has `SPACEBAR`; `#L60-L63` splits L/R Thumbs (`VirtualKeyboard#L88` unified `'t'`) |

### B2. Missing Grave Accent / Tilde (`Esc` in Row 1 Col 1) Root-Cause Finding

Cross-checking [`TYPING_COMPONENTS.md#L15`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15), [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93), [`D7_ASSET_REQUIREMENTS.md#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40), and [`CURRICULUM_ROADMAP_SPECIFICATION.md#L195`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L195) establishes:

1. **Deliberate compact simplification in D2:** `TYPING_COMPONENTS.md#L15` placed `[ESC]` in Row 1 Col 1 and omitted `` ` ``/`~` from its finger table (`#L52`), which `VirtualKeyboard.tsx#L20` copied faithfully.
2. **Physical key-count / form-factor inconsistency:** `VirtualKeyboard.tsx` lacks the 65% navigation column (`Del`, `PgUp`, `PgDn`, arrows), so its `60` keys are actually a **60% matrix** (`46` dedicated row `1–4` printable keys). Meanwhile `D7_ASSET_REQUIREMENTS.md#L35-L40` puts `[~`]` in Row 1 Col 1 (dropping `Esc`!) and adds the 65% navigation column.
3. **Conflicting "47 keys" assumption:** Standard touch-typing `"47 primary keys"` (`LEARNING_MODE_UX_SPECIFICATION.md#L16`) assumes `13 + 13 + 11 + 10 = 47` keys (including `` ` ``/`~`) OR `46` keys + `Spacebar` = `47`. We **must NOT silently redefine `"47 Keys"`**.
- **Recommended Inventory Correction (For PO Approval):** Render `Escape` separately above Row 1 (or use a dedicated `~ \`` keycap + `Fn+Esc` dual-legend per compact 65% hardware / D7 alignment) **OR** formally authorize whether `~ \`` belongs in Developer Mode only while preserving `"46 dedicated printable keys + Spacebar = 47 inputs"` documentation clarity.

### B3. Layout-Specific Behavior & `layoutId` Strategy

- **US-ANSI vs. Non-US Layouts:** Physical positions and Shift hands diverge outside `en-US`: e.g., on `en-GB` (UK-ISO), `"` requires `R-Shift + 2` (`L-Ring`, **opposite hand from US-ANSI** `L-Shift + '`), `#` is unshifted near `Enter`, `@` sits on `'`, and `\` sits next to `Left Shift`; on `fr-FR` (AZERTY), digits `0–9` require `Shift`.
- **Recommendation:** Restrict initial Stage 2.5.3 support explicitly to **`"layoutId": "en-US-ANSI-65"`** declared at catalog/lesson level and validated against a single immutable backend/frontend layout table, avoiding silent false assumptions across OS layouts while keeping future `"en-GB-ISO"` extensibility clean.

### B4. Curriculum Symbol Scope Classification *(No Reassignment Without PO Approval)*

| Category | Characters / Keys | Observed Lesson Status (`lessons-v1.json`) | Open PO Decision Needed |
|---|---|---|---|
| **Core Typing Punctuation (Mod 1 & 3)** | `;`, `,`, `.`, `/`, `Space` | Taught in `L03, L04, L18, L19, L21, L23, L24` | Fix missing `/` in `TYPING_COMPONENTS.md#L59-L63`. |
| **Module 4 Digits & Core Targets** | `1–5`, `6–0`, `?`, `!`, `-`, `'`, `"`, `(`, `)`, `[`, `]`, `=`, `+`, `&`, `%`, `A–Z` | Declared & practiced (except `"`/`?` missing in `L31/32` text; `10` caps never used; `L-Shift`/`R-Shift` omitted in `L26–30`) | Fix target-vs-text & Shift chord declarations under `M4-PO-01`/`04`/`05`. |
| **Cold Untaught Symbols in Mod 4** | **`#`**, **`>`** | Appear **only in `MOD4_LES30.practiceText`** with `0` declarations anywhere | **`M4-PO-03`:** Declare/teach `#` & `>` explicitly in `MOD4_LES29/30` **or** remove from `L30`? |
| **Missing Rendered Base Key** | **`\`** (`\|`) | On `VirtualKeyboard.tsx#L50`, **`0` occurrences across all 32 lessons** | **`M4-PO-03`:** Teach `\` (and `|`) in Module 4 **or** scope to Developer Mode? |
| **Absent from 65% UI & All 32 Lessons** | **`` ` ``** (`~`) | Missing in `VirtualKeyboard.tsx#L20` & all 32 lessons (used in `DeveloperMode.tsx#L27` JS track!) | **`M4-PO-03`:** Add dual/Fn `` ` ``/`~` key to keyboard or keep strictly in Developer Mode? |
| **Untaught Shifted Syntax Symbols** | **`@ $ ^ * _ { } : <`** (plus `~ |`) | **`0` occurrences across all 32 lessons**; explicitly listed in `DeveloperMode.tsx#L13-L48` & `D7_ASSET_REQUIREMENTS.md#L45-L53` | **`M4-PO-03`:** Formally define boundary between Learning Mode (`Core 65% + Mod 4`) vs. Developer Mode syntax tracks. |

---

## 6. Investigation C: Curriculum Schema & API Compatibility

### C1. Existing `lessons-v1.json` Schema (`CurriculumCatalog.java#L5-L38`)

| Scope | JSON Property | Type | Requirement | Current Validation (`CurriculumRegistry.java#L116-L247`) |
|---|---|---|---|---|
| **Root** | `catalogVersion`, `modules[]`, `lessons[]` | String, Arrays | **Required** | Non-blank string; non-empty lists (`#L120-L128`) |
| **Module** | `id`, `moduleNumber`, `title`, `description`, `targetWpm`, `masteryAccuracy`, `capstoneLessonId` | Metadata & thresholds | **Required** | Unique IDs, contiguous `1..4`, valid capstone (`#L130-L166`) |
| **Module** | `prerequisiteModuleId` | String / `null` | **Nullable** (`null` on `MODULE_1`) | Valid backward module ref (`#L154-L165`) |
| **Lesson** | `id`, `lessonNumber`, `moduleId`, `moduleNumber`, `orderInModule`, `title`, `learningObjective`, `targetKeys`, `isCapstone`, `targetWpm`, `passAccuracy`, `masteryAccuracy`, `threeStarAccuracy`, `practiceText` | Lesson definition (`15` fields total) | **Required** (`targetKeys` non-empty, `practiceText` non-blank) | Unique IDs, contiguous `1..32`, sequential `orderInModule`, valid thresholds (`#L172-L230`). **Zero text-vs-key parity checks.** |
| **Lesson** | `prerequisiteLessonId` | String / `null` | **Nullable** (`null` on `MOD1_LES01` only) | Backward link check (`#L232-L246`) |
| **Runtime** | `isUnlocked`, `isCompleted`, `bestStars`, `bestWpm`, `bestAccuracy`, `totalAttempts`, `attemptsToday`, `remainingFullXpAttemptsToday` | Dynamic per-user fields | **Derived at runtime** | Joined from `learning_progress` & `lesson_attempts` in `LearningService` (`#L196-L234`) |

### C2. Proposed Hybrid Five-Stage + Key-Chord JSON Schema *(ILLUSTRATIVE ONLY — `lessons-v1.json` UNCHANGED)*

```json
{
  "id": "MOD4_LES25",
  "lessonNumber": 25,
  "moduleId": "MODULE_4",
  "moduleNumber": 4,
  "orderInModule": 1,
  "title": "Two-Handed Shift Key",
  "learningObjective": "Use opposite-hand pinky Shift coordination for effortless capital letters.",
  "layoutId": "en-US-ANSI-65",
  "targetKeys": ["LEFT_SHIFT", "RIGHT_SHIFT", "a", "z", "j", "m"],
  "targetChords": [
    { "physicalKey": "a", "outputChar": "A", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierFinger": "rp" },
    { "physicalKey": "z", "outputChar": "Z", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierFinger": "rp" },
    { "physicalKey": "j", "outputChar": "J", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierFinger": "lp" },
    { "physicalKey": "m", "outputChar": "M", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierFinger": "lp" }
  ],
  "isCapstone": false,
  "prerequisiteLessonId": "MOD3_LES24",
  "targetWpm": 50.0,
  "passAccuracy": 90.0,
  "masteryAccuracy": 95.0,
  "threeStarAccuracy": 98.0,
  "practiceText": "Combined legacy/fallback passage covering Fa Ja Z M and balanced opposite-hand capitals...",
  "stages": [
    {
      "stageId": "MOD4_LES25_STG1",
      "stageNumber": 1,
      "stageType": "KEY_ISOLATION",
      "title": "Key Isolation: Opposite-Hand Shift",
      "purpose": "Isolate A/Z with Right Shift and J/M with Left Shift.",
      "targetKeys": ["RIGHT_SHIFT", "LEFT_SHIFT", "a", "z", "j", "m"],
      "targetChords": [
        { "physicalKey": "a", "outputChar": "A", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierFinger": "rp" },
        { "physicalKey": "j", "outputChar": "J", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierFinger": "lp" }
      ],
      "practiceText": "Fa Fa Ja Ja Aa Za Jj Mm Fa Ja Za Ma",
      "completionCriteria": { "minAccuracy": null, "targetDurationSeconds": null, "remediationErrorThresholdPct": 15.0 }
    }
  ]
}
```
*(Full lessons define `stageNumber: 1..5`; `completionCriteria` drives client-side Stage 4 remediation/Stage 5 pacing hints only — lesson grading & XP stay 100% in `LearningService`.)*

### C3. Java, API, and Persistence Backward-Compatibility Analysis

- **Minimum Java Changes:** Add optional fields (`layoutId`, `List<TargetChord>`, `List<LessonStage>`) to `CurriculumCatalog.LessonDefinition` (canonical constructor overload or safe empty-list normalization) and `LessonDetailResponse` (`GET /api/v1/learning/lessons/{lessonId}`).
- **Consumer & Endpoint Compatibility:**
  - `GET /api/v1/learning/progress` (`LearningProgressResponse`): **Unchanged** (no stage bloat on roadmap summary).
  - `GET /api/v1/learning/lessons/{lessonId}` (`LessonDetailResponse`): **Backward-compatible** additive fields appended cleanly; legacy consumers reading existing keys (`practiceText`, `targetKeys`, thresholds) work identically.
  - `POST /api/v1/learning/lessons/{lessonId}/complete` (`LessonCompletionRequest` / `LessonCompletionResponse`): **Completely unchanged** (`lessonId` atomic commit; `GamificationService` untouched).
  - **Coexistence:** Legacy lessons without `stages` (`stages: []`) and staged Module 4 lessons (`stages: [1..5]`) coexist seamlessly in the same catalog. **Zero SQLite / Flyway changes required.**

#### Illustrative `GET /api/v1/learning/lessons/{lessonId}` Responses *(ILLUSTRATIVE ONLY)*

```json
// (1) Legacy Lesson (stages absent in JSON -> empty array)
{
  "catalogVersion": "1.1.0", "lessonId": "MOD1_LES01", "lessonNumber": 1, "moduleId": "MODULE_1",
  "targetKeys": ["f", "j"], "layoutId": "en-US-ANSI-65", "targetChords": [],
  "practiceText": "ff jj ff jj fj jf ...", "stages": [], "isUnlocked": true, "bestStars": 0
}

// (2) Staged Hybrid Module 4 Lesson (stages + targetChords present)
{
  "catalogVersion": "1.1.0", "lessonId": "MOD4_LES28", "lessonNumber": 28, "moduleId": "MODULE_4",
  "targetKeys": ["LEFT_SHIFT", "RIGHT_SHIFT", "?", "!", "-", "'", "\""], "layoutId": "en-US-ANSI-65",
  "targetChords": [{ "physicalKey": "/", "outputChar": "?", "modifier": "LEFT_SHIFT", "targetHand": "RIGHT", "targetFinger": "rp", "modifierFinger": "lp" }],
  "practiceText": "Fallback / combined passage ...",
  "stages": [{ "stageId": "MOD4_LES28_STG1", "stageNumber": 1, "stageType": "KEY_ISOLATION", "practiceText": ";; '' \"\" // ?? 11 !!" }],
  "isUnlocked": false, "bestStars": 0
}
```

### C4. Deterministic Validation & Diagnostic Linting Rules

| Rule ID | Condition Checked | Execution Tier | Required Diagnostic Payload Fields |
|---|---|---|---|
| `CUR-VAL-01` (`MISSING_STAGE_ID`) | When `stages` is present and non-empty, `stageId` is null/blank | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-01] lessonId=MOD4_LES25 stageId=null key=-: Blank stageId at index 0` |
| `CUR-VAL-02` (`DUPLICATE_STAGE_ID`) | Duplicate `stageId` globally or within lesson | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-02] lessonId=MOD4_LES25 stageId=MOD4_LES25_STG1 key=-: Duplicate stageId` |
| `CUR-VAL-03` (`INVALID_STAGE_ORDER`) | When `stages` is non-empty, count `!= 5` or `stageNumber != 1..5` | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-03] lessonId=MOD4_LES25 stageId=MOD4_LES25_STG2 key=-: Expected stageNumber 2, got 3` |
| `CUR-VAL-04` (`EMPTY_STAGE_PRACTICE_TEXT`) | `stage.practiceText` null/blank | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-04] lessonId=MOD4_LES25 stageId=MOD4_LES25_STG1 key=-: Stage practiceText must not be blank` |
| `CUR-VAL-05` (`TARGET_ABSENT_FROM_TEXT`) | Non-modifier target `outputChar` occurs `0` times in stage/lesson `practiceText` | **Java Startup** *(for newly staged/fixed modules)* + **Dev/CI Lint** | `[CUR-VAL-05] lessonId=MOD4_LES25 stageId=ALL key=Z: Target 'Z' occurs 0 times in practiceText` |
| `CUR-VAL-06` (`UNDECLARED_CHARACTER_IN_TEXT`) | Non-space char in `practiceText` missing from cumulative `MOD 1..N` targets | **Dev/CI Lint** *(promote to Java Startup once Mod 1–3 cleaned or scoped)* | `[CUR-VAL-06] lessonId=MOD4_LES30 stageId=ALL key=#: Character '#' undeclared in prior or current targets` |
| `CUR-VAL-07` (`INCONSISTENT_TARGET_CASE`) | Alpha token violates normalized base-key vs `targetChords` grammar | **Java Startup / Dev Lint** | `[CUR-VAL-07] lessonId=MOD4_LES25 stageId=ALL key=A: Uppercase alpha in targetKeys requires targetChord entry` |
| `CUR-VAL-08` (`SHIFTED_CHAR_MISSING_MODIFIER`) | Shifted char present in text/targets without corresponding `LEFT_SHIFT` or `RIGHT_SHIFT` in lesson/stage targets | **Java Startup** | `[CUR-VAL-08] lessonId=MOD4_LES28 stageId=ALL key=?: Shifted target '?' missing modifier LEFT_SHIFT` |
| `CUR-VAL-09` (`SAME_HAND_SHIFT_VIOLATION`) | `targetChord.targetHand == modifierHand` (`LEFT`+`LEFT_SHIFT` or `RIGHT`+`RIGHT_SHIFT`) | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-09] lessonId=MOD4_LES28 stageId=ALL key=": Invalid same-hand Shift (RIGHT + RIGHT_SHIFT)` |
| `CUR-VAL-10` (`INVALID_LAYOUT_KEY_MAPPING`) | `outputChar` or `physicalKey` unsupported in declared `layoutId` (`en-US-ANSI-65`) | **Java `CurriculumRegistry` Startup** | `[CUR-VAL-10] lessonId=MOD4_LES29 stageId=ALL key=~: Key '~' lacks dedicated key on layout en-US-ANSI-65` |
| `CUR-VAL-11` (`PREMATURE_SYMBOL_INTRODUCTION`) | Lesson introduces symbol assigned to a later lesson in curriculum order | **Dev/CI Lint / JUnit Content Suite** | `[CUR-VAL-11] lessonId=MOD4_LES27 stageId=ALL key=2: Digit '2' review valid (>=L26); fail if L26 used '8'` |

---

## 7. Cross-Cutting Decision Matrix & Traceability to `M4-PO-01`..`05`

| Decision Area | Available Options | Recommended Option | Evidence | Architectural Impact | PO Approval Required |
|---|---|---|---|---|---|
| **Stage persistence** | Lesson-only (`V3`) vs. stage-level (`V5` checkpoints) | **Lesson-only (`V3` atomic)** | `API_CONTRACT.md#L966`; `LearningService.java#L237-L474`; `V3` schema | Zero DB migration; daily attempts protected | **Yes** |
| **Stage completion** | Atomic lesson vs. independent stages | **Atomic lesson submission** | `LEARNING_MODE_STATES.md#L83-L99`; `LearningServiceTest#L164-L199` | `LearningService` submission API stays `1:1` per lesson | **Yes** |
| **Keyboard inventory** | Keep ambiguous 47-key label vs. clarified `46`-dedicated 65% + Spacebar (or restore `` ` ``/`~`) | **Clarify 65% inventory & resolve `` ` ``/`~`, `\`, `#`, `>` explicitly** | `VirtualKeyboard.tsx#L17-L93`; `TYPING_COMPONENTS.md#L15-L63`; `D7_ASSET_REQUIREMENTS#L35-L53` | React `VirtualKeyboard` legend/chord sync + D2 spec fix | **Yes** |
| **Keyboard layout** | Unqualified single layout vs. explicit `layoutId` registry | **Bind `en-US-ANSI-65` explicitly via `layoutId`** | Cross-layout variance (`"` UK-ISO vs US-ANSI) | Prevents hardcoded physical-key assumptions across layouts | **Yes** |
| **Lesson schema** | Legacy-only vs. hybrid (`stages[]` + fallback `practiceText`) vs. full replacement | **Hybrid schema** | `CurriculumCatalog.java#L21-L37`; `LessonDetailResponse.java` | Additive DTO/JSON fields; legacy coexistence | **Yes** |
| **Stage XP** | Lesson-level (`GamificationService`) vs. stage-level | **Preserve lesson-level XP** | `LearningService.java#L283-L371`; `GamificationService.java#L68-L133` | Protects `1–3 / 4–5 / 6+` daily diminishing returns | **Yes** |

### Readiness Mapping to `M4-PO-01` through `M4-PO-05`

| Pending Decision | Status After This Clarification Proposal | Separate Investigation Still Needed? |
|---|---|---|
| **`M4-PO-01` (Shift Mapping)** | **Ready for immediate PO decision** (`targetChords` + `en-US-ANSI-65` fully specified). | No |
| **`M4-PO-02` (5-Stage & XP Duration)** | **Ready for immediate PO decision** (`Lesson-atomic + Hybrid Option C` proven with zero migration & `>=30s` XP protection). | Only authoring of stage strings after approval |
| **`M4-PO-03` (Keyboard Coverage)** | **Ready for PO policy choice** (inventory & exact missing symbols `` ` ``, `~`, `\`, `|`, `#`, `>` laid out). | Yes — **D7 Developer Mode symbol handoff review** if PO scopes `` ` ``/`~`/`\` out of Mod 4 |
| **`M4-PO-04` (Grand Capstone)** | **Ready for immediate PO decision** (depends cleanly on `M4-PO-02` Option C selection). | Only authoring Capstone `5` stage texts after approval |
| **`M4-PO-05` (Target Grammar & Lint)** | **Ready for PO decision**, **with 1 follow-up choice:** grandfather/fix historical `MOD1–3` drift (`MOD1_LES06..08` `'j'`, `MOD2_LES10`, `MOD3_LES17..19`) vs. scope hard `CUR-VAL-05/06` enforcement cleanly. | Quick audit/cleanup decision on `MOD1–3` if global strict linting is enabled |

---

## 8. Recommended Architecture Summary

1. **Runtime Lifecycle:** Single-session `Stages 1–5` progression runs locally in Zustand (`useLearningStore` + existing `useTypingEngineStore.ts`), calling `POST /api/v1/learning/lessons/{lessonId}/complete` atomically **once** at Stage 5 completion (`Stage XP = none`, `Lesson XP = authoritative LearningService/GamificationService`).
2. **Catalog & API:** Extend `lessons-v1.json` + `CurriculumCatalog` + `LessonDetailResponse` additively with `"layoutId": "en-US-ANSI-65"`, `targetChords[]`, and hybrid `stages[1..5]`, preserving non-blank fallback `practiceText`, existing `MOD1–4` IDs, `GET /learning/progress`, and `V1–V4` SQLite schemas.
3. **Keyboard Rendering:** Align `VirtualKeyboard.tsx` (in authorized Step 2+) to `PO-253-02-D04` (5-color palette) and `PO-253-02-D05` (opposite-hand `Shift` + dual-legend shifted glyphs keyed off `(layoutId, activeChar)`).

---

## 9. Risks & Unresolved Questions

1. **Internal D5 Spec Mismatch on Stage 5 Threshold:** [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22) cites a `>= 95%` flow check on Stage 5, whereas `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` & `LearningService` pass regular lessons at `>= 90%` (`1★`). *Clarify whether Stage 5's `95%` is target/remediation coaching vs. hard gate.*
2. **`F5` Stage Restart Metric Semantics:** Does restarting a single stage reset the cumulative session WPM/error counters to Lesson start or only rewind back to Stage `k` start? Needs clear frontend behavior spec before Step 3/4.
3. **65% Layout Terminology & Row 1 Col 1:** Choosing between compact `60%/65%` `[ESC]` layout (`46` printable + Spacebar) vs. true `65%` with nav column and `` ` ``/`~` affects both `D2`/`D7` specs and `VirtualKeyboard.tsx`.
4. **Windows International Keyboard Layouts:** Non-US Windows users (`UK-ISO`, `QWERTZ`, `AZERTY`) need layout awareness before future multi-layout releases (`layoutId` prevents locking into hidden US assumptions now).

---

## 10. Product Owner Decisions Required

1. **Confirm Stage Persistence & XP Boundary (`M4-PO-02`):** Retain atomic lesson-only `V3` persistence + lesson-scoped XP (recommended), OR fund `V5` mid-lesson checkpoint persistence?
2. **Adopt Hybrid `stages[1..5]` + `targetChords[]` Schema (`M4-PO-01`, `M4-PO-02`, `M4-PO-05`):** Approve Option C / Alt 2 additive JSON/DTO contract under `"layoutId": "en-US-ANSI-65"`?
3. **Resolve Keyboard Inventory & Symbol Boundaries (`M4-PO-03`):** (a) Handle `` ` ``/`~` (`Esc` conflict) and `\`/`|` via keyboard update vs. Developer Mode boundary? (b) Teach or remove `#` and `>` in `MOD4_LES30`?
4. **Approve Multi-Stage Grand Capstone (`M4-PO-04`):** Approve splitting `MOD4_LES32` into 5 comprehensive capstone stages?
5. **Confirm Startup Validation Scope (`M4-PO-05`):** Enforce `CUR-VAL-05/06` on `MODULE_4` only initially, or remediate historical `MOD1_LES06–08` / `MOD2–3` target drift concurrently?

---

## 11. Suggested Future Remediation Sequence *(Unstarted — Subject to PO Sign-Off)*

1. **Gate 0 — PO Sign-Off:** Record formal Product Owner decisions on `M4-PO-01`–`M4-PO-05` & questions in §10.
2. **Gate 1 — D2/D5/API Docs Sync:** Update `TYPING_COMPONENTS.md#L15,L52-L63`, `CURRICULUM_ROADMAP_SPECIFICATION.md#L189-L196`, and `API_CONTRACT.md` for `layoutId`, dual Shift, 65% inventory, and additive `LessonDetailResponse` fields.
3. **Gate 2 — Curriculum & Backend Validation:** Update `lessons-v1.json`, `CurriculumCatalog`, `CurriculumRegistry` (`CUR-VAL-01..10`), `LessonDetailResponse`, and `CurriculumRegistryTest` / `LearningServiceTest`.
4. **Gate 3 — Step 2–4 UI Integration *(Separately Authorized)*:** Implement chord/Shift/5-color updates in `VirtualKeyboard.tsx`, `useLearningStore` 5-stage runtime, and `SCR-301`–`304` + Playwright/SQLite verification.

---

## 12. Explicit Implementation Authorization Boundary

| Item | Preserved Governance Status |
|---|---|
| `REV-01` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `REV-02` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `PO-253-02` | **APPROVED FOR DESIGN AND TECHNICAL PLANNING** |
| Module 4 integrity audit | **COMPLETED, FINDINGS DOCUMENTED** |
| `REV-03` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Step 1` | **NOT ACCEPTED** |
| `Stage 2.5.3 Step 2` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Steps 3–4` | **NOT AUTHORIZED** |
| `M4-PO-01` through `M4-PO-05` | **PENDING PO APPROVAL** |

**STOPPED — Read-only architectural clarification proposal complete. No files edited beyond creating this document; zero code, schema, test, or curriculum changes executed. Awaiting explicit Product Owner decisions and authorization.**
