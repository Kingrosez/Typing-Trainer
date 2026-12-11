# Stage 2.5.3 Module 4 Product Owner Decision Sheet (V2 — Evidence-Reconciled)
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Verified Decision Record Template**

- **Date:** `2026-11-30`
- **Reconciliation Companion:** [`STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md)
- **Prior Baseline (Preserved Unchanged):** [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) | [`STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md)
- **Authority Boundary:** **Zero recommendations are pre-approved.** Original documents remain unmodified. All eight decisions (**`M4-PO-01` through `M4-PO-08`**) and sub-decisions remain **`PENDING PO APPROVAL`**.

### Recommended Dependency Approval Order *(See Reconciliation Report §2G)*
1. **Batch 1 (Root Physical & Stage Scope):** **`M4-PO-03`** + **`M4-PO-02`**
2. **Batch 2 (Shift Chords, Accuracy & Capstone Semantics):** **`M4-PO-01`** + **`M4-PO-06`** *(incl. Capstone `1★`/`<WPM` completion rule)*
3. **Batch 3 (Shortcuts, Grammar & Rollout):** **`M4-PO-07`** + **`M4-PO-05`** -> **`M4-PO-08`**
4. **Batch 4 (Grand Capstone Synthesis):** **`M4-PO-04`** *(links back to `M4-PO-06` completion & Stage 5 timer)*

---

## `M4-PO-01`: Shift Mapping and Physical Key Combinations

- **Verified Current Behavior ([Verified Fact]):** [`lessons-v1.json#L462,L564,L581`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L462) uses undifferentiated `"Shift"` and omits Shift in `MOD4_LES26–30` (`LES28` has `12` Shift strokes; `LES29` has `14` Left-Shift strokes). [`TYPING_COMPONENTS.md#L60`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L60) lists `Shift` solely under `Right Pinky` (`Left Shift`, `/`, `\`, `` ` ``, shifted table omitted). [`VirtualKeyboard.tsx#L70,L81,L156-L159`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L70) renders duplicate `.key: 'Shift'` buttons and highlights `0` shifted symbols (`! " # % & ( ) + > ?`). All `61` Mod 4 shifted strokes (`32` R-Shift, `29` L-Shift) are physically opposite-hand US-ANSI valid.
- **Approved Requirements ([Approved Requirement]):** [`PO-253-02-D05`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L61-L66) mandates opposite-hand `Shift` + target-key highlighting and finger naming for `MOD4_LES25–32`.
- **Available Options:**
  - **Option A — Generic `"Shift"` string:** Minimal JSON; leaves L/R Shift & `? -> /` unresolved.
  - **Option B — String tokens `"Left Shift"` / `"Right Shift"`:** Names Shift keys; detaches specific symbol-to-Shift pairing in multi-hand lessons (`LES28/30`).
  - **Option C — Structured `targetChords[]` (`physicalKeyId`, `outputChar`, `modifier: NONE|LEFT_SHIFT|RIGHT_SHIFT`, `targetHand: LEFT|RIGHT|THUMB`, `targetFinger`, `modifierFinger`, `layoutId`) + Flat `targetKeys[]` Projection:** Unique `LeftShift`/`RightShift` IDs resolve `VirtualKeyboard` collisions & enable opposite-hand UI cues cleanly.
