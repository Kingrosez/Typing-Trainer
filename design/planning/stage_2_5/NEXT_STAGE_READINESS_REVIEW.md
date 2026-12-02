# Next Stage Readiness Review (Post-Stage 2.5.2)

**Project:** Typing Trainer (Phase 3)  
**Date:** 2026-11-25  
**Review Status:** Readiness Assessment Only — Awaiting Product Owner Authorization

---

## 1. Repository & Architecture Discovery Inventory

### 1.1 Implemented Application Modules & Assets

| Layer | Module / Path | Current State |
| :--- | :--- | :--- |
| **Desktop Shell** | `desktop/src/components/layout/` (`AppShell.tsx`, `Sidebar.tsx`, `TopUtilityBar.tsx`, `CommandPalette.tsx`, `StatusBar.tsx`) | Implemented navigation shell, command palette, theme switcher, and shortcuts (`useKeyboardShortcuts.ts`). Sidebar XP card (`Sidebar.tsx:128-152`) and StatusBar version label (`StatusBar.tsx:68`) remain static placeholders. |
| **Dashboard (`SCR-101`)** | `desktop/src/features/dashboard/` (`Dashboard.tsx`, `WeakKeyHeroBanner.tsx`, `QuickPracticeCards.tsx`, `RecentSessionsTable.tsx`) | Implemented and backed by `GET /api/v1/dashboard/summary` (W-01..W-11 widgets, Recharts trend, weak-key banner, recent sessions). |
| **Typing Engine Core** | `desktop/src/features/typing-engine/` (`useTypingEngineStore.ts`, `metricCalculator.ts`, `typingStateMachine.ts`, `keystrokeClassifier.ts`, `telemetryCollector.ts`, `useMonotonicTimer.ts`, `useKeystrokeCapture.ts`, `types.ts`) | Implemented and verified (`0.039 ms` mean / `0.113 ms` p99). Supports `'typing-test'`, `'learning-mode'`, and `'developer-mode'` session modes; supports omitted `targetDurationSeconds` for untimed completion; allows unrestricted `handleBackspace()`. |
| **Typing Test (`SCR-201..203`)** | `desktop/src/features/typing-test/` (`TypingTestRoute.tsx`, `TypingTestConfigurator.tsx`, `TypingTestArena.tsx`, `TypingTestResults.tsx`, `VirtualKeyboard.tsx`, `viewportLineChunker.ts`, `resultsAnalytics.ts`, `corpora/standardCorpora.ts`) | Implemented and verified end-to-end against SQLite. Legacy `<textarea>` `TypingTest.tsx` and `/test-selector` (`TypingTestSelector.tsx`) remain in tree. |
| **Frontend API Client** | `desktop/src/services/api/` (`apiClient.ts`, `sessionService.ts`, `types.ts`, `dashboardTypes.ts`) | Implemented typed wrapper enforcing `X-Request-Token` and clean response error propagation. |
| **Tauri Native Host** | `desktop/src-tauri/` (`lib.rs`, `backend/manager.rs`, `Cargo.toml`, `tauri.conf.json`, `capabilities/default.json`) | Supervises Spring Boot child process (`start_backend`, `get_backend_connection`, `get_app_data_dir`). Only `core:default` permission granted; `tauri-plugin-dialog` not installed; WebView2 `put_AreBrowserAcceleratorKeysEnabled(FALSE)` not yet configured. |
| **Spring Boot Backend** | `backend/src/main/java/com/typingtrainer/` (`config/`, `common/exception/`, `typing/`, `dashboard/`, `recommendation/`, `gamification/`) | Modular monolith bound to `127.0.0.1`, request token protected. Implements session persistence, telemetry aggregation, weak-key WPI calculations, and gamification XP/streak/diminishing-returns helpers. |
| **SQLite + Flyway Schema** | `backend/src/main/resources/db/migration/` (`V1__create_initial_schema.sql`, `V2__create_dashboard_schema.sql`) | Verified intact: `typing_sessions`, `user_settings`, `user_profile`, `user_gamification`, `user_reward_ledger`, `key_telemetry`. No `V3` migration exists yet. |

