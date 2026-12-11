# Stage 2.5.3 Module 4 Final Product Owner Decision Contract
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Read-Only Decision Support**

- **Date:** `2026-11-30`
- **Task Type:** Strictly **READ-ONLY** Analysis & Product Owner Decision Contract *(No code, JSON, SQL, API, specification, test, or Git changes; no authorization implied)*
- **Primary Planning Inputs:**
  - [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md)
  - [`STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md)
  - [`STAGE_2_5_3_MODULE_4_ARCHITECTURAL_CLARIFICATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_ARCHITECTURAL_CLARIFICATION_PROPOSAL.md)
  - [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md)

### Evidence Label Legend Used Throughout This Contract
- **[Verified Existing Behavior]:** Observed directly in repository code, SQL migrations, or JSON data.
- **[Approved Requirement]:** Observed directly in approved D2/D5 specifications or `PO-253-02` governance records.
- **[Technical Inference]:** Deterministic engineering implication derived directly from inspected code/contracts.
- **[Proposed Recommendation]:** Author's recommended technical option *(non-binding until PO signs off)*.
- **[Pending PO Decision]:** Requires explicit Product Owner approval before remediation or Step 2+ execution.

---

## 1. Executive Summary

This contract consolidates all **eight** unresolved Module 4 and cross-module curriculum/architecture decisions (**`M4-PO-01` through `M4-PO-08`**) so the Product Owner can approve or adjust each item individually prior to authorizing remediation or Stage 2.5.3 Step 2 (`SCR-301`–`SCR-304`) implementation.

### Headline Determinations Supported by Repository Evidence