- **Technical Consequences:** Additive `KeyChordSpec` on `CurriculumCatalog`/`LessonDetailResponse` (`15`/`26`-arg overloads kept per `M4-PO-08`), `TYPING_COMPONENTS.md#L52-L63` repair, Step 2 `VirtualKeyboard.tsx` chord lookup.
- **Recommended Option:** **Option C** *(`[Recommendation]` — Pending PO Approval)*.
- **Dependencies:** Depends on `M4-PO-03`; feeds `M4-PO-05`, `M4-PO-08`, `M4-PO-04`.
- **Evidence:** `lessons-v1.json#L454-L589`; `TYPING_COMPONENTS.md#L52-L63`; `VirtualKeyboard.tsx#L17-L93,L156-L159`; `keystrokeClassifier.ts#L16-L100`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C / Reject / Revise)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-02`: Five-Stage Structure, Persistence and XP

- **Verified Current Behavior ([Verified Fact]):** [`CurriculumCatalog.LessonDefinition#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) has only a single scalar `practiceText` (`121–180` ch in Mod 4). [`LearningService.java#L52-L53,L289-L298`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298) enforces `durationSeconds >= 30.0 && words >= 20.0` for Base XP: **`MOD4_LES29` (`121` ch) completes in `29.04s < 30.0s` at `50.0 WPM` (`0` Base XP)**, and `LES25–28,30` fail above `50.4–52.8 WPM`. `V3` (`learning_progress`, `lesson_attempts`) persists atomically per lesson (`LearningService#L237-L474`), using `LessonCompletionRequest.passage` (`<=10,000` ch). Stages `1–5` have no DB checkpoint table.
- **Approved Requirements ([Approved Requirement]):** [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23) (5 stages); [`LEARNING_MODE_STATES.md#L83-L88`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L83-L88) (continuous metrics); [`API_CONTRACT.md#L563,L966`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L966) (lesson-atomic persistence & daily diminishing returns per `lessonId`).
- **Available Options:**
  - **Option A — Keep Single `practiceText` (expand `>= 200–250` ch):** Zero schema change; violates D5 5-stage UI.
  - **Option B — Replace `practiceText` with `stages[]`:** Pure staged model; breaks existing 15-arg callers/tests & risks V5 DDL if persisted per stage.
  - **Option C — Hybrid (`stages[1..5]` + non-blank fallback `practiceText`) + Lesson-Atomic `V3` Persistence (`0` Flyway migration):** Planned `useLearningStore` runs untimed Stages `1–4` (`targetDurationSeconds = undefined`) + Stage `5` (`useTypingEngineStore` clean stage transition), accumulating raw strokes/ms for 1 atomic `POST .../complete` (`>= 60–300s`, clearing `30s` XP gate naturally).
