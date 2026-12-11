# Stage 2.5.3 Module 4 V3 Deep Product Owner Technical Review
**Typing Trainer | Independent Architecture, Engineering, Curriculum & Governance Audit of `PO Decision Sheet V3`**

- **Date:** `2026-11-30`
- **Role:** Independent Principal Software Architect, Senior Backend Engineer, Frontend Architect, Curriculum Engineer & Product Governance Auditor
- **Primary Reviewed Document:** [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md) (`390` lines, `58,915` bytes)
- **Review Scope Constraint:** Strictly **READ-ONLY** analysis (`0` edits to `V3`, source code, `lessons-v1.json`, SQL migrations, specs, tests, or Git state). The Product Owner retains sole decision-making authority; **no PO options are approved and no implementation is authorized**.

---

## 1. Executive Summary

### 1.1 Overall Technical Assessment of V3
[`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md) is **technically accurate, internally coherent, and decision-ready** for Product Owner sign-off, provided the Product Owner resolves the explicit sub-choices and **avoids known incompatible option combinations** documented in Sections 12 and 14 below. Independent source inspection confirms that V3 eliminated every major arithmetic, line-citation, schema-serialization, and dependency-graph defect carried forward from earlier drafts (`AUD-01` through `AUD-11`), leaves all `8` decisions (`M4-PO-01` through `M4-PO-08`) `100%` unchecked (`0` preselected boxes), and preserves all project governance gates untouched.

### 1.2 Summary of Recommended Package
The lowest-risk, zero-migration, pedagogically coherent technical baseline across `M4-PO-01`–`M4-PO-08` is:
- **`M4-PO-01`:** **Option C** (`targetChords[]` + flat `targetKeys[]`) + **Sub-1B** (`Composable Shift-Unlock Rule` for `A–Z`) + **Sub-2C** (or **Sub-2A**) (`Single Spacebar` thumb representation matching `targetHand: THUMB`).
- **`M4-PO-02`:** **Option C** (`Hybrid stages[1..5] + non-blank fallback practiceText + V3 lesson-atomic persistence`, `0` Flyway migration).
- **`M4-PO-03`:** **Option C** (`en-US-ANSI-65` + mandatory `PO-253-02-D04` 5-color palette) — either **Bundle 1 (`C1-Remove + C2-DevOnly + C3-Compact-Esc`)** for minimal UI/spec churn, or **Bundle 2 (`C1-Keep + C2-Teach + C3-Full65`)** if full row-1/nav alignment with `D7` is desired. *(Never mix `C2-Teach` with `C3-Compact-Esc`.)*
- **`M4-PO-04`:** **Option C** (`5 Assessed Capstone Stages`) + **Timer-180** (`180s` Grand Capstone per `CURRICULUM_ROADMAP_SPECIFICATION#L196`, contingent on fixing `useTypingEngineStore#L553,L560` first; or **Timer-Untimed** `~750–900` chars if zero text looping is preferred) + **RShift-Required** (add balanced left-hand capitals in `MOD4_LES32`).
- **`M4-PO-05`:** **Option B (`Alt 2`)** (`KeyChordSpec` + `layoutId` + `CUR-VAL-01..12`, `' '` Space exempt, `CUR-VAL-12` pinned `90/95/98` thresholds, strict Mod 4 first, synchronized with `M4-PO-01 Sub-1B`).
- **`M4-PO-06`:** **Part 1 Option C** (advisory Stage 5 `95%` target + Stage 4 remediation + authoritative backend `90%/95%`) + **Part 2 `Cap-Option B`** (`INCOMPLETE*`, `+25 XP` / `1★` attempt record, `isCompleted=false` until `>=95.0% & >=targetWpm`; zero `V5` DDL).
- **`M4-PO-07`:** **Option A (`Option 1`)** (`F5` Stage Reset preserving `Stages 1..k-1`, `Shift+F5` Lesson Reset) paired with `#1 Stage Reset`, `#2 Honor >10s in PAUSED`, `#3 Strictly Suppress F5/Ctrl+R in ALL Modals` (update `STATES#L69` + add missing `role="dialog"`), `#4 Shift+F5 Lesson Restart`, `#5 Ctrl+R Stage Reset`, `#6 Drop Ctrl+Shift+R Fallback`, `#7 >10s Active Stage Seconds` (+ Lesson on `Shift+F5`), `#8 F5 Restarts Remediation Drill Only`, `#9 Remediation Excluded From Assessed Telemetry`.
- **`M4-PO-08`:** **Option C (`Option 3`)** (Hybrid Additive Compatibility, `@Nullable stages` preserved through `validateCatalog()`, `24`-arg `LessonProgressSummaryDto` freeze, `15`-/`26`-arg overloads) + **Sub-1B** (`"Stage 1/1"` inside unified `SCR-303` frame for legacy `MOD1–3`, or `Sub-1A`) + **Sub-2A** (harmonize SPA `/learning/*` to D5 specs w/ `/learning-mode` redirect; or `Sub-2B` to freeze `/learning-mode` & update D5 specs).

### 1.3 Finding Severity Summary
Across all `8` decisions and supporting architecture, this review catalogs **`24` distinct technical/governance findings**:

| Severity | Count | Finding IDs | Summary Scope |
|---|---|---|---|
| **Blocking** | **`5`** | `BLK-01`–`BLK-05` | `MOD4_LES29` `29.04s < 30s` Base-XP failure; `C2-Teach`/`C3-Compact-Esc` exclusion + `9`-tint violation; duplicate `Shift`/Space `'t'`/`lessons-v1` mismatches; timed `resetSession()` `targetText` defect; `Option A` validation `MOD1–3` startup crash & compact-ctor `List.of()` conflict |
| **High** | **`8`** | `HIGH-01`–`HIGH-08` | `MOD4_LES32` missing keys & `0` R-Shift alpha strokes; `180s` vs `120s` spec conflict; hardcoded `90/95/98` vs JSON thresholds; `Cap-Option A/C` hidden `V5` DDL; `TypingTestArena#L154` `PAUSED` bypass & missing `role="dialog"` & missing `!shiftKey`; `INTERACTIONS#L62` vs `STATES#L69` & `Ctrl+Shift+R`; Capstone Stage 4 remediation ambiguity; `/learning-mode` vs `/learning` route gap |
| **Medium** | **`7`** | `MED-01`–`MED-07` | `targetHand: THUMB` under `Sub-2B`; `10` unused `A–Z` capitals & `'J','Z'` dead declarations; `10,000`-ch `passage` ceiling & mid-lesson ephemeral loss; unrounded raw snapshot aggregation invariant; `"65%"` label vs `60`-key matrix & `D7` omissions; `ObjectMapper` & constructor overload tests; Capstone `starsEarned>=1` `+25 XP` without `isPassed` |
| **Low** | **`4`** | `LOW-01`–`LOW-04` | Predecessor planning docs needing future governance sync; `\n` delimiter clarification in `CUR-VAL-06`; `KeyTelemetryDto` lacking Shift-side telemetry; verified `handleBackspace()` already supports multi-word retreat |
| **Total** | **`24`** | `BLK-01`..`LOW-04` | All grounded directly in inspected files and V3 lines |

---

## 2. Review Scope and Evidence

### 2.1 Epistemic Labeling Convention
Every technical statement in this review follows strict evidentiary separation:
- **`[Verified Fact]`**: Directly observed in repository files, specifications, or deterministic script output executed against [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L1-L591).
- **`[Inferred / Technical Interpretation]`**: Engineering derivation or risk consequence deduced strictly from verified code/spec structure.
- **`[Recommendation]`**: Non-binding architectural guidance offered to the Product Owner.

### 2.2 Directly Inspected Artifacts & Source Files

| Layer | Inspected File / Artifact | Verified Coverage |
|---|---|---|
| **V3 & Planning Docs** | [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L1-L390) | Full `390` lines (`58,915` bytes), §1–§11, `AUD-01..11` |
| **Curriculum Data** | [`lessons-v1.json`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L1-L591) | All 32 lessons (`MOD1–3` `#L46-L453`, `MOD4_LES25–32` `#L454-L589`) + Python count verification |
| **Backend Services & Catalog** | [`LearningService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L1-L641), [`CurriculumCatalog.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L1-L38), [`CurriculumRegistry.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L1-L260), [`GamificationService.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/gamification/service/GamificationService.java#L1-L145) | Constants (`#L48-L56`), progress (`#L99-L193`), detail (`#L196-L234`), completion (`#L237-L474`), stars (`#L479-L490`), replay (`#L538-L632`), validation (`#L172-L246`) |
| **Backend API, DTOs, Entities & SQL** | [`LearningController.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/controller/LearningController.java#L1-L72), [`LessonDetailResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonDetailResponse.java#L1-L33), [`LessonCompletionRequest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L1-L56), [`LessonCompletionResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionResponse.java#L1-L35), [`LearningProgressResponse.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L1-L59), [`LearningProgressEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java#L1-L95), [`LessonAttemptEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LessonAttemptEntity.java#L1-L128), [`LessonAttemptRepository.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/repository/LessonAttemptRepository.java#L1-L17), [`LearningProgressRepository.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/repository/LearningProgressRepository.java#L1-L16), [`KeyTelemetryDto.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L1-L97), [`KeyTelemetrySupport.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/service/KeyTelemetrySupport.java#L1-L100), [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59), [`V4__add_session_audit_and_fingerprint.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql#L1-L14) | All REST shapes, `@Size` limits, JPA entities, repository queries, V3/V4 DDL |
| **Backend Tests** | [`CurriculumRegistryTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/curriculum/CurriculumRegistryTest.java#L1-L124), [`LearningServiceTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/service/LearningServiceTest.java#L1-L230), [`LearningControllerTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/controller/LearningControllerTest.java#L1-L172), [`V2ToV3MigrationAndLearningIntegrationTest.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/test/java/com/typingtrainer/learning/V2ToV3MigrationAndLearningIntegrationTest.java#L1-L150) | `new ObjectMapper()` strictness (`#L16`, `#L73`), constructor call sites (`#L54,L71,L90`, `#L58`) |
| **Frontend & Tauri** | [`App.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L1-L47), [`AppShell.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx#L1-L57), [`Sidebar.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/Sidebar.tsx#L45-L80), [`CommandPalette.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/CommandPalette.tsx#L70-L95), [`TopUtilityBar.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/TopUtilityBar.tsx#L1-L35), [`QuickPracticeCards.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/QuickPracticeCards.tsx#L25-L45), [`WeakKeyHeroBanner.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/WeakKeyHeroBanner.tsx#L145-L168), [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx#L1-L112), [`DeveloperMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx#L1-L80), [`VirtualKeyboard.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L1-L182), [`useKeyboardShortcuts.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L1-L133), [`TypingTestArena.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L120-L260), [`TypingTestResults.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L355-L425), [`useTypingEngineStore.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L1-L663), [`metricCalculator.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L1-L196), [`keystrokeClassifier.ts`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/keystrokeClassifier.ts#L1-L115), [`lib.rs`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L1-L65) | Routing, keyboard layout/tints, shortcuts, modal attrs, timed loop, `resetSession()`, rounding, backspace |
| **Authoritative Specs** | [`COLOR_TOKENS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md#L1-L104), [`TYPING_COMPONENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L1-L100), [`D7_ASSET_REQUIREMENTS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L1-L117), [`CURRICULUM_ROADMAP_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L1-L215), [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L1-L148), [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L1-L169), [`LESSON_BRIEFING_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md#L1-L161), [`LEARNING_MODE_UX_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md#L1-L157), [`LEARNING_MODE_DESIGN_DECISIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md#L1-L137), [`D5_REVIEW_RESOLUTION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/D5_REVIEW_RESOLUTION.md#L1-L120), [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md#L1-L100), [`LEARNING_MODE_STATES.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L45-L123), [`LEARNING_MODE_INTERACTIONS.md`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L35-L90), [`API_CONTRACT.md`](file:///d:/Windows%20app/Typing%20Trainer/API_CONTRACT.md#L561-L583) | Approved D2/D5/D7 rules, `PO-253-02` governance, `API_CONTRACT#L966` |

---

## 3. Current Architecture Baseline

### 3.1 Curriculum & Validation Pipeline (`[Verified Fact]`)
- [`CurriculumCatalog.java#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) defines `LessonDefinition` with **`15` canonical arguments** and scalar `practiceText` (`121–180` chars in Module 4).
- [`CurriculumRegistry.java#L172-L246`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L172-L246) performs structural/prerequisite validation at startup and validates thresholds only as `(0, 100]` (`#L196-L199`: `l.targetWpm() <= 0 || l.passAccuracy() <= 0 || l.passAccuracy() > 100.0 || l.masteryAccuracy() <= 0 || l.masteryAccuracy() > 100.0 || l.threeStarAccuracy() < l.masteryAccuracy() || l.threeStarAccuracy() > 100.0`).
- Historical `MOD1–3` contains `" "` delimiters before `MOD1_LES04`, declared-only `'j'` in `MOD1_LES06–08`, and undeclared letters in `MOD2_LES10` (`'t'`), `MOD3_LES17` (`'c','n'`), `MOD3_LES18` (`'n','x'`), and `MOD3_LES19` (`'b','n'`) (`lessons-v1.json#L46-L453`).

### 3.2 Grading, Persistence & XP Engine (`[Verified Fact]`)
- [`LearningService.java#L48-L56`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L48-L56) hardcodes: `SESSION_MODE_LEARNING = "LEARNING_MODE"`, `PASS_ACCURACY_MIN = 90.0`, `CAPSTONE_ACCURACY_MIN = 95.0`, `THREE_STAR_ACCURACY_MIN = 98.0`, `QUALITY_GATE_MIN_SECONDS = 30.0`, `QUALITY_GATE_MIN_WORDS = 20.0`, `BONUS_FIRST_PASS_XP = 25`, `BONUS_THREE_STAR_XP = 15`, `BONUS_MODULE_MASTERY_XP = 150`.
- `LearningProgressEntity` (`learning_progress`, [`V3__create_learning_mode_schema.sql#L1-L59`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59)) persists only `is_unlocked` and `is_completed` (`#L17-L59` of [`LearningProgressEntity.java`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/entity/LearningProgressEntity.java#L17-L59)) — there is **no** `module_mastered` or `capstone_passed` column. `getLearningProgress#L155` infers `capstonePassed` directly from `capstoneProgress.isCompleted()`.
- [`LessonCompletionRequest.java#L39,L43`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L39-L43) bounds `passage` at `@Size(max = 10000)` and `keyTelemetry` at `@Size(max = 100)`; [`KeyTelemetryDto.java#L51-L96`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L51-L96) accepts `97` whitelisted inputs.
- [`LearningService#L307-L322`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L307-L322) invokes the 14-arg `TypingSessionEntity` constructor, leaving [`V4__add_session_audit_and_fingerprint.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V4__add_session_audit_and_fingerprint.sql#L1-L14) columns `NULL`.

### 3.3 Frontend Typing Engine, Keyboard, Shortcuts & Routing (`[Verified Fact]`)
- [`useTypingEngineStore.ts#L106-L578`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L106-L578): `initializeSession` (`#L106-L138`) sets `targetText` and immutable `basePassage`; timed continuation (`#L321-L348`, `#L339`) overwrites `targetText` with `extendedTargetText`; **`resetSession()` (`#L553,L560`) reads `targetText` instead of `basePassage`** (unfixed defect).
- `useTypingEngineStore.handleBackspace()` (`#L399-L471`) **already permits unrestricted backward retreat to `cursorIndex === 0` across spaces and words** (`SCR-303#L87` requires zero core word-lock removal).
- [`VirtualKeyboard.tsx#L17-L182`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L182) renders `60` keys (`14+14+13+12+7`), duplicates `.key: 'Shift'` (`#L70,L81`), maps Spacebar to `'t'` (`#L88`), places `Escape` at Row 1 Col 1 (`#L20`), uses `9` hues (`#L96-L106`), and normalizes targets to lowercase (`#L129,L159`).
- Native WebView2 reload accelerators are disabled in [`lib.rs#L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L40); capture-phase guard runs in [`AppShell.tsx#L15`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx#L15) via [`useKeyboardShortcuts.ts#L15-L23`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23).
- Seven frontend locations route `/learning-mode`, while [`App.tsx#L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L40) redirects unknown routes (`/learning`) to `/`.

---

## 4. Detailed Review of `M4-PO-01` (`Shift Mapping and Physical Key Combinations`)

### 4.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Resolves ambiguous `"Shift"` strings (`MOD4_LES25, LES31–32`), missing `"Shift"` declarations (`MOD4_LES26–30`), indistinguishable `Left`/`Right` Shift buttons, missing shifted symbol targeting, `A–Z` unlock semantics, and contradictory Spacebar thumb conventions (`BLK-03`).
2. **Verified current implementation (`[Verified Fact]`):** [`lessons-v1.json#L454-L589`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L454-L589) executes **`73` shifted strokes** across Module 4 (`34` Right Shift = `27` uppercase + `7` symbols; `39` Left Shift = `15` uppercase + `24` symbols): `LES25` (`22`: `15R/7L`), `LES26` (`2`: `2R/0L`), `LES27` (`1`: `1R/0L`), `LES28` (`12`: `4R/8L`), `LES29` (`14`: `0R/14L`), `LES30` (`12`: `8R/4L`), `LES31` (`2`: `2R/0L`), `LES32` (`8`: `2R/6L`). Every single one of those `73` occurrences is opposite-hand valid on US-ANSI QWERTY. Across all 32 lessons, **`10` capitals (`D,E,G,J,K,U,V,X,Y,Z`) have `0` occurrences** (`'J','Z'` declared in `LES25#L462` only). [`TYPING_COMPONENTS.md#L60`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/TYPING_COMPONENTS.md#L60) wrongly assigns `Shift` only to Right Pinky, while `#L60-L63` lists `Spacebar (Left half)` / `Spacebar (Right half)`. [`VirtualKeyboard.tsx#L70,L81,L88,L156-L159`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L70) gives both Shifts `.key: 'Shift'`, sets Spacebar finger to `'t'`, and highlights zero shifted symbols/chords (`#L129,L159`).
3. **All available PO options and sub-options:** Primary: **Option A** (Generic `"Shift"`), **Option B** (Flat `"Left Shift"`/`"Right Shift"`), **Option C** (`targetChords[]` + flat `targetKeys[]` projection w/ `layoutId`). Sub-decision 1 (`A–Z`): **Sub-1A** (`Explicit 26-Chord Enumeration` in `MOD4_LES25`), **Sub-1B** (`Composable Shift-Unlock Rule` once `LeftShift`/`RightShift` unlock in `LES25`). Sub-decision 2 (`Spacebar`): **Sub-2A** (`Single Unified Thumb Zone 't'`), **Sub-2B** (`Dual Left/Right Half Thumb Mapping`), **Sub-2C** (`Single Keycap + Neutral Bidirectional Thumb Label`, `targetHand: THUMB`).
4. **Technical advantages and disadvantages:**
   - **Option A / Option B:** Zero schema richness. Option B names `Left Shift`/`Right Shift` but detaches shifted characters (`?`, `!`) from their base keys and Shift side in mixed-hand lessons (`LES25, 28, 30, 32`). Option C unambiguously binds `outputChar` + `physicalKeyId` + `modifier` (`NONE | LEFT_SHIFT | RIGHT_SHIFT`) + `targetHand` + `targetFinger` + `modifierFinger` + `layoutId`.
   - **Sub-1A vs Sub-1B:** `Sub-1A` forces `26` capitals (`incl. 10 unused A–Z`) into beginner `LES25`, while `Sub-1B` aligns with touch-typing pedagogy (`LES25` unlocks `LeftShift`/`RightShift` + anchor left/right capitals, unlocking `C` for any previously taught `c in a–z` while symbols remain explicitly declared).
   - **Chord metadata sufficiency (`[Inferred / Technical Interpretation]`):** Proposed `targetChords[]` in Option C **is sufficient for rendering, instruction, and evaluation** **IF AND ONLY IF** paired with `Sub-2A` or `Sub-2C`. Under **`Sub-2B`** (Dual Left/Right Spacebar), `targetHand: LEFT | RIGHT | THUMB` lacks `LEFT_THUMB` / `RIGHT_THUMB`, requiring enum expansion (`MED-01`) and split Spacebar hit-boxes. Furthermore, all Shift chord colors work seamlessly with [`COLOR_TOKENS.md#L77-L82`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md#L77-L82) (`Lavender` `#C4B5FD` for `Left/Right Pinky` paired with `Mint/Cream/Rose/Lavender` target finger and `Slate` `#E2E8F0` for `Thumbs`).
5. **Frontend impact:** Assign unique IDs (`LeftShift`, `RightShift`) in `VirtualKeyboard.tsx`; render dual highlighting (base key + opposite-hand Shift + non-color badges/reach cues); replace `'t'`/`'...'` per `Sub-2A/2B/2C`. Live modifier enforcement uses `KeyboardEvent.code` (`ShiftLeft`/`ShiftRight`).
6. **Backend impact:** Add optional `KeyChordSpec` record & `@Nullable List<KeyChordSpec> targetChords` + `@Nullable String layoutId` to `LessonDefinition` and `LessonDetailResponse`. Keep deterministic JSON projection into `targetKeys[]` (`M4-PO-05`).
7. **Database and persistence impact:** Zero Flyway DDL impact (`learning_progress` & `lesson_attempts` unaffected). Note (`LOW-03`): [`KeyTelemetryDto#L51-L96`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/telemetry/dto/KeyTelemetryDto.java#L51-L96) records produced characters (`'A'`, `'!'`) rather than separate Shift-side telemetry (`ShiftLeft` vs `ShiftRight`).
8. **API and compatibility impact:** Additive `targetChords[]` and `layoutId` fields on `GET /api/v1/learning/lessons/{lessonId}`; `15`-/`26`-arg Java constructors and `targetKeys[]` stay intact (`M4-PO-08`).
9. **Curriculum and learning experience impact:** Eliminates `PO-253-02-D05` opposite-hand violations (`TYPING_COMPONENTS#L60`); `Sub-1B` delivers clean beginner `LES25` mastery without cramming 26 capitals into one early drill. Still requires fixing `LES25` `'J','Z'` declaration mismatch (`lessons-v1.json#L462` vs `#L469`).
10. **Testing and regression requirements:** Verify all `73` Mod 4 Shift strokes against opposite-hand rule; test `VirtualKeyboard` dual-highlight for `LeftShift` vs `RightShift` + D2 `Lavender` token; test `Sub-1A` vs `Sub-1B` rule in `CUR-VAL-06/07`.
11. **Dependencies on other PO decisions:** Depends on `M4-PO-03` (`layoutId` & taught symbol scope); feeds `M4-PO-05`, `M4-PO-08`, `M4-PO-04`.
12. **Your recommended option:** **Option C + Sub-1B + Sub-2C** *(or **Sub-2A**)* (`[Recommendation]`).
13. **Risks if the decision is deferred:** Blocks Step 2 Shift UI highlighting, `KeyChordSpec` DTO authoring, `CUR-VAL-07/08/09` grammar rules, and `MOD4_LES25–32` JSON repairs across `M4-PO-05`, `M4-PO-08`, and `M4-PO-04`.
14. **Additional clarification needed from the PO:** Clarify whether `MOD4_LES25` replaces unused `'J'`/`'Z'` with actually typed anchor capitals or exercises `'J'`/`'Z'` in text (`CUR-01`), and only if `Sub-2B` is picked, specify `LEFT_THUMB`/`RIGHT_THUMB` rule (`CUR-02`).

### 4.2 Option Comparison Table (`M4-PO-01`)

| Evaluation | Option A (`"Shift"`) | Option B (Flat L/R Shift) | Option C (`targetChords[]` + `targetKeys[]`) |
|---|---|---|---|
| **Technical correctness** | Fails (`Left` vs `Right` & shifted base ambiguous) | Partial (loses per-char Shift pairing) | **High** (unambiguous chord, hand, finger, modifier, `layoutId`) |
| **User experience** | Broken keyboard coaching | Ambiguous in mixed-hand drills | **Best** (dual opposite-hand highlight + finger legend) |
| **Backward compatibility** | High (trivial) | High (`targetKeys[]` string array) | **High** (keeps `targetKeys[]` projection + additive field) |
| **Implementation complexity** | Low | Low-Medium | Medium (`KeyChordSpec` DTO + FE chord highlighter) |
| **Database impact** | None | None | None |
| **Testing effort** | Low | Medium | Medium-High (`73` Mod 4 chords + FE Shift side tests) |
| **Long-term maintainability** | Poor | Poor | **High** (extensible to `AltGr`/custom layouts) |

| Sub-Choice Dimension | Sub-1A (`26` Chords in `LES25`) | Sub-1B (`Composable A–Z Unlock`) | Sub-2A (`'t'`) | Sub-2B (`Dual L/R Half`) | Sub-2C (`Neutral Thumbs`) |
|---|---|---|---|---|---|
| **Technical / UX Fit** | High JSON bloat; forces all `26` caps into `LES25` | **Best** (natural progression; symbols still explicit) | Simple (`#L88` match) | Needs `LEFT_THUMB`/`RIGHT_THUMB` schema fix | **Clean** (honest `D2` neutral label + single key) |

### 4.3 Conclusion (`M4-PO-01`)
- **Recommended option:** **Option C + Sub-1B + Sub-2C** *(or **Sub-2A** if preserving minimal keycap text)* (`[Recommendation]`).
- **Reason:** Unambiguously resolves opposite-hand Shift rendering/validation (`PO-253-02-D05`), pairs cleanly with `D2` 5-color `Lavender` Pinky tokens, keeps `MOD4_LES25` focused (`Sub-1B`), and avoids `targetHand` enum extension (`Sub-2B`).
- **Conditions or dependencies:** Requires `M4-PO-03` (`layoutId`, printable key inventory), exact parity in `M4-PO-05` `CUR-VAL-06/07`, and `LES25` fixing `'J','Z'` (`lessons-v1.json#L462`) or explicit `A–Z` anchor clarification.
- **Risks:** Choosing `Sub-2B` without expanding `targetHand` enum introduces a schema mismatch (`MED-01`); weak-key DB analytics still track output characters rather than Shift side (`LOW-03`).
- **PO confirmation required:** Confirm **Option C**, choose **Sub-1A vs Sub-1B**, choose **Sub-2A / 2B / 2C**, and clarify `LES25` `'J','Z'` (`CUR-01`).

---

## 5. Detailed Review of `M4-PO-02` (`Five-Stage Lesson Structure, Persistence and XP`)

### 5.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Resolves scalar `practiceText` (`121–180` chars) failing the approved D5 `5`-stage instructional flow (`SCR-303#L16-L23`) and failing [`LearningService#L52-L53,L289-L298`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L289-L298)'s `durationSeconds >= 30.0 && words >= 20.0` Base Effort XP gate (`MOD4_LES29` `121` ch finishes in `29.04s < 30.0s` at `50.0 WPM`; `LES25–28,30` fail above `50.4–52.8 WPM`, `BLK-01`).
2. **Verified current implementation (`[Verified Fact]`):** [`CurriculumCatalog.LessonDefinition#L21-L37`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumCatalog.java#L21-L37) stores one scalar `practiceText`. `LearningService#L237-L474` writes atomically per completed lesson to [`V3__create_learning_mode_schema.sql`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql#L1-L59) (`learning_progress`, `lesson_attempts` w/ `uq_lesson_attempts_session`). [`LessonAttemptRepository.java#L1-L17`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/repository/LessonAttemptRepository.java#L1-L17) enforces daily diminishing returns per `(userId, lessonId, localPracticeDate)`. [`LessonCompletionRequest#L39,L43`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L39-L43) caps `passage <= 10,000` chars and `keyTelemetry <= 100` entries. [`LearningService#L550`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L550) checks `passage` byte equality for idempotent replays.
3. **All available PO options and sub-options:** **Option A** (`Expand Single practiceText Only >=200–250 ch`), **Option B** (`Replace practiceText with Required stages[]`), **Option C** (`Hybrid stages[1..5] + Non-Blank Fallback practiceText + Lesson-Atomic V3 Persistence`).
4. **Technical advantages and disadvantages:**
   - **Option A** cannot implement `SCR-303` Stages `1–5` (Learn, Muscle Memory, Speed/Fluency, Weakness-Adaptive Remediation, Timed Mastery).
   - **Option B** removes legacy `practiceText`, breaking `15`-arg `LessonDefinition` tests (`CurriculumRegistryTest#L54`), historical `MOD1–3` compatibility (`M4-PO-08`), and risking `V5` stage tables.
   - **Option C** runs Stages `1–4` (`targetDurationSeconds = undefined`) + Stage `5` locally inside planned `useLearningStore`, summing raw strokes and milliseconds before submitting **one atomic `POST /api/v1/learning/lessons/{lessonId}/complete`** (`~60–300s`, clearing `30s` XP gate ~`2–10x`, preserving `API_CONTRACT#L966` and daily diminishing returns per `lessonId`, `0` Flyway DDL).
   - **Verified Backspace Feasibility (`[Verified Fact]`):** [`useTypingEngineStore.handleBackspace()#L399-L471`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L399-L471) **already permits unrestricted retreat to `cursorIndex === 0`** across spaces/words (`LOW-04`), supporting `SCR-303#L87` without core engine rewrite.
   - **Simplest architecture (`[Inferred / Technical Interpretation]`):** **Option C** is decisively the simplest architecture preserving `V3` schema, XP diminishing returns, `isAttemptPayloadIdentical` replay guarantees, and `LearningService` untouched. Only risk (`MED-03`): Stage `1–4` progress is ephemeral in memory if the user exits early, and deterministic `passage` serialization must never exceed `10,000` chars (`LessonCompletionRequest#L39`).
5. **Frontend impact:** Planned `useLearningStore` orchestrates Stages `1–5` transitions, keeps `Stages 1..k-1` raw integer snapshots (`totalStrokes`, `correctStrokes`, `incorrectStrokes`, `uncorrectedErrors`, raw `ms`), invokes [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) ONCE at Stage 5 completion (`MED-04`), and deterministically concatenates stage passages into `LessonCompletionRequest.passage`.
6. **Backend impact:** Add `StageDefinition` record and nullable `List<StageDefinition> stages` (`1..5`) to `LessonDefinition` & `LessonDetailResponse`; `LearningService` grading, XP, and diminishing-returns logic stay untouched.
7. **Database and persistence impact:** **Zero Flyway `V5` migration (`0` DDL changes)**. `learning_progress` & `lesson_attempts` remain atomic per lesson (`V3`), preserving all historical `MOD1–4` user rows.
8. **API and compatibility impact:** `GET /lessons/{lessonId}` returns additive `stages` (`[]` when null/legacy); `POST /complete` contract (`API_CONTRACT#L966`) and `LessonProgressSummaryDto` (`24` args) stay unchanged.
9. **Curriculum and learning experience impact:** Fixes `MOD4_LES29` (`BLK-01`) zero-Base-XP trap organically across `~60–300s` total stage time without artificially padding typing tests; faithfully delivers D5 5-stage pedagogy (`SCR-303`).
10. **Testing and regression requirements:** Unit-test `useLearningStore` raw multi-stage summation (vs rounded `useTypingEngineStore#L531`), deterministic `passage` serialization (`<= 10,000` ch even under `Timer-180`), idempotent replay equality (`#L550`), and daily diminishing returns across repeated lesson completions.
11. **Dependencies on other PO decisions:** Root decision; feeds `M4-PO-06`, `M4-PO-07`, `M4-PO-08`, and `M4-PO-04`.
12. **Your recommended option:** **Option C (`Hybrid stages[1..5] + Non-Blank Fallback practiceText + Lesson-Atomic V3 Persistence`)** (`[Recommendation]`).
13. **Risks if the decision is deferred:** Halts design lock on `M4-PO-04`, `M4-PO-06`, `M4-PO-07`, and `M4-PO-08` (all depend downstream on whether stages exist inside a lesson), leaving `MOD4_LES29` unable to earn Base XP at `50 WPM` (`BLK-01`).
14. **Additional clarification needed from the PO:** Confirm accepting ephemeral in-memory discard of Stages `1–4` on early exit without SQLite partial-stage persistence.

### 5.2 Option Comparison Table (`M4-PO-02`)

| Evaluation | Option A (Expand `practiceText`) | Option B (Replace w/ Required `stages[]`) | Option C (Hybrid `stages[1..5]` + Fallback + Atomic `V3`) |
|---|---|---|---|
| **Technical correctness** | Fails `SCR-303` 5-stage spec | High (forces immediate global migration) | **High** (models Stages 1–5 & preserves scalar fallback) |
| **User experience** | No guided 5-stage progression | 5-stage UI (mid-lesson UX clear) | **High** (`~60–300s` full drill; ephemeral mid-lesson exit trade-off) |
| **Backward compatibility** | High | **Breaks** `MOD1–3` & `15`-arg tests | **Highest** (`MOD1–3` & tests intact) |
| **Implementation complexity** | Lowest | High (breaks legacy DTO/JSON/DB risk) | **Moderate / Optimal** (`useLearningStore` + additive DTO) |
| **Database impact** | None | High (if stage rows persisted `V5` DDL) | **None** (`V3` atomic lesson persistence preserved) |
| **Testing effort** | Low | High | Medium-High (stage orchestration + `<=10,000`-ch telemetry) |
| **Long-term maintainability** | Low (violates D5 architecture) | Clean long-term after full rewrite | **High** (`MOD1–3` clean Phase B upgrade path) |

### 5.3 Conclusion (`M4-PO-02`)
- **Recommended option:** **Option C (`Hybrid stages[1..5] + Non-Blank Fallback practiceText + Lesson-Atomic V3 Persistence`)** (`[Recommendation]`).
- **Reason:** Solves `MOD4_LES29` `29.04s < 30s` XP failure (`BLK-01`), implements approved D5 `SCR-303` 5-stage pedagogy, honors raw integer/ms aggregation (`MED-04`), and requires **zero Flyway `V5` migration** and zero API breaking changes.
- **Conditions or dependencies:** Enforce deterministic `passage <= 10,000` ch serialization (`LessonCompletionRequest#L39`) and pair with `M4-PO-06` (`Cap-Option B`), `M4-PO-07` (`Option A`), and `M4-PO-08` (`Option C`).
- **Risks:** Exiting before Stage 5 discards Stages `1–4` in-memory progress unless user confirms exit (matches `LEARNING_MODE_STATES` Pause/Exit confirmation); fast `180s` typists (`M4-PO-04`) must still stay comfortably under `10,000` chars (`MED-03`).
- **PO confirmation required:** Approve **Option C** (`Stage 1–5` structure + atomic `V3` lesson persistence) and confirm ephemeral in-progress abort behavior.

---

## 6. Detailed Review of `M4-PO-03` (`Keyboard Coverage and Physical Layout`)

### 6.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Resolves contradictions between UI keyboard matrix (`60` keys labeled `"65%"`), `D7` assets (`67` keys omitting `Escape` and grave/tilde), cold symbols `#`/`>` in `MOD4_LES30`, untaught symbols `\`/`|` and grave/tilde (`~`), Row 1 Col 1 `Escape` vs grave/tilde physical collision (`C2` vs `C3`), and `VirtualKeyboard.tsx`'s `9`-tint violation against approved `PO-253-02-D04` 5-color rules (`BLK-02`).
2. **Verified current implementation (`[Verified Fact]`):** [`VirtualKeyboard.tsx#L17-L93,L139`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93) renders **`60` physical keys (`14+14+13+12+7`)** labeled `"65% Mechanical US-QWERTY"`, with `46` Row `1–4` printable keys + `1` Spacebar (`47` unshifted inputs), `Escape` at Row 1 Col 1 (`#L20`), zero grave/tilde, and **`9` Tailwind hues** (`#L96-L106`) violating [`COLOR_TOKENS.md#L77-L82`](file:///d:/Windows%20app/Typing%20Trainer/design/D2-design-system/COLOR_TOKENS.md#L77-L82) (`Mint #A7F3D0`, `Cream #FEF08A`, `Rose #FECDD3`, `Lavender #C4B5FD`, `Slate #E2E8F0`). Across `32` lessons, **`72` unique chars** occur (`+ 'J','Z' = 74`); `MOD4_LES30#L554` uses `#` and `>` undeclared; grave, `\`, and `~ @ $ ^ * _ { } | : <` occur `0` times ([`DeveloperMode.tsx#L20-L34`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/DeveloperMode.tsx#L20-L34) covers grave, `#`, `>`). [`D7_ASSET_REQUIREMENTS.md#L34-L45`](file:///d:/Windows%20app/Typing%20Trainer/design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L45) renders `67` keys with grave/tilde + arrows, omits `Escape`, and omits unshifted grave (`#L45`).
3. **All available PO options and sub-options:** Primary: **Option A** (`47`-Key Row 1–4 + Space `48` inputs + Teach grave/tilde, `\`, `#`, `>`), **Option B** (All `94` printable ASCII chars in Mod 4), **Option C** (`layoutId: "en-US-ANSI-65"` + Sub-Choices `C1-Keep / C1-Remove`, `C2-Teach / C2-DevOnly`, `C3-Compact-Esc / C3-Full65`).
4. **Technical advantages and disadvantages:**
   - **Mandatory invariants (`[Approved Requirement]`):** Regardless of `A/B/C`, `PO-253-02-D04` mandates replacing `9` tints (`#L96-L106`) with the canonical `5`-color D2 palette plus non-color cues (text badges, `F`/`J` homing bumps, reach arcs).
   - **Physical coherence & `C2` vs `C3` mutual exclusion:** `C2-Teach` + `C3-Compact-Esc` is **physically incoherent (`BLK-02`)**: on standard Windows ANSI keyboards (`104`-key, laptop), Row 1 Col 1 is grave/tilde (`~`) (`Escape` sits above Row 1); if a beginner is taught grave/tilde while the on-screen UI shows `Escape` at Row 1 Col 1, pressing Row 1 Col 1 triggers **Pause (`Escape`)** instead of grave! Either keep grave/tilde strictly in Developer Mode (**Bundle 1: `C1-Remove + C2-DevOnly + C3-Compact-Esc`**) OR adopt true ANSI 65% geometry with grave/tilde at Col 1 and dedicated `Escape` + nav arrows (**Bundle 2: `C1-Keep + C2-Teach + C3-Full65`**). Bundle 2 gives the **most faithful physical-to-visual match** across real keyboards and eliminates `"65%"` (`60`-key) mislabeling (`MED-05`), while Bundle 1 gives the simplest Learning Mode onboarding (zero keyboard grid rewrite, zero overlap with `DeveloperMode`).
5. **Frontend impact:** Replace `9` tints (`#L96-L106`) with D2 `5`-color tokens + `F`/`J` homing bars + finger badges + `LeftShift`/`RightShift`. If `C3-Full65` is selected, update `VirtualKeyboard.tsx` geometry to add Row 1 Col 1 grave/tilde (`~`), dedicated `Escape`, and `Del/PgUp/PgDn/Arrows` (`D7#L34-L40`), and reconcile `D7` missing `Escape`.
6. **Backend impact:** Bind `layoutId` (`"en-US-ANSI-65"`) inside `KeyChordSpec` and `CUR-VAL-10` symbol allowlists (`M4-PO-05`).
7. **Database and persistence impact:** Zero DB change.
8. **API and compatibility impact:** `layoutId` field (`"en-US-ANSI-65"`) appended cleanly (`M4-PO-08`).
9. **Curriculum and learning experience impact:** Prevents beginners from hitting surprise undeclared `#` / `>` (`MOD4_LES30`) or overload (`Option B`). Clarifies exact printable scope (`46`+Space vs `47`+Space).
10. **Testing and regression requirements:** Visual/DOM tests for D2 `5`-color tokens (`Mint, Cream, Rose, Lavender, Slate`), `F`/`J` homing indicators, non-color labels, Row 1 Col 1 legend matching `C3`, and `74` vs full symbol inventory assertions in `CUR-VAL-10`.
11. **Dependencies on other PO decisions:** Root decision; feeds `M4-PO-01`, `M4-PO-05`, `M4-PO-08`, and `M4-PO-04`.
12. **Your recommended option:** **Option C** — choose **Bundle 1 (`C1-Remove + C2-DevOnly + C3-Compact-Esc`)** OR **Bundle 2 (`C1-Keep + C2-Teach + C3-Full65`)** + mandatory `PO-253-02-D04` 5-color palette (`[Recommendation]`).
13. **Risks if the decision is deferred:** Leaves `VirtualKeyboard.tsx` geometry/colors (`9` hues), `M4-PO-01` key IDs, `CUR-VAL-10` allowlist (`M4-PO-05`), and `MOD4_LES30/32` symbol scope frozen.
14. **Additional clarification needed from the PO:** Explicitly select **Bundle 1** vs **Bundle 2** (`CUR-03`), confirming whether Learning Mode stops before code symbols or physically includes Row 1 Col 1 grave/tilde (`~`) and dedicated `Escape`.

### 6.2 Option Comparison Table (`M4-PO-03`)

| Evaluation | Option A (`47+Space` Full) | Option B (`94` Chars in Mod 4) | Option C + **Bundle 1** (`C1-Rem, C2-Dev, C3-Compact`) | Option C + **Bundle 2** (`C1-Keep, C2-Teach, C3-Full65`) |
|---|---|---|---|---|
| **Technical correctness** | High (fixes Col 1) | Valid inventory, bad scope | High (`60`-key matrix aligned w/ Dev boundary) | **Highest** (fixes `60`-key `"65%"` label & `D7` `Escape`) |
| **User experience** | Good | Poor (overloads beginners) | Clean Mod 4 simplicity (`Escape` safe) | **Best physical parity** (no Col 1/`Escape` confusion) |
| **Backward compatibility** | Medium (text/UI shift) | Poor (rewrites Mod 4 + Dev overlap) | **Highest** (minimal `VirtualKeyboard` matrix diff) | Medium (rebuilds keyboard matrix & `D7` table) |
| **Implementation complexity** | Medium | High (curriculum + UI) | **Low-Medium** (`5` tints + badges + `MOD4_LES30` trim) | Medium-High (full `Full65` layout + `MOD4_LES30–32`) |
| **Database impact** | None | None | None | None |
| **Testing effort** | Medium | High | Medium | Medium-High |
| **Long-term maintainability** | Good | Poor (Mod 4 = Dev redundancy) | Good (if `D7` separation stays documented) | **Best** (single honest ANSI 65% geometry) |

*(Note: `Option C` sub-pair **`C2-Teach + C3-Compact-Esc`** is **MUTUALLY INCOMPATIBLE / INVALID (`BLK-02`)** and omitted as invalid.)*

### 6.3 Conclusion (`M4-PO-03`)
- **Recommended option:** **Option C** — choose **Bundle 1 (`C1-Remove + C2-DevOnly + C3-Compact-Esc`)** for lowest-churn Learning/Developer separation, **OR Bundle 2 (`C1-Keep + C2-Teach + C3-Full65`)** for exact physical ANSI 65% parity (`[Recommendation]`). *(All Option C choices MUST enforce `PO-253-02-D04` 5-color palette & non-color cues.)*
- **Reason:** Prevents beginner cognitive overload (`Option B`), cleanly separates general touch-typing (`MOD4`) from code syntax (`Developer Mode`), and blocks the physically broken `C2-Teach + C3-Compact-Esc` mix.
- **Conditions or dependencies:** Must lock `layoutId` & symbol allowlist before finalizing `M4-PO-01`, `M4-PO-05 CUR-VAL-10`, and `M4-PO-04 MOD4_LES32`; update stale `"65%"`/`"47"` documentation (`MED-05`).
- **Risks:** Selecting `C2-Teach + C3-Compact-Esc` collides grave/tilde (`~`) with Pause `Escape` (`BLK-02`); selecting `C3-Full65` expands Step 2 `VirtualKeyboard.tsx` geometry work and requires updating `D7` to include `Escape`.
- **PO confirmation required:** Select **Option C** + explicit Sub-Choices **`C1`**, **`C2`**, and **`C3`** (explicitly choosing Bundle 1 or Bundle 2, `CUR-03`).

---

## 7. Detailed Review of `M4-PO-04` (`Grand Capstone Assessment — MOD4_LES32`)

### 7.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Resolves glaring contradictions between `MOD4_LES32`'s approved "Full Keyboard Mastery" charter and current `lessons-v1.json#L574-L589` data (`165` ch, unused target keys, omitted keys, `0` Right-Shift letters) plus conflicting Stage 5 timer specs (`180s` vs `120s`).
2. **Verified current implementation (`[Verified Fact]`):** [`lessons-v1.json#L574-L589`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/resources/curriculum/lessons-v1.json#L574-L589) (`165` ch = `39.60s` @ `50.0 WPM`):
   - **Declared `targetKeys` vs actual text:** Declares `"` and `?`, yet **`"` and `?` occur `0` times**.
   - **Omitted taught characters:** Text **omits `j, k, q, x, z, 4, 7, -, ', &, ;, /`**.
   - **Shift & Right-Shift coverage:** Exercises **`8` shifted strokes total** — **`0` Right-Shift alphabet strokes** (only `3` Left-Shift capitals `M, N, O` + `2` R-Shift symbols `!, %` + `3` L-Shift symbols `(, ), +`) (`HIGH-01`).
   - **Spec timer conflict (`HIGH-02`):** [`CURRICULUM_ROADMAP_SPECIFICATION.md#L196`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L196) specifies `Stage 5: 3-Min Exam` (`180s`) for Lesson `32` (`Stages 1–5`: Benchmark, Alphanumeric, Prose+Quotes, Code/Math Symbols, Final Exam), whereas [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md#L127) says `2-minute capstone assessment` (`120s`, Module 2 context).
   - **Accuracy, WPM, & timed loop:** `LearningService#L268-L490` requires `starsEarned >= 2 && accuracy >= 95.0 && netWpm >= 50.0` (`>=98.0%` & `<50 WPM` grants `2★`, `isPassed=false`, `capstonePassed=false`, `isCompleted=false`, while `+25` XP fires at `starsEarned>=1` `#L341`). Timed Stage 5 triggers [`useTypingEngineStore.ts#L321-L348`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L321-L348) `continuationPassage` (exposing `resetSession()` `#L553,L560` defect `BLK-04`).
   - **Direct Contradiction Identified:** **Module 4 claims Full-Keyboard Grand Capstone certification (`32`-lesson roadmap `#L196`), yet current `MOD4_LES32` never tests 12 base characters, never tests its own declared `"`/`?`, never tests a single left-hand uppercase letter (`Right Shift + alpha`), and finishes in `39.6s` rather than a 5-stage 3-minute mastery exam.**
3. **All available PO options and sub-options:** Primary: **Option A** (`Expand Single practiceText`), **Option B** (`Narrow targetKeys to Current 165 ch`), **Option C** (`Five Assessed Capstone Stages Graded Atomically >=95.0% & >=50.0 WPM`). Timer sub-choices: **`Timer-180`** (`180s` L32; `120s` L08/L16/L24), **`Timer-120`** (`120s` all Capstones), **`Timer-Untimed`** (fixed `~750–900` ch, no loop). Right-Shift sub-choices: **`RShift-Required`**, **`RShift-Optional`**, **`RShift-BalancedQuota`**.
4. **Technical advantages and disadvantages:**
   - **Option C** satisfies `Roadmap#L196`, naturally clears `>=30.0s` & `>=20.0` words (`~6x`), covers every `M4-PO-03` key cleanly across 5 dedicated stages, and uses `M4-PO-02` Option C natively.
   - **`Timer-180` vs `Timer-Untimed`:** `Timer-180` matches `Roadmap#L196` literally (`3-Min Exam`), **but relies on `continuationPassage` + fixing `resetSession()` (`BLK-04`)** and caps total passage size under `LessonCompletionRequest#L39` (`<= 10,000` ch). `Timer-Untimed` (`~750–900` ch) avoids text wrapping/looping bugs cleanly while testing fixed coverage (`[Inferred calculation: 750 ch / 5 = 150 words, ~180s at 50 WPM]`), but shifts away from fixed clock pressure.
   - **`RShift-Required`:** Essential for authentic mastery; passing a touch-typing graduation exam with **`0` left-hand capital letters (`Right Shift`)** leaves half of the keyboard unverified.
   - **Critical Architectural Gap Identified (`HIGH-07`):** V3 `M4-PO-06` and `M4-PO-07` introduce Stage 4 `>15%` adaptive remediation (`SCR-303#L157`), yet **`MOD4_LES32` Stage 4 is an assessed `"Code/Math Symbols"` stage!** V3 does **not** settle whether Stage 4 remediation is disabled on Capstone exams (`L08/L16/L24/L32`). Disabling remediation inside Capstones preserves honest exam integrity (`HIGH-07`).
5. **Frontend impact:** `useLearningStore` runs 5 assessed stages; if `Timer-180` or `Timer-120`, fixes `resetSession()` (`BLK-04`), passes unique Capstone `targetDurationSeconds`, and enforces Capstone remediation rule (`CUR-07`).
6. **Backend impact:** `CUR-VAL` validates Stage `1–5` coverage union (`targetChords` / `targetKeys` incl. `RShift-Required` if selected) against `MOD4_LES32` text; `LearningService` unchanged (`Cap-Option B`).
7. **Database and persistence impact:** Zero DDL change (`Cap-Option B`); stores 1 atomic Capstone `lesson_attempts` row.
8. **API and compatibility impact:** `targetDurationSeconds` / `stages[1..5]` served via `GET /lessons/MOD4_LES32`; total serialized `passage <= 10,000` ch (`MED-03`).
9. **Curriculum and learning experience impact:** Authoring `MOD4_LES32` requires ~`5` balanced passages hitting `100%` of `M4-PO-03`-approved keys, `"`/`?`, `j,k,q,x,z,4,7,-,',&,;,/`, and left-hand uppercase letters (`RShift-Required`).
10. **Testing and regression requirements:** Verify `100%` taught-key coverage in `MOD4_LES32`, Stage 5 timer & `basePassage` reset (`BLK-04`), `10,000`-ch ceiling with `continuationPassage`, and Capstone `>=95.0% & >=50 WPM` pass/fail boundaries (`99% & 45 WPM -> 2★, isPassed=false, isCompleted=false`).
11. **Dependencies on other PO decisions:** Depends on **`M4-PO-01, 02, 03, 05, 06, 07`** (`Batch 4 Synthesis`).
12. **Your recommended option:** **Option C + `Timer-180`** *(or **`Timer-Untimed`**)* **+ `RShift-Required`** (`[Recommendation]`).
13. **Risks if the decision is deferred:** Leaves Module 4 without a valid graduation assessment (`12` omitted taught characters & `0` Right-Shift letters in `MOD4_LES32`, `HIGH-01`) and stalls final Capstone passage authoring & timer UI integration.
14. **Additional clarification needed from the PO:** Choose **`Timer-180` vs `Timer-Untimed`** (`CUR-04`), and explicitly confirm disabling adaptive Stage 4 `>15%` remediation inside Capstone exams (`L08, L16, L24, L32`, `CUR-07`).

### 7.2 Option Comparison Table (`M4-PO-04`)

| Evaluation | Option A (Expand Scalar Text) | Option B (Narrow `targetKeys`) | Option C (`5` Assessed Capstone Stages) |
|---|---|---|---|
| **Technical correctness** | Fails `Roadmap#L196` 5-stage spec | Falsifies "Full Keyboard Mastery" | **Highest** (models `1..5` + all taught keys) |
| **User experience** | Monolithic wall of text | Unfair/incomplete test | **Structured exam progression** (`Benchmark -> Final`) |
| **Backward compatibility** | High | Breaks curriculum promise | **High** (via `M4-PO-02` Option C nullable `stages[]`) |
| **Implementation complexity** | Low | Low (bad fix) | Medium (content authoring + Stage 5 timer) |
| **Database impact** | None | None | None (`Cap-Option B`) |
| **Testing effort** | Low | Low | High (coverage + timer + grading + `10k` ceiling) |
| **Long-term maintainability** | Poor | Poor | **High** (aligned across L08/16/24/32) |

| Sub-Choice Dimension | `Timer-180` (`180s`) | `Timer-120` (`120s`) | `Timer-Untimed` | `RShift-Required` | `RShift-Optional` | `RShift-BalancedQuota` |
|---|---|---|---|---|---|---|
| **Assessment Rigor / Risk** | Matches `Roadmap#L196`; needs `BLK-04` fix | Matches `SCR-304`; shorter exam | Zero loop/reset risk; no fixed clock | **Closes `0` R-Shift gap** | Leaves gap open | Good once numeric quota set |

### 7.3 Conclusion (`M4-PO-04`)
- **Recommended option:** **Option C + `Timer-180`** *(or **`Timer-Untimed`** if PO prioritizes eliminating `continuationPassage` completely)* **+ `RShift-Required`** (`[Recommendation]`).
- **Reason:** Honors the approved 5-stage Grand Capstone charter (`Roadmap#L196`), closes the `12`-character and `0` Right-Shift alphabet holes (`HIGH-01`), and pairs cleanly with `M4-PO-02 Option C` & `M4-PO-06 Cap-Option B`.
- **Conditions or dependencies:** Requires `M4-PO-01, 02, 03, 05, 06, 07` resolved first; Step 2 MUST fix `useTypingEngineStore.ts#L553,L560` (`BLK-04`) if timed; PO must clarify Stage 4 remediation on Capstones (`CUR-07`).
- **Risks:** Timed `180s` at extreme speeds (`>200 WPM`) plus `Stages 1–4` must still verify total `passage <= 10,000` ch (`MED-03`).
- **PO confirmation required:** Approve **Option C**, choose **`Timer-180 / 120 / Untimed`**, choose **`RShift-Required / Optional / BalancedQuota`**, and confirm disabling Stage 4 remediation during Capstones (`CUR-07`).

---

## 8. Detailed Review of `M4-PO-05` (`Target-Key Grammar and Curriculum Validation`)

### 8.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Closes validation blind spots in [`CurriculumRegistry#L172-L246`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L172-L246) where silent curriculum defects pass build/startup (missing `'J','Z'` in `LES25`, undeclared `#`/`>` in `LES30`, ambiguous range `["a","z"]` in `LES31`, missing Shift in `LES26–30`, missing `"`/`?` in `LES32`, JSON threshold drift from hardcoded `LearningService` constants).
2. **Verified current implementation (`[Verified Fact]`):** `CurriculumRegistry.validateCatalog#L172-L246` checks structure, unique IDs, prereq graph, and `(0, 100]` numeric bounds (`#L196-L199`). Meanwhile [`LearningService#L49-L51,L268-L273,L479-L490`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) **ignores JSON `passAccuracy`, `masteryAccuracy`, and `threeStarAccuracy` during grading**, reading only `lesson.targetWpm()`. Historical `MOD1–3` fails strict declaration/progression checks (`MOD1_LES06–08`, `MOD2_LES10`, `MOD3_LES17–19`).
3. **All available PO options and sub-options:** **Option A (`Alt 1`)** (`Informal Case-Insensitive Strings`), **Option B (`Alt 2`)** (`Canonical Typed Grammar KeyChordSpec + layoutId & CUR-VAL-01..12 Validation`).
4. **Technical advantages and disadvantages:**
   - **Option A (`Alt 1`)** cannot enforce opposite-hand Shift (`CUR-VAL-09`), layout-scoped keys (`CUR-VAL-10`), range-shorthand banning, or threshold locks (`CUR-VAL-12`).
   - **Option B (`Alt 2`)** embeds all `CUR-VAL-01..12` invariants directly in CI & Spring Boot startup fail-fast:
     - `01–04`: `5` valid stages, non-blank fallback, reject `"stages": []`.
     - `05–06`: Declared target coverage vs practice text (**explicitly exempting `' '` Space delimiter**, avoiding `MOD1_LES01–03`/prose false failures; clarify `\n` handling `LOW-02`).
     - `07–08`: Shared single source of truth for `A–Z` rule (`Sub-1A` vs `Sub-1B` from `M4-PO-01`) + Shift modifier parity.
     - `09`: Zero same-hand Shift combinations allowed.
     - `10`: Layout allowlist governed by `M4-PO-03` (`en-US-ANSI-65`).
     - `11`: Zero cold symbols prior to teaching lesson.
     - `12`: Stage union parity, ban `["a","z"]` shorthands, verify `targetKeys[]` == projected `targetChords[]`, and fail-fast unless JSON thresholds equal **`(isCapstone ? 95.0 : 90.0)` / `95.0` / `98.0`** (`HIGH-03` resolved cleanly).
   - **Scope protection (`[Inferred / Technical Interpretation]`):** `Option B (Alt 2)` **MUST** be paired with `M4-PO-08 Option C` (strict Mod 4 validation now; `MOD1–3` compatibility preserved until Phase B) — enabling `CUR-VAL-01..12` on `MOD1–3` immediately (`M4-PO-08 Option A`) crashes Spring Boot startup (`BLK-05`).
5. **Frontend impact:** Zero runtime validation logic duplication needed; UI consumes pre-validated `targetChords[]`, `stages[]`, and `layoutId`.
6. **Backend impact:** Add `CUR-VAL-01..12` validators inside `CurriculumRegistry` (or dedicated validator helper called from `#L49,L54,L172`). Note Jackson strictness (`new ObjectMapper()` in tests).
7. **Database and persistence impact:** None.
8. **API and compatibility impact:** Prevents silent divergence between `LessonProgressSummaryDto#L45-L47` / `LessonDetailResponse#L19-L21` JSON values and `LearningService` grading constants (`CUR-VAL-12`).
9. **Curriculum and learning experience impact:** Guarantees no future Mod 4 lesson ever ambushes learners with undeclared symbols (`#`, `>`) or contradictory same-hand Shift hints.
10. **Testing and regression requirements:** Positive test on repaired `MOD4_LES25–32`; explicit negative unit tests for **each** rule `CUR-VAL-01..12` (`stages: []`, missing target, `' '` Space exemption, cold symbol, same-hand Shift, range shorthand `["a","z"]`, threshold drift `91.0 != 90.0`, strict `new ObjectMapper()`).
11. **Dependencies on other PO decisions:** Depends on `M4-PO-01` (`Sub-1A/1B`), `M4-PO-03` (`layoutId` / allowlist), `M4-PO-06` (`CUR-VAL-12` thresholds); feeds `M4-PO-08` & `M4-PO-04`.
12. **Your recommended option:** **Option B (`Alt 2` — Typed `KeyChordSpec` + `CUR-VAL-01..12` w/ Mod 4 Immediate Strict Scope)** (`[Recommendation]`).
13. **Risks if the decision is deferred:** Future curriculum edits can silently reintroduce cold symbols, dead `targetKeys`, range shorthands, or JSON/service threshold mismatches without CI detection (`HIGH-03`).
14. **Additional clarification needed from the PO:** Clarify whether literal `'\n'` (newline) in future multi-line code/stage strings is banned in Module 4 or treated as an exempt delimiter alongside `' '` under `CUR-VAL-06` (`CUR-05` / `LOW-02`).

### 8.2 Option Comparison Table (`M4-PO-05`)

| Evaluation | Option A (`Alt 1`: Informal Strings) | Option B (`Alt 2`: Typed Grammar + `CUR-VAL-01..12`) |
|---|---|---|
| **Technical correctness** | Low (leaves `CUR-VAL-08/09/10/12` unenforceable) | **Highest** (catches every Mod 4 audit failure mechanically) |
| **User experience** | Risk of surprise cold symbols & wrong Shift hints | **Consistent** (guaranteed chord, hand, & threshold accuracy) |
| **Backward compatibility** | High | **High** when scoped to Mod 4 (`M4-PO-08 Option C`) |
| **Implementation complexity** | Low | Medium (`KeyChordSpec` validator rules in `CurriculumRegistry`) |
| **Database impact** | None | None |
| **Testing effort** | Low | High (`12` targeted negative + positive validation tests) |
| **Long-term maintainability** | Poor | **High** (self-verifying curriculum catalog) |

### 8.3 Conclusion (`M4-PO-05`)
- **Recommended option:** **Option B (`Alt 2` — Typed `KeyChordSpec` + `CUR-VAL-01..12` w/ Mod 4 Immediate Strict Scope)** (`[Recommendation]`).
- **Reason:** Prevents silent JSON/grading drift (`CUR-VAL-12`), blocks cold symbols/same-hand Shifts at startup, and leaves historical `MOD1–3` running cleanly via `M4-PO-08 Option C`.
- **Conditions or dependencies:** `M4-PO-01 Sub-1A vs 1B` MUST be identical here (`AUD-01`); `M4-PO-03` must fix `layoutId`/symbols; `M4-PO-08 Option C` protects `MOD1–3`.
- **Risks:** Applying `CUR-VAL-01..12` globally before `MOD1–3` cleanup breaks application startup (`BLK-05`).
- **PO confirmation required:** Approve **Option B (`Alt 2`)**, confirm `A–Z` unlock sync with `M4-PO-01 Sub-1`, and clarify `\n` newline delimiter handling (`CUR-05`).

---

## 9. Detailed Review of `M4-PO-06` (`Stage 5 Accuracy, Lesson Completion & Hardcoded Thresholds`)

### 9.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Reconciles two distinct D5 conflicts: (Part 1, `D-06`) stale `95%` Stage 5 passing prose vs actual `90%/95%/98%` grading; (Part 2, `D-02`) conflicting claims on whether a `1★` (`90–94.99%`) or speed-short `2★` (`>=98% & <targetWpm`) Capstone marks `is_completed = true`.
2. **Verified current implementation (`[Verified Fact]`):**
   [`LearningService.java#L49-L56,L155-L156,L180,L268-L490,L621`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L49) strictly separates four concepts that MUST NOT be conflated:
   - **`starsEarned` (`evaluateStars` `#L479-L490`):** `<90% -> 0★`; `90.0–94.99% -> 1★`; `95.0–97.99%` (`< targetWpm -> 1★`, `>= targetWpm -> 2★`); `>=98.0%` (`< targetWpm -> 2★`, `>= targetWpm -> 3★`). On Capstones, `99%` & `< targetWpm` earns **`2★`** yet fails!
   - **`isPassed` & `capstonePassed` (`#L269-L273`):** Regular lessons pass at `starsEarned >= 1` (`>=90%`); Capstones pass ONLY when `capstonePassed` (`starsEarned >= 2 && accuracy >= 95.0 && netWpm >= targetWpm`).
   - **`isCompleted` (`LearningProgressEntity` `#L420-L425`, `#L155-L156,L180,L621`):** `progress.setCompleted(true)` runs ONLY inside `if (isPassed)`. **`learning_progress` (`LearningProgressEntity#L17-L59`) has NO `module_mastered` or `capstone_passed` column**; `getLearningProgress#L155` infers module unlock directly from `capstoneProgress.isCompleted()`, computes `modCompleted = 8/8`, and sets `overallCompletionPercentage` (`#L180`) using completed count! `buildReplayResponse#L621` reads `progress.isCompleted()` independently of `attempt.isPassed()` (`#L622`) and `attempt.isCapstonePassed()` (`#L623`).
   - **XP (`#L341,L352,L363`):** `+25` (`BONUS_FIRST_PASS_XP`) awards at **`starsEarned >= 1` (`#L341`)** — even when Capstone `isPassed=false` & `isCompleted=false` (`MED-07`)! `+15` awards at `3★`; `+150` (`BONUS_MODULE_MASTERY_XP`) awards strictly on `capstonePassed`.
3. **All available PO options and sub-options:**
   - **Part 1 (Stage 5):** **Option A** (Pure `90%/95%`; delete Stage 5 `95%` text), **Option B** (Hard FE `95%` Stage 5 gate), **Option C** (Advisory `>=95%` Stage 5 goal + Stage 4 `>15%` remediation + backend `90%/95%` aggregate).
   - **Part 2 (Capstone `isCompleted`):** **`Cap-Option A`** (`1★` sets `is_completed = true` while keeping next module locked), **`Cap-Option B`** (`INCOMPLETE*`: `stars` + attempt + `+25 XP` only; `is_completed = false` until `>=95% & >=targetWpm`), **`Cap-Option C`** (`>=95%` any WPM sets `is_completed`, `>=95% & >=WPM` unlocks module).
4. **Technical advantages and disadvantages & `Cap-Option A` Deep Impact (`[Inferred / Technical Interpretation]`):**
   - **Part 1:** **Option B** creates a toxic UX inconsistency where a learner scoring `93%` (`1★` passing score per `D5_REVIEW_RESOLUTION#L50`) is trapped in Stage 5 loops locally. **Option C** retains `95%` as a clean motivational benchmark while keeping authoritative aggregated `90%/95%` grading consistent with `LearningService`.
   - **Part 2 (`Cap-Option A` & `Cap-Option C` High-Risk DDL Impact `HIGH-04`):** Because `LearningProgressEntity` has **only** `is_unlocked` and `is_completed` and `getLearningProgress#L155-L180` equates `capstoneProgress.isCompleted()` with module unlock & `100%` progress, **choosing `Cap-Option A` or `Cap-Option C` CANNOT work safely in `V3` DB without**:
     1. Authoring an authorized **`V5` Flyway DDL migration** adding `is_module_mastered` / `capstone_passed` to `learning_progress` (plus backfilling existing Capstone rows so historical unlocked users don't lose progression!), OR rewriting `getLearningProgress` to query `lesson_attempts` (`LessonAttemptRepository#L1-L17` has no passed-attempt query today!), **AND**
     2. Splitting `is_completed` vs `capstone_passed` across `LearningService#L155-L156,L180,L420,L621` plus new migration & repository integration tests (`V2ToV3...` style `V4->V5` tests).
   - Conversely, **`Cap-Option B`** matches `PED_CALC#L37-L41` (`INCOMPLETE*`), preserves **zero `V5` DDL**, preserves `LearningService#L155-L621` invariants (`100%` module bar reflects true Capstone mastery), and cleanly updates `4` D5 prose lines (`D5_REVIEW#L35`, `SCR-304#L31`, `ROADMAP#L152`, `DesignDecisions#L92`).
5. **Frontend impact:** Display Advisory `95%` banner in Stage 5 (`Option C`), show honest `INCOMPLETE*` / speed-short feedback on Capstone scorecard when `starsEarned >= 1 && !capstonePassed` (`Cap-Option B`).
6. **Backend impact:** Under Part 1 Option C + `Cap-Option B`, **`0` changes** to `LearningService` (`LearningServiceTest#L93-L161` stays green); under `Cap-Option A/C`: heavy `LearningService` & `LearningProgressEntity` refactor.
7. **Database and persistence impact:** **None under `Cap-Option B` (`V3` intact)**; **Mandatory `V5` Flyway DDL + data backfill under `Cap-Option A/C` (`HIGH-04`)**.
8. **API and compatibility impact:** `Cap-Option B` preserves `LessonCompletionResponse` (`15` args), `LearningProgressResponse` (`24` args), and `getLearningProgress` semantics cleanly.
9. **Curriculum and learning experience impact:** Avoids fake `100% (8/8)` mastery bars while Module 4's next stage/graduation remains locked (`Cap-Option A` UX confusion).
10. **Testing and regression requirements:** Keep `LearningServiceTest#L93-L161` `2★ < targetWpm` failure & `+25 XP` (`#L341`) tests passing (`Cap-Option B`); test advisory Stage 5 badge (`92%` passes regular lesson `1★`) and `INCOMPLETE*` Capstone scorecard messaging. If `Cap-Option A/C`, test fresh `V1–V5` and `V4->V5` backfill migrations.
11. **Dependencies on other PO decisions:** Depends on `M4-PO-02`; feeds `M4-PO-04`, `M4-PO-08` (and `M4-PO-05 CUR-VAL-12`).
12. **Your recommended option:** **Part 1 Option C + Part 2 `Cap-Option B`** (`[Recommendation]`).
13. **Risks if the decision is deferred:** Blocks D5 Stage 5 UX/copy resolution (`D-06`), leaves Capstone completion semantics contradictory across specs (`D-02`), and delays confirming whether a `V5` Flyway migration is required before Step 2.
14. **Additional clarification needed from the PO:** Confirm whether [`LearningService#L341`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L341) awarding `+25` `BONUS_FIRST_PASS_XP` on `starsEarned >= 1` even when a Capstone fails (`isPassed=false, isCompleted=false` under `Cap-Option B`, `MED-07`) should remain intact as encouraging attempt XP or wait until `isPassed=true` (`CUR-06`).

### 9.2 Option Comparison Table (`M4-PO-06`)

| Evaluation | Pt1: Opt A (`90/95` Clean) | Pt1: Opt B (Hard `95%` FE) | Pt1: Opt C (Advisory `95%` + Remed) | Pt2: `Cap-A` (`1★` Complete) | Pt2: `Cap-B` (`INCOMPLETE*`) | Pt2: `Cap-C` (`95%` Complete) |
|---|---|---|---|---|---|---|
| **Technical correctness** | High | **Breaks** `1★` spec (`D5#L50`) | **Highest** (code/spec aligned) | **Breaks `#L155`** without `V5` | **Highest** (exact V3 match) | Needs `V5` + service split |
| **User experience** | Clear | Frustrating lock-out loop | **Motivating & fair** | Shows `8/8 (100%)` while locked | **Honest** (`INCOMPLETE*` + `+25 XP`) | Mild (`<WPM` = `100%` locked) |
| **Backward compatibility** | High | Low | **Highest** | Low (needs `V5` backfill) | **Highest** (`0` code change) | Low (needs `V5` backfill) |
| **Implementation complexity** | Low (docs) | Medium | Low-Medium | **High** (`V5` + `LearningService`) | **Lowest** (docs/FE copy only) | **High** |
| **Database impact** | None | None | None | **`V5` DDL** (or `attempts` scan) | **None** | **`V5` DDL** |
| **Testing effort** | Low | Medium | Medium | High (`V4->V5` + API matrix) | Low-Medium | High |
| **Long-term maintainability** | High | Poor | **High** | Medium (dual status states) | **Highest** (single truth) | Medium |

### 9.3 Conclusion (`M4-PO-06`)
- **Recommended option:** **Part 1 Option C + Part 2 `Cap-Option B`** (`[Recommendation]`).
- **Reason:** Delivers the cleanest progression truth (`isCompleted == module mastery`), eliminates `V5` Flyway migration risk (`HIGH-04`), keeps `LearningService` (`90/95/98`) untouched, and harmonizes contradictory D5 completion prose cleanly.
- **Conditions or dependencies:** `M4-PO-05 CUR-VAL-12` pins JSON values to `90/95/98`; Step 2 D5 doc cleanup aligns `4` stale prose locations; PO clarifies Capstone `starsEarned >= 1` `+25` XP quirk (`#L341`, `CUR-06`) and Stage 4 Capstone remediation (`CUR-07`).
- **Risks:** Choosing `Cap-Option A` or `Cap-Option C` introduces a `V5` Flyway DDL requirement and blocks Step 2 on migration & backfill verification.
- **PO confirmation required:** Select **Part 1 (`Option A / B / C`)**, select **Part 2 (`Cap-Option A / B / C`)**, and confirm `#L341` `+25` XP on failed Capstone (`CUR-06`).

---

## 10. Detailed Review of `M4-PO-07` (`F5 Reset, Keyboard Shortcuts & Remediation Behavior`)

### 10.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Establishes one unambiguous keyboard/shortcut contract for 5-stage Learning Mode (`F5`, `Shift+F5`, `Ctrl+R`, `Ctrl+Shift+R`), Pause Modal handling (`INTERACTIONS#L62` vs `STATES#L69`), `>10s` confirmation rules, Stage 4 remediation resets/accounting, and isolates the pre-existing `resetSession()` bug (`BLK-04`).
2. **Verified current implementation (`[Verified Fact]`):**
   - Native WebView2 reload shortcuts disabled in [`lib.rs#L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src-tauri/src/lib.rs#L40); capture-phase listener runs in [`AppShell.tsx#L15`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/AppShell.tsx#L15) via [`useKeyboardShortcuts.ts#L15-L23`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L15-L23).
   - **Separated Existing Defects (NOT part of PO behavioral policy, MUST be fixed cleanly in authorized Step 2):**
     1. [`useKeyboardShortcuts#L18`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L18), [`TypingTestArena#L221`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L221), and [`TypingTestResults#L385`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestResults.tsx#L385) check `F5` **without `!e.shiftKey`** (and `#L385` omits `!e.altKey`), causing `Shift+F5` to collide with `F5` (`HIGH-05`).
     2. [`TypingTestArena#L154`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-test/components/TypingTestArena.tsx#L154) runs `if (engineState === 'RUNNING' && activeSeconds > 10)`, **bypassing `>10s` confirmation when `engineState === 'PAUSED'`**; and modals at `#L771,L828` lack `role="dialog"`, silently breaking `useKeyboardShortcuts#L41,L53` (`HIGH-05`).
     3. **Timed Stage 5 `resetSession()` Defect (`BLK-04`):** [`useTypingEngineStore.ts#L339`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L339) overwrites `targetText = extendedTargetText` during continuation while `#L126` saves `basePassage`; **`resetSession()` (`#L553,L560`) reads `targetText` instead of `basePassage`**, preserving concatenated text on reset!
     4. **Spec Conflict (`HIGH-06`):** [`INTERACTIONS#L62`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L62) suppresses `F5`/`Ctrl+R` in ALL modals, whereas [`STATES#L69`](file:///d:/Windows%20app/Typing%20Trainer/design/D5-learning-mode/LEARNING_MODE_STATES.md#L69) labels `[ Restart Stage (F5) ]` inside the Pause Modal and `#L63` binds `Ctrl+Shift+R` as Stage Restart fallback.
   - **Verified Rounding Line Correction (`AUD-10`):** [`metricCalculator.ts#L30-L32`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/core/metricCalculator.ts#L30-L32) rounds metrics (`roundToOneDecimal`), and [`useTypingEngineStore.ts#L531`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L531) rounds `elapsedSeconds`.
3. **All available PO options and sub-options:** Primary: **Option A (`Option 1`)** (`Stage-Scoped Reset`), **Option B (`Option 2`)** (`Full-Lesson Reset`), **Option C (`Option 3`)** (`Visual-Only Reset`). Plus explicit **10-Point Control Decisions (`#1`–`#10`)** in V3#L239-L249 (`F5` active, `F5` `PAUSED`, Pause Modal `F5`, `Shift+F5`, `Ctrl+R`, `Ctrl+Shift+R`, `>10s` scope, Stage 4 remediation reset target, Stage 4 remediation telemetry accounting, mandatory `Stages 1..k-1`/`F1`/`F2` preservation).
4. **Technical advantages and disadvantages (Coherent Contract Analysis):**
   - **Option C (`Visual-Only Reset`)** leaves prior Stage `k` errors and elapsed clock running — corrupting accuracy/WPM metrics (`unacceptable` pedagogically).
   - **Option B (`Always Stage 1`)** punishes a learner deep in Stage 4/5 (`F5` wipes 3+ minutes of `Stages 1–3`).
   - **Option A (`Option 1`: Stage Reset + `Shift+F5` Lesson Reset)** protects `Stages 1..k-1` snapshots while still offering intentional full restart.
   - **Evaluating `#1–#10` Control Interactions (`[Inferred / Technical Interpretation]`):**
     - **Why `#3 Strict Modal Suppression` wins over `Allow F5 Only in Pause Modal`:** Keeping `INTERACTIONS#L62` universal (`F5`/`Ctrl+R` strictly suppressed inside ALL `[role="dialog"]` modals, fixing `#L771,L828`, removing `(F5)` from `STATES#L69`) eliminates fragile modal-identity checks where a user pausing or viewing a confirm dialog accidentally triggers a restart loop (`HIGH-06`).
     - **Why `#6 Drop Ctrl+Shift+R` is mandatory with `#4 Shift+F5 = Lesson Restart`:** Binding `Ctrl+Shift+R = Stage Restart` (`#6 Alt 2`) while `Shift+F5 = Lesson Restart` (`#4 Alt 1`) inverts the mental model of the `Shift` modifier (`Shift` = Lesson on `F5`, yet `Shift` = Stage on `Ctrl+R`)! Dropping `Ctrl+Shift+R` (`Alt+R` + toolbar button instead) eliminates the contradiction.
     - **Why `#9 Exclude Remediation Telemetry` prevents gaming/distortion:** If Stage 4 `>15%` remediation (`SCR-303#L157`) enters aggregate telemetry (`#9 Alt 1`), remediation can artificially pad time or penalize accuracy unevenly across attempts; keeping remediation formative practice (`#9 Alt 2`) keeps Stages `1–5` scores strictly comparable across users.
     - **Clarifying `resetSession()` Separation:** Fixing `useTypingEngineStore.ts#L553,L560` (restoring `basePassage`) is an unambiguous implementation **bug fix** (`BLK-04`), NOT a PO policy toggle — all viable options require clean passage reset.
5. **Frontend impact:** Update `LearningMode` shortcut handler + `useLearningStore` raw snapshot stack (`Stages 1..k-1` immutable, Stage `k` resets via `basePassage`/re-init); fix `Arena#L154,L221`, `Results#L385`, `useKeyboardShortcuts#L18`, `#L771,L828` `role="dialog"`, and `resetSession()` `#L553,L560`; sum raw integer counts & `ms` across stages ONCE at Stage 5 via `metricCalculator#L30-L32` (`MED-04`).
6. **Backend impact:** None (Stage `k` resets and Stage 4 remediation stay strictly local until Stage 5 completion; `LearningService#L550` replay equality preserved when `#9 Exclude` is used).
7. **Database and persistence impact:** Zero DB change.
8. **API and compatibility impact:** Zero breaking API change (`passage` stays strictly deterministic under `#9 Exclude`).
9. **Curriculum and learning experience impact:** Learners can recover from a bad Stage 4/5 start (`F5`) without wiping `Stages 1–3`, while `>10s` guard in both `RUNNING` and `PAUSED` prevents accidental progress loss.
10. **Testing and regression requirements (Mandatory Vitest suite):**
    - `resetSession()` after `continuationPassage` (`#L339`) restores exact un-looped `basePassage` (`#L126`).
    - `F5` vs `Shift+F5` vs `Ctrl+R` (`!e.shiftKey && !e.altKey`) trigger exact scoped targets without browser reload (`lib.rs#L40`, `useKeyboardShortcuts#L18`).
    - `>10s` confirmation opens for BOTH `RUNNING` and `PAUSED` states (`Arena#L154` regression fix).
    - Universal `[role="dialog"]` modal suppression (`#3` if chosen) verified on Pause & Confirm dialogs.
    - Stage `k` `F5` preserves `Stages 1..k-1` raw integer snapshots, `VirtualKeyboard` collapse (`F2`), and finger hint toggle (`F1`); unrounded `Stages 1–5` summation matches single `metricCalculator#L30-L32` call.
11. **Dependencies on other PO decisions:** Depends on `M4-PO-02`; feeds `M4-PO-04` (if Stage 5 timed + Capstone remediation rule `HIGH-07`).
12. **Your recommended option:** **Option A (`Option 1`) + Controls `#1 Stage Reset w/ >10s`, `#2 Honor >10s in PAUSED`, `#3 Strictly Suppress F5/Ctrl+R in ALL Modals`, `#4 Bind Shift+F5 Lesson Restart`, `#5 Ctrl+R Stage Reset`, `#6 Drop Ctrl+Shift+R Fallback`, `#7 >10s Active Stage`, `#8 F5 Restarts Remediation Only`, `#9 Remediation Excluded From Telemetry`, `#10 Mandatory Preservation`** (`[Recommendation]`).
13. **Risks if the decision is deferred:** Leaves D5 modal/shortcut contradictions unresolved (`INTERACTIONS#L62` vs `STATES#L69` vs `#L63`), delays `useLearningStore` stage snapshot design, and risks timed Stage 5 shipping over the `resetSession()` bug (`BLK-04`).
14. **Additional clarification needed from the PO:** Explicitly confirm Pause Modal `F5` choice (`#3`), `Ctrl+Shift+R` resolution (`#6`), Stage 4 remediation accounting (`#8`, `#9`), and whether Capstones exclude Stage 4 remediation (`CUR-07`).

### 10.2 Option Comparison Table (`M4-PO-07`)

| Evaluation | Option A (`Option 1`: Stage Reset + Coherent Bundle) | Option B (`Option 2`: Always Lesson Reset) | Option C (`Option 3`: Visual-Only Reset) |
|---|---|---|---|
| **Technical correctness** | **Highest** (clean stage snapshot & `basePassage` invariant) | High (`Stages 1` clean) | **Broken** (retains prior timer & errors) |
| **User experience** | **Best** (`F5` recovers Stage `k`; `Shift+F5` restarts lesson) | Harsh (`F5` in Stage 5 wipes `Stages 1–4`) | Confusing (ghost timer/dirty metrics) |
| **Backward compatibility** | High (keeps `TypingTestArena` `>10s` semantics fixed cleanly) | Medium (differs from `STATES#L69`) | Low |
| **Implementation complexity** | Medium (`useLearningStore` snapshots + `5` targeted guards) | Low-Medium | Low (bad UX) |
| **Database impact** | None | None | None |
| **Testing effort** | High (10-control matrix + `basePassage` + raw sum tests) | Medium | Low |
| **Long-term maintainability** | **High** (clean modal & shortcut separation) | Medium | Poor |

### 10.3 Conclusion (`M4-PO-07`)
- **Recommended option:** **Option A (`Option 1`) + Controls `#1 Stage Reset w/ >10s`, `#2 Honor >10s in PAUSED`, `#3 Strictly Suppress F5/Ctrl+R in ALL Modals`, `#4 Bind Shift+F5 Lesson Restart`, `#5 Ctrl+R Stage Reset`, `#6 Drop Ctrl+Shift+R Fallback`, `#7 >10s Active Stage` (+ Lesson on `Shift+F5`), `#8 F5 Restarts Remediation Only`, `#9 Remediation Excluded From Telemetry`, `#10 Mandatory Preservation`** (`[Recommendation]`).
- **Reason:** Eliminates accidental data loss across `Stages 1–4`, resolves all `INTERACTIONS#L62` vs `STATES#L69` vs `Ctrl+Shift+R` shortcut collisions cleanly, keeps assessed Stage 5 scores uncorrupted by formative remediation, and isolates `resetSession()` (`BLK-04`) as a mandatory defect fix.
- **Conditions or dependencies:** Requires `M4-PO-02 Option C`; must coordinate Stage 4 remediation exclusion on Capstones with `M4-PO-04` (`CUR-07`); requires Step 2 `useTypingEngineStore#L553,L560` fix first.
- **Risks:** Mixing `#4 Shift+F5 = Lesson` with `#6 Ctrl+Shift+R = Stage` creates conflicting modifier expectations; mixing `#3 Allow Pause Modal F5` without auditing `INTERACTIONS#L62` breaks modal consistency.
- **PO confirmation required:** Approve **Option A (`1`)** + confirm explicit choices on Controls **`#1–#9`** (especially `#3`, `#4`, `#6`, `#8`, `#9`) + Capstone remediation scope (`CUR-07`).

---

## 11. Detailed Review of `M4-PO-08` (`Compatibility, Nullable stages, DTOs & Route Scope`)

### 11.1 14-Point Technical Evaluation
1. **What problem the decision solves:** Safely introduces multi-stage `stages[]`, `targetChords[]`, and `layoutId` across backend DTOs, Jackson deserialization, startup catalog validation, legacy `MOD1–3` UX, and `/learning` vs `/learning-mode` routing without breaking existing callers, tests, or `MOD1–3` startup (`BLK-05`).
2. **Verified current implementation (`[Verified Fact]`):**
   - `CurriculumCatalog.LessonDefinition#L21-L37` uses **`15` args** (`CurriculumRegistryTest#L54,L71,L90`); `LessonDetailResponse#L6-L33` uses **`26` args** (`LearningService#L206`, `LearningControllerTest#L58`); [`LessonProgressSummaryDto#L33-L58`](file:///d:/Windows%20app/Typing%20Trainer/backend/src/main/java/com/typingtrainer/learning/dto/LearningProgressResponse.java#L33-L58) uses **`24` args** (`LearningService#L120`).
   - `CurriculumRegistryTest#L16` and `LearningServiceTest#L73` use default **`new ObjectMapper()` (`FAIL_ON_UNKNOWN_PROPERTIES = true`)**.
   - **Nullable `stages` Jackson Hazard (`AUD-04`, `BLK-05`):** Normalizing `stages == null -> List.of()` inside `LessonDefinition`'s compact constructor executes during Jackson deserialization BEFORE `CurriculumRegistry.validateCatalog()` (`#L49,L54`), **destroying the distinction between omitted `"stages"` (`null` = legacy valid)** and **explicit `"stages": []` (empty list = `IllegalStateException` failure)**.
   - **Historical `MOD1–3` (`lessons-v1.json#L46-L453`):** `MOD1_LES06–08` declare unused `'j'`; `MOD2_LES10` and `MOD3_LES17–19` use undeclared `'t','c','n','x','b'`.
   - **Routing mismatch (`HIGH-08`):** [`App.tsx#L27,L40`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/App.tsx#L27), [`Sidebar#L61`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/Sidebar.tsx#L61), [`CommandPalette#L76,L83`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/CommandPalette.tsx#L76), [`TopUtilityBar#L20`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/components/layout/TopUtilityBar.tsx#L20), [`QuickPracticeCards#L33`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/QuickPracticeCards.tsx#L33), [`WeakKeyHeroBanner#L157`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/features/dashboard/components/WeakKeyHeroBanner.tsx#L157), and [`useKeyboardShortcuts#L98`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/hooks/useKeyboardShortcuts.ts#L98) all use **`/learning-mode`**, while [`LearningMode.tsx`](file:///d:/Windows%20app/Typing%20Trainer/desktop/src/pages/LearningMode.tsx#L1-L112) serves that route and D5 specifies **`/learning/*`** (`/learning` hits `App.tsx#L40` redirect!).
3. **All available PO options and sub-options:** Primary: **Option A (`Option 1`)** (`Immediate Strict Global Validation incl. MOD1–3`), **Option B (`Option 2`)** (`Strict Mod 4 Only; Permanent Grandfather MOD1–3`), **Option C (`Option 3`)** (`Hybrid Additive Compatibility + Strict Mod 4 Now + Scheduled MOD1–3 Phase B Cleanup`). Sub-Choice 1 (`MOD1–3` Legacy UX): **`Sub-1A`** (`Single-Stage Legacy UI`), **`Sub-1B`** (`"Stage 1/1"` inside `SCR-303` frame), **`Sub-1C`** (`Author 160 Stages Across MOD1–3 Upfront`). Sub-Choice 2 (`Route Compatibility`): **`Sub-2A`** (`Harmonize SPA to D5 /learning/* w/ /learning-mode Redirect`), **`Sub-2B`** (`Standardize D5 Docs on /learning-mode/* w/ optional /learning Redirect`).
4. **Technical advantages and disadvantages:**
   - **Option A** **crashes Spring Boot startup immediately** on unmodified `MOD1–3` (`BLK-05`). **Option B** permanently leaves `MOD1_LES06–08`, `MOD2_LES10`, `MOD3_LES17–19` unvalidated. **Option C** enforces full safety on Mod 4 now while scheduling clean `MOD1–3` Phase B remediation.
   - **Nullable-Stages Contract (Mandatory under Option C):** Keep `@Nullable List<StageDefinition> stages` un-normalized in `LessonDefinition`, reject `stages != null && stages.isEmpty()` (or `size != 5`) in `validateCatalog()`, normalize `null -> List.of()` strictly inside DTO mapping/post-validation accessor, preserve `15`-arg & `26`-arg overloads (`targetChords -> List.of()`, `layoutId -> "en-US-ANSI-65"`), and **freeze `24`-arg `LessonProgressSummaryDto`**.
   - **Sub-1 (`MOD1–3` Legacy UX):** **`Sub-1C`** creates an unnecessary `160`-stage authoring bottleneck blocking Mod 4 delivery; **`Sub-1B`** renders `"Stage 1/1"` inside one unified `SCR-303` component (`Sub-1A` hides stage counters cleanly on legacy lessons — `Sub-1B` avoids maintaining two separate drill shells).
   - **Sub-2 (`/learning` vs `/learning-mode`):** Both routes are strictly safe ONLY when wildcard fallback (`App.tsx#L40`) is never triggered for legacy bookmarks! **`Sub-2A`** brings code directly into compliance with approved D5 `PO-253-02-D01` (`/learning/*` + `<Navigate to="/learning" replace />`), whereas **`Sub-2B`** avoids editing `7` working TSX files & tests (`Sidebar`, `CommandPalette`, etc.) while updating D5 Markdown paths.
5. **Frontend impact:** Consumable `stages[]` (`0` = legacy `1/1`, `5` = multi-stage `1/5..5/5`), `targetChords[]`, `layoutId`; update `App.tsx`, nav callers, and shortcut tests per chosen `Sub-2`.
6. **Backend impact:** Additive fields & preserved `15`-/`26`-arg overloads in `LessonDefinition` & `LessonDetailResponse`; `validateCatalog()` distinguishes `null` vs `[]`; `24`-arg `LessonProgressSummaryDto` frozen.
7. **Database and persistence impact:** Zero DB change (legacy `MOD1–3` rows & progress preserved).
8. **API and compatibility impact:** Additive-only `GET /lessons/{lessonId}`; zero `GET /learning/progress` shape churn; backward-compatible Jackson `new ObjectMapper()` deserialization.
9. **Curriculum and learning experience impact:** Protects existing `MOD1–3` learners while elevating `MOD4` cleanly to 5-stage Shift mastery ahead of Phase B.
10. **Testing and regression requirements (`AUD-04`, `MED-06`):** Required tests: omitted `"stages"` (`null -> DTO []`), explicit `"stages": []` fail-fast startup rejection, stage count `!= 5` failure, `15`-/`26`-arg Java constructors, unchanged `24`-arg `LessonProgressSummaryDto`, plain `new ObjectMapper()` strictness, and route/redirect coverage (`/learning` & `/learning-mode`).
11. **Dependencies on other PO decisions:** Depends on `M4-PO-01, 02, 03, 05, 06` (`Batch 3 Rollout Synthesis`).
12. **Your recommended option:** **Option C (`Option 3`) + Sub-1B (or Sub-1A) + Sub-2A** *(with `Sub-2B` valid low-churn alternative)* (`[Recommendation]`).
13. **Risks if the decision is deferred:** Leaves Step 2 DTO signatures, Jackson backward compatibility, `MOD1–3` UX rendering, and `/learning` route design blocked.
14. **Additional clarification needed from the PO:** Explicitly choose **`Sub-1A / 1B / 1C`** (`MOD1–3` display before Phase B) and **`Sub-2A / Sub-2B`** (`/learning/*` vs `/learning-mode/*` route ownership, `CUR-08`).

### 11.2 Option Comparison Table (`M4-PO-08`)

| Evaluation | Option A (`Global Now`) | Option B (`Permanent Grandfather`) | Option C (`Hybrid Additive + Phase B`) |
|---|---|---|---|
| **Technical correctness** | **Breaks Startup (`MOD1–3`)** | Partial (`MOD1–3` defects frozen) | **Highest** (`null` vs `[]` cleanly enforced) |
| **User experience** | Blocked (`MOD1–3` fail) | Inconsistent Mod 1–3 bugs stay | **Smooth** (`Sub-1A/1B` unblocks Mod 4 now) |
| **Backward compatibility** | **Breaks** `MOD1–3` JSON | High | **Highest** (`15`/`26`-arg & `24`-arg freeze) |
| **Implementation complexity** | Huge (`MOD1–3` rewrite first) | Low-Medium | **Moderate** (post-validation normalization + overloads) |
| **Database impact** | None | None | **None** |
| **Testing effort** | Massive | Medium | Medium-High (`null` vs `[]` + `ObjectMapper` + routes) |
| **Long-term maintainability** | Good after rewrite | Poor (technical debt permanent) | **Highest** (clean Phase B roadmap) |

| Sub-Choice Dimension | `Sub-1A` (Legacy View) | `Sub-1B` (`Stage 1/1`) | `Sub-1C` (`160` Stages Now) | `Sub-2A` (`/learning/*`) | `Sub-2B` (`/learning-mode/*`) |
|---|---|---|---|---|---|
| **Rollout Velocity & Fidelity** | Fast; dual UI shells | **Fast; single unified `SCR-303`** | **Severe bottleneck** | **D5 spec compliant** (`7`-file edit + redirect) | Lowest code churn (updates D5 docs + redirect) |

### 11.3 Conclusion (`M4-PO-08`)
- **Recommended option:** **Option C (`Option 3`) + Sub-1B (or Sub-1A) + Sub-2A** *(with `Sub-2B` valid low-churn alternative)* (`[Recommendation]`).
- **Reason:** Prevents `MOD1–3` startup crashes (`BLK-05`), preserves Java constructor/Jackson compatibility (`AUD-04`), keeps `24`-arg summary DTO frozen, avoids a `160`-stage content bottleneck (`Sub-1C`), and eliminates the `/learning` -> `/` redirect trap (`HIGH-08`).
- **Conditions or dependencies:** Synthesizes `M4-PO-01, 02, 03, 05, 06`; compact constructor MUST keep `@Nullable stages` un-normalized until after `CurriculumRegistry.validateCatalog()`.
- **Risks:** Choosing `Option A` without rewriting `MOD1–3` first crashes backend tests/startup; normalizing `null -> List.of()` inside `LessonDefinition`'s compact constructor silently bypasses `"stages": []` rejection (`AUD-04`).
- **PO confirmation required:** Approve **Option C (`3`)**, choose **`Sub-1A / 1B / 1C`**, and choose **`Sub-2A / Sub-2B`** (`CUR-08`).

---

## 12. Cross-Decision Dependency Analysis

### 12.1 Verified V3 Edges vs. Newly Identified Missing Edges
V3 §8 ([`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L320-L353`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md#L320-L353)) accurately models the seven core prerequisite paths requested for audit:
- `M4-PO-03 -> M4-PO-01`, `M4-PO-03 -> M4-PO-05`, `M4-PO-03 -> M4-PO-08`, `M4-PO-03 -> M4-PO-04`
- `M4-PO-01 -> M4-PO-05`, `M4-PO-01 -> M4-PO-08`, `M4-PO-01 -> M4-PO-04`
- `M4-PO-02 -> M4-PO-06`, `M4-PO-02 -> M4-PO-07`, `M4-PO-02 -> M4-PO-08`, `M4-PO-02 -> M4-PO-04`
- `M4-PO-05 -> M4-PO-08`, `M4-PO-05 -> M4-PO-04`
- `M4-PO-06 -> M4-PO-04`, `M4-PO-06 -> M4-PO-08`
- `M4-PO-07 -> M4-PO-04` *(conditional on timed Stage 5)*

**Three Missing / Under-Emphasized Dependency Edges Uncovered by This Deep Review (`[Inferred / Technical Interpretation]`):**
1. **`M4-PO-06` (`CUR-VAL-12` Thresholds & Pt 1 Option C) <-> `M4-PO-05` (`CUR-VAL-12`):** `M4-PO-05` enforces hardcoded `90/95/98` equality inside `CUR-VAL-12` ONLY because `M4-PO-06` preserves `LearningService#L49-L51`. If PO were ever to choose dynamic JSON accuracy thresholds, `CUR-VAL-12` and `LearningService` would both change.
2. **`M4-PO-07` (`#8 & #9 Stage 4 Remediation`) -> `M4-PO-06` & `M4-PO-04`:** Whether Stage 4 remediation telemetry enters aggregate XP/accuracy (`#9`) directly impacts `M4-PO-06` passing integrity AND whether Stage 4 `Code/Math Symbols` inside Capstone `MOD4_LES32` triggers remediation at all (`HIGH-07`).
3. **`M4-PO-04` (`Stage 5 Timer & Passage Length`) -> `M4-PO-02` (`10,000`-ch Limit) & `M4-PO-08 Sub-2` (`Mastery Routes`):** Long timed Stage 5 passages (`Timer-180` + `continuationPassage`) constrain `useLearningStore`'s deterministic `passage` serialization (`LessonCompletionRequest#L39`), and Capstone flow uses `/learning/module/:id/mastery` (governed by `M4-PO-08 Sub-2`).

### 12.2 Approval Grouping & Ordering
- **Must Be Settled Before Downstream Decisions (`Batch 1 — Roots`):** **`M4-PO-03`** (keyboard/symbol inventory) and **`M4-PO-02`** (5-stage structure vs scalar text). Neither depends on any other M4 decision; they can be signed off in parallel, **before** finalizing `01, 04, 05, 06, 07, 08`.
- **Should Be Approved Together as Tightly Coupled Pairs:**
  - **`M4-PO-01` + `M4-PO-05`** (specifically `Sub-1A` vs `Sub-1B` `A–Z` unlock semantics & `KeyChordSpec`).
  - **`M4-PO-02` + `M4-PO-06` + `M4-PO-08`** (collectively lock the **Zero `V5` Migration Guarantee**: changing `M4-PO-06` to `Cap-Option A/C` invalidates zero-migration assumptions).
  - **`M4-PO-04` + `M4-PO-07` (`#8/#9` + `Timer-180`)** (aligns timed `basePassage` reset and Capstone remediation exclusion).
- **Decisions Most Independent:** No decision is 100% isolated (`M4-PO-07` is mostly independent once `M4-PO-02 Option C` locks 5 stages; `M4-PO-03 Sub-Choice C3` only couples heavily once `C2` is picked).

### 12.3 Mutually Incompatible Option Combinations *(DO NOT COMBINE)*

| # | Incompatible Pair | Exact Reason Combination Breaks Architecture / UX | Severity |
|---|---|---|---|
| **1** | **`M4-PO-03` `C2-Teach` + `C3-Compact-Esc`** | Teaching grave/tilde (`~`) while `Escape` stays primary Row 1 Col 1 pauses the session instead of typing grave unless undocumented `Fn+Esc` is required (`BLK-02`). | **Blocking** |
| **2** | **`M4-PO-02` Option A + `M4-PO-04` Option C** *(or `M4-PO-07 Option 1`)* | Scalar `practiceText` has no Stages `1–5`; `5`-stage Capstone (`M4-PO-04 C`) and Stage `k` `F5` reset (`M4-PO-07 1`) become impossible. | **Blocking** |
| **3** | **`M4-PO-01` Option A/B + `M4-PO-05` Option B (`Alt 2`)** | `CUR-VAL-08/09` structured chord & same-hand Shift validation requires `KeyChordSpec` (`M4-PO-01 Option C`). | **Blocking** |
| **4** | **`M4-PO-01 Sub-1A` + `M4-PO-05 Sub-1B`** *(or vice versa)* | `M4-PO-01` & `M4-PO-05` must share a single `A–Z` progression rule (`CUR-VAL-06/07` contradiction). | **Blocking** |
| **5** | **`M4-PO-08` Option A + unmodified `MOD1–3`** | Immediate global `CUR-VAL` crashes Spring Boot startup on existing `MOD1_LES06–08`, `MOD2_LES10`, `MOD3_LES17–19` (`BLK-05`). | **Blocking** |
| **6** | **`M4-PO-06` Option B + `D5_REVIEW#L50` (`1★` `90%`)** | Hard FE `95%` Stage 5 gate traps `90–94.99%` passing learners locally and contradicts backend `90%` passing tier. | **High** |
| **7** | **`M4-PO-06` `Cap-Option A/C` + Zero-`V5`-DDL Rollout** | `learning_progress` lacks `module_mastered`; `Cap-Option A/C` forces `V5` DDL + backfill or `lesson_attempts` refactor (`HIGH-04`). | **High** |
| **8** | **`M4-PO-07 #4` (`Shift+F5`=Lesson) + `#6` (`Ctrl+Shift+R`=Stage)** | Reverses meaning of `Shift` between `Shift+F5` (Lesson) and `Ctrl+Shift+R` (Stage), maximizing accidental wipes (`HIGH-06`). | **High** |
| **9** | **`M4-PO-07 #3` (`Allow Pause F5`) + strict `INTERACTIONS#L62`** | Unmodified modal suppression blocks Pause `F5` unless `INTERACTIONS#L62` & `TypingTestArena` `role="dialog"` rules are explicitly coordinated (`HIGH-06`). | **High** |
| **10** | **`M4-PO-01` `targetHand: THUMB` + `Sub-2B` (Dual L/R Spacebar)** | Without adding `LEFT_THUMB`/`RIGHT_THUMB`, `targetHand: LEFT \| RIGHT \| THUMB` cannot express `Sub-2B` thumb assignment (`MED-01`). | **Medium** |

### 12.4 Matrix of Choices Triggering Migrations, API Changes, or Progression Shifts

| Choice | Creates `V5` DB Migration? | Changes Public REST DTO / Routes? | Affects Existing `MOD1–4` User Progress? |
|---|---|---|---|
| `M4-PO-01 Option C` | No | Additive `targetChords[]`, `layoutId` (`GET /lessons/{id}`) | No |
| `M4-PO-02 Option B` | High risk (stage tables) | **Breaking** (`practiceText` removed) | Risk of progress disruption if IDs shift |
| `M4-PO-02 Option C` | **No (`V3` reused)** | Additive `@Nullable stages[]` (`GET /lessons/{id}`) | **Preserved** (`lessonId` keys intact) |
| `M4-PO-03 Option C` (`Bundle 2 Full65`) | No | `layoutId` value / keyboard UI only | No |
| `M4-PO-06 Cap-Option A / C` | **YES (`V5` DDL + backfill)** | Alters `isCompleted` vs `capstonePassed` semantics | **High** (requires `MOD1–4` Capstone backfill) |
| `M4-PO-06 Cap-Option B` | **No** | **None** | **Preserved** (`#L155-L621` intact) |
| `M4-PO-08 Option A` | No | Crashes `MOD1–3` startup until rewritten | Blocks legacy lessons |
| `M4-PO-08 Sub-2A` | No | Routes shift `/learning-mode` -> `/learning/*` (+ redirect) | Safe if redirect (`<Navigate>`) kept |

---

## 13. Consolidated Recommendation Matrix

| Decision | Recommended Option & Sub-Choices | Batch | DB Migration? | API / Route Churn | Key Prerequisite / Gate |
|---|---|---|---|---|---|
| **`M4-PO-01`** | **Option C** + **Sub-1B** (`A–Z` unlock) + **Sub-2C** *(or **Sub-2A**)* | Batch 2 | **None** | Additive `targetChords[]`, `layoutId` | `M4-PO-03` (`layoutId`, symbol scope) |
| **`M4-PO-02`** | **Option C** (`Hybrid stages[1..5] + fallback + atomic V3`) | **Batch 1 (Root)** | **None** | Additive `stages[]` | Enforce `passage <= 10,000` ch (`#L39`) |
| **`M4-PO-03`** | **Option C** + **Bundle 1** (`C1-Rem, C2-Dev, C3-Compact`) *OR* **Bundle 2** (`C1-Keep, C2-Teach, C3-Full65`) + mandatory `D2` 5 colors | **Batch 1 (Root)** | **None** | `layoutId` + UI matrix (if `Full65`) | Never mix `C2-Teach + C3-Compact-Esc` |
| **`M4-PO-04`** | **Option C** (`5` Assessed Stages) + **Timer-180** *(or **Untimed**)* + **RShift-Required** | **Batch 4 (Synth)** | **None** | Capstone `stages[1..5]` content | `M4-PO-01,02,03,05,06,07` + `BLK-04` fix |
| **`M4-PO-05`** | **Option B (`Alt 2`)** (`KeyChordSpec` + `CUR-VAL-01..12` + `90/95/98` lock) | Batch 3 | **None** | Startup validation only | Exact `Sub-1A/1B` sync w/ `M4-PO-01`; `M4-PO-08 C` |
| **`M4-PO-06`** | **Part 1 Option C** (Adv `95%` + Remed) + **Part 2 `Cap-Option B`** (`INCOMPLETE*`) | Batch 2 | **None** | **None** (`0` Java/API churn) | `M4-PO-02 Option C`; update 4 D5 prose lines |
| **`M4-PO-07`** | **Option A (`1`)** + `#1 Stage`, `#2 PAUSED`, `#3 Strict Modal Supp`, `#4 Shift+F5`, `#5 Ctrl+R`, `#6 Drop Ctrl+Shift+R`, `#7 Stage >10s`, `#8 Remed Only`, `#9 Exclude Remed`, `#10 Keep` | Batch 3 | **None** | **None** | Fix `BLK-04` (`#L553,L560`), `HIGH-05` (`#L154,L221`, `role="dialog"`) |
| **`M4-PO-08`** | **Option C (`3`)** + **Sub-1B** *(or **1A**)* + **Sub-2A** (`D5 /learning/*` + redirect; or **2B**) | Batch 3 (Rollout) | **None** | `@Nullable stages`, frozen `24`-arg DTO, SPA route sync | Keep `stages` `null` until after `validateCatalog()` |

---

## 14. Unresolved PO Questions

*(None of these `8` items invalidate V3; however, explicit PO confirmation avoids ambiguity when an implementation stage is later authorized.)*

1. **`CUR-01` (`M4-PO-01` + `LES25` `'J','Z'` Dead Targets):** Under `Sub-1B`, should `MOD4_LES25` replace `'J'`/`'Z'` with anchor left/right capitals actually typed in `LES25` practice text, or add sample `'J'`/`'Z'` words to `LES25` text?
2. **`CUR-02` (`M4-PO-01` `Sub-2B` Edge Case):** Only if the PO unexpectedly picks `Sub-2B` (`Left/Right` Spacebar half) instead of `Sub-2A`/`2C`, confirm expanding `targetHand` to distinguish `LEFT_THUMB` / `RIGHT_THUMB` and defining the exact Left-vs-Right thumb rule (e.g., opposite-thumb or user preference).
3. **`CUR-03` (`M4-PO-03` Bundle Choice):** Confirm **Bundle 1** (`C1-Remove + C2-DevOnly + C3-Compact-Esc`, keeping Learning UI minimal) vs **Bundle 2** (`C1-Keep + C2-Teach + C3-Full65`, matching full physical 65% matrix + updating `D7` `Escape`).
4. **`CUR-04` (`M4-PO-04` Stage 5 Timer):** Confirm **`Timer-180`** (`Roadmap#L196`, requires `continuationPassage` + `resetSession()` fix) vs **`Timer-Untimed`** (fixed `~750–900` ch passage, zero text looping).
5. **`CUR-05` (`M4-PO-05` Delimiter Scope):** `CUR-VAL-06` explicitly exempts `' '` (Space) delimiters; confirm whether literal `'\n'` (newline) in future multi-line code/stage strings is banned in Module 4 or treated identically as an exempt delimiter (`LOW-02`).
6. **`CUR-06` (`M4-PO-06` Failed Capstone `+25` XP Quirk):** Confirm keeping `LearningService#L341` unchanged (awarding `+25` `BONUS_FIRST_PASS_XP` on a `1★` or speed-short `2★` Capstone even though `isPassed=false` and `isCompleted=false` under `Cap-Option B`, `MED-07`), OR deferring `+25` XP until `isPassed=true` (requires Java test update).
7. **`CUR-07` (`M4-PO-04` <-> `M4-PO-07` Stage 4 Capstone Remediation):** Confirm that adaptive Stage 4 `>15%` remediation (`SCR-303#L157`) applies **only to regular learning lessons** and is **disabled on Capstone Exams (`L08, L16, L24, L32`, including `MOD4_LES32` Stage 4 `Code/Math Symbols`)** (`HIGH-07`).
8. **`CUR-08` (`M4-PO-08` `Sub-1` & `Sub-2` Preferences):** Confirm **`Sub-1A` vs `Sub-1B`** for `MOD1–3` display before Phase B, and **`Sub-2A` (`/learning/*` SPA sync) vs `Sub-2B` (`/learning-mode/*` doc sync)**.

---

## 15. Implementation and Migration Impact

### 15.1 Recommended Zero-Migration Blueprint *(Planning Reference Only — NOT Authorized)*
Under the recommended selections (`M4-PO-01 C`, `M4-PO-02 C`, `M4-PO-03 C`, `M4-PO-04 C`, `M4-PO-05 B`, `M4-PO-06 Pt1-C + Cap-B`, `M4-PO-07 A`, `M4-PO-08 C`):
- **Database Schema & Flyway (`0` migrations):** `V1–V4` remain untouched; `V3` `learning_progress` (`is_unlocked`, `is_completed`) and `lesson_attempts` (`is_passed`, `capstone_passed`), `V4` fingerprint separation (`LearningService#L307-L322`), and existing user `MOD1–4` history stay `100%` intact.
- **Backend (`backend/src/main/java/...` & `lessons-v1.json`):**
  - Add `KeyChordSpec`, `StageDefinition`, `@Nullable targetChords`, `@Nullable layoutId`, `@Nullable stages` (kept `null` through `CurriculumRegistry.validateCatalog()`, normalized only after validation) while retaining `15`-arg `LessonDefinition` & `26`-arg `LessonDetailResponse` constructors and `24`-arg `LessonProgressSummaryDto` unchanged.
  - Add `CUR-VAL-01..12` validators scoped strictly to Mod 4 (`MOD1–3` untouched until Phase B).
  - Repair `MOD4_LES25–32` JSON (`73`+ structured `targetChords[]`, `5` stages each, `MOD4_LES30` symbols per `C1`, `MOD4_LES32` full taught-key + balanced `RightShift` alpha mastery).
- **Frontend (`desktop/src/...`):**
  - Fix mandatory pre-existing defects ahead of 5-stage Learning rollouts: `useTypingEngineStore.ts#L553,L560` (`basePassage` reset, `BLK-04`), `TypingTestArena.tsx#L154` (`PAUSED >10s` guard) & `#L771,L828` (`role="dialog"`), and `!e.shiftKey`/`!e.altKey` checks (`useKeyboardShortcuts#L18`, `Arena#L221`, `Results#L385`, `HIGH-05`).
  - Build `useLearningStore` orchestrating Stages `1–5` with raw integer & active-`ms` snapshots (`metricCalculator#L30-L32` invoked once at Stage 5) and deterministic `passage <= 10,000` ch serialization.
  - Update `VirtualKeyboard.tsx` (`PO-253-02-D04` 5-color palette, `LeftShift`/`RightShift`, `F`/`J` homing bumps, Spacebar `Sub-2`, shifted chord highlight, plus dedicated grave/tilde, `Escape`, and nav/arrow keys if `C3-Full65`).
  - Synchronize `/learning/*` vs `/learning-mode/*` routes (`Sub-2A`/`2B`) without broken bookmarks.
- **Governance Spec Cleanup:** Align D5 docs (`4` stale `95%` lines, `4` stale `1★` Capstone completion lines, `INTERACTIONS#L62`/`STATES#L69`/`#L63`, D7 `Escape` if `Full65`), plus mark `LOW-01` predecessor docs (`Audit`, `PO Review`, `Reconciliation Report`, `V2`) for future governance notice.

### 15.2 Contrast If Non-Recommended High-Impact Options Are Selected
- Selecting **`M4-PO-06 Cap-Option A` or `Cap-Option C`** forces a **`V5` Flyway DDL migration** + existing user Capstone backfill + refactoring `LearningService#L155-L156,L180,L420,L621` (`HIGH-04`).
- Selecting **`M4-PO-08 Option A`** blocks startup until all `160` stages and historical defects across `MOD1–3` (`lessons-v1.json#L46-L453`) are authored and corrected (`BLK-05`).
- Selecting **`M4-PO-03 C2-Teach + C3-Full65`** adds physical `Full65` `VirtualKeyboard.tsx` geometry refactoring and `D7` specification alignment.

---

## 16. Final Governance Assessment

| Governance / Control Item | Status (Unchanged — Preserved Verbatim) | Independent Audit Verification |
|---|---|---|
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Preserved unmodified |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Preserved unmodified |
| **`REV-03`** | **NOT AUTHORIZED** | Open platform/packaging gates remain closed |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** | Remains withheld pending `REV-03` & verification |
| **`Stage 2.5.3 Step 2`** | **NOT AUTHORIZED** | Remains unauthorized pending PO sign-off & work order |
| **`Stage 2.5.3 Steps 3–4`** | **NOT AUTHORIZED** | Remains unauthorized |
| **`M4-PO-01` through `M4-PO-08`** | **PENDING PO APPROVAL** | All options & sub-options remain `100%` unchecked in `V3` |
| **`PO-253-02`** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING ONLY** | Governs D2 `5`-color palette, SVG direction & opposite-hand Shift spec only |

### Read-Only Compliance Statement
- **Existing Files & Git Integrity:** Zero edits performed on [`STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md`](file:///d:/Windows%20app/Typing%20Trainer/design/planning/stage_2_5/STAGE_2_5_3_MODULE_4_PO_DECISION_SHEET_V3.md), predecessor docs, source code, `lessons-v1.json`, SQL scripts, DTOs, dependencies, or tests. Zero builds, migrations, test runners, or Git mutations executed.
- **Decision Readiness Verdict:** **`V3` IS READY FOR EXPLICIT PRODUCT OWNER DECISION SIGN-OFF** using the Consolidated Recommendation Matrix (§13), Incompatible Pairs Safeguard (§12.3), and Unresolved Clarifications (§14) documented in this review. **Implementation remains strictly unauthorized until explicit written PO approval is recorded.**

**STOPPED — Independent V3 Deep PO Technical Review complete. Waiting for explicit Product Owner decisions and authorization instructions.**