1. **Decision A (`M4-PO-06` — Stage 5 `95%` vs. Lesson `90%`):** **[Verified Existing Behavior]** [`LearningService.java#L49-L51,L268-L273,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) and **[Approved Requirement]** [`D5_REVIEW_RESOLUTION.md#L44-L60`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md#L44-L60) strictly establish **`90.0%` (`1★`)** for regular lesson completion and **`95.0%` (`2★+` + `targetWpm`)** strictly for Capstones (`08, 16, 24, 32`), superseding stale draft lines (`95%` / star labels) in [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22,L141-L142`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22). **[Proposed Recommendation]:** Keep backend `90%` / `95%` authoritative on aggregated Stages `1–5` metrics, retain Stage 4 local per-key `>15%` remediation, and make Stage 5 `>=95%` advisory `"Proficiency Target"`.
2. **Decision B (`M4-PO-07` — `F5` Reset Scope):** **[Verified Existing Behavior]** `F5` and `Ctrl+R` are intercepted at native WebView2 ([`lib.rs#L37-L46`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L37-L46)) and capture-phase DOM ([`useKeyboardShortcuts.ts#L15-L23`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23)), triggering `TypingTestArena`'s `>10s` confirmation modal (`#L152-L160`) and calling `useTypingEngineStore.resetSession()` (`#L552-L578`), which zeroes timer, strokes, telemetry, and cursor while leaving `VirtualKeyboard` UI collapse untouched. **[Proposed Recommendation]:** In multi-stage Learning Mode, bind **`F5` / `Ctrl+R`** strictly to **Restart Current Stage** (via stage snapshots preserving Stages `1..k-1`), paired with explicit **`"Restart Lesson"` (`Shift+F5` / Pause Modal)** to restart from Stage 1.
3. **Decision C (`M4-PO-03` — Physical 65% Keyboard & 47-Key Spec):** **[Verified Existing Behavior]** [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders `60` keys (`14+14+13+12+7` — physically a 60% matrix without D7 nav/arrows, labeled `"65% Mechanical US-QWERTY"`): `46` dedicated printable keys + `Spacebar` = `47` printable unshifted inputs, with `Escape` replacing `` ` `` (`~`) at Row 1 Col 1 (`#L20`, copying `TYPING_COMPONENTS.md#L15` and conflicting with `D7_ASSET_REQUIREMENTS.md#L35-L40`). **[Proposed Recommendation]:** Lock initial layout to **`"en-US-ANSI-65"`**, reconcile `TYPING_COMPONENTS.md` (`Left Shift`, `/`, `\`, shift-layer map, `Escape`/tilde handling), resolve `` ` ``/`~`, `\`, `#`, `>` scope with Developer Mode, and align `VirtualKeyboard.tsx` to `PO-253-02-D04` 5-color tokens.
4. **Decision D (`M4-PO-08` Compatibility) & Decision E (`M4-PO-05`/`08` Validation Scope):** Hybrid schema (`layoutId`, `targetChords[]`, `stages[1..5]`, fallback `practiceText`) maintains 100% compatibility with existing APIs, `LearningService`, `GamificationService`, and `V3` SQLite (**zero Flyway migration**). Direct inspection of [`lessons-v1.json#L132-L368`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L132-L368) confirms historical drift in Modules 1–3 (`MOD1_LES06–08` have `0` `'j'`; `MOD2_LES10` uses `'t'` in `'fruit;'`; `MOD3_LES17–19` use `'c','n','x','b'`). **[Proposed Recommendation]:** Enforce hard runtime validation on `MODULE_4` + structured fields immediately, while gating strict `MOD1–3` target-text parity behind a scheduled staged cleanup.
5. **Decision F (`M4-PO-04` — Grand Capstone `MOD4_LES32`):** **[Proposed Recommendation]:** Structure `MOD4_LES32` as 5 assessment sections (`Alphanumeric`, `Prose + Quotes`, `Code/Math Symbols`, `Balanced L&R Shift Capitals`, `3-Min Flow Exam` — reconciling `SCR-304#L127` `"2-minute"` vs Roadmap `#L196` `"3-Min Exam"`), graded atomically once per lesson under existing `LearningService` (`>=95.0%` Acc & `>=50.0 WPM` for `capstonePassed` & `+150 XP`).

---

## 2. Sources Inspected

| Category | Verified File Path | Specific Targets Checked |
|---|---|---|
| **Planning & Audit Docs** | [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md), [`STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_AND_REMEDIATION_PROPOSAL.md), [`STAGE_2_5_3_MODULE_4_ARCHITECTURAL_CLARIFICATION_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_ARCHITECTURAL_CLARIFICATION_PROPOSAL.md), [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) | Full documents |
| **Curriculum Data** | [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) | Full `32`-lesson file (`MOD1` `#L46-L181`, `MOD2` `#L183-L317`, `MOD3` `#L319-L453`, `MOD4` `#L454-L589`) |
| **Backend Java** | [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java), [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java), [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java), [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java), [`LessonDetailResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java), [`LessonCompletionRequest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java), [`LessonCompletionResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionResponse.java), [`LearningProgressResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java), [`LearningController.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java), [`LearningProgressEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java), [`LessonAttemptEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java) | Full files (`#L1-L641` service, DTOs, entities, validation) |
| **DB & Backend Tests** | [`V1__create_initial_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V1__create_initial_schema.sql), [`V2__create_dashboard_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V2__create_dashboard_schema.sql), [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql), [`CurriculumRegistryTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java), [`LearningServiceTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java), [`LearningControllerTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/controller/LearningControllerTest.java), [`V2ToV3MigrationAndLearningIntegrationTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java) | Full files (read-only) |
| **Frontend & Tauri** | [`useKeyboardShortcuts.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts), [`lib.rs`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs), [`TypingTestArena.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx), [`useTypingEngineStore.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts), [`metricCalculator.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts), [`keystrokeClassifier.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts), [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx), [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx), [`DeveloperMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx), [`App.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx) | Full `useKeyboardShortcuts`, `lib.rs`, `VirtualKeyboard`, engine stores, `#L100-L445` `TypingTestArena` |
| **D2/D5/D7 & Contracts** | [`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md), [`DATABASE.md`](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md), [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md), [`D7_ASSET_REQUIREMENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md), [`CURRICULUM_ROADMAP_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md), [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md), [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md), [`LEARNING_MODE_INTERACTIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md), [`LEARNING_MODE_STATES.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md), [`LEARNING_MODE_UX_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md), [`D5_REVIEW_RESOLUTION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md) | Referenced specs & full audit/contract sections |

---

## 3. Current Verified Architecture

1. **Authoritative Backend Learning Persistence ([Verified Existing Behavior]):** [`LearningController`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java#L22-L60) exposes `/api/v1/learning/progress`, `/lessons/{lessonId}`, and `/lessons/{lessonId}/complete`. [`LearningService.completeLesson`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L237-L474) executes a single atomic transaction writing `typing_sessions` (`LEARNING_MODE`), `key_telemetry`, `lesson_attempts`, `learning_progress` (`V3`), and `user_reward_ledger` / `user_gamification` (`V2`).
2. **XP, Quality Gate & Star Authoritative Math ([Verified Existing Behavior]):** [`LearningService.evaluateStars`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490) grants `0★` (`< 90%`), `1★` (`90–94.9%`, or `95–97.9%` `< targetWpm`), `2★` (`95–97.9%` `>= targetWpm`, or `>= 98%` `< targetWpm`), and `3★` (`>= 98%` `>= targetWpm`). Note [`LearningService.java#L341-L363`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L341-L363): `+25` First Pass XP awards when `starsEarned >= 1` (including a `1★` Capstone attempt), `+15` awards on `3★`, `+150` (`MODULE_MASTERY`) awards strictly when `capstonePassed` (`>= 2★`, `>= 95.0%` Acc, `>= targetWpm`), and `BaseXP` pays out when `durationSeconds >= 30.0 && correctCharacters / 5.0 >= 20.0`.
3. **Frontend Reload Guard & Typing Store ([Verified Existing Behavior]):** Native WebView2 browser accelerators are disabled in [`lib.rs#L37-L46`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L37-L46); `F5`/`Ctrl+R` reload defaults are suppressed globally in [`useKeyboardShortcuts.ts#L15-L23`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23); Learning Mode UI remains an unrouted placeholder ([`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx#L1-L112)).

---

## 4. Decision A (`M4-PO-06`): Stage 5 Accuracy vs. Lesson Completion Accuracy

### Verified Evidence Conflict
- **Stale / Ambiguous Line ([Approved Requirement] Draft Artifact):** [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22) states *"Stage 5: Speed & Cadence Evaluation: A 60-second continuous flow check testing retention with a $\ge 95\%$ accuracy passing threshold"*, and `#L141-L142` labels `90.0–94.9%` `"Passing, 2 stars"` and `>=95.0%` `"On track for 3 stars"`.
- **Superseded & Implemented Authority ([Approved Requirement] + [Verified Existing Behavior]):** [`D5_REVIEW_RESOLUTION.md#L44-L61`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md#L44-L61), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L24-L47`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L24-L47), and [`LearningService.java#L49-L51,L268-L273,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) mandate **`90.0%` (`1★`)** to pass/unlock standard lessons and **`95.0%` (`2★` + `targetWpm`)** strictly for Capstones (`08, 16, 24, 32`). Meanwhile [`LEARNING_MODE_STATES.md#L88`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L88) mandates continuous carry-forward of real-time metrics across `Stages 1–5`.

### Seven-Point Technical Determination

1. **Stage 5 role:** Instructional capstone segment of the lesson whose end triggers `POST /lessons/{lessonId}/complete`; **not** a standalone gated exam (except within Capstone lessons `08/16/24/32` where the full lesson IS the module mastery exam).
2. **Scope of `95%` vs. `90%`:** Under approved D5 rules, **`90.0%` governs complete-lesson pass (`1★`)** on regular lessons; `95.0%` governs `2★` proficiency and Capstone mastery (`isPassed = true` on `08/16/24/32`). Stage 5's `"95%"` note in `SCR-303#L22` is residual pre-reconciliation prose (matching the pre-review `SCR-303#L141-L142` star-color typo).
3. **`90%` remains authoritative?** **Yes** (`LearningService.PASS_ACCURACY_MIN = 90.0`).
4. **Stage accuracy independence vs. aggregation:** Metrics aggregate continuously across `Stages 1–5` (`LEARNING_MODE_STATES.md#L88`) for authoritative submission; Stage 4 locally inspects per-key error rate (`> 15%`) purely for optional 20-word remediation (`SCR-303#L157`).
5. **Learner finishing at `92%` (`MOD4_LES25`–`31` vs. `MOD4_LES32`):** On regular lessons (`25–31`), backend records **`1★` (`isPassed = true`)**, awards `1.00x` Base XP + `+25` First Pass XP, and unlocks the next lesson. On Capstone (`MOD4_LES32`), backend awards `1★` + Base XP + `+25` First Pass (`LearningService.java#L341`), sets **`isPassed = false` & `capstonePassed = false`**, and keeps Module 4 uncertified (`+150 XP` withheld).
6. **Does stage failure block completion?** No separate backend stage rejection exists; blocking Stage 5 below `95%` would silently nullify the approved `90%` (`1★`) tier.
7. **Impact on XP, stars, progression, daily goals:** Modifying the `90%`/`95%` rule would invalidate `LearningServiceTest.evaluateStars`, `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2, and `USER` `1.00x` XP (`90–94.9%`). Preserving `90%`/`95%` preserves all XP, star, streak, and daily-goal contracts unchanged.

### Policy Options (`M4-PO-06`)

| Option | Behavior Summary | UX / Pedagogical Impact | Backend / XP / Progression Impact |
|---|---|---|---|
| **Option A:** Pure Backend Aggregated Rules (`90%` regular / `95%` capstone) | Remove Stage 5 `95%` block; evaluate cumulative Stages `1–5` accuracy once on completion; delete `SCR-303#L22` `95%` sentence. | Clear, predictable `1★–3★` progression; learners at `92%` pass regular lessons and retry voluntarily for `2★/3★`. | **Zero code/XP/threshold changes**; 100% parity with `LearningService`. |
| **Option B:** Hard `95%` Gate on Stage 5 Before Lesson Submission | Frontend refuses to finalize lesson until Stage 5 sub-segment achieves `>= 95.0%`. | Prevents any `90–94.9%` completion; contradicts `D5_REVIEW_RESOLUTION.md` `1★` unlock rule and can trap frustrated learners in Stage 5 loops. | Nullifies `1★` pass & `1.00x` XP bands on standard lessons unless backend changes. |
| **Option C (Recommended `[Proposed Recommendation]`):** Advisory `95%` Proficiency Target + Stage 4 Remediation; Authoritative `90%/95%` Aggregated Grading | Cumulative `Stages 1–5` submitted cleanly to `LearningService` (`90%` pass / `95%` capstone); Stage 4 runs 20-word local remediation if key error `>15%`; Stage 5 HUD displays `"Recommended Target: >=95% for 2★ Proficiency"` and aligns `#L22` & `#L141-L142` copy. | Preserves encouragement + coaching for `95%` accuracy **without** blocking `1★` learners at `92%`. | **Zero backend/XP/star drift**; matches `D5_REVIEW_RESOLUTION.md` & `LearningService.java`. |

---

## 5. Decision B (`M4-PO-07`): `F5` Reset Behavior & Intra-Lesson Metrics

### Verified `F5` Behavior Today ([Verified Existing Behavior])
In [`TypingTestArena.tsx#L123-L160,L220-L225`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L123-L160):
- WebView2 (`lib.rs#L37-L46`) and capture-phase listener (`useKeyboardShortcuts.ts#L15-L23`) suppress browser reload cleanly.
- `F5` / `Ctrl+R` calls `requestRestart()`: if `engineState === 'RUNNING' && activeSeconds > 10`, pauses and opens `restart-confirm-modal`; otherwise calls `handleRestart()`.
- `handleRestart()` calls **`useTypingEngineStore.resetSession()` (`#L552-L578`)** + `initializeSession(...)`: resets `clock` (`elapsedSeconds -> 0`), `telemetryCollector` (all per-key counts wiped), `characters` (`pending`, `attempts=0`, `hasDiagnosticError=false`), `cursorIndex -> 0`, `metrics -> DEFAULT_METRICS`, `wpmHistory -> []`, `rawIkis -> []`. `VirtualKeyboard` keeps `isCollapsed` React state intact and highlights char `0`.

### Evaluation Across All 10 Intra-Lesson Aspects Under 3 Options

| Option | Current Stage Text & Cursor | Stage Timer, Acc, WPM & Errors | Prior Stages `1..k-1` Results | Aggregate Lesson Completion & XP | Keyboard / Finger-Guide UI State | UX Distinction |
|---|---|---|---|---|---|---|
| **Option 1 (Recommended `[Proposed Recommendation]`):** **`F5` = Restart Current Stage Only** *(with Stage Snapshot Isolation)* | Resets Stage `k` text & cursor to `0` (`>10s` guard modal `"Restart active stage?"`) | Resets Stage `k` timer, WPM, Acc, and Stage `k` errors cleanly to `0` | **Preserved immutably** in planned `useLearningStore.completedStages[]` | Final completion sums `completedStages[1..k-1]` + final `Stage k`; aborted Stage `k` errors excluded (`>=30s` gate still enforced by preserved/retried time) | Preserves `isCollapsed` (`F2`) & hint toggle (`F1`); highlights Stage `k` char `0` target/Shift chord | Pause Modal + Toolbar separate **`Restart Stage (F5 / Ctrl+R)`** from **`Restart Entire Lesson (Shift+F5)`** |
| **Option 2:** `F5` = Restart Entire Lesson (Always Stage 1) | Resets to Stage `1` char `0` (`useTypingEngineStore.resetSession()` across whole lesson) | Wipes all elapsed seconds & errors | **Discarded completely** (forces replaying Stages `1–3` if mistyping in Stage 4) | Single clean run from Stage 1 (`0` prior effort retained) | Same toggle preservation; resets to Stage 1 key `0` | Matches `"Restart Drill"` in `UX_SPEC#L123` (`SCR-202` parity), **but violates `INTERACTIVE_DRILL_STAGE_SPEC#L166`, `STATES#L69`, `INTERACTIONS#L55-L63`** (`"Restart Stage"`). |
| **Option 3:** Visual-Only Reset / Keep Errors & Timer | Resets cursor/text to `0` in Stage `k` | Timer keeps ticking; prior mistakes stay in telemetry | Preserved | Inflated duration & permanent error penalty despite `"Quick reset on high errors"` | Resets highlight to char `0` | Confusing UX: user restarts expecting clean retry (`SCR-303#L166`), sees pre-existing `12` errors & timer still running. |

- **Recommendation (`M4-PO-07`):** Adopt **Option 1** (`F5` / `Ctrl+R` = **Restart Current Stage Only** with `>10s` confirmation guard; `completedStages[1..k-1]` preserved; explicit **`Restart Lesson (Shift+F5)`** button & modal action resets back to Stage 1), strictly preserving `useKeyboardShortcuts.ts` reload blocking.

---

## 6. Decision C (`M4-PO-03`): Canonical Physical Keyboard Inventory & `47`-Key Spec

### Complete Physical / Printable / Modifier Breakdown ([Verified Existing Behavior] `VirtualKeyboard.tsx#L17-L93`)

1. **Row-by-Row Rendered Count (`60` keys):** Row 1 (`14`: `Esc`, `1..0`, `-`, `=`, `⌫`), Row 2 (`14`: `Tab`, `q..p`, `[`, `]`, `\`), Row 3 (`13`: `Caps`, `a..l`, `;`, `'`, `Enter`), Row 4 (`12`: `L-Shift`, `z..m`, `,`, `.`, `/`, `R-Shift`), Row 5 (`7`: `L-Ctrl`, `Win`, `L-Alt`, `' '` Spacebar, `R-Alt`, `Fn`, `R-Ctrl`).
2. **Exact Separation Across the 6 Required Buckets:**
   - **(1) Dedicated Printable Keys (Rows `1–4`):** **`46`** (`12` + `13` + `11` + `10`). *(Grave/tilde `` ` ``/`~` absent because `Escape` occupies Row 1 Col 1.)*
   - **(2) Unshifted Printable Inputs (incl. Spacebar):** **`47`** (`26` lowercase + `10` digits + `10` base punct `-, =, [, ], \, ;, ', ,, ., /` + `1` `' '`). *(`48` if `` ` `` is restored.)*
   - **(3) Shifted Printable Characters (`en-US-ANSI`):** `26` uppercase `A–Z` + `20` shifted symbols on the `46` rendered keys (`! @ # $ % ^ & * ( ) _ + { } | : " < > ?`) + `1` on missing Col 1 (`~`) = `47` total shifted characters (`46` currently physically renderable without `` ` ``/`~`).
   - **(4) Spacebar:** `1` unified key (`finger: 't'`) in `VirtualKeyboard.tsx#L88` (`2` thumb halves in `TYPING_COMPONENTS.md#L60-L63`).
   - **(5) Modifiers:** `8` keys (`L-Shift`, `R-Shift`, `L-Ctrl`, `R-Ctrl`, `L-Alt`, `R-Alt`, `Win`, `Fn`).
   - **(6) Non-Printable Controls:** `5` keys (`Escape`, `Backspace`, `Tab`, `CapsLock`, `Enter`). *(Combined Modifiers + Controls = `13` non-printable + `47` unshifted printable = `60` keys.)*

### Direct Answers to All 7 Investigation Questions

1. **`47`-key spec = physical keys or printable inputs?** Both interpretations stem from the same ambiguity: standard ANSI typing counts **`47` primary printable alpha/digit/punctuation keys (`13+13+11+10`, including `` ` ``/`~`)**, whereas `VirtualKeyboard.tsx` + `TYPING_COMPONENTS.md#L15` omits `` ` ``/`~` leaving **`46` dedicated keys + `Spacebar` = `47` unshifted printable inputs**. *(Never silently mutate `"47 Keys"` — document this explicitly until PO decides.)*
2. **Is the current `60`-key component a true `65%` representation?** **No.** It is physically a **`60%` ANSI keycap matrix** (omits the `65%` right-hand nav/arrow cluster shown in [`D7_ASSET_REQUIREMENTS.md#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40)), mislabeled `"65% Mechanical US-QWERTY"` (`#L139`).
3. **Should `Escape` remain in Row 1 Col 1?** Options: *(a)* **Keep `Escape` (`60%` grid) & add compact `Fn+Esc = ~ \`` badge** (minimum change if `~ \`` stays Developer-only); *(b)* **Restore `` ` ``/`~` at Row 1 Col 1 & move `Escape` cleanly** (`D7` consistency / full `47` keys).
4. **Where should grave/tilde be represented?** Either on a dedicated Row 1 Col 1 key (`lp`, `R-Shift` for `~`) or via a dual `[Esc / ~ `]` badge in `VirtualKeyboard.tsx` (currently missing entirely!).
5. **Learning Mode vs. Developer Mode Symbol Boundary ([Approved Curriculum] + [Pending PO Decision]):**
   - **Confirmed Learning Mode (`MOD1–4`):** `a–z`, `A–Z`, `0–9`, `Space`, `; , . /` (`MOD1/3`), `? ! - ' " ( ) [ ] = + & %` (`MOD4`), plus `Left Shift` & `Right Shift`.
   - **Requires PO Decision (`M4-PO-03`):** **`#`** & **`>`** (in `MOD4_LES30` text undeclared), **`\` / `|`** (on `VirtualKeyboard#L50`, zero lessons), and **`` ` `` / `~`** (missing in `VirtualKeyboard#L20`, zero lessons).
   - **Developer Mode Syntax Only (Unless Expanded by PO — [`DeveloperMode.tsx#L13-L48`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx#L13-L48), [`D7#L45-L53`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L45-L53)):** **`@ $ ^ * _ { } : <`** (plus `~ | \` `` ` `` `#` `>` if PO excludes them from Mod 4). *(Do NOT move symbols silently without PO vote.)*
6. **Minimum correction to align `VirtualKeyboard.tsx` & `TYPING_COMPONENTS.md`:** Add `Left Shift` (`lp`), `/`, `\`, shift-layer legends/resolver, `F`/`J` homing bars, and `PO-253-02-D04` 5-color `FINGER_TINTS`; resolve Row 1 Col 1 (`Esc` vs `` ` ``/`~`) per PO choice; update `60%`/`65%` label clarity; bind canonical layout ID **`"en-US-ANSI-65"`**.

---

## 7. Decision D (`M4-PO-08` Part 1): Legacy & Staged Lesson Compatibility Contract

- **Verified Backend Compatibility ([Verified Existing Behavior]):** [`CurriculumCatalog.LessonDefinition`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) uses Jackson `ObjectMapper` (`CurriculumRegistry.java#L49`) and serializes [`LessonDetailResponse`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33). Adding nullable/optional properties (`layoutId`, `targetChords[]`, `stages[]`) at the JSON object level is **100% backward-compatible** with REST consumers ignoring unknown keys. [`V3`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) requires **zero Flyway migration** because stages remain intra-lesson instructional segments.

| Scenario | Proposed Compatibility Behavior `[Proposed Recommendation]` | Java / JSON / Frontend Handling |
|---|---|---|
| **`stages` absent** | **Legacy Mode:** Treat lesson as single-stage drill powered by `practiceText`. | Jackson supplies `null` -> normalize to `List.of()`; DTO returns `"stages": []`; FE runs `practiceText` directly. |
| **`stages: []` (explicit empty)** | Same as legacy fallback *(warning/lint recommended if `stages` key is written empty intentionally vs. omitted)*. | Normalized to `List.of()`; **Option:** either allow legacy fallback or reject explicit empty `[]` (`CUR-VAL-03`) if PO wants strict clarity (recommended: disallow accidental `[]` when key present unless `null`). |
| **Exactly `5` valid `stages`** | **Staged Hybrid Mode:** FE advances Stages `1 -> 5` (`KEY_ISOLATION` .. `FLOW_CHECK`), aggregates metrics, submits once. | Validate `stageNumber` contiguous `1..5`, unique `stageId`s, non-blank per-stage `practiceText`. |
| **Invalid `stages` (`!=5`, gaps, blank text)** | **Fail-Fast Rejection:** Reject catalog loading at Spring startup (`IllegalStateException` in `CurriculumRegistry.validateCatalog`). | Prevents broken UI/briefing states from ever loading (`CUR-VAL-01..04`). |
| **Both `practiceText` & `stages` present** | **`stages[]` is authoritative** for staged `SCR-303` drill progression; **`practiceText` stays mandatory & non-blank** for backward compatibility / legacy fallback (`CurriculumRegistry#L190`). | `LessonCompletionRequest.passage` records full typed text across stages (`<= 10,000` chars). |
| **Legacy lesson with no `layoutId`** | **Default to `"en-US-ANSI-65"`** when `layoutId` is omitted/`null`. | Normalized in `CurriculumCatalog`/`CurriculumRegistry` (`layoutId != null ? layoutId : "en-US-ANSI-65"`). |
| **Unsupported `layoutId`** | **Deterministic Fail-Fast:** Reject unknown `layoutId` (`"de-DE"`, `"INVALID"`) at startup in `CurriculumRegistry.validateCatalog`. | Prevents runtime undefined finger/Shift lookup errors (`CUR-VAL-10`). |

---

## 8. Decision E (`M4-PO-08` Part 2 / `M4-PO-05`): Curriculum Validation Scope

### Verified Evidence Across All `32` Lessons ([Verified Existing Behavior])
- **Module 4 (`MOD4_LES25`–`32`):** Fails multiple semantic rules (`Z/J` absent in `L25`; `Shift` missing in `L28/29/30`; `#` & `>` cold-injected in `L30`; `z/;/"` absent in `L31`; `"`/`?` absent in `L32`).
- **Historical Modules 1–3 (`MOD1_LES01`–`MOD3_LES24`):**
  - `MOD1_LES06` (`#L139,L146`), `MOD1_LES07` (`#L156,L163`), `MOD1_LES08` (`#L173,L180`): Declare `"j"` in `targetKeys`, **`0` occurrences of `'j'` in `practiceText`**.
  - Premature letters (used in 1 word before taught): `MOD2_LES10` (`'t'` in `fruit;`), `MOD3_LES17` (`'c'` in `calm`, `'n'` in `moment`), `MOD3_LES18` (`'n'` in `control;`, `'x'` in `exact`), `MOD3_LES19` (`'b'` in `box`, `'n'` in `next`).

| Validation Policy Option | Correctness & Risk | Startup (`CurriculumRegistry`) vs. Dev Lint | Recommendation |
|---|---|---|---|
| **1. Strict Validation Everywhere Immediately** | Blocks startup on existing `MOD1–3` drift unless 7 historical Mod 1–3 lessons are rewritten simultaneously. | High regression risk to approved Step 1 tests unless `lessons-v1.json` Mod 1–3 changes too. | Reject if remediating Mod 4 only first. |
| **2. Strict on Mod 4 + Future; Permanent Grandfather for Mod 1–3** | Leaves `MOD1_LES06–08` (`'j'` missing in Capstone `08`!) & Mod 2/3 premature words broken forever in runtime briefings. | Runtime checks scoped to `moduleNumber >= 4`; Dev lint warns on `1–3`. | Viable interim, suboptimal long-term (`L08` skips `j`!). |
| **3. Staged Two-Step Enforcement (`[Proposed Recommendation]`)** | **Phase A:** Strict startup enforcement (`CUR-VAL-01..10`) immediately on **`MODULE_4` (`>= 4`) + all lessons declaring `stages`/`targetChords`**, while Dev-CI Lint flags `MOD1–3`. **Phase B:** Authorized small cleanup patch fixes the 7 `MOD1–3` drift items (adding `j` words like `hajj/raj/jazz`? no, pure home-row `jj` drills + swapping 7 Mod 2–3 words), then flips global `CUR-VAL-05/06/11` to startup `ERROR`. | Protects existing tests on Day 1 while reaching `100%` global curriculum integrity cleanly. | **Recommended** (`Pending PO Approval`). |

---

## 9. Decision F (`M4-PO-04`): Grand Capstone (`MOD4_LES32`) Assessment Contract

### Eight-Point Assessment Verification (`MOD4_LES32` — `lessons-v1.json#L574-L589`)

1. **Five Stages = Assessment Sections + Final Flow:** Recommended structure aligns [`CURRICULUM_ROADMAP_SPECIFICATION.md#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196) (`1: Benchmark; 2: Alphanumeric; 3: Prose; 4: Code; 5: 3-Min Exam`) inside Hybrid Option C so Stages `1–4` act as focused **assessed sections** leading to Stage 5's comprehensive endurance run (**all aggregated atomically** — **no** conflict with `32`-lesson progression IDs).
2. **Required Characters:** Every key taught in Modules 1–4 (`a–z`, balanced L/R uppercase `A–Z`, `0–9`, `; , . / Space`, `? ! - ' " ( ) [ ] = + & %`, plus PO-decided `# > \`).
3. **Shifted-Symbol & Dual-Shift Assessment:** Text explicitly exercises both **Left Shift** (right-hand `" ? ( ) + & M N O`) and **Right Shift** (left-hand `! % A Q Z T`) **`>= 3–5` times per hand**. UI instructs & highlights opposite-hand `Shift` (`PO-253-02-D05`); engine grades final output characters (`'!'`, `'"'`, `'?'`) identically to D4 (`keystrokeClassifier.ts#L99` ignores `Shift`).
4. **Conflicting Capstone Flow Duration (`[Approved Spec Conflict Found]`):** [`CURRICULUM_ROADMAP_SPECIFICATION.md#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196) says **`3-Min Exam`**, while [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127) refers to a **`2-minute capstone assessment`**, and `LearningService` imposes no hard timer cap. PO must choose whether Capstone Stage 5 runs **untimed long passage (~`750–900` chars ≈ `3 min` @ `50 WPM`)** or **timed `180s` flow (`targetDurationSeconds = 180` matching Roadmap `#L196`)**.
5. **Atomic Lesson Completion, Accuracy Interaction, Stars & XP (`[Verified Existing Behavior]`):**
   - Submitted **once atomically** (`isCapstone = true`, `targetWpm = 50.0`, `passAccuracy = 95.0`).
   - Cumulative `accuracy < 90.0%` -> `0★` (`isPassed = false`, `capstonePassed = false`).
   - `90.0–94.9%` (or `>= 95.0%` with `netWpm < 50.0`) -> **`1★` (`isPassed = false`, `capstonePassed = false`!)** — awards Base XP (if `>=30s & >=20w`) and `+25 XP` first-time `1★` ledger (`LearningService.java#L341`), **but does NOT mark `MOD4_LES32` completed (`#L420`) and does NOT grant `+150 XP` (`MODULE_MASTERY`)**.
   - `95.0–97.9%` `AND >= 50.0 WPM` -> `2★`, `capstonePassed = true`, `isCompleted = true`, grants `+150 XP`!
   - `>= 98.0%` `AND >= 50.0 WPM` -> `3★`, `capstonePassed = true`, grants `+15` + `+150 XP`!

---

## 10. Consolidated `M4-PO-01` through `M4-PO-08` Decision Matrix

*(All 8 decisions remain **`PENDING PO APPROVAL`** — zero approvals pre-marked.)*

| Decision ID | Decision Area | Available Options | Recommended Option | Supporting Evidence | Architectural Impact | PO Approval |
|---|---|---|---|---|---|---|
| **`M4-PO-01`** | Shift mapping & physical key combinations | **A:** Generic `"Shift"`<br>**B:** `"Left Shift"` / `"Right Shift"` strings<br>**C:** Structured `targetChords[]` (+ legacy `targetKeys`) | **Option C** | `TYPING_COMPONENTS#L60` R-Pinky Shift bug; `VirtualKeyboard#L156-L159`; `PO-253-02-D05` | `CurriculumCatalog`, `LessonDetailResponse`, `VirtualKeyboard.tsx` | **Required** *(Pending)* |
| **`M4-PO-02`** | Five-stage structure, persistence & XP | **A:** Single `practiceText` (`>=200–250` ch)<br>**B:** Pure `stages[]` replacement<br>**C:** Hybrid (`stages[1..5]` + fallback `practiceText`, atomic `V3` DB) | **Option C** | `API_CONTRACT#L966`; `LearningService#L283-L298` (`30s` XP gate fails on `LES29` @ `50WPM`); `V3` schema | Zero DB migration; `useLearningStore` stage state; cumulative `POST .../complete` | **Required** *(Pending)* |
| **`M4-PO-03`** | Keyboard coverage & untaught symbols | **A:** Strict `47`-key ANSI (incl. `` ` `` & `\`)<br>**B:** Full `94`-char ANSI<br>**C:** Core 65% (`46` + Spacebar) + Mod 4 shifted symbols; `#/>/\/`` ` `` scoped cleanly + D7 separation | **Option C** *(with explicit choice on `` ` ``/`\`/`#`/`>`)* | `VirtualKeyboard#L17-L93` (`60` keys, `Esc` at Col 1); `D7#L35-L53`; `LES30` `#` & `>` cold leak | `TYPING_COMPONENTS.md`, `VirtualKeyboard.tsx` (D2 5-color, dual labels), Mod 4 text | **Required** *(Pending)* |
| **`M4-PO-04`** | Grand Capstone (`MOD4_LES32`) completeness | **A:** Long single capstone passage<br>**B:** Narrow `targetKeys`<br>**C:** 5 structured assessment stages (`Stages 1–5`, atomic `>=95% & >=50 WPM`) | **Option C** *(clarify `180s` vs `120s` exam length)* | `MOD4_LES32#L581,L588` omits `" ?`; `CURRICULUM_ROADMAP#L196` vs `SCR-304#L127` | Uses `M4-PO-02` `stages[]`; preserves `LearningService` capstone gate | **Required** *(Pending)* |
| **`M4-PO-05`** | Target-key grammar & curriculum validation | **Alt 1:** Informal case-insensitive strings<br>**Alt 2:** Canonical typed chord grammar (`physicalKey`, `outputChar`, `modifier`) + `CUR-VAL-01..11` | **Alt 2** | `LES25` `"A","Z"` vs `LES31` `"a","z"`; `CurriculumRegistry` lacks text/key checks | `CurriculumRegistry` startup validator + `CurriculumRegistryTest` | **Required** *(Pending)* |
| **`M4-PO-06`** | Stage 5 accuracy (`95%`) vs. lesson pass (`90%`) | **A:** Pure aggregated `90%/95%` (drop Stage 5 `95%` text)<br>**B:** Hard `95%` Stage 5 gate<br>**C:** Advisory Stage 5 `95%` target + Stage 4 remediation; authoritative backend `90%/95%` | **Option C** | `LearningService#L49,L479-L490`; `D5_REVIEW_RESOLUTION#L44-L60`; `SCR-303#L22,L141-L142,L157` | Fixes stale `SCR-303` doc lines; **zero backend/XP drift** | **Required** *(Pending)* |
| **`M4-PO-07`** | `F5` reset behavior (`Stage` vs. `Lesson`) | **1:** `F5` = Restart Current Stage (`completedStages` kept); explicit `Shift+F5` = Restart Lesson<br>**2:** `F5` = Restart Whole Lesson<br>**3:** Visual-only reset | **Option 1** | `SCR-303#L166`, `STATES#L69`, `INTERACTIONS#L55-L63` (`"Restart Stage"`); `TypingTestArena#L123-L160` | Per-stage snapshots in planned `useLearningStore`; `VirtualKeyboard` pref retained | **Required** *(Pending)* |
| **`M4-PO-08`** | Legacy/staged compatibility & Mod 1–3 validation scope | **1:** Immediate strict global error<br>**2:** Permanent Mod 1–3 grandfathering<br>**3:** Hybrid backward-compat DTO + strict Mod 4 now + staged Mod 1–3 cleanup (`7` lessons) | **Option 3** | `MOD1_LES06–08` (`0` `'j'`); `MOD2_LES10` (`t`); `MOD3_LES17–19` (`c,n,x,b`); `LessonDetailResponse` | Safe phased rollout; zero broken Step 1 tests | **Required** *(Pending)* |

---

## 11. Cross-Decision Dependency Analysis

```mermaid
flowchart LR
    PO1["M4-PO-01: Shift & Chords"] --> PO5["M4-PO-05: Grammar & Lint Rules"]
    PO3["M4-PO-03: 65% Inventory & Symbol Scope"] --> PO1
    PO3 --> PO4["M4-PO-04: Grand Capstone Content"]
    PO2["M4-PO-02: Hybrid 5-Stage & V3 Atomic DB"] --> PO4
    PO2 --> PO6["M4-PO-06: Aggregated 90%/95% Grading"]
    PO2 --> PO7["M4-PO-07: Stage-Scoped F5 Reset"]
    PO6 --> PO4
    PO5 --> PO8["M4-PO-08: Compat & Mod 1-3 Scope"]
```

### Mandatory Resolution Order & Inter-Decision Links
1. **`M4-PO-01` <-> `M4-PO-03` (Resolve `M4-PO-03` first or concurrently with `M4-PO-01`):** Physical key inventory & `layoutId` (`"en-US-ANSI-65"`, `` ` ``/`~`, `\`, `#`, `>`) determine which `physicalKey` and `outputChar` entries can validly exist inside `M4-PO-01` chord definitions.
2. **`M4-PO-01` -> `M4-PO-05`:** Canonical `targetChords` representation directly defines the valid token grammar enforced by `CUR-VAL-07..10`.
3. **`M4-PO-02` -> `M4-PO-06` & `M4-PO-07`:** Selecting Hybrid `stages[1..5]` + lesson-atomic persistence enables aggregated lesson accuracy (`M4-PO-06`) AND requires deciding stage snapshot rewind for `F5` vs. full-lesson restart (`M4-PO-07`).
4. **`M4-PO-06` + `M4-PO-02` + `M4-PO-03` -> `M4-PO-04`:** Capstone stage grading, exam timer (`180s` vs `120s`), and target symbol list cannot be authored until scope, stage schema, and accuracy gates are locked.
5. **`M4-PO-05` -> `M4-PO-08`:** Strict validation rules (`CUR-VAL-05/06/11`) dictate whether historical `MOD1–3` lessons pass CI or require staged cleanup.

---

## 12. Consolidated Recommended Architecture

### A. Confirmed Existing Architecture *(Keep Untouched)*
- Loopback Spring Boot REST API (`/api/v1/learning/*`), SQLite `V1–V4` schemas (`learning_progress`, `lesson_attempts`, `typing_sessions`, `key_telemetry`, `user_reward_ledger`, `user_gamification`), [`GamificationService`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java), [`LearningService.evaluateStars`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490), `keystrokeClassifier.ts`, `metricCalculator.ts`, and `GAP-13` WebView2 + capture-phase `F5`/`Ctrl+R` reload interception.

### B. Proposed Future Additions *(Awaiting PO Sign-Off & Step 2 Authorization)*
- **Curriculum JSON & Java DTOs:** Additive `"layoutId": "en-US-ANSI-65"`, `targetChords[]`, and `stages[1..5]` on `lessons-v1.json`, `CurriculumCatalog.LessonDefinition`, and `LessonDetailResponse` (`stages: []` fallback when absent).
- **Startup Validator (`CurriculumRegistry`):** Deterministic layout-aware validation (`CUR-VAL-01..10`) enforcing stage integrity, opposite-hand Shift chords, zero cold untaught symbols, and phased `MOD1–3` cleanup.
- **Frontend Learning Session Store (`Step 2+` planned):** Stage-scoped `useTypingEngineStore` execution + `completedStages[]` snapshot accumulation in planned `useLearningStore` (`F5` = stage reset; `Shift+F5` = lesson restart; Stage 4 `>15%` remediation loop; 1 atomic `POST /lessons/{id}/complete` after Stage 5).
- **Virtual Keyboard (`Step 2+` planned):** Reconcile `TYPING_COMPONENTS.md` & `VirtualKeyboard.tsx` with `PO-253-02-D04` 5-color zones, `Left Shift` / `Right Shift` opposite-hand chord highlighting, shifted legends, and `layoutId` lookup.

---

## 13. Risks & Unresolved Questions

1. **Capstone Duration Ambiguity (`M4-PO-04`):** `CURRICULUM_ROADMAP_SPECIFICATION.md#L196` states `3-Min Exam` (`180s`), while `MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127` cites `2-minute capstone assessment` (`120s`). PO choice required.
2. **`F5` Repeated-Retry Accuracy Gaming Mitigation (`M4-PO-07`):** Because resetting Stage `k` discards Stage `k`'s failed strokes while retaining `Stages 1..k-1`, telemetry reflects the final retried stage pass cleanly (aligned with `"Quick reset on high errors"` `#L166`); PO may confirm whether resetting >N times should show coaching feedback.
3. **`65%` vs. `60%` Physical Layout Gap (`M4-PO-03`):** Deciding whether `VirtualKeyboard.tsx` adds the 65% nav/arrow cluster (`D7`) and `` ` ``/`~` or standardizes the compact `46+Space` layout impacts SVG coordinates (`AnatomicalHandGuide.tsx`).
4. **International OS Keyboard Layouts:** Windows non-US hardware (`ISO`, `AZERTY`, `QWERTZ`) remains out of `en-US-ANSI-65` Step 2 scope; deferred cleanly behind `layoutId`.

---

## 14. Product Owner Approval Checklist *(All Pending — Unchecked Until Signed Off)*

- [ ] **`M4-PO-01` (Shift Mapping):** `[ ] Option A  [ ] Option B  [ ] Option C *(Recommended: targetChords + en-US-ANSI-65)*`
- [ ] **`M4-PO-02` (5-Stage & Persistence):** `[ ] Option A  [ ] Option B  [ ] Option C *(Recommended: Hybrid stages[1..5] + atomic V3 DB)*`
- [ ] **`M4-PO-03` (Keyboard & Symbol Scope):** `[ ] Option A (Strict 47)  [ ] Option B (94 ANSI)  [ ] Option C *(Recommended: Core 65% + Mod 4 Shifts)*` — `#` & `>`: `[ ] Keep & Declare  [ ] Remove from L30`; `\` & `` ` ``/`~`: `[ ] Add to Mod 4  [ ] Dev Mode Only`
- [ ] **`M4-PO-04` (Grand Capstone):** `[ ] Option A  [ ] Option B  [ ] Option C *(Recommended: 5 Assessed Sections)*` — Exam Timer: `[ ] 3-Min (180s)  [ ] 2-Min (120s)  [ ] Untimed Long Flow`
- [ ] **`M4-PO-05` (Target Grammar & Lint):** `[ ] Alt 1  [ ] Alt 2 *(Recommended: Typed Grammar + CUR-VAL Rules)*`
- [ ] **`M4-PO-06` (Stage 5 `95%` vs Lesson `90%`):** `[ ] Option A  [ ] Option B  [ ] Option C *(Recommended: Advisory 95% Target; Backend 90%/95% Authoritative)*`
- [ ] **`M4-PO-07` (`F5` Reset Scope):** `[ ] Option 1 *(Recommended: F5 = Stage Reset; Shift+F5 = Lesson Restart)*  [ ] Option 2 (Whole Lesson)  [ ] Option 3`
- [ ] **`M4-PO-08` (Compatibility & Validation Scope):** `[ ] Option 1 (Global Immediate)  [ ] Option 2 (Permanent Grandfather)  [ ] Option 3 *(Recommended: Mod 4 Strict + Staged Mod 1-3 Cleanup)*`

---

## 15. Implementation Authorization Boundary

| Governance Item | Preserved Authoritative Status |
|---|---|
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`PO-253-02`** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING** |
| **Module 4 integrity audit** | **COMPLETED, FINDINGS DOCUMENTED** |
| **`REV-03`** | **NOT AUTHORIZED** |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** |
| **`Stage 2.5.3 Step 2`** | **NOT AUTHORIZED** |
| **`Stage 2.5.3 Steps 3–4`** | **NOT AUTHORIZED** |
| **`M4-PO-01` through `M4-PO-08`** | **PENDING PO APPROVAL** |

**STOPPED — Strictly read-only Product Owner decision contract complete. Zero source, curriculum, database, specification, or test modifications executed. Awaiting explicit Product Owner review and approval before any remediation or Stage 2.5.3 Step 2 work begins.**