### 1.2 Implemented vs. Unimplemented Frontend Routes (`desktop/src/App.tsx`)

| Route | Component | Status | Shortcut / Entry Points |
| :--- | :--- | :--- | :--- |
| `/`, `/dashboard` | `Dashboard` | **Implemented** | `Ctrl+1`, Sidebar |
| `/typing-test` | `TypingTestRoute` | **Implemented** | `Ctrl+2`, Sidebar, `QuickPracticeCards`, Command Palette |
| `/test-selector` | `TypingTestSelector` | **Legacy** | Converts run to `custom` instead of modern `SCR-201` |
| `/learning-mode` | `desktop/src/pages/LearningMode.tsx` | **Placeholder** | `Ctrl+3`, Sidebar (`Learning`), `QuickPracticeCards`, Command Palette |
| `/skill-drills` | `desktop/src/pages/SkillDrills.tsx` | **Placeholder** | `WeakKeyHeroBanner.tsx:118`, `TypingTestRoute.tsx:115-118` (stubbed to `/`), Sidebar |
| `/developer-mode` | `desktop/src/pages/DeveloperMode.tsx` | **Placeholder** | Sidebar, `QuickPracticeCards` |
| `/typing-games` | `desktop/src/pages/TypingGames.tsx` | **Placeholder** | Sidebar |
| `/analytics` | `desktop/src/pages/Analytics.tsx` | **Placeholder** | Sidebar |
| `/achievements` | `desktop/src/pages/Achievements.tsx` | **Placeholder** | Sidebar |
| `/settings` | `desktop/src/pages/Settings.tsx` | **Partial UI** | Sidebar, Command Palette (`mechanicalSoundEnabled` lacks Web Audio implementation) |

### 1.3 Cross-Module & Feature Dependencies

1. **Engine Reuse Chain:** `Learning Mode (D5)` and `Developer Mode (D7)` both depend directly on `desktop/src/features/typing-engine/` (`useTypingEngineStore`, `metricCalculator`, `telemetryCollector`) and `VirtualKeyboard.tsx` / `viewportLineChunker.ts` delivered in Stage 2.5.2.
2. **Gamification Loop Already Primed:** `GamificationService.java` already implements `applyDiminishingReturns(adjustedBaseXp, attemptNumberToday)` (`<= 3: 100%`, `4–5: 50%`, `6+: 0%`) and `awardReward(...)` with `reward_event_id` idempotency — waiting specifically for Learning Mode attempt tracking to invoke it.
3. **Weak-Key Telemetry Pipeline:** `KeyTelemetryEntity` / `key_telemetry` collects key accuracy and latency across all session modes (`session_mode = 'LEARNING_MODE'` will enrich Dashboard weak-key recommendations `W-05` / `WeakKeyHeroBanner`).
4. **Navigation & Unblocked User Flows:** Activating `/learning-mode` immediately makes `Ctrl+3`, the Sidebar `"Learning Mode"` nav item, and Dashboard `"Learning Path"` quick-practice entry points functional.

---

## 2. Identification of the Next Planned Project Stage

### Identified Stage: **Stage 2.5.3 — Learning Mode & Touch-Typing Curriculum (D5: `SCR-301` to `SCR-304`)**

#### Authoritative Documentation Evidence
1. **`STAGE_2_5_IMPLEMENTATION_BREAKDOWN.md` (§1.1, §2):** Explicitly defines Stage 2.5 in sequential sub-stages where **Stage 2.5.3 (Learning Mode & Curriculum — D5, SCR-301..304, 4 person-days)** follows Stage 2.5.2 (Typing Test Arena), precedes/parallels Stage 2.5.4 (Developer Mode), and leads into Stage 2.5.5 (Cross-Arena Integration & Release Gates).
2. **`STAGE_2_5_ACCEPTANCE_CRITERIA.md` (§3.4):** Explicitly specifies measurable acceptance criteria for Stage 2.5.3 (`SCR-301..304`, 32 lessons across 4 progressive modules, 0–3 star mastery scoring, daily diminishing XP returns, capstone module gating).
3. **`IMPLEMENTATION_ROADMAP.md` (§1, §2 Phase 5):** Orders **Phase 5: Learning Mode & Touch-Typing Curriculum (`SCR-301`–`SCR-304`, Flyway `V3`)** immediately after Phase 4 (Typing Test Arena) and before Skill Drills (Phase 6) and Developer Mode (Phase 7).

