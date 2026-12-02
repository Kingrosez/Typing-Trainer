# Stage 2.5.3 Batch 1 Provisional Selection Compatibility and Clarification Audit

**Typing Trainer — Windows Desktop Application | Stage 2.5.3 Learning Mode & Module 4 Governance**  
**Document Type:** Read-Only Independent Technical Clarification Report  
**Date:** `2026-12-02`  
**Scope:** Independent compatibility and technical verification of provisional Batch 1 PO selections (`M4-PO-02 Option C`, early-exit discard confirmation, `M4-PO-03 Option C`, and undecided `CUR-03`) against repository source code, database migrations, curriculum JSON, API contracts, and D2/D5/D7 design specifications.

> **Governance & Authorization Boundary:** This report is strictly **READ-ONLY** technical analysis and documentation. Zero application source files, curriculum JSON files, SQL migrations, API contracts, design specs, or predecessor governance documents were modified; zero tests, builds, or migrations ran; Git state and pre-existing working-tree changes remain untouched; zero PO options or `CUR` questions are approved; and Stage 2.5.3 Step 2 (`REV-03` / implementation) remains **NOT AUTHORIZED**.

> **Historical Pre-Addendum & Pre-Session Document Notice:** This report documents the pre-Addendum, pre-session provisional Batch 1 analysis (`2026-12-02`). Corrections were subsequently documented in [STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md), and final Product Owner Batch 1 decisions are authoritatively recorded in [STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md). Active Markdown links below resolve to committed repository files or Batch 1 governance siblings; backticked repository-relative paths (`path/file#L...`) denote uncommitted, modified, or separately grouped working-tree evidence excluded from this Batch 1 governance commit.


### Epistemic & Verification Label Legend
- **`[Verified Repository Fact]`**: Directly observed in Java, TypeScript/React, SQL, JSON, or design specification files inspected in the repository.
- **`[Existing Documented Requirement]`**: Observed directly in approved or active project specifications (`PO-253-02`, D2, D5, `API_CONTRACT.md`, `DATABASE.md` *(canonical database specification; `docs/DATABASE.md` is an older retained draft)*, closed Module 4 clarification baseline).
- **`[Engineering Assumption]`**: Explicit architectural premise required where runtime Learning Mode code or curriculum stages are not yet implemented.
- **`[Estimate]`**: Bounded quantitative projection derived from current formulas (explicitly distinct from measured runtime benchmarks).
- **`[Technical Recommendation]`**: Non-binding engineering guidance offered to the Product Owner.
- **`[Unresolved Question]`**: Open contractual, curriculum, or PO decision point; items lacking repository evidence are marked **`NOT VERIFIED`**.

---

## 1. Executive Summary

### 1.1 Baseline Document Note (`[Verified Repository Fact]`)
- `STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_BRIEFING.md` **does not exist as a file on disk** inside the repository (prior briefings in this review cycle were delivered inline via read-only response). This audit relies directly on the repository's authoritative clarification baseline (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md#L1-L548`, `548` lines, `167,831` bytes), `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_MATRIX_CORRECTION_REPORT.md#L1-L177` (`177` lines), `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L1-L390`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md#L1-L605`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L1-L267`, PO-253-02 Record (`design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L1-L154`), `design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L1-L215`, `backend/src/main/resources/curriculum/lessons-v1.json#L1-L591`, and actual source code.

### 1.2 Compatibility & Audit Headline Verdict
1. **Batch 1 Mutual Compatibility (`M4-PO-02 Option C` + `M4-PO-03 Option C`):** **Mutually compatible WITH CONDITIONS.** Neither creates a technical conflict with the other or requires a `V5` Flyway database migration (`0` DDL impact when paired with `M4-PO-06 Cap-Option B`).
2. **Implementation Readiness (`[Verified Repository Fact]`):** Neither `desktop/src/features/learning/` (`useLearningStore` / 5-stage drill orchestration / `SCR-302`–`304`) nor `desktop/src/services/api/learningService.ts` nor `desktop/src/assets/` SVG hand/keyboard artwork exists in the repository today (`LearningMode.tsx` is a static placeholder UI). Therefore, **5-stage frontend XP aggregation, early-exit cleanup, and `en-US-ANSI-65` multi-key rendering are NOT implemented today** and carry mandatory Step 2 engineering preconditions (`B1-C01`, `B1-C02`, `B1-C03`).
3. **Critical Backend Verification Clarification (`B1-C01`):** `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L52-L53`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298` enforces a **`30.0s` minimum active duration** and a **`20.0`-word minimum volume (`correctCharacters / 5.0 >= 20.0`, i.e., `100` correct characters)** — **NOT** a `20 WPM` speed gate (`20.0 WPM` is Module 1 Capstone's target speed in `evaluateStars()`, whereas Quality Gate checks `durationSeconds >= 30.0 && wordsTyped >= 20.0`).
4. **`layoutId: "en-US-ANSI-65"` Ambiguity (`B1-C04` & `B1-C05`):** Simply specifying `layoutId: "en-US-ANSI-65"` under `M4-PO-03 Option C` **does NOT uniquely establish the physical key matrix**. Without selecting **`CUR-03` (`Bundle 1` vs `Bundle 2`)**, it remains undetermined whether the layout uses the existing **`60`-keycap compact matrix** (`46` Row `1–4` printable keys + `1` Spacebar = `47` unshifted inputs; `Escape` at Row 1 Col 1; `0` nav keys; `#`,`>`,`\`,`|`,`` ` ``,`~` deferred to Developer Mode) or a **`67–68`-keycap true `65%` ANSI matrix** (`47` Row `1–4` printable keys + `1` Spacebar = `48` unshifted inputs; `[~` `` ` `` `]` at Row 1 Col 1; dedicated `Escape`; `7` nav/arrow keys; unified D7 planning).
5. **Downstream Gate Dependencies (`B1-C06`):** `CUR-03` must be decided before `M4-PO-01` target chords (`physicalKeyId`, `layoutId`), `M4-PO-05` symbol allowlists (`CUR-VAL-10`), and `M4-PO-04` Grand Capstone passage coverage (`MOD4_LES32`) can be finalized. Across `M4-PO-01` / `M4-PO-05`, **`Model M1`** (`chordRole == CHARACTER` filter) is conditionally established, whereas **`Model M2` compatibility with `Alt A` and `Alt B` remains NOT ESTABLISHED / DEFERRED**.

---

## 2. Scope and Governance Confirmation

### 2.1 Read-Only Audit Scope
- **No implementation, no schema edits, no JSON edits, no builds/tests/migrations, and no Git mutations occurred.**
- **Only created file:** This read-only clarification report at `docs/governance/STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`. All pre-existing working-tree modifications (`52` `' M'`) and untracked files (`83` `'??'`) remain untouched.

### 2.2 Unchanged Governance Register (`[Verified Repository Fact]`)

| Governance Item | Preserved Authoritative Status |
|---|---|
| `REV-01` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `REV-02` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `REV-03` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Step 1` | **NOT ACCEPTED** |
| `Stage 2.5.3 Step 2` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Steps 3–4` | **NOT AUTHORIZED** *(consistent with baseline)* |
| `M4-PO-01` through `M4-PO-08` | **PENDING PO APPROVAL** |
| `CUR-01` through `CUR-08` | **PENDING PO REVIEW** |
| `PO-253-02` | **DESIGN AND TECHNICAL PLANNING ONLY** |

---

## 3. Provisional Batch 1 Selection Register

| Decision ID | Provisional Selection *(NOT Final Approval)* | Key Constraints & Open Companion Choice |
|---|---|---|
| **`M4-PO-02`** | **Option C *(Provisional)*** | `stages[1..5]` + non-blank fallback `practiceText` + `MOD1–3` compatibility + atomic `V3` lesson persistence + **`0` `V5` DDL**. Conditional on mandatory Step 2 frontend orchestration & `resetSession()` / snapshot fixes (`B1-C01`–`B1-C03`). |
| **`M4-PO-02` Early Exit** | **Yes *(Provisional)*** | Discard incomplete stage work (and ephemeral in-memory stage accumulator for unfinished lessons) upon confirmed early exit before Stage 5 completes (`B1-C02`). |
| **`M4-PO-03`** | **Option C *(Provisional)*** | `layoutId: "en-US-ANSI-65"` + explicit symbol scope + mandatory D2 `5`-color palette (`Mint #A7F3D0`, `Cream #FEF08A`, `Rose #FECDD3`, `Lavender #C4B5FD`, `Slate #E2E8F0` per `PO-253-02-D04`) + non-color cues. Cannot resolve physical keycap set without `CUR-03` (`B1-C04`). |
| **`CUR-03`** | **`Undecided`** | **Open PO Choice (`0` pre-selection):** **`Bundle 1`** (compact matrix, remove `#`/`>` from `MOD4_LES30`, defer `#`, `>`, `\`, `\|`, `` ` ``, `~` to Developer Mode) vs **`Bundle 2`** (fuller 65% ANSI matrix, retain `#`/`>` & teach additional symbols in Module 4, plan unified `D7` harmonization separately). **`C2-Teach + C3-Compact-Esc` is strictly invalid (`BLK-01`).** |

