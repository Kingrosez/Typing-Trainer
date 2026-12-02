# Next Stage Implementation Breakdown — Stage 2.5.3 (Learning Mode & Curriculum)

**Project:** Typing Trainer (Phase 3)  
**Target Stage:** Stage 2.5.3 — Learning Mode & Touch-Typing Curriculum (`SCR-301`–`SCR-304`)  
**Status:** Proposed Sequential WBS — Awaiting Product Owner Authorization

---

## 1. Execution Dependency Flow

```mermaid
flowchart LR
    G["PO Decision Gate<br/>(PO-253-01..09)"] --> S1["Step 1: Flyway V3, Learning API,<br/>XP/Eligibility Fix & WebView2 Guard"]
    S1 --> S2["Step 2: Learning Store, Star<br/>Evaluator & Engine Regressions"]
    S2 --> S3["Step 3: SCR-301 Roadmap &<br/>SCR-302 Briefing + SVG Hand Rig"]
    S3 --> S4["Step 4: SCR-303 Drill, SCR-304<br/>Mastery Scorecard & SQLite E2E"]
```

---

## 2. Step-by-Step Breakdown

### Step 1: Flyway `V3` Schema, Curriculum Catalog, Backend Learning API, Integrity Fixes & Native WebView2 Guard

- **Objective:** Establish authoritative backend persistence, deterministic star/capstone/diminishing-XP logic, REST contracts, V2-to-V3 SQLite upgrade safety, XP/Benchmark cross-layer integrity fixes (`GAP-09`, `GAP-10`), `GAP-07` non-misleading disabled CTA guard, and native WebView2 reload protection (`GAP-13`).
- **Files Created:**
  - `backend/src/main/resources/db/migration/V3__create_learning_mode_schema.sql` (`learning_progress`, `lesson_attempts` per `PO-253-01` Option A)
  - `backend/src/main/resources/curriculum/lessons-v1.json` (immutable 32-lesson curriculum definition)
  - `backend/src/main/java/com/typingtrainer/learning/` (`CurriculumRegistry.java`, `LearningProgressEntity.java`, `LessonAttemptEntity.java`, repositories, DTOs, `LearningService.java`, `LearningController.java`)
  - Backend test classes covering unit scoring/capstone gating, timezone day-boundary diminishing returns, MockMvc validation/idempotency, fresh + V2->V3 migration tests, and `TypingSessionService` benchmark boundary parity (`"CODE"`/`"CUSTOM"` exclusion + 15s decision + `isPayloadIdentical`).
- **Files Modified & Reused:**
  - Reuses `GamificationService.java`, `TypingSessionService.java` / `TypingSessionRepository.java`, `KeyTelemetryEntity`, `RequestTokenFilter.java`, `GlobalExceptionHandler.java`.
  - Fixes `TypingSessionService.java:142-156, 272-286` (`GAP-10` `"CODE"` exclusion & `PO-253-07` eligibility parity) and `resultsAnalytics.ts:126-216` / `standardCorpora.ts` / `TypingTestResults.tsx:173, 443-487` (`GAP-09` estimate vs awarded labeling + D3/D5 XP parity; `GAP-07` disabled/informational CTA per `PO-253-08`).
  - Modifies `desktop/src-tauri/src/lib.rs` (and `Cargo.toml` only if explicitly approved under `PO-253-09`) to suppress WebView2 browser reload accelerators (`F5`, `Ctrl+R`) while preserving `Ctrl+1..8`, `F1`, `Esc` (`GAP-13`).
  - Updates `DATABASE.md` and `API_CONTRACT.md`.
- **Explicitly Excluded From Stage 2.5.3 Steps (Deferred Stages):**
  - `GAP-11` (`DashboardService` V1 `user_settings` persistence — zero migration required, deferred to Settings/Cleanup stage).
  - `GAP-12` (`Sidebar.tsx` hardcoded XP/level, `StatusBar.tsx` `"Phase 1"` label, legacy `TypingTest.tsx` removal — deferred to Cross-Arena Cleanup stage).
  - `GAP-08` (Persistent IndexedDB/`localStorage` offline outbox & startup flush — deferred to Stage 2.5.5).
  - Phase 6 Skill Drills (`SCR-402`), Phase 7 Developer Mode (`SCR-501..503`).
- **Gate Check:** `mvn -f backend/pom.xml test` passes 100% (including existing 98 tests + new Learning & V3 migration + benchmark eligibility parity tests); `cargo check` passes cleanly.

---

### Step 2: Frontend Learning State, Curriculum Catalog, Star Evaluator & Engine Integration

- **Objective:** Build strictly typed TypeScript services/stores and prove zero engine regression for untimed learning drills and multi-word backspacing.
- **Files Created:**
  - `desktop/src/features/learning-mode/types.ts`
  - `desktop/src/features/learning-mode/data/curriculumCatalog.ts`
  - `desktop/src/features/learning-mode/utils/starRating.ts`
  - `desktop/src/features/learning-mode/store/useLearningStore.ts`
  - `desktop/src/services/api/learningService.ts`
  - Unit tests for star threshold parity, diminishing-returns preview labels, untimed completion, and multi-word backspace + telemetry aggregation parity.
