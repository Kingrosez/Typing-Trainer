# Stage 2.5.3 Batch 1 Final Product Owner Decision Briefing

**Task ID:** `TASK-BATCH1-PO-DECISION-BRIEFING`  
**Typing Trainer — Windows Desktop Application | Stage 2.5.3 Learning Mode & Module 4 Governance**  
**Date:** `2026-12-02`  
**Prepared By:** Lead Engineering Agent *(Strictly Read-Only Decision Support — Pending Explicit Product Owner Sign-Off)*  
**Primary Audited Baseline:** [`STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md`](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md) (originally `458` lines / `76,000` bytes; `461` lines / `71,976` bytes post-link remediation — Independent PO Audit Verdict: **`READY WITH NON-BLOCKING OBSERVATIONS`**)

> **Strict Governance & Authorization Boundary:** This briefing authorizes **Product Owner review and decision preparation only**. It does **NOT** approve `M4-PO-01`–`M4-PO-08` or `CUR-01`–`CUR-08`; does **NOT** accept `Stage 2.5.3 Step 1`; does **NOT** authorize `REV-03`, `Stage 2.5.3 Step 2`, or `Steps 3–4`; and does **NOT** authorize any edit to Java, TypeScript, Rust, SQL/Flyway migrations, `API_CONTRACT.md`, `lessons-v1.json`, D2/D5/D7 specs, or Git state. All existing working-tree changes remain untouched.

> **Pre-Session Historical Input & Evidence Convention Notice:** This briefing prepared the Product Owner sign-off package prior to the Batch 1 PO Decision Session (`2026-12-02`). All five Batch 1 decisions (`M4-PO-02 Option C`, `CL-01 YES`, `M4-PO-03 Option C`, `CUR-03 Bundle 1`, `CL-04 Option 2`) have since been recorded authoritatively in [STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md); unchecked `[ ]` sign-off controls in Section 11 and pre-decision status labels in Sections 6 & 12 are preserved as the historical pre-session template (Implementation Authorization remains **NOT GRANTED**). Active Markdown links below resolve to committed repository files or Batch 1 governance siblings; backticked repository-relative paths (`path/file#L...`) denote uncommitted, modified, or separately grouped working-tree evidence excluded from this Batch 1 governance commit.


