# Stage 2.5.3 Module 4 Product Owner Decision & Remediation Proposal
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Module 4 Integrity**

- **Date:** `2026-11-30`
- **Task Mode:** Strictly **READ-ONLY** Investigation & Planning Proposal *(No code, JSON, database, API, spec, or Figma changes; no tests or migrations run)*
- **Primary Input:** [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md)
- **Governance Baseline:** [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md)

---

## 1. Executive Summary

Following completion of the read-only Module 4 curriculum data integrity audit (`M4-F01`–`M4-F13`), this proposal provides technical evidence, cross-layer dependency analysis, and structured option trade-offs across five Product Owner decisions (`M4-PO-01` through `M4-PO-05`) required before any curriculum remediation or Stage 2.5.3 Step 2 (`SCR-301`–`SCR-304`) implementation is authorized.

### Key Verified Conclusions

1. **Shift & Shifted-Symbol Resolution (`M4-PO-01`):** [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L462,L564,L581) represents `"Shift"` as an undifferentiated string (and omits it in `MOD4_LES26`–`30`), [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L52-L63) omits `Left Shift`, `/`, `\`, `` ` ``, and all shifted symbol mappings while assigning `Shift` exclusively to `Right Pinky` (`#L60`), and [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L156-L159) matches only lowercase/unshifted keys (`0` shifted symbols highlight). **Recommended:** **Option C** (Structured key-combination metadata supporting physical base key + explicit `Left Shift` / `Right Shift` + finger/hand assignment + layout ID, paired with compatible legacy flat projection).
2. **Five-Stage Data Model & XP Duration (`M4-PO-02`):** [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) stores only one combined `practiceText` string (`121–180` chars in Module 4), which cannot be split deterministically into the five stages specified in [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23). Independently verified Base-XP math in [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L52-L53,L289-L298) confirms `QUALITY_GATE_MIN_SECONDS = 30.0` evaluates **actual elapsed time**: at clean `100%` accuracy, **`MOD4_LES29` fails the `30.0s` Base-XP gate at `50 WPM` (`29.04s`)**, and **six of eight Module 4 lessons (`MOD4_LES25`–`30`) fail at `60 WPM` (`24.20s`–`26.40s`)**. **Recommended:** **Option C** (Hybrid `stages[1..5]` model keeping existing `V3` lesson-level persistence and adding additive lesson-stage payloads).
3. **Keyboard Scope & Untaught Symbols (`M4-PO-03`):** Both [`TYPING_COMPONENTS.md#L15-L19`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15-L19) and [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) depict a **65% US-ANSI layout containing `46` dedicated printable keys (`12 + 13 + 11 + 10`) + `Spacebar` = `47` printable inputs**, because `Esc` replaces the top-left `` ` ``/`~` key present on TKL/104-key `47`-alpha/symbol layouts. Across all `32` lessons, `` ` ``, `\`, and `11` shifted symbols (`~ @ $ ^ * _ { } | : <`) have `0` uses anywhere, while `MOD4_LES30` injects `#` and `>` cold. **Recommended:** **Option C** (Formal core 65% + Module 4 shifted symbol baseline, explicitly resolving `#`, `>`, `\`, and `` ` ``/`~` scope vs. Developer Mode without silently erasing `"47 Keys"`).
4. **Grand Capstone Completeness (`M4-PO-04`):** `MOD4_LES32` omits `"` and `?` (`targetKeys`), `10` letters never practiced uppercase anywhere (`D,E,G,J,K,U,V,X,Y,Z`), and `j,k,q,x,z,4,7,-,',&,;,/` despite its `Full Keyboard` specification. **Recommended:** **Option C** (Multi-stage structured capstone assessment matching Roadmap Stages `1–5`).
5. **Target-Key Grammar & Normalization (`M4-PO-05`):** [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) mixes uppercase `["Shift","A","Z","J","M"]` (`MOD4_LES25`), lowercase `["a","z"]` (`MOD4_LES31`), and modifier strings. **Recommended:** Structured target token normalization (`physicalKeyId`, `outputChar`, `modifier`) + startup `CurriculumRegistry` semantic assertions.

> **Authority Notice:** All five decisions remain **`PENDING PRODUCT OWNER APPROVAL`**. No schema, JSON, code, or specification edits have been executed.

---

## 2. Source Inspection Inventory