#### Why Stage 2.5.3 Should Execute Next (Rather Than Developer Mode or Skill Drills)
- **Zero wasted engine rework:** `useTypingEngineStore` already exposes `'learning-mode'`, untimed passage-completion termination (`targetDurationSeconds === undefined`), and unrestricted backspacing—meaning Learning Mode can compose cleanly on top of Stage 2.5.2's newly verified engine before architectural drift sets in.
- **Unlocks dormant backend logic:** `GamificationService.applyDiminishingReturns` was built in Stage 2.5.1/V2 specifically for Learning Mode replay protection and has zero active callers today.
- **Closes the primary beginner onboarding gap:** Right now the app supports timed speed tests (`SCR-201..203`) and analytics (`SCR-101`), while `/learning-mode` (`Ctrl+3`) renders a placeholder.
- **Owns Flyway V3 cleanly:** Stage 2.5.1 closed with Option A (no V3 migration). Establishing Learning Mode schema in V3 preserves alignment with `IMPLEMENTATION_ROADMAP.md` and `DATABASE.md`.

#### User-Facing Functionality Delivered
- **SCR-301 Curriculum Roadmap:** 4 progressive modules, 32 structured lessons, sequential/unlock progression (`isUnlocked`, 0–3 stars, WPM/Accuracy bests, mastery completion %, overall XP & streak context).
- **SCR-302 Lesson Briefing:** New keys introduced badge row, finger assignment breakdown, interactive SVG anatomical hand placement guide showing exact resting/reach fingers, pedagogical goal (`minimumWpm`, `targetAccuracy`), and launch controls.
- **SCR-303 Interactive Drill Stage:** Untimed line-chunked drill using Stage 2.5.2's typing engine, live character correctness, non-blocking finger-hint pill (`F1` toggle or dynamic next-key hand/finger cue on `VirtualKeyboard`), pause overlay (`Esc`), and restart/abort handling.
- **SCR-304 Module Mastery & Assessment:** Dedicated Capstone & lesson assessment view showing star rating (`0–3`), accuracy & WPM threshold evaluation, mastery gate check (requiring `>= 2` stars on Capstone to unlock next module), XP breakdown with daily diminishing returns visibility, and next-lesson/retry actions.

#### Explicit Out-of-Scope Exclusions
- Stage 2.5.4 Developer Mode (`SCR-501..503`, code snippet library, smart indentation completion).
- Skill Drills (`SCR-402` / Phase 6), Typing Games (Phase 8), Deep Analytics & Achievements screens (Phase 9).
- Web Audio mechanical sound engine (Settings / Phase 10) unless PO explicitly prioritizes it.
- Any cloud sync, online accounts, Ollama/LLM coaching, Meshy/Blender 3D asset runtime downloads (Three.js/WebGL), or system-wide keylogging.

---

## 3. Outstanding Issues Register, Dependencies & Resolution Timing

### 3.1 Prerequisite Readiness

| Prerequisite | Status | Notes |
| :--- | :--- | :--- |
| **Stage 2.5.2 formal acceptance** | **Met** | Steps 1–4 closed and verified (`275/275` FE, `98/98` BE). |
| **Typing Engine untimed & multi-word backspace readiness** | **Verified Present** | `useTypingEngineStore.ts:350-361, 399-471` completes untimed passages on final character and permits multi-word backspace while retaining `hasDiagnosticError` & `corrected` node state. |

### 3.2 Outstanding Issues Register & Cross-Issue Dependency Map

