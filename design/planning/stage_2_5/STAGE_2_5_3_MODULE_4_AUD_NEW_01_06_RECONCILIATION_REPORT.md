# Stage 2.5.3 Module 4: `AUD-NEW-01` through `AUD-NEW-06` Reconciliation Report
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Strictly Documentation-Only Technical Reconciliation**

- **Date:** `2026-12-01`
- **Authorization Scope:** Narrowly scoped, strictly documentation-only reconciliation of the `6` additional audit findings (`AUD-NEW-01`–`AUD-NEW-06`) and `5` conditions from Section 21 of [`STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md).
- **Deliverables in Scope:**
  1. Reconciled clarification document: [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md) *(updated)*.
  2. This reconciliation report: [`STAGE_2_5_3_MODULE_4_AUD_NEW_01_06_RECONCILIATION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_AUD_NEW_01_06_RECONCILIATION_REPORT.md) *(created)*.
- **Governance Rule:** Product Owner holds `100%` of approval authority. All `8` `M4-PO-01`–`08` decisions, all `8` `CUR-01`–`08` questions, and the surfaced PO sub-choices remain completely unchecked (`0` selected choices). Implementation remains **NOT AUTHORIZED**.

---

## 1. Executive Summary

Independent audit [`STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md#L1-L366) (`366` lines, `86,521` bytes) assessed [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md) as `CONDITIONALLY READY FOR PO DECISION` subject to resolving **`6` new findings (`AUD-NEW-01`–`AUD-NEW-06`: `4` Medium, `2` Low)** and satisfying **`5` explicit conditions in Section 21**.

Every technical claim across all `6` findings was re-verified directly against current repository source files (`Java`, `TypeScript`/`React`/`Zustand`, `lessons-v1.json`, `SQL`, `D2/D5/D7` specifications, and unit tests) and incorporated cleanly into [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md) with zero implementation changes and zero PO option pre-selections:

1. **`AUD-NEW-01` / Condition 1:** Restored `targetHand` into `KeyChordSpec`, aligned `modifierHand` (`NONE | LEFT | RIGHT`) and `modifierFinger` (`LEFT_PINKY | RIGHT_PINKY | null`), preserved deterministic `targetKeys[]` projection, and exposed **`Model M1` vs. `Model M2`** for `outputChar` on modifier-intro items as a neutral PO choice under `CUR-01` / `§6`.
2. **`AUD-NEW-02` / Condition 2:** Documented **both** defects inside [`useTypingEngineStore.resetSession()`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L552-L578) (`#L553,L560` reading `targetText` instead of `basePassage`, AND `#L567-L577` omitting `targetText: basePassage` in `set({...})` which leaks continuation bloat into `buildPayload#L656` & `TypingTestArena#L190`, currently masked in `handleRestart#L134-L148`) **AND** the mandatory `useLearningStore` requirement to snapshot **both** raw unrounded stroke counts/`ms` **and** per-stage `KeyTelemetrySummary[]` (`#L558` `telemetryCollector.reset()`, `100`-key cap `#L17`) across `Stages 1..k-1`.
3. **`AUD-NEW-03` / Condition 3:** Separated all pre-existing keyboard/modal defects as mandatory Step 2 fixes distinct from PO policy: `TypingTestArena#L154` (`PAUSED >10s` bypass), `#L164-L172` (unreachable `PAUSED` `Esc` dismissal because `#L165` omits `PAUSED` from `isActive`), `#L769,#L826` (missing `role="dialog"`), `#L221/#L228/#L235` + `useKeyboardShortcuts#L18-L19` + `TypingTestResults#L373,#L385` (missing modifier/`isContentEditable`/`role="dialog"` guards), and `useKeystrokeCapture#L65-L71` (omitted `KeyboardEvent.code` & `shiftKey`, preserving `MODIFIER` = `0` strokes and `KeyTelemetryDto` `97` output-only keys).
4. **`AUD-NEW-04` / Condition 4:** Added a Unified Shortcut, Modal & Guard Reference Matrix (`§5.1`) exposing internal `M4-PO-07` couplings: Pause Modal <-> `PAUSED` state (`Arena#L106-L110,L168-L170`) makes `#2B` unreachable under `#3B Strict Suppression`, and `#7A` (`Active Stage >10s`) is safe only paired with Stage-scoped `F5` (`Option A`) plus cumulative Lesson `>10s` on `Shift+F5`.
5. **`AUD-NEW-05` / Condition 5a:** Reconciled exact `MOD4_LES32` omitted character counts against [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L454-L589): **`17` declared `MOD1–4` 1-char `targetKeys` missing** (`12` unshifted + `2` shifted `"`, `?` + `3` `MOD4_LES25#L462` declared capitals `A, J, Z`), **`15` exercised-declared keys** (excluding dead `J, Z`), and **`29` exercised `LES01–31` unique characters missing** (`72` exercised union vs. `43` in `LES32`).
6. **`AUD-NEW-06` / Condition 5b:** Fixed `CurriculumRegistry.java#L1-L276` and `TypingTestArena#L769,#L826` references; incorporated [`D7_ASSET_REQUIREMENTS.md#L43-L53`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L43-L53) palette divergence (Purple `Thumbs` vs. D2 `Muted Slate` noted in `PO-253-02#L140-L141`); and surfaced [`LearningService#L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490) & [`GamificationService#L90-L102`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L90-L102) unrounded `double` comparison vs. [`D5_REVIEW_RESOLUTION#L61`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md#L61) 1-decimal half-up rounding (`94.94% -> 94.9%`, `94.95% -> 95.0%`) as neutral PO choices **`R1` vs. `R2`** in `CUR-06`.

---

## 2. Scope and Authorization

- **Authorized Actions Only:**
  - Updating `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`.
  - Creating `design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_AUD_NEW_01_06_RECONCILIATION_REPORT.md`.
- **Strictly Prohibited Actions *(All Honored)*:**
  - Zero edits to `STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md`, `V3`, `V2`, `V2 Audit`, `D01_D08`, `Final Contract`, `Deep Review`, `PO-253-02`, or any `D2`/`D5`/`D7` specification.
  - Zero edits to `lessons-v1.json`, Java, TypeScript/React/Zustand, Rust/Tauri, SQL migrations, DTOs, tests, dependencies, or configuration files.
  - Zero builds, test runs, database migrations, or Git history/staging mutations.
  - Zero PO option approvals or selections (`M4-PO-01`–`08`, `CUR-01`–`08`, `Model M1`/`M2`, `M4-PO-07` `#1–#9`, `CUR-06 R1`/`R2`).

---

## 3. Files Inspected

| Layer | Inspected File Paths & Direct Source Scope |
|---|---|
| **Audit & Planning Docs** | `STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md` (`#L1-L366`), `STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`, `STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md` (`#L1-L390`), `STAGE_2_5_3_MODULE_4_V3_DEEP_PO_TECHNICAL_REVIEW.md` (`#L1-L605`), `STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md` (`#L1-L231`), `STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md` (`#L1-L184`), `STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2_FINAL_INDEPENDENT_AUDIT.md` (`#L1-L209`), `STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md` (`#L1-L267`), `STAGE_2_5_3_PO_253_02_DECISION_RECORD.md` (`#L1-L154`) |
| **Curriculum & Specs** | `lessons-v1.json` (`MOD1–MOD4`, `#L454-L591` + read-only Python character/Shift audit), `D7_ASSET_REQUIREMENTS.md` (`#L1-L117`), `COLOR_TOKENS.md` (`#L1-L104`), `TYPING_COMPONENTS.md` (`#L1-L111`), `CURRICULUM_ROADMAP_SPECIFICATION.md` (`#L1-L215`), `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md` (`#L1-L169`), `MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md` (`#L20-L160`), `D5_REVIEW_RESOLUTION.md` (`#L1-L238`), `LEARNING_MODE_STATES.md` (`#L1-L123`), `LEARNING_MODE_INTERACTIONS.md` (`#L1-L111`) |
| **Backend Java & Tests** | `CurriculumCatalog.java` (`#L1-L38`), `CurriculumRegistry.java` (`#L1-L276`), `LearningService.java` (`#L1-L641`), `GamificationService.java` (`#L1-L145`), `LessonDetailResponse.java` (`#L1-L33`), `LessonCompletionRequest.java` (`#L1-L56`), `LearningProgressResponse.java` (`#L1-L59`), `LearningProgressRepository.java` (`#L1-L16`), `LearningServiceTest.java` (`#L1-L230`), `KeyTelemetryDto.java` (`#L51-L96`) |
| **Frontend TS / Rust** | `useTypingEngineStore.ts` (`#L1-L100,L146-L319,L450-L663`), `useKeystrokeCapture.ts` (`#L1-L108`), `keystrokeClassifier.ts` (`#L1-L116`), `metricCalculator.ts` (`#L1-L196`), `telemetryCollector.ts` (`#L1-L140`), `VirtualKeyboard.tsx` (`#L1-L182`), `TypingTestArena.tsx` (`#L1-L350,L400-L460,L670-L867`), `TypingTestResults.tsx` (`#L365-L440`), `useKeyboardShortcuts.ts` (`#L1-L133`), `App.tsx` (`#L1-L47`), `AppShell.tsx` (`#L1-L57`), `lib.rs` (`#L1-L100`) |

---

## 4. `AUD-NEW-01` through `AUD-NEW-06` Verification Results

*(Strictly classified using the 4 allowed outcome categories: `RESOLVED DOCUMENTATION ISSUE`, `CLARIFIED WITH SOURCE EVIDENCE`, `PENDING PO DECISION`, `UNRESOLVED TECHNICAL DEPENDENCY`.)*

| Finding ID | Severity | Verified Evidence Summary | Classification Outcome | Resolution Scope & Open PO Item |
|---|---|---|---|---|
| **`AUD-NEW-01`** | `MEDIUM` | Original `Clarification §6` omitted `targetHand` from the `KeyChordSpec` table, diverged between `modifierFinger` (`V3#L94`) and `modifierHand`, and left `outputChar` nullability ambiguous on Shift-intro records relative to `CUR-VAL-05/06`. Verified directly against `V3#L94`, `PO-253-02#L61-L66`, `VirtualKeyboard.tsx#L70,L81,L88`, and `TYPING_COMPONENTS#L60-L63`. | **`CLARIFIED WITH SOURCE EVIDENCE`** *(Schema table & field alignment)*<br>+<br>**`PENDING PO DECISION`** *(`Model M1` vs. `Model M2` & `CUR-02`)* | `targetHand` restored and `modifierHand` + `modifierFinger` aligned in `Clarification §6`. `Model M1` (`chordRole: CHARACTER \| MODIFIER_INTRO` + `@Nullable outputChar`) vs. `Model M2` (`CHARACTER`-only non-null `outputChar`) surfaced neutrally in `§6`, `CUR-01`, & `§17.1` alongside `CUR-02` (`Sub-2A/2B/2C`). |
| **`AUD-NEW-02`** | `MEDIUM` | `useTypingEngineStore.resetSession()` (`#L552-L578`) has TWO distinct bugs: `#L553,L560` read mutated `targetText` instead of immutable `basePassage`, AND `#L567-L577` `set({...})` omits `targetText: basePassage` (leaking extended wrapped text into `buildPayload#L656` & `TypingTestArena#L190`; masked only in `Arena#L134-L148` when `onRestart` is unset). In addition, `#L558` unconditionally calls `telemetryCollector.reset()` (`100`-key cap `#L17`), wiping Stage `1..k-1` per-key telemetry unless snapshotted with raw counts & active `ms`. | **`CLARIFIED WITH SOURCE EVIDENCE`**<br>+<br>**`UNRESOLVED TECHNICAL DEPENDENCY`** *(Mandatory Step 2 engine & store work)* | Both `#L553,L560` and `#L567-L577` + `KeyTelemetrySummary[]` stage snapshotting are documented across `§5`, `§10 (MED-04)`, `§13`, `§14.2`, `§15`, & `§16`. Code fixes remain gated on Step 2 authorization (`UNRESOLVED TECHNICAL DEPENDENCY` before timed Stage 5 / multi-stage `F5` can ship). |
| **`AUD-NEW-03`** | `MEDIUM` | Direct source inspection confirmed additional pre-existing defects: `Arena#L164-L165` excludes `PAUSED` from `isActive`, making `#L170-L172` (`Esc` resume) dead code; `Arena#L769,#L826` omit `role="dialog"`; `Arena#L228` (`F8`) & `#L235` (`F2`) lack modifier/modal guards; `Results#L373` checks `INPUT/TEXTAREA` without `isContentEditable`/`role="dialog"` and `#L385` omits `!e.altKey`; `useKeystrokeCapture#L65-L71` omits `KeyboardEvent.code` (`ShiftLeft`/`ShiftRight`) and `shiftKey`. | **`CLARIFIED WITH SOURCE EVIDENCE`**<br>+<br>**`UNRESOLVED TECHNICAL DEPENDENCY`** *(Mandatory Step 2 frontend bug fixes)* | Cataloged in `§5.1`, `§9 (HIGH-05)`, `§11 (LOW-03)`, `§15`, `§16`, & `§17.1` as mandatory pre-Step-2 implementation bug fixes cleanly separated from PO policy; keeps engine `MODIFIER` strokes at `0` and backend `KeyTelemetryDto` (`97` outputs) unchanged. |
| **`AUD-NEW-04`** | `MEDIUM` | `Arena#L106-L110,L168-L170` sets `engineState = 'PAUSED'` simultaneously with Pause Modal (`isPauseModalOpen = true`). Thus `#3B Strict Modal Suppression` (`INTERACTIONS#L62`) makes `#2B` ("Skip >10s in Pause Modal") unreachable, while `#7A` (`Active Stage >10s`) is safe only with Stage `F5` (`Option A`) + Lesson `>10s` on `Shift+F5`. | **`CLARIFIED WITH SOURCE EVIDENCE`**<br>+<br>**`PENDING PO DECISION`** *(`M4-PO-07` `#1–#9`)* | Built Unified Shortcut, Modal & Guard Reference Matrix in `§5.1`, added incompatible pairs `#10` & `#11` in `§14.2`, updated `HIGH-06`, `§13`, & `§17.1` with explicit PO coupling rules (`0` options chosen). |
| **`AUD-NEW-05`** | `LOW` | Python verification across `lessons-v1.json` proves `MOD4_LES32` (`165` ch, `43` unique chars) omits **`17` declared `MOD1–4` 1-char `targetKeys`** (`12` unshifted + `2` shifted `"`, `?` + `3` `MOD4_LES25#L462` declared capitals `A, J, Z`), **`15` exercised-declared keys** (excl. dead `J, Z`), and **`29` exercised `LES01–31` characters** (`72` unique exercised vs `43`). Prior phrasing `"14 taught omissions"` undercounted declared `A, J, Z`. | **`RESOLVED DOCUMENTATION ISSUE`** *(Documentation counts fixed)*<br>+<br>**`PENDING PO DECISION`** *(`M4-PO-03`/`M4-PO-04` authoring)* | Clarified `17` / `15` / `29` counts accurately across `§1.1`, `§3`, `§9 (HIGH-01)`, `§13`, & `§16`. Actual JSON passage edits await PO decision + Step 2 authorization. |
| **`AUD-NEW-06`** | `LOW` | (a) `CurriculumRegistry.java` is `276` lines; Arena modals omit `role="dialog"` at `#L769,#L826`; (b) [`D7#L43-L53`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L43-L53) uses Coral/Amber/Emerald/Cobalt + Purple `Thumbs` (`#261C38`/`#EDE9FE` `#L49`) rather than D2 `PO-253-02-D04` `Slate #E2E8F0` (`PO-253-02#L140-L141`); (c) `LearningService#L479-L490` & `GamificationService#L90-L102` compare unrounded `double` vs. `D5_REVIEW#L61` `HALF_UP` 1-decimal rounding (`94.94% -> 94.9%`, `94.95% -> 95.0%`). | **`RESOLVED DOCUMENTATION ISSUE`** *(File refs & `D7` palette)*<br>+<br>**`PENDING PO DECISION`** *(`CUR-06 Part 2: R1` vs. `R2`)* | Fixed `CurriculumRegistry#L1-L276` & `Arena#L769,#L826`; documented `D7#L43-L53` divergence in `§4`, `§10 (MED-05)`, & `CUR-03`; added **`R1` vs. `R2`** PO choice cleanly inside `§9 (HIGH-03)`, `CUR-06`, `§13`, `§15`, `§16`, & `§17.1`. |

---

## 5. Changes Made to the Clarification Document

Updates applied strictly inside [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md):
- **Header, `§1.1`, `§1.2`, & New `§1.3`:** Added Audit baseline citation, corrected `17`/`15`/`29` `MOD4_LES32` counts, added `#L567-L577`, `#L164-L172`, `#L228/#L235`, `Results#L373`, `code`/`shiftKey`, `R1`/`R2`, and inserted **`§1.3 AUD-NEW-01 through AUD-NEW-06 & Section 21 Condition Traceability`**.
- **`§2` Governance & `§3` Evidence Table:** Added explicit `CUR-01`–`08` (`PENDING PO REVIEW`) & `PO-253-02` (`DESIGN AND TECHNICAL PLANNING ONLY`) rows; fixed `CurriculumRegistry.java#L1-L276` and added `GamificationService.java#L1-L145` and missing TS/spec line citations.
- **`§4` (`BLK-01`), `§5` (`BLK-02`), & New `§5.1`:** Added `D7#L43-L53` Purple-Thumb/D2 `PO-253-02-D04` divergence & `PO-253-02#L140-L141` (`§4`), full `resetSession()` `#L553,L560,#L567-L577` + `buildPayload#L656` + `KeyTelemetrySummary[]` snapshotting (`§5`), and new **`§5.1 Reconciled M4-PO-07 Keyboard Capture, Control Coupling & Shortcut/Guard Matrix`** (`AUD-NEW-03` & `AUD-NEW-04`).
- **`§6` (`BLK-03`):** Restored `targetHand` in `KeyChordSpec` table, aligned `modifierHand` + `modifierFinger`, documented `targetKeys[]` read-only projection & `useKeystrokeCapture#L65-L71` `code`/`shiftKey` UI vs. backend `KeyTelemetryDto` (`97` outputs), and added open unchecked **`Model M1` vs. `Model M2`** alternatives.
- **`§9`, `§10`, `§11`:** Updated `HIGH-01` (`17/15/29`), `HIGH-03` (`evaluateStars` `R1/R2`), `HIGH-05` (`#L164-L172`, `#L769,#L826`, `#L228/#L235`, `Results#L373`, `code`/`shiftKey`), `HIGH-06` (`#2↔#3`, `#7A`), `MED-04` (`KeyTelemetrySummary[]`), `MED-05` (`D7#L43-L53`), and `LOW-03` (`useKeystrokeCapture#L65-L71` vs. `KeyTelemetryDto`).
- **`§12` (`CUR-01`–`08`) & `§13`:** Added `Model M1`/`M2` schema sub-choice in `CUR-01`, `D7#L43-L53` palette sync in `CUR-03`, `#L567-L577` in `CUR-04`, **`Part 2: R1 vs. R2`** accuracy rounding in `CUR-06`, and Condition `1–5` callouts in `§13`.
- **`§14.2–14.3`, `§15`, `§16`, `§17`, & `§18`:** Expanded §14.2 from `10` to **`17` Strictly Incompatible / Blocked Pairs** + **`§14.3` Compatible Packages & Pre-Step-2 Defect Gates**, updated impact & regression suites (`§15`–`§16`), added explicit **`§17.2 Section 21 Conditions 1–5 Closure Summary`**, and updated `§18` Governance Assessment.

---

## 6. Before-and-After Traceability for Each Finding

| Finding | Before *(Initial Clarification State Inspected by Audit)* | After *(Reconciled Clarification Document)* |
|---|---|---|
| **`AUD-NEW-01`** | `§6` `KeyChordSpec` dropped `targetHand`, split `modifierFinger` vs. `modifierHand`, and left `outputChar` nullability unspecified on Shift-intro items. | `§6` restores `targetHand`, aligns `modifierHand` & `modifierFinger` (`LEFT_PINKY \| RIGHT_PINKY \| null`), and exposes unchecked **`Model M1`** (`MODIFIER_INTRO` + `@Nullable outputChar`) vs. **`Model M2`** (`CHARACTER`-only non-null `outputChar`) in `§6`, `CUR-01`, `§14.2 (#15)`, & `§17.1`. |
| **`AUD-NEW-02`** | `§5`/`HIGH-02`/`MED-04` cited only `resetSession()#L553,L560` and raw stroke/active-`ms` aggregation; missed `#L567-L577` missing `targetText: basePassage` restore & inter-stage `KeyTelemetrySummary[]` loss at `#L558`. | `§5`, `§10 (MED-04)`, `§13`, `§14.2 (#12–#13)`, `§15`, `§16` document BOTH `#L553,L560` + `#L567-L577` (`targetText: basePassage`), `buildPayload#L656`, `handleRestart#L134-L148` masking, AND `Stages 1..k-1` `KeyTelemetrySummary[]` (`100`-key cap `#L17`) snapshotting alongside raw counts/`ms`. |
| **`AUD-NEW-03`** | `HIGH-05` listed `#L154`, `#L771,#L828`, `!shiftKey`/`!altKey`; omitted `#L164-L172` unreachable `PAUSED` `Esc`, `#L228/#L235` `F8`/`F2`, `Results#L373`, and `useKeystrokeCapture#L65-L71` `code`/`shiftKey`. | `§5.1`, `§9 (HIGH-05)`, `§11 (LOW-03)`, `§15`, `§16`, & `§17.1` capture all defects accurately with `#L769,#L826`, separating mandatory Step 2 bug fixes cleanly from PO policy & keeping backend `KeyTelemetryDto` (`97` outputs) unchanged. |
| **`AUD-NEW-04`** | Internal `M4-PO-07` policy dependencies between `#2` (`PAUSED` guard), `#3` (Pause Modal suppression), `#1` (`Stage F5`), and `#7` (`>10s` guard) were scattered without a single matrix. | `§5.1` adds the **Unified Shortcut, Modal & Guard Reference Matrix** plus explicit coupling prose (`#3B` strict modal suppression renders `#2B` unreachable; `#7A` requires Stage `F5` `Option A` + Lesson `>10s` on `Shift+F5`), mirrored in `HIGH-06`, `§14.2 (#10–#11)`, & `§17.1`. |
| **`AUD-NEW-05`** | `§1.1` & `HIGH-01` stated `14` taught omissions in `MOD4_LES32` (`12` unshifted + `"`, `?`), omitting `MOD4_LES25#L462` declared capitals `A, J, Z` and total `29` `LES01–31` gaps. | `§1.1`, `§3`, `§9 (HIGH-01)`, `§13`, & `§16` state exact Python-verified counts: **`17` declared `MOD1–4` `targetKeys`** (`12` unshifted + `"`, `?` + `A, J, Z`), **`15` exercised-declared**, and **`29` exercised `LES01–31` characters**. |
| **`AUD-NEW-06`** | Cited `CurriculumRegistry.java#L1-L275` (`1` line short), omitted `D7#L43-L53` palette divergence vs `PO-253-02-D04`, and omitted `evaluateStars#L479-L490` unrounded `double` vs `D5_REVIEW#L61` `HALF_UP` rounding (`94.94%`/`94.95%`). | Fixed `#L1-L276` & `Arena#L769,#L826`; documented `D7#L43-L53` Purple-Thumb / Coral–Emerald D2 alignment (`§4`, `§10 MED-05`, `CUR-03`, `PO-253-02#L140-L141`); exposed **`R1` vs. `R2`** accuracy rounding in `§9 (HIGH-03)`, `CUR-06 Part 2`, `§13`, `§14.2 (#17)`, `§16`, & `§17.1`. |

---

## 7. Section 21 Condition Traceability

| Audit Section 21 Condition | Exact Requirement From Audit Report (`#L359-L364`) | Target Section(s) Updated in Clarification | Verification Status |
|---|---|---|---|
| **Condition 1** | Reconcile `KeyChordSpec` (`targetHand`, `modifierHand`, `modifierFinger`, nullable vs. non-null `outputChar`) and `CUR-02` alignment. | `§1.3`, `§6` (`BLK-03`), `§12 (CUR-01)`, `§13 (M4-PO-01/05)`, `§14.2 (#14–#15)`, `§15`, `§16`, `§17.1`, `§17.2` | **Reconciled** *(awaiting PO `M1`/`M2` & `CUR-02` choice)* |
| **Condition 2** | Incorporate `resetSession()` `#L567-L577` (`targetText: basePassage`) alongside `#L553,L560`, plus Stage `1..k-1` `KeyTelemetrySummary[]` & raw integer/`ms` snapshotting. | `§1.3`, `§5` (`BLK-02`), `§10 (MED-04)`, `§13 (M4-PO-02/04/07)`, `§14.2 (#12–#13)`, `§15`, `§16`, `§17.1`, `§17.2` | **Reconciled** *(mandatory Step 2 invariant)* |
| **Condition 3** | Document `Arena#L164-L172` (`PAUSED` `Esc`), `#L228/#L235` (`F8`/`F2`), `Results#L373` guards, & `useKeystrokeCapture#L65-L71` (`code`/`shiftKey`) as mandatory Step 2 defect fixes. | `§1.3`, `§5.1`, `§9 (HIGH-05)`, `§11 (LOW-03)`, `§13 (M4-PO-07)`, `§15`, `§16`, `§17.1`, `§17.2` | **Reconciled** *(mandatory Step 2 bug-fix contract)* |
| **Condition 4** | Make `#2`↔`#3` (`PAUSED` Pause-Modal coupling) & `#7A` (`Active Stage >10s`) <-> Stage `F5` (`Option A`) explicit inside Unified Shortcut/Guard Matrix & PO choices. | `§1.3`, `§5.1`, `§9 (HIGH-06)`, `§13 (M4-PO-07)`, `§14.2 (#8–#11)`, `§17.1 (#9)`, `§17.2` | **Reconciled** *(awaiting consistent PO sign-off)* |
| **Condition 5** | Reconcile `MOD4_LES32` counts (`17`/`15`/`29`), exact file line spans (`CurriculumRegistry#L1-L276`, `Arena#L769,#L826`), `D7#L43-L53` palette divergence, and `evaluateStars` `R1`/`R2` rounding. | `§1.1`, `§1.3`, `§3`, `§4`, `§9 (HIGH-01,03)`, `§10 (MED-05)`, `§12 (CUR-03,06)`, `§13`, `§14.2 (#17)`, `§15`, `§16`, `§17.1`, `§17.2` | **Reconciled** *(refs & `17/15/29` fixed; `R1`/`R2` awaits PO)* |

---

## 8. Updated `M4-PO-01` through `M4-PO-08` Compatibility Matrix

- **Compatible Zero-Migration Package:** `M4-PO-01 Option C + Sub-1B + Sub-2A/2C` (`+ M1` or `M2`) + `M4-PO-02 Option C` + `M4-PO-03 Bundle 1 or Bundle 2` + `M4-PO-04 Option C + RShift-Required` (`Timer-180/120/Untimed + CUR-07A`) + `M4-PO-05 Option B (Alt 2)` + `M4-PO-06 Option C / Cap-Option B` (`CUR-06A/B + R1/R2`) + `M4-PO-07 Option A` (`#3B + #6 Alt+R + #7A Stage >10s + Lesson Shift+F5 >10s + #8/#9`) + `M4-PO-08 Option C` (`Sub-1A/1B + Sub-2A/2B`) — **`0` Flyway `V5` DDL migrations**, preserving `V1–V4`.
- **All `17` Mutually Exclusive / Blocked Combinations *(Clarification `§14.2`)*:**
  1. `M4-PO-03 C2-Teach` + `C3-Compact-Esc` (`Esc` Col 1 pause collision).
  2. `M4-PO-02 Option A` + `M4-PO-04 Option C` *(or `M4-PO-07 Option A`)* (no stages for 5-stage Capstone or stage `F5`).
  3. `M4-PO-01 Option A/B` + `M4-PO-05 Option B (Alt 2)` (`CUR-VAL-08/09` blocked without `KeyChordSpec`).
  4. `M4-PO-01 Sub-1A` + `M4-PO-05 Sub-1B` *(or inverse)* (`A–Z` rule contradiction).
  5. `M4-PO-08 Option A` + unmodified `MOD1–3` JSON (Spring Boot startup crash on `LES06–08,10,17–19`).
  6. `M4-PO-06 Option B` + `D5_REVIEW_RESOLUTION#L50` (`95%` Stage 5 gate traps passing `90–94.99%` `1★`).
  7. `M4-PO-06 Cap-Option A / C` + Zero-`V5`-DDL rollout (`learning_progress` lacks `is_module_mastered`).
  8. `M4-PO-07 #4 (Shift+F5=Lesson)` + `#6 (Ctrl+Shift+R=Stage)` (`Shift` semantic inversion).
  9. `M4-PO-07 #3A (Allow Pause F5)` + unmodified `INTERACTIONS#L62` (global modal suppression).
  10. `M4-PO-07 #3B (Strict Modal Suppression)` + `#2B (Skip >10s Guard in Pause Modal)` (`PAUSED` is modal-backed at `Arena#L106-L110`).
  11. `M4-PO-07 #7A (Active Stage >10s)` + `M4-PO-07 Option B (Restart Lesson Stage 1)` (unconfirmed `Stages 1..k-1` wipe).
  12. `M4-PO-02 Option C` + inter-stage `resetSession()` without raw & `KeyTelemetrySummary[]` snapshotting.
  13. `M4-PO-04 Timer-180 / Timer-120` + unfixed `useTypingEngineStore.resetSession()` (`#L553,L560,#L567-L577`).
  14. `M4-PO-01 KeyChordSpec (targetHand: THUMB)` + `CUR-02 Sub-2B` (missing `LEFT_THUMB | RIGHT_THUMB`).
  15. `M4-PO-01 KeyChordSpec (Model M1 null outputChar)` + unscoped `CUR-VAL-05/06`.
  16. `M4-PO-05 CUR-05B (Disallow '\n')` + multi-line Stage `1–5` prose/code chunks.
  17. `M4-PO-05 CUR-VAL-12` + `D5_REVIEW#L61 (R2)` + unchanged `LearningService#L479-L490` (`94.95%` drift).
- **Clarifications Needed & Future Implementation Conditions:** Resolve `M1`/`M2` (`CUR-01`), `Sub-2A/2B/2C` (`CUR-02`), `Bundle 1/2` (`CUR-03`), Capstone timer (`CUR-04`), `'\n'` (`CUR-05`), `+25 XP` & `R1/R2` (`CUR-06`), Capstone remediation (`CUR-07`), `MOD1–3` UX & routes (`CUR-08`), and `#2↔#3`/`#7A` (`M4-PO-07`), AND mandate all pre-Step-2 bug fixes (`resetSession()`, raw + `KeyTelemetrySummary[]` stage merge, `Arena#L154`, `#L164-L172`, `#L769/#L826`, `!shiftKey`/`!altKey`/`F2`/`F8`/`Results#L373`, `useKeystrokeCapture` `code`/`shiftKey`) before Step 2 execution.

---

## 9. `CUR-01` through `CUR-08` Status

All `8` clarification items retain **Status: `PENDING PO REVIEW`** with **zero pre-selected defaults**:
- **`CUR-01` (`PENDING PO REVIEW`):** `MOD4_LES25` `'J'`/`'Z'` (`CUR-01A/B/C`) + paired `AUD-NEW-01` `KeyChordSpec.outputChar` schema (`Model M1` vs. `Model M2`).
- **`CUR-02` (`PENDING PO REVIEW`):** Spacebar representation (`CUR-02A` unified `THUMB` vs. `CUR-02B` dual `LEFT_THUMB`/`RIGHT_THUMB`).
- **`CUR-03` (`PENDING PO REVIEW`):** Keyboard bundle (`Bundle 1` Compact Esc vs. `Bundle 2` Full `65%` + `D7#L34-L53` palette/key sync).
- **`CUR-04` (`PENDING PO REVIEW`):** `MOD4_LES32` Stage 5 timer (`Timer-180` vs. `Timer-120` vs. `Timer-Untimed`).
- **`CUR-05` (`PENDING PO REVIEW`):** Literal newline `'\n'` in `CUR-VAL-06` (`CUR-05A` exempt vs. `CUR-05B` disallow).
- **`CUR-06` (`PENDING PO REVIEW`):** Part 1 `+25 XP` at `starsEarned >= 1` (`CUR-06A` vs. `CUR-06B`) + **Part 2 (`AUD-NEW-06`) `evaluateStars` rounding (`R1` unrounded vs. `R2` `HALF_UP` 1-decimal)**.
- **`CUR-07` (`PENDING PO REVIEW`):** Stage 4 adaptive remediation inside Capstones (`CUR-07A` disable in `LES08/16/24/32` vs. `CUR-07B` run excluded telemetry).
- **`CUR-08` (`PENDING PO REVIEW`):** Legacy `MOD1–3` UX (`Sub-1A/1B/1C`) & SPA routes (`Sub-2A /learning/*` vs. `Sub-2B /learning-mode/*`).

---

## 10. Remaining Unresolved Questions

1. PO selections on `M4-PO-01` through `M4-PO-08` in [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L78-L287).
2. PO selections on `CUR-01` through `CUR-08` (including `Model M1` vs. `Model M2` in `CUR-01` and `R1` vs. `R2` in `CUR-06`).
3. Explicit consistent sign-off across coupled `M4-PO-07` controls (`#2↔#3` Pause Modal behavior and `#7A` active-stage `>10s` guard paired with Stage `F5` `Option A` + Lesson `Shift+F5` `>10s`).
4. Explicit scheduling confirmation for the mandatory pre-Step-2 implementation bug-fix backlog (`Clarification §17.1 #11` / Conditions `2` & `3`) inside any future authorized Stage 2.5.3 Step 2 work order.

---

## 11. Explicit Confirmation That No PO Decision Was Selected

**CONFIRMED:** Across both [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md) and this reconciliation report, **zero option checkboxes are checked (`0` selected items)**, zero default winners were inserted into `V3`, zero PO sign-off fields were populated, and all alternative policy paths (`Option A/B/C`, `Bundle 1/2`, `Model M1/M2`, `Timer-180/120/Untimed`, `CUR-06A/B`, `R1/R2`, `#2/#3/#7`, `Sub-1/2`) remain symmetrically documented for independent Product Owner judgment.

---

## 12. Git and Governance Verification

- **Preserved Governance Gates *(Verified Unchanged Across All `9` Items)*:**
  - `REV-01`: **ACCEPTED WITH NON-BLOCKING OBSERVATIONS**
  - `REV-02`: **ACCEPTED WITH NON-BLOCKING OBSERVATIONS**
  - `REV-03`: **NOT AUTHORIZED**
  - `Stage 2.5.3 Step 1`: **NOT ACCEPTED**
  - `Stage 2.5.3 Step 2`: **NOT AUTHORIZED**
  - `Stage 2.5.3 Steps 3–4`: **NOT AUTHORIZED**
  - `M4-PO-01` through `M4-PO-08`: **PENDING PO APPROVAL**
  - `CUR-01` through `CUR-08`: **PENDING PO REVIEW**
  - `PO-253-02`: **DESIGN AND TECHNICAL PLANNING ONLY**
- **Repository & Documentation Boundary Compliance:**
  - Only the `2` authorized planning documents were modified/created (`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md` and `STAGE_2_5_3_MODULE_4_AUD_NEW_01_06_RECONCILIATION_REPORT.md`).
  - `STAGE_2_5_3_MODULE_4_FINAL_PO_CLARIFICATION_INDEPENDENT_AUDIT.md` (`86,521` bytes, `366` lines), `V3` (`58,915` bytes, `390` lines), `Deep Review` (`106,644` bytes, `605` lines), `V2`, earlier contracts/audits, D2/D5/D7 specs, Java/TS/Rust source code, `lessons-v1.json`, SQLite migrations, DTOs, tests, dependencies, and Git index/`HEAD` (`46b9da047cae39853de16cff38ea0dd1c3a67f50`) remain completely untouched (`0` commits, empty staged diff, `0` builds/test runs; pre-existing `52` modified working-tree files untouched, `??` untracked count increased by `+1` solely for this new report).

---

## 13. Final Recommendation for the Product Owner

1. **Review the Reconciled Clarification Baseline Together With This Report:** All `6` follow-on findings (`AUD-NEW-01`–`AUD-NEW-06`) and all `5` Section 21 conditions from the independent audit are now reconciled inside [`STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_BLOCKING_FINDINGS_AND_PO_CLARIFICATION.md) alongside all `24` deep-review findings (`BLK-01`–`05`, `HIGH-01`–`08`, `MED-01`–`07`, `LOW-01`–`04`).
2. **Resolve Decisions in Dependency Order (`Batch 1 -> Batch 4`):** First settle `M4-PO-03` (`CUR-03` Bundle 1 vs. 2) and `M4-PO-02` (`Option C`); then `M4-PO-01` (`CUR-01` incl. `Model M1/M2` + `CUR-02`) and `M4-PO-06` (`Cap-Option B` + `CUR-06` Part 1 & `R1/R2`); then `M4-PO-05` (`CUR-05`), `M4-PO-07` (`Option A` + consistent `#2↔#3` & `#7A`), and `M4-PO-08` (`CUR-08`); and finally `M4-PO-04` (`CUR-04` Timer + `RShift-Required` + `CUR-07`).
3. **Authorize Pre-Step-2 Defect Fixes Explicitly in the Written Work Order:** Require the next authorized implementation work order (`Stage 2.5.3 Step 2`, separately approved after PO sign-off) to include the mandatory defect fixes isolated under Conditions `2` and `3` (`resetSession()#L553,L560,#L567-L577`, raw + `KeyTelemetrySummary[]` inter-stage snapshotting, `Arena#L154` `PAUSED >10s`, `Arena#L164-L172` working `PAUSED Esc`, `#L769/#L826` `role="dialog"`, `!e.shiftKey`/`!e.altKey`/`F2`/`F8`/`Results#L373` guards, and `useKeystrokeCapture#L65-L71` `code`/`shiftKey`) alongside the PO-approved `M4-PO-01`–`08` and `CUR-01`–`08` specifications.

**STOPPED — `AUD-NEW-01` through `AUD-NEW-06` and Section 21 Condition `1–5` reconciliation complete. Awaiting explicit Product Owner review, decisions, and separate written authorization before any implementation or Stage 2.5.3 Step 2 execution.**