| Category | Verified File | Observed Relevant Content / Lines | Evidence Role |
|---|---|---|---|
| **Prior Audit** | [`STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_CURRICULUM_DATA_INTEGRITY_AUDIT.md) | `#L1-L274` (`M4-F01`–`M4-F13`) | Audit findings & severity baseline |
| **PO Decision Record** | [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) | `#L1-L154` (`PO-253-02-D01`–`D06`) | Preserved governance & Shift/palette mandates |
| **Curriculum Data** | [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) | `#L1-L591` (`MODULE_4` `#L35-L44`, `MOD4_LES25`–`32` `#L454-L589`) | Actual `targetKeys`, `practiceText`, thresholds |
| **D5 Roadmap & UX** | [`CURRICULUM_ROADMAP_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md), [`LESSON_BRIEFING_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md), [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md), [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md) | Full specs | 5-stage ladder, multi-key briefing, capstone gates, XP formulas |
| **D2 Design System** | [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md), [`DESIGN_SYSTEM_OVERVIEW.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/DESIGN_SYSTEM_OVERVIEW.md), [`COLOR_TOKENS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md) | Full files (`TYPING_COMPONENTS.md#L11-L71`) | 65% ANSI layout, finger table, D2 5-color palette |
| **Frontend Keyboard & Engine** | [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx), [`useTypingEngineStore.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts), [`metricCalculator.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts), [`keystrokeClassifier.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts) | Full files (`#L1-L182`, `#L1-L663`, `#L1-L196`, `#L1-L116`) | `KEYBOARD_ROWS`, `FINGER_TINTS`, `isKeyActive`, stroke/WPM/time calculation |
| **Backend Curriculum & XP** | [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java), [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java), [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java), [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java) | Full files | Deserialization, startup checks, quality gate, Base XP, rewards |
| **Backend DTOs, Entities & Tests** | [`LessonDetailResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java), [`LessonCompletionRequest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java), [`LearningProgressEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java), [`LessonAttemptEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java), [`CurriculumRegistryTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java), [`LearningServiceTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java) | Full files | Request/response schemas, JPA persistence, test assertions |
| **Contracts, Architecture & DB** | [`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md), [`ARCHITECTURE.md`](file:///d:/Windows%20app/Typing%20Trainer/ARCHITECTURE.md), [`DATABASE.md`](file:///d:/Windows%20app/Typing%20Trainer/DATABASE.md), [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql), [`NEXT_STAGE_ARCHITECTURE_PROPOSAL.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/NEXT_STAGE_ARCHITECTURE_PROPOSAL.md), [`NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md), [`NEXT_STAGE_TEST_STRATEGY.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/NEXT_STAGE_TEST_STRATEGY.md) | Relevant sections / full files | Monolith boundaries, `/api/v1/learning/*`, V3 SQLite DDL, planned Step 2–4 work |

---

## 3. Findings-to-Decision Traceability

| Audit Finding | Severity | Summary of Defect / Limitation | Mapped PO Decision(s) | Primary Remediation Workstream |
|---|---|---|---|---|
| `M4-F01` | **Critical** | Generic `"Shift"` + `TYPING_COMPONENTS.md#L60` Right-Pinky-only Shift + missing shift-layer map in `VirtualKeyboard.tsx#L156-L159` | **`M4-PO-01`**, `M4-PO-05` | Shift & keyboard mapping; D2 spec update |
| `M4-F02` | **High** | `MOD4_LES25` declares `Z` and `J` (`0` occurrences) + misses `Fa Ja`; `11` undeclared capitals | **`M4-PO-01`**, **`M4-PO-02`**, `M4-PO-05` | Curriculum data (`MOD4_LES25`) |
| `M4-F03` | **High** | `MOD4_LES28` omits `"Shift"` despite `12` Shift strokes (`? ! "` + `H I W`) | **`M4-PO-01`**, `M4-PO-05` | Curriculum data (`MOD4_LES28`) |
| `M4-F04` | **High** | `MOD4_LES29` omits `"Shift"` despite `14` Left-Shift symbol chords (`( ) + &`) | **`M4-PO-01`**, `M4-PO-05` | Curriculum data (`MOD4_LES29`) |
| `M4-F05` | **High** | `MOD4_LES30` uses untaught `#` (`R-Shift+3`) & `>` (`L-Shift+.`) never declared in any of `32` lessons + omits `Shift,!, -, =` | **`M4-PO-01`**, **`M4-PO-03`**, `M4-PO-05` | Curriculum data (`MOD4_LES30`) + Keyboard scope |
| `M4-F06` | **High** | `MOD4_LES31` declares `"z"`, `";"`, `"\""` (`0` uses each), `0` `L-Shift`, ambiguous `["a","z"]` vs `Full 47 Keys` | **`M4-PO-01`**, **`M4-PO-03`**, **`M4-PO-05`** | Curriculum data (`MOD4_LES31`) |
| `M4-F07` | **High** | `MOD4_LES32` Grand Capstone omits declared `"` & `?` (`0` uses), `10` uppercase letters, digits `4,7`, `- ' & ; /` | **`M4-PO-04`**, `M4-PO-01`, `M4-PO-03` | Capstone structure (`MOD4_LES32`) |
| `M4-F08` | **Medium** | Single combined `practiceText`; no `stages[1..5]`, stage targets, or stage finger guidance | **`M4-PO-02`** | 5-stage schema & backend/FE contracts |
| `M4-F09` | **Medium** | `MOD4_LES29` (`121` ch = `29.04s` @ `50 WPM`) and `LES25–28,30` (`>50.4–52.8 WPM`) fail `QUALITY_GATE_MIN_SECONDS = 30.0` | **`M4-PO-02`**, `M4-PO-04` | 5-stage timing &/or passage expansion |
| `M4-F10` | **Medium** | Mixed casing `"A","Z","J","M"` (`LES25`) vs `"a","z"` (`LES31`) & informal key grammar | **`M4-PO-05`** | Target-key normalization & validation |
| `M4-F11` | **Medium** | 65% layout has `46` keys + Spacebar (no `` ` ``/`~`), `\` & `` ` `` & `11` symbols absent across `32` lessons; `VirtualKeyboard.tsx` uses 9-color `FINGER_TINTS` | **`M4-PO-03`**, `M4-PO-01` | Keyboard inventory, D2 palette parity (`D04`) |
| `M4-F12` | **Low** | Drift between `CURRICULUM_ROADMAP_SPECIFICATION.md#L189-L196` examples (`Fa Ja`, `1984`, `All Keys`, `3-Min Exam`) & JSON | `M4-PO-02`, `M4-PO-03`, `M4-PO-04` | Documentation sync |
| `M4-F13` | **Info** | `1–32` ordering, prereqs, XP formulas sound; `CurriculumRegistry` lacks text/target semantic parity assertions | **`M4-PO-05`** | Backend unit & catalog lint tests |

---

## 4. Five Decision Analyses (Consolidated Matrix & Evidence)

### Decision Matrix Summary *(PO Approval Required on All Five Items)*

| Decision ID | Subject | Available Options | Recommended Option | Concise Evidence-Based Rationale | PO Approval Required |
|---|---|---|---|---|---|
| **`M4-PO-01`** | Shift mapping & opposite-hand chords | **A:** Generic `"Shift"` string<br>**B:** Explicit `"Left Shift"` / `"Right Shift"` string tokens<br>**C:** Structured key-combination objects (+ flat legacy projection) | **Option C** *(Structured Key-Combination Objects)* | Resolves `MOD4_LES28`/`29`/`30` dual-hand shifted symbols unambiguously, repairs `TYPING_COMPONENTS.md#L60` Right-Pinky-only flaw, unblocks `VirtualKeyboard.tsx#L156-L159`, supports non-ANSI layouts via `layoutId` | **Yes** *(Pending)* |
| **`M4-PO-02`** | Five-stage lesson structure & XP duration | **A:** Retain single `practiceText` (+ lengthen `>=200–250` ch)<br>**B:** Replace with strict 5-stage schema<br>**C:** Hybrid (preserve lesson metadata + add `stages[1..5]`) | **Option C** *(Hybrid Structure)* | Delivers true `Stage 1/5`–`5/5` drills, resolves `M4-F09` (`>=60s` total active drill eliminates `<30s` XP loss), keeps `V3` per-lesson DB schema & `CurriculumCatalog` backward compatibility | **Yes** *(Pending)* |
| **`M4-PO-03`** | Keyboard coverage & untaught symbols | **A:** Strict 47-key coverage + add `` ` ``/`~` & `\`<br>**B:** Expand to all 94 US-ANSI printable chars<br>**C:** Core 46-dedicated 65% + Spacebar + core Mod 4 shifted symbols; defer code-only symbols to Developer Mode (or explicit 47th key via Fn/caps) | **Option C** *(Core 65% + Shifted Inventory + Developer Mode Separation)* | Reflects verified `VirtualKeyboard.tsx#L17-L93` & `TYPING_COMPONENTS.md#L15-L19` 65% ANSI geometry (`46` printable keys + Spacebar), resolves `#`/`>` cleanly without inventing unmapped `Esc`-slot `` ` ``/`~` | **Yes** *(Pending)* |
| **`M4-PO-04`** | Grand Capstone (`MOD4_LES32`) completeness | **A:** Expand single capstone sentence to include all keys<br>**B:** Narrow capstone `targetKeys`<br>**C:** Multi-stage structured Capstone Exam (`Stages 1–5`) | **Option C** *(Structured Capstone Exam)* | Directly implements `CURRICULUM_ROADMAP_SPECIFICATION.md#L196` (`Benchmark / Alphanumeric / Prose / Code / 3-Min Exam`), verifies all taught keys cleanly, eliminates `<30s` XP edge | **Yes** *(Pending)* |
| **`M4-PO-05`** | Target-key grammar & normalization | **Alt 1:** Case-insensitive string conventions only<br>**Alt 2:** Canonical typed key-target schema + `CurriculumRegistry` lint assertions | **Alt 2** *(Canonical Typed Target Grammar + Validation)* | Ends `LES25` (`"A","Z"`) vs `LES31` (`"a","z"`) ambiguity and enables CI rejection of `0`-occurrence targets or undeclared symbols | **Yes** *(Pending)* |

---

### 4.1 Decision Area 1 (`M4-PO-01`): Shift Mapping & Instructional Grammar

- **Source Evidence:**
  - [`lessons-v1.json#L462,L513,L530,L547,L564,L581`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L462): `"Shift"` used only in `MOD4_LES25/31/32`; omitted in `LES26–30`.
  - [`TYPING_COMPONENTS.md#L52-L63`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L52-L63): Left Pinky lists `1, Q, A, Z, Caps, Tab` (**no `Left Shift`**); Right Pinky lists `0, -, =, P, [, ], ;, ', Enter, Shift` (**`Shift` solely under Right Pinky**; `/` and `\` omitted).
  - [`VirtualKeyboard.tsx#L70,L81,L156-L159`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L70): Physical UI renders both `{ key: 'Shift', finger: 'lp' }` (`#L70`) and `{ key: 'Shift', finger: 'rp' }` (`#L81`), but `isKeyActive` only compares `k.key.toLowerCase() === normalizedTarget` — matching neither `Shift` key on `'!'`, `'?'`, `'"'`, `'('`, `'+'`, `'&'`, `'#'`, `'%'`, `'>'`, nor lighting opposite-hand `Shift` on uppercase `A–Z`.
  - [`PO-253-02-D05`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md#L61-L66): Shifted targets in `MOD4_LES25`–`32` must highlight **both** target key and opposite-hand `Shift` key and identify both responsible fingers.

#### Option Comparison

| Criterion | Option A: Generic `"Shift"` Token | Option B: Explicit Modifier String Tokens (`"Left Shift"`, `"Right Shift"`) | Option C: Structured Key-Combination Objects (**Recommended**) |
|---|---|---|---|
| **Instructional Accuracy** | **Fail:** Cannot tell learner or UI whether `L-Shift`, `R-Shift`, or both apply, nor map `?` -> `/ + L-Shift` | **Partial:** Names both `Shift` keys, but flat list still detaches *which* symbol (`!`) pairs with *which* `Shift` (`R-Shift` vs `L-Shift`) in mixed lessons like `LES28` | **Full:** Every shifted target explicitly links `physicalKey`, `outputChar`, `modifier` (`LEFT_SHIFT` / `RIGHT_SHIFT`), `targetFinger`, and `modifierFinger` |
| **JSON Representation** | Minimal (`List<String>`) | Simple (`List<String>`), needs convention parsing | Clean array `targetChords[]` alongside optional legacy `targetKeys[]` |
| **Java Backend Compatibility** | No change (`CurriculumCatalog#L29`) | No DTO field type change; adds parsing rules | Additive DTO field (`List<KeyChordSpec> targetChords`) keeping `targetKeys` populated |
| **React Keyboard Compatibility** | Broken (`#L156-L159`) unless UI duplicates layout lookup | Still needs separate symbol-to-base-key map for `! " ?` | Direct `1:1` lookup (highlights exact key ID + exact L/R `Shift` key + finger labels) |
| **Backward Compatibility** | Existing callers unchanged | Minor string migration (`"Shift"` -> L/R) | **100% compatible** if `targetKeys` projection is retained |
| **Validation Complexity** | Low (non-empty check only) | Medium (magic string conventions) | Deterministic enum & layout table validation in `CurriculumRegistry` |
| **Testability** | Poor | Moderate | High (property assertions for `targetHand !== modifierHand` per chord) |
| **Multi-Layout Extensibility** | None | Fragile (assumes US-ANSI char-to-Shift pairing) | **High:** Parameterized by `layoutId` (e.g., `"en-US-ANSI-65"` vs `"en-GB-ISO"`) |

#### Cross-Layout Verification Warning *(Non-US-ANSI Assumption Avoided)*
- **Verified US-ANSI (`VirtualKeyboard.tsx#L17-L93`):** `"` sits on `'` (`R-Pinky`, needs **`Left Shift`**); `?` sits on `/` (`R-Pinky`, **`Left Shift`**); `!` on `1` (`L-Pinky`, **`Right Shift`**); `#` on `3` (`L-Middle`, **`Right Shift`**); `>` on `.` (`R-Ring`, **`Left Shift`**).
- **Contrasting ISO/European Layouts:** On UK-ISO, `"` shifts `2` (`L-Ring`, requiring **`Right Shift`** — opposite hand from US-ANSI!), `@` shifts `'` (`R-Pinky`), `#` is unshifted near `Enter`, and `\` sits next to `Left Shift`. On French AZERTY, digits `0–9` require `Shift` while punctuation stays unshifted. Therefore, canonical chord definitions **must explicitly bind to `layoutId: "en-US-ANSI-65"`** rather than assuming universal physical keys across OS keyboard layouts.

---

### 4.2 Decision Area 2 (`M4-PO-02`): Five-Stage Lesson Structure & XP Duration

- **Source Evidence:**
  - [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L16-L23): Defines `Stage 1` (Key Isolation) -> `Stage 2` (Bigrams/Trigrams) -> `Stage 3` (Word Families) -> `Stage 4` (Short Phrases + `>15%` per-char remediation `#L157`) -> `Stage 5` (`60s` Flow / `>=95%` check).
  - [`CURRICULUM_ROADMAP_SPECIFICATION.md#L189-L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L189-L196): Enumerates 5 distinct stages per lesson (`MOD4_LES25`–`32`).
  - [`CurriculumCatalog.java#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) & [`LessonDetailResponse.java#L6-L33`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L6-L33): Single `String practiceText` only; no stage array.

#### Option Comparison

| Criterion | Option A: Retain Single `practiceText` | Option B: Pure 5-Stage Schema (`stages[]` replaces `practiceText`) | Option C: Hybrid Structure (**Recommended**) |
|---|---|---|---|
| **JSON Complexity** | Lowest (`1` string) | Clean array of `5` stages | Moderate (`stages[1..5]` added; `practiceText` preserved or derived) |
| **Java Domain Model** | Unchanged | Breaks `LessonDefinition.practiceText()` signature & tests | Additive `List<StageDefinition> stages` on `LessonDefinition` & `LessonDetailResponse` |
| **`CurriculumCatalog` & `CurriculumRegistry`** | No schema change (but cannot prevent `LES25–32` single-sentence drift) | Rewrite loader & all `CurriculumRegistryTest` callers | Additive validation (`stages.size() == 5` when present; validates per-stage keys/text) |
| **`LearningService` Implications** | Must pad `practiceText` `>= 200–250` chars or fail `30s` XP gate | Requires either client aggregation or per-stage submission | Unchanged per-lesson submission (`POST /lessons/{id}/complete` sums total active seconds across all 5 stages -> `>= 60s–300s`) |
| **API Contract (`API_CONTRACT.md#L569-L578`)** | Unchanged | Breaking change to `GET /lessons/{id}` & completion | Backward-compatible additive `stages` field in `GET /learning/lessons/{lessonId}`; `POST .../complete` stays `1:1` per completed lesson (`API_CONTRACT.md#L966`) |
| **SQLite Persistence (`V3`)** | No migration | No migration *only if* submitted on Stage 5; else V5 DDL needed | **Zero Flyway migration** (`learning_progress` & `lesson_attempts` remain lesson-scoped per `API_CONTRACT.md#L966`) |
| **Existing Compatibility & Tests** | Fails D5 5-stage UX/HUD specs (`SCR-303`) | Breaks existing DTO assertions | Existing Step 1 tests pass cleanly (`practiceText` kept non-blank); adds new `stages` tests |

#### Independent XP Duration Investigation (`M4-F09`)

1. **Exact Frontend & Backend Formula Verification:**
   - **Spaces & Punctuation Count:** In [`useTypingEngineStore.ts#L117,L193-L202,L277`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L117), **every character in `targetText`** — including spaces (`' '`), punctuation, digits, and shifted symbols — is a `PRINTABLE` `CharacterNode` (`Shift` itself is `MODIFIER` at [`keystrokeClassifier.ts#L16-L100`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L16-L100) and contributes `0` strokes).
   - **WPM Calculation ([`metricCalculator.ts#L39-L67`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L39-L67)):**
     $$\text{GrossWPM} = \text{round}_1\!\left(\frac{\text{totalStrokes} / 5.0}{\text{elapsedSeconds} / 60.0}\right), \qquad \text{NetWPM} = \text{round}_1\!\left(\max\!\left(0,\frac{(\text{totalStrokes} / 5.0) - E_{\text{uncorrected}}}{\text{elapsedSeconds} / 60.0}\right)\right)$$
   - **XP vs. Conventional WPM Difference:** While `Net WPM` uses `rawCharacters` (`totalStrokes`) minus `uncorrectedErrors`, [`LearningService.java#L289-L295`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L295) and [`GamificationService.java#L68-L80`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L68-L80) compute XP strictly from **`correctCharacters / 5.0`** and **actual elapsed `durationSeconds`** (never inferred from `targetWpm`!).
   - **Exact Quality Gate (`LearningService.java#L52-L53,L289-L298`):**
     $$\text{qualityGateMet} \iff (\text{durationSeconds} \ge 30.0) \land \left(\frac{\text{correctCharacters}}{5.0} \ge 20.0\right)$$
     *(Milestone bonuses `+25`, `+15`, `+150` still pay out if passed; `LEARNING_BASE_XP` drops to `0` when `qualityGateMet == false` — confirmed in [`LearningServiceTest.java#L171-L178`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java#L171-L178)).*
   - **Actual Reported 30s Threshold Verified:** **YES (`30.0` seconds).**
   - **Comparison Across Existing Module 4 Passages (`100%` clean typing where `rawCharacters = correctCharacters = length`):**

| Lesson | Length (`ch` / `words`) | Time @ `40 WPM` (Gate) | Time @ `50 WPM` (Gate / Base XP) | Time @ `60 WPM` (Gate / Base XP) | Max Clean WPM Keeping `>=30.0s` |
|---|---|---|---|---|---|
| `MOD4_LES25` | `132` / `26.4` | `39.60s` (**Pass**) | `31.68s` (**Pass** / `8 XP`) | `26.40s` (**FAIL** / `0 XP` vs `7` raw) | `52.80 WPM` |
| `MOD4_LES26` | `132` / `26.4` | `39.60s` (**Pass**) | `31.68s` (**Pass** / `8 XP`) | `26.40s` (**FAIL** / `0 XP` vs `7` raw) | `52.80 WPM` |
| `MOD4_LES27` | `127` / `25.4` | `38.10s` (**Pass**) | `30.48s` (**Pass** / `8 XP`) | `25.40s` (**FAIL** / `0 XP` vs `7` raw) | `50.80 WPM` |
| `MOD4_LES28` | `132` / `26.4` | `39.60s` (**Pass**) | `31.68s` (**Pass** / `8 XP`) | `26.40s` (**FAIL** / `0 XP` vs `7` raw) | `52.80 WPM` |
| **`MOD4_LES29`** | **`121` / `24.2`** | `36.30s` (**Pass**) | **`29.04s` (FAIL / `0 XP` vs `7` raw)** | **`24.20s` (FAIL / `0 XP` vs `7` raw)** | **`48.40 WPM`** |
| `MOD4_LES30` | `126` / `25.2` | `37.80s` (**Pass**) | `30.24s` (**Pass** / `8 XP`) | `25.20s` (**FAIL** / `0 XP` vs `7` raw) | `50.40 WPM` |
| `MOD4_LES31` | `180` / `36.0` | `54.00s` (**Pass**) | `43.20s` (**Pass** / `11 XP`) | `36.00s` (**Pass** / `10 XP`) | `72.00 WPM` |
| `MOD4_LES32` | `165` / `33.0` | `49.50s` (**Pass**) | `39.60s` (**Pass** / `10 XP`) | `33.00s` (**Pass** / `10 XP`) | `66.00 WPM` |

- **Additional Verified `95%` Net-WPM Edge Case:** Under `NetWPM = ((N/5) - E_uncorrected) / minutes`, achieving `50.0 Net WPM` with `5%` uncorrected errors requires an even faster stroke rate, reducing single-pass completion time to `21.84s` (`LES29`), `23.04s` (`LES30`), `23.28s` (`LES25–28`), and `30.00s` (`LES32`).
- **Justification of `200–250` Characters (if single-pass retained):** Required minimum characters for `durationSeconds >= 30.0` follow $N_{\min} = \text{WPM} \times 5 / 2$:
  - `50 WPM` -> `>= 125` ch | `60 WPM` -> `>= 150` ch | `80 WPM` -> `>= 200` ch | `100 WPM` -> `>= 250` ch.
  - Thus `200–250` chars cleanly protects learners typing up to `80–100 WPM` in a single-pass session, **whereas Hybrid Option C (`5` stages totaling `60s–300s`) makes single-stage padding unnecessary**.

---

### 4.3 Decision Area 3 (`M4-PO-03`): Keyboard Coverage & Untaught Symbols

- **Source Verification of Physical 65% Layout vs. "47 Keys":**
  - [`TYPING_COMPONENTS.md#L15-L19`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L15-L19) and [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) define `46` dedicated printable keys across rows 1–4 (`12` + `13` + `11` + `10`, because `Esc` replaces top-left `` ` ``/`~`) + `1` `Spacebar` = `47` printable keys (`46` on rows 1–4 vs. `47` on standard TKL/104-key ANSI).
  - [`CURRICULUM_ROADMAP_SPECIFICATION.md#L195`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L195) labels Lesson 31 `Full 47 Keys`, and [`LEARNING_MODE_UX_SPECIFICATION.md#L16`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md#L16) cites *"all 47 primary typing keys"*.

| Criterion | Option A: Strict 47-Key Scope (incl. `` ` `` & `\`) | Option B: Full 94-Char ANSI Shifted+Unshifted Scope | Option C: Core 65% + Mod 4 Shifted Symbols; Dev Symbols to Developer Mode (**Recommended**) |
|---|---|---|---|
| **Instructional Progression** | Preserves existing roadmap title wording | Overload in Mod 4 (`+11` extra shifted syntax chars) | Smooth cognitive load (`1–0`, prose punctuation, core math/code symbols) |
| **Curriculum Duration** | Adds `` ` `` & `\` drills to `LES29`/`LES32` | Needs extra lessons or heavily swollen Mod 4 | Preserves `4 × 8` structure (~`5 min`/lesson) |
| **Finger-Zone Coverage** | Exposes missing R-Pinky `\` and L-Pinky `` ` `` | Heavy R-Pinky overloading (`{ } | : _`) | Balanced pinky reach progression |
| **Virtual Keyboard Impact** | Requires adding Fn/split `` ` ``/`~` keycap to `65%` UI (conflicts with `Esc` slot) | Requires dual-legend keycaps (`1/!`, `` `/~ ``) + `Esc` remap | Uses existing `65%` `VirtualKeyboard.tsx` geometry with dual-legend labels (`!` above `1`, `?` above `/`, etc.); adds `\` in Mod 4 if PO includes 46th printable key, and resolves `47` = `46 + Space` vs `TKL` explicitly via PO amendment |
| **Treatment of `#` and `>`** | Must add `#` (`Shift+3`) & `>` (`Shift+.`) explicitly to `LES29`/`30` | Taught explicitly alongside `< @ $ ^ *` | Explicitly declare `#` & `>` in `MOD4_LES29`/`30` briefings **or** replace with taught symbols |

---

### 4.4 Decision Area 4 (`M4-PO-04`): Grand Capstone Completeness (`MOD4_LES32`)

- **Verified Gaps in `MOD4_LES32` (`lessons-v1.json#L574-L589`):** Declares `["Shift", "0", "9", "(", ")", "[", "]", "\"", "?"]`, yet `practiceText` (`165` ch, `39.60s` @ `50 WPM`) contains **`0` `"`**, **`0` `?`**, omits `j, k, q, x, z`, `4, 7`, `-`, `'`, `&`, `;`, `/`, and fails Roadmap [`#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196)'s `Full Keyboard` + `Stage 5: 3-Min Exam` mandate.

| Criterion | Option A: Expand Single Passage | Option B: Narrow `targetKeys` to Actual Passage | Option C: Multi-Stage Structured Capstone Exam (**Recommended**) |
|---|---|---|---|
| **Instructional Completeness** | Awkward forced single sentence (`~250–350` ch) | Honest metadata, **but invalidates `Full Keyboard` claim** | **Complete:** Stage 1 Alphanumeric, Stage 2 Prose/Quotes, Stage 3 Code/Math Symbols, Stage 4 Capitals (`L & R Shift`), Stage 5 Timed Flow Exam |
| **Duration & XP Eligibility** | `>= 60s` if `>= 250–300` ch | `39.6s` (`< 30s` at `>66 WPM`) | **`~180–240s` total (`6x` above `30s` XP gate)** |
| **Assessment Validity** | Moderate (high symbol density per word) | Weak (never tests `"`, `?`, `-`, `'`, `&`, `4`, `7`, `z`) | High real-world validity + aligns with `SCR-304` capstone assessment |
| **Five-Stage Compatibility** | Poor (`1` flat blob) | Poor | **Native fit** with `M4-PO-02` Option C |

---

### 4.5 Decision Area 5 (`M4-PO-05`): Target-Key Grammar & Normalization

- **Rules Recommended for Canonical Curriculum Grammar:**
  1. **Separate Physical Base Key Identity from Output Character (`M4-PO-01` Option C):** Never overload `"A"` to mean either lowercase `a` key or shifted uppercase `A`.
  2. **Alphabet & Shifted Symbols:**
     - Lowercase letter target (`"a"`, `"z"`) -> `keyId: "a"`, `outputChar: "a"`, `modifier: "NONE"` (or full `a–z` listed explicitly as `["a".."z"]` like [`MOD3_LES22`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json), **never** cryptic 2-item shorthand `["a","z"]`!).
     - Uppercase / Shifted target (`"A"`, `"?"`, `"\""`, `"!"`) -> explicitly specifies `physicalKey` (`"a"`, `"/"`, `"'"`, `"1"`), `outputChar`, `modifier` (`"RIGHT_SHIFT"` / `"LEFT_SHIFT"`), and finger pair.
  3. **Modifiers & Special Keys:** Standardize modifier IDs as `"LEFT_SHIFT"`, `"RIGHT_SHIFT"`, `"SPACE"` (`" "` legacy compatibility) — never mixed `"Shift"` strings.
  4. **Valid vs. Invalid Examples:**
     - *Valid:* `{"keyId": "/", "outputChar": "?", "modifier": "LEFT_SHIFT", "targetFinger": "rp", "modifierFinger": "lp"}`
     - *Invalid:* `["Shift", "A", "Z"]` (case-ambiguous letters + unhand-assigned `"Shift"`, plus `Z` missing from `practiceText`); `["a", "z"]` intending full alphabet `a–z`.
  5. **Proposed `CurriculumRegistry` Validation Rules (No Schema Break Required for String Lint, Extended Under `M4-PO-02`):**
     - Reject duplicate target entries in `targetKeys` / `targetChords`.
     - Assert every non-modifier `outputChar` declared in `targetChords` / `targetKeys` appears `>= 1` time in `practiceText` (or cumulative `stages[].practiceText`).
     - Assert every shifted character in `practiceText` resolves in the declared layout map (`en-US-ANSI-65`) and obeys `targetHand != modifierHand`.
     - Assert every newly introduced symbol/character (not taught in prerequisite lessons `1..N-1`) is explicitly declared in the current lesson's targets (blocking cold untaught injections like `#` and `>` in `MOD4_LES30`).

---

## 5. Proposed JSON Structures *(ILLUSTRATIVE ONLY — NO JSON EDITS MADE)*

The following examples illustrate **Option C (`M4-PO-01` + `M4-PO-02` + `M4-PO-05`)** under `"layoutId": "en-US-ANSI-65"`, showing physical key vs. resulting output character and exact opposite-hand Shift finger pairs:

### 5.1 Canonical `targetChords` Examples (Uppercase + `? ! " # > ( + & %`)

```json
{
  "layoutId": "en-US-ANSI-65",
  "illustrativeTargetChords": [
    { "physicalKey": "a", "outputChar": "A", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierHand": "RIGHT", "modifierFinger": "rp" },
    { "physicalKey": "z", "outputChar": "Z", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierHand": "RIGHT", "modifierFinger": "rp" },
    { "physicalKey": "j", "outputChar": "J", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "m", "outputChar": "M", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "/", "outputChar": "?", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "1", "outputChar": "!", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierHand": "RIGHT", "modifierFinger": "rp" },
    { "physicalKey": "'", "outputChar": "\"","modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "3", "outputChar": "#", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lm", "modifierHand": "RIGHT", "modifierFinger": "rp" },
    { "physicalKey": ".", "outputChar": ">", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rr", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "9", "outputChar": "(", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rr", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "=", "outputChar": "+", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "7", "outputChar": "&", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "ri", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "5", "outputChar": "%", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "li", "modifierHand": "RIGHT", "modifierFinger": "rp" }
  ]
}
```

### 5.2 Illustrative Hybrid Lesson Snippet (`MOD4_LES28` — Pending PO Authorization)

```json
{
  "id": "MOD4_LES28",
  "lessonNumber": 28,
  "moduleId": "MODULE_4",
  "layoutId": "en-US-ANSI-65",
  "targetKeys": ["?", "!", "-", "'", "\"", "LEFT_SHIFT", "RIGHT_SHIFT"],
  "targetChords": [
    { "physicalKey": "/", "outputChar": "?", "modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": "LEFT",  "modifierFinger": "lp" },
    { "physicalKey": "1", "outputChar": "!", "modifier": "RIGHT_SHIFT", "targetHand": "LEFT",  "targetFinger": "lp", "modifierHand": "RIGHT", "modifierFinger": "rp" },
    { "physicalKey": "-", "outputChar": "-", "modifier": "NONE",        "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": null,    "modifierFinger": null },
    { "physicalKey": "'", "outputChar": "'", "modifier": "NONE",        "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": null,    "modifierFinger": null },
    { "physicalKey": "'", "outputChar": "\"","modifier": "LEFT_SHIFT",  "targetHand": "RIGHT", "targetFinger": "rp", "modifierHand": "LEFT",  "modifierFinger": "lp" }
  ],
  "practiceText": "Combined fallback or Stage 5 flow passage >= 200 chars...",
  "stages": [
    { "stageNumber": 1, "stageType": "KEY_ISOLATION", "title": "Symbol Isolation", "stageTargetChars": ["?", "!", "-", "'", "\""], "practiceText": ";; '' \"\" // ?? 11 !! ;; -- ''" },
    { "stageNumber": 2, "stageType": "BIGRAMS",       "title": "Symbol Combos",    "stageTargetChars": ["\"", "!", "?"],           "practiceText": "\"a!\" \"hi?\" isn't well-set --" },
    { "stageNumber": 3, "stageType": "WORD_FAMILIES", "title": "Punctuated Words", "stageTargetChars": ["-", "'", "\""],           "practiceText": "isn't didn't well-paced high-speed \"Stop!\"" },
    { "stageNumber": 4, "stageType": "PHRASES",       "title": "Dialogue Phrases", "stageTargetChars": ["?", "!", "\"", "'", "-"], "practiceText": "\"Hello!\" she called. \"Why not try again?\"" },
    { "stageNumber": 5, "stageType": "FLOW_CHECK",    "title": "60s Flow Check",   "stageTargetChars": ["?", "!", "-", "'", "\""], "practiceText": "Full fluency dialogue passage...", "targetDurationSeconds": 60, "minAccuracy": 95.0 }
  ]
}
```

---

## 6. XP Duration Calculations Summary

- **Authoritative Formula ([`LearningService.java#L289-L298`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298), [`GamificationService.java#L68-L80`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L68-L80)):**
  - `wordsTyped = correctCharacters / 5.0` (spaces and punctuation **included** as printable characters; `Shift` presses **excluded**).
  - `qualityGateMet = (durationSeconds >= 30.0) && (wordsTyped >= 20.0)` using **actual elapsed time**.
  - `BaseXP = roundHalfUp((correctCharacters / 5.0) * 0.2) + roundHalfUp((durationSeconds / 60.0) * 5.0)`.
- **Observed Module Baseline Comparison (Clean 100% Typing):**
  - Module 1 (`20 WPM`): `108–123` ch -> **`64.80s–73.80s`** (`>= 30s` up to `43.2 WPM`).
  - Module 2 (`30 WPM`): `118–124` ch -> **`47.20s–49.60s`** (`>= 30s` up to `47.2 WPM`).
  - Module 3 (`40 WPM`): `122–138` ch -> **`36.60s–41.40s`** (`>= 30s` up to `48.8 WPM`).
  - Module 4 (`50 WPM`): `121–180` ch -> **`29.04s–43.20s`** (`MOD4_LES29` already `<30s` at `50 WPM`; `LES25–30` fail at `60 WPM`).

---

## 7. Keyboard Coverage Inventory (All `32` Lessons vs. 65% / Full US-ANSI)

Verified via full-catalog inspection of [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) and [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93):

1. **Alphabet (`26` letters):**
   - Lowercase `a–z`: **All 26** targeted & practiced in Modules 1–3 (`MOD1_LES01`–`MOD3_LES24`).
   - Uppercase `A–Z`: **16** practiced in Module 4 (`A B C F H I L M N O P Q R S T W`); **10 NEVER practiced uppercase (`D E G J K U V X Y Z`)**, including `J` and `Z` declared in `MOD4_LES25.targetKeys`.
2. **Digits (`0–9`):** All 10 targeted & practiced (`1–5` in `LES26`; `6–0` in `LES27`; `0–9` in `LES30`).
3. **Spacebar & Non-Alpha Base Keys (`21` on Full ANSI / `20` on 65% ANSI without `` ` ``):**
   - **Targeted & Practiced (`18` + `Space`):** `Space` (`LES04`), `;` (`LES03/23/31`), `,` (`LES18/23/24/31`), `.` (`LES19/23/24/31`), `/` (`LES21/23/24`), `-` (`LES28`), `'` (`LES28`), `=` (`LES29`), `[` (`LES29/32`), `]` (`LES29/32`), plus shifted digits/bases via `1–0` (`! % & ( )`), `'` (`"`), `/` (`?`), `=` (`+`). Note **base `/` (`MOD3`) and `'`/`-`/`=` (`MOD4`) are missing from [`TYPING_COMPONENTS.md#L52-L63`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L52-L63) or only partially listed (`/` omitted at `#L59-L61`)**.
   - **NEVER Targeted or Practiced (`2` base keys):**
     - **`` ` `` (`~`)** — **Not even present on the 65% keyboard layout** in `VirtualKeyboard.tsx#L20` / `TYPING_COMPONENTS.md#L15` (`Esc` occupies that slot).
     - **`\` (`|`)** — **Present on `VirtualKeyboard.tsx#L50` (`rp`) and `TYPING_COMPONENTS.md#L16`**, yet **0 occurrences in all 32 lessons** and omitted from `TYPING_COMPONENTS.md#L59-L61`.
4. **US-ANSI Shifted Symbols (`21` total):**
   - **Taught & Declared (`8`):** `!` (`LES28`), `?` (`LES28/32`), `"` (`LES28/31/32`), `(` (`LES29/32`), `)` (`LES29/32`), `+` (`LES29`), `&` (`LES29`), `%` (`LES30`).
   - **Practiced Cold WITHOUT Any `targetKeys` Declaration (`2`):** **`#`** (`L-Middle + R-Shift`, `LES30` only) and **`>`** (`R-Ring + L-Shift`, `LES30` only).
   - **NEVER Targeted or Practiced (`11`):** `~` (no dedicated 65% key), `@`, `$`, `^`, `*`, `_`, `{`, `}`, `|`, `:`, `<`.
5. **Every Symbol Lacking Validated Instructional Mapping in `TYPING_COMPONENTS.md#L52-L63`:**
   `Left Shift`, `` ` ``, `~`, `\`, `|`, `/`, `?`, `!`, `@`, `#`, `$`, `%`, `^`, `&`, `*`, `(`, `)`, `_`, `+`, `{`, `}`, `:`, `"`, `<`, `>`.

---

## 8. Cross-Cutting Architecture Impact Assessment

Evaluating recommendations under modular-monolith boundaries ([`ARCHITECTURE.md`](file:///d:/Windows%20app/Typing%20Trainer/ARCHITECTURE.md), `PO-253-02`):

| Component | Impact Assessment (`M4-PO-01`..`05`) | Dependencies / Compatibility Notes |
|---|---|---|
| [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) | Fix `MOD4_LES25`–`32` content/targets; add `"layoutId"`, structured `targetChords[]`, and hybrid `stages[1..5]` (`Option C`) | Bump `catalogVersion` cleanly (e.g. `"1.1.0"` or pre-release `1.0.1` per PO); preserve all `MOD1_LES01`–`MOD4_LES32` IDs |
| [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java) | Add `KeyChordSpec` & `StageDefinition` Java records on `LessonDefinition` | Keep existing record accessors or add defaults so tests stay compatible |
| [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java) | Add semantic checks: valid finger/Shift enums, `targetHand != modifierHand`, every target key practiced, no untaught symbol leakage | Runs deterministically once at Spring startup; zero runtime overhead |
| [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java) | Keep per-lesson submission (`POST .../complete`); update `LessonDetailResponse` to pass `targetChords` & `stages` | `QUALITY_GATE_MIN_SECONDS = 30.0` remains untouched; 5-stage drill duration naturally exceeds `60s` |
| [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java) | **Zero changes required** (`calculateBaseXp`, multipliers, diminishing returns, `reward_event_id` ledger untouched) | Preserves XP formula parity with D3/D5 |
| [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx) | Add dual-legend labels (`!`/`1`, `?`/`/`, etc.), shift-layer lookup resolver, dual active highlight (base key + opposite-hand `Shift`), `F`/`J` ridges, D2 5-color `FINGER_TINTS` (`PO-253-02-D04`) | Keep `activeChar` prop backward-compatible for `SCR-202` Typing Test (`PO-253-02` no new npm deps) |
| **React State (`useLearningStore` planned Step 2)** | Track transient stage index (`1..5`), per-stage errors (`>15%` remediation check at Stage 4 per `SCR-303`), cumulative active clock across stages | Keystroke loop stays `100%` local in Zustand (`useTypingEngineStore.ts`); 1 REST POST at Stage 5 completion |
| **API Contracts ([`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md))** | Additive fields on `GET /api/v1/learning/lessons/{lessonId}` (`targetChords`, `stages`, `layoutId`); `POST .../complete` & `GET /progress` unchanged | Backward-compatible additive JSON extension |
| **SQLite (`V3`)** | **Zero Flyway migration required** under `Option C` (lesson IDs remain immutable; stage state is transient within active session before final attempt row) | Preserves V1–V4 data & `V3` constraints |
| **Tests** | Add `CurriculumRegistryTest` semantic lint tests, `starRating`/Shift chord resolver Vitest tests, `VirtualKeyboard` shifted-symbol tests, `MOD4` `Stage 1–5` E2E | Preserves existing backend/frontend test suites with zero relaxed assertions |

### Recommended Implementation Dependency Order *(After PO Sign-Off)*
`1. PO Decision Approval (M4-PO-01..05)` -> `2. D2/D5 Documentation & Typo Sync` -> `3. lessons-v1.json + CurriculumCatalog/Registry + BE Tests` -> `4. VirtualKeyboard.tsx Shift/5-Color Upgrade + Step 2 Learning Store` -> `5. Step 3/4 SCR-301..304 UI + E2E`.

---

## 9. Proposed Remediation Roadmap *(Not Started — Awaiting Authorization)*

### 9.1 Curriculum Data Corrections
- **Findings Addressed:** `M4-F02`, `M4-F03`, `M4-F04`, `M4-F05`, `M4-F06`, `M4-F07`, `M4-F10`
- **Affected Files:** `backend/src/main/resources/curriculum/lessons-v1.json`
- **Proposed Changes:** Rewrite/expand `MOD4_LES25` (`Fa Ja`, `Z`, `J`, `L&R Shift`), `MOD4_LES28` (add L/R Shift chord data), `MOD4_LES29` (add `L-Shift` chords), `MOD4_LES30` (explicitly introduce/declare `#` & `>` or remove, add `Shift, !, -, =`), `MOD4_LES31` (include `z`, `;`, `"`, `L-Shift`, explicit `a–z` or stage keys), `MOD4_LES32` (multi-stage capstone covering `"`, `?`, all taught symbols/letters).
- **Dependencies:** `M4-PO-01`–`05` PO approval. | **DB Migration:** None. | **API Impact:** Additive metadata only.
- **Required Tests:** Updated `CurriculumRegistryTest` verifying every target practiced, valid Shift pairs, and zero cold untaught chars.
- **Acceptance Criteria:** `0` declared targets with `0` strokes; `0` undeclared cold symbols; all 8 Module 4 lessons achieve `>=30.0s` across full drill.
- **Risks & Complexity:** Medium complexity; Risk: accidentally shifting difficulty too sharply in `MOD4_LES29`/`30` if too many symbols pile into one sentence (mitigated by 5-stage progressive stages).

### 9.2 Shift & Keyboard Mapping
- **Findings Addressed:** `M4-F01`, `M4-F11`
- **Affected Files:** `design/D2-design-system/TYPING_COMPONENTS.md`, `desktop/src/features/typing-test/components/VirtualKeyboard.tsx`, planned `desktop/src/features/learning-mode/` keyboard chord helper
- **Proposed Changes:** Add `Left Shift` (`lp`), `/`, `\`, `` ` `` & shifted ANSI table to D2 docs; add pure TypeScript `resolveKeyChord(char, layoutId)` mapping any shifted char to `(baseKey, targetFinger, oppositeShiftKey, shiftFinger)`; align `VirtualKeyboard.tsx` `FINGER_TINTS` to `PO-253-02-D04` 5-color tokens (`Mint/Cream/Rose/Lavender/Slate`), dual labels, and homing bars.
- **Dependencies:** `M4-PO-01`, `M4-PO-03`. | **DB Migration:** None. | **API Impact:** None.
- **Required Tests:** Unit tests verifying all `26` uppercase `A–Z` and `21` shifted symbols resolve `targetHand !== modifierHand` (never highlighting `R-Pinky Shift` on right-hand keys).
- **Acceptance Criteria:** Every Module 4 character highlights both physical key and opposite-hand `Shift` with accessible non-color finger labels (`[L-Pinky Shift] + [R-Pinky /]`); `SCR-202` regression green.
- **Risks & Complexity:** Low–Medium complexity; Risk: breaking `SCR-202` Typing Test keyboard styling (mitigated via optional props + existing snapshot/component tests).

### 9.3 Five-Stage Data Model
- **Findings Addressed:** `M4-F08`, `M4-F09`
- **Affected Files:** `lessons-v1.json`, `CurriculumCatalog.java`, `LessonDetailResponse.java`, planned `useLearningStore.ts`
- **Proposed Changes:** Add `stages[1..5]` structure to lessons (preserving `practiceText` fallback for compatibility), accumulate active clock/metrics locally across Stages `1–5` (plus Stage 4 `>15%` remediation loop if triggered), submit 1 atomic completion to `POST /learning/lessons/{id}/complete`.
- **Dependencies:** `M4-PO-02`, `M4-PO-04`. | **DB Migration:** None (`V3` stores completed lessons). | **API Impact:** Backward-compatible additive `stages` array in `LessonDetailResponse`.
- **Required Tests:** Deserialization + ordering (`1..5`) unit tests; Zustand multi-stage state continuity test verifying timer & error accounting across stage advances.
- **Acceptance Criteria:** `SCR-303` displays `Stage 1/5`–`5/5`, per-stage key focus, and Stage 5 `>=60s` evaluation clearing `30.0s` XP gate cleanly.
- **Risks & Complexity:** Medium–High complexity (authoring `160` stages if expanded to all `32` lessons, or prioritizing Module 4 + progressive backfill for Modules 1–3).

### 9.4 Backend Changes
- **Findings Addressed:** `M4-F01`, `M4-F08`, `M4-F10`, `M4-F13`
- **Affected Files:** `CurriculumCatalog.java`, `CurriculumRegistry.java`, `LessonDetailResponse.java`, `LearningService.java`
- **Proposed Changes:** Deserialize `targetChords`/`stages`; enforce startup semantic catalog validation (no duplicate targets, every target practiced, valid Shift parity, explicit prior-key checks); surface fields cleanly in `LessonDetailResponse` without changing `evaluateStars` or `GamificationService`.
- **Dependencies:** `9.1`, `9.3`. | **DB Migration:** None. | **API Impact:** Additive DTO fields documented in `API_CONTRACT.md`.
- **Required Tests:** `CurriculumRegistryTest` negative fixture tests (reject missing target char, reject same-hand Shift, reject untaught symbol); `LearningServiceTest` & MockMvc regression.
- **Acceptance Criteria:** Invalid curriculum JSON fails fast at startup with explicit diagnostic message; `mvn test` passes 100%.
- **Risks & Complexity:** Low–Medium complexity; Risk: overly strict validator failing existing Modules 1–3 drift (`MOD1_LES06..08` missing `'j'`) unless Mod 1–3 is remediated or scoped per module version.

### 9.5 Frontend Changes
- **Findings Addressed:** `M4-F01`, `M4-F08`, `M4-F11`, `M4-F12`
- **Affected Files:** `VirtualKeyboard.tsx`, planned `desktop/src/features/learning-mode/*` (`Step 2–4`), `desktop/src/pages/LearningMode.tsx`
- **Proposed Changes:** Consume backend `stages` & `targetChords` in planned `SCR-301`–`304`; highlight multi-key briefing targets + opposite-hand `Shift` on SVG hand guide (`Option A` / `PO-253-02`); preserve `0`-network keystroke loop.
- **Dependencies:** `9.2`, `9.3`, `9.4`, and explicit Stage 2.5.3 Step 2–4 PO authorization. | **DB Migration:** None. | **API Impact:** Consumes `API_CONTRACT.md` Learning DTOs.
- **Required Tests:** Vitest chord-UI tests, RTL tests (`SCR-302` Shift chords, `SCR-303` stage transitions + `F1`/`F2`/`Esc`), Playwright SQLite E2E.
- **Acceptance Criteria:** `0` lint/typecheck errors; Shift chords + 5-color zones visually verified in Midnight Slate & Daylight Studio.
- **Risks & Complexity:** Medium complexity; Risk: `F1`/`F2` shortcuts vs `Shift` character input conflicts (already mitigated by non-printable `F1`/`F2` specification).

### 9.6 Documentation Updates
- **Findings Addressed:** `M4-F01`, `M4-F05`, `M4-F09`, `M4-F11`, `M4-F12`
- **Affected Files:** `TYPING_COMPONENTS.md`, `CURRICULUM_ROADMAP_SPECIFICATION.md`, `API_CONTRACT.md`
- **Proposed Changes:** Correct `TYPING_COMPONENTS.md#L52-L63` finger table + shifted ANSI map; fix `CURRICULUM_ROADMAP_SPECIFICATION.md#L190` (`1984` error in L26) & clarify 47-key vs 65% scope per PO decision; document additive `LessonDetailResponse` DTO fields in `API_CONTRACT.md`.
- **Dependencies:** `M4-PO-01`–`05`. | **DB Migration:** None. | **API Impact:** Spec alignment only.
- **Required Tests:** Doc link & contract cross-check. | **Acceptance Criteria:** Zero contradictions between D2, D5, `API_CONTRACT.md`, and `lessons-v1.json`. | **Risks & Complexity:** Low.

### 9.7 Verification & Regression Testing
- **Findings Addressed:** `All` (`M4-F01`–`M4-F13`)
- **Affected Files:** `CurriculumRegistryTest.java`, `LearningServiceTest.java`, `LearningControllerTest.java`, planned frontend unit/RTL/E2E suites
- **Proposed Changes:** Parameterized tests over all 32 lessons verifying key coverage, opposite-hand Shift chords, 5-stage duration `>= 30s`, capstone `>= 95% & >= 50 WPM` gating, and real SQLite V2->V3->end-to-end persistence.
- **Dependencies:** Sections `9.1–9.6`. | **DB Migration:** Verify V1–V4 clean & upgrade paths untouched.
- **Required Tests & Acceptance Criteria:** All existing (`98` BE / `275+` FE baseline) plus new Module 4 integrity & UI tests pass with zero skipped or relaxed assertions. | **Complexity:** Low–Medium.

---

## 10. Acceptance Criteria for Future Authorized Remediation

1. Every non-modifier character in `targetKeys` / `targetChords` of `MOD4_LES25`–`MOD4_LES32` appears at least once (recommended `>= 3–5` occurrences across isolation/drills) inside that lesson's practiced content.
2. Every shifted letter (`A–Z`) and shifted symbol (`!`, `?`, `"`, `#`, `%`, `&`, `(`, `)`, `+`, `>`, etc.) resolves deterministically under the declared `layoutId` (`en-US-ANSI-65`) to exact `(physicalBaseKey, baseFinger, oppositeShiftKey, oppositePinkyFinger)` with **zero** same-hand Shift violations.
3. No character never introduced in lessons `1..N-1` appears in lesson `N` unless explicitly declared as a target key in lesson `N`.
4. Completing any Module 4 lesson cleanly at `40`, `50`, `60`, or `75 WPM` clears `LearningService.QUALITY_GATE_MIN_SECONDS >= 30.0` and `wordsTyped >= 20.0` (either via `stages[1..5]` multi-stage accumulation or `>= 200–250`-char passages).
5. `VirtualKeyboard.tsx` preserves existing `SCR-202` functionality while supporting `PO-253-02-D04` 5-color finger zones and `PO-253-02-D05` opposite-hand `Shift` chord highlighting.
6. All Module 1–4 progression IDs (`MOD1_LES01`–`MOD4_LES32`), thresholds (`20/30/40/50 WPM`, `90/95/98%`), `GamificationService` XP formulas, and `V3` Flyway schema remain unbroken.

---

## 11. Risks & Unresolved Questions

1. **Authoring Scope Question (Modules 1–3 Historical Drift):** `M4-F13` noted minor drift in `MOD1_LES06`–`08` (missing `'j'`) and `MOD2_LES10` / `MOD3_LES17`–`19`. **Question:** If `CurriculumRegistry` enforces strict semantic target-in-text validation globally (`M4-PO-05`), should Modules 1–3 prompts also receive a separate clean-up pass or be grandfathered/fixed together?
2. **Five-Stage Authoring Effort vs. Scope Timing:** Implementing `stages[1..5]` across all `32` lessons requires authoring/splitting `160` stages (`32 × 5`), whereas scoping `stages[1..5]` initially or using Hybrid fallback lets Modules 1–3 transition progressively.
3. **Physical 65% `` ` ``/`~` Paradox:** `VirtualKeyboard.tsx#L20` has `Esc` in Row 1 Col 1. Supporting backtick/tilde in Learning Mode (`M4-PO-03`) either requires an `Esc`/`~` split keycap / `Fn` indicator or formal PO exclusion of `` ` ``/`~` from the 65% Core touch-typing curriculum.
4. **Windows Non-US Keyboard Layouts:** Windows desktop users running `en-GB` (UK-ISO), `de-DE`, or `fr-FR` physical keyboards cannot share US-ANSI physical symbol positions (`"`, `#`, `\`, `>`). Future layout detection must remain decoupled from US-ANSI chord literals.

---

## 12. Final Recommendations & Preserved Governance Baseline

### Governance Status Verification

| Item | Required status |
|---|---|
| REV-01 | ACCEPTED WITH NON-BLOCKING OBSERVATIONS |
| REV-02 | ACCEPTED WITH NON-BLOCKING OBSERVATIONS |
| PO-253-02 | APPROVED FOR DESIGN AND TECHNICAL PLANNING |
| Module 4 integrity audit | COMPLETED, FINDINGS DOCUMENTED |
| REV-03 | NOT AUTHORIZED |
| Stage 2.5.3 Step 1 | NOT ACCEPTED |
| Stage 2.5.3 Step 2 | NOT AUTHORIZED |
| Stage 2.5.3 Steps 3–4 | NOT AUTHORIZED |

### Summary of Recommended PO Approvals

1. **Approve `M4-PO-01` Option C:** Adopt structured opposite-hand Shift + base-key chord metadata bound to `en-US-ANSI-65` (with backward-compatible flat target summary).
2. **Approve `M4-PO-02` Option C:** Adopt Hybrid `stages[1..5]` representation preserving lesson-level API/SQLite compatibility while fixing `MOD4_LES29`–`30` `30s` XP gate exposure naturally.
3. **Approve `M4-PO-03` Option C:** Define the canonical 65% ANSI core typing scope (`46` dedicated printable keys + `Spacebar` + core Module 4 shifted symbols), resolve `#`, `>`, `\`, and `` ` ``/`~` explicitly, and route pure programming symbols (`~ @ $ ^ * _ { } | : <`) to Developer Mode (`SCR-501`).
4. **Approve `M4-PO-04` Option C:** Structure Grand Capstone `MOD4_LES32` as a multi-stage assessment covering alphanumeric, prose/quotes, code/math, Shift balance, and `3-Min Exam`.
5. **Approve `M4-PO-05` Alternate 2:** Standardize target-key grammar (`keyId`, `outputChar`, `modifier`) and enforce semantic parity checks in `CurriculumRegistry` + `CurriculumRegistryTest`.

**STOPPED — Strictly read-only proposal complete. Awaiting explicit Product Owner decisions on `M4-PO-01` through `M4-PO-05` before any curriculum, specification, code, or test edits occur.**
