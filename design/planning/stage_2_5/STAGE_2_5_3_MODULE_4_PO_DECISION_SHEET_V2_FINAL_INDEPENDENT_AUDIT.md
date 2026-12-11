# Stage 2.5.3 Module 4 PO Decision Sheet V2 — Final Independent Audit
**Typing Trainer | Stage 2.5.3 Learning Mode & Touch-Typing Curriculum | Read-Only Principal Architect & Governance Review**

- **Audit Date:** `2026-11-30`
- **Role:** Independent Principal Software Architect, Technical Auditor, and Product Governance Reviewer
- **Task Scope:** Strictly **READ-ONLY** independent verification of [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md) and its three predecessor planning documents against executable Java, SQLite migrations, `lessons-v1.json`, JUnit/Spring Boot tests, React/TypeScript/Zustand/Tauri source files, and approved D2/D5/D7/API specifications.
- **Zero-Modification Guarantee:** Zero modifications made to any existing Markdown report, specification, source file, JSON curriculum file, SQL migration, test, or Git state; zero tests, builds, or migrations executed.
- **Evidentiary Labels Used:**
  - **`[Verified Fact]`**: Directly observed in repository code, SQL DDL, curriculum JSON, unit/integration tests, specifications, or deterministic Python verification.
  - **`[Technical Interpretation]`**: Deterministic architectural, serialization, or state-machine consequence derived from inspected code and contracts.
  - **`[Recommendation]`**: Auditor guidance for Product Owner clarity *(zero pre-approvals; PO holds sole authority)*.

---

## 1. Executive Assessment

[`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md) (`184` lines) is a substantial technical improvement over [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) and [`STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md): it accurately corrects the `LearningService.evaluateStars` `>= 98% < targetWpm -> 2★` branch, incorporates the D5 vs. backend `1★` Capstone `isCompleted` conflict (`M4-PO-06` Part 2), documents `/learning-mode` routing (`App.tsx#L27`), exposes `new ObjectMapper()` `FAIL_ON_UNKNOWN_PROPERTIES = true` (`CurriculumRegistryTest#L16`), documents `LEARNING_MODE_DESIGN_DECISIONS#L34` vs. `#L90`, preserves all `M4-PO-01`–`M4-PO-08` checkboxes as unapproved (`0` checked), and maintains every preserved governance gate intact.