| Issue ID | Scope & Exact Files / Services Affected | Issue Dependencies | Resolution Timing | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **`GAP-13`** | **WebView2 Reload Protection (`F5`/`Ctrl+R`):** `desktop/src-tauri/src/lib.rs`, `desktop/src-tauri/Cargo.toml` (`tauri = 2.12.6`), `desktop/src/hooks/useKeyboardShortcuts.ts`, `LearningDrillArena.tsx` | Independent of backend; pairs with frontend capture-phase listener in `LearningDrillArena` / `App.tsx` | **Stage 2.5.3 Step 1** *(Required)* | Prevents accidental in-drill `F5`/`Ctrl+R` WebView2 reloads discarding untimed Learning progress (`D5_REVIEW_RESOLUTION.md` Finding 6) while keeping `F1` and `Ctrl+1..8` active. |
| **`GAP-09`** | **XP Authority & Estimate Labeling:** `desktop/src/features/typing-test/utils/resultsAnalytics.ts:188-216`, `desktop/src/features/typing-test/components/TypingTestResults.tsx:161-174, 215-217, 443-487`, `GamificationService.java:67-113`, `TypingSessionService.java:185-186, 253-260`, `DashboardService.java:52-76`, new `LearningService.java` / `LessonMasteryResults.tsx` | `GAP-08` outbox & `LearningService` milestone rewards both depend on backend `GamificationService` remaining the sole XP authority | **Stage 2.5.3 Step 1 & Step 4** *(Required Contract)* | Establishes a single authoritative XP contract: frontend never presents an unconfirmed estimate (`+100` PB mismatch / `1.25x` tier error / raw vs correct chars) as `"Awarded"`; Learning scorecard reads `xpEarned` strictly from server `POST` response (estimates marked pending until sync). |
| **`GAP-10`** | **Benchmark Eligibility Matrix & `"CODE"` Corpus Leak:** `TypingSessionService.java:142-156, 272-286`, `TypingSessionRepository.java:21-30`, `DashboardService.java:127, 211`, `desktop/src/features/typing-test/utils/resultsAnalytics.ts:126-182`, `desktop/src/features/typing-test/corpora/standardCorpora.ts:201-207`, `TypingTestConfigurator.tsx:195, 261`, `TypingTestResults.tsx:205` | Shares `TypingSessionService.submitSession` & `resultsAnalytics.ts` with `GAP-09` | **Stage 2.5.3 Step 1** *(Backend `"CODE"` fix + PO-253-07 parity)* | `TypingSessionService.java:145` currently fails to exclude `"CODE"` from `isOfficialBenchmark = true`. Fixing `"CODE"` exclusion immediately prevents corrupted PB rows without altering approved rules; 15s Sprint vs 60s Official PB matrix aligns after `PO-253-07`. |
| **`GAP-07`** | **Weak-Key Practice Navigation Stub:** `TypingTestRoute.tsx:115-118`, `TypingTestResults.tsx:923-934`, `WeakKeyHeroBanner.tsx:118`, `desktop/src/pages/SkillDrills.tsx:66` | Depends on future **Phase 6 Skill Drills (`SCR-402`)** | **CTA Guard in Stage 2.5.3 Step 1 (or Cleanup); Skill Drills Explicitly Deferred to Phase 6** | Replace misleading silent `/` redirect in `SCR-203` (and dead buttons on `SkillDrills.tsx`) with an explicit disabled + informational tooltip/banner until Skill Drills exists; do **not** implement Skill Drills in Stage 2.5.3. |
| **`GAP-11`** | **Daily Goal Persistence (`user_settings`):** `DashboardService.java:27, 36, 297-328`, V1 `user_settings` table (`V1__create_initial_schema.sql:17-20`), future `UserSettingsEntity`/`Repository` | Enhances long-term consistency across sessions; NOT functionally required for Learning Mode unlock/scoring | **Explicitly Deferred** *(Cleanup / Phase 10 Settings; **zero migration needed**)* | Daily goal defaults cleanly to `20` min on launch and triggers `+150 XP` daily goal bonus; fixing later reuses existing V1 `user_settings` table with zero Flyway migration. |
| **`GAP-12`** | **Gamification Chrome & Legacy UI Cleanup:** `Sidebar.tsx:128-158` (hardcoded `Level 1 • Novice`), `StatusBar.tsx:68` (`"Phase 1"` label), obsolete `desktop/src/features/typing-test/TypingTest.tsx` + `index.ts:1` + `TypingTest.test.tsx:4` | Sidebar reactive badge would consume `UserStatusDto` (`GAP-09` backend source of truth); `StatusBar`/`TypingTest.tsx` are completely independent | **Explicitly Deferred** *(Dedicated Cross-Arena Cleanup / Stage 2.5.5)* | Zero functional dependency on Stage 2.5.3 (`SCR-301..304` display live XP/level directly). Keeping cleanup separate prevents unrequested Stage 2.5.3 scope creep. |
| **`GAP-08`** | **Persistent Offline Outbox (`R-04` / `D3` Finding 6):** `desktop/src/services/api/sessionService.ts`, `TypingTestResults.tsx:179-223`, `AppProviders.tsx`, future `OfflineOutboxService` | Depends on `GAP-09` (server-authoritative XP on drain) and sequential FIFO locking rules for Learning unlocks | **Explicitly Deferred** *(Stage 2.5.5 Cross-Arena Hardening)* | Local in-component retry in `SCR-203` / `SCR-304` suffices during offline backend recovery while localhost Spring Boot is supervised by Tauri; deferred IndexedDB/`localStorage` queue & startup drain documented for Stage 2.5.5. |

