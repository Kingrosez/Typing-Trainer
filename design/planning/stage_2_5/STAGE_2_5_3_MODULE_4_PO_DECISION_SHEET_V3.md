# Stage 2.5.3 Module 4 Product Owner Decision Sheet (V3 — Final Clarified & Synchronized)
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Authoritative Consolidated PO Decision Record**

- **Date:** `2026-11-30`
- **Role:** Consolidated Product Owner Decision Sheet *(Documentation & Planning Only)*
- **Consolidated Baseline Documents (Preserved Unmodified):**
  - [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) (`267` lines)
  - [`STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md) (`351` lines)
  - [`STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md) (`231` lines)
  - [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md) (`184` lines)
  - [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2_FINAL_INDEPENDENT_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2_FINAL_INDEPENDENT_AUDIT.md) (`209` lines)
- **Prior Governance Authority Referenced:** [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md)
- **Synchronization Notice:** All predecessor documents above remain unmodified per strict read-only governance rules. This V3 sheet consolidates their findings and resolves all `11` audit clarifications (`AUD-01` through `AUD-11`) directly for Product Owner review. Where this sheet updates earlier diagrams or figures (e.g., `Reconciliation Report#L174,L176,L190-L204` and `V2#L19,L53`), those predecessor documents are flagged as requiring future governance synchronization rather than edited retroactively.

---

## 1. Executive Summary

This consolidated V3 Decision Sheet places all eight Module 4 and cross-module curriculum, keyboard, persistence, validation, and shortcut decisions (**`M4-PO-01` through `M4-PO-08`**) before the Product Owner cleanly, without pre-selected choices, checked boxes, hidden architectural hazards, or mutually contradictory sub-options.

### Key Clarifications Integrated from `AUD-01` through `AUD-11`
1. **Corrected Mod 4 Shift Count & `A–Z` Rule (`AUD-01`):** Direct parsing of [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L454-L589) proves Module 4 (`MOD4_LES25–32`) contains **`73` shifted strokes (`34` Right Shift + `39` Left Shift)**, NOT `61` (`32 R / 29 L`). An explicit PO sub-choice is exposed for `A–Z` uppercase unlock rules vs. explicit chord enumeration (`M4-PO-01` / `M4-PO-05`).
2. **Physical Keyboard Constraints & D2 5-Color Gap (`AUD-02`, `AUD-09`):** `M4-PO-03` sub-choices `C2` (`Teach grave/tilde in Mod 4`) and `C3-Compact` (`Keep Escape at Row 1 Col 1`) are explicitly flagged as **mutually exclusive**. Verified `72` unique characters exercised across 32 `practiceText` strings (`74` union incl. `'J','Z'`) and `VirtualKeyboard.tsx#L96-L106`'s 9-tint divergence from the mandatory D2 5-color palette (`Mint, Cream, Rose, Lavender, Slate`) + non-color labels.
3. **Complete `F5` / Modal / Remediation Controls & `resetSession()` Defect (`AUD-03`, `AUD-10`):** `M4-PO-07` exposes all `10` shortcut, modal, confirmation, and Stage 4 remediation decisions for explicit PO selection, documents the unfixed timed Stage 5 `resetSession()` defect (`useTypingEngineStore.ts#L553,L560` vs. `basePassage` `#L126`), and fixes the stale `metricCalculator.ts#L531` reference to [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) and [`useTypingEngineStore.ts#L531`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L531).
4. **Java `LessonDefinition` Nullable-Stages Contract & Routes (`AUD-04`, `AUD-11`):** Resolves the conflict between compact-constructor `null -> List.of()` normalization and rejecting explicit `"stages": []` in `CurriculumRegistry.validateCatalog()`, locks `LessonProgressSummaryDto` (`24` args) as unchanged unless separately authorized, and surfaces `/learning` vs. `/learning-mode` route compatibility under `M4-PO-08`.
5. **Hardcoded Grading Thresholds & `MOD4_LES32` Coverage (`AUD-05`, `AUD-06`, `AUD-07`, `AUD-08`):** Exposes `LearningService` hardcoded `90%/95%/98%` vs. informational JSON thresholds (`CUR-VAL-12`), `Cap-Option A` `V5` DDL / `lesson_attempts` split impact, Spacebar thumb conventions, `MOD4_LES32`'s `0` Right-Shift alphabet strokes, and the complete dependency matrix (`PO1->PO4`, `PO5->PO4`, `PO1/02/03/06->PO8`, `PO3->PO5`, `PO7->PO4`).

---

## 2. Governance Status *(Preserved Authoritative Baseline — Unchanged)*

| Item | Current Status | Notes |
|---|---|---|
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Preserved (`2026-11-27`) |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Preserved (`2026-11-27`) |
| **`REV-03`** | **NOT AUTHORIZED** | Open packaging / platform gates remain closed |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** | Remains withheld pending `REV-03` & verification |
| **`Stage 2.5.3 Step 2`** | **NOT AUTHORIZED** | Not authorized by V3 documentation |
| **`Stage 2.5.3 Steps 3–4`** | **NOT AUTHORIZED** | Not authorized by V3 documentation |
| **`M4-PO-01` through `M4-PO-08`** | **PENDING PO APPROVAL** | Zero decisions pre-approved or checked |
| **`PO-253-02`** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING ONLY** | Governs SVG/D2/D5 design direction; not implementation |

---

## 3. Verified Technical Facts *(Direct Repository & Specification Evidence)*

