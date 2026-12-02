# Stage 2.5.3 Batch 1 Final Technical Clarification Addendum *(Correction Audit Updated)*

**Typing Trainer — Windows Desktop Application | Stage 2.5.3 Learning Mode & Module 4 Governance**  
**Document Type:** Read-Only Final Technical Clarification Addendum *(Includes `2026-12-02` Correction Audit)*  
**Date:** `2026-12-02`  
**Companion Report:** [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md) (originally `339` lines / `65,679` bytes; now `342` lines after Git-hygiene link remediation).

> **Strict Read-Only & Authorization Boundary:** Strictly **READ-ONLY** technical clarification and documentation correction audit. Zero source files, frontend components, curriculum JSON (`lessons-v1.json`), design specs, API contracts, architecture docs, prior governance reports, or Flyway SQL migrations were modified; zero tests, builds, or migrations ran; Git state and every pre-existing working-tree change remain preserved untouched; zero `M4-PO` or `CUR` decisions are approved; and `Stage 2.5.3 Step 1` acceptance, `Step 2`, `Steps 3–4`, and `REV-03` remain blocked / **NOT AUTHORIZED**.

> **Historical Pre-Session Input Notice:** This addendum resolved pre-decision technical clarifications prior to the formal Batch 1 PO Decision Session (`2026-12-02`). Section 3 preserves the pre-session `PENDING PO APPROVAL` baseline; completed Batch 1 PO decisions (`5/5`) are authoritatively recorded in [STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md](STAGE_2_5_3_BATCH_1_PO_DECISION_SESSION_RECORD.md). Active Markdown links below resolve to committed repository files or Batch 1 governance siblings; backticked repository-relative paths denote uncommitted, modified, or separately grouped evidence excluded from this Batch 1 governance commit.


### Epistemic & Classification Legend
- **`VERIFIED`**: Directly observed in repository files, SQL DDL, JSON data, or approved baseline governance documents.
- **`NOT VERIFIED`**: Repository evidence does not establish a single unambiguous implemented or approved contract today.
- **`PROPOSED`**: Future design or technical contract required for an authorized Step 2 build (not currently implemented).
- **`ESTIMATED`**: Derived quantitative projection rather than runtime measurement.
- **`RECOMMENDED`**: Non-binding engineering guidance offered to the Product Owner.
- **`REQUIRES PO DECISION`**: Open product, curriculum, UX, or authorization choice reserved solely for the Product Owner.

---

## 1. Executive Summary

This corrected addendum updates **`CL-01` through `CL-05`** with verified source evidence and closes five audit corrections ahead of final Batch 1 Product Owner decisions:

1. **`CL-01` (Early-Exit Semantics & Corrected `M4-PO-07` Terminology):** On confirmed early exit before Stage 5 completes, **ALL** temporary uncommitted attempt data—both completed in-memory `Stages 1..k-1` and incomplete `Stage k`—is discarded cleanly (`0` SQLite writes; previously persisted `learning_progress`, `lesson_attempts`, XP, daily counters, and `user_reward_ledger` remain `100%` preserved). **Correction Applied:** Removed the erroneous association between **Full-Lesson Reset** and **`M4-PO-07 Option B`**. Preserved the exact established distinction without approving or reinterpreting either option: **`Option A`** = `F5` Stage Reset (w/ `Shift+F5` Full-Lesson Reset under `REG-15A Option 1` + `#4` and consistent `>10s` Pause Modal guard under `REG-15C Option A`); **`Option B`** = immediate, unguarded Pause Modal restart behavior (`REG-15C Option B`).
2. **`CL-02` (`en-US-ANSI-65` Physical Inventory — `NOT VERIFIED` & Exact Enumerated IDs):** Explicitly reports **`NOT VERIFIED`** for `"en-US-ANSI-65"` (`0` occurrences in source; `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93` depicts **`60` keycaps** incl. `Escape` at R1 C1 vs. [D7_ASSET_REQUIREMENTS.md#L34-L40](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) depicting **`67` keycaps** incl. ``[~`]`` at R1 C1 + `7` nav/arrows and omitting `Escape`). **Correction Applied:** Replaced all ambiguous range shorthand (`KeyQ..KeyT`, `KeyA..KeyG`, `KeyZ..KeyB`, `Digit1..Digit5`, `Digit6..Digit0`) with **individually enumerated** `KeyboardEvent.code` identifiers in physical left-to-right row order, and explicitly separated rendered physical keycaps (specifically **`Fn`** in Row 5 Col 6) from keys that reliably emit runtime browser `KeyboardEvent`s. Keeps `CUR-03` (`Bundle 1` vs `Bundle 2`) explicitly unresolved.
3. **`CL-03` (Frontend 5-Stage Contract & Non-Truncating Passage Validation):** Marks `desktop/src/features/learning/`, `useLearningStore`, and `learningService.ts` as **NOT IMPLEMENTED**. Defines the 12-point **`PROPOSED`** contract built around `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L13-L56` and `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298` (`durationSeconds >= 30.0 && correctCharacters / 5.0 >= 20.0`, i.e., `100` correct chars min, NOT a `20 WPM` speed gate). **Correction Applied:** Removed `.slice(0, 10000)` silent truncation from `buildAtomicLessonSubmission()`; replaced with explicit pre-submit length validation blocking `passage > 10,000` characters cleanly without silently discarding content.
4. **`CL-04` (Crash Recovery & Non-Destructive Outbox Classification — `Recommended hardening`):** Classifies client outbox strictly as **`Recommended hardening`**, clarifies that `desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L103`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L225-L286` is strictly a Typing Test reference pattern (in-memory while mounted — NOT proof of Learning Mode retry today), evaluates Tauri 2 / WebView2 storage durability across app restarts (`localStorage`/`IndexedDB` vs. Tauri-managed AppData JSON file), and **Corrects terminal `400`/`403`/`404`/`409` handling** so pending completed attempts are **never silently deleted**—instead transitioned into a recoverable `QUARANTINED` diagnostic state.
5. **`CL-05` (`M4-PO-06` Zero-`V5`-DDL Re-Examination Across `V1–V4`):** **Correction Applied:** Re-examined `learning_progress` (`is_completed`, `best_*`) alongside `lesson_attempts.capstone_passed` (`V3#L37`) rather than forcing a blanket claim. Concludes: (`a`) `M4-PO-02 C`, Early-Exit, `M4-PO-03 C`, `CUR-03`, and client outbox are independently **`V5`-free**; (`b`) under `Cap-Option A/C`, `learning_progress` alone is **insufficient** (`is_completed` overload + cross-attempt `best_wpm`/`best_accuracy` false mastery), while deriving `capstonePassed` from `lesson_attempts.capstone_passed` is *SQLite-possible* **only under strict immutability** yet exhibits serious split-truth / `ON DELETE CASCADE` (`V3#L49`) / `is_completed` overloading risks—precisely justifying `V5` `module_mastered` + backfill if `Cap-Option A/C` is chosen, whereas `Cap-Option B` remains cleanly zero-DDL.

---

## 2. Reference to the Original Batch 1 Clarification Report

- **Companion Report:** [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md) (`339` lines, `65,679` bytes — preserved unmodified).
- **Relationship:** The original report framed Batch 1 foundation findings (`B1-C01`–`B1-C06`). This corrected addendum supplies the final audited answers for `CL-01`–`CL-05` without touching that earlier file.

---

## 3. Current Provisional PO Selection Register *(Unchanged — NOT Final Approvals)*

| Decision Item | Current Provisional Position *(Do NOT Mark Approved)* | Status |
|---|---|---|
| **`M4-PO-02`** | **Option C *(Provisional)*** — `stages[1..5]`, fallback `practiceText`, `MOD1–3` safe, atomic `V3`, zero `V5` DDL | `PENDING PO APPROVAL` |
| **`M4-PO-02` Early Exit** | **Discard incomplete attempt data on confirmed early exit *(Provisional)*** (`CL-01` full uncommitted attempt scope) | `PENDING PO APPROVAL` |
| **`M4-PO-03`** | **Option C *(Provisional)*** — `layoutId: "en-US-ANSI-65"`, explicit symbol scope, D2 `5`-color palette (`Mint, Cream, Rose, Lavender, Slate`), non-color cues | `PENDING PO APPROVAL` |
| **`CUR-03`** | **Undecided** — PO must choose **Bundle 1** vs **Bundle 2** (`C2-Teach + C3-Compact-Esc` forbidden) | `PENDING PO REVIEW` |

---

## 4. `CL-01`: Exact Early-Exit Semantics & Corrected `M4-PO-07` Terminology

### 4.1 Evaluation of the Proposed Early-Exit Rule
**Evaluated Rule:** *"On confirmed early exit, discard all temporary data belonging to the current uncommitted lesson attempt, including completed in-memory stages and the incomplete current stage. Preserve all previously persisted lesson progress, XP, reward ledger entries and completed attempts."*

- **Classification:** **`VERIFIED` Backend/Schema Alignment / `PROPOSED` Step 2 Contract / `REQUIRES PO DECISION` Confirmation.**
- **Compatibility Evidence:** Matches `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L7-L59` (no partial-stage persistence tables), `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L236-L474` (single atomic Stage 5 commit), `API_CONTRACT.md#L966`, and `design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L169`.

### 4.2 Corrected `M4-PO-07` Terminology Distinction *(Preserved Neutrally — Neither Option Approved)*
Per `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L234-L249` and the `M4-PO-07` Pause Modal restart clarification:
- **`M4-PO-07 Option A`** (`REG-15A Option A [1]` + `#4` + `REG-15C Option A`): **`F5` = Stage Reset** (resets only current Stage `k` while preserving completed in-memory `Stages 1..k-1`, `F1`, and `F2` via `#10`, with `>10s` active-stage confirmation shared across `F5`, `Ctrl+R`, toolbar, and Pause Modal `[ Restart Stage ]`) **AND `Shift+F5` / `[ Restart Lesson ]` = Full-Lesson Reset** (clears `Stages 1..k-1` + Stage `k`, returns to Stage `1`, w/ cumulative lesson `>10s` guard).
- **`M4-PO-07 Option B`** (as reconciled for Pause Modal restart behavior under `#3B` / `REG-15C Option B`): **Immediate, unguarded Pause Modal restart behavior** — clicking `[ Restart Stage ]` inside the Pause Modal executes immediately without `>10s` confirmation (`desktop/src/features/typing-test/components/TypingTestArena.tsx#L804-L810` direct `handleRestart` pattern). **Full-Lesson Reset is `Shift+F5` / explicit `[ Restart Lesson ]` (part of `Option A` + `#4`), NOT `M4-PO-07 Option B`.** *(Note: Separate primary shortcut option `REG-15A Option 2`—repurposing unmodified `F5` itself to always wipe to Stage 1—remains an independent pending primary choice on V3#L236, also distinct from Pause Modal `Option B`.)*

### 4.3 Behavior Across All 8 Early-Exit / In-Session Items
1. **Completed but not yet persisted stages (`Stages 1..k-1`):** Retained ephemerally inside planned `useLearningStore` during active play, Pause/Resume, and single-Stage `F5` Reset (`M4-PO-07 Option A` `#10`), and **completely discarded** on Confirmed Early Exit or `Shift+F5` / `[ Restart Lesson ]` Full-Lesson Reset (`0` SQLite persistence).
2. **Currently incomplete stage (`Stage k`):** Cleared from `useTypingEngineStore` (`clock`, `metrics`, `characters`, `telemetryCollector`) on Confirmed Early Exit, Single-Stage Reset, or Full-Lesson Reset.
3. **Previously persisted lesson progress:** **100% preserved untouched** (`is_unlocked`, `is_completed`, `best_stars`, `best_wpm`, `best_accuracy`, `total_attempts`, `lesson_attempts`, `user_gamification`, `user_reward_ledger`, `typing_sessions`, daily seconds/attempt counter).
4. **Confirmed early exit (`Stages 1–4` or incomplete `Stage 5`):** Clears BOTH `Stages 1..k-1` snapshots AND incomplete `Stage k` temporary state; fires `0` HTTP requests; returns cleanly to `SCR-301`/`SCR-302`.
5. **Pause and resume (`Esc` -> Pause Modal -> Resume):** Preserves BOTH `Stages 1..k-1` snapshots AND active `Stage k` buffer/clock (`MonotonicClock.pause()/resume()` + `TelemetryCollector.resetTimingAnchor()`); `0` data lost.
6. **Single-stage restart (`Stage k` only under `M4-PO-07 Option A`):** Resets **only incomplete `Stage k`** (w/ `>10s` active-stage confirmation guard; under `M4-PO-07 Option B`, Pause Modal restart button executes immediately without the `>10s` guard) while keeping `Stages 1..k-1` snapshots + `F1`/`F2` intact (`#10`).
7. **Full-lesson reset (`Shift+F5` / explicit `[ Restart Lesson ]` under `M4-PO-07 Option A + #4`):** Resets **both `Stages 1..k-1` snapshots AND incomplete `Stage k`** cleanly back to Stage `1` (`#10` `Stages 1..k-1` preservation does **NOT** apply), fires `0` backend requests, and preserves prior DB state.
8. **Successful Stage 5 completion:** Merges completed `Stages 1..4` + finished `Stage 5` ONCE into one `LessonCompletionRequest`, persists atomically (`201`/`200`), and clears temporary session buffers upon leaving the scorecard.

### 4.4 `CL-01` State-Transition Table (`[VERIFIED]` Engine FSM + `[PROPOSED]` `useLearningStore`)

| Current State | User Action | Temporary Data Retained or Discarded (`Stages 1..k-1`, `Stage k`, `F1/F2`) | Persistent Data Affected (`V3`/`V2`/`V1`) | Expected Next State |
|---|---|---|---|---|
| **In-Drill `Stage k` (`RUNNING` or `PAUSED`)** | **Confirmed Early Exit** *(Exit Modal / `Ctrl+3` confirmed)* | **`Stages 1..k-1`: DISCARDED.** **`Stage k`: DISCARDED.** (`useLearningStore` cleared; `useTypingEngineStore.resetSession()`). | **None (`0` HTTP calls).** Prior `learning_progress`, `attempts`, XP, ledger `100%` intact. | **`SCR-301` (`IDLE`)**; next attempt starts Stage `1/5`. |
| **In-Drill `Stage k` (`RUNNING`)** | **Pause (`Esc` / Pause Btn)** -> **Resume (`Space`/`Esc`/Btn)** | **`Stages 1..k-1`: RETAINED.** **`Stage k`: RETAINED.** (`MonotonicClock.pause()/resume()` excludes pause gap; `F1/F2` retained). | **None.** | **`RUNNING` at Stage `k` cursor** after `3s` countdown (`STATES#L73-80`). |
| **In-Drill `Stage k` (`RUNNING` or `PAUSED`)** | **Stage Restart (`F5` / `Ctrl+R` / Toolbar; Pause Modal `[ Restart Stage ]`: guarded under `Option A`, immediate/unguarded under `Option B`)** | **`Stages 1..k-1`: RETAINED** (`#10` raw counts, `ms`, `KeyTelemetrySummary[]`). **`Stage k`: DISCARDED** (`Stage k basePassage` reloaded). `F1/F2`: **RETAINED**. | **None.** | **`Stage k` `IDLE`** at char index `0`. |
| **In-Drill `Stage k` (`RUNNING` / Modal)** | **Full-Lesson Reset (`Shift+F5` / explicit `[ Restart Lesson ]` under `Option A` + `#4`)** | **`Stages 1..k-1`: DISCARDED.** **`Stage k`: DISCARDED.** (`F1/F2` in-screen toggles preserved). | **None.** Prior DB state preserved `100%`. | **`Stage 1` `IDLE`** at char index `0`. |
| **In-Drill `Stage 5` (`RUNNING`)** | **Completes Final Character / Timer Expires (`Stage 5 COMPLETED`)** | **Stages `1..5` merged cleanly into 1 `LessonCompletionRequest`** (`sessionId` frozen); cleared after completion navigation/ack. | **1 Atomic Commit (`POST .../complete`):** `typing_sessions`, `key_telemetry`, `lesson_attempts`, `learning_progress`, `user_reward_ledger`, `user_gamification`. | **`Scorecard` (`SCR-303`/`SCR-304`)** -> `Next Lesson` / `Next Module`. |

### 4.5 Explicit Audit of Existing Reset & Abort Behavior Conflicts (`VERIFIED`)
1. **`abortSession()` (`useTypingEngineStore.ts#L542-550`) Does NOT Fully Clear State:** Setting `engineState: 'ABORTED'` calls `clock.reset()` (`#L548`), **but leaves non-empty `characters`, `cursorIndex`, `metrics`, `rawIkis`, `targetText`, and `telemetryCollector` in Zustand memory**, AND **`initializeSession()#L108-L112` throws if `engineState !== 'IDLE'`**. Confirmed Early Exit **MUST invoke `resetSession()`** (not `abortSession()` alone) and clear planned `useLearningStore`.
2. **Timed `resetSession()` (`#L552-578`) Retaining `continuationPassage` (`BLK-04`):** After `continuationPassage` (`#L321-L348`) (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L321-L348`), `resetSession()` rebuilds from mutated `targetText` (`#L553,L560`) and omits restoring `targetText: basePassage` in `set({...})` (`#L567-577`). Step 2 MUST fix `#L553,L560,#L567-577`.
3. **`resetSession()` (`#L557-L558`) Clearing Engine `clock` & `telemetryCollector`:** Conflicts with `#10` ONLY if `useLearningStore` fails to snapshot `Stages 1..k-1` prior to calling `resetSession()` for Stage `k+1` or Stage `k` retry. Does NOT conflict with `Shift+F5` Full-Lesson Reset or Confirmed Early Exit.

---

## 5. `CL-02`: Authoritative `en-US-ANSI-65` Physical Keyboard Inventory & Runtime Event Boundary

### 5.1 Verification Verdict: **`NOT VERIFIED`** as a Single Unambiguous Layout Today
- **`VERIFIED`:** The exact string `"en-US-ANSI-65"` occurs **`0` times** in `desktop/src/` or `backend/src/` ([useShellStore.ts#L34](../../desktop/src/store/useShellStore.ts#L34) shows `"QWERTY • US"` only).
- **Contradictory Repository Layouts (`60`-Key vs `67`-Key Discrepancy Remains Explicitly Unresolved):**
  1. **Implemented `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93`, `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L139` & `design/D2-design-system/TYPING_COMPONENTS.md#L13-L20`:** Renders **`60` physical keycaps** (`46` Row `1–4` printable + `1` Space = `47` unshifted inputs; `Escape` at R1 C1; `5` controls; `8` modifiers; `0` nav/arrows), labeled `"65%"`.
  2. **[D7_ASSET_REQUIREMENTS.md#L22](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L22), [#L34-L40](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40):** Depicts **`67` physical keycaps** (`47` Row `1–4` printable incl. `[~`]`` at R1 C1 + `1` Space = `48` unshifted inputs; `4` controls **omitting `Escape`**; `8` modifiers; `7` nav/arrows).
- **Decisions Still `REQUIRES PO DECISION` (Neither `Bundle 1` Nor `Bundle 2` Selected):**
  1. **`CUR-03` (`Bundle 1` vs `Bundle 2`):** Compact `60`-key matrix (`Bundle 1 C3-Compact-Esc`) vs `C3-Full65` (`Bundle 2`).
  2. **If `Bundle 2` Selected — `Escape` Placement (`NOT VERIFIED` in `D7`):** Whether `Escape` becomes a **`68`th keycap** or hardware top-bar control.
  3. **`CUR-02` Spacebar Thumb Representation (`Alt A` vs `Alt B`):** Single unified `'Space'` (`Alt B`) vs Left/Right thumb identity (`Alt A`).

### 5.2 Complete Row-by-Row Enumerated Physical Inventory *(Grounded Strictly in Implemented `VirtualKeyboard.tsx#L17-L93` `60`-Key Matrix)*
*(Does **NOT** select `CUR-03 Bundle 1` or `Bundle 2`. Every single physical keycap is enumerated individually in exact left-to-right physical row order with **zero range shorthand**, alongside runtime DOM event reliability.)*

#### Exact Counts (`60`-Key Base Matrix) & Exclusions
- **Physical Keycaps Counted:** **`60` keycaps** (`Row 1: 14`, `Row 2: 14`, `Row 3: 13`, `Row 4: 12`, `Row 5: 7`).
- **Exclusions (`VERIFIED`):** Strictly excludes mechanical stabilizers, switches, plate, CNC case, and spacers (`6.25u` Spacebar, `2.25u` Enter/Left Shift, Backspace count as `1` keycap unit each).
- **Breakdown:** `46` Row `1–4` printable keys + `1` Spacebar (`47` unshifted printable inputs; `92` non-space ASCII glyphs + Space = `93`) + `8` modifiers (`ShiftLeft`, `ShiftRight`, `ControlLeft`, `MetaLeft`, `AltLeft`, `AltRight`, `Fn`, `ControlRight`) + `5` non-printable controls (`Escape`, `Backspace`, `Tab`, `CapsLock`, `Enter`) + `0` navigation/arrow/`F1–F12` keys = **`60`**.

#### Row 1 (`14` Keycaps — Col 1 to Col 14 Left-to-Right)
| Row/Col | `PROPOSED` `physicalKeyId` (`KeyboardEvent.code`) | Unshifted / Shifted | Class | Runtime DOM `KeyboardEvent` Behavior (`VERIFIED` Engine / WebView2 Boundary) | D2 5-Color Zone & Finger |
|---|---|---|---|---|---|
| **R1 C1** | `"Escape"` *(Bundle 2 `D7#L35`: `"Backquote"` `` ` ``/`~`)* | `Esc` *(Control)* | Control *(Bdl 2: Printable)* | Reliably emits `keydown` (`code: 'Escape'`); pauses arena (`desktop/src/features/typing-engine/hooks/useKeystrokeCapture.ts#L47`); **`IGNORED`** in `desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L42` | `Lavender` — `L-Pinky` |
| **R1 C2** | `"Digit1"` | `'1'` / `'!'` | Printable | Reliably emits `keydown` (`code: 'Digit1'`, `PRINTABLE`) | `Lavender` — `L-Pinky` |
| **R1 C3** | `"Digit2"` | `'2'` / `'@'` | Printable | Reliably emits `keydown` (`code: 'Digit2'`, `PRINTABLE`) | `Rose` — `L-Ring` |
| **R1 C4** | `"Digit3"` | `'3'` / `'#'` | Printable | Reliably emits `keydown` (`code: 'Digit3'`, `PRINTABLE`) | `Cream` — `L-Middle` |
| **R1 C5** | `"Digit4"` | `'4'` / `'$'` | Printable | Reliably emits `keydown` (`code: 'Digit4'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R1 C6** | `"Digit5"` | `'5'` / `'%'` | Printable | Reliably emits `keydown` (`code: 'Digit5'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R1 C7** | `"Digit6"` | `'6'` / `'^'` | Printable | Reliably emits `keydown` (`code: 'Digit6'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R1 C8** | `"Digit7"` | `'7'` / `'&'` | Printable | Reliably emits `keydown` (`code: 'Digit7'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R1 C9** | `"Digit8"` | `'8'` / `'*'` | Printable | Reliably emits `keydown` (`code: 'Digit8'`, `PRINTABLE`) | `Cream` — `R-Middle` |
| **R1 C10** | `"Digit9"` | `'9'` / `'('` | Printable | Reliably emits `keydown` (`code: 'Digit9'`, `PRINTABLE`) | `Rose` — `R-Ring` |
| **R1 C11** | `"Digit0"` | `'0'` / `')'` | Printable | Reliably emits `keydown` (`code: 'Digit0'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R1 C12** | `"Minus"` | `'-'` / `'_'` | Printable | Reliably emits `keydown` (`code: 'Minus'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R1 C13** | `"Equal"` | `'='` / `'+'` | Printable | Reliably emits `keydown` (`code: 'Equal'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R1 C14** | `"Backspace"` | `⌫` | Control | Reliably emits `keydown` (`code: 'Backspace'`, `BACKSPACE`) | `Lavender` — `R-Pinky` |

#### Row 2 (`14` Keycaps — Col 1 to Col 14 Left-to-Right in Exact QWERTY Order)
| Row/Col | `PROPOSED` `physicalKeyId` (`KeyboardEvent.code`) | Unshifted / Shifted | Class | Runtime DOM `KeyboardEvent` Behavior | D2 5-Color Zone & Finger |
|---|---|---|---|---|---|
| **R2 C1** | `"Tab"` | `Tab` | Control | Reliably emits `keydown` (`code: 'Tab'`, `preventDefault()`, `TAB`) | `Lavender` — `L-Pinky` |
| **R2 C2** | `"KeyQ"` | `'q'` / `'Q'` | Printable | Reliably emits `keydown` (`code: 'KeyQ'`, `PRINTABLE`) | `Lavender` — `L-Pinky` |
| **R2 C3** | `"KeyW"` | `'w'` / `'W'` | Printable | Reliably emits `keydown` (`code: 'KeyW'`, `PRINTABLE`) | `Rose` — `L-Ring` |
| **R2 C4** | `"KeyE"` | `'e'` / `'E'` | Printable | Reliably emits `keydown` (`code: 'KeyE'`, `PRINTABLE`) | `Cream` — `L-Middle` |
| **R2 C5** | `"KeyR"` | `'r'` / `'R'` | Printable | Reliably emits `keydown` (`code: 'KeyR'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R2 C6** | `"KeyT"` | `'t'` / `'T'` | Printable | Reliably emits `keydown` (`code: 'KeyT'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R2 C7** | `"KeyY"` | `'y'` / `'Y'` | Printable | Reliably emits `keydown` (`code: 'KeyY'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R2 C8** | `"KeyU"` | `'u'` / `'U'` | Printable | Reliably emits `keydown` (`code: 'KeyU'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R2 C9** | `"KeyI"` | `'i'` / `'I'` | Printable | Reliably emits `keydown` (`code: 'KeyI'`, `PRINTABLE`) | `Cream` — `R-Middle` |
| **R2 C10** | `"KeyO"` | `'o'` / `'O'` | Printable | Reliably emits `keydown` (`code: 'KeyO'`, `PRINTABLE`) | `Rose` — `R-Ring` |
| **R2 C11** | `"KeyP"` | `'p'` / `'P'` | Printable | Reliably emits `keydown` (`code: 'KeyP'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R2 C12** | `"BracketLeft"` | `'['` / `'{'` | Printable | Reliably emits `keydown` (`code: 'BracketLeft'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R2 C13** | `"BracketRight"` | `']'` / `'}'` | Printable | Reliably emits `keydown` (`code: 'BracketRight'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R2 C14** | `"Backslash"` | `'\\'` / `'\|'` | Printable | Reliably emits `keydown` (`code: 'Backslash'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |

#### Row 3 (`13` Keycaps — Col 1 to Col 13 Left-to-Right in Exact ASDF Order)
| Row/Col | `PROPOSED` `physicalKeyId` (`KeyboardEvent.code`) | Unshifted / Shifted | Class | Runtime DOM `KeyboardEvent` Behavior | D2 5-Color Zone & Finger |
|---|---|---|---|---|---|
| **R3 C1** | `"CapsLock"` | `CapsLock` | Modifier/Ctrl | Reliably emits `keydown` (`code: 'CapsLock'`, `MODIFIER` `0` strokes) | `Lavender` — `L-Pinky` |
| **R3 C2** | `"KeyA"` | `'a'` / `'A'` | Printable | Reliably emits `keydown` (`code: 'KeyA'`, `PRINTABLE`) | `Lavender` — `L-Pinky` |
| **R3 C3** | `"KeyS"` | `'s'` / `'S'` | Printable | Reliably emits `keydown` (`code: 'KeyS'`, `PRINTABLE`) | `Rose` — `L-Ring` |
| **R3 C4** | `"KeyD"` | `'d'` / `'D'` | Printable | Reliably emits `keydown` (`code: 'KeyD'`, `PRINTABLE`) | `Cream` — `L-Middle` |
| **R3 C5** | `"KeyF"` | `'f'` / `'F'` | Printable | Reliably emits `keydown` (`code: 'KeyF'`, `PRINTABLE`) | `Mint` — `L-Index` *(homing ridge)* |
| **R3 C6** | `"KeyG"` | `'g'` / `'G'` | Printable | Reliably emits `keydown` (`code: 'KeyG'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R3 C7** | `"KeyH"` | `'h'` / `'H'` | Printable | Reliably emits `keydown` (`code: 'KeyH'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R3 C8** | `"KeyJ"` | `'j'` / `'J'` | Printable | Reliably emits `keydown` (`code: 'KeyJ'`, `PRINTABLE`) | `Mint` — `R-Index` *(homing ridge)* |
| **R3 C9** | `"KeyK"` | `'k'` / `'K'` | Printable | Reliably emits `keydown` (`code: 'KeyK'`, `PRINTABLE`) | `Cream` — `R-Middle` |
| **R3 C10** | `"KeyL"` | `'l'` / `'L'` | Printable | Reliably emits `keydown` (`code: 'KeyL'`, `PRINTABLE`) | `Rose` — `R-Ring` |
| **R3 C11** | `"Semicolon"` | `';'` / `':'` | Printable | Reliably emits `keydown` (`code: 'Semicolon'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R3 C12** | `"Quote"` | `"'"` / `'"'` | Printable | Reliably emits `keydown` (`code: 'Quote'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R3 C13** | `"Enter"` | `Enter ↵` | Control | Reliably emits `keydown` (`code: 'Enter'`, `ENTER`) | `Lavender` — `R-Pinky` |

#### Row 4 (`12` Keycaps — Col 1 to Col 12 Left-to-Right in Exact ZXCV Order)
| Row/Col | `PROPOSED` `physicalKeyId` (`KeyboardEvent.code`) | Unshifted / Shifted | Class | Runtime DOM `KeyboardEvent` Behavior | D2 5-Color Zone & Finger |
|---|---|---|---|---|---|
| **R4 C1** | `"ShiftLeft"` *(fixes `#L70` `.key: 'Shift'`)* | `Shift` | Modifier | Reliably emits `keydown` (`code: 'ShiftLeft'`, `MODIFIER` `0` strokes; needs Step 2 `code`/`shiftKey` capture) | `Lavender` — `L-Pinky` |
| **R4 C2** | `"KeyZ"` | `'z'` / `'Z'` | Printable | Reliably emits `keydown` (`code: 'KeyZ'`, `PRINTABLE`) | `Lavender` — `L-Pinky` |
| **R4 C3** | `"KeyX"` | `'x'` / `'X'` | Printable | Reliably emits `keydown` (`code: 'KeyX'`, `PRINTABLE`) | `Rose` — `L-Ring` |
| **R4 C4** | `"KeyC"` | `'c'` / `'C'` | Printable | Reliably emits `keydown` (`code: 'KeyC'`, `PRINTABLE`) | `Cream` — `L-Middle` |
| **R4 C5** | `"KeyV"` | `'v'` / `'V'` | Printable | Reliably emits `keydown` (`code: 'KeyV'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R4 C6** | `"KeyB"` | `'b'` / `'B'` | Printable | Reliably emits `keydown` (`code: 'KeyB'`, `PRINTABLE`) | `Mint` — `L-Index` |
| **R4 C7** | `"KeyN"` | `'n'` / `'N'` | Printable | Reliably emits `keydown` (`code: 'KeyN'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R4 C8** | `"KeyM"` | `'m'` / `'M'` | Printable | Reliably emits `keydown` (`code: 'KeyM'`, `PRINTABLE`) | `Mint` — `R-Index` |
| **R4 C9** | `"Comma"` | `','` / `'<'` | Printable | Reliably emits `keydown` (`code: 'Comma'`, `PRINTABLE`) | `Cream` — `R-Middle` |
| **R4 C10** | `"Period"` | `'.'` / `'>'` | Printable | Reliably emits `keydown` (`code: 'Period'`, `PRINTABLE`) | `Rose` — `R-Ring` |
| **R4 C11** | `"Slash"` | `'/'` / `'?'` | Printable | Reliably emits `keydown` (`code: 'Slash'`, `PRINTABLE`) | `Lavender` — `R-Pinky` |
| **R4 C12** | `"ShiftRight"` *(fixes `#L81` `.key: 'Shift'`)* | `Shift` | Modifier | Reliably emits `keydown` (`code: 'ShiftRight'`, `MODIFIER` `0` strokes; needs Step 2 `code`/`shiftKey` capture) | `Lavender` — `R-Pinky` |

#### Row 5 (`7` Keycaps — Col 1 to Col 7 Left-to-Right)
| Row/Col | `PROPOSED` `physicalKeyId` | Unshifted / Shifted | Class | Runtime DOM `KeyboardEvent` Behavior | D2 5-Color Zone & Finger |
|---|---|---|---|---|---|
| **R5 C1** | `"ControlLeft"` *(fixes `#L85` `'Control'`)* | `Ctrl` | Modifier | Reliably emits `keydown` (`code: 'ControlLeft'`, `MODIFIER`) | `Lavender` — `L-Pinky` |
| **R5 C2** | `"MetaLeft"` *(fixes `#L86` `'Meta'`)* | `Win` | Modifier | Emits `keydown` (`code: 'MetaLeft'`, `MODIFIER`), **subject to Windows shell Start-Menu interception** | `Lavender` — `L-Pinky` |
| **R5 C3** | `"AltLeft"` *(fixes `#L87` `'Alt'`)* | `Alt` | Modifier | Emits `keydown` (`code: 'AltLeft'`, `MODIFIER`), **subject to OS `Alt+Tab`/menu chords** | `Lavender` — `L-Pinky` |
| **R5 C4** | `"Space"` *(or `"Spacebar"` alias)* | `' '` / `' '` | Spacebar | Reliably emits `keydown` (`code: 'Space'`, `PRINTABLE`) | `Slate` — `Thumb(s)` (`CUR-02`) |
| **R5 C5** | `"AltRight"` *(fixes `#L89` `'Alt'`)* | `Alt` | Modifier | Reliably emits `keydown` (`code: 'AltRight'` or `AltGraph`, `MODIFIER`) | `Lavender` — `R-Pinky` |
| **R5 C6** | `"Fn"` *(Display / Physical Chassis Keycap ID)* | `Fn` | Hardware Modifier | **Non-Guaranteed Runtime DOM Event (`Physical Keycap Only`):** While `Fn` is rendered at `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L90` and listed in `desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L22`, consumer ANSI/laptop keyboards handle `Fn` in keyboard firmware/EC and **typically do NOT emit any OS scan code or browser/WebView2 `keydown`/`keyup` event**. Must NEVER be used as an interactive curriculum or telemetry target. | `Lavender` — `R-Pinky` |
| **R5 C7** | `"ControlRight"` *(fixes `#L91` `'Control'`)* | `Ctrl` | Modifier | Reliably emits `keydown` (`code: 'ControlRight'`, `MODIFIER`) | `Lavender` — `R-Pinky` |

### 5.3 Runtime Event Boundary & Discrepancy Notes (`VERIFIED` + `NOT VERIFIED`)
- **Physical Keycaps vs. Reliable Browser `KeyboardEvent`s:** All **`46` Row `1–4` printable keys + `Space` (`47` inputs)** plus `Escape`, `Backspace`, `Tab`, `CapsLock`, `Enter`, `ShiftLeft`, `ShiftRight`, `ControlLeft`, `ControlRight`, `AltLeft`, `AltRight` reliably generate DOM `keydown` events; **`Fn`** (firmware-intercepted) and OS-trapped combinations (`Win+...`, `Alt+Tab`, `Ctrl+Alt+Del`) do not. Note also that `desktop/src/features/typing-engine/hooks/useKeystrokeCapture.ts#L65-L71` currently captures `{ key, isComposing, ctrlKey, altKey, metaKey }` **without `KeyboardEvent.code` or `shiftKey`**, so side-specific highlight detection (`ShiftLeft` vs `ShiftRight`) requires an authorized Step 2 hook extension (`keystrokeClassifier.ts#L99-L102` keeps `MODIFIER` at `0` strokes/errors).
- **Non-Color Indicators (`PO-253-02-D04` & `D2`):** Legends, raised `F`/`J` tactile homing ridges (`design/D2-design-system/TYPING_COMPONENTS.md#L33`), floating finger-name pill badges (`[ L-Mid ]`, `"L-Pinky (Shift)"`), and dashed reach arcs remain mandatory.
- **Unresolved `D7` (`67`-Key) & `Bundle 2` (`68`-Key) Delta:** `D7#L35-40` places `"Backquote"` (`` ` ``/`~`) at R1 C1 (making `47+1=48` printable inputs), adds `7` nav/arrows (`"Delete"`, `"PageUp"`, `"PageDown"`, `"ArrowUp"`, `"ArrowLeft"`, `"ArrowDown"`, `"ArrowRight"`), and **omits `Escape`**. Supporting both `` ` ``/`~` and `Escape` under `Bundle 2` requires adding an explicit `68`th key/bezel slot (`REQUIRES PO DECISION` on `CUR-03`).

---

## 6. `CL-03`: Five-Stage Frontend Completion Contract & Explicit Passage Validation *(Proposed — NOT Implemented)*

### 6.1 Implementation Status (`VERIFIED`)
- **`NOT IMPLEMENTED TODAY`:** `desktop/src/features/learning/`, `useLearningStore`, and `desktop/src/services/api/learningService.ts` do **NOT** exist in the repository.

### 6.2 Twelve-Point Proposed Frontend Contract & Backend Constraints

| # | Contract Element | Authoritative Existing Constraint (`VERIFIED`) | Proposed Step 2 Frontend Behavior (`PROPOSED`) |
|---|---|---|---|
| **1** | **Stage `1–5` metric storage** | `useTypingEngineStore` resets `clock` (`#L557`), `telemetryCollector` (`#L558`), `metrics` (`#L571`), `rawIkis` (`#L573`) per run. | `useLearningStore` stores `completedStages: StageSnapshot[]` containing raw integers (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`), exact `activeMs`, `rawIkis[]`, `keyTelemetry: KeyTelemetrySummary[]`, `telemetryOverflow`, `stagePassage` per finished stage (`1..4`). |
| **2** | **`correctCharacters` aggregation** | `LessonCompletionRequest.correctCharacters` (`>= 0`, `<= rawCharacters` `#L240`). | Exact integer sum across Stages `1..5`: `sum(stage.correctStrokes)` (Stage 4 remediation excluded under `M4-PO-07 #9 Excluded`). |
| **3** | **`rawCharacters` & error sums** | `LessonCompletionRequest.rawCharacters` (`>= 0`); `totalErrors >= 0`. | `rawCharacters = sum(stage.totalStrokes)`; `totalErrors = sum(stage.incorrectStrokes)`; `totalUncorrected = sum(stage.uncorrectedErrors)`. |
| **4** | **Exact active-time aggregation (`ms`)** | `MonotonicClock#L117-131` excludes pause intervals. | Sum unrounded `activeMs` across Stages `1..5`: `totalActiveMs = sum(stage.activeMs)`. Never sum pre-rounded `elapsedSeconds`. |
| **5** | **Accuracy calculation** | `metricCalculator.calculateAccuracy#L75-82` (`roundToOneDecimal`). Backend `evaluateStars#L479-490` uses unrounded `double` today (`CUR-06 R1` vs `R2` pending). | Call `calculateAccuracy(totalCorrect, totalRaw)` **ONCE** at Stage 5 finish (or align per PO `CUR-06 R1/R2`). |
| **6** | **Final duration conversion & Quality Gate** | `LessonCompletionRequest#L36`: `durationSeconds > 0.0`. **`LearningService#L52-53,L289-291`:** `durationSeconds >= 30.0 && correctCharacters / 5.0 >= 20.0` (**100 correct characters minimum, NOT 20 WPM speed gate**). | Compute `rawActiveSeconds = Math.max(0.1, totalActiveMs / 1000.0)` and `durationSeconds = roundToOneDecimal(rawActiveSeconds)`. |
| **7** | **Final WPM calculation** | `calculateGrossWpm#L39-47`, `calculateNetWpm#L54-67`. | Compute `calculateGrossWpm(totalRaw, rawActiveSeconds)` and `calculateNetWpm(totalRaw, totalUncorrected, rawActiveSeconds)` **ONCE** at Stage 5 finish. |
| **8** | **Key telemetry aggregation** | `TelemetryCollector#L17` (`MAX=100`); `KeyTelemetrySupport#L24-87`; `LessonCompletionRequest#L43` (`@Size(max=100)`). | Merge Stage `1..5` maps by normalized `keyChar`, summing `opportunities`, `errors`, `totalLatencyMs`, sorted deterministically. If any stage overflowed or merged unique keys `> 100`, set `telemetryOverflow = true` and `keyTelemetry = undefined`. |
| **9** | **Passage aggregation & validation (`CORRECTED`)** | `LessonCompletionRequest#L39`: **`@Size(max = 10000)`** (`MethodArgumentNotValidException` `400` via `backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L19-L36`). `LearningService#L550` compares full passage on replay. | Concatenate complete Stage `1..5` passages (`completedStages.map(s => s.stagePassage).join("\n")`) **without silent truncation**: if `<= 10,000` chars -> eligible for submission; if **`> 10,000` chars -> block submission with explicit client validation error & preserve diagnostics (`never` `.slice(0, 10000)` / `never` discard content)**. |
| **10** | **Stage 5 completion gating** | Backend validates payload bounds only, not stage count `1..5`. | `useLearningStore` MUST forbid calling `POST /complete` until `stages[1..4]` snapshots exist AND Stage 5 transitions to `'COMPLETED'`. |
| **11** | **Duplicate submission prevention** | Reference pattern in `TypingTestResults#L97-103`. | Mirror `hasSubmittedRef` synchronous guard + `isSubmitting` disabled UI state in Stage 5 submission handler. |
| **12** | **Stable `sessionId` across retries** | `LearningService#L248-255, L538-559` returns `200` replay only if `sessionId` AND payload match (`Double.compare` `#L540-546` & `passage` `#L550`). | Generate `pendingSessionId = crypto.randomUUID()` **once** at Stage 5 finish, freeze the serialized `LessonCompletionRequest`, and reuse both verbatim on retry. |

### 6.3 Proposed Aggregation Pseudocode (`PROPOSED — NOT IMPLEMENTED`, Silent Truncation Removed)
```typescript
// PROPOSED contract for future useLearningStore (NOT implemented in repository)
type PassageValidationResult =
  | { ok: true; request: LessonCompletionRequest }
  | { ok: false; code: "PASSAGE_LENGTH_EXCEEDED"; length: number; maxLength: 10000; preservedFullPassage: string };

function buildAtomicLessonSubmission(
  lessonId: string,
  completedStages: StageSnapshot[], // length === 5
  pendingSessionId: string,         // generated once on Stage 5 completion
): PassageValidationResult {
  assert(completedStages.length === 5, "All 5 stages required before submission");

  let totalRaw = 0, totalCorrect = 0, totalErrors = 0, totalUncorrected = 0, totalActiveMs = 0;
  let anyOverflow = false;
  const mergedTelemetry = new Map<string, { opp: number; err: number; lat: number }>();

  for (const s of completedStages) {
    totalRaw += s.totalStrokes;
    totalCorrect += s.correctStrokes;
    totalErrors += s.incorrectStrokes;
    totalUncorrected += s.uncorrectedErrors;
    totalActiveMs += s.activeMs;
    if (s.telemetryOverflow) anyOverflow = true;
    for (const kt of s.keyTelemetry) {
      const k = normalizeCanonicalKey(kt.keyChar); // ' ' -> 'Space', '\n' -> 'Enter', '\t' -> 'Tab'
      const cur = mergedTelemetry.get(k) ?? { opp: 0, err: 0, lat: 0 };
      cur.opp += kt.opportunities; cur.err += kt.errors; cur.lat += kt.totalLatencyMs;
      mergedTelemetry.set(k, cur);
    }
  }

  // Explicit passage length check — NEVER silently truncate or discard passage text!
  const passage = completedStages.map((s) => s.stagePassage).join("\n");
  if (passage.length > 10000) {
    return {
      ok: false,
      code: "PASSAGE_LENGTH_EXCEEDED",
      length: passage.length,
      maxLength: 10000,
      preservedFullPassage: passage, // retain in diagnostic/recovery state; never .slice(0, 10000)
    };
  }

  const rawSecs = Math.max(0.1, totalActiveMs / 1000.0);
  const { grossWpm, netWpm, accuracy } = calculateMetrics({
    totalStrokes: totalRaw, correctStrokes: totalCorrect,
    incorrectStrokes: totalErrors, uncorrectedErrors: totalUncorrected, elapsedSeconds: rawSecs,
  });
  const telemetryOverflow = anyOverflow || mergedTelemetry.size > 100;
  const keyTelemetry = telemetryOverflow ? undefined : [...mergedTelemetry.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([keyChar, v]) => ({ keyChar, opportunities: v.opp, errors: v.err, totalLatencyMs: v.lat }));

  return {
    ok: true,
    request: {
      sessionId: pendingSessionId,
      grossWpm, netWpm, accuracy,
      totalErrors, rawCharacters: totalRaw, correctCharacters: totalCorrect,
      durationSeconds: roundToOneDecimal(rawSecs),
      passage, keyTelemetry, telemetryOverflow,
    },
  };
}
```
- **Contract Impact (`VERIFIED`):** When `passage.length <= 10,000` (enforced proactively at catalog/stage authoring time by Step 2 `CUR-VAL` checks), **`0` changes are needed to `LessonCompletionRequest` (`11` fields) or unrelated modules (`GamificationService`, `DashboardService`)**.

---

## 7. `CL-04`: Crash Recovery, Restart Durability & Non-Destructive Outbox Handling

### 7.1 Baseline Facts & Explicit Clarification on `TypingTestResults` (`VERIFIED`)
- **Clarification:** `desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L103`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L225-L286` (`sessionIdRef`, `hasSubmittedRef`, `btn-retry-sync`) is **strictly a reference UI/component retry pattern in Typing Test Mode (`SCR-203`), NOT evidence that Learning Mode already has equivalent retry or recovery functionality**. `TypingTestResults` holds `sessionIdRef` only in component React memory while `SCR-203` remains mounted (lost on navigation/refresh/restart), and [LearningMode.tsx#L1-L112](../../desktop/src/pages/LearningMode.tsx#L1-L112) currently contains zero submission, retry, or outbox code.
- **Verified Tauri 2 / Storage Environment:**
  - `localStorage` is currently used only for UI preferences ([`ThemeProvider.tsx#L16`](../../desktop/src/app/providers/ThemeProvider.tsx#L16), [#L32](../../desktop/src/app/providers/ThemeProvider.tsx#L32); [`useShellStore.ts#L22`](../../desktop/src/store/useShellStore.ts#L22), [#L40](../../desktop/src/store/useShellStore.ts#L40)).
  - `desktop/src-tauri/Cargo.toml#L20-L28`, [`tauri.conf.json#L8`](../../desktop/src-tauri/tauri.conf.json#L8), [#L49](../../desktop/src-tauri/tauri.conf.json#L49), and `desktop/src-tauri/src/lib.rs#L18-L22` configure `tauri = "2.12.6"` with `"plugins": {}` and only `get_app_data_dir`, `get_backend_connection`, `start_backend` (`devUrl: "http://localhost:1420"` vs production embedded origin).
  - SQLite DB path in Rust is resolved via `dirs::data_dir().join("TypingTrainer").join("data").join("typing-trainer.db")` ([`manager.rs#L44`](../../desktop/src-tauri/src/backend/manager.rs#L44), [#L161-L167](../../desktop/src-tauri/src/backend/manager.rs#L161-L167), matching `lib.rs#L76`; note canonical `DATABASE.md#L29` and legacy `docs/DATABASE.md#L29` document `%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db`), and is written solely by Spring Boot.

### 7.2 Crash & Retry Scenarios (`VERIFIED`)
| Failure Window | Behavior Without Outbox (`Verified` Backend / `apiClient`) | Data / XP Outcome |
|---|---|---|
| **1. App closes during Stage `1–4` or mid-Stage 5** | Zero HTTP requests sent (`CL-01` RAM-only stages). | Uncommitted attempt discarded; `V3/V2` completely untouched (`0` partial rows). |
| **2. App closes AFTER Stage 5 completes BEFORE `POST` leaves frontend** | `desktop/src/services/api/apiClient.ts#L5`, `desktop/src/services/api/apiClient.ts#L100` has `8000ms` timeout, `0` auto-retries, and `0` persistent outbox today. | **Completed Stage 5 attempt is LOST** unless `CL-04` outbox staging writes before `POST`. |
| **3. Request reaches backend; SQLite rolls back or app closes BEFORE response returns** | Rollback -> `0` DB rows; committed -> attempt/XP persisted on `127.0.0.1` (`#L236-440`). | Without outbox, closing UI loses retry context; if kept mounted (`SCR-203` pattern), manual retry reuses same `sessionId`. |
| **4. Backend commits (`201`) but client closes before rendering Scorecard** | DB committed `typing_sessions`, `lesson_attempts`, `user_reward_ledger`, `learning_progress`. | Next launch's `GET /learning/progress` shows updated progress/XP; retrying identical frozen `sessionId` hits `200 OK` replay (`#L248-255`). |

### 7.3 Explicit Outbox Classification: **`Recommended hardening`** *(Strictly One)*
- **Why NOT `Mandatory for correctness`:** Single-user localhost persistence on `127.0.0.1` already achieves functional atomic correctness & retry idempotency via frozen `sessionId` + synchronous submit guard + manual retry button while mounted (`TypingTestResults.tsx#L85-L103` reference pattern).
- **Why NOT `Optional and unnecessary`:** Multi-stage lessons accumulate `~60–300s` `[ESTIMATE]` of user effort; losing a completed Stage 5 run in Window 2 or after a restart/backend-startup error without recovery violates the resilience spirit of `AGENTS.md §12` (*"Do not silently discard user progress after an error"*).

### 7.4 Proposed Persistent Storage Mechanism & Restart Durability (`PROPOSED`)
Two storage mechanisms avoid `V5` SQLite DDL (`0` database changes), with distinct restart-durability trade-offs:
1. **Option 1 — WebView2 `localStorage` / `IndexedDB` (`0` Rust changes):** Stores outbox JSON under a dedicated key (`typing_trainer_learning_outbox_v1`). **Restart durability:** Survives page reloads and normal Tauri desktop restarts **within the same WebView2 user-data directory and origin** (`tauri://localhost` / `https://tauri.localhost` in release, `http://localhost:1420` in dev), **but does NOT survive** WebView2 site-data clears, dev-vs-prod origin switching, or WebView2 profile resets, and is synchronous/quota-bounded (`~5–10MB` for `localStorage`).
2. **Option 2 — Tauri Rust-Managed AppData JSON File (`dirs::data_dir()/TypingTrainer/learning-outbox.json` — Stronger OS Durability, `PROPOSED` Step 2+):** Survives WebView2 cache resets, origin changes, and app restarts reliably across upgrades while staying separate from `typing-trainer.db` (`0` `V5` DDL). Requires adding narrow, validated, purpose-specific Tauri Rust commands (`read/write/quarantine` outbox file inside `get_app_data_dir()` only, strict size cap, per `AGENTS.md §9` & [SECURITY.md#L79-L95](../../SECURITY.md#L79-L95)).
- **Security Invariant (`VERIFIED`):** Neither option may EVER store `X-Request-Token`, secrets, or sensitive host paths (`AGENTS.md §6`, `AGENTS.md §10`).

### 7.5 Explicit HTTP Response & Non-Destructive Quarantine Rules (`VERIFIED` Backend Responses + `PROPOSED` Handling)

| HTTP Outcome / Backend Source (`VERIFIED`) | Outbox State Transition (`PROPOSED`) | Rationale & User Recovery (`AGENTS.md §12`) |
|---|---|---|
| **`201 Created` / `200 OK` (`idempotentReplay: true`)** | **Remove from active outbox** (`COMMITTED`). | Server atomically persisted (`LearningService#L248-255,L457-473`). |
| **Network Failure / `8000ms` Timeout (`apiClient#L100`) / `5xx` (`backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L136`) / `401` ([RequestTokenFilter#L87](../../backend/src/main/java/com/typingtrainer/config/RequestTokenFilter.java#L87))** | **Retain in `PENDING_RETRY`** (identical `sessionId` & serialized DTO; increment retry count/timestamp). | Recoverable transport, startup, or per-launch token refresh issue; retryable safely via `#L538-559` replay check. |
| **`400 Bad Request`** (`backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L19-L92` — `@Valid`, `@Size(max=10000)`, `keyTelemetry`, `IllegalArgumentException`) | **Halt auto-retry -> Move to `QUARANTINED` (Diagnostic Recovery)**; **NEVER silently delete!** | Payload rejected as invalid; retrying identical bytes will fail, **so preserve full completed attempt JSON + server error detail + timestamp** for user inspection, export, or explicit manual dismissal (`AGENTS.md §12`). |
| **`403 Forbidden`** (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L263-L265` locked lesson / `backend/src/main/java/com/typingtrainer/config/CorsConfig.java#L18` origin mismatch) | **Halt auto-retry -> Move to `QUARANTINED` (Diagnostic Recovery)**; **NEVER silently delete!** | Lock desync or origin policy failure could resolve after prerequisite check/sync or restart; retain payload intact until resolved or explicitly dismissed. |
| **`404 Not Found`** (`CurriculumRegistry.getLessonOrThrow` / `backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L94`) | **Halt auto-retry -> Move to `QUARANTINED` (Diagnostic Recovery)**; **NEVER silently delete!** | Could reflect catalog `lessonId` migration/mismatch across app versions; preserve user's completed attempt for diagnostics/recovery instead of silently destroying it. |
| **`409 Conflict`** (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L251-L259` — `ConflictException` mutated payload / cross-mode UUID reuse) | **Halt auto-retry -> Move to `QUARANTINED` (`CONFLICT`) + Query `GET /learning/progress`**; **NEVER silently delete!** | Same `sessionId` already exists with different payload or mode (`Double.compare`/telemetry diff `#L540-558` or cross-mode collision). Preserve completed attempt diagnostics & verify persisted status before user dismisses. |

---

## 8. `CL-05`: Re-Examination of `M4-PO-06` Zero-`V5`-DDL Claim Across `V1–V4`

### 8.1 Re-Examination Summary
- **Independently `V5`-Free Today (`VERIFIED`):** `M4-PO-02 Option C`, `CL-01` early-exit discard, `M4-PO-03 Option C`, `CUR-03`, `M4-PO-01`, `M4-PO-05`, `M4-PO-07`, and `CL-04` client outbox require **`0` SQLite/`V5` DDL** and have **`0` conflicts with `V1–V4`** (`backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L7-L59`, `backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql#L7-L13`).
- **Re-Evaluating the Prior Claim That `Cap-Option A/C` *Necessarily* Requires `V5` DDL:**
  Previously, Section 8.1 stated flatly that `Cap-Option A/C` *"cannot be stored safely... forces V5 DDL"*. A rigorous check of **both** `learning_progress` and `lesson_attempts` shows a more exact architectural conclusion:

### 8.2 Detailed Five-Part Schema & Semantics Analysis (`V1–V4` Inspected Directly)

1. **Required Semantic States (Under `M4-PO-06 Part 2`):**
   - **State 1 (`Lesson Unlocked`):** Learner can open/attempt the lesson.
   - **State 2 (`Lesson Completed`):** Regular lessons pass at `>= 1★` (`>= 90.0%`); Capstones mark completed at: **`>= 1★` (`Cap-Option A`)**, **`>= 95.0%` regardless of WPM (`Cap-Option C`)**, OR **`>= 95.0% && >= targetWpm` (`Cap-Option B`)**.
   - **State 3 (`Module Mastered / Capstone Passed & Next Module Unlock Gate`):** Strictly requires a **single** Capstone attempt achieving **both `>= 95.0%` (`>= 2★`) AND `netWpm >= targetWpm`**, unlocking `MOD(n+1)` and awarding `+150` `MODULE_MASTERY` XP.
2. **Existing `V1–V4` Fields That Could Represent Them (`VERIFIED`):**
   - `learning_progress` (`backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L7-L22`, `backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java#L31-L59`): `is_unlocked`, `is_completed`, `best_stars` (`0..3`), `best_wpm`, `best_accuracy`, `total_attempts`, `first_completed_at`. *(Has **no** `module_mastered` column.)*
   - `lesson_attempts` (`backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L28-L59`, `backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java#L42-L46`): `is_passed` AND **`capstone_passed`** (`BOOLEAN NOT NULL DEFAULT 0`, indexed on `(user_id, lesson_id, created_at)` `#L58-59`), `FOREIGN KEY (session_id) REFERENCES typing_sessions(id) ON DELETE CASCADE` (`#L49`).
   - `user_reward_ledger`: Unique `reward_event_id = "MODULE_MASTERY_" + userId + "_" + moduleId` (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L365`).
   - Next module's entry row (`learning_progress.is_unlocked` for `MOD2_LES09`/`MOD3_LES17`/`MOD4_LES25`). *(Terminal `MOD4_LES32` has no Module 5 row.)*
3. **Are Existing `V1–V4` Fields Sufficient Under `Cap-Option A` / `Cap-Option C`?**
   - **On `learning_progress` alone: NO.** Only one boolean (`is_completed`) exists per lesson, and `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L155` hardcodes `boolean capstonePassed = capstoneProgress != null && capstoneProgress.isCompleted()`.
   - **Via `learning_progress` + derived `best_wpm` / `best_accuracy` / `best_stars`: NO (Critical Integrity Bug).** `best_wpm` and `best_accuracy` are independent career maximums (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L417-L419`); Attempt 1 (`91%`, `25 WPM`) + Attempt 2 (`96%`, `18 WPM`) yields `best_accuracy=96.0` + `best_wpm=25.0`, falsely indicating mastery when **no single attempt met both thresholds together**.
   - **Via `lesson_attempts.capstone_passed` (`EXISTS` derived query, `0` DDL): Technically Expressible ONLY With Caveats.** Because `lesson_attempts.capstone_passed` (`V3#L37`) already stores the per-attempt joint check (`starsEarned >= 2 && accuracy >= 95.0 && netWpm >= targetWpm`) and `backend/src/main/java/com/typingtrainer/learning/repository/LessonAttemptRepository.java` could query `existsByUserIdAndLessonIdAndCapstonePassedTrue(...)` (as already noted in V3_DEEP_PO_TECHNICAL_REVIEW#L335 (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md#L335`)), `V5` DDL is **not strictly mathematically impossible** in a strictly append-only session model—**HOWEVER**, relying on derived `lesson_attempts.capstone_passed` exhibits concrete integrity and architectural hazards documented in item 4 below.
4. **Concrete Ambiguities & Data-Integrity Problems Without `module_mastered` (`V5` DDL):**
   - **Cascade-Delete Vulnerability (`backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L49`):** `lesson_attempts.session_id` has **`ON DELETE CASCADE`** to `typing_sessions(id)`. If session deletion (`API_CONTRACT.md#L962`) or archival/pruning ever deletes a Capstone `typing_sessions` row, the `lesson_attempts` row deletes by cascade—**silently reverting derived `capstonePassed` from `true` back to `false`** even though `MOD(n+1)` remains `is_unlocked = true` and `user_reward_ledger` retains `MODULE_MASTERY_*`! (`learning_progress` has no `ON DELETE CASCADE` to `typing_sessions`.)
   - **Split Source of Truth & `is_completed` Semantic Overloading:** All other progression flags live materialized in `learning_progress` (`O(1)` read in `findByUserId`), whereas Capstone mastery would split across `learning_progress` (`is_unlocked`, `is_completed`) and unbounded growing `lesson_attempts` history (`AGENTS.md §12`). Worse, inspecting a `learning_progress` row with `is_completed = true` becomes ambiguous whenever rows are upgraded, seeded, or inspected across policy versions (`1★` fallback vs true mastery).
   - **UI Progress-Bar Semantic Distortion (`LearningService#L156,L180`):** Setting `is_completed = true` on a failed Capstone causes `ModuleProgressDto.completedLessons` (`8/8`) and `overallCompletionPercentage` (`#L180`) to show `100%` module completion while the next module stays locked unless progress calculations explicitly split `completed` from `mastered`.
   - **Java Refactor Required Either Way:** Both `V5` DDL and derived `lesson_attempts` require modifying `LessonAttemptRepository`, `LearningService#L155,L420-439,L621`, `LearningProgressResponse` semantics, and migration/service tests (`Cap-Option B` keeps all of `#L155-621` working as-is today).
5. **Precise Justification for Adding `module_mastered` (`V5` DDL + Backfill) If `Cap-Option A/C` Is Selected:**
   - Adding an explicit boolean `is_module_mastered` (or `module_mastered`) column on `learning_progress` (`V5` DDL + deterministic backfill `UPDATE` from `lesson_attempts.capstone_passed = 1` / `is_completed = 1` prior to rollout) is **genuinely justified—and unavoidable if `Cap-Option A/C` must guarantee (`a`) monotonic durability immune to `typing_sessions` deletion/pruning (`V3#L49`), (`b`) a single self-contained `learning_progress` source of truth without cross-table attempt scans, and (`c`) unambiguous separation of `is_completed` vs `module_mastered` at the row level**. Conversely, selecting **`Cap-Option B`** keeps `is_completed == module_mastered` cleanly on `V3` with **`0` DDL changes and `0` derived-table risk**.

### 8.3 Updated `CL-05` Zero-`V5`-DDL Dependency Table
| Decision / Requirement | Independently `V5`-Free? | `Cap-Option A/C` Nuance & Trigger That Forces `V5` DDL | Conflict With `V1–V4`? |
|---|---|---|---|
| **`M4-PO-02 Option C`** + Early-Exit Discard | **Yes** | Changing scope later to **persist partial Stages `1–4` in SQLite** across app restarts | **None** |
| **`M4-PO-03 Option C`** (`+ CUR-03 Bundle 1/2`) | **Yes** | None (`JSON`/UI-only) | **None** |
| **Client Outbox (`CL-04`)** | **Yes** | Switching storage from WebView2/AppData JSON file into a SQLite outbox table | **None** |
| **`M4-PO-06 Cap-Option B`** *(Pending PO)* | **Yes (Zero-DDL Gate)** | None (`is_completed == module_mastered` on existing `V3`) | **None** |
| **`M4-PO-06 Cap-Option A / C`** *(Pending PO)* | **No (Split-Truth Risk Without `V5`)** | Deriving from `lesson_attempts.capstone_passed` avoids DDL only if `typing_sessions` are strictly undeletable & split-table scans are accepted; **for cascade-safe single-table `learning_progress` durability, `V5` DDL (`module_mastered` + backfill) is unavoidable**. | Requires refactor of `#L155,L420-439,L621` |
| **`CUR-06A/B`, `R1/R2`, `M4-PO-01/05/07`** | **Yes** | Only Java logic edits (`CUR-06B`/`R2`) or unrequested `ShiftLeft`/`ShiftRight` persisted DB telemetry rows | **None** |

---

## 9. Updated Cross-Decision Compatibility Matrix *(All Pending Approvals Preserved)*

*(Explicitly preserves: `CUR-03` Undecided; `Alt A` and `Alt B` mutually exclusive; `Model M2` NOT ESTABLISHED / DEFERRED; strict `chordRole == CHARACTER` filter for `Model M1`; zero downstream PO choices approved.)*

| Target Item | Current Status Against Provisional Batch 1 (`PO-02 C`, `PO-03 C`, `CUR-03 Undecided`) | Exact Technical Condition(s) / Unresolved Gate |
|---|---|---|
| **`M4-PO-02`** | **Compatible with conditions** *(Provisional `Opt C`)* | `useLearningStore` raw/`KeyTelemetrySummary[]` accumulation (`CL-03`), `resetSession()` `#L553,L560,#L567-577`, non-truncating `<=10,000`-ch `passage` validation (`CL-03`), Stage 5 gating, stable `sessionId`; early-exit discards uncommitted stages (`CL-01`); overall zero DDL depends on `M4-PO-06` (`CL-05`). |
| **`M4-PO-03`** | **Compatible with conditions** *(Provisional `Opt C`)* | Mandatory `PO-253-02-D04` `5`-color palette (`Mint, Cream, Rose, Lavender, Slate`) + non-color cues; exact physical matrix (`60` vs `67–68` keys, `"Fn"` hardware-keycap non-event note) remains **`NOT VERIFIED` until `CUR-03` is chosen (`CL-02`)**. |
| **`CUR-03`** | **Undecided (`REQUIRES PO DECISION`)** | Selecting **Bundle 1** vs **Bundle 2** (`C2-Teach + C3-Compact-Esc` forbidden) gates `CL-02` key matrix, `MOD4_LES30/31/32` symbols, `M4-PO-01`, `M4-PO-05 CUR-VAL-10`, `M4-PO-04`. |
| **`M4-PO-01`** | **Compatible with conditions** *(`M1`)* / **Unestablished (`M2`)** | Requires **`CUR-03`** allowlist; supports **`Model M1`** (`chordRole == CHARACTER` filter required); **`Model M2` remains NOT ESTABLISHED** pending `(1)` non-null `outputChar` & `(2)` `MOD4_LES25`/`SCR-302` Shift-intro contract; requires **`CUR-02` (`Alt A` vs `Alt B`)** & `useKeystrokeCapture` `code`/`shiftKey` upgrade. |
| **`CUR-02` (`Alt A` vs `Alt B`)** | **Mutually exclusive (`REQUIRES PO DECISION`)** | `Alt A` (`LEFT \| RIGHT`, `LEFT_THUMB \| RIGHT_THUMB`, uniform `CUR-VAL-09`, + static/alternating rule) OR `Alt B` (`THUMB`, two-branch `CUR-VAL-09` `modifier == NONE`, matching single Spacebar). Never combine `Alt A + Alt B`. |
| **`M4-PO-05`** | **Compatible with conditions** | Requires **`CUR-03` (`layoutId` allowlist `CUR-VAL-10`)**, **`M4-PO-01` (`Sub-1A/B`, `Alt A/B`, strict `M1` `chordRole == CHARACTER`)**, `CUR-05A/B` (`'\n'`), `' '` Space exemption, `CUR-VAL-12` (`90/95/98`), explicit stage passage budget `<= 10,000` ch, and `M4-PO-08 C` Mod 4 scoping. |
| **`M4-PO-06`** | **Compatible with conditions** *(Zero-DDL gate)* | **`Cap-Option B`** keeps `0` `V5` DDL (`CUR-06A` or `CUR-06B`, `R1` or `R2`). **`Cap-Option A/C`** requires `#L155-621` split and either derived `lesson_attempts.capstone_passed` scans (cascade/split-truth risks `CL-05`) or justified **`V5` DDL (`module_mastered` + backfill)**. |
| **`M4-PO-07`** | **Compatible with conditions** | Preserves exact **`Option A`** (`F5` Stage Reset + `Shift+F5` Full-Lesson Reset under `REG-15A [1]`/`#4` + guarded Pause Modal `[ Restart Stage ]` `REG-15C Option A`) vs **`Option B`** (immediate, unguarded Pause Modal restart `REG-15C Option B`), plus `#3A/#3B`, `#7A/#7B`, `#10`, and `REG-15E` defect fixes; depends on `M4-PO-02 Option C`. |
| **`M4-PO-08`** | **Compatible with conditions** | Pairs w/ `M4-PO-02 C` via `@Nullable stages` kept un-normalized until post-`validateCatalog()`, `15`/`26`-arg overloads, frozen `24`-arg DTO, `MOD1–3` Phase B scoping (`Option A` global crashes `MOD1–3` startup), and `CUR-08 Sub-1/Sub-2`. |
| **`M4-PO-04`** | **Compatible on structure; `CUR-03` & `CUR-04`/`07` blocked** | `M4-PO-02 C` enables 5-stage `MOD4_LES32` (`Option C`); **`Timer-180`** (`0` Roadmap change) vs **`Timer-120`** / **`Timer-Untimed`** (Roadmap auth required); must stay within `10,000`-ch non-truncated passage limit (`CL-03`); **`RShift-*`**, **`CUR-07A`** (`CUR-07B` deferred), & symbol set wait on **`CUR-03`**. |

- **Blocker Preventing Full Batch 1 Lock-In:** **`CUR-03` (`Bundle 1` vs `Bundle 2`)** remains undecided — preventing `layoutId: "en-US-ANSI-65"` from resolving a verified keycap array (`CL-02`) and gating `M4-PO-01`, `M4-PO-05`, and `M4-PO-04`.

---

## 10. Outstanding Technical Risks

1. **High (`NOT VERIFIED` Keyboard Matrix & Runtime Event Boundary):** Treating `"en-US-ANSI-65"` as resolved before selecting **`CUR-03` Bundle 1 vs Bundle 2** (`60` vs `67–68` keys, `Escape` slot), upgrading `useKeystrokeCapture` for `KeyboardEvent.code`/`shiftKey`, and excluding firmware-intercepted `"Fn"` from runtime input targets risks contradictory Step 2 code (`CL-02`).
2. **High (Unbuilt Frontend Aggregation & State Bugs):** Stage `1..5` aggregation (`useLearningStore`), `learningService.ts`, `resetSession()` `#L553,L560,#L567-577`, raw + `KeyTelemetrySummary[]` stage snapshots, non-truncating `>10,000`-ch passage guard (`CL-03`), and `#L542` `abortSession()` cleanup do not exist yet (`CL-01`, `CL-03`).
3. **Medium (Scenario 2 Crash Loss / WebView2 Durability / Quarantine Without Outbox):** App closure between Stage 5 finish and HTTP `201` loses completed work unless **`Recommended hardening`** client outbox (`CL-04`) is included; if `localStorage` alone is used, dev-vs-prod origin switching or cache clearing risks outbox loss compared to Tauri-managed AppData persistence; retry without frozen `sessionId` creates duplicates (`409` or double Base XP), and silent deletion on `400`/`403`/`404` would discard user work (`CL-04`).
4. **Medium (`metricCalculator` vs Backend Accuracy Boundary `CUR-06`):** `metricCalculator#L81` rounds to 1 decimal while unrounded backend logic (`LearningService#L479-L490`, `GamificationService#L90-L102`) remains pending `R1` vs `R2` PO alignment (`CL-03`).
5. **Low–Medium (`Cap-Option A/C` DDL vs Derived-Query Integrity Risk):** Choosing `M4-PO-06 Cap-Option A/C` forces either `V5` DDL (`module_mastered` + backfill) or cascade-sensitive derived `lesson_attempts.capstone_passed` scans (`CL-05`).

---

## 11. Exact Remaining Product Owner Decisions

1. **Immediate to Finalize Batch 1 (`REQUIRES PO DECISION`):**
   - Finalize **`M4-PO-02`** (`Option C`) + confirm **full uncommitted attempt discard** early-exit rule (`CL-01`).
   - Finalize **`M4-PO-03`** (`Option C` + D2 `5`-color `PO-253-02-D04`).
   - Select **`CUR-03`**: **`Bundle 1`** (`60` keycaps, `46+1=47` inputs, `Esc` Col 1, defer `# > \ |` `` ` `` `~` & `D7#L43-L53`) **OR** **`Bundle 2`** (`67–68` keycaps, `47+1=48` inputs, teach `# > \ |` `` ` `` `~`, specify dedicated `Escape` placement & plan unified `D7` harmonization).
2. **Batches 2–4 & Addendum Option (All Remaining `PENDING PO APPROVAL` / `PENDING PO REVIEW`):**
   - `M4-PO-01` (`Option C`, `Sub-1A/1B`, `Sub-2A/2B/2C`, mutually exclusive `Alt A` vs `Alt B` [`CUR-02`], `Model M1` filter + `CUR-01A/B/C`; **`Model M2` deferred**).
   - `M4-PO-06` (`Part 1 A/B/C`, **`Cap-Option A/B/C`**, `CUR-06A/B`, `R1/R2`).
   - `M4-PO-05` (`Option A/B`, aligned `Sub-1`/`Alt A-B`/`M1`, `CUR-05A/B`).
   - `M4-PO-07` (`REG-15A` primary scope, `REG-15B` `#1–#9`, `REG-15C` Pause Modal `[ Restart Stage ]` **`Option A` [consistent `>10s` guard] vs `Option B` [immediate unguarded Pause Modal restart]**, plus acknowledgment of `REG-15D` `#10` & `REG-15E` defect gate).
   - `M4-PO-08` (`Option 1/2/3`, `CUR-08 Sub-1/Sub-2`).
   - `M4-PO-04` (`Option A/B/C`, **`Timer-180`** vs **`Timer-120`** vs **`Timer-Untimed`** [`CUR-04`], `RShift-*`, `CUR-07A` vs deferred `CUR-07B`).
   - Decide whether **`Recommended hardening` client outbox (`CL-04`)**—and WebView2 storage vs Tauri AppData file persistence—should be included in Step 2 authorization.

---

## 12. Repository Evidence Index

- **Batch 1 Companion Report:** [`STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_PROVISIONAL_SELECTION_CLARIFICATION_REPORT.md#L1-L342)
- **Closed Governance Baseline:** `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md#L1-L548`, V3 Sheet (`design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L221-L254`), `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md#L319-L426`, PO-253-02 Record (`design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L50-L66`)
- **Keyboard, D2, D5, D7 & Tauri:** `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L10-L182`, `desktop/src/features/typing-engine/hooks/useKeystrokeCapture.ts#L23-L78`, `desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L16-L116`, `desktop/src/hooks/useKeyboardShortcuts.ts#L15-L55`, `desktop/src/features/typing-test/components/TypingTestArena.tsx#L153-L246`, `desktop/src/features/typing-test/components/TypingTestArena.tsx#L767-L862`, [ThemeProvider.tsx#L12-L36](../../desktop/src/app/providers/ThemeProvider.tsx#L12-L36), [useShellStore.ts#L19-L60](../../desktop/src/store/useShellStore.ts#L19-L60), [tauri.conf.json#L1-L50](../../desktop/src-tauri/tauri.conf.json#L1-L50), `desktop/src-tauri/Cargo.toml#L1-L31`, `desktop/src-tauri/src/lib.rs#L11-L90`, [manager.rs#L36-L145](../../desktop/src-tauri/src/backend/manager.rs#L36-L145), `design/D2-design-system/TYPING_COMPONENTS.md#L11-L70`, [D7_ASSET_REQUIREMENTS.md#L18-L54](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L18-L54), `design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L45-L64`, `design/D5-learning-mode/LEARNING_MODE_STATES.md#L61-L120`
- **Frontend Engine, Retry & API Client:** [LearningMode.tsx#L1-L112](../../desktop/src/pages/LearningMode.tsx#L1-L112), `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L108-L112`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L321-L348`, `desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L509-L578`, `desktop/src/features/typing-engine/core/metricCalculator.ts#L27-L82`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L85-L103`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L225-L286`, `desktop/src/features/typing-test/components/TypingTestResults.tsx#L370-L404`, `desktop/src/services/api/apiClient.ts#L3-L106`
- **Backend Services, Entities, Exceptions, Filters & Migrations:** `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L98-L641`, `backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java#L17-L95`, `backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java#L15-L128`, `backend/src/main/java/com/typingtrainer/learning/repository/LearningProgressRepository.java#L11-L16`, `backend/src/main/java/com/typingtrainer/learning/repository/LessonAttemptRepository.java#L10-L17`, `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L13-L56`, `backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L6-L59`, `backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L19-L147`, [RequestTokenFilter.java#L26-L100](../../backend/src/main/java/com/typingtrainer/config/RequestTokenFilter.java#L26-L100), `backend/src/main/java/com/typingtrainer/config/CorsConfig.java#L12-L41`, `backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L13-L120`, `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59`, `backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql#L1-L14`, `DATABASE.md#L15-L68`, `API_CONTRACT.md#L960-L971`, [SECURITY.md#L1-L100](../../SECURITY.md#L1-L100)

---

## 13. Final Engineering Recommendation

- **`M4-PO-02 Option C`** + **`CL-01` Full Uncommitted Attempt Discard** are ready for final PO sign-off (understanding the `CL-03` non-truncating Step 2 contract, optional `CL-04` Recommended Hardening outbox w/ non-destructive quarantine, and `CL-05` `M4-PO-06` dependency analysis).
- **`M4-PO-03 Option C`** is clear on palette/non-color rules, **but cannot lock a verified physical keyboard inventory (`CL-02`) until the PO explicitly resolves `CUR-03` (`Bundle 1` vs `Bundle 2`)**.
- **No PO decision or `CUR` item is approved in this document.**

---

## 14. Governance and Read-Only Verification

| Governance Gate | Preserved Authoritative Status |
|---|---|
| `M4-PO-01` through `M4-PO-08` | **PENDING PO APPROVAL** |
| `CUR-01` through `CUR-08` | **PENDING PO REVIEW** |
| `REV-01` & `REV-02` | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| `REV-03` | **NOT AUTHORIZED** |
| `Stage 2.5.3 Step 1` | **NOT ACCEPTED** |
| `Stage 2.5.3 Step 2` & `Steps 3–4` | **NOT AUTHORIZED** |
| `PO-253-02` | **DESIGN AND TECHNICAL PLANNING ONLY** |

---

## 15. Correction Audit Change Log (`2026-12-02`)

1. **`M4-PO-07` Terminology (§1, §4.2–4.5, §9, §11):** Corrected false mapping between Full-Lesson Reset and `M4-PO-07 Option B`; restored exact distinction (`Option A` = `F5` Stage Reset + `Shift+F5` Full-Lesson Reset [`REG-15A [1]`/`#4` + `REG-15C Option A`]; `Option B` = immediate, unguarded Pause Modal restart behavior [`REG-15C Option B`]) without approving or reinterpreting either.
2. **Keyboard Inventory Identifiers & `"Fn"` Boundary (§1, §5.2–5.3):** Replaced all range shorthand (`Digit1..Digit5`, `Digit6..Digit0`, `KeyQ..KeyT`, `KeyY..KeyP`, `KeyA..KeyG`, `KeyZ..KeyB`) with all `60` physical keycaps enumerated individually in physical left-to-right row order; added explicit runtime DOM `KeyboardEvent` boundary clarifying firmware-intercepted `"Fn"` (visual chassis keycap only, non-guaranteed DOM events) and `useKeystrokeCapture` gaps; kept `60` vs `67` (`CUR-03`) explicitly unresolved.
3. **Passage Aggregation Validation (§1, §6.2–6.3, §9–§10):** Removed `.slice(0, 10000)` silent truncation from `buildAtomicLessonSubmission()`; added explicit `<= 10,000` eligibility vs `> 10,000` blocking validation error (`PASSAGE_LENGTH_EXCEEDED`) preserving full text with zero silent loss.
4. **Client Outbox Durability & Non-Destructive Error Handling (§1, §7.1–7.5, §10):** Clarified `TypingTestResults.tsx` is a Typing Test reference pattern only (not existing Learning Mode capability); evaluated `localStorage`/`IndexedDB` vs Tauri-managed AppData JSON file restart durability against `tauri.conf.json`/`Cargo.toml`/`lib.rs`; replaced auto-deletion on terminal `400`/`403`/`404` with non-destructive `QUARANTINED` diagnostic preservation matching `409` and `AGENTS.md §12`.
5. **`M4-PO-06` Zero-`V5`-DDL Re-Examination (§1, §8.1–8.3, §9–§10):** Audited `learning_progress` (`is_completed`, `best_*`) AND `lesson_attempts.capstone_passed` (`V3#L37`); separated naive watermark failures from derived `capstone_passed` possibilities and `V3#L49` `ON DELETE CASCADE` / split-truth / `is_completed` overloading hazards, justifying `V5` `module_mastered` + backfill accurately under `Cap-Option A/C` while keeping `Cap-Option B` zero-DDL.