---

## 4. Product Owner Decisions Required Before Stage 2.5.3 Authorization

Implementation of Stage 2.5.3 **must remain paused** until the Product Owner resolves the following open design & scope choices:

| Decision ID | Topic | Options | Agent Recommendation |
| :--- | :--- | :--- | :--- |
| **PO-253-01** | **Flyway `V3` Migration Scope** | **Option A:** Learning-only `V3__create_learning_mode_schema.sql` (`learning_progress`, `lesson_attempts`), saving Developer Mode tables for `V4`.<br>**Option B:** Combined `V3__create_practice_arenas_schema.sql` (`learning_progress`, `lesson_attempts`, `developer_snippets`, `developer_snippet_stats`). | **Recommend Option A.** Avoids creating unapproved/unused Developer Mode DDL in SQLite prematurely and matches `DATABASE.md`. |
| **PO-253-02** | **SCR-302–304 Hand & Keyboard Visualization (`30 Nov 2026` Decision Record)** | **Option A (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`):** React + semantic multi-layer SVG anatomical hand rig + synchronized 65% `VirtualKeyboard` (D2 5-color `Mint/Cream/Rose/Lavender/Slate` + non-color cues; optional non-mandatory Ghost Hand SVG in `SCR-303`; optional compact side-profile posture SVG in `SCR-302`; retained `SCR-304` mini-hand hover; `D01`–`D06` authority). Rejects Three.js/R3F, raster sprites, Rive/Lottie (zero new dependencies). | **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`** (`2026-11-30`; planning direction only — does **not** authorize implementation; target frame performance must be measured once implementation is separately authorized). |
| **PO-253-03** | **Primary Frontend Route Structure** | **Option A:** Preserve `/learning-mode` (`Ctrl+3`, `Sidebar.tsx`, `QuickPracticeCards.tsx`) with nested routes `/learning-mode/lesson/:lessonId`, `/learning-mode/lesson/:lessonId/drill`, `/learning-mode/module/:moduleId/mastery` + `/learning/*` redirect alias.<br>**Option B:** Change all existing routes/shortcuts from `/learning-mode` to `/learning`. | **Recommend Option A.** Preserves existing Stage 1/2 shell routes and keyboard shortcuts without breaking Dashboard cards. |
| **PO-253-04** | **REST API Endpoint Prefix & Contract (`API_CONTRACT.md` §7)** | **Option A:** Standardize on `/api/v1/learning/progress` and `POST /api/v1/learning/lessons/{lessonId}/complete` (per `STAGE_2_5_API_AND_DATABASE_PLAN.md` §4.2, handling both standard lessons and Capstone lessons `08`/`16`/`24`/`32`) and update `API_CONTRACT.md`.<br>**Option B:** Retain legacy `/api/v1/lessons/{lessonId}/progress` paths in `API_CONTRACT.md` §7. | **Recommend Option A.** Cleanly separates Curriculum progression from Typing Sessions while allowing atomic lesson + session + XP evaluation. |
| **PO-253-05** | **Cross-Module Carry-Over Inclusion Scope** | **Option A:** Include required Stage 2.5.3 prerequisites (`GAP-13` WebView2 guard, `GAP-09` XP authority/preview alignment, `GAP-10` `"CODE"` fix + PO-253-07 eligibility parity, and `GAP-07` non-misleading disabled CTA) in Stage 2.5.3 Step 1, while keeping `GAP-08`, `GAP-11`, and `GAP-12` **explicitly deferred**.<br>**Option B:** Fix only `GAP-13` and `GAP-09` in Stage 2.5.3 and hold `GAP-07` / `GAP-10` for a separate hotfix/cleanup stage before Stage 2.5.3. | **Recommend Option A.** Fixes the `"CODE"` benchmark corruption bug (`GAP-10`) and prevents misleading XP/CTA UX without touching deferred `GAP-08`/`11`/`12`. |
| **PO-253-06** | **32-Lesson Curriculum Source of Truth** | **Option A:** Authoritative immutable static curriculum registry in backend JSON resource + mirrored/fetched frontend TypeScript definition (validated by lesson ID enum & backend rules; zero hardcoded DB seed drift).<br>**Option B:** Seed 32 static lesson text rows directly into SQLite `lessons` table in `V3`. | **Recommend Option A** (optionally paired with a proposed `GET /api/v1/learning/curriculum` endpoint hydrated from classpath JSON so SQLite stores user state only). |
| **PO-253-07** | **15s Sprint vs. 60s Official Benchmark Classification (`GAP-10`)** | **Option A (D3 + D4 Harmonized):** Split explicitly: `60s` (`COMMON \| QUOTES`, `>= 95.0%` Acc, `<= 2` pauses, `<= 60.0s` pause duration) = **Official All-Time 60s PB** (`SCR-203` PB banner + Dashboard `best60sWpm`); `15s` (`COMMON \| QUOTES`, `>= 95.0%` Acc, specify `<= 2 / <= 60s` or `0` pauses) = **Official 15s Sprint Benchmark** (Dashboard `best15sWpm` `W-09`, badged clearly on `SCR-201`/`SCR-203` as `"15s Sprint Benchmark"` rather than ineligible). Immediately exclude `"CODE"` & `"CUSTOM"` in `TypingSessionService`.<br>**Option B (Strict D4 60s-Only):** Mark `15s` `isOfficialBenchmark = false` in `TypingSessionService.java:147`, keep only `60s` (`COMMON \| QUOTES`, `>= 95%`, `<= 2` pauses, `<= 60s`) as official benchmark, and retire/relabel `best15sWpm`. | **Recommend Option A** (with `15s` pause rule: `<= 2` pauses & `<= 60s`, matching 60s safety, or `0` pauses if PO prefers stricter sprints). Preserves both Dashboard `W-09` and D4 60s All-Time PB without contradicting either spec. |
| **PO-253-08** | **`GAP-07` Weak-Key CTA Behavior Until Phase 6** | **Option A:** Render `btn-practice-weak-keys-cta` on `SCR-203` (and `SkillDrills.tsx:66` `"Select Drill Set"`) as `disabled` with clear status label/tooltip `"Skill Drills (Coming in Phase 6) — Weak keys saved to Dashboard"`.<br>**Option B:** Route to `/skill-drills` displaying the weak key query summary in a read-only banner noting drills unlock in Phase 6. | **Recommend Option A** for `SCR-203` + informational Phase 6 banner on `/skill-drills` (for `WeakKeyHeroBanner`), preventing dead clicks everywhere. |
| **PO-253-09** | **WebView2 Native Accelerator Crate Policy (`GAP-13`)** | **Option A:** Use `tauri = 2.12.6` built-in window/webview APIs if exposed without modifying `Cargo.toml`; if COM `ICoreWebView2Settings::put_AreBrowserAcceleratorKeysEnabled(FALSE)` is required on Windows, approve adding `[target.'cfg(windows)'.dependencies] webview2-com` cleanly in `Cargo.toml` during Step 1.<br>**Option B:** Rely solely on frontend `keydown` capture-phase `preventDefault()` until Rust dependency review. | **Recommend Option A** (attempt zero-crate Tauri 2.12.6 API first; request crate sign-off only if compiler check confirms COM crate is needed). |