### 3.1 Shift Stroke Counting Methodology (`AUD-01`)
Deterministic UTF-8 ASCII parsing of [`lessons-v1.json#L454-L589`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L454-L589) counts every character occurrence in `practiceText` requiring `Right Shift` (left-hand US-ANSI base keys: `` ` ``, `1–5`, `Q–T`, `A–G`, `Z–B`) or `Left Shift` (right-hand base keys: `6–0`, `-`, `=`, `Y–P`, `[`, `]`, `\`, `H–'`, `N–/`) separated into uppercase alphabet characters (`A–Z`) and shifted punctuation/symbols (`~!@#$%^&*()_+{}|:"<>?`).

| Lesson ID (`#Line`) | Uppercase `R-Shift` | Symbol `R-Shift` | `R-Shift` Subtotal | Uppercase `L-Shift` | Symbol `L-Shift` | `L-Shift` Subtotal | Total Shift Strokes |
|---|---|---|---|---|---|---|---|
| `MOD4_LES25` (`#L469`) | `15` (`T,B,R,Q,A,W,C...`) | `0` | **`15`** | `7` (`L,P,M,O,P,O,H`) | `0` | **`7`** | **`22`** |
| `MOD4_LES26` (`#L486`) | `2` (`T,R`) | `0` | **`2`** | `0` | `0` | **`0`** | **`2`** |
| `MOD4_LES27` (`#L503`) | `1` (`F`) | `0` | **`1`** | `0` | `0` | **`0`** | **`1`** |
| `MOD4_LES28` (`#L520`) | `2` (`W,W`) | `2` (`!,!`) | **`4`** | `2` (`H,I`) | `6` (`",",?,"...`) | **`8`** | **`12`** |
| `MOD4_LES29` (`#L537`) | `0` | `0` | **`0`** | `0` | `14` (`(,+,),&...`) | **`14`** | **`14`** |
| `MOD4_LES30` (`#L554`) | `5` (`S,A,T,B,B`) | `3` (`!,%,#`) | **`8`** | `3` (`N,O,N`) | `1` (`>`) | **`4`** | **`12`** |
| `MOD4_LES31` (`#L571`) | `2` (`T,W`) | `0` | **`2`** | `0` | `0` | **`0`** | **`2`** |
| `MOD4_LES32` (`#L588`) | `0` | `2` (`%,!`) | **`2`** | `3` (`M,O,N`) | `3` (`(,+,)`) | **`6`** | **`8`** |
| **Module 4 Verified Total** | **`27`** | **`7`** | **`34`** | **`15`** | **`24`** | **`39`** | **`73`** |

- **Why `61` Appeared in Prior Docs (`[Verified Fact]`):** [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md#L146-L153`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md#L146-L153) recorded those exact 8 per-lesson rows summing to `73` (`34 R / 39 L`), **but its summary prose at `#L142` mis-summed them as `61 (32 Right Shift, 29 Left Shift)`**, which `PO_REVIEW#L197` and `V2#L19` repeated. All `73` Shift occurrences across `MOD4_LES25–32` are physically opposite-hand valid on US-ANSI QWERTY.
- **Missing Capital Coverage Across Curriculum:** Across all 32 lessons, **`10` uppercase letters (`D, E, G, J, K, U, V, X, Y, Z`) occur `0` times in any `practiceText`**.

### 3.2 Backend Grading, Completion & Threshold Architecture (`AUD-05`)
- **Authoritative Constants vs. JSON Metadata ([Verified Fact]):** [`LearningService.java#L49-L51,L268-L273,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) hardcodes **`PASS_ACCURACY_MIN = 90.0`**, **`CAPSTONE_ACCURACY_MIN = 95.0`**, and **`THREE_STAR_ACCURACY_MIN = 98.0`** when evaluating `starsEarned`, `capstonePassed`, and `isPassed` (reading only `lesson.targetWpm()` from the catalog). Meanwhile `CurriculumCatalog.LessonDefinition` JSON fields (`passAccuracy`, `masteryAccuracy`, `threeStarAccuracy`) are validated loosely (`(0, 100]` at [`CurriculumRegistry#L196-L199`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L196-L199)) and returned to clients in [`LessonProgressSummaryDto#L45-L47`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L45-L47) and [`LessonDetailResponse#L19-L21`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L19-L21). Thus **JSON accuracy thresholds are currently informational/display metadata only, NOT executable grading inputs.**
- **Authoritative Star / Pass / Completion / XP States (`LearningService#L268-L490`, `LearningServiceTest#L93-L161`):**
  - Regular lessons (`01–07, 09–15, 17–23, 25–31`): `<90.0% -> 0★ (isPassed=false, isCompleted=false)`; `90.0–94.99% -> 1★`; `95.0–97.99%` (`< targetWpm -> 1★`, `>= targetWpm -> 2★`); `>=98.0%` (`< targetWpm -> 2★`, `>= targetWpm -> 3★`). All `>= 90.0%` (`starsEarned >= 1`) set `isPassed=true`, `learning_progress.is_completed=true`, and unlock the next lesson.
  - Capstones (`08, 16, 24, 32`): **`>=98.0%` with `< targetWpm` earns `2★`**, and `90.0–97.99%` with `< targetWpm` (or `90.0–94.99%` any WPM) earns `1★`. Both fail Capstone gating (`isPassed=false`, `capstonePassed=false`, `isCompleted=false` `#L420`), **while `+25 XP` (`LESSON_FIRST_PASS`) still awards at `starsEarned >= 1` (`#L341`)** and Base XP awards if Quality Gate (`>=30.0s && >=20.0 words`, `#L290-L291`) passes; `+150 XP` (`MODULE_MASTERY`) and next-module unlock execute strictly on `capstonePassed` (`starsEarned >= 2 && accuracy >= 95.0 && netWpm >= targetWpm`).

### 3.3 Keyboard, Unique Characters & Typing Engine Facts (`AUD-02`, `AUD-03`, `AUD-09`, `AUD-10`)
- **Keyboard Inventory (`VirtualKeyboard.tsx#L17-L93,L139`):** Renders **`60` physical keys** (`14+14+13+12+7` — physically a 60% matrix labeled `"65% Mechanical US-QWERTY"`): `46` Row `1–4` printable keys + `1` `Spacebar` = `47` unshifted printable inputs, `8` modifiers, `5` controls (`Escape` at Row 1 Col 1 `#L20`, omitting `` ` ``/`~` and nav/arrow cluster shown in [`D7_ASSET_REQUIREMENTS.md#L34-L40`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40)).
- **Unique Character Methodology (`AUD-09`):** Across all `32` `practiceText` strings in `lessons-v1.json`, **`72` unique characters** are physically exercised (`26` `a–z`, `10` `0–9`, `16` uppercase `A B C F H I L M N O P Q R S T W`, `19` punctuation `!"#%&'()+,-./:;=>?[]`, `1` `' '`). Two declared target characters (`'J'`, `'Z'` in `MOD4_LES25#L462`) never occur in any `practiceText`; union (`72` exercised `|` `2` declared-only) = `74`.
- **Rounding & `resetSession()` Source Correction (`AUD-03`, `AUD-10`):** Metrics round to `1` decimal place in [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) (`roundToOneDecimal`), and `completeSession()` rounds `elapsedSeconds` at [`useTypingEngineStore.ts#L531`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L531) *(correcting the invalid `metricCalculator.ts#L531` reference in `D01_D08_RECONCILIATION_REPORT.md#L176`, as `metricCalculator.ts` has `196` lines)*. During timed continuation (`#L321-L348`), `#L339` mutates `targetText` while keeping `basePassage` immutable (`#L126`), yet **`resetSession()` (`#L553,L560`) reads `targetText` instead of `basePassage`**.

---

## 4. Eight Pending Product Owner Decisions (`M4-PO-01` through `M4-PO-08`)

*(Selection Rule: All choices and sub-choices below are `PENDING PO APPROVAL`. Zero options are preselected; zero checkboxes are checked; PO retains sole selection authority.)*

---

### `M4-PO-01`: Shift Mapping and Physical Key Combinations *(Clarified: `AUD-01`, `AUD-06`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** [`lessons-v1.json#L462,L564,L581`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L462) uses undifferentiated `"Shift"` and omits `"Shift"` in `MOD4_LES26–30`, despite Module 4 exercising **`73` shifted strokes (`34` Right Shift = `27` caps + `7` symbols; `39` Left Shift = `15` caps + `24` symbols)** across `LES25` (`22`), `LES26` (`2`), `LES27` (`1`), `LES28` (`12`), `LES29` (`14`), `LES30` (`12`), `LES31` (`2`), and `LES32` (`8`). Meanwhile, [`TYPING_COMPONENTS.md#L60`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L60) assigns `Shift` solely to Right Pinky, and [`VirtualKeyboard.tsx#L70,L81,L88,L156-L159`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L70) gives both Shift buttons identical `.key: 'Shift'`, maps Spacebar to `'t'` (while `TYPING_COMPONENTS.md#L60-L63` lists Spacebar Left/Right halves), and highlights zero shifted symbols or Shift chords.
- **Mandatory Governance Constraints (`[Approved Requirement]`):**
  - [`PO-253-02-D05`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L61-L66) mandates opposite-hand Shift (`Left Shift` / Left Pinky for right-hand base keys; `Right Shift` / Right Pinky for left-hand base keys) + simultaneous target/Shift highlighting and responsible finger naming in `MOD4_LES25–32`.
  - No `lessons-v1.json` edits occur until PO approval.

- **Primary Representation Options *(Select One)*:**
  - `[ ]` **Option A — Keep generic `"Shift"` string:** Minimal JSON; leaves `LeftShift` vs. `RightShift` and `? -> /` unresolved.
  - `[ ]` **Option B — Flat string tokens `"Left Shift"` / `"Right Shift"`:** Distinguishes modifiers by name; detaches individual shifted characters from their paired Shift key in mixed-hand lessons (`LES25, LES28, LES30, LES32`).
  - `[ ]` **Option C — Structured `targetChords[]` + Flat `targetKeys[]` Projection:** Models each chord explicitly as `{ physicalKeyId, outputChar, modifier: NONE | LEFT_SHIFT | RIGHT_SHIFT, targetHand: LEFT | RIGHT | THUMB, targetFinger, modifierFinger (null when NONE), layoutId }` paired with unique `LeftShift`/`RightShift` UI key IDs *(Non-binding technical recommendation; aligned with `M4-PO-05` Option B)*.

- **Mandatory Added PO Sub-Decisions (`AUD-01`, `AUD-06`):**
  1. **Uppercase `A–Z` Progression & Validation Rule *(Must align with `M4-PO-05` `CUR-VAL-06/07`)*:**
     - `[ ]` **Sub-1A (Explicit 26-Chord Enumeration):** `MOD4_LES25` (`Two-Handed Shift Key`) must explicitly declare and exercise all `26` uppercase letters `A–Z` (and `J`/`Z`) in `targetChords[]`, disallowing undeclared capitals in `LES26–32`.
     - `[ ]` **Sub-1B (Composable Shift-Unlock Rule):** `MOD4_LES25` unlocks the `LeftShift` and `RightShift` modifiers (`plus sample anchor chords` whose targets must still appear in `LES25` text); once unlocked, any previously taught lowercase key `c` in `a–z` is valid as uppercase `C` across `LES25–32` using opposite-hand Shift under `CUR-VAL-06/07`, while shifted non-alpha symbols (`! ? " ( ) + & % # >`) still require explicit declaration.
  2. **Spacebar Thumb Finger Assignment Convention *(Unresolved across specs)*:**
     - `[ ]` **Sub-2A (Single Unified Thumb Zone `'t'`):** Keep single `Spacebar` mapped to `'t'` (`Thumbs` — matches `VirtualKeyboard.tsx#L88` and `D7#L49`).
     - `[ ]` **Sub-2B (Dual Left/Right Half Thumb Mapping):** Specify Left/Right Spacebar thumb assignment (`Spacebar (Left half)` / `Spacebar (Right half)` matching `TYPING_COMPONENTS.md#L60-L63`, e.g., opposite-thumb rule after left/right hand words or user preference).
     - `[ ]` **Sub-2C (Single Keycap + Neutral Bidirectional Thumb Label):** Render one physical Spacebar mapped to `"Thumbs (Left or Right)"` (`targetHand: THUMB`).

- **Dependencies:** Depends on `M4-PO-03`; feeds `M4-PO-05`, `M4-PO-08`, `M4-PO-04`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C + Sub-1 + Sub-2 / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-02`: Five-Stage Structure, Persistence and XP *(Clarified: `AUD-04`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** [`CurriculumCatalog.LessonDefinition#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) contains only scalar `practiceText` (`121–180` ch in Mod 4). [`LearningService.java#L52-L53,L289-L298`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298) requires `durationSeconds >= 30.0 && words >= 20.0` for Base Effort XP: **`MOD4_LES29` (`121` ch) finishes in `29.04s < 30.0s` at `50.0 WPM` (`0` Base XP)**, and `LES25–28,30` fail above `50.4–52.8 WPM`. `V3` (`learning_progress`, `lesson_attempts`) persists atomically per lesson (`LearningService#L237-L474`, `<= 10,000` ch `request.passage` `#L39`, `<= 100` unique keys in `KeyTelemetryDto#L51-L97`).
- **Mandatory Technical Constraints (`[Verified Fact]` + `[Technical Interpretation]`):**
  - If Hybrid Option C is selected, planned `useLearningStore` must serialize Stages `1–5` (plus optional remediation) deterministically into `LessonCompletionRequest.passage` (`<= 10,000` ch, verified well under limit even for a 3-min `180s` exam) so replay checks (`LearningService#L550`) stay byte-identical.
  - Nullable `stages` handling & constructor compatibility are governed jointly with `M4-PO-08` (`AUD-04`).

- **Primary Options *(Select One)*:**
  - `[ ]` **Option A — Expand Single `practiceText` Only (`>= 200–250` ch):** Minimal backend change; fails approved D5 `5`-stage drill spec (`SCR-303#L16-L23`).
  - `[ ]` **Option B — Replace `practiceText` with Required `stages[]`:** Removes legacy field; breaks existing `15`-arg `LessonDefinition` tests (`CurriculumRegistryTest#L54`) and risks `V5` DDL if stages become DB-persisted.
  - `[ ]` **Option C — Hybrid (`stages[1..5]` + Non-Blank Fallback `practiceText`) + Lesson-Atomic `V3` Persistence (`0` Flyway Migration):** Runs untimed Stages `1–4` (`targetDurationSeconds = undefined`) + Stage `5` locally, accumulating raw strokes/ms for 1 atomic `POST .../complete` (`~60–300s`, clearing the `30s` Base-XP gate organically; preserves `API_CONTRACT#L966` & daily diminishing returns per `lessonId`) *(Non-binding technical recommendation)*.

- **Dependencies:** Root decision; feeds `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C / Reject / Revise)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-03`: Keyboard Coverage and Physical Layout *(Clarified: `AUD-02`, `AUD-09`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** [`VirtualKeyboard.tsx#L17-L93,L139`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` physical keycaps** (`14+14+13+12+7` — physically a 60% matrix omitting nav/arrows), labeled `"65% Mechanical US-QWERTY"`, with **`46`** Row `1–4` printable keys + `1` Spacebar (`47` unshifted inputs), `Escape` at Row 1 Col 1 (`#L20`), zero `` ` ``/`~`, and **9 Tailwind color hues** (`FINGER_TINTS#L96-L106`: `rose/orange/amber/emerald/blue/teal/cyan/indigo/purple`). Across all 32 lessons, **`72` unique chars occur in `practiceText`** (`+ 2` target-only `'J', 'Z'` = `74` catalog union); `MOD4_LES30#L554` introduces `#` and `>` cold without declaration; `` ` ``, `\`, and `~ @ $ ^ * _ { } | : <` have `0` occurrences (`DeveloperMode.tsx#L20,L27,L34` uses `` ` ``, `#`, `>`), while [`D7_ASSET_REQUIREMENTS.md#L34-L45`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L45) shows `67` keys with ``[~`]`` + nav/arrows, omits `Escape`, and omits unshifted `` ` `` in its `#L45` table.
- **Mandatory Non-Negotiable D2 Constraints (`PO-253-02-D04`, Already Approved):**
  - Replace the `9`-tint code divergence in `VirtualKeyboard.tsx#L96-L106` with the approved **D2 canonical five-color finger-zone palette** ([`COLOR_TOKENS.md#L77-L82`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md#L77-L82)): **`Mint`** (`#A7F3D0` Index), **`Cream`** (`#FEF08A` Middle), **`Rose`** (`#FECDD3` Ring), **`Lavender`** (`#C4B5FD` Pinky), **`Slate`** (`#E2E8F0` Thumbs) across Midnight Slate & Daylight Studio.
  - Pair all finger-zone color cues with **mandatory non-color indicators** (text finger badges, homing bumps on `F`/`J`, key legends, directional reach vectors).

- **Primary Options *(Select One)*:**
  - `[ ]` **Option A — Strict Classic `47`-Key Row `1–4` + Space (`48` inputs) + Teach `` ` ``/`~`, `\`, `#`, `>`:** Restores Row 1 Col 1 `` ` ``/`~` (moving/separating `Escape` and optionally adding 65% nav/arrows to match D5/D7); requires keyboard geometry update.
  - `[ ]` **Option B — Full `94`-Character Shifted+Unshifted Scope in Mod 4:** Teaches all printable US-ANSI symbols (`@ $ ^ * _ { } | : <` etc.) in Module 4; overloads beginners & overlaps Developer Mode (`DeveloperMode.tsx#L13-L48`).
  - `[ ]` **Option C — Canonical Compact `65%` (`layoutId: "en-US-ANSI-65"`) + Explicit Symbol Scope Boundary (`#`, `>`, `\`, `` ` ``/`~`):** Retains `@ $ ^ * _ { } : <` in Developer Mode and requires explicit PO Sub-Choices `C1`, `C2`, and `C3` below *(Non-binding technical recommendation)*.

- **Sub-Choices for Option C *(Must Obey Mutual-Exclusivity Rule Between `C2` & `C3`!)*:**
  - **Sub-Choice C1 (`#` and `>` from `MOD4_LES30#L554`):**
    - `[ ]` **C1-Keep:** Keep & explicitly declare `#` (`R-Shift + 3`) and `>` (`L-Shift + .`) in Module 4.
    - `[ ]` **C1-Remove:** Remove `#` and `>` from `MOD4_LES30`; reserve both for Developer Mode (`DeveloperMode.tsx#L20,L34`).
  - **Sub-Choice C2 (`\` / `|` and `` ` `` / `~`):**
    - `[ ]` **C2-Teach:** Teach `\`/`|` and `` ` ``/`~` in Module 4 *(⚠️ **INCOMPATIBLE with `C3-Compact-Esc` below** — forces `C3-Full65` or dedicated Col 1 `` ` ``/`~` because `Escape` cannot remain primary Col 1 if learners must type `` ` ``/`~` cleanly)*.
    - `[ ]` **C2-DevOnly:** Scope `\`/`|` and `` ` ``/`~` strictly to Developer Mode (`D7`) *(compatible with either `C3-Compact-Esc` or `C3-Full65`)*.
  - **Sub-Choice C3 (Physical Row 1 Col 1 & Nav/Arrow Geometry):**
    - `[ ]` **C3-Compact-Esc *(46+Space `60`-key compact matrix)*:** Retain current 60-key compact UI with `Escape` at Row 1 Col 1 (`#L20`), clarifying specs from `"47"` to `"46 Row 1–4 + Spacebar = 47 inputs"` and adding optional dual `Esc`/`~` visual badge **WITHOUT requiring `Fn+Esc` typing** (**Cannot be combined with `C2-Teach`**).
    - `[ ]` **C3-Full65 *(True 65% w/ `` ` ``/`~` at Col 1 + `Esc` + Nav/Arrows — D7 Harmonized)*:** Place `` ` ``/`~` at Row 1 Col 1, place `Escape` cleanly outside Row 1 Col 1 (or top bar / swapped corner) + add `Del/PgUp/PgDn/Arrows` matching `D7#L35-L40` (**Required if `C2-Teach` is selected; also fixes `D7` omitting `Escape`**).

- **Dependencies:** Root decision; feeds `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, `M4-PO-04`.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C + C1 + C2 + C3 [valid pairs only] / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-04`: Grand Capstone Assessment (`MOD4_LES32`) *(Clarified: `AUD-05`, `AUD-07`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** [`lessons-v1.json#L574-L589`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L574-L589) (`165` ch, `39.60s` @ `50 WPM`) declares `"` & `?` (`0` uses), omits `j, k, q, x, z, 4, 7, -, ', &, ;, /`, exercises **only `3` Left-Shift capitals (`M, N, O` — `0` Right-Shift alphabet strokes)** (`+ 2` R-Shift symbols `! %` and `3` L-Shift symbols `( ) +`), while specs conflict between [`CURRICULUM_ROADMAP#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196) (`5: 3-Min Exam`, `180s` specifically on Lesson 32) and [`SCR-304#L127`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127) (`2-minute capstone assessment`, `120s` in Module 2 walkthrough). Under [`LearningService.java#L268-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L268-L490): `>=98.0%` & `<50 WPM` grants `2★`, `isPassed=false`, `capstonePassed=false`, `isCompleted=false`, while `+25` XP (`#L341`) awards for `starsEarned >= 1`. Timed Stage 5 triggers [`useTypingEngineStore.ts#L321-L348`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L321-L348) continuous looping (`continuationPassage`).
- **Primary Options *(Select One)*:**
  - `[ ]` **Option A — Expand Single `practiceText` Passage:** Retains scalar text; violates Roadmap `#L196` 5-stage Capstone exam architecture.
  - `[ ]` **Option B — Narrow `targetKeys` to Match Current `165`-char Passage:** Removes untested keys from target metadata; violates Full-Keyboard Mastery certification.
  - `[ ]` **Option C — Five Assessed Capstone Stages (`1: Benchmark, 2: Alphanumeric, 3: Prose+Quotes, 4: Code/Math Symbols, 5: Final Exam`) Graded Atomically (`>=95.0% & >=50.0 WPM`):** Native fit with `M4-PO-02` Option C & `Roadmap#L196`; covers all `M4-PO-03` keys & clears `30s` XP gate ~`6x` *(Non-binding technical recommendation)*.

- **Required Added PO Sub-Choices:**
  1. **Stage 5 Capstone Exam Duration *(Conflicting Specs `180s` vs. `120s`)*:**
     - `[ ]` **Timer-180:** **`3-Min Timed (180s)`** specifically on Grand Capstone `MOD4_LES32` (`Roadmap#L196`); Module Capstones `L08/L16/L24` remain `120s` (`SCR-304#L127`).
     - `[ ]` **Timer-120:** **`2-Min Timed (120s)`** uniformly across all Capstones (`L08, L16, L24, L32` matching `SCR-304#L127`).
     - `[ ]` **Timer-Untimed:** **Untimed Fixed Long Passage (`~750–900` ch)** matching `MOD4_LES32` Stages `1–4` (`targetDurationSeconds = undefined`, avoiding `continuationPassage` looping).
  2. **`MOD4_LES32` Right-Shift Alphabet Coverage (`AUD-07`, `0` left-hand capitals today):**
     - `[ ]` **RShift-Required *(Curriculum Requirement)*:** `MOD4_LES32` MUST explicitly contain balanced left-hand capitals (exercising Right-Shift alphabet strokes alongside symbols `! %`), enforced via Capstone authoring checklist / `CUR-VAL`.
     - `[ ]` **RShift-Optional *(Instructional Enhancement)*:** Right Shift is sufficiently exercised in `MOD4_LES25` and `MOD4_LES32` shifted digits/symbols (`! %`); left-hand capitals in `LES32` are an optional enhancement rather than a hard failure.
     - `[ ]` **RShift-BalancedQuota *(Separate Authoring Rule)*:** Defer exact R-Shift vs. L-Shift letter count threshold (`>= 3–5` per hand) to authorized Step 2 curriculum authoring guidelines (`CUR-VAL`).

- **Dependencies:** Depends on `M4-PO-02`, `M4-PO-03`, `M4-PO-01`, `M4-PO-06` *(completion semantics)*, `M4-PO-05` *(CUR-VAL)*, and `M4-PO-07` *(if Stage 5 is timed)*. Note: Do not modify `lessons-v1.json` during documentation.
- **PO Decision:** `______________________________` *(Option A / Option B / Option C + Stage 5 Timer + R-Shift Alpha Choice)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-05`: Target-Key Grammar and Curriculum Validation *(Clarified: `AUD-01`, `AUD-05`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** [`CurriculumRegistry.validateCatalog#L172-L246`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L172-L246) checks structure/prerequisites only, allowing missing targets (`MOD4_LES25 Z,J`; `LES31 z,;,"`; `LES32 ",?`), undeclared cold symbols (`#`, `>`), range shorthand ambiguity (`["a","z"]` in `LES31`), and missing Shift (`LES26–30`). Meanwhile [`LearningService.java#L49-L51,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) **hardcodes `90.0% / 95.0% / 98.0%`** rather than executing `passAccuracy`/`masteryAccuracy`/`threeStarAccuracy` stored in `lessons-v1.json`!
- **Mandatory Consistency Rule (`AUD-01`, `AUD-05`):**
  - Whatever `A–Z` rule the PO chooses in `M4-PO-01` (`Sub-1A Explicit 26-Chord` vs. `Sub-1B Composable Shift-Unlock`) MUST govern `CUR-VAL-06/07` identically (`M4-PO-01` & `M4-PO-05` share one single source of truth).
  - Under `Option B (CUR-VAL-12)`, startup validation MUST fail-fast if JSON `passAccuracy != (isCapstone ? 95.0 : 90.0)`, `masteryAccuracy != 95.0`, or `threeStarAccuracy != 98.0`, guaranteeing informational JSON fields never diverge from `LearningService`'s hardcoded constants until/unless threshold lookup is separately authorized.

- **Primary Options *(Select One — Original `Alt 1` / `Alt 2` Preserved)*:**
  - `[ ]` **Option A (`Alt 1`) — Informal Case-Insensitive Strings:** Preserves string array; cannot enforce opposite-hand Shift (`CUR-VAL-09`), layout validity (`CUR-VAL-10`), or threshold lock (`CUR-VAL-12`).
  - `[ ]` **Option B (`Alt 2`) — Canonical Typed Grammar (`KeyChordSpec` + `layoutId`) & `CUR-VAL-01..12` Validation:** Enforces stages (`01–04`), missing targets (`05`), undeclared chars (`06`, explicitly exempting Space `' '` word delimiters), case/modifier parity (`07–08`), same-hand Shift rejection (`09`), `layoutId` mapping (`10`), premature symbol prevention (`11`, aligned with `M4-PO-01 Sub-1A/1B`), and `CUR-VAL-12` (stage subset parity, rejecting 2-char range shorthands `["a","z"]`, `targetKeys` projection equality, and locking JSON accuracy thresholds to `LearningService` `90/95/98`) *(Non-binding technical recommendation)*.

- **Dependencies:** Depends on `M4-PO-01`, `M4-PO-03`; feeds `M4-PO-08`, `M4-PO-04`.
- **PO Decision:** `______________________________` *(Option A [Alt 1] / Option B [Alt 2] / Reject)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-06`: Stage 5 Accuracy, Lesson Completion & Hardcoded Thresholds *(Clarified: `AUD-05`)*

- **Problem & Verified Behavior (`[Verified Fact]`):** Stale `>= 95%` passing/star prose in [`INTERACTIVE_DRILL_STAGE_SPECIFICATION#L22,L134,L141-L142`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L22), [`LEARNING_MODE_UX_SPECIFICATION#L18`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md#L18), [`LESSON_BRIEFING_SPECIFICATION#L59`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md#L59), and [`LEARNING_MODE_DESIGN_DECISIONS#L34`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md#L34) conflicts with `D5_REVIEW_RESOLUTION#L44-L61`, `DesignDecisions#L90`, `PEDAGOGICAL_CALC#L24-L47`, and [`LearningService#L49-L51`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) (`90.0%` regular; `95.0% + WPM` Capstone). Separately (`D-02`), `D5_REVIEW#L35`, `SCR-304#L31`, `ROADMAP#L152`, and `DesignDecisions#L92` say `1★` Capstone *"marks the lesson completed"*, whereas `PED_CALC#L37-L41` marks it `INCOMPLETE*` and `LearningService#L155-L156,L180,L420,L621` keeps `is_completed = false` (`+25` XP fires at `#L341`).
- **Explicit Threshold Execution Clarification (`AUD-05`):** Today JSON thresholds are informational metadata (`LearningService` executes `90.0/95.0/98.0` constants). Under Part 1 Option A/C, **`CUR-VAL-12` (`M4-PO-05`) guarantees JSON values stay pinned to `90/95/98`** (`LearningService` logic untouched). Changing runtime thresholds dynamically from JSON is out of Step 1/Mod 4 scope unless separately authorized.

- **Part 1 — Stage 5 Accuracy & Spec Reconciliation *(Select One)*:**
  - `[ ]` **Option A:** Pure aggregated `90%/95%` backend grading; delete all stale Stage 5 `95%` passing/target text in D5.
  - `[ ]` **Option B:** Hard FE `95%` gate on Stage 5 (blocks `1★` `90.0–94.99%` completion; contradicts `D5_REVIEW_RESOLUTION#L50`).
  - `[ ]` **Option C:** Advisory Stage 5 `>= 95%` Proficiency Target + Stage 4 `>15%` local remediation; Authoritative backend `90%/95%` aggregated grading across Stages `1–5` (reconciling `#L22,L134,L141-L142`, `UX#L18`, `SCR-302#L59`, `DesignDecisions#L34`) *(Non-binding technical recommendation)*.

- **Part 2 — `1★` / Speed-Short `2★` Capstone `isCompleted` Policy *(Select One — Cross-Ref `M4-PO-04`)*:**
  - `[ ]` **Cap-Option A:** `1★` Capstone sets `is_completed = true` while keeping next module locked until `capstonePassed` *(Matches `SCR-304#L31`/`D5_REVIEW#L35`; **HIGH MIGRATION IMPACT:** `LearningService#L155-L156,L180` infers module unlock from `capstoneProgress.isCompleted()`, computes `modCompleted = 8/8`, and sets `overallCompletionPercentage = 100%` while locked — selecting Cap-Option A requires a future authorized **`V5` DDL migration** adding a `module_mastered` column to `learning_progress` or querying `lesson_attempts` in `getLearningProgress` & `buildReplayResponse#L621`)*.
  - `[ ]` **Cap-Option B:** Attempt / Star / `+25 XP` Achievement Only (`INCOMPLETE*` per `PED_CALC#L37-L41`; `is_completed` remains `false` until `>= 95.0% & >= targetWpm`; zero DB/API/Java change; harmonizes `D5_REVIEW#L35`, `SCR-304#L31`, `ROADMAP#L152`, `DesignDecisions#L92` prose) *(Non-binding technical recommendation)*.
  - `[ ]` **Cap-Option C:** Separate Capstone lesson-completion threshold (`>= 95%` any WPM completes lesson, `>= 95% & >= WPM` unlocks next module — requires `V5` DDL + `LearningService` split).

- **Dependencies:** Depends on `M4-PO-02`; feeds `M4-PO-04`, `M4-PO-08`.
- **PO Decision (Part 1 Stage 5):** `______________________________` *(Option A / Option B / Option C)*
- **PO Decision (Part 2 Capstone `isCompleted`):** `______________________________` *(Cap-Option A / Cap-Option B / Cap-Option C)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-07`: `F5` Reset, Keyboard Shortcuts & Remediation Behavior *(Clarified: `AUD-03`, `AUD-10`)*

- **Verified Current Code & Contradictions (`[Verified Fact]`):**
  - Native WebView2 accelerators disabled in [`lib.rs#L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L40); capture-phase reload guard runs inside [`AppShell.tsx#L15`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx#L15) via [`useKeyboardShortcuts.ts#L15-L23`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23) *(NOT `AppProviders.tsx`)*.
  - **Existing Implementation Defects (Documented Only — NOT Fixed Here):**
    1. `F5` checks in `useKeyboardShortcuts#L18`, [`TypingTestArena#L221`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L221), and [`TypingTestResults#L385`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L385) omit `!e.shiftKey` (and `TypingTestResults#L385` omits `!e.altKey`).
    2. [`TypingTestArena#L154`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L154) skips `>10s` confirmation when `engineState === 'PAUSED'`, and `#L771,L828` omit `role="dialog"`.
    3. **Timed Stage 5 `resetSession()` Defect (`AUD-03`):** [`useTypingEngineStore.ts#L339`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L339) appends `continuationPassage` onto `targetText` during timed runs (while preserving `basePassage` at `#L126`), **yet `resetSession()` (`#L553,L560`) rebuilds `characters` from `targetText` instead of `basePassage`** — causing any reset after passage loop to retain doubled text!
    4. **D5 Spec Contradiction:** [`INTERACTIONS#L62`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L62) suppresses `F5`/`Ctrl+R` inside all modals, whereas [`STATES#L69`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L69) puts `[ Restart Stage (F5) ]` in the Pause Modal, and [`INTERACTIONS#L63`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L63) uses `Ctrl+Shift+R` as Stage Restart fallback.
  - **Mandatory Technical Invariants & Future Regression Test:**
    - **Raw Aggregation Invariant (`AUD-10`):** Planned `useLearningStore` MUST sum raw unrounded integer stroke counts (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`) and raw active milliseconds (`ms`), invoking [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) ONCE at Stage 5 completion (rather than summing rounded [`useTypingEngineStore.ts#L531`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L531) outputs or averaging stage WPMs).
    - **Future Step 2 Contract & Regression Test:** Step 2 must prevent `resetSession()` (`#L553,L560`) from retaining `extendedTargetText` (either resetting from `basePassage` or calling `initializeSession(stageOriginalText, ...)`), add `!e.shiftKey` + modal suppression guards, and add Vitest regression tests verifying Stage `k` reset restores un-looped original `basePassage`, preserves `Stages 1..k-1`, respects `>10s` guard in `PAUSED`, and isolates `F5` vs. `Shift+F5`.

- **Primary Scope Options *(Select One — Original Options `1 / 2 / 3` Preserved)*:**
  - `[ ]` **Option A (`Option 1`) — Stage-Scoped Reset (`F5` = Current Stage `k`, preserving `Stages 1..k-1`; Explicit `Restart Lesson` resets to Stage 1)**
  - `[ ]` **Option B (`Option 2`) — Full-Lesson Reset (`F5` = Always Stage 1)**
  - `[ ]` **Option C (`Option 3`) — Visual-Only Reset (retain running timer & prior Stage `k` errors)**

- **Explicit Ten-Point Control Decisions (`AUD-03` — Select One per Item):**
  1. **`F5` during Active Stage (`RUNNING`, `!shiftKey && !ctrlKey && !altKey`):** `[ ] Stage Reset w/ >10s Guard` / `[ ] Lesson Reset w/ >10s Guard` / `[ ] Disabled`
  2. **`F5` during Paused State (`PAUSED`):** `[ ] Fix Arena Bypass — Honor >10s Guard in PAUSED` / `[ ] Skip Guard Only If Pause Modal Is Open`
  3. **Pause Modal `F5` Behavior (`INTERACTIONS#L62` vs. `STATES#L69`):** `[ ] Allow F5 Only in Pause Modal + Confirm Dialog Closes on F5 (update INTERACTIONS#L62)` / `[ ] Strictly Suppress F5/Ctrl+R in ALL Modals Incl. Pause Modal; Use Click/Tab for Restart Button (remove (F5) label in STATES#L69)`
  4. **`Shift+F5` Behavior (`e.key==='F5' && e.shiftKey && !ctrlKey && !altKey`):** `[ ] Restart Entire Lesson (Stage 1) w/ >10s Total Guard` / `[ ] Do Not Bind Shift+F5 (Pause Modal Button Only)`
  5. **`Ctrl+R` (`(ctrlKey||metaKey) && !shiftKey && !altKey`):** `[ ] Equivalent to F5 (Stage Reset + Reload Always Blocked)` / `[ ] Reload Block Only (No Reset)`
  6. **`Ctrl+Shift+R` (`INTERACTIONS#L63` Conflict):** `[ ] Drop Ctrl+Shift+R Fallback (Use Alt+R + Toolbar Button for Stage Restart)` / `[ ] Bind Ctrl+Shift+R = Stage Restart` / `[ ] Bind Ctrl+Shift+R = Lesson Restart (Aligned w/ Shift+F5)`
  7. **`>10s` Confirmation Guard Scope:** `[ ] Evaluated on Active Stage Elapsed Seconds > 10s (plus Lesson Total > 10s on Shift+F5)` / `[ ] Evaluated on Cumulative Lesson Seconds > 10s`
  8. **Stage 4 `>15%` Remediation Reset & Telemetry (`SCR-303#L157`) — Reset Target:** `[ ] F5 Restarts Remediation Drill Only` / `[ ] F5 Restarts Stage 4 From Start`
  9. **Stage 4 `>15%` Remediation Telemetry Accounting:** `[ ] Remediation Strokes/Time Enter Aggregate Lesson Telemetry & Base XP` / `[ ] Remediation Practice Only (Excluded From Assessed Accuracy/WPM)`
  10. **Previous-Stage & Preference Preservation *(Mandatory if Option 1 Chosen)*:** `Stages 1..k-1` raw snapshots, `VirtualKeyboard` collapse (`F2`), and finger hint toggle (`F1`) MUST stay intact on Stage `k` `F5` reset (confirmed non-optional constraint under Option A).

- **Dependencies:** Depends on `M4-PO-02`; feeds `M4-PO-04` *(if Stage 5 is timed)*.
- **PO Decision:** `______________________________` *(Option A [1] / Option B [2] / Option C [3] + Controls #1–#9)*
- **PO Comments:** `___________________________________________________________________________`

---

### `M4-PO-08`: Compatibility, Nullable `stages`, DTOs & Route Scope *(Clarified: `AUD-04`, `AUD-11`, `Prompt §6`)*

- **Verified Compatibility Facts (`[Verified Fact]`):**
  - **Java Constructors & Jackson Serialization:** [`CurriculumCatalog.LessonDefinition#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) (`15` args, called in `CurriculumRegistryTest#L54,L71,L90`) and [`LessonDetailResponse#L6-L33`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33) (`26` args, called in `LearningService#L206` & `LearningControllerTest#L58`) require backward-compatible overload constructors. Both `CurriculumRegistryTest#L16` and `LearningServiceTest#L73` instantiate plain `new ObjectMapper()` (`FAIL_ON_UNKNOWN_PROPERTIES = true`). Meanwhile, [`LessonProgressSummaryDto#L33-L58`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L33-L58) has **`24` args** (`LearningService#L120`).
  - **Compact-Constructor Null-Normalization Conflict (`AUD-04`):** `D01_D08_RECONCILIATION_REPORT.md#L174` suggested normalizing `stages == null -> List.of()` inside `LessonDefinition`'s compact constructor. **Because Jackson invokes the canonical constructor during deserialization, doing `null -> List.of()` inside `LessonDefinition` erases the distinction between absent `"stages"` (`null`) and explicit `"stages": []` (`List.of()`) before `CurriculumRegistry.validateCatalog()` (`#L49,L54`) runs**, making `V2#L158`'s fail-fast rejection of `"stages": []` impossible!
  - **Implemented SPA Routing vs. D5 Docs (`Prompt §6`):** [`App.tsx#L27,L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L27), [`Sidebar#L61`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/Sidebar.tsx#L61), [`CommandPalette#L76,L83`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/CommandPalette.tsx#L76), [`TopUtilityBar#L20`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/TopUtilityBar.tsx#L20), [`QuickPracticeCards#L33`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/QuickPracticeCards.tsx#L33), [`WeakKeyHeroBanner#L157`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/WeakKeyHeroBanner.tsx#L157), and [`useKeyboardShortcuts#L98`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L98) all route/link **`/learning-mode`**, whereas D5 specs specify **`/learning`**, `/learning/lesson/:id`, `/learning/lesson/:id/drill`, `/learning/module/:id/mastery` (`/learning` currently falls through `App.tsx#L40` wildcard redirect!).
  - **Historical `MOD1–3` Data (`lessons-v1.json#L46-L453`):** `MOD1_LES01–03` use Space `' '` delimiter before `LES04`; `MOD1_LES06–08` declare `'j'` (`0` in text); premature words occur in `MOD2_LES10` (`'t'`), `MOD3_LES17` (`'c','n'`), `MOD3_LES18` (`'n','x'`), `MOD3_LES19` (`'b','n'`). `LearningService#L307-L322` leaves `V4` fingerprint columns `NULL` cleanly by API separation (`V3` `uq_lesson_attempts_session`).

- **Mandatory Technical Contracts Required by Option C (`AUD-04`):**
  1. **Nullable `stages` Serialization Contract:** `LessonDefinition.stages` MUST remain **nullable (`@Nullable List<StageDefinition> stages`)** through `CurriculumRegistry.validateCatalog()` so **`null` = `"stages"` key omitted in JSON (valid legacy single-stage mode -> normalized to `List.of()` in DTO/getter after validation)** and **`[]` (empty non-null list) = explicit `"stages": []` in JSON (fail-fast `IllegalStateException` under `CUR-VAL-03`)**. Legacy `15`-arg `LessonDefinition` & `26`-arg `LessonDetailResponse` overloads remain preserved (`targetChords` -> `List.of()`, `layoutId` -> `"en-US-ANSI-65"`).
  2. **`LessonProgressSummaryDto` Freeze:** Existing `24`-arg `LessonProgressSummaryDto` (`GET /api/v1/learning/progress`) **remains unchanged unless separately authorized** (`SCR-302`/`SCR-303` read `stages[]` & `targetChords[]` exclusively from `GET /api/v1/learning/lessons/{lessonId}`).
  3. **Required Future Compatibility Tests:** Test omitted `"stages"` (`null -> DTO []`), explicit `"stages": []` startup failure, invalid stage count (`!= 5`), `15`-arg/`26`-arg constructor compatibility, unchanged `24`-arg `LessonProgressSummaryDto`, and `new ObjectMapper()` strict deserialization.

- **Primary Validation Options *(Select One — Original Options `1 / 2 / 3` Preserved)*:**
  - `[ ]` **Option A (`Option 1`) — Immediate Strict Global Validation (incl. `MOD1–3`)**
  - `[ ]` **Option B (`Option 2`) — Strict Mod 4 Only; Permanent Grandfather for `MOD1–3`**
  - `[ ]` **Option C (`Option 3`) — Hybrid Additive Compatibility + Strict Mod 4 Now (`CUR-VAL-06` `' '` Space Exempt) + Scheduled `MOD1–3` Phase B Cleanup** *(Non-binding technical recommendation)*.

- **Mandatory Sub-Choices *(Both Unselected — Required if Option C Chosen; `AUD-11` Sync Applied)*:**
  1. **Sub-Choice 1 — Step 2 UX for Legacy `MOD1–3` Without `stages[]`:**
     - `[ ]` **Sub-1A:** Single-Stage Legacy Mode UI *(runs `practiceText` directly without `Stage 1/5` chrome; only `MOD4` shows 5 stages initially)*.
     - `[ ]` **Sub-1B:** Show `"Stage 1/1"` inside `SCR-303` frame for legacy `MOD1–3` vs. `"1/5..5/5"` for `MOD4`.
     - `[ ]` **Sub-1C:** Author `5` stages for `MOD1–3` (`160` total stages across `Catalog v1.1.0`) prior to enabling Step 2 `SCR-303` UI.
  2. **Sub-Choice 2 — Route Compatibility (`/learning` vs. `/learning-mode`, `Prompt §6`):**
     - `[ ]` **Sub-2A (`Harmonize SPA to D5 /learning/*`):** Update `App.tsx`, `Sidebar`, `CommandPalette`, `TopUtilityBar`, `QuickPracticeCards`, `WeakKeyHeroBanner`, `useKeyboardShortcuts`, & unit tests to `/learning`, `/learning/lesson/:id`, `/learning/lesson/:id/drill`, `/learning/module/:id/mastery`, keeping `/learning-mode` as `<Navigate to="/learning" replace />` *(no wildcard drop)*.
     - `[ ]` **Sub-2B (`Standardize D5 Specs on Implemented /learning-mode/*`):** Keep `/learning-mode` untouched across app/tests, add `/learning-mode/lesson/:id`, `/drill`, `/module/:id/mastery`, and add optional `/learning` redirect while updating D5 docs.

- **Dependencies:** Depends on `M4-PO-02`, `M4-PO-03`, `M4-PO-01`, `M4-PO-05`, `M4-PO-06`.
- **PO Decision:** `______________________________` *(Option A [1] / Option B [2] / Option C [3] + Sub-Choice 1 [Legacy MOD1–3 UX] + Sub-Choice 2 [Route Compatibility])*
- **PO Comments:** `___________________________________________________________________________`

---

## 5. Clarifications Traceability Summary (`AUD-01` through `AUD-11`)

| Audit ID | Severity | Audit Issue Addressed | Where Resolved in V3 |
|---|---|---|---|
| **`AUD-01`** | **`HIGH`** | Corrected `61` -> `73` Mod 4 Shift strokes (`34 R`, `39 L`), `10` unused capitals, & added `A–Z` unlock rule (`Sub-1A/1B`) | §3.1, `M4-PO-01`, `M4-PO-05` |
| **`AUD-02`** | **`HIGH`** | Made `C2-Teach` & `C3-Compact-Esc` mutually exclusive; documented 9-tint vs. D2 5-color palette (`Mint, Cream, Rose, Lavender, Slate`) & non-color rules | `M4-PO-03` |
| **`AUD-03`** | **`HIGH`** | Exposed `10` PO controls for `F5`/`Pause Modal`/`Ctrl+Shift+R`/Remediation & isolated `useTypingEngineStore.ts#L553,L560` vs. `#L126` bug & regression test | §3.3, `M4-PO-07` |
| **`AUD-04`** | **`HIGH`** | Fixed `LessonDefinition` `null` vs. `[]` conflict (`null` preserved until post-`validateCatalog`), `passage` concat rule, & `24`-arg `LessonProgressSummaryDto` freeze | `M4-PO-02`, `M4-PO-08`, §9 |
| **`AUD-05`** | **`HIGH`** | Documented hardcoded `90/95/98` backend logic vs. JSON metadata, `CUR-VAL-12` equality check, and `Cap-Option A` `V5` DDL / `#L155-L180` impact | §3.2, `M4-PO-05`, `M4-PO-06`, §9 |
| **`AUD-06`** | **`MEDIUM`** | Clarified `LeftShift`/`RightShift`, `modifierFinger` nullable rule, and Spacebar `Sub-2A/2B/2C` thumb options | `M4-PO-01` |
| **`AUD-07`** | **`MEDIUM`** | Exposed `MOD4_LES32`'s `0` R-Shift alpha strokes as explicit PO choice (`RShift-Required / Optional / BalancedQuota`) | `M4-PO-04` |
| **`AUD-08`** | **`MEDIUM`** | Corrected Mermaid dependency graph adding `PO1->PO4`, `PO5->PO4`, `PO7->PO4` + all `PO8` edges; flagged Reconciliation Report diagram for future sync | §8 |
| **`AUD-09`** | **`LOW`** | Documented `72` exercised chars vs. `74` (`+ 'J','Z'`) union counting methodology | §3.3, `M4-PO-03` |
| **`AUD-10`** | **`LOW`** | Corrected invalid `metricCalculator.ts#L531` reference to [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) and [`useTypingEngineStore.ts#L531`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L531) | §3.3, `M4-PO-07` |
| **`AUD-11`** | **`LOW`** | Added missing Sub-Choice 2 (`Route Compatibility`) reminder inside `M4-PO-08` PO Decision line & sign-off matrix | `M4-PO-08`, §11 |

---

## 6. Explicit PO Selection Fields *(Per-Decision Summary)*

Every individual decision block in **§4** provides dedicated `PO Decision:` and `PO Comments:` lines plus `[ ]` selection controls, mirrored cleanly in **§11** below. **Zero selections are pre-filled.**

---

## 7. Explicit PO Comment Fields

Individual `PO Comments:` lines appear at the close of `M4-PO-01` through `M4-PO-08` in **§4**, alongside the consolidated sign-off notes area in **§11**.

---

## 8. Decision Dependency Matrix & Corrected Dependency Graph *(AUD-08)*

*(Note: Dependency sequencing defines technical evaluation order only and never constitutes approval. [`STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md#L190-L204`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md#L190-L204) remains untouched per read-only rules and requires future governance synchronization to reflect `PO1->PO4`, `PO5->PO4`, and `PO7->PO4`.)*

```mermaid
flowchart LR
    PO3["M4-PO-03: Layout & Symbol Boundary"] --> PO1["M4-PO-01: Shift Chords & A-Z"]
    PO3 --> PO5["M4-PO-05: Grammar & CUR-VAL"]
    PO3 --> PO8["M4-PO-08: Compat, Nulls & Routes"]
    PO3 --> PO4["M4-PO-04: Grand Capstone"]
    PO1 --> PO5
    PO1 --> PO8
    PO1 --> PO4
    PO5 --> PO8
    PO5 --> PO4
    PO2["M4-PO-02: Hybrid 5-Stage & V3 DB"] --> PO6["M4-PO-06: Grading & isCompleted"]
    PO2 --> PO7["M4-PO-07: F5 Reset, Modals & Remediation"]
    PO2 --> PO8
    PO2 --> PO4
    PO6 --> PO4
    PO6 --> PO8
    PO7 --> PO4
```

| Recommended Approval Batch | Prerequisite(s) | Feeds / Constrains | Verified Architectural Coupling |
|---|---|---|---|
| **Batch 1 — Root Decisions** | **`M4-PO-03`** | `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, `M4-PO-04` | Locks `layoutId`, Row 1 Col 1 (`C2` vs. `C3`), and Dev-vs.-Learning symbol scope. |
| **Batch 1 — Root Decisions** | **`M4-PO-02`** | `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04` | Locks intra-lesson `stages[1..5]` vs. scalar text and atomic `V3` submission. |
| **Batch 2 — Chords & Grading** | **`M4-PO-01`** | `M4-PO-05`, `M4-PO-08`, `M4-PO-04` | Defines `KeyChordSpec`, `A–Z` rule (`Sub-1A/1B`), and Spacebar thumbs (`Sub-2`). |
| **Batch 2 — Chords & Grading** | **`M4-PO-06`** | `M4-PO-04`, `M4-PO-08` | Locks `90%/95%` policy, `Cap-Option A/B/C` (`V3` vs. `V5`), and `isCompleted` semantics. |
| **Batch 3 — Shortcuts, Rules & Compat** | **`M4-PO-07`** | `M4-PO-04` *(if timed Stage 5)* | Governs `F5` vs. `Shift+F5`, modal guards, `basePassage` reset, and Stage 4 remediation. |
| **Batch 3 — Shortcuts, Rules & Compat** | **`M4-PO-05`** | `M4-PO-08`, `M4-PO-04` | Codifies `CUR-VAL-01..12` (`' '` exempt, `CUR-VAL-12` threshold parity) for CI & `LES32`. |
| **Batch 3 — Rollout Synthesis** | **`M4-PO-08`** | Step 2 Backend & Frontend Rollout | Governs nullable `stages`, `24`-arg summary DTO freeze, `MOD1–3` UX, and `/learning*` route. |
| **Batch 4 — Capstone Synthesis** | **`M4-PO-04`** | Final `MOD4_LES32` Spec & Content | Synthesizes `M4-PO-01, 02, 03, 05, 06, 07` (`180s/120s/Untimed` + R-Shift alpha policy). |

---

## 9. Compatibility and Migration Impact Notes

1. **Zero Flyway Migration Under Recommended Path:** Adopting `M4-PO-02` Option C + `M4-PO-06` Part 2 `Cap-Option B` + `M4-PO-08` Option C preserves **`V1–V4` schemas untouched (`0` Flyway `V5` DDL)** while keeping user `MOD1–4` lesson IDs and `V4` API separation (`LearningService#L307-L322`) intact. *(Choosing `M4-PO-06` `Cap-Option A` or `Cap-Option C` introduces a **`V5` DDL migration** impact to separate `is_completed` from `module_mastered` across `#L155-L156,L180,L420,L621`.)*
2. **Java DTO, Overload & `ObjectMapper` Safety (`AUD-04`):** Appending optional fields (`layoutId`, `targetChords`, `stages`) cleanly at the end of `LessonDefinition` (`15` args base) and `LessonDetailResponse` (`26` args base) while retaining `15`-/`26`-arg overloads and keeping `stages` nullable during `CurriculumRegistry.validateCatalog()` ensures `CurriculumRegistryTest#L16,L54,L71,L90`, `LearningServiceTest#L73`, and `LearningControllerTest#L58` compile and parse cleanly under default `new ObjectMapper()`. `LessonProgressSummaryDto` (`24` args, `LearningProgressResponse#L33-L58`) stays untouched.
3. **Frontend Regression & Telemetry Isolation (`AUD-03`):** Do not share mutable `targetText` across timed `F5` restarts; Step 2 must isolate `basePassage` reset and raw snapshot summation ahead of Stage 5 completion.

---

## 10. Implementation Authorization Boundary

- **Strictly Planning & Governance Documentation Only:** Creating `STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md` does **NOT** authorize any edit to Java, TypeScript/TSX, Rust, `lessons-v1.json`, SQL migrations, Flyway scripts, `API_CONTRACT.md`, D2/D5/D7 specs, or tests.
- **No Unapproved Selections:** Zero PO choices are checked or implied; all eight decisions (`M4-PO-01`–`M4-PO-08`) remain **`PENDING PO APPROVAL`**.
- **No Gate Progression:** `REV-03`, `Stage 2.5.3 Step 2`, and `Steps 3–4` remain **`NOT AUTHORIZED`**; `Stage 2.5.3 Step 1` remains **`NOT ACCEPTED`**.

---

## 11. Final Product Owner Sign-Off Section *(All Blank — 100% Unchecked)*

| Decision ID | Decision Topic | PO Selected Main Option | Required Sub-Choices Selected *(All Pending)* | PO Notes / Overrides |
|---|---|---|---|---|
| **`M4-PO-01`** | Shift Mapping & `A–Z` Chords | `__________` *(A/B/C/Rej)* | `Sub-1`: `[ ] 1A  [ ] 1B` \| `Sub-2 Space`: `[ ] 2A  [ ] 2B  [ ] 2C` | `____________________` |
| **`M4-PO-02`** | 5-Stage Structure & `V3` DB | `__________` *(A/B/C/Rej)* | *(Passage concat & atomic V3 per Hybrid contract)* | `____________________` |
| **`M4-PO-03`** | Keyboard & Symbols *(5-color fixed)* | `__________` *(A/B/C/Rej)* | `C1`: `[ ] Keep  [ ] Rem` \| `C2`: `[ ] Teach*  [ ] Dev` \| `C3`: `[ ] Compact*  [ ] Full65` *(\*C2-Teach forbids C3-Compact)* | `____________________` |
| **`M4-PO-04`** | Grand Capstone `MOD4_LES32` | `__________` *(A/B/C/Rej)* | `Timer`: `[ ] 180s  [ ] 120s  [ ] Untimed` \| `R-Shift Alpha`: `[ ] Req  [ ] Opt  [ ] Quota` | `____________________` |
| **`M4-PO-05`** | Grammar & `CUR-VAL-01..12` | `__________` *(A[Alt1]/B[Alt2])* | *(Sync `A–Z` w/ `M4-PO-01 Sub-1` + `CUR-VAL-12` 90/95/98 pin)* | `____________________` |
| **`M4-PO-06`** | Stage 5 Acc & Capstone `isCompleted` | `Pt1: ____` \| `Pt2 Cap: ____` | *(Pt1: A/B/C; Pt2: Cap-A [V5] / Cap-B / Cap-C)* | `____________________` |
| **`M4-PO-07`** | `F5` / `Shift+F5` / Modals / Remed | `__________` *(1/2/3)* | `#2 Paused`: `[ ]` \| `#3 PauseF5`: `[ ] Allow [ ] Supp` \| `#4 Shift+F5`: `[ ]` \| `#6 Ctrl+Shift+R`: `[ ]` \| `#8–9 Remed`: `[ ]` | `____________________` |
| **`M4-PO-08`** | Compat, Nullable `stages` & Routes | `__________` *(1/2/3/Rej)* | `Sub-1 MOD1–3`: `[ ] 1A  [ ] 1B  [ ] 1C` \| `Sub-2 Route`: `[ ] /learning  [ ] /learning-mode` | `____________________` |

- **Product Owner Name / Signature:** `___________________________________________`
- **Decision Date:** `____-__-__`
- **Explicit Authorization Statement *(to be completed separately by PO after sign-off)*:** `[ ] Decisions M4-PO-01..08 recorded for planning only (Implementation NOT yet authorized)` / `[ ] Separate written work order attached`

**STOPPED — Strictly read-only V3 PO Decision Sheet complete. Zero source, JSON, SQL, DTO, test, or existing doc modifications performed. Waiting for explicit Product Owner review and signed decisions.**