### Epistemic Status Convention
- **`VERIFIED`**: Directly observed in current repository code, migrations, curriculum JSON, or approved specs.
- **`NOT VERIFIED`**: Repository evidence does not establish a single unambiguous contract today (e.g., `"en-US-ANSI-65"` physical matrix).
- **`PROPOSED`**: Unimplemented technical design contract prepared for future authorized Step 2 execution.
- **`RECOMMENDED`**: Non-binding engineering recommendation for Product Owner consideration (`0` decisions made on PO's behalf).
- **`PENDING PO APPROVAL` / `PENDING PO REVIEW`**: Exclusive decision authority reserved for the Product Owner.

---

## 1. Executive Summary

Independent audit of [`STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md`](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md) concluded **`READY WITH NON-BLOCKING OBSERVATIONS`**. All five technical clarification areas (`CL-01` through `CL-05`) are verified cleanly against repository code and specifications, with zero blocking, high, or medium findings and six minor `LOW`/`INFORMATIONAL` non-blocking observations (`AUD-B1-01`–`06`).

Batch 1 places **five concrete Product Owner decisions** before you ahead of Batches `2–4` and future Step 2 planning:

1. **Decision 1 — `M4-PO-02` (Five-Stage Structure, Persistence & XP):** Choose `Option A`, `Option B`, or **`Option C` *(Provisional / Recommended)*** — hybrid `stages[1..5]` + non-blank fallback `practiceText` + atomic `V3` per-lesson persistence (`0` independent `V5` DDL; preserves Modules `1–3`).
2. **Decision 2 — `CL-01` (Early-Exit Behavior):** Confirm **`YES` *(Provisional / Recommended)*** vs `NO` on discarding all uncommitted in-memory attempt data (completed `Stages 1..k-1` + incomplete `Stage k`) upon confirmed early exit before Stage 5 (`0` HTTP requests, `0` DB writes; Pause/Resume still retains `Stages 1..k-1`).
3. **Decision 3 — `M4-PO-03` (Keyboard Coverage & Physical Layout):** Choose `Option A`, `Option B`, or **`Option C` *(Provisional / Recommended)*** — `"en-US-ANSI-65"` + explicit symbol scope + mandatory approved `PO-253-02-D04` `5`-color D2 palette (`Mint, Cream, Rose, Lavender, Slate`) with non-color cues.
4. **Decision 4 — `CUR-03` (Layout & Symbol Bundle Under `M4-PO-03 Option C` — Critical Undecided Gate):** Choose **`Bundle 1`** (`60`-key compact matrix w/ `Escape` at R1 C1, remove `#`/`>`, defer `\`,`|`,`` ` ``,`~` & `D7` harmonization) **OR** **`Bundle 2`** (retain `#`/`>`, teach `\`,`|`,`` ` ``,`~`, full `65%` matrix + `D7` harmonization + explicit `Escape` placement). **Neither bundle is pre-selected.** `"en-US-ANSI-65"` remains **`NOT VERIFIED`** until `CUR-03` is formally decided.
5. **Decision 5 — `CL-04` (Client Outbox Hardening Scope & Storage):** Decide whether to include **`Recommended hardening`** client outbox staging (`PROPOSED`, not built today) in future Step 2 scope — selecting between **Option 1** (WebView2 `localStorage`/`IndexedDB`) and **Option 2** (Rust-managed Tauri AppData JSON) with non-destructive `QUARANTINED` diagnostic retention for `400`/`403`/`404`/`409` responses, OR **Defer**.

---

## 2. Audit Outcome and Evidence Baseline

### 2.1 Audit Verdict & Mandatory Source Alignment
- **Audited Document:** [`STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md`](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md) (`461` lines, `71,911` bytes; pre-remediation baseline `458` lines, `76,000` bytes).
- **Companion Baseline:** [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md) (`342` lines, `63,688` bytes; pre-remediation baseline `339` lines, `65,679` bytes).
- **Authoritative Path Verification (`VERIFIED`):** The complete V3 technical review (`STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md`, `605` lines, `106,644` bytes) resides at `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md`, **not** inside `docs/governance/` (`docs/governance/` holds only the Batch 1 clarification report and addendum prior to this briefing). All `8` mandatory documents were inspected in full directly from repository paths.

### 2.2 Verification of All Five Previously Surfaced Audit Areas (`A`–`E`)
| Audit Area | Verified Resolution Summary in Addendum | Independent Status |
|---|---|---|
| **A. `M4-PO-07` Terminology** | Wrong association between Full-Lesson Reset and `Option B` removed across `Addendum §1`, `§4.2–4.5`, `§9`, `§11`, and `§15`. Preserves exact distinction neutrally: **`Option A`** = `F5` Stage Reset (`#10` preserves `Stages 1..k-1`, `>10s` active-stage guard) + `Shift+F5` Full-Lesson Reset; **`Option B`** = immediate, unguarded Pause Modal restart behavior (`REG-15C Option B`). | **Resolved** *(Non-blocking `AUD-B1-01`, `AUD-B1-02`)* |
| **B. Passage Aggregation** | `.slice(0, 10000)` silent truncation removed completely (`Addendum §6.2–6.3`). Concatenated Stage `1..5` passage `<= 10,000` ch submits cleanly (`backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L39`); `> 10,000` ch blocks cleanly (`PASSAGE_LENGTH_EXCEEDED`), retaining full text (`PROPOSED — NOT IMPLEMENTED`). | **Resolved** *(Non-blocking `AUD-B1-03`)* |
| **C. Keyboard Inventory & Events** | All `60` physical keycaps enumerated individually left-to-right across Rows `1–5` (`desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93`); firmware-intercepted **`"Fn"`** flagged as non-guaranteed DOM event (`§5.2–5.3`); `60` vs `67` ([`D7#L34-L40`](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40)) kept unresolved; `"en-US-ANSI-65"` = **`NOT VERIFIED`**; `CUR-03` = **`Undecided`**. | **Resolved** *(Non-blocking `AUD-B1-04`)* |
| **D. `M4-PO-06` & `V5` DDL** | Audited `learning_progress` and `lesson_attempts.capstone_passed` (`V3#L37`). Explains why `learning_progress` alone fails under `Cap-Option A/C` (`is_completed` overload + `best_wpm`/`best_accuracy` cross-attempt bug), why derived `lesson_attempts` queries are possible only under strict non-deletion yet risk `V3#L49` `ON DELETE CASCADE` corruption, and why `V5 module_mastered` + backfill is justified if `Cap-Option A/C` requires cascade-safe single-table durability (`Cap-Option B` remains `0` DDL). | **Resolved** *(Cross-doc nuance recorded)* |
| **E. Client Outbox & Recovery** | Clarified `desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L103` is strictly a Typing Test reference pattern; compared WebView2 vs Rust AppData restart/origin/site-data durability; replaced terminal `400`/`403`/`404` deletion with non-destructive `QUARANTINED` diagnostic preservation matching `409`; classified **`Recommended hardening`** (`PROPOSED`). | **Resolved** *(Non-blocking `AUD-B1-05`)* |

### 2.3 Git Inventory Discrepancy Investigation (`83` vs `84` Untracked Entries — Read-Only Finding)
- **What Is Historically Evidenced:** Prior to Batch 1 `docs/governance/` creation, `2026-12-01` repository baseline checks and [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md#L41`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md#L41) recorded aggregate Git counts of **`52` modified (`M`) + `83` untracked (`??`)** (`135` total entries). Immediately after `docs/governance/` was created (`2026-12-02`), porcelain untracked entries stepped from `83` to `84` (`136` total), and expanded `git status --porcelain -uall` prior to drafting this briefing recorded `52` modified + `121` untracked files (`173` total).
- **What Is Currently Verified (`git status --porcelain` vs `git status --short --untracked-files=all`):**
  1. Current `git status --porcelain` contains **`52` modified (`' M'`) + `84` untracked (`'??'`)** (`136` total entries, `0` staged), consisting of `23` entries under `backend/`, `43` under `design/`, `17` under `desktop/`, and **`1` `84`th entry `?? docs/governance/`**.
  2. Prior to recording the Batch 1 session outcomes, `docs/governance/` held `4` files (`175` `-uall` total / `123` untracked), collapsing into **`1`** porcelain entry (`83 + 1 = 84`). Following completion of the PO Decision Session (`5` files on disk including [`STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md`](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md), alongside [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md), [`STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md`](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md), this briefing, and [`STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md)), expanded `--untracked-files=all` counts **`176`** total (`52` `' M'` + **`124`** untracked: `119` non-governance + `5` in `docs/governance/`), while default `git status --porcelain` remains **`84`** `'??'` entries (`83 + 1` directory collapse). *(Audit Caveat `VER-B1-01`: Only historical aggregate counts `52`/`83`, `-uall` progression `173->174`, timestamps, and directory-collapse behavior exist in logs; no raw `83`-line pre-`docs/governance/` porcelain path dump is preserved for line-by-line historical proof.)*
  3. Following post-session Batch 1 completion (`5` files in `docs/governance/`), expanded `git status --short --untracked-files=all` currently totals **`124`** individual untracked files (`119` non-governance files + `5` files inside `docs/governance/`, yielding **`176`** total entries with `52` modified; previously `123` / `175` when `docs/governance/` held `4` files prior to adding the Session Record).
- **What Cannot Be Conclusively Established *(Qualified Historical Reconciliation)*:** Historical raw line-by-line `git status --porcelain` path output for the `2026-12-01` `83`-entry snapshot is **unavailable** in repository records or logs (only aggregate `52`/`83` counts were saved). Accordingly, **entry-by-entry historical identity between current porcelain entries `01–83` and the earlier `83`-entry snapshot cannot be conclusively proven**, although current Git directory-collapsing behavior (`?? docs/governance/`), aggregate count progression (`83 -> 84`), and pre-`2026-12-02` non-governance file modification timestamps are consistent with that explanation.

---

## 3. Decision 1: `M4-PO-02` — Five-Stage Structure, Persistence and XP

- **Decision ID:** `M4-PO-02`
- **Provisional Selection:** **`Option C`** *(Provisional — Not Final Approval)*
- **Technical Recommendation:** **`Option C`** (`Hybrid stages[1..5] + Non-Blank Fallback practiceText + Lesson-Atomic V3 Persistence`)
- **Explicit PO Confirmation Status:** **`PENDING PO APPROVAL`**

### 3.1 Verified Baseline Problem
Currently `CurriculumCatalog.LessonDefinition` (`backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37`) stores one scalar `practiceText` (`121–180` characters in Module 4). Meanwhile `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L52-L53` and `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298` enforce a Base Effort XP Quality Gate requiring **`durationSeconds >= 30.0` AND `correctCharacters / 5.0 >= 20.0`** (i.e., **`100` correct characters minimum**, **NOT** a `20 WPM` speed gate). At Module 4's `50.0 WPM` target, `MOD4_LES29` (`121` chars) finishes in **`29.04s < 30.0s`** (`0` Base XP), and scalar passages fail `design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23` (`SCR-303` Stages `1–5`).

### 3.2 Original Options & Consequences (`V3#L118-L122`)

| Option | Architectural & Curriculum Consequences |
|---|---|
| **`Option A` — Expand Single `practiceText` Only (`>= 200–250` ch)** | Smallest JSON/backend delta; **fails approved D5 `5`-stage pedagogy (`SCR-303`)**; breaks `M4-PO-04 Option C` (5-stage Grand Capstone) and `M4-PO-07 Option A` (stage-scoped `F5` reset) (`V3_DEEP_PO_TECHNICAL_REVIEW#L510`). |
| **`Option B` — Replace `practiceText` With Required `stages[]`** | Deletes scalar `practiceText`; **breaks `15`-arg `LessonDefinition` constructors/tests (`CurriculumRegistryTest#L54`) and `MOD1–3` compatibility** unless `160` stages are authored upfront; increases `V5` stage-checkpoint DDL scope if per-stage DB rows are introduced. |
| **`Option C` — Hybrid (`stages[1..5]` + Non-Blank Fallback `practiceText`) + Lesson-Atomic `V3` Persistence** | Runs sequential **Stages `1..5`** (`stages[1..4]` untimed + Stage `5` final/timed) ephemerally in planned `useLearningStore`, preserving non-blank `practiceText` & `15`/`26`-arg overloads so **`MOD1–3` keeps working intact**. Submits **one atomic `POST /api/v1/learning/lessons/{lessonId}/complete`** (`API_CONTRACT#L966`) preserving daily diminishing returns per `(userId, lessonId)` (`1–3=100%, 4–5=50%, 6+=0`), `GamificationService` XP/ledger rules, and **`0` `V5` DDL independently** (zero-DDL across all Stage 2.5.3 depends downstream on `M4-PO-06 Cap-Option B` per `CL-05`). |

### 3.3 Benefits, Risks & Step 2 Preconditions (`PROPOSED` Contract Under `Option C`)
- **Benefits:** Organically clears the `>= 30.0s & >= 20.0 words` Base XP Quality Gate (`~60–300s` across Stages `1–5`); preserves `V3` single-writer SQLite tables (`learning_progress`, `lesson_attempts`); leaves `GamificationService` and `DashboardService` unmodified under `M4-PO-02 Option C` and current unrounded `R1` evaluation *(note: if the PO later approves Batch 2 `CUR-06` `R2` rounding (`PENDING PO REVIEW`, `PROPOSED — NOT Implemented / NOT Verified`) (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md#L371-L373`), that separate `CUR-06` decision would conditionally update `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L90-L102` and `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490`)*; preserves historical `MOD1–4` progress IDs and rows.
- **Frontend Aggregation Implications (`CL-03` — `NOT IMPLEMENTED TODAY`):** [`LearningMode.tsx`](../../desktop/src/pages/LearningMode.tsx#L1-L112) is currently a static placeholder (`desktop/src/features/learning/`, `useLearningStore`, and `learningService.ts` do not exist). Authorized Step 2 MUST:
  1. Snapshot raw integer stroke counts, unrounded active milliseconds (`MonotonicClock`), `rawIkis[]`, and `KeyTelemetrySummary[]` (`TelemetryCollector#L17`) at each Stage `1..4` finish before calling `useTypingEngineStore.resetSession()`.
  2. Aggregate across all `5` stages **once** on Stage 5 completion via `metricCalculator`, merging `keyTelemetry` (or setting `telemetryOverflow = true` if distinct keys `> 100`), generating one frozen `sessionId` (`UUIDv4`) before dispatch.
  3. Validate concatenated `passage.length <= 10,000` (`LessonCompletionRequest#L39`) **without truncation** (block with explicit validation error if `> 10,000` — see `AUD-B1-03`).
  4. Fix the existing timed continuation bug in `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L552-L578` (`resetSession()` at `#L553`, `#L560`, & `#L567-577` reads mutated `targetText` instead of `basePassage`).
- **Risks & Trade-Offs:** Uncommitted Stages `1–4` remain in RAM until Stage 5 finishes (`CL-01` & `CL-04` address early exit & crash risk); backend does not verify stage count (`1..5`), so `useLearningStore` must gate `POST /complete` strictly behind Stage 5 completion; short/ultra-fast 5-stage drills `< 30.0s` or `< 100` correct chars would still earn `0` Base XP unless stage lengths/timed Stage 5 keep volume cleanly above threshold.
- **Dependencies:** Root Batch 1 decision; feeds `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, and `M4-PO-04`; governs `CL-01` & `CL-04`.

---

## 4. Decision 2: `CL-01` — Early Exit Behavior *(Under `M4-PO-02 Option C`)*

- **Decision ID:** `CL-01` *(Early-Exit Rule Companion to `M4-PO-02 Option C`)*
- **Explicit PO Question:** *Should confirmed early exit before Stage 5 discard all uncommitted in-memory attempt data, including completed stages `1` through `k-1` and the incomplete current stage `k`?*
- **Options *(Preserving `V3` Atomic Baseline vs Scope Escalation)*:**
  - **`YES` *(Provisional / Recommended)*:** On confirmed early exit before Stage 5 completes, discard **both** in-memory completed stages `1..k-1` and incomplete current `Stage k`.
  - **`NO` *(Alternative Requiring Partial-Stage Persistence — High Scope Impact)*:** Retain completed stages `1..k-1` across exit/restart (`requires` defining partial-stage persistence / `V5` resume schema outside current `M4-PO-02 Option C` atomic baseline).
- **Provisional Selection:** **`YES`** *(Provisional — Not Final Approval)*
- **Technical Recommendation:** **`YES`**
- **Explicit PO Confirmation Status:** **`PENDING PO APPROVAL`**

### 4.1 Verified Technical Consequences & State Distinctions
1. **Under `YES` (Confirmed Early Exit Discard):**
   - Fires **`0` HTTP `POST` requests** and triggers **`0` SQLite writes**.
   - **100% of previously persisted data stays untouched:** `learning_progress` (`is_unlocked`, `is_completed`, `best_*`), `lesson_attempts` history, `user_gamification` XP/streaks, `user_reward_ledger`, daily goal seconds, and daily diminishing-returns counter (no daily XP slot is burned by an abandoned attempt).
   - Next entry to that lesson starts cleanly at Stage `1` of `5`.
2. **Pause/Resume Distinction:** Pressing `Esc` (or Pause button) during `Stage k` preserves **both** `Stages 1..k-1` snapshots and `Stage k` state (`MonotonicClock.pause()/resume()` excludes paused time; `TelemetryCollector.resetTimingAnchor()` prevents latency spikes).
3. **Separation From `M4-PO-07` Reset Options (`Option A` vs `Option B` Preserved Neutrally):**
   - **`M4-PO-07 Option A`** (`REG-15A [1]` + `#4` + `REG-15C Option A`): `F5` performs **Stage Reset** (restarts current `Stage k` only with `>10s` active-stage confirmation guard, **retaining `Stages 1..k-1`** + `F1`/`F2` via mandatory invariant `#10`), whereas **`Shift+F5` / `[ Restart Lesson ]` performs Full-Lesson Reset** (**discards `Stages 1..k-1` + `Stage k`**, returns to Stage `1`, w/ cumulative lesson `>10s` guard).
   - **`M4-PO-07 Option B`** (`REG-15C Option B`): Immediate, unguarded Pause Modal restart button behavior (NOT Full-Lesson Reset).
4. **Verified `abortSession()` Cleanup Defect & Step 2 Fix:** Calling `useTypingEngineStore.abortSession()#L542-L550` (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L542-L550`) alone resets `clock` (`#L548`) and sets `engineState: 'ABORTED'`, **but leaves non-empty `characters`, `cursorIndex`, `metrics`, `rawIkis`, `targetText`, and `telemetryCollector` in Zustand memory**, and `initializeSession()#L108-L112` throws if `engineState !== 'IDLE'`. Step 2 Confirmed Early Exit **must** invoke `resetSession()` (fixed for `#L553,L560,#L567-577` `basePassage`) and clear `useLearningStore`.
- **Benefits / Risks / Dependencies:** Zero `V5` DDL, zero corrupted partial analytics, zero wasted daily diminishing-returns attempts; trade-off is that leaving before Stage 5 forfeits unsubmitted Stages `1..k-1` work unless the user completes Stage 5 (`CL-04` handles post-Stage-5 failures). Depends directly on `M4-PO-02 Option C` and aligns with `M4-PO-07`.

---

## 5. Decision 3: `M4-PO-03` — Keyboard Coverage and Physical Layout

- **Decision ID:** `M4-PO-03`
- **Provisional Selection:** **`Option C`** *(Provisional — Cannot Resolve Physical Key Inventory Without `CUR-03`)*
- **Technical Recommendation:** **`Option C`** + Mandatory **`PO-253-02-D04`** Five-Color D2 Palette + Explicit PO Selection of `CUR-03` (`Bundle 1` vs `Bundle 2`)
- **Explicit PO Confirmation Status:** **`PENDING PO APPROVAL`**

### 5.1 Original Options & Mandatory Non-Negotiable Constraints (`V3#L132-L151`)
- **Approved `PO-253-02-D04` Constraint (`Already Approved for Design Planning`):** Regardless of `A/B/C`, `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L96-L106`'s `9`-hue styling must be replaced in future Learning implementation with [`COLOR_TOKENS.md#L77-L82`](../../design/D2-design-system/COLOR_TOKENS.md#L77-L82)'s canonical **5-color palette** (`Mint #A7F3D0` Index, `Cream #FEF08A` Middle, `Rose #FECDD3` Ring, `Lavender #C4B5FD` Pinky, `Slate #E2E8F0` Thumbs) paired with **non-color indicators** (keycap legends, `F`/`J` raised homing ridges, floating finger badges, dashed reach arcs), **not** `D7#L43-L53`'s Coral/Purple-`Thumbs` scheme.

| Option | Curriculum, Layout, Escape, Dev Mode & UI Consequences |
|---|---|
| **`Option A` — Strict Classic `47`-Key Row `1–4` + Space (`48` inputs) + Teach `` ` ``/`~`, `\`, `#`, `>`** | Restores Row 1 Col 1 `` ` ``/`~`, forces moving `Escape` out of R1 C1 + updating keyboard geometry + reconciling `D7` (overlaps Developer Mode on `` ` ``/`~`/`\`/`#`/`>` without `C1`/`C2` PO control). |
| **`Option B` — Full `94`-Character Shifted+Unshifted Scope in Mod 4** | Teaches all printable US-ANSI symbols (`@ $ ^ * _ { } \| : <` etc.) in Module 4; **high beginner overload** and duplicates [`DeveloperMode.tsx`](../../desktop/src/pages/DeveloperMode.tsx#L13-L48) territory (`V3_DEEP_PO_TECHNICAL_REVIEW#L198`). |
| **`Option C` — Canonical `layoutId: "en-US-ANSI-65"` + Explicit Symbol Boundary (`#`, `>`, `\`, `` ` ``/`~`) via `CUR-03`** | Retains `@ $ ^ * _ { } : <` strictly in Developer Mode, enforces D2 `5`-color palette + non-color cues, fixes duplicate `.key: 'Shift'`/`'Control'`/`'Alt'` IDs via unique `KeyboardEvent.code` identifiers (`ShiftLeft`/`ShiftRight`), and resolves `#`, `>`, `\`, `\|`, `` ` ``, `~` + R1 C1 geometry cleanly through **`CUR-03` (`Bundle 1` vs `Bundle 2`)**. |

### 5.2 Canonical Keyboard vs. Currently Implemented `60`-Key Inventory (`NOT VERIFIED`)
- **Currently Implemented (`VERIFIED` in `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93`):** Physically **`60` keycaps** (`14+14+13+12+7` = `46` Row `1–4` printable + `1` Spacebar = `47` unshifted inputs; `Escape` at R1 C1; `5` controls; `8` modifiers w/ duplicate `.key: 'Shift'`; **`0` nav/arrow keys**; **`9` color tints**; `Fn` rendered visually in R5 C6 though firmware-intercepted in real hardware), misleadingly labeled `"65% Mechanical US-QWERTY"` (`#L139`).
- **Developer Mode Spec ([`D7_ASSET_REQUIREMENTS.md#L34-L40`](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40)):** Physically **`67` keycaps** (`47` Row `1–4` printable incl. `[~` `` ` `` `]` at R1 C1 + `1` Space + `4` controls **omitting `Escape`** + `8` modifiers + `7` nav/arrows).
- **Mandatory Audit Status:** `"en-US-ANSI-65"` occurs `0` times in source and remains **`NOT VERIFIED`** as a finalized physical matrix until the PO chooses **`CUR-03 Bundle 1` (`60` keys) vs `Bundle 2` (`67–68` keys)** and confirms physical vs runtime DOM event boundaries (excl. firmware `"Fn"` from interactive targets; Step 2 `useKeystrokeCapture` must also forward `KeyboardEvent.code`/`shiftKey`).
- **Dependencies:** Root Batch 1 decision; gates `M4-PO-01`, `M4-PO-05` (`CUR-VAL-10`), `M4-PO-08`, and `M4-PO-04`; requires **`CUR-03`** to lock exact key matrix.

---

## 6. Decision 4: `CUR-03` — Layout & Symbol Bundle Selection *(CRITICAL UNDECIDED GATE)*

- **Decision ID:** `CUR-03` *(Mandatory Sub-Choice Bundle Under `M4-PO-03 Option C`)*
- **Current Position:** **`Undecided`** *(Zero pre-selection; neither Bundle 1 nor Bundle 2 is chosen here)*
- **Technical Recommendation:** Explicit neutral comparison only — **PO must select Bundle 1 OR Bundle 2** *(Sub-pair `C2-Teach + C3-Compact-Esc` is physically invalid because pressing Row 1 Col 1 would trigger `Escape`/Pause while attempting to type `` ` ``/`~`, `BLK-02`)*
- **Explicit PO Confirmation Status:** **`PENDING PO REVIEW`**

| Dimension | **Bundle 1** (`C1-Remove + C2-DevOnly + C3-Compact-Esc`) | **Bundle 2** (`C1-Keep + C2-Teach + C3-Full65`) |
|---|---|---|
| **`#` and `>` (`MOD4_LES30#L554`)** | **Removed** from `MOD4_LES30` (`"Batch 84-B"`, `"at least 95%"`); deferred to Developer Mode. | **Retained** & explicitly declared (`Digit3 + RightShift`, `Period + LeftShift`) in `MOD4_LES30`. |
| **`\`, `\|`, `` ` ``, `~` Scope** | Deferred strictly to Developer Mode (`C2-DevOnly`). | **Introduced & taught** across Module 4 (`MOD4_LES29–32`, `C2-Teach`). |
| **Physical Keyboard Inventory** | Retains compact **`60`-key matrix** (`46` Row `1–4` printable + `1` Space = `47` unshifted inputs; `Escape` stays R1 C1; `0` nav/arrows). | Expands to true **`65%` ANSI matrix (`67–68` keys: `47+1=48` inputs w/ `[~` `` ` `` `]` at R1 C1 + `7` nav/arrows + explicit `Escape` placement)** (`D7` harmonized). |
| **Escape Placement** | **Unchanged** at Row 1 Col 1 (`desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L20`). | **Must be explicitly resolved** (e.g., dedicated `68`th top/corner key or bezel control, resolving `D7#L35-40` omitting `Escape`). |
| **`D7_ASSET_REQUIREMENTS` Sync** | Deferred to Stage `2.5.4+` (`D7` remains separate from Step 2 Learning keyboard). | Harmonizes unified `65%` matrix across `D2`, `D5`, and `D7` (still preserving D2 `5`-color palette in Learning Mode under `PO-253-02-D04`). |
| **Downstream Impacts (`PO-01/05/04`)** | Smaller `CUR-VAL-10` allowlist (`no Backquote/Backslash chords`); trimmed `MOD4_LES32` target matrix; clarifies `Roadmap#L195` (`"Full 47 Keys"` = `46+Space`). | Expands `KeyChordSpec` + `CUR-VAL-10` to `"Backquote"` / `"Backslash"`; requires `MOD4_LES32` Capstone mastery over all `48` base inputs + `# > \ \|` `` ` `` `~`; updates `Roadmap#L195`. |
| **Step 2 Scope & Trade-Offs** | **Lower Step 2 churn & lowest beginner cognitive load** (CSS/token/ID fixes on existing 60-key grid); risks ongoing 60-key vs D7 `67`-key asset discrepancy until Stage `2.5.4+`. | **Full physical keyboard parity** (`104`/laptop layout match, eliminates `"65%"` 60-key mislabeling); **higher Step 2 UI/geometry, Escape-slot design, curriculum authoring, and D2/D5/D7 spec sync cost**. |

> **Verification Reminder:** Regardless of preference, `layoutId: "en-US-ANSI-65"` stays **`NOT VERIFIED`** until the PO explicitly selects **`Bundle 1`** or **`Bundle 2`** (and `Escape` slot if `Bundle 2` is chosen).

---

## 7. Decision 5: `CL-04` — Client Outbox Hardening *(PROPOSED Future Scope)*

- **Decision ID:** `CL-04`
- **Provisional / Current Status:** **`Recommended hardening`** (`PROPOSED` Step 2 enhancement — **NOT currently implemented in Learning Mode**)
- **Technical Recommendation:** **Include `CL-04` client outbox hardening in future Step 2 scope** (`Option 2` Rust-managed AppData JSON recommended if Step 2 already includes Tauri capability updates for cross-upgrade/site-data-clear durability; `Option 1` WebView2 `IndexedDB`/`localStorage` acceptable if keeping Step 2 strictly Web-layer with `0` Rust command additions).
- **Explicit PO Confirmation Status:** **`PENDING PO DECISION`**

### 7.1 Baseline Fact Clarification
`desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L103`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L225-L286`, & `desktop/src/features/typing-test/components/TypingTestResults.tsx#L513-L519` (`sessionIdRef`, `hasSubmittedRef`, `submitSessionOnly`, `btn-retry-sync`) is **strictly a reference UI/component retry pattern in Typing Test Mode (`SCR-203`)** where retry context exists in React RAM only while mounted. It is **NOT** evidence that Learning Mode already has equivalent retry or recovery (`LearningMode.tsx#L1-112` has `0` API calls, `0` outbox, and `desktop/src/services/api/apiClient.ts#L5` / `desktop/src/services/api/apiClient.ts#L100` has `8000ms` timeout and `0` automatic retries).

### 7.2 Option Comparison: Option 1 (WebView2 Storage) vs. Option 2 (Rust AppData JSON) vs. Defer

| Evaluation Dimension | **Option 1: WebView2 `localStorage` / `IndexedDB`** | **Option 2: Rust-Managed Tauri AppData JSON** (`dirs::data_dir()/TypingTrainer/learning-outbox.json`) | **Defer (`No Persistent Outbox` — In-Memory Retry Only)** |
|---|---|---|---|
| **Durability Across App Restarts** | Survives reloads & restarts **within the same WebView2 user-data dir & origin**. | Survives restarts reliably at the **OS filesystem level**, independent of browser webview cache. | **None across restart/unmount** — post-Stage-5 crash before `201` loses completed work (`Window 2`). |
| **Site-Data / WebView2 Cache Clear** | **Vulnerable:** Clearing WebView2 site data/profile erases outbox records. | **Immune:** Stored alongside SQLite under `dirs::data_dir()/TypingTrainer` (`desktop/src-tauri/src/lib.rs#L76`, [`manager.rs#L162`](../../desktop/src-tauri/src/backend/manager.rs#L162)). | N/A (lost on close). |
| **Dev vs. Prod Origin Changes** | **Split Origins:** `http://localhost:1420` (`tauri.conf.json#L8`) vs `tauri://localhost` / `https://tauri.localhost` do **not** share `localStorage`/`IndexedDB`. | **Shared Local File:** Independent of WebView origin changes or port shifts. | N/A |
| **App Upgrade Implications** | Safe across upgrades only if WebView2 data path & origin identifier (`com.typingtrainer.app`) stay identical. | Cleanly upgrade-resilient (`schemaVersion`-gated JSON file matching SQLite AppData location). | N/A |
| **Security & Boundary (`AGENTS.md §6,§9,§10`)** | Must store **0** `X-Request-Token`, secrets, or filesystem paths (`§6`). | Rust validates canonical `get_app_data_dir()` path + strict size/schema bounds; stores **0** `X-Request-Token`/secrets (`§9/§10`). | Clean (nothing stored). |
| **Non-Destructive HTTP Handling (`400, 403, 404, 409`)** | **Same Rule:** `201/200` removes record; `timeout/5xx/401` stays `PENDING_RETRY`; **`400/403/404/409` NEVER auto-delete** — move to recoverable `QUARANTINED` diagnostic state (`409` checks `GET /learning/progress`). | **Same Rule:** Atomic write/quarantine state in local JSON; **`400/403/404/409` NEVER auto-delete**; diagnostic inspect/export/manual-dismiss supported (`AGENTS.md §12`). | Manual retry works for `5xx`/network while mounted (`SCR-203` pattern); lost on exit. |
| **Additional Engineering Scope (`Step 2+`)** | **`0` Rust changes** (`localStorage` already used in `ThemeProvider`/`useShellStore`); no `V5` SQLite DDL. | Requires **narrow, typed Tauri Rust commands** + schema/path validation + Rust tests (`lib.rs` currently exposes `3` commands & `"plugins": {}`); **`0` `V5` DDL**. | Lowest code (`0` outbox code; keeps `hasSubmittedRef` + frozen `sessionId` retry). |

---

## 8. Six Non-Blocking Audit Observations (`AUD-B1-01` through `AUD-B1-06`)

*All six findings from `TASK-BATCH1-FINAL-PO-AUDIT` are preserved below with full priority and disposition transparency (`0` silently dropped or reclassified).*

| Finding | Priority | Subject | Technical Meaning | Pre-Batch-1 Fix Needed? | Handled in Future Step 2 Planning? | PO Dependency |
|---|---|---|---|---|---|---|
| **`AUD-B1-01`** | **Informational** | `REG-15A Option B` label overlap | `PO_DECISION_SHEET_V3.md#L236` (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L236`) prints raw label `"Option B (Option 2) — Full-Lesson Reset"` (`F5` always Stage 1), whereas `REG-15C` (`M4-PO-07` Pause Modal) defines `Option B` as immediate unguarded Pause Modal restart. Addendum disambiguates cleanly (`REG-15A Option 2` vs `Option B`). | **No** | Yes (sync prose note in Batch 3 `M4-PO-07` work order) | **`M4-PO-07`** (Batch 3) |
| **`AUD-B1-02`** | **Low** | Restart guard boundary & modal cancellation | Under `M4-PO-07 Option A`, `<= 10s` active-stage restarts immediately (`>10s` confirms), and Cancel/Esc from a confirm modal opened inside Pause Modal must stay in `PAUSED` rather than `Arena#L843` auto-resume (`REG-15E`); also note the audit observation that Addendum `§4.3–4.4` did not explicitly mention primary `REG-15B #3A` (`Allow F5 inside Pause Modal` as alternative to `#3B` suppress, `V3#L242` (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L242`) — pending PO choice). | **No** | Yes (`useLearningStore` / Drill arena state machine & Vitest tests) | **`M4-PO-07`** (Batch 3) |
| **`AUD-B1-03`** | **Low** | Timed Stage 5 passage aggregation | `StageSnapshot.stagePassage` should explicitly record the completed stage's executed `targetText` (`payload.passage` incl. timed `continuationPassage` loops at `#L336-339`, not bare `basePassage`), and illustrative `assert(...)` becomes an explicit TypeScript guard check so fast `180s` runs respect `<= 10,000` ch cleanly. | **No** | Yes (`useLearningStore` submission builder & `CUR-VAL` text budget) | **`M4-PO-02`** (Batch 1), **`M4-PO-04`** (Batch 4) |
| **`AUD-B1-04`** | **Low** | `KeyboardEvent` `.code`/`.key` & class terminology | Clarifies `AltGraph` is `KeyboardEvent.key` (`#L24`) while physical `.code` stays `'AltRight'`; standardizes `"Space"` as W3C `.code`; aligns `CapsLock` label (`Control` vs `MODIFIER` in `keystrokeClassifier#L21`). | **No** | Yes (`useKeystrokeCapture` & `VirtualKeyboard` Step 2 types) | **`M4-PO-03` + `CUR-03`** (Batch 1), **`M4-PO-01`** (Batch 2) |
| **`AUD-B1-05`** | **Low** | Outbox record schema detail | Addendum §7.4–7.5 describes all transitions/fields in prose (`PENDING_RETRY`, `QUARANTINED`, error details, timestamps, retry count) cleanly, while omitting a compact TypeScript record interface (`{ schemaVersion, status, lessonId, sessionId, request, retryCount, lastHttpStatus, lastError, createdAtIso, updatedAtIso }`). | **No** | Yes (Step 2 client outbox DTO contract, if **`CL-04`** authorized) | **`CL-04`** (Batch 1 scope option) |
| **`AUD-B1-06`** | **Informational** | Evidence index & telemetry `\r` normalization | Six body-cited files (`telemetryCollector.ts`, `monotonicClock.ts`, `COLOR_TOKENS.md`, `lessons-v1.json`, `CURRICULUM_ROADMAP_SPECIFICATION.md`, `KeyTelemetryDto.java`) can be listed in the addendum's §12 summary index, and Step 2 `normalizeCanonicalKey` must match `KeyTelemetryDto.normalizeKeyChar` identically (`\r`/whitespace safety). | **No** | Yes (Step 2 documentation sync & key normalization test) | **None** |

---

## 9. Complete Decision Dependency Matrix

```mermaid
flowchart LR
    PO3["M4-PO-03: Layout & D2 Palette"] --> CUR3["CUR-03: Bundle 1 vs Bundle 2"]
    CUR3 -->|"Unlocks physical layout & CUR-VAL-10"| PO1["M4-PO-01: Shift Chords & A-Z"]
    CUR3 --> PO5["M4-PO-05: Grammar & CUR-VAL"]
    CUR3 --> PO8["M4-PO-08: Compat & Routes"]
    CUR3 --> PO4["M4-PO-04: Grand Capstone"]
    CUR3 --> CUR2["CUR-02: Alt A vs Alt B"]
    PO1 --> PO5
    PO1 --> PO8
    PO1 --> PO4
    PO1 --> CUR1["CUR-01: LES25 & M1/M2"]
    PO1 --> CUR2
    PO5 --> PO8
    PO5 --> PO4
    PO5 --> CUR5["CUR-05: Newline \\n"]
    PO2["M4-PO-02: 5-Stage & V3 DB"] --> CL1["CL-01: Early Exit Discard"]
    PO2 --> CL4["CL-04: Client Outbox"]
    PO2 --> PO6["M4-PO-06: Grading & Cap-A/B/C"]
    PO2 --> PO7["M4-PO-07: F5, Modals & Remed"]
    PO2 --> PO8
    PO2 --> PO4
    PO6 -->|"Zero-DDL Gate (Cap-B vs A/C)"| PO8
    PO6 --> PO4
    PO6 --> CUR6["CUR-06: +25 XP & R1/R2"]
    PO7 --> PO4
    PO7 --> CUR7["CUR-07: Capstone Remed"]
    PO4 --> CUR4["CUR-04: Timer 180/120/Untimed"]
    PO8 --> CUR8["CUR-08: MOD1-3 UX & Route"]
```

| Item | Can Decide Now? | Requires Earlier Decision(s) | Downstream Items Governed / Affected | Key Technical Coupling |
|---|---|---|---|---|
| **`M4-PO-02`** *(Batch 1)* | **Yes (Root)** | None | `CL-01`, `CL-04`, `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04`, `CUR-04`, `CUR-07` | Locks 5-stage runtime model vs scalar text; requires `<= 10,000`-ch non-truncating validation + `resetSession()` fix. |
| **`CL-01`** *(Batch 1)* | **Yes (w/ `PO-02 C`)** | `M4-PO-02` (`Option C`) | `M4-PO-07` (`Shift+F5` vs `F5`), `CL-04`, `useLearningStore` cleanup | Discarding uncommitted `Stages 1..k-1` + `Stage k` preserves `V3` atomic model & zero DB impact. |
| **`M4-PO-03`** *(Batch 1)* | **Yes (Root — Main Option & Palette)** | None | `CUR-03` (required to lock key matrix!), `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, `M4-PO-04` | Locks D2 `5`-color palette & `"en-US-ANSI-65"` architecture (`Option C`), while key matrix waits on `CUR-03`. |
| **`CUR-03`** *(Batch 1)* | **Yes (Root Sub-Choice)** | `M4-PO-03` (`Option C`) | **`M4-PO-01`**, **`M4-PO-05` (`CUR-VAL-10`)**, **`M4-PO-04`**, **`M4-PO-08`**, `D7` alignment | Resolves `60`-key vs `67–68`-key (`NOT VERIFIED` blocker) & `# > \ \|` `` ` `` `~` + `Escape` placement (`C2-Teach + C3-Compact-Esc` forbidden). |
| **`CL-04`** *(Batch 1 Scope)* | **Yes (Scope Option)** | `M4-PO-02` (`Option C`) | Step 2 frontend / Tauri Rust scope (`Option 1` vs `Option 2`), `AGENTS.md §6/§9/§12` | **`Recommended hardening`**; `0` `V5` DDL either way; `Option 2` adds narrow Rust AppData commands (`QUARANTINED` recovery for `400/403/404/409`). |
| **`M4-PO-01`** *(Batch 2)* | No (Needs Batch 1 `CUR-03`) | `M4-PO-03` + **`CUR-03`** | `M4-PO-05`, `M4-PO-08`, `M4-PO-04`, `CUR-01`, `CUR-02` | Sets `KeyChordSpec`, `Sub-1A/B` `A–Z` rule, mutually exclusive `CUR-02` `Alt A/B`, & conditional `M1` (`M2` **NOT ESTABLISHED**). |
| **`M4-PO-06`** *(Batch 2)* | No (Needs `PO-02`) | `M4-PO-02` | `M4-PO-04`, `M4-PO-08`, `CUR-06`, **Zero-`V5`-DDL Boundary (`CL-05`)** | `Cap-Option B` keeps `0` `V5` DDL; `Cap-Option A/C` forces `lesson_attempts` derived-query cascade risk OR **`V5 module_mastered` + backfill**. |
| **`M4-PO-05`** *(Batch 3)* | No | `M4-PO-01`, `M4-PO-03` + **`CUR-03`**, `M4-PO-06` (`CUR-VAL-12`) | `M4-PO-08`, `M4-PO-04`, `CUR-05` | Must share single `Sub-1A/B` & `Alt A/B` rule with `M4-PO-01` and lock `90/95/98` thresholds via `CUR-VAL-12`. |
| **`M4-PO-07`** *(Batch 3)* | No | `M4-PO-02`, `CL-01` | `M4-PO-04` (if timed Stage 5), `CUR-07`, `REG-15A–E` | Preserves `Option A` (`F5` Stage + `Shift+F5` Lesson + Pause `>10s`) vs `Option B` (immediate unguarded Pause Modal restart). |
| **`M4-PO-08`** *(Batch 3)* | No | `M4-PO-01`, `M4-PO-02`, `M4-PO-03`, `M4-PO-05`, `M4-PO-06` | `CUR-08`, Step 2 backend/frontend rollout | Keeps `@Nullable stages` un-normalized until post-`validateCatalog()`, freezes `24`-arg DTO, scopes Mod 4 strict vs `MOD1–3` Phase B. |
| **`M4-PO-04`** *(Batch 4)* | No (Synthesizes All) | `M4-PO-01,02,03,05,06,07` + **`CUR-03`** | `CUR-04`, `CUR-07`, final `MOD4_LES32` content | Must stay `<= 10,000` ch non-truncated, resolve R-Shift alpha gap, & align `180s`/`120s`/untimed timer. |
| **`CUR-01`..`CUR-08`** *(Companion Questions)* | Paired w/ parent `M4-PO-*` *(except `CUR-03` in Batch 1)* | `CUR-01` (`PO-01`), `CUR-02` (`PO-01`), **`CUR-03` (`PO-03` Batch 1!)**, `CUR-04` (`PO-04`), `CUR-05` (`PO-05`), `CUR-06` (`PO-06`), `CUR-07` (`PO-04`/`07`), `CUR-08` (`PO-08`) | Specific schema/UX rules (`M1` vs deferred `M2`, `Alt A` vs `Alt B`, Bundle 1 vs 2, `180s` vs `120s` vs `Untimed`, `\n` rule, `+25 XP` & `R1/R2`, Capstone remediation, `MOD1–3` & `/learning` route) | Never merge mutually exclusive pairs (`Alt A + Alt B`, `C2-Teach + C3-Compact-Esc`, `Sub-1A + Sub-1B`, `Timer-180 + Timer-120`). |

---

## 10. Consolidated Technical Recommendations and Trade-Offs

- **Recommended Batch 1 Technical Package *(Subject Strictly to Explicit PO Approval — NOT Selected)*:**
  1. **`M4-PO-02`:** **`Option C`** (5-stage hybrid + fallback `practiceText` + atomic `V3`) — solves `MOD4_LES29` `29.04s` XP failure (`BLK-01`), preserves `MOD1–3` & `V3`, avoids partial-stage DB tables; trades off mid-lesson RAM ephemerality (`CL-01`).
  2. **`CL-01`:** **`YES`** (confirmed early exit discards Stages `1..k-1` + Stage `k`; `0` DB/HTTP writes) — cleanly aligns with `V3` and preserves prior progress/XP/daily attempt slots.
  3. **`M4-PO-03`:** **`Option C`** (`"en-US-ANSI-65"` + approved D2 `5`-color palette `PO-253-02-D04` + non-color cues) — cleanly enforces D2 accessibility while delegating symbol/geometry boundary explicitly to `CUR-03`.
  4. **`CUR-03`:** **PO Selection Required (`Bundle 1` vs `Bundle 2`)** — Engineering notes **Bundle 1** minimizes Step 2 geometry/spec churn & protects Developer Mode boundary, whereas **Bundle 2** delivers full hardware 65% ANSI parity + unified `D7` matrix at higher Step 2 UI/curriculum cost (and requires defining `Escape` placement). **Either valid bundle works cleanly once explicitly chosen; `C2-Teach + C3-Compact-Esc` is forbidden.**
  5. **`CL-04`:** **Approve `Recommended hardening` Client Outbox for Step 2** — **Option 2 (Rust AppData JSON)** provides strongest OS restart/upgrade/site-data-clear durability alongside SQLite (requires narrow Rust commands); **Option 1 (WebView2 `IndexedDB`/`localStorage`)** minimizes Step 2 Rust work (`0` Rust edits) with browser-origin caveats. Both retain `400/403/404/409` safely in `QUARANTINED` diagnostic state without silent deletion.

---

## 11. Explicit PO Decision Record *(All Unchecked — For Product Owner Completion)*

> *Instructions: Mark `[x]` on selected options only. Leave unready Batches `2–4` for sequential review after Batch 1.*

### Batch 1 PO Sign-Off Controls (`PENDING PO APPROVAL`)
- **Decision 1 — `M4-PO-02` *(Select One)*:**  
  `[ ] Option A` *(Scalar Expansion)* &nbsp;|&nbsp; `[ ] Option B` *(Delete `practiceText`)* &nbsp;|&nbsp; `[ ] Option C` *(`stages[1..5]` + Fallback + Atomic `V3` — Recommended)*
- **Decision 2 — `CL-01` Early-Exit Behavior *(Select One)*:**  
  `[ ] YES` *(Discard all uncommitted `Stages 1..k-1` and `Stage k` on confirmed early exit; Pause retains — Recommended)* &nbsp;|&nbsp; `[ ] NO` *(Require partial-stage persistence / expanded scope)*
- **Decision 3 — `M4-PO-03` *(Select One)*:**  
  `[ ] Option A` *(`47+Space` Full)* &nbsp;|&nbsp; `[ ] Option B` *(`94` Chars Mod 4)* &nbsp;|&nbsp; `[ ] Option C` *(`"en-US-ANSI-65"` + Mandatory `D2` `5`-Color Palette & Non-Color Cues — Recommended)*
- **Decision 4 — `CUR-03` *(Required if `M4-PO-03 Option C` Selected — Undecided; Select One)*:**  
  `[ ] Bundle 1` *(`C1-Remove` + `C2-DevOnly` + `C3-Compact-Esc`: `60`-key matrix w/ `Escape` R1 C1; defer `# > \ \|` `` ` `` `~` & `D7` sync)*  
  `[ ] Bundle 2` *(`C1-Keep` + `C2-Teach` + `C3-Full65`: retain `# >`, teach `\ \|` `` ` `` `~`, full `65%` matrix + `D7` harmonization; **Must specify dedicated `Escape` slot:** `_______________________`)*
- **Decision 5 — `CL-04` Client Outbox Hardening *(Step 2 Scope Option — Select One)*:**  
  `[ ] Include Option 1` *(WebView2 `IndexedDB` / `localStorage` + `QUARANTINED` diagnostic handling — `0` Rust changes)*  
  `[ ] Include Option 2` *(Rust-Managed Tauri AppData JSON + narrow validated Tauri commands + `QUARANTINED` diagnostic handling)*  
  `[ ] Defer` *(No persistent outbox; retain in-memory retry only while mounted)*
- **Non-Blocking Audit Observations Acknowledgment (`AUD-B1-01`–`06`):**  
  `[ ] Acknowledged` *(Track `AUD-B1-02`..`05` into Step 2 implementation/planning tasks and `AUD-B1-01`/`06` into doc sync)*

- **Product Owner Name / Signature:** `______________________________________________` &nbsp;&nbsp; **Date:** `____-__-__`
- **Planning vs. Implementation Gate Check *(Mandatory)*:**  
  `[ ] Recorded as Batch 1 PO Policy Decisions Only (Batches 2–4 Still Pending; Step 2 Implementation Remains NOT AUTHORIZED)`

---

## 12. Outstanding Questions and Downstream Implications

1. **Immediate Batch 1 Gate:** Resolving **`CUR-03`** (`Bundle 1` vs `Bundle 2` + `Escape` placement if `Bundle 2`) is mandatory before `"en-US-ANSI-65"` exits `NOT VERIFIED` status or unblocks `M4-PO-01` and `M4-PO-05`.
2. **Remaining Decisions (Batches `2–4` — `PENDING PO APPROVAL` / `PENDING PO REVIEW`):**
   - **Batch 2:** `M4-PO-01` (`Option A/B/C`, `Sub-1A/B`, `Sub-2A/B/C`, **`CUR-02`** `Alt A` vs `Alt B`, **`CUR-01`**, `Model M1` vs unestablished `Model M2`); **`M4-PO-06`** (`Part 1 Option A/B/C`, **`Cap-Option A/B/C`** determining zero-`V5`-DDL vs `V5 module_mastered`/derived query, **`CUR-06A/B`**, **`CUR-06 R1/R2`** UI vs backend accuracy rounding).
   - **Batch 3:** `M4-PO-05` (`Option A/B`, **`CUR-05A/B`** `\n` handling); **`M4-PO-07`** (`REG-15A` primary scope, `REG-15B` `#1–#9` incl. `#3A` Allow `F5` vs. `#3B` Suppress `F5`/`Ctrl+R` in Pause Modal per `V3#L242` (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L242`), `REG-15C` Pause Modal button `Option A` vs `Option B`, `REG-15D #10`, `REG-15E` pre-Step-2 bug gate); **`M4-PO-08`** (`Option A/B/C`; `Sub-Choice 1` Legacy `MOD1–3` UI [`Sub-1A` single-stage legacy UI / `Sub-1B` `"Stage 1/1"` `SCR-303` frame / `Sub-1C` `160` `MOD1–3` stages upfront]; `Sub-Choice 2` Route Compatibility [`Sub-2A` harmonize SPA to D5 `/learning/*` w/ `/learning-mode` redirect / `Sub-2B` standardize D5 docs on `/learning-mode/*` w/ `/learning` redirect] — companion PO preference question **`CUR-08`**).
   - **Batch 4:** `M4-PO-04` (`Option A/B/C`, **`CUR-04`** `Timer-180` vs `Timer-120` vs `Timer-Untimed`, `RShift-*`, **`CUR-07A`** vs `CUR-07B` Capstone Stage 4 remediation).
3. **Platform Packaging Path Alignment Note:** Remember `desktop/src-tauri/src/lib.rs#L76` / [`manager.rs#L162`](../../desktop/src-tauri/src/backend/manager.rs#L162) use `dirs::data_dir()` (`%APPDATA%`), whereas [`application.yml#L5`](../../backend/src/main/resources/application.yml#L5) fallback & canonical `DATABASE.md#L29,L36` (and legacy `docs/DATABASE.md#L29`) cite `%LOCALAPPDATA%` — align during Step 2 / `REV-03` packaging if `CL-04 Option 2` or installer paths are finalized.

---

## 13. Governance Restrictions and Next Steps

| Governance Gate | Preserved Authoritative Status |
|---|---|
| `REV-01` & `REV-02` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `REV-03` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Step 1` | **NOT ACCEPTED** |
| `Stage 2.5.3 Step 2` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Steps 3–4` | **NOT AUTHORIZED** |
| `M4-PO-01` through `M4-PO-08` | **PENDING PO APPROVAL** |
| `CUR-01` through `CUR-08` | **PENDING PO REVIEW** |
| `PO-253-02` | **DESIGN AND TECHNICAL PLANNING ONLY** |

- **Recommended Next Sequence After PO Signs Batch 1:**
  1. Record Batch 1 PO decisions (`M4-PO-02`, `CL-01`, `M4-PO-03`, `CUR-03`, `CL-04`).
  2. Review and decide **Batch 2 (`M4-PO-01`, `M4-PO-06`, `CUR-01`, `CUR-02`, `CUR-06`)**, followed sequentially by **Batch 3 (`M4-PO-05`, `M4-PO-07`, `M4-PO-08`, `CUR-05`, `CUR-08`)** and **Batch 4 (`M4-PO-04`, `CUR-04`, `CUR-07`)**.
  3. Only after all `M4-PO` & `CUR` items and `REV-03` / `Step 1` gates are resolved by the Product Owner may a separate written work order authorize Step 2 implementation.

---

## 14. Source Evidence Index

1. [`STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md`](STAGE_2_5_3_BATCH_1_FINAL_TECHNICAL_CLARIFICATION_ADDENDUM.md#L1-L461) (`461` lines, `71,976` bytes)
2. [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md#L1-L342) (`342` lines, `63,688` bytes)
3. `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md#L1-L605` (`605` lines, `106,644` bytes — verified at `design/planning/stage_2_5/`)
4. `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L1-L390` (`390` lines, `58,915` bytes)
5. `design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L1-L215` (`215` lines, `20,154` bytes)
6. [`D7_ASSET_REQUIREMENTS.md`](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L1-L117) (`117` lines, `8,301` bytes)
7. `API_CONTRACT.md#L1-L990` (`990` lines, `34,092` bytes)
8. [`AGENTS.md`](../../AGENTS.md#L1-L332) (`332` lines, `17,830` bytes)
9. **Supporting Code, Specs & Migrations Inspected:** `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L48-L641`, `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37`, `backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L70-L115`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L13-L56`, `backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java#L17-L95`, `backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java#L15-L128`, `backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L24-L97`, `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59`, [`application.yml`](../../backend/src/main/resources/application.yml#L1-L45), `backend/src/main/resources/curriculum/lessons-v1.json#L454-L591`, `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L10-L182`, `desktop/src/features/typing-test/components/TypingTestArena.tsx#L153-L867`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L519`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L106-L578`, `desktop/src/features/typing-engine/core/telemetryCollector.ts#L17-L140`, `desktop/src/features/typing-engine/core/monotonicClock.ts#L12-L40`, `desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L16-L35`, `desktop/src/services/api/apiClient.ts#L1-L123`, [`LearningMode.tsx`](../../desktop/src/pages/LearningMode.tsx#L1-L112), [`DeveloperMode.tsx`](../../desktop/src/pages/DeveloperMode.tsx#L13-L48), [`ThemeProvider.tsx`](../../desktop/src/app/providers/ThemeProvider.tsx#L12-L45), [`useShellStore.ts`](../../desktop/src/store/useShellStore.ts#L19-L45), `desktop/src-tauri/src/lib.rs#L11-L90`, [`manager.rs`](../../desktop/src-tauri/src/backend/manager.rs#L36-L167), [`tauri.conf.json`](../../desktop/src-tauri/tauri.conf.json#L1-L50), [`COLOR_TOKENS.md`](../../design/D2-design-system/COLOR_TOKENS.md#L68-L104), `design/D2-design-system/TYPING_COMPONENTS.md#L1-L70`, `design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L1-L40`, `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md#L330-L392`, [`STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md), [`STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md`](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md), `DATABASE.md#L1-L68`.