**However, independent source verification identified `11` remaining findings (`0 BLOCKING`, `5 HIGH`, `3 MEDIUM`, `3 LOW`)**, including **new code-level and quantitative discrepancies not caught by [`STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md)**:

1. **Mod 4 Shift Count Error & Missing `A–Z` Rule (`AUD-01`, `HIGH`):** Independent Python analysis of `lessons-v1.json` shows **`73` shifted strokes (`34` R-Shift + `39` L-Shift)** across Modules 4 lessons `MOD4_LES25–32`, NOT `61` (`32 R + 29 L`) as stated in `V2#L19`; `10` uppercase letters (`D, E, G, J, K, U, V, X, Y, Z`) never appear anywhere in the 32-lesson curriculum, and `V2` does not specify whether `A–Z` capitals need 26 explicit `targetChords[]` or a composable Shift rule.
2. **Incompatible `M4-PO-03` Sub-Choice Combination (`AUD-02`, `HIGH`):** Choosing `C2 = Teach grave/tilde in Mod 4` alongside `C3 = Compact 60-key UI w/ dual Esc+Fn/~ legend` creates an unimplementable touch-typing layout unless Col 1 is dedicated to `` ` ``/`~` (moving `Esc`). Also confirmed `VirtualKeyboard.tsx` uses a **9-color palette** (`#L96-L106`) instead of D2's canonical `5` colors (`PO-253-02-D04`).
3. **Timed Stage 5 `resetSession()` Bug & Missing `M4-PO-07` Sub-Choices (`AUD-03`, `HIGH`):** Independently discovered that [`useTypingEngineStore.ts#L552-L565`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L552-L565) rebuilds `characters` from mutated `targetText` (`#L339`) rather than immutable `basePassage` (`#L126`), breaking `F5` after timed-passage auto-continuation; additionally `V2` omits PO sub-choice boxes for Pause Modal `F5`, `Ctrl+Shift+R`, and Stage 4 `>15%` remediation `F5`/telemetry.
4. **Java `null -> List.of()` Normalization Trap (`AUD-04`, `HIGH`):** Normalizing `stages == null -> List.of()` inside `LessonDefinition`'s compact constructor (`Reconciliation Report#L174`) erases the distinction between absent `"stages"` (legacy fallback) and explicit `"stages": []` (startup rejection required by `V2#L158`).
5. **Hardcoded Backend Accuracy Constants (`AUD-05`, `HIGH`):** [`LearningService.java#L49-L51,L269-L273,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) ignores JSON `passAccuracy`/`masteryAccuracy`/`threeStarAccuracy` while returning them in `LessonDetailResponse#L19-L21`, requiring explicit `CUR-VAL-12` pinning; additionally `Cap-Option A` would cause `ModuleProgressDto.completedLessons` (`#L156`) and `overallCompletionPercentage` (`#L180`) to show `100%` while the next module remains locked.

**Suitability Verdict:** `STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md` is **READY FOR PRODUCT OWNER REVIEW** *(conditionally suitable)* provided the Product Owner resolves the targeted clarifications noted in **§8** before authorizing any remediation or Step 2 implementation.

### Preserved Governance Baseline (`2026-11-30`)

| Governance Item | Preserved Authoritative Status *(Unchanged)* |
|---|---|
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`REV-03`** | **NOT AUTHORIZED** |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** |
| **`Stage 2.5.3 Step 2`** | **NOT AUTHORIZED** |
| **`Stage 2.5.3 Steps 3–4`** | **NOT AUTHORIZED** |
| **`M4-PO-01` through `M4-PO-08`** | **PENDING PO APPROVAL** |
| **`PO-253-02`** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING ONLY** |

---

## 2. Documents and Source Files Independently Inspected

| Layer | Inspected Paths & Verified Scope |
|---|---|
| **Governance & Planning (`4` primary targets + record)** | [`STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_FINAL_PO_DECISION_CONTRACT.md) (`#L1-L267`), [`STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_REVIEW_AND_DECISION_SHEET.md) (`#L1-L351`), [`STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md) (`#L1-L231`), [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md) (`#L1-L184`), [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) (`#L1-L154`) |
| **Backend Java, Migrations & Tests** | [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java) (`#L1-L641`), [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java) (`#L1-L145`), [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java) (`#L1-L38`), [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java) (`#L1-L260`), [`LessonDetailResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java) (`#L1-L33`), [`LessonCompletionRequest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java) (`#L1-L56`), [`LearningProgressResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java) (`#L1-L59`), [`KeyTelemetryDto.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java) (`#L1-L97`), [`KeyTelemetrySupport.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java) (`#L1-L100`), [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql) (`#L1-L59`), [`V4__add_session_audit_and_fingerprint.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql) (`#L1-L14`), [`CurriculumRegistryTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java) (`#L1-L124`), [`LearningServiceTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java) (`#L1-L230`), [`LearningControllerTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/controller/LearningControllerTest.java) (`#L1-L172`), [`V2ToV3MigrationAndLearningIntegrationTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java) (`#L1-L150`), and exhaustive Java reference scan (`RequestTokenFilter#L36`, `SessionFingerprintServiceTest#L18`) |
| **Curriculum JSON & API Contract** | [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json) (`#L1-L591` + deterministic Python analysis), [`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md) (`#L561-L583,L966`) |
| **D2 / D5 / D7 Specifications** | [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md) (`#L1-L100`), [`COLOR_TOKENS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md) (`#L1-L104`), [`D7_ASSET_REQUIREMENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md) (`#L1-L117`), [`CURRICULUM_ROADMAP_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md) (`#L1-L45,L140-L215`), [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md) (`#L1-L45,L90-L148`), [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md) (`#L1-L40,L120-L169`), [`LESSON_BRIEFING_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md) (`#L1-L75`), [`LEARNING_MODE_DESIGN_DECISIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md) (`#L1-L137`), [`D5_REVIEW_RESOLUTION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md) (`#L1-L120`), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md) (`#L1-L100`), [`LEARNING_MODE_UX_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md) (`#L1-L100`), [`LEARNING_MODE_STATES.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md) (`#L45-L123`), [`LEARNING_MODE_INTERACTIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md) (`#L35-L90`), plus D5 `F5`/`95%` regex scan |
| **Frontend & Tauri Desktop** | [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx) (`#L1-L182`), [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx) (`#L1-L112`), [`DeveloperMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx) (`#L1-L80`), [`AppShell.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx) (`#L1-L57`), [`AppProviders.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/app/providers/AppProviders.tsx) (`#L1-L18`), [`useKeyboardShortcuts.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts) (`#L1-L133`), [`TypingTestArena.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx) (`#L120-L260,L765-L867`), [`TypingTestResults.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx) (`#L355-L425`), [`useTypingEngineStore.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts) (`#L85-L210,L310-L375,L475-L663`), [`keystrokeClassifier.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts) (`#L1-L115`), [`metricCalculator.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts) (`#L1-L60,L140-L196`), [`TypingTestArena.test.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/__tests__/TypingTestArena.test.tsx) (`#L455-L485`), [`desktop/src-tauri/src/lib.rs`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs) (`#L1-L65`), and frontend route/type search (`App.tsx#L27`, `Sidebar#L61`, `CommandPalette#L76,L83`, `TopUtilityBar#L20`, `QuickPracticeCards#L30-L33`, `WeakKeyHeroBanner#L157`) |

---

## 3. Verification Evidence Across All 6 Mandatory Areas

### Area 1: Backend Grading & Completion Semantics (`[Verified Fact]`)
- [`LearningService.evaluateStars`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L479-L490): `PASS_ACCURACY_MIN = 90.0` (`#L49`), `CAPSTONE_ACCURACY_MIN = 95.0` (`#L50`), `THREE_STAR_ACCURACY_MIN = 98.0` (`#L51`). `>= 98.0` returns `netWpm >= targetWpm ? 3 : 2` (`#L483-L484`); `>= 95.0` returns `netWpm >= targetWpm ? 2 : 1` (`#L486-L487`); `90.0–94.99` returns `1`; `< 90.0` returns `0`.
- **Distinct State Separation in [`LearningService.completeLesson`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L268-L440):**
  - `starsEarned`: returned by `evaluateStars(...)` (`#L268`); updates `progress.bestStars` monotonically (`#L417`).
  - `capstonePassed`: `lesson.isCapstone() && starsEarned >= 2 && request.accuracy() >= 95.0 && request.netWpm() >= lesson.targetWpm()` (`#L269-L272`).
  - `isPassed`: `lesson.isCapstone() ? capstonePassed : starsEarned >= 1` (`#L273`).
  - `isCompleted` (`learning_progress.is_completed`): mutates to `true` **strictly inside `if (isPassed)` (`#L420-L425`)**, and next-lesson unlocks execute **strictly inside `if (isPassed)` (`#L430-L440`)**.
  - `+25 XP` (`LESSON_FIRST_PASS`): triggers on **`starsEarned >= 1`** (`#L341`), NOT `isPassed` — verified in `LearningServiceTest.java#L137-L147` (a `98.5%` / `19.9 WPM` `MOD1_LES08` submission yields `starsEarned = 2`, `isPassed = false`, `capstonePassed = false`, `unlockedLessonIds = []`, `moduleMasteryBonusXp = 0`, while consuming `+25` First-Pass XP once).
  - `+15 XP` (`LESSON_3STAR`): triggers on `starsEarned == 3` (`#L352`). `+150 XP` (`MODULE_MASTERY`): triggers on `lesson.isCapstone() && capstonePassed` (`#L363`).
- **Sufficiency of `M4-PO-04` and `M4-PO-06`:** Both decisions correctly reconcile the `98% < WPM -> 2★` error and expose Part 1 (`Option A/B/C`) + Part 2 (`Cap-Option A/B/C`). However, `Cap-Option A` would also conflict with `LearningService.getLearningProgress#L155-L156,L180` (`modCompleted` and `overallCompletionPercentage` rely on `progress.isCompleted()`) unless `learning_progress` separates `is_completed` from `module_mastered` (`V5` DDL or `lesson_attempts` lookup).

### Area 2: Five-Stage Structure & Serialization Compatibility (`[Verified Fact]`)
- `V3__create_learning_mode_schema.sql#L7-L59` persists per-lesson progress (`learning_progress`) and atomic lesson attempts (`lesson_attempts`) with zero per-stage checkpoint tables; `GamificationService#L68-L133` and `LearningService#L283-L298` apply the `>= 30.0s && >= 20.0 words` Base-XP gate and `1.0 / 0.5 / 0.0` daily diminishing returns per `(userId, lessonId, localPracticeDate)`.
- `CurriculumCatalog.LessonDefinition` (`#L21-L37`, `15` args) is instantiated directly only in `CurriculumRegistryTest.java#L54,L71,L90`. `LessonDetailResponse` (`#L6-L33`, `26` args) is instantiated in `LearningService#L206` and `LearningControllerTest#L58`. `LearningProgressResponse.LessonProgressSummaryDto` (`#L33-L58`, `24` args) is instantiated only in `LearningService#L120`.
- **Serialization Hazard Verified:** `CurriculumRegistryTest#L16` and `LearningServiceTest#L73` call `new ObjectMapper()` directly (`FAIL_ON_UNKNOWN_PROPERTIES = true` by default). Additionally, compact constructor null-normalization (`stages == null -> List.of()`) collides with `V2#L158`'s rule rejecting explicit `"stages": []` while accepting omitted `"stages"`.

### Area 3: Keyboard Layout, Coverage & Shift Mapping (`[Verified Fact]`)
- [`VirtualKeyboard.tsx#L17-L93`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` physical keys** (`14+14+13+12+7` — physically a `60%` matrix lacking nav/arrows, labeled `"65% Mechanical US-QWERTY"` `#L139`): **`46`** Row `1–4` printable keys (`12+13+11+10`) + `1` `Spacebar` (`finger: 't'`) = `47` unshifted printable inputs, `8` modifiers (`Control x2, Meta, Alt x2, Fn, Shift x2`), `5` non-printable controls (`Escape, Backspace, Tab, CapsLock, Enter`). Row 1 Col 1 has `Escape` (`#L20`), omitting `` ` ``/`~` (`TYPING_COMPONENTS.md#L15` matches `Escape`, whereas `D7_ASSET_REQUIREMENTS.md#L34-L40` renders `67` keys with ``[~`]`` + nav/arrows and omits `Escape`).
- `VirtualKeyboard.tsx#L70,L81` assigns `.key = 'Shift'` to both Shift keys; `#L129,L156-L159` lowercases `activeChar` so neither Shift key nor any shifted symbol lights up; `#L96-L106` uses **9 color hues** (`rose/orange/amber/emerald/blue/teal/cyan/indigo/purple`) instead of `PO-253-02-D04`'s canonical **5 colors** (`Mint`, `Cream`, `Rose`, `Lavender`, `Slate` in `COLOR_TOKENS.md#L77-L82`). `TYPING_COMPONENTS.md#L52-L64` assigns `Shift` only to `Right Pinky` and omits `Left Shift`, `/`, `\`, `Escape`, and all shifted symbols.

### Area 4: Curriculum Data Integrity (`MOD1–MOD4` & Grand Capstone) (`[Verified Fact]`)
- Deterministic Python verification over all `32` lessons (`lessons-v1.json#L46-L591`):
  - **Module 4 (`MOD4_LES25–32`):**

| Lesson | Chars / Words | Time @ `50 WPM` | `30s` Gate | Declared `targetKeys` | Missing Targets (`0` in text) | Undeclared Chars Used *(non-space)* | Actual Shift Strokes (`R` / `L`) |
|---|---|---|---|---|---|---|---|
| **`MOD4_LES25`** (`#L455`) | `132` / `26.4` | `31.68s` | Pass | `Shift, A, Z, J, M` | **`Z`, `J`** | **`B, C, H, L, O, P, Q, R, S, T, W`** | **`22`** (`15 R`, `7 L`) |
| **`MOD4_LES26`** (`#L472`) | `132` / `26.4` | `31.68s` | Pass | `1, 2, 3, 4, 5` | — | **`R, T`** | **`2`** (`2 R`, `0 L`) |
| **`MOD4_LES27`** (`#L489`) | `127` / `25.4` | `30.48s` | Pass | `6, 7, 8, 9, 0` | — | **`F`** | **`1`** (`1 R`, `0 L`) |
| **`MOD4_LES28`** (`#L506`) | `132` / `26.4` | `31.68s` | Pass | `?, !, -, ', "` | — | **`H, I, W`** *(plus `Shift` missing!)* | **`12`** (`4 R`, `8 L`) |
| **`MOD4_LES29`** (`#L523`) | `121` / `24.2` | **`29.04s`** | **FAIL (`0` XP)** | `(, ), [, ], =, +, &` | — | *(Shift missing!)* | **`14`** (`0 R`, `14 L`) |
| **`MOD4_LES30`** (`#L540`) | `126` / `25.2` | `30.24s` | Pass | `0–9, %` | — | **`#, >, B, N, O, S, T`** *(Shift missing!)* | **`12`** (`8 R`, `4 L`) |
| **`MOD4_LES31`** (`#L557`) | `180` / `36.0` | `43.20s` | Pass | `a, z, Shift, ,, ., ;, "` | **`z`, `;`, `"`** | **`T, W`** | **`2`** (`2 R`, `0 L`) |
| **`MOD4_LES32`** (`#L574`) | `165` / `33.0` | `39.60s` | Pass | `Shift, 0, 9, (, ), [, ], ", ?` | **`"`, `?`** | **`N, O`** | **`8`** (`2 R`, `6 L`) |
| **Total Mod 4** | — | — | — | — | — | — | **`73`** (`34 R`, `39 L`) |

  - **Global Coverage:** **`72` unique chars exercised in `practiceText`** (+ `2` target-only `'J'`, `'Z'` = `74`). `MOD4_LES32` omits `j, k, q, x, z`, `4, 7`, `-`, `'`, `&`, `;`, `/`, `"` (`0` in text), `?` (`0` in text), exercises **`0` left-hand uppercase letters (`M, N, O` only)**, and `10` capitals (`D, E, G, J, K, U, V, X, Y, Z`) are absent across all `32` lessons.
  - **Modules 1–3 (`MOD1_LES01–MOD3_LES24`):** All `24` lessons pass the `30s / 20w` gate (`MOD1`: `64.8s–73.8s`, `MOD2`: `47.2s–49.6s`, `MOD3`: `36.6s–41.4s`). Confirmed `'j'` missing in `MOD1_LES06–08`, premature letters in `MOD2_LES10` (`'t'`), `MOD3_LES17` (`'c','n'`), `MOD3_LES18` (`'n','x'`), `MOD3_LES19` (`'b','n'`), and `' '` delimiter in `MOD1_LES01–03` prior to `MOD1_LES04`.

### Area 5: `F5` and Keyboard Shortcut Behavior (`[Verified Fact]`)
- `lib.rs#L40` disables WebView2 native browser accelerators; `useKeyboardShortcuts.ts#L15-L23` (`AppShell.tsx#L15`, NOT `AppProviders.tsx`) suppresses browser reload for `e.key === 'F5'` and `(ctrlKey || metaKey) && !altKey && key.toLowerCase() === 'r'`.
- Verified gaps: `useKeyboardShortcuts#L18`, `TypingTestArena#L221`, and `TypingTestResults#L385` omit `!e.shiftKey` (breaking `Shift+F5` separation; `TypingTestResults#L385` also omits `!e.altKey`); `TypingTestArena#L154` skips `>10s` confirm when `engineState === 'PAUSED'`; modals (`#L771,L828`) omit `role="dialog"`; `INTERACTIONS#L62` vs. `STATES#L69` contradict on Pause Modal `F5`; `INTERACTIONS#L63` defines `Ctrl+Shift+R` as fallback Stage Restart; and `useTypingEngineStore.ts#L339,L553,L560` fails to restore original `basePassage` inside `resetSession()` after timed continuation extends `targetText`.

### Area 6: Compatibility & Validation Rules (`[Verified Fact]` + `[Technical Interpretation]`)
- `CUR-VAL-05/06/11` can be safely applied strictly to `moduleNumber >= 4` (and staged lessons) while exempting `' '` as word separator in `CUR-VAL-06`, isolating existing `MOD1–3` drift (`MOD1_LES01–03` spaces, `MOD1_LES06–08` `'j'`, `MOD2_LES10`/`MOD3_LES17–19` premature chars) behind a Phase B content patch + CI lint so Step 1 boot/tests never break and user progress IDs stay intact.

---

## 4. Independent Findings for `M4-PO-01` through `M4-PO-08`

| ID | Decision(s) | Severity | Category | Independent Audit Finding & Technical Impact |
|---|---|---|---|---|
| **`AUD-01`** | `M4-PO-01`, `M4-PO-05` | **`HIGH`** | `[Verified Fact]` + `[Technical Interpretation]` | **`V2#L19` miscounts Mod 4 Shift strokes (`61` vs `73`) & omits uppercase `A–Z` unlock rule:** Verified `73` Shift strokes (`34 R`, `39 L`), missing `LES26/27/30/31` shifts from `V2#L19`. Moreover, `10` uppercase keys (`D,E,G,J,K,U,V,X,Y,Z`) never appear in `lessons-v1.json`, and `V2` does not define whether `A–Z` requires 26 explicit chords on `MOD4_LES25` or an implicit *"Shift + previously taught lowercase alpha"* rule in `CUR-VAL-06/07`. |
| **`AUD-02`** | `M4-PO-03` | **`HIGH`** | `[Verified Fact]` + `[Technical Interpretation]` | **Mutually incompatible `M4-PO-03` Sub-Choices `C2` & `C3` + D2 5-color code gap:** `V2#L62-L63` permits selecting `C2 = Teach grave/tilde in Mod 4` simultaneously with `C3 = Compact 60-key UI w/ dual Esc+Fn/~ legend`, which cannot work as a standard typing drill without remapping Col 1 off `Esc`. Also verified `VirtualKeyboard.tsx#L96-L106` uses 9 hues instead of `PO-253-02-D04`'s 5 tokens (`COLOR_TOKENS#L77-L82`), lacks row stagger (`TYPING_COMPONENTS#L29-L32`), and `D7#L45` omits unshifted `` ` `` in its Left Pinky table. |
| **`AUD-03`** | `M4-PO-07` | **`HIGH`** | `[Verified Fact]` + `[Technical Interpretation]` | **Timed Stage 5 `resetSession()` bug & missing `M4-PO-07` PO choice boxes:** `useTypingEngineStore.ts#L553,L560` rebuilds `characters` from `targetText` instead of `basePassage`, retaining extended text after `continuationPassage` (`#L339`) on `F5`. Furthermore, `V2` highlights `Pause Modal [F5]` (`STATES#L69` vs `INTERACTIONS#L62`), `Ctrl+Shift+R` (`#L63`), and `Stage 4 >15%` remediation rules in prose (`#L136,L142`) without offering explicit PO choice boxes. |
| **`AUD-04`** | `M4-PO-08`, `M4-PO-02` | **`HIGH`** | `[Technical Interpretation]` | **`LessonDefinition` null-normalization breaks `V2#L158` (`CUR-VAL-03`) & omits `SummaryDto`/`passage` spec:** Compact-constructor `null -> List.of()` normalization (`Reconciliation Report#L174`) erases omitted `"stages"` (`null`) vs explicit `"stages": []` (`List.of()`) before `validateCatalog()` runs. `V2` also omits confirming `LessonProgressSummaryDto` (`24` args) stays unchanged and how Stage `1–5` text serializes into `LessonCompletionRequest.passage` (`<= 10,000` ch, `LearningService#L550` replay equality). |
| **`AUD-05`** | `M4-PO-06`, `M4-PO-05`, `M4-PO-04` | **`HIGH`** | `[Verified Fact]` + `[Technical Interpretation]` | **`LearningService` ignores JSON accuracy thresholds & `Cap-Option A` breaks `#L156/#L180`:** `LearningService#L49-L51,L269-L273,L479-L490` hardcodes `90/95/98`, ignoring JSON fields returned in `LessonDetailResponse#L19-L21`, so `CUR-VAL-12` must lock `passAccuracy == (isCapstone ? 95.0 : 90.0)` and `mastery/threeStar == 95/98`. Meanwhile `Cap-Option A` would cause `ModuleProgressDto.completedLessons` (`#L156`) & `overallCompletionPercentage` (`#L180`) to show `8/8 (100%)` while the module remains locked, requiring `V5` DDL / `lesson_attempts` lookup (`#L155,L621`). |
| **`AUD-06`** | `M4-PO-01` | **`MEDIUM`** | `[Verified Fact]` | **Incomplete `targetChords[]` / Spacebar key details:** Needs explicit `physicalKeyId` convention (`LeftShift`/`RightShift` vs `VirtualKeyboard.tsx#L70,L81` `.key: 'Shift'`), `modifierFinger = null` when `NONE`, and reconciliation of single-thumb `'t'` (`VirtualKeyboard#L88`) vs dual-thumb (`TYPING_COMPONENTS#L60-L63`). |
| **`AUD-07`** | `M4-PO-04`, `M4-PO-02` | **`MEDIUM`** | `[Verified Fact]` | **Grand Capstone `MOD4_LES32` capital/timer coupling:** `MOD4_LES32#L588` exercises only `3` L-Shift capitals (`M, N, O` — `0` R-Shift alpha strokes) and omits `10` capitals curriculum-wide. If PO picks `180s` or `120s` for Stage 5 (`M4-PO-04`), timed continuation (`useTypingEngineStore#L321-L348`) will trigger unless `Stage 5` runs untimed or `resetSession()`/`initializeSession()` isolation is enforced. |
| **`AUD-08`** | Cross-Decision Graph | **`MEDIUM`** | `[Verified Fact]` | **Missing Mermaid diagram edge `PO1 -> PO4` in Reconciliation Report + `PO5 -> PO4`:** `V2#L27,L87` explicitly state `M4-PO-01 -> M4-PO-04`, which was dropped in [`RECONCILIATION_REPORT.md#L190-L204`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md#L190-L204); additionally `M4-PO-05 -> M4-PO-04` (`CUR-VAL` compliance on rewritten `LES32` stages) should be recognized. |
| **`AUD-09`** | `M4-PO-03` | **`LOW`** | `[Verified Fact]` | **Unique char count wording:** `V2#L53` writes `"Across all 32 lessons (74 unique chars)"` — `72` unique chars are actually exercised in `practiceText`, plus `2` target-only symbols (`J, Z`). |
| **`AUD-10`** | Audit Trail (`D-08`) | **`LOW`** | `[Verified Fact]` | **Invalid source line `#L531` in Reconciliation Report:** [`RECONCILIATION_REPORT.md#L176`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md#L176) cites `metricCalculator.ts#L31,L531`; `metricCalculator.ts` is `196` lines (`#L30-L32` `roundToOneDecimal`), whereas `#L531` belongs to `useTypingEngineStore.ts#L531`. |
| **`AUD-11`** | `M4-PO-08` | **`LOW`** | `[Verified Fact]` | **Minor fill-in prompt omission in `V2#L165`:** `V2#L165` writes `*(Option A [1] / Option B [2] / Option C [3] + MOD1–3 UX Choice)*`, omitting a reminder for Sub-Choice 2 (`D-03 Route Alignment` `#L162`). |

**Severity Totals:** **`0` `BLOCKING`** | **`5` `HIGH`** | **`3` `MEDIUM`** | **`3` `LOW`** (**`11` Total Findings**)

---

## 5. Missing PO Choices & Unresolved Dependencies

1. **Uppercase `A–Z` Target vs. Composable Shift Policy (`M4-PO-01` / `M4-PO-05` — `AUD-01`):** PO/Architecture must specify whether `MOD4_LES25` + `LES26–32` declare every used capital in `targetChords[]` or allow `Shift + any taught lowercase alpha`.
2. **`M4-PO-03` `C2` + `C3` Compatibility Constraint (`AUD-02`):** Add explicit rule: selecting `C2: Teach grave/tilde in Mod 4` precludes keeping `Col 1` exclusively mapped to `Escape` (`C3` must place `` ` ``/`~` as primary Col 1 or expanded 65%).
3. **`M4-PO-07` Missing Sub-Choices (`AUD-03`):**
   - *Pause Modal `F5` Rule:* Allow `F5` inside Pause Modal (`STATES#L69`) vs. strict modal suppression (`INTERACTIONS#L62`, excluding `Cancel/Exit Esc`).
   - *Fallback Key Normalization:* Drop `Ctrl+Shift+R` (`INTERACTIONS#L63`, conflicting with `Shift = Lesson Restart`) in favor of `Alt+R` + toolbar button vs. keep `Ctrl+Shift+R = Stage Restart`.
   - *Stage 4 `>15%` Remediation Telemetry/Reset (`SCR-303#L157`):* Clarify whether remediation words enter cumulative lesson telemetry and whether `F5` during remediation resets remediation or Stage 4 start.
4. **Canonical `request.passage` & DTO Scope (`M4-PO-02` / `M4-PO-08` — `AUD-04`):** Specify deterministic multi-stage concatenation for `LessonCompletionRequest.passage` (`<= 10,000` chars) and confirm `LessonProgressSummaryDto` (`24` args) stays untouched.

---

## 6. Conflicting or Misleading Wording Identified in V2 & Companion Reports

- [`PO_DECISION_SHEET_V2.md#L19`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md#L19): States `61 Mod 4 shifted strokes (32 R-Shift, 29 L-Shift)` -> actual `lessons-v1.json` sum is **`73` (`34 R-Shift, 39 L-Shift`)** including `LES26/27/30/31`.
- [`PO_DECISION_SHEET_V2.md#L53`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md#L53): Calls `74` unique chars `"Across all 32 lessons"` without noting `'J'` and `'Z'` occur `0` times in `practiceText` (`72` exercised + `2` declared-only).
- [`PO_DECISION_SHEET_V2.md#L62-L63`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md#L62-L63): Sub-Choices `C2` & `C3` appear independent while *"Teach in Mod 4"* (on backtick/tilde) + *"Esc+Fn/~ Col 1"* conflict physically.
- [`PO_DECISION_SHEET_V2.md#L165`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md#L165): Omits reminding PO of `Sub-Choice 2 (D-03 Route Alignment)` (`#L162`).
- [`D01_D08_RECONCILIATION_REPORT.md#L174`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_D01_D08_RECONCILIATION_REPORT.md#L174): Compact-ctor null normalization conflicts with `#L158` (`V2`) empty-array rejection; `#L176` cites non-existent `metricCalculator.ts#L531`.

---

## 7. Authoritative Dependency Matrix

```mermaid
flowchart LR
    PO3["M4-PO-03: Layout & Symbols"] --> PO1["M4-PO-01: Shift Chords"]
    PO3 --> PO5["M4-PO-05: Grammar & CUR-VAL"]
    PO3 --> PO8["M4-PO-08: Compat & Scope"]
    PO3 --> PO4["M4-PO-04: Grand Capstone"]
    PO1 --> PO5
    PO1 --> PO8
    PO1 --> PO4
    PO5 --> PO8
    PO5 --> PO4
    PO2["M4-PO-02: 5-Stage & V3 DB"] --> PO6["M4-PO-06: Grading & isCompleted"]
    PO2 --> PO7["M4-PO-07: F5 Reset & Shortcuts"]
    PO2 --> PO8
    PO2 --> PO4
    PO6 --> PO4
    PO6 --> PO8
    PO7 --> PO4
```

| Prerequisite Decision(s) | Unblocks | Governing Coupling Rule |
|---|---|---|
| **`M4-PO-03`** *(Batch 1)* | `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, `M4-PO-04` | Locks `en-US-ANSI-65`, Col 1 (`Esc` vs `` ` ``/`~`), and Learning vs. Dev symbol boundary (`#`, `>`, `\`, `` ` ``/`~`). |
| **`M4-PO-02`** *(Batch 1)* | `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, `M4-PO-04` | Locks `stages[1..5]` + lesson-atomic `V3` persistence before grading aggregation, `F5` snapshot reset, DTO compatibility, and Capstone structure. |
| **`M4-PO-01`** *(Batch 2)* | `M4-PO-05`, `M4-PO-08`, `M4-PO-04` | Defines `KeyChordSpec` + uppercase `A–Z` rule before `CUR-VAL-07..10`, `LessonDefinition` compat, and Capstone Shift balance. |
| **`M4-PO-06`** *(Batch 2)* | `M4-PO-04`, `M4-PO-08` | Locks `90%/95%` advisory vs. gate policy and Capstone `isCompleted` semantics (`Cap-Option A/B/C`) before Capstone authoring and DTO invariants. |
| **`M4-PO-07`** *(Batch 3)* | `M4-PO-04` *(if timed Stage 5)* | Sets `F5` stage reset, `resetSession()` `basePassage` isolation, Pause Modal `F5`, and remediation telemetry rules before timed Capstone `MOD4_LES32`. |
| **`M4-PO-05`** *(Batch 3)* | `M4-PO-08`, `M4-PO-04` | Establishes `CUR-VAL-01..12` enforcement rules governing `MOD1–3` compatibility scope and `MOD4_LES32` CI validation. |

---

## 8. PO Decision Readiness Classification

### Ready for PO Consideration Directly
- **`M4-PO-02` (Five-Stage Structure, Persistence & XP):** Options `A/B/C` and `V3` trade-offs are accurate (`AUD-04` passage concatenation & `null` handling only affect Step 2 implementation spec).
- **`M4-PO-04` (Grand Capstone Assessment `MOD4_LES32`):** Options `A/B/C` and `Stage 5 Timer` sub-choices (`180s` vs `120s` vs `Untimed`) accurately capture D5 conflicts and `LearningService` grading (`AUD-07` notes `M,N,O`-only capitals context).
- **`M4-PO-06` (Stage 5 Accuracy & Capstone `isCompleted` Policy):** Dual-part choices cleanly separate Stage 5 `95%` policy (`Option A/B/C`) and `1★` Capstone completion (`Cap-Option A/B/C`), accurately protecting `LearningService` (`AUD-05` `V5` DDL warning strengthens `Cap-Option B`).
- **`M4-PO-05` (Target-Key Grammar & Validation):** Option `A` vs `B` is well-framed (`CUR-VAL-01..12`), assuming PO notes the uppercase `A–Z` rule (`AUD-01`) and JSON threshold pinning (`AUD-05`) as binding details of Option `B`.
- **`M4-PO-01` (Shift Mapping & Physical Keys):** Option `A/B/C` direction is sound; note corrected `73` Mod 4 shifted strokes (`34 R, 39 L`) instead of `61` (`AUD-01`) and `A–Z` rule (`AUD-01`/`AUD-06`).

### Needs Targeted Clarification Before Final PO Sign-Off / Step 2 Authorization
- **`M4-PO-03` (Keyboard Coverage & Physical Layout):** PO must obey mutual constraint between `C2` (grave/tilde `Teach in Mod 4`) and `C3` (`Keep Esc Col 1`) — selecting `C2 = Teach` precludes keeping `Esc`-only Col 1 (`AUD-02`).
- **`M4-PO-07` (`F5` Reset Behavior):** PO should explicitly record decisions alongside `Option A/B/C` for **`Pause Modal F5` (`STATES#L69` vs `INTERACTIONS#L62`), `Ctrl+Shift+R` vs `Alt+R`, and Stage 4 `>15%` remediation `F5`/telemetry rules**, and Step 2 must fix `useTypingEngineStore.resetSession()` (`#L553,L560`) (`AUD-03`).
- **`M4-PO-08` (Compatibility & Validation Scope):** Ensure Step 2 design keeps `stages` nullable during `CurriculumRegistry.validateCatalog()` (`AUD-04`), preserves `LessonProgressSummaryDto` (`24` args), and ensure PO fills in Sub-Choice 2 (`D-03` `/learning` vs `/learning-mode`, `#L162` + `#L165`) (`AUD-11`).

---

## 9. Final Suitability Recommendation

**Verdict (`[Recommendation]`):** [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V2.md) IS **SUITABLE FOR PRODUCT OWNER REVIEW (CONDITIONED ON TARGETED CLARIFICATIONS ABOVE)** — zero complete rewrite is necessary. All `8` decisions have accurate architectural framing, zero `BLOCKING` structural omissions, and preserved governance gates; addressing the `5 HIGH` items (`AUD-01`–`AUD-05`) during the PO sign-off review prevents Step 2 implementation regressions and rework.

---

## 10. Explicit Non-Authorization & Read-Only Confirmation

- **No PO Decision Approved:** All eight decisions **`M4-PO-01` through `M4-PO-08`** remain **`PENDING PO APPROVAL`**.
- **No Stage/Review Gate Changed:** `REV-01` & `REV-02` remain **`ACCEPTED WITH NON-BLOCKING OBSERVATIONS`**; `PO-253-02` remains **`APPROVED FOR DESIGN AND TECHNICAL PLANNING ONLY`**; **`REV-03`** remains **`NOT AUTHORIZED`**; **`Stage 2.5.3 Step 1`** remains **`NOT ACCEPTED`**; **`Stage 2.5.3 Step 2` & `Steps 3–4`** remain **`NOT AUTHORIZED`**.
- **Strictly Read-Only Compliance:** Zero existing Markdown files, source code, curriculum JSON, SQL migrations, DTOs, tests, or Git states were altered, and zero builds, tests, or migrations were executed.

**STOPPED — Waiting for explicit Product Owner review, clarifications, and signed decisions before any remediation or Stage 2.5.3 Step 2 work.**