---

## 4. `B1-C01`: XP Aggregation Across Five Stages

### 4.1 End-to-End Data-Flow Verification (`[Verified Repository Fact]` vs. `[Engineering Assumption]`)

```text
Stage 1..5 typing (NOT IMPLEMENTED in LearningMode yet)
  └─> Planned FE stage aggregation (useLearningStore, NOT BUILT)
        └─> Completion DTO (LessonCompletionRequest @ /api/v1/learning/lessons/{id}/complete)
              └─> Backend Bean Validation + Service Validation (LearningController -> LearningService)
                    └─> XP + Quality Gate + Ledger + Daily Goal (LearningService + GamificationService)
                          └─> SQLite Atomic V3 + V2 Persistence
```

#### Layer-by-Layer Audit Against Repository Code

| Stage of Pipeline | File / Symbol / Lines | Verified Current Behavior (`[Verified Repository Fact]`) | Required Under `M4-PO-02 Option C` & Gap (`[Engineering Assumption]` / `[Technical Recommendation]`) |
|---|---|---|---|
| **1. Lesson Catalog (`GET`)** | `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33` | Scalar `practiceText` (`15`-arg `LessonDefinition`, `26`-arg `LessonDetailResponse`); **no `stages[]` field exists yet**. | Append `@Nullable List<StageDefinition> stages` (`1..5`) while keeping `practiceText` & `15`/`26`-arg constructors (`MOD1–3` safe). |
| **2. Frontend Stage Engine & Orchestrator** | [LearningMode.tsx#L1-L112](../../desktop/src/pages/LearningMode.tsx#L1-L112), `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L65-L75`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L509-L578`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L629-L663`, `desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L82`, `desktop/src/features/typing-engine/core/telemetryCollector.ts#L17-L139` | `desktop/src/features/learning/` **DOES NOT EXIST**; `desktop/src/services/api/learningService.ts` **DOES NOT EXIST**. Single-run `useTypingEngineStore` resets `clock` (`#L557`), `telemetryCollector` (`#L558`), `metrics` (`#L571`), and `rawIkis` (`#L573`) inside `resetSession()`. `completeSession()` (`#L531`) rounds `elapsedSeconds` (`roundToOneDecimal`), and `metricCalculator` (`#L46,L66,L81`) rounds `grossWpm`, `netWpm`, `accuracy` to `1` decimal per call. | **Mandatory Condition:** Implement `useLearningStore` + `learningService.ts` in Step 2. Snapshot **raw unrounded integers** (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`), **exact active milliseconds (`ms`)**, `rawIkis[]`, and per-stage `KeyTelemetrySummary[]` (`+ overflow/distinct count`) at each completed stage boundary `1..4` *before* resetting `useTypingEngineStore` for stage `k+1`. At Stage 5 end, sum raw counts & total active `ms` across all 5 stages, invoke `calculateMetrics` / `calculateConsistencyFromIkis` **once**, merge `KeyTelemetrySummary[]` across stages (`<=100` unique normalized keys), and build one deterministic `passage` (`<=10,000` ch). |
| **3. Completion DTO (`POST`)** | `backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java#L50-L60`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L13-L56` | `@Valid` accepts `sessionId`, `grossWpm` (`>=0`), `netWpm` (`>=0`), `accuracy` (`0..100`), `totalErrors` (`>=0`), `rawCharacters` (`>=0`), `correctCharacters` (`>=0`), `durationSeconds` (`>0.0`), `passage` (`@Size(max=10000)` `#L39`), `keyTelemetry` (`@Size(max=100)` `#L43`), `telemetryOverflow`. | **DTO already supports 5-stage aggregated submission with ZERO DTO breaking changes**, provided concatenated Stage `1..5` `passage` stays `<= 10,000` chars (`#L39`) and merged telemetry keys stay `<= 100` (`#L43` / `telemetryOverflow`). *(No `DTO` edit required for completion metrics itself.)* |
| **4. Backend Validation** | `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L236-L278`, `backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L24-L87` | Validates UUID `#L239`, `correctCharacters <= rawCharacters` `#L240`, idempotency/conflict `#L248-259`, `progress.isUnlocked()` `#L262-265`, stars `#L268`, capstone `#L269-272`, telemetry entries `#L276-278`. **Backend DOES NOT verify `correctCharacters`, `durationSeconds`, or `accuracy` against `grossWpm`/`netWpm` or `passage` length (`1..5` stages)** — it trusts client-computed aggregated totals within validation bounds! | **Gap Noted:** Backend does not verify that all 5 stages were completed (only `useLearningStore` guarantees that before invoking `POST`). Keep `CUR-07A` / `#9 Excluded` remediation excluded from aggregated counts if chosen. |
| **5. XP & Quality Gate** | `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49-L56`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L280-L388`, `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L68-L133`, `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L220-L300` | Evaluates **1 attempt** on submitted `request`: Quality Gate (`durationSeconds >= 30.0 && correctCharacters / 5.0 >= 20.0`), `calculateBaseXp(correctCharacters, durationSeconds)`, `getAccuracyMultiplier(accuracy)`, `applyDiminishingReturns(adjustedBaseXp, attemptNumberToday)` (`1–3=100%`, `4–5=50%`, `6+=0`), one-time ledger milestones (`+25`, `+15`, `+150`), daily goal (`>=1200s` `+150` across all `typing_sessions`), and streak (`#L384-L386`). | Works cleanly **with ZERO changes to `GamificationService` or unrelated modules**. |
| **6. Persistence (`V3` + `V2`)** | `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L306-L440`, `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L7-L59` | Saves 1 `typing_sessions` row (`SESSION_MODE_LEARNING`, `passage` SQLite `TEXT`), `key_telemetry` rows, `user_reward_ledger`, `user_gamification`, 1 `lesson_attempts` row, and `learning_progress` updates inside 1 `@Transactional` boundary. | Zero `V5` DDL required. |

### 4.2 Direct Answers to `B1-C01` Questions `1–6`
1. **Is active duration aggregated across all 5 stages?** **No — NOT YET (`NOT IMPLEMENTED` in frontend)** because `useLearningStore` does not exist yet and `useTypingEngineStore.resetSession()` (`#L557`) resets `clock`. It WILL aggregate cleanly ONLY when Step 2 `useLearningStore` sums raw active `ms` across Stages `1..5` (excluding pause intervals and any excluded Stage 4 `#9` remediation).
2. **Are `correctCharacters` aggregated across all 5 stages?** **No — NOT YET (`NOT IMPLEMENTED` in frontend)** for the same reason (`#L571` resets `metrics.correctStrokes`). When `useLearningStore` sums raw integer `correctStrokes` across Stages `1..5`, `LessonCompletionRequest.correctCharacters` holds the exact sum.
3. **Does completion payload contain correct aggregated values?** Currently no Learning submission service or store exists. Under `M4-PO-02 Option C`, naive Stage-5-only submission would send ONLY Stage 5's counts (~`60s`); Stage `1..5` raw summation inside `useLearningStore` + single `metricCalculator` pass is **mandatory** so `grossWpm`, `netWpm`, `accuracy`, `totalErrors`, `rawCharacters`, `correctCharacters`, `durationSeconds`, and merged `keyTelemetry` reflect all 5 stages accurately.
4. **Does backend apply `30s` and `20 WPM` gates to aggregated attempt?** **[Clarification — Verified Repository Fact]:** `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L52-L53`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L291` applies **`durationSeconds >= 30.0` AND `correctCharacters / 5.0 >= 20.0`** — that `20.0` threshold is **20 words typed (`100` correct characters)**, **NOT a `20 WPM` speed gate**. (Speed targets such as `20.0 WPM` in Module 1 or `50.0 WPM` in Module 4 only affect `2★/3★` and `capstonePassed` in `evaluateStars()`, `#L479-L490`.) Once `useLearningStore` sums all 5 stages into `durationSeconds` and `correctCharacters`, both the Quality Gate (`30.0s` & `20.0` words) and XP formulas evaluate on the aggregated 5-stage totals!
   - **Important Warning (`Do NOT assume 5 stages automatically guarantee XP`):** A learner could still fail the `30.0s` OR `100`-correct-char gate if Stages `1–5` are authored too short or typed extremely fast (`>120+ WPM` across tiny drills totaling `< 30.0s`, e.g., if Stages `1–5` summed to `<150`–`250` chars, or if accuracy < 20 words correct)! Stage content length and/or timed Stage 5 (`60s` regular / Capstone exam) ensures total `durationSeconds >= 30.0 && correctCharacters >= 100`.
5. **Do accuracy multipliers & daily per-lesson attempt factors remain correct?** **Yes (`[Verified Repository Fact]`).** `GamificationService.getAccuracyMultiplier` (`#L90-L102`) evaluates submitted aggregated accuracy (`1.50x` / `1.20x` / `1.00x` / `0.75x` / `0.50x`), and `lessonAttemptRepository.countByUserIdAndLessonIdAndLocalPracticeDate` (`#L283-L287`) counts **1 attempt per atomic 5-stage lesson completion** (so completing 5 stages counts as `Attempt #1`, preserving Attempts `1–3` at `100%`, `4–5` at `50%`, `6+` at `0` Base XP without penalizing intra-lesson stages). *(Note: Open `CUR-06 R1` vs `R2` regarding unrounded vs 1-decimal `HALF_UP` accuracy comparison at `#L90-L102` and `#L479-L490` remains pending PO decision.)*
6. **Can existing XP & reward ledger process Option C without modifying unrelated modules?** **Yes.** `GamificationService`, `DashboardService` (`DEFAULT_DAILY_GOAL_MINUTES`), `UserRewardLedgerRepository`, and `TypingSessionEntity` require **zero edits** for XP/ledger processing under Option C (subject to pending `CUR-06A/B` & `R1/R2` PO selections).

### 4.3 Exact Required Components/Changes for Option C Aggregation (`Not Implemented Yet`)
- **Backend (`Catalog/DTO` additive):** `CurriculumCatalog.StageDefinition` + `@Nullable stages`, `LessonDetailResponse` `@Nullable stages`, `CurriculumRegistry` `passage`/`stages` validation (`CUR-VAL-01..04`). *(Zero changes to `LessonCompletionRequest` fields if `passage <= 10,000` ch and `keyTelemetry <= 100`, though keep `LessonDefinition`/`LessonDetailResponse` overloads intact.)*
- **Frontend (`Required New Module + Fixes`):**
  1. New `desktop/src/services/api/learningService.ts` + TypeScript DTO types.
  2. New `desktop/src/features/learning/store/useLearningStore.ts` orchestrating Stages `1..5`, enforcing completion of all 5 stages before `POST`, snapshotting raw integers (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`), exact `ms`, `rawIkis[]`, and `KeyTelemetrySummary[]` per stage, serializing deterministic `passage <= 10,000` ch, computing final aggregated metrics ONCE via `metricCalculator`, and submitting one `POST /api/v1/learning/lessons/{lessonId}/complete`.
  3. Fix `useTypingEngineStore.ts#L553,L560,#L567-L577` (`resetSession()` restoring `basePassage` into `targetText` & `characterNodes`).

---

## 5. `B1-C02`: Early Exit and Telemetry Retention

### 5.1 Verification of Current Store Reset/Abort/Pause Behavior (`[Verified Repository Fact]`)
- `typingStateMachine.ts#L25-L32` defines valid states: `IDLE`, `COUNTDOWN`, `RUNNING`, `PAUSED`, `COMPLETED`, `ABORTED` (`ABORT` and `RESET` allowed from `COUNTDOWN`, `RUNNING`, `PAUSED`; `COMPLETED` & `ABORTED` transition to `IDLE` only via `RESET`).
- `useTypingEngineStore.ts#L473-L492`: `pauseSession()` pauses `MonotonicClock` (`#L479`), preserves all `metrics`, `characters`, `cursorIndex`, `rawIkis`, and `telemetryCollector` state; `resumeSession()` resumes `clock` (`#L489`) and resets telemetry timing anchor (`#L490`) so pause gaps do not inflate key latency.
- `useTypingEngineStore.ts#L542-L550`: `abortSession()` stops `clock.reset()` (`#L548`) and sets `engineState: 'ABORTED'` without sending any HTTP request.
- `useTypingEngineStore.ts#L552-L578`: `resetSession()` calls `clock.reset()` (`#L557`) and **`telemetryCollector.reset()` (`#L558`)**, zeroing `metrics` (`#L571`) and `rawIkis` (`#L573`) — **AND contains TWO verified defects (`BLK-04`/`AUD-NEW-02`)**: `#L553,L560` read mutated `targetText` (`#L339` continuation loop) instead of `basePassage` (`#L126`), and `#L567-L577` omit `targetText: basePassage` in `set({...})`.

### 5.2 Precise Definition of *"Discard Incomplete Stage Work on Confirmed Early Exit"* (`B1-C02 Questions 1–8`)
Because `M4-PO-02 Option C` persists atomically **per completed lesson** (`V3`, zero partial-stage DB tables):
1. **Completed stages (`1..k-1`) on Confirmed Early Exit:** All completed-stage snapshots (`1..k-1`) held ephemerally in planned `useLearningStore` are **discarded cleanly from memory** when the user confirms exiting the lesson before Stage 5 completes. (`0` partial rows written to SQLite.)
2. **Currently incomplete stage (`Stage k`) on Confirmed Early Exit:** Active engine state in `useTypingEngineStore` (`clock`, `metrics`, `characters`, `telemetryCollector`) is aborted/reset and **discarded cleanly**.
3. **Are raw stroke counts from completed stages retained across Confirmed Early Exit?** **No** (discarded on exit; note they ARE retained **in-session** during ordinary Pause/Resume and across a single-Stage `F5` Reset under `M4-PO-07 Option A` `#10`!).
4. **Is active duration from completed stages retained across Confirmed Early Exit?** **No** — neither in `useLearningStore` nor in `typing_sessions` / `dailyGoal` (`LEARNING_BASE_XP` and `completedSecondsToday` only reflect persisted `typing_sessions` written when a full 5-stage lesson completes!).
5. **Are completed-stage `KeyTelemetrySummary` snapshots retained across Confirmed Early Exit?** **No** (not persisted in `key_telemetry`; discarded cleanly with `useLearningStore` session state). *(In-session prior to exit, they MUST be retained across Stage `k` reset `#10` until Stage 5 finishes or user exits.)*
6. **Does the incomplete stage contribute any data to persisted lesson completion?** **Zero (`0`) bytes** — no HTTP `POST` is fired on early exit.
7. **Does the attempt remain incomplete?** **Yes** (`learning_progress` and `lesson_attempts` remain unchanged at their prior persisted values — zero `total_attempts` increment, zero `is_completed` flip, zero daily diminishing-returns penalty consumed!).
8. **Does the next attempt start with a clean five-stage sequence?** **Yes:** entering the lesson again initializes Stage `1` of `5` with empty `Stages 1..k-1` snapshots, fresh `MonotonicClock`, empty `TelemetryCollector`, and clean `basePassage`.

### 5.3 Five-Scenario State-Transition Table (`[Verified Repository Fact]` + `[Engineering Assumption]` for Planned `useLearningStore`)

| Scenario | Engine State & `useTypingEngineStore` Effect | Completed Stages (`1..k-1`) In-Memory Accumulator (Raw Strokes, `ms`, `KeyTelemetrySummary[]`) | Current Incomplete Stage (`k`) Work | Backend HTTP & SQLite (`V3`/`V2`) Impact | Next Entry / Stage State |
|---|---|---|---|---|---|
| **1. Confirmed Early Exit** (during `Stage k <= 5` before finish) | `abortSession()` / `resetSession()` (`#L542,L552`) | **Discarded** cleanly when leaving `SCR-303` -> `SCR-301` | **Discarded** (`telemetryCollector.reset()`, `clock.reset()`) | **None (`0` HTTP calls).** Prior `learning_progress`, `lesson_attempts`, daily counter, XP, & daily goal untouched. | Starts clean at **Stage `1` of `5`** (`0` leftover strokes/telemetry). |
| **2. Ordinary Pause & Resume** (`Esc` -> Pause Modal -> Resume) | `RUNNING -> PAUSED -> RUNNING` (`#L473-L492`); `clock.pause()`/`resume()`; `resetTimingAnchor()` (`#L490`) | **Retained 100%** | **Retained 100%** (pause interval excluded from active duration & capped on key IKI) | **None** | Continues seamlessly at exact Stage `k` cursor after `3s` countdown (`STATES#L73-80`). |
| **3. Restart of a Single Stage** *(conditional on `M4-PO-07 Option A`)* | `resetSession()` (`#L552-578`; **MUST fix `#L553,L560,#L567-577` `basePassage` defect!**) -> `IDLE` | **Retained 100%** (`Mandatory Invariant #10`: raw counts, `ms`, `KeyTelemetrySummary[]`, `F1`, `F2` untouched by `#L558` reset!) | **Discarded / Reset** to Stage `k` original `basePassage` | **None** | Restarts at **Stage `k` char `0`** (`Stages 1..k-1` intact). |
| **4. Full-Lesson Reset** (`Shift+F5` / `Restart Lesson` / `M4-PO-07 Option B` — **`[SUPERSEDED by Addendum §4.2]`**: Full-Lesson Reset is `Shift+F5` under `M4-PO-07 Option A + #4`, NOT `Option B`, which is immediate unguarded Pause Modal restart) | `resetSession()` -> `IDLE`, re-init Stage 1 `basePassage` | **Cleared** (`#10` Stages `1..k-1` preservation does **NOT** apply to Full-Lesson Reset) | **Discarded / Reset** | **None** (`0` HTTP calls; no attempt logged) | Restarts clean at **Stage `1` of `5` char `0`** (keeps `F1`/`F2` UI toggles in-screen). |
| **5. Successful Lesson Completion** (Stage 5 completes -> HTTP `201/200`) | Stage 5 `completeSession()` -> Stage 5 merged into accumulator -> atomic `POST` | **Merged once** (`1..5`) into `LessonCompletionRequest` (`calculateMetrics` once) -> cleared on exit | Included (Stage 5 completed) | **1 atomic transaction:** writes `typing_sessions`, `key_telemetry`, `lesson_attempts`, `learning_progress`, `user_reward_ledger`, `user_gamification`. | Transition to Scorecard (`SCR-303`/`SCR-304`); unlocks next lesson/module if `isPassed`. |

---

## 6. `B1-C03`: Atomic Persistence and Interrupted Completion

### 6.1 Persistence, Failure-Window & Idempotency Analysis (`[Verified Repository Fact]`)
1. **Are all 5 stages persisted as one logical completion?** **Yes**, under `@Transactional LearningService.completeLesson` (`#L236-L474`), inserting one `typing_sessions` row, batch `key_telemetry` rows, `user_reward_ledger` awards, `user_gamification` totals, one `lesson_attempts` row, and `learning_progress` flags atomically.
2. **Can partial stage data accidentally be recorded as a completed lesson?** **Critical Gap (`Verified Repository Fact`):** LearningService.completeLesson#L237-L278 (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L237-L278`) does **not** verify whether `passage` or `correctCharacters` covers Stages `1..5` (it checks only `durationSeconds > 0`, `accuracy in [0,100]`, `correctCharacters <= rawCharacters`, and lesson unlock). Therefore, **preventing partial-stage submission relies on planned `useLearningStore` gating `POST .../complete` strictly behind Stage 5 completion**.
3. **What happens if app closes during Stage `1..4` or mid-Stage 5?** Zero DB rows written; incomplete in-memory stages vanish (`#L542` / OS teardown); `V3` progress remains valid and clean; next launch starts cleanly at Stage 1 of 5.
4. **What happens if app closes AFTER final Stage 5 typing finishes BEFORE backend persistence completes?**
   - **Window A (Crash before `POST` leaves frontend OR before SQLite `COMMIT`):** Rollback / zero commit in SQLite; because `desktop/src/services/api/apiClient.ts#L5`, `desktop/src/services/api/apiClient.ts#L35-L106` has **no durable local outbox and `0` automatic retries** (`8000ms` timeout), **that completed 5-stage run is lost** unless optional client pending-submission staging is added.
   - **Window B (SQLite commits `201` on `127.0.0.1`, UI crashes/timeouts before showing Scorecard):** Data IS safely persisted atomically in SQLite (`typing_sessions`, `lesson_attempts`, `learning_progress`, `user_reward_ledger`). If the client retained `sessionId` and payload and retries, `LearningService#L248-L255` hits idempotent replay (`200 OK`, `idempotentReplay: true`).
5. **Can retries create duplicate attempts, duplicate XP, or duplicate rewards?**
   - **Same `sessionId` + Identical Payload:** **No duplicates (`Verified Repository Fact`).**
     - `lessonAttemptRepository.findBySessionId(sessionId)` (`#L248`) short-circuits into `buildReplayResponse` (`#L561-L632`) — **`0` new rows inserted**, **`0` `total_attempts` bump**, **`0` ledger/XP grants**, **`200 OK` returned**.
     - Furthermore, `uq_lesson_attempts_session` (`backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L52`) and `user_reward_ledger` unique `rewardEventId` (`SESSION_<sessionId>`, `LESSON_FIRST_PASS_<user>_<lesson>`, `LESSON_3STAR_<user>_<lesson>`, `MODULE_MASTERY_<user>_<module>`, `DAILY_GOAL_<user>_<date>`) prevent duplicate persistence at DB constraint level.
   - **Same `sessionId` + Mutated Payload:** Fails closed cleanly with **`409 ConflictException`** (`#L251-L252`).
   - **Different `sessionId` for Same Completion (e.g., naive retry re-generating `crypto.randomUUID()`):** **RISK!** Generates a second distinct `lesson_attempts` row and awards duplicate `diminishedBaseXp` (milestone `+25/+15/+150` bonuses still stay safe in `user_reward_ledger`, but attempt count & base XP double!). Hence `sessionId` **must be generated once per completed lesson attempt** and reused across retries.
6. **Are existing idempotency mechanisms sufficient?** **Backend idempotency is sufficient for byte-identical retries using the same `sessionId` (`#L248-L255, L538-L559`), EXCEPT observe two nuances:**
   - (`a`) `LearningService#L307-L322` calls the 14-arg `TypingSessionEntity` constructor, leaving `V4` SHA-256 `payload_fingerprint` columns `NULL`; instead, Learning Mode achieves full field-by-field + telemetry-row replay verification via `isAttemptPayloadIdentical` (`#L538-L559`). *(Note: `Double.compare` at `#L540-546` requires client JSON floats/rounding & telemetry arrays to serialize deterministically on retry!)*
   - (`b`) `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L548-L553` skips passage comparison ONLY when `request.passage()` is null/blank; passing deterministic Stage `1..5` concatenated text (`<= 10,000` ch) makes `#L550` verify byte equality cleanly. Also if `telemetryOverflow = true`, `backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L97-L102` safely compares empty telemetry.
7. **Do SQLite transactions & API contracts support Option C without `V5` DDL?** **Yes (`Verified Repository Fact`).** [application.yml#L8-L15](../../backend/src/main/resources/application.yml#L8-L15) configures HikariCP `maximum-pool-size: 1`, `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;` — preventing write-lock contention during single-attempt lesson commits (`API_CONTRACT.md#L966-967` explicitly confirms per-lesson atomic persistence on `V3`).

### 6.2 Classification of Persistence & Submission Changes
- **Required for Correctness *(Mandatory Step 2 Items)*:**
  1. Planned `useLearningStore` must gate `POST /api/v1/learning/lessons/{id}/complete` strictly behind completion of all `5` stages (`no` partial stage submission).
  2. Generate one `sessionId` UUID (`UUIDv4`) upon Stage 5 finish BEFORE network transmission and reuse the **exact same `sessionId` and serialized DTO payload** across any manual retry (`preventing duplicate attempts / 409`).
  3. Keep deterministic Stage `1..5` `passage <= 10,000` chars (`LessonCompletionRequest#L39`) and merged telemetry `<= 100` unique normalized keys (or `telemetryOverflow: true` per `KeyTelemetrySupport#L67`).
  4. Fix `resetSession()` (`#L553,L560,#L567-L577`) + inter-stage raw/`KeyTelemetrySummary[]` snapshots.
- **Recommended Hardening *(Not Blocking Correctness, High Reliability Value)*:**
  1. Persist pending Stage 5 completion payload (`{ lessonId, sessionId, requestDto }`) to safe local storage/recovery queue on finish (clear upon `201/200`) with bounded retry UI (`Agents §12: Do not silently discard user progress after an error`) — avoiding data loss in Window A without altering backend DB.
  2. Add server-side unit/integration coverage in `LearningServiceTest` simulating a long 5-stage `LessonCompletionRequest` (`>60s`, `~1,000–3,000` ch, multi-key telemetry, replay `200`, altered `409`).
- **Not Required:**
  1. **`V5` Flyway DDL migration** (when paired with `M4-PO-06 Cap-Option B`).
  2. Rewriting `GamificationService`, `LearningService.completeLesson` transaction/ledger logic, or `V4` fingerprinting on `LEARNING_MODE` rows.

---

## 7. `B1-C04`: `en-US-ANSI-65` Physical Keyboard Inventory

### 7.1 `layoutId` Non-Inference Warning (`[Verified Repository Fact]`)
- `layoutId: "en-US-ANSI-65"` **does NOT exist anywhere in executable Java or TypeScript code today** (`NOT VERIFIED` until defined via `M4-PO-03` + `CUR-03`).
- Inspecting the codebase reveals **`VirtualKeyboard.tsx#L139`** claims `"65% Mechanical US-QWERTY"` on a **`60`-keycap matrix** lacking nav/arrows and `` ` ``/`~`, whereas **`D7_ASSET_REQUIREMENTS.md#L22,L34-L40`** defines `"65% ANSI US QWERTY"` as a **`67`-keycap matrix** adding `Del, PgUp, PgDn, Arrows` and ``[~`]`` **while omitting `Escape`**, and no SVG/asset directory (`desktop/src/assets`) exists!
- **Conclusion:** One **cannot** infer a single key inventory from `"en-US-ANSI-65"` alone. Both candidate matrices (`Bundle 1` Compact vs `Bundle 2` True 65%) plus existing `VirtualKeyboard.tsx` are detailed row-by-row below.

### 7.2 Complete Physical Key Inventory & Row/Column Mapping (`[Verified Repository Fact]` vs. Proposed Candidates)

#### Part A — Category Totals Comparison
| Inventory Metric | Current `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93` | Current `design/D2-design-system/TYPING_COMPONENTS.md#L13-L20` | Proposed `CUR-03 Bundle 1` *(Compact Matrix)* | Dev Mode Spec [D7#L34-L40](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) | Proposed `CUR-03 Bundle 2` *(True `65%` + Dedicated `Escape`)* |
|---|---|---|---|---|---|
| **Total Physical Keycaps** | **`60`** (`14+14+13+12+7`) | **`60`** (`14+14+13+12+7`) | **`60`** (`14+14+13+12+7`) | **`67`** (`15+15+14+13+10`) | **`68`** (`67` D7 keys + `1` dedicated `Escape`, or `67` + header/top `Esc`) |
| **Row `1–4` Printable Keys** | **`46`** (`12+13+11+10`; `0` `` ` ``/`~`) | **`46`** (`12+13+11+10`; `0` `` ` ``/`~`) | **`46`** (`44` Mod 4 taught excl. `\`, or `46` physical incl. `\`) | **`47`** (`13+13+11+10`; includes `[~`]`) | **`47`** (`13+13+11+10`; includes `[~`]`) |
| **Spacebar (`Row 5`)** | **`1`** (unified `'t'`) | **`1`** (`Left/Right half` text `#L60-63`) | **`1`** (`CUR-02` `Alt A` vs `Alt B`) | **`1`** (`'Thumbs'`) | **`1`** (`CUR-02` `Alt A` vs `Alt B`) |
| **Unshifted Printable Inputs** | **`47`** (`46 + 1`) | **`47`** (`46 + 1`) | **`47`** (`46 + 1`) | **`48`** (`47 + 1`) | **`48`** (`47 + 1`) |
| **Shifted+Unshifted ASCII (`excl. Space`)** | `92` (`+ Space = 93`) | `92` (`+ Space = 93`) | `92` (`+ Space = 93` max hardware; Mod 4 subset) | `94` (`+ Space = 95`) | `94` (`+ Space = 95`) |
| **Modifier Keys (`Row 4–5`)** | **`8`** (`2×Shift, 2×Ctrl, 2×Alt, Win, Fn`) | **`8`** | **`8`** (`ShiftLeft/ShiftRight` distinct!) | **`8`** | **`8`** (`ShiftLeft/ShiftRight` distinct!) |
| **Non-Printable Controls** | **`5`** (`Escape` Col 1, `Tab`, `Bksp`, `Caps`, `Enter`) | **`5`** (`ESC` Col 1, `Tab`, `Bksp`, `Caps`, `Enter`) | **`5`** (`Escape` at Row 1 Col 1) | **`4`** (`Tab`, `Bksp`, `Caps`, `Enter`; **omits `Escape`**) | **`5`** (`Tab`, `Bksp`, `Caps`, `Enter`, + **dedicated `Escape`** outside Row 1 Col 1) |
| **Navigation / Arrow Keys** | **`0`** | **`0`** | **`0`** | **`7`** (`Del, PgUp, PgDn, ↑, ←, ↓, →`) | **`7`** (`Del, PgUp, PgDn, ↑, ←, ↓, →`) |
| **Function Keys (`F1–F12`)** | **`0`** | **`0`** | **`0`** | **`0`** | **`0`** *(unless `Escape` placed in dedicated utility slot)* |

#### Part B — Exact Row-by-Row Keycap & `KeyboardEvent.code` Physical Mapping

| Row | Cols | Current `VirtualKeyboard.tsx#L17-L93` (`key` / `finger`) | Proposed `en-US-ANSI-65` Physical Key IDs (`KeyboardEvent.code`) & Shift Legends *(Bundle 1 vs Bundle 2 Diff Marked)* |
|---|---|---|---|
| **Row 1** | **Col 1** | `{ key: 'Escape', label: 'Esc', finger: 'lp' }` (`#L20`) | **Bundle 1 (`C3-Compact-Esc`):** `"Escape"` (non-printable; `0` `` ` ``/`~`).<br>**Bundle 2 (`C3-Full65` / `D7`):** **`"Backquote"`** (`` ` `` unshifted / `~` shifted; Left Pinky) — **`Escape` moved outside Row 1 Col 1!** |
| **Row 1** | **Cols 2–11** | `'1'..'0'` (`10` digits; fingers `lp..rp`) | `"Digit1"`..`"Digit0"` (`1/!, 2/@, 3/#, 4/$, 5/%, 6/^, 7/&, 8/*, 9/(, 0/)`) |
| **Row 1** | **Cols 12–13** | `'-'`, `'='` (`rp`) | `"Minus"` (`-/_`), `"Equal"` (`=/+`) |
| **Row 1** | **Col 14** | `'Backspace'` (`rp`) | `"Backspace"` (`1` control) |
| **Row 1** | **Col 15 (Nav)** | *Absent* | **Bundle 1:** Absent. **Bundle 2 (`D7#L35`):** **`"Delete"`** (`Del`, nav; + dedicated `"Escape"` key/slot in `Full65` layout) |
| **Row 2** | **Col 1** | `'Tab'` (`lp`) | `"Tab"` (`1` control) |
| **Row 2** | **Cols 2–13** | `'q'..'p'`, `'['`, `']'` (`12` printable) | `"KeyQ"`..`"KeyP"` (`Q..P`), `"BracketLeft"` (`[/{`), `"BracketRight"` (`]/}`) |
| **Row 2** | **Col 14** | `'\\'` (`rp`, `#L50`) | `"Backslash"` (`\/\|`; physical keycap exists in both bundles; **Module 4 drills use it ONLY in Bundle 2 (`C2-Teach`)**) |
| **Row 2** | **Col 15 (Nav)** | *Absent* | **Bundle 1:** Absent. **Bundle 2 (`D7#L36`):** **`"PageUp"`** (`PgUp`, nav) |
| **Row 3** | **Col 1** | `'CapsLock'` (`lp`) | `"CapsLock"` (`1` control) |
| **Row 3** | **Cols 2–12** | `'a'..'l'`, `';'`, `"'"` (`11` printable) | `"KeyA"`..`"KeyL"` (`A..L`), `"Semicolon"` (`;/:`), `"Quote"` (`'/"`) |
| **Row 3** | **Col 13** | `'Enter'` (`rp`) | `"Enter"` (`1` control) |
| **Row 3** | **Col 14 (Nav)** | *Absent* | **Bundle 1:** Absent. **Bundle 2 (`D7#L37`):** **`"PageDown"`** (`PgDn`, nav) |
| **Row 4** | **Col 1** | `'Shift'` (`lp`, `#L70` — **duplicate `.key`**) | **`"ShiftLeft"`** (`1` modifier; Left Pinky `Lavender #C4B5FD` — **must split from Right Shift!**) |
| **Row 4** | **Cols 2–11** | `'z'..'m'`, `','`, `'.'`, `'/'` (`10` printable) | `"KeyZ"`..`"KeyM"` (`Z..M`), `"Comma"` (`,/<`), `"Period"` (`./ >`), `"Slash"` (`//?`) |
| **Row 4** | **Col 12** | `'Shift'` (`rp`, `#L81` — **duplicate `.key`**) | **`"ShiftRight"`** (`1` modifier; Right Pinky `Lavender #C4B5FD`) |
| **Row 4** | **Col 13 (Nav)** | *Absent* | **Bundle 1:** Absent. **Bundle 2 (`D7#L38`):** **`"ArrowUp"`** (`▲`, nav) |
| **Row 5** | **Cols 1–3** | `'Control'` (`lp`), `'Meta'` (`lp`), `'Alt'` (`lp`) | `"ControlLeft"`, `"MetaLeft"`, `"AltLeft"` (`3` modifiers) |
| **Row 5** | **Col 4** | `' '` (`'Spacebar'`, `'t'`, `#L88`) | **`"Space"` / `"Spacebar"`** (`' '`; Slate `#E2E8F0`; single `'t'`/`"Thumbs"` under **`Alt B`** OR Left/Right halves under **`Alt A`** — pending `CUR-02`) |
| **Row 5** | **Cols 5–7** | `'Alt'` (`rp`), `'Fn'` (`rp`), `'Control'` (`rp`) | `"AltRight"`, `"Fn"` (`hardware layer / non-JS code`), `"ControlRight"` (`3` modifiers) |
| **Row 5** | **Cols 8–10 (Nav)** | *Absent* | **Bundle 1:** Absent. **Bundle 2 (`D7#L39`):** **`"ArrowLeft"`, `"ArrowDown"`, `"ArrowRight"`** (`◀ ▼ ▶`, `3` nav) |

### 7.3 Physical ID & Five-Color Compatibility Verdict (`B1-C04`)
- **Current `VirtualKeyboard.tsx` Physical ID Gap (`[Verified Repository Fact]`):** `KeyDef#L10-L15` uses `.key` (`'Shift'`, `'Control'`, `'Alt'` duplicated on both hands) and `.toLowerCase()` (`#L129,L159`), so it **cannot** target `ShiftLeft` vs `ShiftRight` or shifted glyphs (`?`, `"`, `(`, `+`, `&`) until upgraded with physical `physicalKeyId` / `KeyboardEvent.code` mapping in Step 2.
- **Five-Color Palette Compatibility (`[Verified Repository Fact]`):** Yes — **100% compatible with `PO-253-02-D04`**, **provided** `VirtualKeyboard.tsx#L96-L106`'s 9 Tailwind tints (`rose, orange, amber, emerald, blue, teal, cyan, indigo, purple`) are replaced with D2's 5 semantic zones (`Mint`, `Cream`, `Rose`, `Lavender`, `Slate` from `COLOR_TOKENS#L77-L82`) + non-color cues (`F`/`J` homing bars `#L33`, text badges, reach arcs), and Learning Mode does **NOT** import `D7#L43-L53`'s Coral/Purple-`Thumbs` colors (`PO-253-02#L140-L141`). *(Asset creation / CSS changes remain **NOT AUTHORIZED**.)*

---

## 8. `B1-C05`: `CUR-03` Bundle 1 vs. Bundle 2 Comparison *(Lesson-Level)*

*(Zero PO bundle is selected or preferred automatically; `lessons-v1.json` remains untouched.)*

### 8.1 Baseline Curriculum Evidence Across Module 4 (`[Verified Repository Fact]` from Python Audit)
- **`MOD4_LES25`** (`132` ch, `31.68s` @ `50 WPM`): `targetKeys = ["Shift","A","Z","J","M"]`; text has `15R/7L` Shift (`22` shifted tokens), `0` `'J'` or `'Z'`.
- **`MOD4_LES26`** (`132` ch, `31.68s` @ `50 WPM`): `targetKeys = ["1","2","3","4","5"]`; text also uses `R, T` (Shift omitted).
- **`MOD4_LES27`** (`127` ch, `30.48s` @ `50 WPM`): `targetKeys = ["6","7","8","9","0"]`; text also uses `F` (Shift omitted).
- **`MOD4_LES28`** (`132` ch, `31.68s` @ `50 WPM`): `targetKeys = ["?","!","-","'","\""]`; text uses `H, I, W` + quotes/punct (`12` Shifts `4R/8L`; Shift omitted).
- **`MOD4_LES29`** (`121` ch, **`29.04s < 30.0s`** @ `50 WPM` — `BLK-01`): `targetKeys = ["(",")","[","]","=","+","&"]`; non-alpha `['&','(',')','+',',',';','=','[',']']`; `14` Shifts (`0R/14L`); `0` caps.
- **`MOD4_LES30`** (`126` ch, `30.24s` @ `50 WPM`): `targetKeys = ["0".."9","%"]`; text (`#L554`) types **`#` and `>`** (`"Batch #84-B"`, `">= 95%"`) plus `! , - . =` with `#` & `>` **undeclared and untaught everywhere in `MOD1–4`** (`HIGH-01`/`BLK-02`).
- **`MOD4_LES31`** (`180` ch, `43.20s` @ `50 WPM`): `targetKeys = ["a","z","Shift",",",".",";","\""]`; range shorthand `["a","z"]` ambiguity; `0` `'z'`, `0` `';'`, `0` `'"'` in `#L571`; `Roadmap#L195` says `"Full 47 Keys"`.
- **`MOD4_LES32`** (`165` ch, `39.60s` @ `50 WPM`): `targetKeys = ["Shift","0","9","(",")","[","]","\"","?"]`; declares `"` & `?` (`0` uses); omits **`17` declared `MOD1–4` 1-char keys (`15` exercised-declared; `29` `LES01–31` chars)**; exercises **`0` R-Shift alphas**.

### 8.2 Lesson-Level Comparison Across All 10 Required Dimensions

| Affected Lesson(s) | **Current Coverage** | **Bundle 1 (`C1-Remove + C2-DevOnly + C3-Compact-Esc`)** | **Bundle 2 (`C1-Keep + C2-Teach + C3-Full65`)** |
|---|---|---|---|
| **`MOD4_LES25–28`** | Letters, `1–5`, `6–0`, `? ! - ' "`, `22+2+1+12` Shifts (no Shift in `26–28` `targetKeys`; dead `J,Z` in `25`). | **Unchanged symbol scope** (Stages `1–5` & `targetChords[]` added under `M4-PO-01/02`, unaffected by `# > \ |` `` ` `` `~`). | **Unchanged symbol scope** (unless `Bundle 2` chooses `25–28` as a site — naturally belongs in `29–31` instead). |
| **`MOD4_LES29`** *(Program & Math Symbols)* | `( ) [ ] = + &`, `, ;` (`121` ch = `29.04s < 30.0s`). | Unchanged symbol scope `( ) [ ] = + &`; Step 2 expands into `5` stages (`M4-PO-02 C`) clearing `30s` gate; `0` `\ / \|`. | Candidate lesson *(alongside `LES30/31`)* to introduce **backslash `\` and pipe `\|`** (`Backslash` R-Pinky + L-Shift) as code/math operators inside `stages[1..5]`. |
| **`MOD4_LES30`** *(Mixed Alphanumeric)* | `0–9, %` declared + **`#` & `>` typed cold (`#L554`)**. | **Required Content Change:** Remove `#` and `>` from `#L554` (`"Batch 84-B"`, `"at least 95%"`); retain `0–9, %, !, -` cleanly (`#`, `>` deferred to `DeveloperMode`). | **Required Content Change:** **Retain `#` & `>`**, add `KeyChordSpec` declarations (`Digit3 + RightShift`, `Period + LeftShift`), & optionally introduce `` ` ``/`~` or `\`. |
| **`MOD4_LES31`** *(Full Literature / "`Full 47 Keys`")* | `["a","z","Shift",",",".",";","\""]` (`180` ch; `0` `z`, `;`, `"`). | Clarifies `"Full 47 Keys"` (`Roadmap#L195`) as `"46 Row 1–4 + Space = 47 inputs"` (`excl. # > \ \|` `` ` `` `~` / keeping prose punctuation `'` `"` `;` `:`? wait: `:` not taught unless added). Repairs dead `z,;,"`. | Teaches/reinforces **grave/tilde (`` ` `` / `~`) & `\ |`** alongside literature; updates `"Full Keyboard"` (`47 Row 1–4 + Space = 48 inputs`); repairs dead `z,;,"`. |
| **`MOD4_LES32`** *(Grand Capstone)* | `165` ch; misses `17` declared keys & `0` R-Shift alphas (`#L581,588`). | Must cover `100%` of **Bundle 1** Module `1–4` taught chars (`46+1` unshifted base + taught Mod 4 shifts, **no `# > \ \|` `` ` `` `~`**). | Must cover `100%` of **Bundle 2** Module `1–4` taught chars (**`47+1=48` base + Mod 4 shifts INCLUDING `#`, `>`, `\`, `\|`, `` ` ``, `~`**). |
| **Required Keyboard Changes (`Step 2+`)** | `VirtualKeyboard.tsx` (`60` keys, `Esc` Col 1, `9` hues). | CSS/React update ONLY on existing `60`-key matrix (`5` D2 colors, `F`/`J` bumps, badges, `ShiftLeft`/`ShiftRight`, Space per `CUR-02`). `0` `D7` edits. | Full `65%` physical geometry rewrite (`[`~`]` Col 1, move `Escape` out of Col 1, add `7` nav/arrows, `5` D2 colors) + **`D7#L34-L53` harmonization & `D2#L15` update**. |
| **Progression & Prerequisites** | `32` lessons linear DAG (`MOD1 -> MOD4`). | Preserves clean Learning (`prose/general`) vs Developer Mode (`code delimiters # > \ \|` `` ` `` `~`) tiering (`#L554` trim keeps Mod 4 focused). | Eliminates gap before `DeveloperMode`; increases Mod 4 cognitive density (`4`–`6` extra outer-pinky symbol chords before Capstone). |
| **Impact on `M4-PO-01`** | `"Shift"` string; ambiguous `physicalKeyId`. | Smaller `KeyChordSpec` allowlist (`no Backquote/Backslash chords` required). | Adds `"Backquote"` (`` ` ``/`~`) and `"Backslash"` (`\`/`\|`) opposite-hand chords + `"Digit3"` (`#`), `"Period"` (`>`). |
| **Impact on `M4-PO-05`** | No text-vs-key validation. | `CUR-VAL-10` bans `#`, `>`, `\`, `\|`, `` ` ``, `~` in `MOD1–4`; `CUR-VAL-06` fails unmodified `LES30#L554` until trimmed. | `CUR-VAL-10` permits those `6` symbols under `Full65` `layoutId`; `CUR-VAL-05/06/11` require intro & `LES32` mastery coverage. |
| **Impact on `M4-PO-04` Capstone** | Unready (`165` ch, `0` R-Shift alphas). | Smaller Capstone symbol checklist (`# > \ \|` `` ` `` `~` out of Capstone). | Larger Capstone checklist (must test `# > \ \|` `` ` `` `~` in `MOD4_LES32` Stage 4 `"Code"` + Stage 5). |
| **Implementation Scope & Risk** | — | **Low-Medium:** minimal layout/spec risk; only risk is later `D7` asset divergence deferred to Stage 2.5.4+. | **High:** geometry rewrite, dedicated `Escape` placement design, `D2/D5/D7` multi-spec sync, & `6` extra Mod 4 symbols. |

### 8.3 `CUR-03` Bundle Comparison Summary & Engineering Recommendation
- **`Technical Recommendation` (No PO Selection Made):** Under `M4-PO-03 Option C`:
  - **Bundle 1 (`C1-Remove + C2-DevOnly + C3-Compact-Esc`)** is technically lower-risk for Stage 2.5.3 Step 2: zero physical matrix geometry rewrite, clean separation from [DeveloperMode.tsx](../../desktop/src/pages/DeveloperMode.tsx#L20-L48), preserves D2 `design/D2-design-system/TYPING_COMPONENTS.md#L15` (`Esc` Col 1), and isolates `D7#L43-L53` harmonization safely to Stage 2.5.4+.
  - **Bundle 2 (`C1-Keep + C2-Teach + C3-Full65`)** is the stronger choice **only if** the PO wants physical keyboard parity across `104`/laptop ANSI hardware (`[~` `` ` `` `]` at Col 1, `\`/`|` taught) and is willing to authorize the dedicated `Escape` placement, `68`-key `Full65` UI rebuild, and unified `D2/D5/D7` asset synchronization.
- **Final choice belongs exclusively to the Product Owner.**

---

## 9. `B1-C06`: Cross-Decision Compatibility Matrix

| Downstream Decision | Aspect Evaluated | Compatibility Status | Evidence & Exact Conditions / Constraints |
|---|---|---|---|
| **`M4-PO-01`** | `physicalKeyId` representation | **Compatible with conditions** *(on `CUR-03`)* | `VirtualKeyboard.tsx#L70,L81` currently duplicates `.key: 'Shift'`. Compatible once Step 2 switches to Web `KeyboardEvent.code` (`ShiftLeft`, `ShiftRight`, etc.) AND **`CUR-03`** resolves whether `"Backquote"` / `"Backslash"` belong to the Learning allowlist (`Bundle 2`) or stay excluded (`Bundle 1`). |
| **`M4-PO-01`** | `KeyChordSpec` | **Compatible with conditions** | Pairs with `M4-PO-02 Option C` & `M4-PO-03 Option C` cleanly via additive `targetChords[]` on `LessonDefinition` & `LessonDetailResponse` (`0` DDL). Requires explicit **`Alt A` vs `Alt B`** (`CUR-02`) and **`Model M1`** selection. |
| **`M4-PO-01`** | Character chord semantics & Shift-intro strokes (`M1` vs `M2`) | **Compatible with conditions (`M1`)** / **Cannot determine (`M2`)** | **`Model M1`** (`chordRole: CHARACTER \| MODIFIER_INTRO` + `@Nullable outputChar`) is **compatible with conditions** (under `Alt A` or `Alt B`) provided `CUR-VAL-05/06` enforce strict **`chordRole == CHARACTER` filtering** (`MODIFIER_INTRO` never treated as printable char). **`Model M2` cannot determine / NOT ESTABLISHED** until both `(1)` non-null `outputChar` contract and `(2)` explicit Shift-intro strokes in `MOD4_LES25` & `SCR-302` briefing semantics are defined & reviewed. |
| **`M4-PO-01`** | Thumb & Spacebar representation | **Compatible with conditions** (`CUR-02` required) | `M4-PO-03` (`Space` is 1 keycap `#L88`) supports either mutually exclusive **`Alt A`** (`targetHand: LEFT \| RIGHT`, `LEFT_THUMB \| RIGHT_THUMB`, uniform `CUR-VAL-09`, static/alternating rule) OR **`Alt B`** (`targetHand: LEFT \| RIGHT \| THUMB`, two-branch `CUR-VAL-09` rejecting Shift on `THUMB`). **Incompatible** to merge `Alt A + Alt B` or use bare `modifierHand != targetHand` on `THUMB`. |
| **`M4-PO-05`** | `KeyChordSpec` validation & `layoutId` | **Compatible with conditions** | `Option B (Alt 2)` validates `layoutId` allowlist (`CUR-VAL-10`) cleanly **only after** `CUR-03` fixes `Bundle 1` (`46+1`) vs `Bundle 2` (`47+1`) and `M4-PO-01` locks `Sub-1A/1B`, `Alt A/B`, & `M1`. |
| **`M4-PO-05`** | `CUR-VAL-01` through `CUR-VAL-12` | **Compatible with conditions** | **`CUR-VAL-01..04`** validate `stages[1..5]` + fallback `practiceText` + reject `"stages": []` **ONLY** if `LessonDefinition.stages` stays `@Nullable` until after `CurriculumRegistry.validateCatalog()` (`M4-PO-08 Option C`). `MOD1–3` compatibility requires **`MOD1–3` grandfather/Phase-B scoping** (**Incompatible** with immediate global enforcement `M4-PO-08 Option A` on unmodified `MOD1–3` `MOD1_LES06–08`, `MOD2_LES10`, `MOD3_LES17–19`). |
| **`M4-PO-05`** | Spacebar exemption & thresholds (`CUR-VAL-06`, `12`) | **Compatible with conditions** | `CUR-VAL-06` must explicitly exempt `' '` delimiter (even in `MOD1_LES01–03`), plus PO decision on `'\n'` (`CUR-05A` vs `CUR-05B`). `CUR-VAL-12` pins JSON `passAccuracy/mastery/threeStar` to `LearningService#L49-L51` (`90/95/98`). |
| **`M4-PO-04`** | Capstone 5-stage structure | **Compatible** *(with `M4-PO-02 C`)* | `M4-PO-02 Option C` (`stages[1..5]`) directly enables `design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196` 5-stage `MOD4_LES32` grading atomically (`0` DDL). *(`M4-PO-02 Option A` would be Incompatible.)* |
| **`M4-PO-04`** | Timer rules (`Timer-180`, `120`, `Untimed`) | **Compatible with conditions** *(Keep choices separate)* | **`Timer-180`** (`0` Roadmap change), **`Timer-120`** (requires authorized `Roadmap#L196` change), and **`Timer-Untimed`** (requires authorized `Roadmap#L196` change) all fit `M4-PO-02 Option C` **conditionally** on fixing `resetSession()` (`#L553,L560,#L567-L577`), snapshotting `Stages 1..4` telemetry (`#L558`), capping `passage <= 10,000` ch (`#L39`), and settling `CUR-07A` (vs unverified `CUR-07B`). |
| **`M4-PO-04`** | Right-Shift & Capstone symbol coverage | **Cannot determine full symbol set yet** *(pending `CUR-03` & `RShift-*`)* | `MOD4_LES32` has `0` R-Shift alphas and misses `17` declared/`15` exercised-declared/`29` exercised chars today (`#L581,588`). `RShift-*` requires PO selection (`M4-PO-04`), and final `MOD4_LES32` Stage `1–5` symbol coverage **cannot be determined** until PO resolves **`CUR-03`** (`Bundle 1` vs `Bundle 2`). |

---

## 10. Consolidated Technical Risks

1. **High — Missing Stage Orchestrator & Lossy Inter-Stage Resets (`B1-C01`/`B1-C02`):** Neither `useLearningStore` nor `learningService.ts` exists yet; using `useTypingEngineStore.resetSession()` between stages without snapshotting raw integers, `ms`, and `KeyTelemetrySummary[]` (`#L558`) erases `Stages 1..4` XP/telemetry (`BLK-01`/`AUD-NEW-02`).
2. **High — `resetSession()` `targetText` vs `basePassage` Defect (`BLK-04`):** `useTypingEngineStore#L553,L560,#L567-L577` fails to restore `basePassage` after timed `continuationPassage` (`#L339`), corrupting `buildPayload#L656` & `Arena#L190` on timed Stage 5 resets.
3. **High — Unresolved `CUR-03` Freezes Downstream Layout, Chords, Validation & Capstone (`B1-C04`/`B1-C05`):** `"en-US-ANSI-65"` cannot resolve `60` keys vs `67–68` keys, `Escape` location, `# > \ |` `` ` `` `~`, `CUR-VAL-10`, or `MOD4_LES32` passage authoring until `CUR-03` is selected.
4. **Medium — Unchecked Partial-Stage Completion & Retry UUID Drift (`B1-C03`):** Backend trusts client totals cleanly (`>0s`) with no server-side 5-stage verification, and `apiClient.ts` has `0` auto-retries — a client retry that regenerates `sessionId` duplicates `lesson_attempts` & Base XP; a crash after Stage 5 typing before HTTP `201` loses the attempt without a client pending-outbox.
5. **Medium — `@Size(max = 10000)` `passage` Ceiling & `Double.compare` Replay Strictness (`B1-C01`/`B1-C03`):** Concatenated `Stages 1..5` + `continuationPassage` (timed `180s` at high WPM) must remain deterministically `<= 10,000` chars (`LessonCompletionRequest#L39`) and serialize identical float values on retry (`LearningService#L540-546`).
6. **Low–Medium — Early `V5` Migration Trigger Risk:** Choosing `M4-PO-02 Option C` yields `0` `V5` DDL **only** if `M4-PO-06 Cap-Option B` is later chosen in Batch 2; picking `Cap-Option A/C` later forces `V5` DDL + Capstone backfill (`HIGH-04`).

---

## 11. Outstanding Product Owner Questions

- **Required to Close Batch 1:**
  1. **`M4-PO-02` (`Option A / B / C`)** + confirmation of **ephemeral discard of incomplete Stages `1–4` on early exit** *(provisional today, awaits final confirmation)*.
  2. **`M4-PO-03` (`Option A / B / C`)** *(provisional Option C today, awaits final confirmation w/ mandatory D2 `5`-color `PO-253-02-D04`)*.
  3. **`CUR-03` (`Bundle 1` vs `Bundle 2` if `Option C`):** Currently **`Undecided`** — required before `M4-PO-01`, `M4-PO-05`, and `M4-PO-04`.
- **Remaining Open Decisions (`Batches 2–4` — `PENDING PO APPROVAL` / `PENDING PO REVIEW`):**
  - `M4-PO-01` (`Option A/B/C`, `Sub-1A/B`, `Sub-2A/B/C`, `Alt A` vs `Alt B` [`CUR-02`], `Model M1` filter & `CUR-01A/B/C`; **`M2` deferred**).
  - `M4-PO-06` (`Part 1 Option A/B/C`, `Cap-Option A/B/C`, `CUR-06A` vs `CUR-06B`, `R1` vs `R2`).
  - `M4-PO-05` (`Option A` vs `Option B`, aligned `Sub-1`/`Alt A-B`/`M1`, `CUR-05A/B` `'\n'`).
  - `M4-PO-07` (`Option 1/2/3`, `#1`, `#3B` vs `#3A + #2A/B`, `#4`–`#9`, `REG-15C` Pause button `Option A/B`, `#10` & Step 2 defect gate).
  - `M4-PO-08` (`Option 1/2/3`, `CUR-08 Sub-1A/B/C` & `Sub-2A/B`).
  - `M4-PO-04` (`Option A/B/C`, `Timer-180` vs `Timer-120` vs `Timer-Untimed` [`CUR-04`], `RShift-*`, `CUR-07A` vs deferred `CUR-07B`).

---

## 12. Evidence and Repository References

- **Governance & Planning:** `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md#L1-L548`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_MATRIX_CORRECTION_REPORT.md#L1-L177`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L111-L154`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md#L130-L214`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L1-L267`, `design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L50-L66`.
- **Curriculum & Contracts:** `backend/src/main/resources/curriculum/lessons-v1.json#L454-L591`, `design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L161-L200`, `design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23`, `design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L157`, `design/D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md#L97-L108`, [COLOR_TOKENS.md](../../design/D2-design-system/COLOR_TOKENS.md#L68-L88), `design/D2-design-system/TYPING_COMPONENTS.md#L11-L70`, [D7_ASSET_REQUIREMENTS.md](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L18-L54), `API_CONTRACT.md#L561-L585`, `API_CONTRACT.md#L966`, `DATABASE.md#L11-L22`.
- **Backend Java & SQL:** `backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java#L50-L60`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L48-L56`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L236-L490`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L538-L632`, `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L68-L133`, `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L220-L300`, `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37`, `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L39-L55`, `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L170-L247`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L13-L56`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33`, `backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L33-L58`, `backend/src/main/java/com/typingtrainer/typing/entity/TypingSessionEntity.java#L11-L115`, `backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L13-L120`, `backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L24-L97`, `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59`, `backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql#L1-L14`, [application.yml](../../backend/src/main/resources/application.yml#L1-L45).
- **Frontend TSX / Store:** [LearningMode.tsx](../../desktop/src/pages/LearningMode.tsx#L1-L112), [DeveloperMode.tsx](../../desktop/src/pages/DeveloperMode.tsx#L6-L51), `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L10-L182`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L65-L145`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L320-L350`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L473-L578`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L629-L663`, `desktop/src/features/typing-engine/core/telemetryCollector.ts#L17-L140`, `desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L82`, `desktop/src/features/typing-engine/core/typingStateMachine.ts#L16-L71`, `desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L16-L116`, `desktop/src/services/api/apiClient.ts#L5-L106`.

---

## 13. Final Engineering Recommendation

### 13.1 Category Breakdown
1. **Selections Technically Supported Today *(Backend Persistence/API Layer Compatible Now)*:**
   - None can ship *as-is* without Step 2 implementation (`SCR-302`–`304` & `useLearningStore` are unbuilt), **however backend XP, ledger, Quality Gate (`>=30s && >=20 words`), SQLite `V3` single-writer transactions, and `LessonCompletionRequest` contracts already support `M4-PO-02 Option C` without DDL or Gamification rewrites**.
2. **Selections Supported Only With Explicit Conditions *(Provisional Batch 1)*:**
   - **`M4-PO-02 Option C` + Early-Exit Discard:** Supported conditional on Step 2 delivering: `(a)` `useLearningStore` 5-stage orchestration accumulating unrounded raw integer counts, raw `ms`, `rawIkis[]`, and `KeyTelemetrySummary[]` (`#L558`), `(b)` deterministic `passage <= 10,000` ch & single Stage 5 `POST` with retained `sessionId`, `(c)` `resetSession()` (`#L553,L560,#L567-L577`) fix, and `(d)` `@Nullable stages` preserved through `validateCatalog()` (`M4-PO-08 C`) + `M4-PO-06 Cap-Option B` (if zero `V5` DDL desired).
   - **`M4-PO-03 Option C` (`en-US-ANSI-65` + D2 `5`-Color Palette):** Supported conditional on: `(a)` PO explicitly choosing **`CUR-03` Bundle 1** vs **Bundle 2**, `(b)` replacing `VirtualKeyboard.tsx#L96-L106`'s `9` tints with D2's `5` colors (`PO-253-02-D04`) + physical key IDs (`ShiftLeft`/`ShiftRight`), and `(c)` keeping `D7` harmonization / runtime assets behind separate authorization (`ISSUE-04`).
3. **Decisions & Contracts Remaining Unresolved (`Deferred / Open`):**
   - **`CUR-03` (`Bundle 1` vs `Bundle 2`):** Undecided; blocks locking physical key count (`60` vs `67–68`), Row 1 Col 1 (`Escape` vs `` ` ``/`~`), `# > \ |` `` ` `` `~`, `M4-PO-01` chords, `M4-PO-05 CUR-VAL-10`, and `M4-PO-04 LES32` symbol list.
   - **Unverified Technical Contracts:** `Model M2` (`compatibility with Alt A and Alt B NOT ESTABLISHED`), `CUR-07B` (`MOD4_LES32` remediation), and `R2` (`HALF_UP` backend star rounding — not implemented/verified).
4. **Decisions Requiring Further Product Owner Input:**
   - Finalize Batch 1 (`M4-PO-02`, early-exit confirmation, `M4-PO-03`, and **`CUR-03 Bundle 1 vs Bundle 2`**), then proceed sequentially through Batches 2–4 (`M4-PO-01`, `M4-PO-06`, `M4-PO-05`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04`, and `CUR-01`–`08`).

---

## 14. Explicit Statement of No Implementation Authorization

- **Zero implementation authorized:** Creating this clarification report grants **zero authorization** to edit Java/TypeScript/Rust/CSS/SQL/JSON files, create `src/features/learning` or SVG assets, alter `CURRICULUM_ROADMAP_SPECIFICATION.md` or D2/D5/D7 specs, approve any `M4-PO` or `CUR` item, accept `Stage 2.5.3 Step 1`, authorize `REV-03`, or start `Stage 2.5.3 Step 2` / `Steps 3–4`.
- All governance gates recorded in **Section 2.2** remain strictly preserved. **Awaiting explicit Product Owner direction.** *(Historical pre-session baseline; Batch 1 decisions subsequently recorded in [STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md) with Implementation Authorization still NOT GRANTED.)*