- **Files Reused:**
  - `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`, `metricCalculator.ts`, `telemetryCollector.ts`, `apiClient.ts`.
- **Gate Check:** `npm --prefix desktop run typecheck`, `npm --prefix desktop run lint`, and `npm --prefix desktop test -- --run` pass with 0 failures.

---

### Step 3: `SCR-301` Curriculum Roadmap & `SCR-302` Lesson Briefing (+ SVG Hand Placement Guide)

- **Objective:** Replace `/learning-mode` placeholder with full curriculum roadmap and pre-drill anatomical hand placement briefing in Light & Dark themes.
- **Files Created:**
  - `desktop/src/features/learning-mode/components/CurriculumRoadmap.tsx` (`SCR-301`)
  - `desktop/src/features/learning-mode/components/LessonBriefing.tsx` (`SCR-302`)
  - `desktop/src/features/learning-mode/components/AnatomicalHandGuide.tsx` (pure React + SVG multi-finger placement, optional compact side-profile posture inset, D2 5-color palette + non-color labels, & Module 4 opposite-hand `Shift` chords per `PO-253-02` Option A `APPROVED FOR DESIGN AND TECHNICAL PLANNING`; implementation remains **not authorized**)
  - `desktop/src/features/learning-mode/LearningModeRoute.tsx`
  - RTL component tests for module locking, Capstone `1`-star vs `2`-star status display, lesson selection, keyboard focus, and light/dark parity.
- **Files Modified:**
  - `desktop/src/pages/LearningMode.tsx` (mounts `LearningModeRoute`)
  - `desktop/src/App.tsx` (registers nested `/learning-mode/*` routes + optional `/learning/*` redirect per PO-253-03)
- **Gate Check:** Vitest + RTL tests pass; `1440 × 900` dark and light screenshots of `SCR-301` and `SCR-302` verified clip-free.

---

### Step 4: `SCR-303` Interactive Drill Stage, `SCR-304` Mastery Results & Real SQLite E2E Verification

- **Objective:** Deliver live untimed lesson drills with `F1` finger hints and bounded viewport, implement `SCR-304` lesson/module mastery scorecard, verify Dashboard synchronization, and run Playwright CDP + real backend SQLite persistence E2E.
- **Files Created:**
  - `desktop/src/features/learning-mode/components/LearningDrillArena.tsx` (`SCR-303`)
  - `desktop/src/features/learning-mode/components/LessonMasteryResults.tsx` (`SCR-304`)
  - RTL & integration tests covering Pause (`Esc`), `F1` hint toggle without focus loss, lesson completion -> HTTP 201 sync, Capstone unlock transition, and retry UX.
  - Standing Playwright E2E + CDP `longtask` (`<= 50ms`) verification script & real Spring Boot JAR + clean SQLite persistence test script for Learning Mode.
- **Files Modified & Reused:**
  - Reuses `viewportLineChunker.ts` and `useTypingEngineStore.ts`.
  - Extends `desktop/src/features/typing-test/components/VirtualKeyboard.tsx` conservatively with backward-compatible optional props (`fingerZonesEnabled`, `activeFingerHighlight`, `showHomingRidges`).
  - Updates `PROJECT_STRUCTURE.md` if new directory conventions require documentation.
- **Gate Check:** Zero regressions in existing 275 FE + 98 BE tests; all new unit/integration/E2E/CDP checks green; real SQLite `learning_progress`, `lesson_attempts`, `typing_sessions`, `key_telemetry`, and `user_gamification` verified; `1440 × 900` dark/light screenshots verified for `SCR-303` and `SCR-304`.

---

## 3. Effort Estimation

| Workstream / Step | Estimated Effort | Notes |
| :--- | :--- | :--- |
| Step 1: Flyway V3, Curriculum Catalog, Backend API, XP/Benchmark Parity & Native `F5` Guard | **1.50 person-days** | Includes V2->V3 SQLite test coverage, `GAP-09`/`GAP-10` contract alignment, and WebView2 protection |
| Step 2: Frontend Store, Star Utilities, API Service & Engine Regressions | **0.75 person-days** | Engine core itself requires zero new architecture |
| Step 3: `SCR-301` Roadmap & `SCR-302` Briefing + SVG Hand Rig | **1.25 person-days** | Clean responsive layout & accessible SVG vector hands |
| Step 4: `SCR-303` Drill, `SCR-304` Mastery Scorecard, Real SQLite & CDP E2E | **1.25 person-days** | Includes `1440 × 900` dark/light visual & real DB checks |
| **Core Stage 2.5.3 Total** | **4.75 person-days** | Slightly above the initial `STAGE_2_5_IMPLEMENTATION_BREAKDOWN.md` 4-day baseline due to explicit SVG hand rig & native WebView2 guard |
| Optional Cross-Module Guards (`PO-253-05`: `GAP-07` CTA Guard + `PO-253-07` UI Sprint Badges) | **+0.25 person-days** | `GAP-08`, `GAP-11`, and `GAP-12` remain explicitly deferred outside Stage 2.5.3 |

*(Note: Estimates reflect engineering effort for modular implementation + full test verification, assuming single-maintainer sequential execution with zero unapproved third-party dependencies.)*