- **Technical Consequences:** Zero Flyway migration; zero XP/daily-cap changes; additive `stages[]` in `LessonDetailResponse`; `MOD1–3` stage UX parity governed under `M4-PO-08` Part B.
- **Recommended Option:** **Option C** *(`[Recommendation]` — Pending PO Approval)*.
- **Dependencies:** Root decision; feeds `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04`.
- **Evidence:** `LearningService.java#L52-L56,L237-L474`; `GamificationService.java#L68-L133`; `V3__create_learning_mode_schema.sql`; `useTypingEngineStore.ts#L320-L362`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C / Reject / Revise)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-03`: Keyboard Coverage and Physical Layout

- **Verified Current Behavior ([Verified Fact]):** [`VirtualKeyboard.tsx#L17-L93,L139`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` physical keycaps** (`14+14+13+12+7` — physically a `60%` matrix lacking nav/arrows, labeled `"65% Mechanical US-QWERTY"`): `46` Row `1–4` printable keys (`12+13+11+10`) + `1` `Spacebar` = `47` printable unshifted inputs (`8` modifiers, `5` non-printable controls). Row 1 Col 1 has `Escape` (`#L20`), omitting `` ` ``/`~` (as does [`TYPING_COMPONENTS.md#L15`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15)), whereas [`D7_ASSET_REQUIREMENTS.md#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) shows `67` keys with ``[~`]`` + nav/arrows and **omits `Escape` completely**. Across all 32 lessons (`74` unique chars), `` ` ``, `\`, and `~ @ $ ^ * _ { } | : <` have `0` occurrences (`/` omitted from `TYPING_COMPONENTS#L59-L63`), while `#` and `>` appear cold in `MOD4_LES30#L554`.
- **Approved Requirements ([Approved Requirement]):** [`LEARNING_MODE_UX_SPECIFICATION.md#L16,L92`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md#L16) (`47 primary typing keys`, `65% ANSI`); [`PO-253-02-D04`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L50-L59) (D2 5-color palette).
- **Available Options:**
  - **Option A — Strict `47`-Key Row `1–4` + `Space` (`48`) + Teach `` ` ``/`~`, `\`, `#`, `>`:** Restores Row 1 Col 1 `` ` ``/`~` + nav/separate `Esc`; requires keyboard geometry change.
  - **Option B — Full `94`-Char Shifted+Unshifted Scope:** Overloads Mod 4 & duplicates [`DeveloperMode.tsx#L13-L48`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx#L13-L48).
  - **Option C — Compact `65%` (`layoutId: "en-US-ANSI-65"`: `46` Row `1–4` + `Spacebar` = `47` inputs) + Explicit Boundary on `#`, `>`, `\`, `` ` ``/`~` (Dev Symbols `@ $ ^ * _ { } : <` stay in Developer Mode):** Preserves 60-key compact matrix + resolves D2/D5/D7 documentation cleanly.
- **Technical Consequences:** Locks layout registry for `VirtualKeyboard.tsx` (D2 5-color + dual legends) & `CurriculumRegistry`; clarifies `"47"` terminology without silent redefinition.
- **Recommended Option:** **Option C** *(`[Recommendation]` — with PO sub-choices below required; Pending PO Approval)*.
  - *Sub-choice C1 (`#` & `>`):* `[ ] Keep & Declare in Mod 4`  /  `[ ] Remove from MOD4_LES30`
  - *Sub-choice C2 (`\`/`|` & `` ` ``/`~`):* `[ ] Teach in Mod 4`  /  `[ ] Developer Mode Only`
  - *Sub-choice C3 (Row 1 Col 1 / Nav Geometry):* `[ ] Compact 60-key UI w/ dual Esc+Fn/~ legend ("46+Space")`  /  `[ ] Full 65% UI w/ Col 1 ~/grave + Esc + Nav Arrows (harmonize D2/D7)`
- **Dependencies:** Root decision; feeds `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, `M4-PO-04`.
- **Evidence:** `VirtualKeyboard.tsx#L17-L93,L139`; `TYPING_COMPONENTS.md#L15-L64`; `D7_ASSET_REQUIREMENTS.md#L22,L34-L53`; `DeveloperMode.tsx#L13-L48`; `lessons-v1.json#L554`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C + C1–C3 / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-04`: Grand Capstone Assessment (`MOD4_LES32`) *(Cross-Referenced to `M4-PO-06`)*

- **Verified Current Behavior ([Verified Fact]):** [`lessons-v1.json#L574-L589`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L574-L589) (`MOD4_LES32`, `165` chars) declares `"` & `?` (`0` occurrences), omits `j, k, q, x, z, 4, 7, -, ', &, ;, /`, and executes `8` Shift strokes (`! % ( ) + M N O`). **Corrected Grading Behavior (`LearningService.java#L268-L273,L341-L371,L420,L479-L490`, `LearningServiceTest#L137-L147`):**
  - `< 90.0%` -> `0★` (`isPassed=false, capstonePassed=false, isCompleted=false`).
  - `90.0–94.99%` OR `95.0–97.99% (<50 WPM)` -> `1★` (`+25` First-Pass XP fires `#L341`, Base XP if QG met, **`isPassed=false, capstonePassed=false, isCompleted=false`**).
  - **`>= 98.0%` with `< 50.0 WPM` -> `2★`** (`+25` XP fires, Base XP if QG met, **`isPassed=false, capstonePassed=false, isCompleted=false`**).
  - `95.0–97.99%` (`>= 50 WPM`) -> `2★`; `>= 98.0%` (`>= 50 WPM`) -> `3★` (`isPassed=true, capstonePassed=true, isCompleted=true`, `+150` Module Mastery + `+15` if `3★`).
  - Also note timed Stage 5 in [`useTypingEngineStore#L321-L348`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L321-L348) auto-appends `continuationPassage` when `targetDurationSeconds` is set.
- **Approved Requirements ([Conflicting Requirement]):** [`CURRICULUM_ROADMAP#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196) states Stage 5 = **`3-Min Exam` (`180s`)**, whereas [`SCR-304#L127`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127) (Module 2 example) describes **`2-minute capstone assessment` (`120s`)**. Completion flag (`1★`/`2★` `<WPM`) conflicts between `SCR-304#L31`/`D5_REVIEW#L35` (`marks completed`) and `PED_CALC#L37-L41`/`LearningService#L420` (`isCompleted=false` — **governed by `M4-PO-06` Sub-Decision!**).
- **Available Options:**
  - **Option A — Expand single passage:** Violates 5-stage Capstone Roadmap (`#L196`).
  - **Option B — Narrow `targetKeys` to match `165`-char string:** Violates `Full Keyboard` certification.
  - **Option C — Five Assessed Capstone Stages (`1: Benchmark, 2: Alphanumeric, 3: Prose+Quotes, 4: Code/Math+Balanced Shift, 5: Final Exam`) Graded Atomically (`>=95% & >=50 WPM`):** Native `M4-PO-02` fit; tests every `M4-PO-03` key + dual Shift cleanly.
- **Technical Consequences:** Rewrites `MOD4_LES32` stages once `M4-PO-03` & `M4-PO-06` are decided; sets Stage 5 timing (`continuationPassage` active only if Stage 5 uses fixed timer).
- **Recommended Option:** **Option C** *(`[Recommendation]` — PO must explicitly pick Stage 5 Timer below; Pending PO Approval)*.
  - *Required Sub-Choice (Stage 5 Exam Duration):* `[ ] 3-Min Timed (180s — Grand Capstone L32 only; L08/16/24 stay 120s)` / `[ ] 2-Min Timed (120s — matches SCR-304)` / `[ ] Untimed Fixed Long Passage (~750–900 ch)`
- **Dependencies:** Depends on `M4-PO-02`, `M4-PO-03`, `M4-PO-01`, **`M4-PO-06` (Grading & Capstone `isCompleted` Policy)**.
- **Evidence:** `lessons-v1.json#L574-L589`; `LearningService.java#L268-L490`; `LearningServiceTest.java#L127-L161`; `CURRICULUM_ROADMAP#L196`; `SCR-304#L31,L127`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C + Stage 5 Timer / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-05`: Target-Key Grammar and Validation

- **Verified Current Behavior ([Verified Fact]):** [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) mixes uppercase `["Shift","A","Z","J","M"]` (`LES25`), lowercase `["a","z"]` shorthand (`LES31`), and missing `Shift` (`LES26–30`). [`CurriculumRegistry.validateCatalog#L172-L246`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L172-L246) enforces zero semantic content/Shift/case checks, and [`MOD1_LES01–03`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L61) use delimiter `' '` before `LES04` teaches Space.
- **Approved Requirements ([Approved Requirement]):** `PO-253-02-D05` Shift-chord instruction & fail-fast catalog integrity (`API_CONTRACT.md`).
- **Available Options:**
  - **Option A (`Alt 1`) — Informal Case-Insensitive Strings:** Simple strings; cannot enforce opposite-hand Shift (`CUR-VAL-09`) or prevent `LES25`/`LES31` ambiguity.
  - **Option B (`Alt 2`) — Canonical Typed Grammar (`KeyChordSpec` + `layoutId`) & `CUR-VAL-01..12` Validation (Explicit `' '` Delimiter Exemption in `CUR-VAL-06`):** Enforces missing targets (`05`), undeclared chars (`06`, exempting Space `' '`), case (`07`), missing Shift (`08`), same-hand Shift (`09`), layout (`10`), premature instruction (`11`), and stage/threshold/projection consistency (`12` — preventing unexpanded `["a","z"]` ranges or Capstone `passAccuracy != 95.0`).
- **Technical Consequences:** Deterministic startup validation & diagnostic JUnit assertions preventing future curriculum regressions.
- **Recommended Option:** **Option B (`Alt 2`)** *(`[Recommendation]` — with `' '` Space exemption & `CUR-VAL-12`; Pending PO Approval)*.
- **Dependencies:** Depends on `M4-PO-01`, `M4-PO-03`; feeds `M4-PO-08`.
- **Evidence:** `CurriculumRegistry.java#L172-L246`; `CurriculumRegistryTest.java#L19-L119`; `lessons-v1.json#L46-L589`.
- **PO Decision:** `______________________________` *(Option A [Alt 1] / Option B [Alt 2] / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-06`: Stage 5 Accuracy, Lesson Completion, and Capstone `isCompleted` Policy *(Reconciled `D-02` & `D-06`)*

- **Verified Current Behavior ([Verified Fact]):** [`LearningService.java#L49-L51,L155,L268-L273,L341,L420,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) enforces `90.0%` (`1★`) for standard lesson `isPassed/isCompleted` and unlocks, and `>= 95.0%` + `>= targetWpm` (`2★+`) for Capstone `capstonePassed/isCompleted` + module unlock. **At `90.0–94.99%` on Capstones (or `>= 95.0%` `< targetWpm`, even earning `2★` at `>= 98.0%`), `LearningService` awards `+25` First-Pass XP (`#L341`) and Base XP (`if QG`), but keeps `isPassed = false`, `capstonePassed = false`, and `isCompleted = false` (`#L420`).**
- **Approved Requirements ([Conflicting Requirement]):**
  - **Conflict 1 (Stage 5 & Unlock `95%` vs `90%`):** `SCR-303#L22,L134,L141-L142`, `SCR-302#L59`, `UX#L18`, and `LEARNING_MODE_DESIGN_DECISIONS#L34` cite `>= 95%` pass/unlock/wrong star bands vs `D5_REVIEW_RESOLUTION#L44-L61`, `DesignDecisions#L90`, & `PED_CALC#L24-L47` (`90%` regular / `95%` Capstone).
  - **Conflict 2 (Capstone `isCompleted` Semantics — `D-02`):** `D5_REVIEW#L35`, `SCR-304#L31`, `Roadmap#L152`, & `DesignDecisions#L92` say `1★` Capstone *"marks the lesson completed"*, whereas `PED_CALC#L37-L41` marks it `INCOMPLETE*` and `LearningService#L155,L420` keeps `is_completed = false`.
- **Available Options — Part 1 (Stage 5 Accuracy Policy):**
  - **Option A:** Pure aggregated `90%/95%` backend grading; delete all stale Stage 5 `95%` target text.
  - **Option B:** Hard FE `95%` Stage 5 gate (blocks `1★` `90–94.9%` pass — contradicts `D5_REVIEW#L50`).
  - **Option C:** Advisory Stage 5 `>= 95%` Proficiency Target + Stage 4 `>15%` Local Remediation; Authoritative Backend `90%/95%` Aggregated Grading (reconciling `SCR-303#L22,L134,L141-L142`, `SCR-302#L59`, `UX#L18`, `DesignDecisions#L34`).
- **Available Options — Part 2 (Capstone `1★` / Speed-Short `2★` Completion Semantics — `D-02`, Cross-Ref `M4-PO-04`):**
  - **Cap-Option A:** `1★` Capstone marks `isCompleted = true`, keeping next module locked until `capstonePassed` (matches `D5_REVIEW#L35`/`SCR-304#L31`; **requires backend `LearningService#L155,L420` refactor + `lesson_attempts` lookup / V5 DDL**).
  - **Cap-Option B:** Attempt/Star/`+25` achievement only (`INCOMPLETE*` per `PED_CALC#L37-L41`; `isCompleted` remains `false` until `>=95% & >=targetWpm`; zero code change; harmonize `D5_REVIEW#L35`/`SCR-304#L31`/`Roadmap#L152`/`DesignDecisions#L92`).
  - **Cap-Option C:** Separate Capstone lesson-completion threshold (`>=95%` any WPM completes lesson, `+WPM` unlocks module — requires `V5`/service split).
- **Technical Consequences:** Part 1 Option C + Part 2 Cap-Option B preserve `100%` of `LearningService`/`GamificationService`/`V3` behavior and tests while fixing all conflicting D5 specs cleanly.
- **Recommended Option:** **Part 1 Option C + Part 2 Cap-Option B** *(`[Recommendation]` — Pending PO Approval)*.
- **Dependencies:** Depends on `M4-PO-02`; feeds `M4-PO-04` and `M4-PO-08`.
- **Evidence:** `LearningService.java#L49-L51,L155,L268-L490`; `D5_REVIEW_RESOLUTION#L35,L44-L61`; `PED_CALC#L24-L47`; `DesignDecisions#L34,L90-L92`.
- **PO Decision (Stage 5 Accuracy):** `______________________________` *(Option A / Option B / Option C)*
- **PO Decision (Capstone `isCompleted` — D-02):** `______________________________` *(Cap-Option A / Cap-Option B / Cap-Option C)*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-07`: `F5` Reset Behavior

- **Verified Current Behavior ([Verified Fact]):** WebView2 native reload disabled (`lib.rs#L40`); capture-phase `F5` / `Ctrl+R` (`!altKey`) prevented (`useKeyboardShortcuts#L15-L23`); `TypingTestArena#L153-L160,L220-L225` calls `requestRestart()` -> `useTypingEngineStore.resetSession()` (`#L552-L578`, zeroing clock/telemetry/metrics/characters). **Verified Code Gaps (`D-04`):** (1) `F5` checks omit `!e.shiftKey` (colliding with `Shift+F5`); (2) `PAUSED` state skips `>10s` confirmation (`#L154`); (3) `pause-modal` & `restart-confirm-modal` lack `role="dialog"`, while `INTERACTIONS#L62` vs `STATES#L69` split on Pause Modal `F5`, and `Ctrl+Shift+R` fallback (`#L63`) triggers reload guard & `TypingTestArena#L221`!
- **Approved Requirements ([Approved Requirement]):** `SCR-303#L166` / `INTERACTIONS#L55-L63` / `STATES#L69` (`F5` / `Ctrl+R` = Restart Stage; `>10s` guard).
- **Available Options:**
  - **Option A (`Option 1`) — `F5` / `Ctrl+R` (`!shiftKey`) = Restart Current Stage (`completedStages[1..k-1]` raw integers/ms snapshots preserved) + Explicit `"Restart Lesson"` (`Shift+F5` w/ `!e.shiftKey` separation & Pause Modal/Toolbar button):** Re-initializes Stage `k` cleanly via `resetSession()`, sums raw snapshots once at Stage 5 completion (never averaging rounded stage WPM/Accuracy), preserves keyboard/hint toggles, fixes `PAUSED` confirmation & modal `F5` guard.
  - **Option B (`Option 2`) — `F5` = Restart Entire Lesson (Stage 1):** Resets full lesson; violates `SCR-303#L166` / `INTERACTIONS#L55-L63`.
  - **Option C (`Option 3`) — Visual-Only Reset:** Retains timer/prior errors; breaks expected restart UX.
- **Technical Consequences:** Preserves `GAP-13`; planned `useLearningStore` implements raw snapshot store & clarifies Stage 4 `>15%` remediation reset behavior + `Ctrl+Shift+R`/`Alt+R` fallback separation.
- **Recommended Option:** **Option A (`Option 1`)** *(`[Recommendation]` — with raw integer/ms aggregation, `!e.shiftKey`, & modal guards; Pending PO Approval)*.
- **Dependencies:** Depends on `M4-PO-02`.
- **Evidence:** `useKeyboardShortcuts.ts#L15-L55`; `TypingTestArena.tsx#L123-L160,L220-L246,L768-L862`; `useTypingEngineStore.ts#L552-L578`; `lib.rs#L40`.
- **PO Decision:** `______________________________` *(Option A [1] / Option B [2] / Option C [3])*
- **PO Comments:** `___________________________________________________________________________`

---

## `M4-PO-08`: Compatibility and Validation Scope

- **Verified Current Behavior ([Verified Fact]):** `LearningMode.tsx` IS routed at `/learning-mode` (`App.tsx#L27`, diverging from D5 `/learning/*`). `CurriculumCatalog.LessonDefinition` (`15` args, tested in `CurriculumRegistryTest#L54`), `LessonDetailResponse` (`26` args, tested in `LearningControllerTest#L58`), and `CurriculumRegistryTest#L16` (`new ObjectMapper()` default `FAIL_ON_UNKNOWN_PROPERTIES = true`) require synchronized additive evolution. [`LearningService#L307-L322`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L307-L322) leaves `V4` fingerprint columns `NULL` by API separation (`POST /lessons/{id}/complete` uses `V3` idempotency). Historical drift verified in `lessons-v1.json`: `MOD1_LES06–08` (`0` `'j'`), `MOD2_LES10` (`'t'`), `MOD3_LES17–19` (`'c','n','x','b'`), `MOD1_LES01–03` (`' '` delimiter).
- **Approved Requirements ([Approved Requirement]):** `PO-253-02-D06` (`4×8 = 32` lessons), `API_CONTRACT.md` §10.2 / §17 backward compatibility, `AGENTS.md` §5/§8 progress preservation.
- **Available Options:**
  - **Option A (`Option 1`) — Strict Global Validation Immediately:** Forces immediate `MOD1–3` text rewrites before boot.
  - **Option B (`Option 2`) — Strict Mod 4 Only; Permanent Grandfather for `MOD1–3`:** Leaves `MOD1_LES08` skipping `'j'` permanently.
  - **Option C (`Option 3`) — Hybrid Additive Compatibility (keep `15`/`26`-arg Java overloads; `stages` absent -> legacy fallback `[]`; explicit `"stages": []` & unknown `layoutId` -> fail-fast startup rejection; default `layoutId: "en-US-ANSI-65"`) + Strict Mod 4 Now + Scheduled `MOD1–3` Phase B Cleanup + Exempt `' '` Delimiter (`CUR-VAL-06`):** Protects Step 1 tests, `V3/V4`, and user `MOD1–3` progress IDs cleanly.
- **Technical Consequences:** Zero DB migration; updates `API_CONTRACT.md` §10.2; requires PO choice on Step 2 UX for legacy `MOD1–3` vs staged `MOD4` and `/learning-mode` vs `/learning` routes below.
- **Recommended Option:** **Option C (`Option 3`)** *(`[Recommendation]` — with sub-choice on legacy `MOD1–3` Step 2 UX; Pending PO Approval)*.
  - *Required Sub-Choice 1 (Step 2 UX for Legacy `MOD1–3` without `stages[]`):* `[ ] Single-Stage Legacy Mode UI` / `[ ] Show "Stage 1/1" Inside SCR-303 Frame` / `[ ] Author 5 Stages for MOD1–3 in Catalog v1.1.0 Before Step 2`
  - *Required Sub-Choice 2 (Step 2 Route Alignment — `D-03`):* `[ ] Harmonize App.tsx + NavLinks to D5 /learning/* (keep /learning-mode redirect)` / `[ ] Standardize D5 Specs on Implemented /learning-mode/*`
- **Dependencies:** Depends on `M4-PO-02`, `M4-PO-03`, `M4-PO-01`, `M4-PO-05`, `M4-PO-06`.
- **Evidence:** `lessons-v1.json#L46-L453`; `App.tsx#L27`; `CurriculumCatalog.java#L21-L37`; `CurriculumRegistryTest#L16,L54`; `LearningControllerTest#L58`; `V3`/`V4` SQL.
- **PO Decision:** `______________________________` *(Option A [1] / Option B [2] / Option C [3] + MOD1–3 UX Choice)*
- **PO Comments:** `___________________________________________________________________________`

---

## Final Governance Confirmation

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

**STOPPED — Waiting for explicit Product Owner review and sign-off. Zero remediation, implementation, `REV-03`, or Stage 2.5.3 Step 2 actions authorized.**
