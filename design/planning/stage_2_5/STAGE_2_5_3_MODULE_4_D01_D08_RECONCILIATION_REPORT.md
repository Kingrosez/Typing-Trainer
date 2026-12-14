# Stage 2.5.3 Module 4 D-01 to D-08 Technical Reconciliation Report
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Read-Only Evidence Reconciliation**

- **Date:** `2026-11-30`
- **Task Type:** Strictly **READ-ONLY** Technical Reconciliation & Governance Support *(Zero edits to existing contracts, review sheets, code, curriculum JSON, SQL, DTOs, tests, specs, or Figma; zero builds/tests/migrations run)*
- **Target Audit Baseline Reviewed:**
  - [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) (`267` lines)
  - [`STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md) (`351` lines)
- **Companion Deliverable:** [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md)

### Epistemic Label Convention
- **[Verified Fact]:** Directly observed in repository source files, SQL migrations, curriculum JSON, unit/integration tests, or deterministic Python calculation.
- **[Approved Requirement]:** Directly observed in approved D2/D5/D7/API/DB specs or `PO-253-02` governance records.
- **[Technical Interpretation]:** Deterministic architectural or compatibility consequence derived from inspected code/contracts.
- **[Recommendation]:** Proposed technical or documentation option *(non-binding; all 8 PO decisions remain pending)*.
- **[Pending PO Decision]:** Requires explicit Product Owner sign-off before remediation or implementation.

---

## 1. Executive Summary

This reconciliation independently re-verified all eight findings (`D-01` through `D-08`) surfaced during the audit of [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) directly against Java backend code, SQLite migrations (`V1–V4`), `lessons-v1.json`, frontend React/Zustand/Tauri sources, and all `13` documents in `design/D5-learning-mode/` plus D2 and D7 specs:

- **Fully Confirmed (`3`):** `D-01` (`>=98%` `< targetWpm` awards **`2★`** in `LearningService.java#L483-L484`, not `1★` as Contract `#L172` stated), `D-02` (`1★` Capstone *"marks the lesson completed"* in `D5_REVIEW_RESOLUTION#L35`/`SCR-304#L31` conflicts with `PEDAGOGICAL_CALCULATION#L37-L41` & `LearningService#L155,L420` where `isCompleted = false`), and `D-03` (`LearningMode.tsx` IS routed at `/learning-mode` in `App.tsx#L27`, conflicting with `"unrouted placeholder"` `#L52` and D5 `/learning/*` doc routes).
- **Confirmed with Precise Scope Refinements (`5`):** `D-04` (`F5` / `Shift+F5` / `PAUSED` / modal suppression analysis across `useKeyboardShortcuts.ts`, `TypingTestArena.tsx`, `TypingTestResults.tsx`), `D-05` (`7 vs 6` questions + `D7_ASSET_REQUIREMENTS#L35` dropping `Escape`), `D-06` (full inventory of stale `95%` prose across D5, adding **newly discovered `LEARNING_MODE_DESIGN_DECISIONS.md#L34`**), `D-07` (separating Contract `#L157` prose from `lessons-v1.json#L157` JSON), and `D-08` Parts `A–G` (including `new ObjectMapper()` `FAIL_ON_UNKNOWN_PROPERTIES = true` hazard in `CurriculumRegistryTest#L16` and `M4-PO-01/06 -> M4-PO-08` links).
- **Pre-Task Git Baseline Verified Unchanged Before Work:** `52` modified tracked (`' M'`) + `73` untracked (`'??'`) = `125` entries. Both original planning documents (`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md` & `STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`) remain completely unmodified.

---

## 2. Independent Reconciliation of `D-01` through `D-08`

### D-01: Capstone Star Calculation (`CONFIRMED`)

- **Verified Code & Test Evidence ([Verified Fact]):**
  - [`LearningService.java#L49-L51`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49-L51): `PASS_ACCURACY_MIN = 90.0`, `CAPSTONE_ACCURACY_MIN = 95.0`, `THREE_STAR_ACCURACY_MIN = 98.0`.
  - [`LearningService.evaluateStars`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490): Evaluates `accuracy < 90.0 -> 0`; `accuracy >= 98.0 -> (netWpm >= targetWpm ? 3 : 2)`; `accuracy >= 95.0 -> (netWpm >= targetWpm ? 2 : 1)`; else (`90.0–94.99`) `-> 1`.
  - [`LearningService.java#L268-L273`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L268-L273): `capstonePassed = lesson.isCapstone() && starsEarned >= 2 && request.accuracy() >= 95.0 && request.netWpm() >= lesson.targetWpm()`; `isPassed = lesson.isCapstone() ? capstonePassed : starsEarned >= 1`.
  - [`LearningService.java#L420-L438`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L420-L438): `learning_progress.is_completed` (`isCompleted`) and next-lesson unlocks execute **strictly inside `if (isPassed)`**.
  - [`LearningServiceTest.java#L93-L161`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java#L93-L161): Parameterized `@CsvSource` tests all 9 permutations; `completeLesson_capstoneRequiresBothAccuracyAndSpeedTargetBeforeUnlockingNextModule` (`#L137-L147`) proves **`98.5%` accuracy at `19.9 WPM` (`target 20.0`) yields `starsEarned == 2`, `isPassed == false`, `capstonePassed == false`, `unlockedLessonIds = []`, and `moduleMasteryBonusXp = 0`**.
- **Contract Accuracy Verdict:** [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L172`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L172) stated `>= 95.0% with netWpm < 50.0 -> 1★`, which **inaccurately conflated the `95.0–97.9%` (`1★`) and `>= 98.0%` (`2★`) speed-shortfall branches**.

#### Authoritative Grading Matrix *(All Standard & Capstone Branches — `LearningService.java#L268-L490`)*

| Context | Accuracy | WPM | Stars | Passed (`isPassed`) | Capstone Passed | Lesson Completed (`learning_progress.is_completed`) | XP Awarded *(if QG `>=30s & >=20w`)* |
|---|---|---|---|---|---|---|---|
| **Standard** | `>= 98.0%` | `>= targetWpm` | **`3★`** | `true` | `false` | **`true`** *(unlocks next lesson)* | `round(Base*1.50)*DR + 25 + 15` |
| **Standard** | `>= 98.0%` | `< targetWpm` | **`2★`** | `true` | `false` | **`true`** *(unlocks next lesson)* | `round(Base*1.50)*DR + 25` |
| **Standard** | `95.0–97.99%` | `>= targetWpm` | **`2★`** | `true` | `false` | **`true`** *(unlocks next lesson)* | `round(Base*1.20)*DR + 25` |
| **Standard** | `95.0–97.99%` | `< targetWpm` | **`1★`** | `true` | `false` | **`true`** *(unlocks next lesson)* | `round(Base*1.20)*DR + 25` |
| **Standard** | `90.0–94.99%` | `Any` | **`1★`** | `true` | `false` | **`true`** *(unlocks next lesson)* | `round(Base*1.00)*DR + 25` |
| **Standard** | `80.0–89.99%` | `Any` | **`0★`** | `false` | `false` | **`false`** | `round(Base*0.75)*DR` |
| **Standard** | `< 80.0%` | `Any` | **`0★`** | `false` | `false` | **`false`** | `round(Base*0.50)*DR` |
| **Capstone** | `>= 98.0%` | `>= targetWpm` | **`3★`** | **`true`** | **`true`** | **`true`** *(unlocks Mod N+1)* | `round(Base*1.50)*DR + 25 + 15 + 150` |
| **Capstone** | `>= 98.0%` | `< targetWpm` | **`2★`** | **`false`** | **`false`** | **`false`** *(Mod N+1 locked)* | `round(Base*1.50)*DR + 25` *(no `+15` / `+150`)* |
| **Capstone** | `95.0–97.99%` | `>= targetWpm` | **`2★`** | **`true`** | **`true`** | **`true`** *(unlocks Mod N+1)* | `round(Base*1.20)*DR + 25 + 150` |
| **Capstone** | `95.0–97.99%` | `< targetWpm` | **`1★`** | **`false`** | **`false`** | **`false`** *(Mod N+1 locked)* | `round(Base*1.20)*DR + 25` |
| **Capstone** | `90.0–94.99%` | `Any` | **`1★`** | **`false`** | **`false`** | **`false`** *(Mod N+1 locked)* | `round(Base*1.00)*DR + 25` |
| **Capstone** | `< 90.0%` | `Any` | **`0★`** | **`false`** | **`false`** | **`false`** | `round(Base*(0.75 or 0.50))*DR` |

> **Important Verified Nuances:** (1) `+15` (`LESSON_3STAR`) checks `starsEarned == 3` (`#L352`, which implicitly requires `>= 98% && >= targetWpm`). (2) **`+25` (`LESSON_FIRST_PASS`) checks `starsEarned >= 1` (`#L341`)**, NOT `isPassed`, so a failed Capstone at `1★` (`92%`) or speed-short `2★` (`98.5%`, `45 WPM`) **immediately consumes `+25 XP` (`LESSON_FIRST_PASS`)**, meaning `+25` is NOT paid again on the later `capstonePassed` pass (only `+150` + `+15` if `3★`). (3) `+150 DAILY_GOAL_COMPLETION` also fires if total seconds across all modes reach the goal (`#L378-L386`). (4) `DR` = daily diminishing returns (`1.0`, `0.5`, `0.0`).

---

### D-02: Capstone Completion and Progression Semantics (`CONFIRMED`)

- **Seven-Term Architectural Taxonomy ([Verified Fact] + [Approved Requirement]):**
  1. **Assessment Result:** Immutable attempt log in `lesson_attempts` (`LearningService#L391-L412`) + `typing_sessions` (`LEARNING_MODE`). Always persisted even on `0★` or failed Capstone.
  2. **Star Achievement:** `evaluateStars()` (`#L479-L490`) sets `starsEarned` and monotonically updates `learning_progress.best_stars`. Even a failed `< WPM` or `90–94.9%` Capstone earns `1★` or `2★`.
  3. **First-Pass XP Eligibility:** `+25 XP` triggers when `starsEarned >= 1` (`#L341`) via `UserRewardLedger` — even when `isPassed == false` on a `1★` or `2★ (< WPM)` Capstone!
  4. **Lesson Completion (`isPassed` / `learning_progress.is_completed`):** In `LearningService#L155,L273,L420`, for Capstones (`08, 16, 24, 32`), **`isCompleted` becomes `true` ONLY when `capstonePassed == true`** (`>= 95.0%` AND `>= targetWpm`). This contradicts prose in [`D5_REVIEW_RESOLUTION#L35`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md#L35), [`SCR-304#L31`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L31), [`CURRICULUM_ROADMAP#L152`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L152), and [`LEARNING_MODE_DESIGN_DECISIONS#L92`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md#L92) (*"marks the lesson completed"*), while **matching [`PEDAGOGICAL_CALCULATION_SPECIFICATION#L37-L41`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L37-L41)** (`Lesson Status = INCOMPLETE*`).
  5. **Module Progression Eligibility (`capstonePassed`):** Checked at [`LearningService#L155`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L155) (`boolean capstonePassed = capstoneProgress != null && capstoneProgress.isCompleted()`) and `#L363` (`+150 XP`). Strictly requires `>= 95.0%` & `>= targetWpm` (`2★+`).
  6. **Next-Lesson Unlock Eligibility:** `LearningService#L430` checks `if (isPassed)`. On Capstones, next module's first lesson (`MOD2_LES09`, `MOD3_LES17`, `MOD4_LES25`) stays locked unless `capstonePassed == true`.
  7. **Persistent Learning Progress:** `learning_progress` ALWAYS updates `totalAttempts`, `lastPracticedAt`, `bestStars`, `bestWpm`, and `bestAccuracy` monotonically (`#L415-L419`), even when `isCompleted` remains `false`.

- **What Happens Today on `1★` Capstone (`90.0–94.9%`, or `95–97.9% < WPM`):** Attempt saved; `bestStars >= 1`; Base XP (if `>=30s & >=20w`) + `+25` First-Pass XP awarded; **`isPassed = false`, `capstonePassed = false`, `isCompleted = false`**, `+150` withheld, next module stays locked, and `overallCompletionPercentage` (`completedTotal / 32`) does NOT count the Capstone until true mastery pass!

- **Three Policy Options (`M4-PO-06` / `M4-PO-04`):**

| Policy Option | UX & Progression | XP & Stars | Required Code / Doc Changes & Risks |
|---|---|---|---|
| **Option A:** `1★` Capstone marks `is_completed = true` (keeps module locked until `capstonePassed`) | Learner sees `32/32 Lessons Completed` & `"1★ Lesson Complete, Retake for Module Mastery"` (`SCR-301`), while Module N+1 stays locked (`SCR-304`). | Keeps `1★`/`2★` & `+25 XP`; `+150 XP` still awaits `capstonePassed`. | **Code change required:** Must split `lessonCompleted` (`stars >= 1`) from `moduleMastered` (`capstonePassed`) in `LearningService#L155,L273,L420` (and query `lesson_attempts` or add column in `V5` DDL for `LearningService#L155`!). **High risk:** breaks `V3` read semantics (`capstonePassed = capstoneProgress.isCompleted()`) & `LearningProgressResponse` invariants! |
| **Option B (Recommended `[Recommendation]`):** Attempt/Star/`+25` achievement only; Capstone stays `is_completed = false` (`INCOMPLETE*`) until `>=95% & >=targetWpm` | Learner earns `1★`/`2★`, Base XP, `+25`, sees `INCOMPLETE*` (`MOD N+1 Locked`) and clear retry CTA until achieving true Capstone pass. | Zero XP/star change (`>=98% < WPM` keeps `2★`). | **Zero code/DB/API change** (100% aligned with `LearningService.java` & `PED_CALC#L37-L41`). **Docs change:** Harmonize prose in `D5_REVIEW#L35`, `SCR-304#L31`, `Roadmap#L152`, `DesignDecisions#L92` from `"marks completed"` to `"logs valid attempt & 1★/2★ achievement without completing Capstone or unlocking next module"`. |
| **Option C:** Separate minimum Capstone completion threshold (e.g. `isCompleted` at `>=95%` any WPM, `capstonePassed` at `>=95% & >=WPM`) | Middle ground: high-accuracy slow typists get `isCompleted`, fast unlock waits. | `+25` still on `1★`, `+150` on speed+acc. | **Code + DB risk:** Still splits `isCompleted` from `learning_progress.moduleMastery` in `LearningService#L155` (needs `lesson_attempts` lookup or `V5` migration). Unjustified complexity. |

---

### D-03: Learning Mode Routing (`CONFIRMED`)

- **Verified Implementation vs. Contract `#L52` ([Verified Fact]):**
  - [`App.tsx#L27`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L27) mounts `<Route path="/learning-mode" element={<LearningMode />} />`.
  - Five navigation entry points target `/learning-mode`: [`Sidebar.tsx#L61`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/Sidebar.tsx#L61), [`CommandPalette.tsx#L83`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/CommandPalette.tsx#L83), [`QuickPracticeCards.tsx#L33`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/QuickPracticeCards.tsx#L33), [`WeakKeyHeroBanner.tsx#L157`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/WeakKeyHeroBanner.tsx#L157), [`TopUtilityBar.tsx#L20`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/TopUtilityBar.tsx#L20), and [`useKeyboardShortcuts.ts#L98`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L98) (`Ctrl+3`).
  - [`LearningMode.tsx#L6-L112`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx#L6-L112) is a **routed static placeholder page** (hardcoded 4-module array, `"Resume Current Lesson"` / `"Start Module"` buttons with zero `onClick`/API wiring).
  - **Route Conflict with D5 Specs ([Approved Requirement]):** `CURRICULUM_ROADMAP#L3` (`/learning`), `LESSON_BRIEFING#L3` (`/learning/lesson/:id`), `INTERACTIVE_DRILL#L3` (`/learning/lesson/:id/drill`), and `MODULE_MASTERY#L3` (`/learning/module/:id/mastery`) specify `/learning/*`, whereas the implemented SPA routes `/learning-mode` (`D5` `/learning` falls through `App.tsx#L40` `<Route path="*" element={<Navigate to="/" />} />`). Step 2+ must explicitly harmonize or redirect `/learning` <-> `/learning-mode`.

---

### D-04: `F5` and `Shift+F5` Shortcut & Reset Behavior (`CONFIRMED WITH QUALIFICATION`)

#### Verification of All 10 Shortcut Questions ([Verified Fact])
1. **Is `F5` currently intercepted?** **Yes** — globally in `useKeyboardShortcuts.ts#L18-L21` (`{ capture: true }`, `e.preventDefault()`), in WebView2 Rust (`lib.rs#L40` `SetAreBrowserAcceleratorKeysEnabled(false)`), in `TypingTestArena.tsx#L221-L225` (`requestRestart()`), and in `TypingTestResults.tsx#L385-L389` (`onRetry()`).
2. **Is `Shift+F5` intercepted separately?** **No** — neither `useKeyboardShortcuts` nor `TypingTestArena`/`TypingTestResults` separates `Shift+F5` from `F5`.
3. **Do handlers check `event.shiftKey`?** **`NO` on `F5`/`Ctrl+R`!** `useKeyboardShortcuts.ts#L18-L19`, `TypingTestArena.tsx#L221`, and `TypingTestResults.tsx#L385` check `e.key === 'F5'` without `!e.shiftKey` (only `Ctrl+Shift+T` `#L65` and `F8`/`Ctrl+Shift+H` `#L228` check `shiftKey`). Thus **`Shift+F5` currently fires `F5` reload block AND `requestRestart()`/`onRetry()`!**
4. **Do handlers check `ctrlKey` / `altKey`?** `useKeyboardShortcuts.ts#L19` & `TypingTestArena#L221` check `(ctrlKey || metaKey) && !altKey && key.toLowerCase() === 'r'` (`TypingTestResults#L385` omits `!altKey`!); **`F5` checks neither `ctrlKey`, `altKey`, nor `shiftKey`!**
5. **Does native reload protection apply in all contexts?** **Yes** — `handleReloadCapture` (`{ capture: true }` `#L126`) runs when `useKeyboardShortcuts()` mounts inside [`AppShell.tsx#L15`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx#L15) (not `AppProviders.tsx#L10-L18`, which wraps Theme/Query/Router providers) across all routed pages (`Test`, `Learning`, `Results`), EXCEPT notice `TypingTestArena` tests mount `useKeyboardShortcuts` inside `TypingTestArena.test.tsx#L465`; in WebView2 production `lib.rs#L40` disables native accelerators window-wide.
6. **Is reset allowed while paused?** **Yes** in `TypingTestArena.tsx#L153-L160`: `handleGlobalKeyDown` runs even while `engineState === 'PAUSED'`!
7. **Does `>10s` confirmation apply while paused?** **NO — CONFIRMED BYPASS IN EXISTING ARENA!** `TypingTestArena.tsx#L154` checks `if (engineState === 'RUNNING' && activeSeconds > 10)` — so when `PAUSED` (`Pause Modal` OR ALREADY inside `Restart Confirm Modal`!), `engineState !== 'RUNNING'`, and **`requestRestart()` immediately executes `handleRestart()` with ZERO confirmation** regardless of `activeSeconds`!
8. **Are modal keyboard shortcuts suppressed?** Partially only: `useKeyboardShortcuts.ts#L41,L53` checks `querySelector('[role="dialog"]') !== null` ONLY for `handleKeyDown` (`F11, Ctrl+Shift+T, Ctrl+B, Ctrl+1..8`), **NOT** in `handleReloadCapture`, AND **`TypingTestArena.tsx#L771,L828` omits `role="dialog"` on both `pause-modal` and `restart-confirm-modal`** and NEVER suppresses `handleGlobalKeyDown`! Meanwhile [`LEARNING_MODE_INTERACTIONS.md#L62`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L62) mandates *"When an active modal ... is open, `F5` and `Ctrl + R` are strictly suppressed"*.
9. **Is `F5` advertised inside the Pause Modal?** **Yes** — BOTH [`TypingTestArena.tsx#L809`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L809) (`Restart Test (F5)` button) AND [`LEARNING_MODE_STATES.md#L69`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L69) (`[ Restart Stage (F5) ]`) advertise `(F5)` inside the Pause Modal (contradicting `LEARNING_MODE_INTERACTIONS#L62`'s blanket modal suppression!).
10. **Does event propagation cause duplicate handling?** Not between `useKeyboardShortcuts` (`preventDefault` only, no `reset`) and `TypingTestArena` (`requestRestart` once) today, **because** `TypingTestArena` unmounts on Results and only one arena mounts at a time. However, if a Pause Modal adds a button/handler listening concurrently or `Shift+F5` lacks `!e.shiftKey` mutual exclusion, duplicate/conflicting resets occur!

#### Keyboard Shortcut Ownership Matrix (`SCR-202` Implemented vs. `SCR-303` Proposed)

| Binding | `lib.rs` (WebView2) | `useKeyboardShortcuts` (`capture`) | `useKeyboardShortcuts` (`bubble`) | `TypingTestArena` (`window`) | `useKeystrokeCapture` (`div` scoped) | Learning Mode (`M4-PO-07` Proposed) Ownership |
|---|---|---|---|---|---|---|
| **`F5`** *(unmodified)* | Disabled (`#L40`) | `preventDefault()` (`#L18`) | Pass-through | `requestRestart()` (`#L221` — lacks `!shiftKey` & modal guard) | `IGNORED` (`classifier#L47`) | **Stage Restart** (`!shiftKey && !ctrlKey && !altKey`, blocked in `ConfirmModal`; clarify Pause Modal button vs `Esc`) |
| **`Shift+F5`** | Disabled (`#L40`) | **Currently caught as `F5` (`#L18`)** | Pass-through | **Currently fires `requestRestart()`** (`#L221`) | `IGNORED` | **Lesson Restart** (`e.key==='F5' && e.shiftKey && !ctrlKey && !altKey` — must exclude from stage-restart check!) |
| **`Ctrl+R`** | Disabled (`#L40`) | `preventDefault()` (`#L19`, `!altKey`) | Pass-through | `requestRestart()` (`#L221`, `!altKey`) | `IGNORED` (`#L82`) | **Stage Restart** (`!e.shiftKey`, reload always blocked) |
| **`Ctrl+Shift+R` / `Alt+R`** | Disabled | **`Ctrl+Shift+R` blocked (`#L19`)** | Pass-through | **`Ctrl+Shift+R` fires `requestRestart()`!** | `IGNORED` | **D5 Fallback Stage Restart** (`INTERACTIONS#L63` — conflicts if `Shift` means Lesson Restart!) |
| **`Esc`** | Pass | Pass | Pass | Pass | `onEscape` (`Pause`/`Resume` `#L47`) | Pause (`IDLE`/`RUNNING` -> `PAUSED`), Cancel modal (`STATES#L61-L80`), `SCR-302` Back |
| **Pause Modal Click** | N/A | N/A | N/A | Calls `handleRestart()` (`#L806`) | Inactive | Explicit buttons: `[ Resume ]`, `[ Restart Stage ]`, `[ Restart Lesson ]`, `[ Exit ]` |

- **Stage Restart vs. Lesson Restart Preservation Contract (`M4-PO-07`):**
  - *Previous stage snapshots (`Stages 1..k-1`):* **`F5` Preserves**, `Shift+F5` Discards.
  - *Aggregate lesson metrics / Raw counts (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`) / Elapsed active ms:* **`F5` Preserves `1..k-1` & zeroes current Stage `k`** (discarding aborted Stage `k` attempt cleanly); `Shift+F5` zeroes all `1..5`.
  - *Stage 4 per-key `>15%` remediation (`SCR-303#L157`):* Computed over committed stage telemetry (`1..4` cleanly finalized); if triggered as a remediation sub-step, `F5` restarts remediation/Stage 4 per PO choice.
  - *Stage 5 assessment state:* Reached using clean `Stages 1..4` raw totals + clean Stage 5 run, evaluated atomically on Stage 5 end.

---

### D-05: Investigation Question Count and Escape Reference (`CONFIRMED WITH QUALIFICATION`)

- **Question Count Mismatch (`CONFIRMED`):** [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L115`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L115) states *"Direct Answers to All 7 Investigation Questions"*, whereas `#L117-L125` lists **only 6 items (`1` through `6`)**. *(Question `5` combined multi-part Learning/Developer symbols; there is no `7.` item.)*
- **`Escape` in `D7_ASSET_REQUIREMENTS.md` (`ADDITIONAL CLARIFICATION VERIFIED`):** Inspection of [`D7_ASSET_REQUIREMENTS.md#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) shows Row 1 Col 1 depicts `` `[~`]` ``, omits **`Escape` (`[Esc]`) completely** (0 mentions in `#L1-L117`), and adds the 65% nav/arrow cluster (`Del`, `PgUp`, `PgDn`, `▲◀▼▶`). Conversely, [`TYPING_COMPONENTS.md#L15`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15) and [`VirtualKeyboard.tsx#L20`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L20) place `Escape` in Row 1 Col 1 and omit `` ` ``/`~` and nav/arrow keys. Thus **`D2/VirtualKeyboard` (`60` keys, no nav cluster, `Esc` present, `` ` ``/`~` absent) directly contradicts `D7` (`67` keys, nav cluster + `` ` ``/`~` present, `Esc` absent)**!

---

### D-06: Stale `95%` References Across D5 Specifications (`CONFIRMED + ADDITIONAL ISSUE IDENTIFIED`)

| File | Section / Line | Existing Wording | Actual Intended Meaning | Conflict / Category | Required PO Decision |
|---|---|---|---|---|---|
| `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md` | §1.1 `#L22` | *"testing retention with a >= 95% accuracy passing threshold"* | Advisory proficiency target (actual regular lesson pass is `>= 90.0%` `1★`; Capstone `>= 95.0%`) | Direct conflict (`D5_REVIEW#L44-L61`, `LearningService#L49`) — **Stage-level target vs. Lesson pass** | **`M4-PO-06`** |
| `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md` | §5 `#L134`, §5.1 `#L141-L142` | `#L134`: `(Target: >= 95%)`; `#L141`: `>= 95.0% (On track for 3 stars)`; `#L142`: `90.0% - 94.9% (Passing, 2 stars)` | `#L134` = advisory target; `#L141` (`>=98%` for `3★`, `95–97.9%` for `2★`) & `#L142` (`90–94.9%` = **`1★`**, NOT `2★`) are **Star-rating thresholds** | Incorrect star labels vs `PED_CALC#L28-L34` | **`M4-PO-06`** |
| `LEARNING_MODE_UX_SPECIFICATION.md` | §1 `#L18` | *"Lessons mandate high precision (>= 95%) before unlocking subsequent challenges."* | Regular lessons unlock at `>= 90%` (`1★`); Capstones unlock modules at `>= 95%` & `>= WPM` | Unconditional `95%` unlock prose conflicts with `1★` `90%` rule — **Lesson completion threshold** | **`M4-PO-06`** |
| `LEARNING_MODE_DESIGN_DECISIONS.md` | §1 Decision 04 `#L34` | **`NEW FINDING:`** *"Mandate >= 95.0% Accuracy to pass any lesson or module assessment"* | Superseded internally within the **same file** by Decision 11 `#L90-L92` (`>=90%` regular lesson, `>=95%` Capstone) | Self-contradiction (`#L34` vs `#L90`) — **Lesson completion threshold** | **`M4-PO-06`** *(Additional issue)* |
| `LESSON_BRIEFING_SPECIFICATION.md` | §2 `#L59` | `[ Skip Briefing ] Target: 95% Accuracy` | Advisory proficiency target (`>= 95%` for `2★` Mastery Target / `90%` Min Pass) | Ambiguous HUD target label without `90%` min note — **Advisory target** | **`M4-PO-06`** |
| `D5_REVIEW_RESOLUTION.md` / `SCR-304` / `Roadmap` / `Design Decisions` | `#L35` / `#L31` / `#L152` / `#L92` | `1★` Capstone *"logs a valid lesson completion record"* / *"marks the lesson completed"* | Capstone remains **`INCOMPLETE*` (`isCompleted = false`)** per `PED_CALC#L37-L41` & `LearningService#L155,L420` (unless `Option A` is chosen!) | Spec vs Backend & `PED_CALC` conflict — **Capstone completion** | **`M4-PO-06` & `M4-PO-04`** (`D-02`) |
| `MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`, `LEARNING_MODE_STATES.md`, `D5_COMPLETION_REPORT.md` | `SCR-304#L18,L96,L98`; `STATES#L104,L116`; `D5_COMP#L38,L72-L84` | `SCR-304` Module Mastery requires `>= 95.0%` + `>= WPM_target` | Intended & authoritative **Capstone completion / mastery threshold** (`>=95%` AND `>= targetWpm`) | None *(consistent with `LearningService#L50,L269-L273`, note `#L98` banner also checks speed)* | None (keep aligned) |

---

### D-07: Source Line References and Informal Curriculum Notes (`CONFIRMED WITH QUALIFICATION`)

1. **`lessons-v1.json` Module 2 & 3 Boundary Lines ([Verified Fact]):**
   - JSON path `$.lessons[8]` (`MOD2_LES09`): opening `{` is at **`#L182`**, `"id": "MOD2_LES09"` at `#L183`, closing `},` at `#L317`. Contract `#L40` wrote `#L183-L317` (pointing at `"id"` line instead of `{`).
   - JSON path `$.lessons[16]` (`MOD3_LES17`): opening `{` is at **`#L318`**, `"id": "MOD3_LES17"` at `#L319`, closing `},` at `#L453`. Contract `#L40` wrote `#L319-L453`.
   - `MOD1_LES01` starts `{` at `#L46` (`MOD1_LES08` ends `#L181`); `MOD4_LES25` starts `{` at `#L454` (`MOD4_LES32` ends `#L589`).
2. **Line `157` Investigation ([Verified Fact]):**
   - In [`lessons-v1.json#L157`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L157), line 157 is `"isCapstone": false,` inside `$.lessons[6]` (`MOD1_LES07`). **`lessons-v1.json` contains ZERO comments, ZERO informal strings, and ZERO practice-text defects on `#L157`.**
   - Instead, the informal phrase (`"adding j words like hajj/raj/jazz? no, pure home-row jj drills"`) resides at [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L157`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L157) inside the Section 8 Markdown option table! It is strictly a **documentation prose quality note inside the PO contract**, NOT a curriculum JSON validation or practice-text issue.

---

### D-08: Missing Architectural, Compatibility and Metric Considerations (`A–G`)

- **A. Space `' '` Exemption (`CUR-VAL-06`):** `MOD1_LES01` (`#L54,L61`), `MOD1_LES02` (`#L71,L78`), `MOD1_LES03` (`#L88,L95`) use `' '` as word separator before `MOD1_LES04` (`#L105` teaches `" "`), and `MOD1_LES05–08` omit `" "` from `targetKeys`. Validator `CUR-VAL-06` **must distinguish structural word-delimiter `' '` (always permitted unless a stage tests single-char unbroken drills)** from printable symbol/letter targets (`'t','c','n','x','b','#','>'`), preventing false rejection of valid `MOD1–3` word drills!
- **B. Five-Stage UX Consistency (`MOD1–3` Legacy vs. `MOD4` Staged):**
  - *Option B1:* Explicit Legacy Single-Stage Mode when `stages` is empty (`MOD1–3` run single-stage UI labeled cleanly without `Stage 1/5` chrome).
  - *Option B2:* Present `1/1 Stage` inside `SCR-303` frame for legacy `MOD1–3` vs `1/5..5/5` for `MOD4` (partially satisfies shell consistency, visually differs across modules).
  - *Option B3:* Versioned catalog (`catalogVersion: "1.1.0"`) authoring `5` stages for all `32` lessons (`160` stages) before enabling strict `5`-stage UI (`SCR-303#L16` compliance at higher authoring cost). **[Pending PO Decision in `M4-PO-08` / `M4-PO-02`].**
- **C. Java Constructor & Jackson Compatibility ([Verified Fact]):**
  - [`CurriculumCatalog.LessonDefinition`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) has **`15` components** (called directly in `CurriculumRegistryTest.java#L54-L57,L71-L77,L90-L96`).
  - [`LessonDetailResponse`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33) has **`26` components** (called in `LearningService#L206-L233` & `LearningControllerTest#L58-L62`).
  - **`CurriculumRegistryTest.java#L16` instantiates `new ObjectMapper()` directly!** By default Jackson fails on unknown JSON properties (`FAIL_ON_UNKNOWN_PROPERTIES = true`), meaning adding `layoutId`/`targetChords`/`stages` to `lessons-v1.json` WITHOUT adding them to `LessonDefinition` immediately breaks `CurriculumRegistryTest` (or legacy Spring configs)!
  - *Compatibility Strategy (without changing behavior now):* Append new nullable/optional components at the end of `LessonDefinition` / `LessonDetailResponse`, preserve compact **15-arg and 26-arg overload constructors** delegating defaults (`null`/`"en-US-ANSI-65"`, `List.of()`), normalize nulls in compact constructor, and serialize optional arrays (`targetChords: []`, `stages: []`) to keep all REST consumers & Step 1 tests compatible!
- **D. Metric Aggregation & `F5` Precision (`Worked Counterexample`):**
  - `metricCalculator.ts#L31,L531` rounds `GrossWPM`, `NetWPM`, `Accuracy`, and `elapsedSeconds` to 1 decimal place (`roundToOneDecimal`).
  - *Why averaging or summing rounded per-stage metrics fails:* Suppose Stage 1 completes `10` net words in `6s` (`100.0 WPM`) and Stage 2 completes `20` net words in `60s` (`20.0 WPM`): the naive stage-WPM mean is `(100 + 20) / 2 = 60.0 WPM`, whereas true time-weighted cumulative WPM is `30 words / 1.1 min = 27.3 WPM`! Similarly, summing rounded per-stage seconds (`12.04s -> 12.0s` across `5` stages drops up to `0.2s`), and averaging stage accuracies (`Stage 1: 100%` on `10` chars + `Stage 5: 88%` on `200` chars -> unweighted mean `94.0% PASS` vs true cumulative `(10 + 176) / 210 = 88.6% FAIL`!).
  - **Mandatory Invariant:** Planned `useLearningStore` MUST accumulate **exact raw unrounded integers and milliseconds** (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`, `activeDurationMs`, merged `keyTelemetry` map, concatenated `rawIkis[]`) across `completedStages[]` and invoke `calculateMetrics()` ONCE! Also specify whether triggered Stage 4 `>15%` remediation (`SCR-303#L157`) resets back to Stage 4 start on `F5` and whether remediation strokes enter aggregate telemetry.
- **E. Timed & Untimed Stage Behavior (`useTypingEngineStore.ts#L185-L191,L320-L362` [Verified Fact]):**
  - When `config.targetDurationSeconds` is **unset (`undefined`)**, `handleClassifiedKey` stops cleanly at `nextCursorIndex >= characters.length` and calls `completeSession()` (`#L349-L361`). **Untimed Stages `1–4` behave cleanly this way.**
  - When `config.targetDurationSeconds > 0`, finishing the text early triggers `#L321-L348` (`continuationPassage` loop appends `separator + basePassage` without calling `completeSession`), ending strictly when `activeDurationSeconds >= targetDurationSeconds` (`tickTimer#L622` / `#L187`).
  - **Risk / Requirement for Timed Stage 5:** If Stage 5 runs with a fixed duration (`60s` or `120s`/`180s`), `useTypingEngineStore` MUST run Stage 5 cleanly re-initialized (`resetSession()` -> snapshot `Stages 1–4` -> `initializeSession(stage5Text, { mode: 'learning-mode', targetDurationSeconds: stage5Timer })`), so `continuationPassage` loops Stage 5 safely (or stays `undefined` if Stage 5 is an untimed long passage!). On `F5` stage restart, `clock.reset()` & `resetSession()` restore Stage `k`'s exact original passage & timer without carrying Stage 5 continuations backward.
- **F. `REV-01` Fingerprint Columns (`V4` vs. Learning Mode [Verified Fact]):**
  - [`V4__add_session_audit_and_fingerprint.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) added 6 nullable columns on `typing_sessions` for `POST /api/v1/sessions` (`TypingSessionService#L275,L317-L322`).
  - [`LearningService.java#L307-L322`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L307-L322) constructs `TypingSessionEntity` via the **14-arg constructor**, intentionally leaving all 6 `V4` columns **`NULL`**, because Learning Mode idempotency is handled independently by [`LearningService#L248-L259,L538-L559`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L248-L259) (`lesson_attempts` `uq_lesson_attempts_session` + `isAttemptPayloadIdentical`).
  - **Classification:** **Expected by API separation (`LearningService` vs `TypingSessionService`)** with zero runtime breakage (`DashboardService` & `TypingSessionService.getRecentSessions` read entities safely; `resolveExistingSessionOutcome` fails closed `409` if someone ever cross-submitted a Learning UUID to `/api/v1/sessions`, and `LearningService#L257` rejects pre-existing `/sessions` UUIDs `409`). Future concern only if a future unified `typing_sessions` audit sweep expects non-null `payload_fingerprint` on `LEARNING_MODE` rows (`out of V4 / REV-01 scope`).
- **G. Dependency Graph Gaps (`CONFIRMED` + Additional Edges):** Confirmed `§11` of the original Contract missed `M4-PO-02 -> M4-PO-08`, `M4-PO-03 -> M4-PO-05`, and `M4-PO-03 -> M4-PO-08`. Additionally: **`M4-PO-01 -> M4-PO-08`** (`targetChords[]` vs `targetKeys[]` compat) and **`M4-PO-06 -> M4-PO-08`** (`1★` Capstone completion semantics vs `LearningProgress` compatibility).

```mermaid
flowchart LR
    PO3["M4-PO-03: 65% Layout & Symbol Scope"] --> PO1["M4-PO-01: Shift & Chords"]
    PO3 --> PO5["M4-PO-05: Grammar & CUR-VAL"]
    PO3 --> PO8["M4-PO-08: Compat & Mod 1-3 Scope"]
    PO3 --> PO4["M4-PO-04: Grand Capstone"]
    PO1 --> PO5
    PO1 --> PO8
    PO5 --> PO8
    PO2["M4-PO-02: Hybrid 5-Stage & V3 DB"] --> PO6["M4-PO-06: Grading & Completion"]
    PO2 --> PO7["M4-PO-07: F5 Reset Scope"]
    PO2 --> PO8
    PO2 --> PO4
    PO6 --> PO4
    PO6 --> PO8
```

---

## 3. Complete `D-01` through `D-08` Reconciliation Matrix

| Finding | Original Claim | Independently Verified Result | Classification | Evidence | Required Documentation Treatment | PO Decision Required |
|---|---|---|---|---|---|---|
| **D-01** | Contract `#L172`: `>= 95.0%` `< 50 WPM` yields `1★`. | `>= 98.0%` `< targetWpm` yields **`2★`** (`95–97.9%` `< targetWpm` yields `1★`), both with `isPassed=false`, `capstonePassed=false`, `isCompleted=false`. | **`CONFIRMED`** | [`LearningService.java#L483-L488`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L483-L488); [`LearningServiceTest.java#L137-L147`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java#L137-L147) | Correct table in V2 Decision Sheet under `M4-PO-04` & `M4-PO-06` | **`M4-PO-04`**, **`M4-PO-06`** |
| **D-02** | Contract omitted D5 `1★` Capstone `"marks completed"` vs `LearningService#L420` `isCompleted=false`. | `D5_REVIEW#L35`, `SCR-304#L31`, `Roadmap#L152`, `DesignDecisions#L92` conflict directly with `PED_CALC#L37-L41` & `LearningService#L155,L420` (`+25` XP also triggers `#L341`). | **`CONFIRMED`** | [`LearningService.java#L155,L341,L420`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L155); [`SCR-304#L31`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L31); [`PED_CALC#L37-L41`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L37-L41) | Add explicit Capstone completion policy options (A/B/C) to `M4-PO-06` + cross-ref `M4-PO-04` | **`M4-PO-06`** *(Sub-decision)* & **`M4-PO-04`** |
| **D-03** | Contract `#L52`: `LearningMode.tsx` is an *"unrouted placeholder"*. | `LearningMode.tsx` IS routed at `/learning-mode` (`App.tsx#L27`, `Sidebar`, `Ctrl+3`, etc.), while D5 specs use `/learning/*`. | **`CONFIRMED`** | [`App.tsx#L27`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L27); [`useKeyboardShortcuts.ts#L98`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L98); [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx) | Correct description & log `/learning-mode` vs `/learning/*` route alignment in `M4-PO-08` & Risks | **`M4-PO-08`** *(Step 2 route choice)* |
| **D-04** | `Shift+F5` collides with `F5`, `PAUSED` skips `>10s` guard, D5 modal `F5` rules conflict. | Confirmed all 10 points: `!e.shiftKey` missing on `F5#L18,L221`; `PAUSED` bypasses `#L154`; `pause-modal`/`restart-confirm-modal` lack `role="dialog"`; `Ctrl+Shift+R` (`INTERACTIONS#L63`) also hits `requestRestart()` `#L221` & reload guard `#L19`! | **`CONFIRMED WITH QUALIFICATION`** *(added `Ctrl+Shift+R` & `TypingTestResults#L385` findings)* | [`TypingTestArena.tsx#L153-L160,L220-L225,L771,L828`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L153-L160); [`useKeyboardShortcuts.ts#L15-L23,L41`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23); [`TypingTestResults#L385`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L385) | Include Shortcut Matrix & `!e.shiftKey`/modal rules in `M4-PO-07` | **`M4-PO-07`** |
| **D-05** | Contract `#L115` says `7` questions (`6` listed); `D7#L35` omits `Escape`. | `1–6` listed under `"7 Questions"` heading; `D7_ASSET_REQUIREMENTS#L35` omits `Escape` (puts ``[~`]`` in Col 1 + adds nav cluster vs `TYPING_COMPONENTS#L15` & `VirtualKeyboard#L20`). | **`CONFIRMED`** | [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L115-L125`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L115-L125); [`D7#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) | Clarify `D7` omitting `Escape` explicitly in `M4-PO-03` | **`M4-PO-03`** |
| **D-06** | Contract missed stale `95%` prose in `UX#L18`, `SCR-302#L59`, `SCR-303#L134`. | **All confirmed PLUS newly discovered [`LEARNING_MODE_DESIGN_DECISIONS.md#L34`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md#L34)** (`">= 95.0% to pass any lesson"` contradicting Decision 11 `#L90`!). | **`CONFIRMED`** + **`ADDITIONAL ISSUE IDENTIFIED`** | [`LEARNING_MODE_DESIGN_DECISIONS.md#L34,L90`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md#L34); `UX#L18`; `SCR-302#L59`; `SCR-303#L22,L134,L141-L142` | Update full D5 reconciliation target list under `M4-PO-06` | **`M4-PO-06`** |
| **D-07** | JSON `#L182`/`#L318` off-by-1 & `#L157` informal prose (`"hajj/raj/jazz? no..."`). | JSON `{` is `#L182`/`#L318` (vs `#L183`/`#L319` `"id"`); **`lessons-v1.json#L157` is `"isCapstone": false`** (`0` comments/notes in JSON); informal prose lives in **Contract `#L157`** only. | **`CONFIRMED WITH QUALIFICATION`** | [`lessons-v1.json#L157,L182,L318`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L157); [`FINAL_PO_DECISION_CONTRACT.md#L157`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md#L157) | Remove informal note when drafting remediated docs (contract left untouched) | None |
| **D-08** | Missing Space `' '` exemption, Mod `1–3` UX, record constructors, raw sums, timed loop, `V4` NULLs, missing deps. | All `7` architectural items (`A–G`) confirmed **+ Jackson `new ObjectMapper()` `FAIL_ON_UNKNOWN_PROPERTIES` hazard (`CurriculumRegistryTest#L16`) + `M4-PO-01/06 -> M4-PO-08` links**. | **`CONFIRMED WITH QUALIFICATION`** + **`ADDITIONAL ISSUE IDENTIFIED`** | `lessons-v1#L61`, `CurriculumRegistryTest#L16,L54`, `LearningControllerTest#L58`, `useTypingEngineStore#L321`, `LearningService#L307` | Integrated directly into V2 Decision Sheet (`M4-PO-02,04,05,07,08`) | **`M4-PO-02,04,05,07,08`** |

---

## 4. Remaining Unresolved Conflicts & Questions

1. **Capstone Completion Flag (`D-02`):** Approve Option A, B *(recommended)*, or C for `1★` / speed-short `2★` Capstones (`learning_progress.is_completed` vs `SCR-304#L31`/`D5_REVIEW#L35`).
2. **Capstone Stage 5 Timer (`M4-PO-04`):** `180s` (`Roadmap#L196`), `120s` (`SCR-304#L127`), or untimed long passage (`~750–900` ch).
3. **Physical Keyboard Scope (`M4-PO-03`):** `#`, `>`, `\`, `` ` ``/`~` placement; `60`-key vs true `65%` nav/arrow layout (`D2` vs `D7` omitting `Escape`).
4. **Step 2 Legacy `MOD1–3` UX (`M4-PO-08`/`02`):** Single-stage legacy mode vs `1/1` vs full `5`-stage Mod 1–3 authoring; `/learning-mode` vs `/learning` route decision.
5. **Stage 4 Remediation & Pause Modal `F5` (`M4-PO-07`):** Remediation telemetry/reset rules + reconciling `INTERACTIONS#L62` vs `STATES#L69` & `Ctrl+Shift+R`.

**STOPPED — Strictly read-only reconciliation complete. Original documents untouched; no code/JSON/SQL/test changes or builds executed. Proceed only upon explicit Product Owner sign-off on [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md).**
