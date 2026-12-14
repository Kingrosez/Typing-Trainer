# Post-Stage 2.5.2 Reconciliation Report

**Project:** Typing Trainer (Phase 3)  
**Stage Closed:** Stage 2.5.2 — Typing Test Arena (Steps 1–4)  
**Date:** 2026-11-25  
**Review Scope:** Post-closure reconciliation only (no Step 5 invented; zero application source changes performed)

---

## 1. Executive Closure Summary

Stage 2.5.2 (**Typing Test Arena**) has been formally completed and accepted across all four approved implementation steps defined in `design/planning/stage_2_5/STAGE_2_5_IMPLEMENTATION_BREAKDOWN.md`:

1. **Step 1 — Engine Foundation Hardening:** Headless timing, state transitions, keystroke classification, text normalization, metric calculation, and bounded key telemetry collector (`0.039 ms` mean / `0.113 ms` p99 at 150 WPM synthetic benchmark).
2. **Step 2 — SCR-201 Typing Test Configurator:** Duration presets, corpus selection, difficulty tiers, custom text modal, and session handoff into the live engine.
3. **Step 3 — SCR-202 Live Typing Arena:** D-03 bounded 5-line `240px` (`48px` line height, `<= 20` DOM line nodes) passage viewport, live WPM/accuracy/consistency telemetry, pause/resume modal, virtual keyboard guide, and REV-13/14/15/15A/18/19/20 resolutions.
4. **Step 4 — SCR-203 Results Scorecard & Backend Synchronization:** Post-test scorecard fitting `1440 × 900` dark and light themes without vertical clipping (`hasVerticalScrollbar: false`, `isFullyContainedInMain: true`), progression chart, keystroke breakdown, weak-key diagnostics, idempotent `POST /api/v1/sessions` synchronization, and verified SQLite persistence.

### Observed Verification Baseline at Stage 2.5.2 Closure

All checks below are recorded from the verified Stage 2.5.2 Step 4 closure execution:

| Verification Check | Observed Result | Source Evidence |
| :--- | :--- | :--- |
| Frontend Unit & Component Tests (`npm --prefix desktop test -- --run`) | **31 / 31 files, 275 / 275 tests passed**, 0 failures | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| Backend Tests (`mvn -f backend/pom.xml test`) | **98 / 98 tests passed**, 0 failures, 0 errors (`BUILD SUCCESS`) | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| TypeScript Check (`npm --prefix desktop run typecheck`) | **0 errors** | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| ESLint Check (`npm --prefix desktop run lint`) | **0 errors** (4 pre-existing warnings; 2 from legacy `TypingTest.tsx`) | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| Production Frontend Build (`npm --prefix desktop run build`) | Clean production bundle | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| Real Backend + Clean SQLite E2E (`desktop/scripts/verify-real-backend-persistence.mjs`) | Exit code `0` against Spring Boot JAR + SQLite `backend/target/test.db` on port `8089`; HTTP `201 Created`, `Saved offline` UI badge, `typing_sessions` / `key_telemetry` / `user_reward_ledger` populated, duplicate session resubmission confirmed idempotent (`count = 1`, `ledger = 1`) | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |
| SCR-203 Visual Verification (`desktop/scripts/capture-scr203-screenshots.mjs`) | Exit code `0` at `1440 × 900` (`scr203_dark_scorecard.png`, `scr203_light_scorecard.png`), `hasVerticalScrollbar: false`, `isFullyContainedInMain: true`, Personal Best banner visible | `STAGE_2_5_2_STEP_4_COMPLETION_REPORT.md` |

---

## 2. Step-by-Step Reconciliation Against Reports & PO Review Findings

| Step / Finding | Approved Requirement | Implemented & Verified State | Status |
| :--- | :--- | :--- | :--- |
| **Step 1 & REV-01..05, REV-08 (D-07)** | Monotonic timing excluding pause intervals; explicit FSM transitions; IME composition/dead-key handling; bounded keystroke latency without per-key HTTP | Implemented in `desktop/src/features/typing-engine/` (`metricCalculator.ts`, `typingStateMachine.ts`, `keystrokeClassifier.ts`, `telemetryCollector.ts`, `useMonotonicTimer.ts`, `useKeystrokeCapture.ts`, `useTypingEngineStore.ts`). | **Complete** |
| **Step 2 (SCR-201)** | Configurator supporting presets (`15s`, `30s`, `60s`, `120s`), standard/custom corpora, difficulty tiers, launch to SCR-202 | Implemented in `desktop/src/features/typing-test/components/TypingTestConfigurator.tsx` and `corpora/standardCorpora.ts`; wired via `TypingTestRoute.tsx`. Dynamic modifier text mutation & native `.txt` import remain deferred (see §5). | **Mostly Complete** |
| **Step 3 & REV-14** | Exactly 5 complete lines (`48px` line height, `240px` viewport window), zero clipped partial 6th line or horizontal clipping | Resolved in `viewportLineChunker.ts` and `TypingTestArena.tsx` (`<= 20` rendered line DOM nodes per D-03). | **Complete** |
| **Step 3 & REV-15, REV-15A** | Consistency formula: `N >= 10`, lower bound `20 ms` inclusive, upper bound `3 * median` inclusive, pause intervals excluded, Population SD (divisor `N`), `clamp(100 - CV * 100, 0, 100)`, `0.0%` for `CV >= 1.0`, `N/A` for `N < 10` | Implemented and verified in `desktop/src/features/typing-engine/core/metricCalculator.ts`. | **Complete** |
| **Step 3 & REV-13, REV-18, REV-19, REV-20** | Accuracy numerator/denominator parity (`correctStrokes / totalStrokes`), fake-clock timer tests, pause/resume exclusion, completion on timer expiry and passage exhaustion | Verified in engine core unit tests and Step 3 completion/review reports. | **Complete** |
| **Step 4 (SCR-203)** | Scorecard showing Net/Gross WPM, Accuracy, Consistency, Character breakdown, PB status, XP earned, progression chart, weak-key diagnostics, action bar, and real SQLite sync | Implemented in `TypingTestResults.tsx`, `resultsAnalytics.ts`, `sessionService.ts`, and verified against live Spring Boot + SQLite (`POST /api/v1/sessions`). | **Complete (with noted UI/preview discrepancies in §5)** |

---

## 3. Architecture, Security & Database Reconciliation

### Verified Architecture Compliance

- **Local-First Boundary:** Spring Boot binds exclusively to `127.0.0.1` (`backend/src/main/resources/application.yml`, `BackendStartupListener.java`). Tauri supervises the backend child process via `desktop/src-tauri/src/backend/manager.rs`.
- **Request Protection:** Per-launch `X-Request-Token` enforced by `RequestTokenFilter.java`; `CorsConfig.java` maintains restrictive local CORS rules.
- **Dev Global Guard:** Exposure of `window.__apiClient` (`desktop/src/services/api/apiClient.ts`) and `window.__typingEngineStore` (`desktop/src/features/typing-test/TypingTestRoute.tsx`) is strictly gated behind `Boolean(import.meta.env?.DEV)`.
- **Keystroke Isolation:** Zero per-keystroke network calls; `useTypingEngineStore` processes all character evaluation locally and dispatches one idempotent `POST /api/v1/sessions` submission upon `COMPLETED`.
- **Database Schema Integrity:** Flyway `V1__create_initial_schema.sql` and `V2__create_dashboard_schema.sql` remain intact and unmodified; Stage 2.5.1 closed under Option A (zero schema changes), and Stage 2.5.2 persisted cleanly into V2 `typing_sessions`, `key_telemetry`, `user_gamification`, and `user_reward_ledger`.

---

## 4. Completed Requirements Summary

- [x] Deterministic headless typing engine separated from React UI presentation (`desktop/src/features/typing-engine/`).
- [x] Monotonic elapsed time tracking excluding `PAUSED` intervals (`useMonotonicTimer.ts`).
- [x] Official D4 consistency metric (`20ms <= iki <= 3 * median`, `N >= 10`, Population SD divisor `N`) (`metricCalculator.ts`).
- [x] Bounded per-key telemetry capture respecting D-01/D-02 (`<= 100` unique keys) and overflowing safely without crashing (`telemetryCollector.ts`).
- [x] SCR-201 Typing Test Configurator UI with dark/light theme support (`TypingTestConfigurator.tsx`).
- [x] SCR-202 Live Typing Arena with D-03 `240px` 5-line windowed chunker, pause modal, focus recovery, and virtual keyboard (`TypingTestArena.tsx`, `viewportLineChunker.ts`, `VirtualKeyboard.tsx`).
- [x] SCR-203 Results Scorecard with Recharts progression visualization, keystroke counts, weak-key breakdown, and clean `1440 × 900` fit (`TypingTestResults.tsx`, `resultsAnalytics.ts`).
- [x] Real Spring Boot + SQLite session submission, idempotent retry protection (`session_id` & `reward_event_id` PK), and immediate Dashboard reflection (`TypingSessionService.java`, `DashboardService.java`, `GamificationService.java`).

---

## 5. Partially Completed, Deferred, Technical Debt & Spec Discrepancies

The table below distinguishes verified gaps observed directly in code from items intentionally deferred by roadmap scope.

| ID | Category | Discrepancy / Gap | Observed Evidence | Classification & Impact |
| :--- | :--- | :--- | :--- | :--- |
| **GAP-01** | Spec vs Code (SCR-201) | **Dynamic Passage Modifiers Inactive:** Toggling `punctuation`, `numbers`, and `capitalization` updates UI toggles and `(Customized Modifiers)` display label, but `getNormalizedPassage(corpus, difficulty, customText)` returns static tier strings without dynamically injecting/stripping punctuation, numbers, or casing. | `TypingTestConfigurator.tsx`, `standardCorpora.ts` | **Partial Implementation.** Low risk to engine stability; affects expected test variety on SCR-201. |
| **GAP-02** | Deferred (SCR-201) | **Missing 5th Corpus, Locale & Native File Import:** D4 §3.2 `Random Practice Text` generator, §3.4.2 `EN-US`/`EN-UK` dialect switch, and `.txt` file import are not implemented; `@tauri-apps/plugin-dialog` is not installed in `package.json` or `Cargo.toml`. | `standardCorpora.ts`, `desktop/package.json`, `desktop/src-tauri/Cargo.toml` | **Deferred.** Should be tracked cleanly; native `.txt` import requires Tauri plugin approval. |
| **GAP-03** | Spec vs Code (SCR-202) | **Pace Car Collected But Unused:** `ActiveTestConfig.paceCar` is configured in SCR-201 and typed in `desktop/src/features/typing-test/types.ts:50`, but `TypingTestArena.tsx` never reads or renders a ghost cursor. | `desktop/src/features/typing-test/types.ts:50`, `TypingTestArena.tsx` | **Partial / Spec Gap.** Non-blocking functionally, but presents an inert toggle to users in SCR-201. |
| **GAP-04** | Spec vs Code (SCR-202) | **No 500ms HUD Throttle & Different Backspace/Extra Model:** D4 §4.1 calls for 500ms live HUD metric throttling and `Extra (Overtyped)` state, whereas actual `useTypingEngineStore` updates metrics immediately on keystroke, omits overtype insertion, and allows unrestricted multi-word backspacing. | `useTypingEngineStore.ts`, `LIVE_TYPING_INTERFACE_SPECIFICATION.md` | **Intentional Divergence / Note.** Current engine behavior already handles rapid input (`0.039 ms` mean) and directly satisfies D5 Learning Mode's multi-word backspace requirement. |
| **GAP-05** | Spec vs Code (SCR-202 / Shell) | **Local Zen Mode vs Global Peripheral Dimming:** `TypingTestArena` toggles a local `isZenMode` hiding arena HUD chrome only, instead of dimming `AppShell` sidebar/top bar/status bar to 20% opacity (D4-03) or reading `useShellStore.zenMode`. | `TypingTestArena.tsx`, `AppShell.tsx`, `useShellStore.ts` | **Partial Implementation.** Visual polish item. |
| **GAP-06** | Deferred (SCR-202 / Settings) | **Virtual Keyboard Miss Flash, Homing Ridges & Audio:** `VirtualKeyboard.tsx` lacks a 120ms coral red error flash and tactile F/J homing ridge indicators; `mechanicalSoundEnabled` in `TopUtilityBar`/`Settings` has no live Web Audio synthesizer wired yet. | `VirtualKeyboard.tsx`, `TopUtilityBar.tsx`, `Settings.tsx` | **Deferred.** Mapped to Stage 2.5.3+ visual polish and Phase 10 Settings. |
| **GAP-07** | Routing Stub (SCR-203) | **Weak-Key Practice CTA Routes to Dashboard:** `TypingTestRoute.tsx:115-118` routes `onPracticeWeakKeys` back to `/` (Dashboard) while `WeakKeyHeroBanner.tsx:118` navigates to `/skill-drills?keys=...`, whose `"Select Drill Set"` button (`SkillDrills.tsx:66`) has no click handler because Skill Drills (`SCR-402`) is unimplemented. | `TypingTestRoute.tsx:115-118`, `TypingTestResults.tsx:923-934`, `WeakKeyHeroBanner.tsx:118`, `SkillDrills.tsx:66` | **Expected Dependency Block.** Misleads SCR-203 users until Skill Drills is built; should present a disabled/informational state until Phase 6. |
| **GAP-08** | Reliability Tech Debt (`R-04` / `D3` Finding 6) | **No Persistent Offline Outbox:** `TypingTestResults.tsx:179-223, 395-407` holds failed `POST /api/v1/sessions` payloads solely in React state for manual retry, with no IndexedDB/`localStorage` queue, exponential backoff, or startup recovery flush in `AppProviders`. | `TypingTestResults.tsx:179-223`, `STAGE_2_5_RISK_REGISTER.md` (`R-04`), `D3_REVIEW_RESOLUTION.md:96-105` | **Deferred Reliability Debt (Medium Risk).** Leaving SCR-203 or closing the app after a transient save failure loses session persistence. |
| **GAP-09** | Spec vs Code (XP Preview vs Backend) | **XP Authority & Preview Mismatch:** `resultsAnalytics.ts:199-216` computes preview XP using `Math.floor(rawCharacters / 5)`, `1.25x` at `>= 95%`, omits the `< 80%` `0.50x` tier (`uses 0.75x`), and adds a synthetic `+100` PB bonus, while `TypingTestResults.tsx:173, 443, 466, 487` displays `displayXp` without distinguishing unconfirmed estimates from awarded backend XP. Backend `GamificationService.java:67-113` authoritatively computes `correctCharacters / 5.0` (`HALF_UP`), `1.20x` (`95–97.9%`), `0.50x` (`< 80%`), and `TypingSessionService.java:185-186, 253-260` awards adjusted XP with no `+100` PB ledger bonus. | `resultsAnalytics.ts:199-216`, `TypingTestResults.tsx:173, 215-217`, `GamificationService.java:67-113`, `TypingSessionService.java:185-186, 253-260` | **Spec-Code & UX Contract Discrepancy.** SQLite remains authoritative on HTTP `201`, but optimistic/offline UI states display divergent or mislabeled estimates. |
| **GAP-10** | Spec vs Code (Benchmark Eligibility) | **3-Way Benchmark Eligibility Conflict & Backend `"CODE"` Leak:** `TypingSessionService.java:142-156` checks `if ("CUSTOM".equalsIgnoreCase(corpusType)) return false;` and **fails to exclude `"CODE"`** (sent by `TypingTestResults.tsx:205`), allowing 60s/15s Code tests with `>= 95%` accuracy into `isOfficialBenchmark = true` / `best15sWpm` / `best60sWpm`. Additionally, backend marks `15s` runs (`0` pause checks) eligible per `DashboardService.java:211` / `D3_REVIEW_RESOLUTION.md:46`, whereas frontend `standardCorpora.ts:205-207` & `resultsAnalytics.ts:144-160` restrict official eligibility strictly to `duration === 60` and `common | quotes`, and `isPayloadIdentical` (`TypingSessionService.java:272-286`) skips comparing `corpusType`, `pauseCount`, and `cumulativePauseSeconds`. | `TypingSessionService.java:142-156, 272-286`, `DashboardService.java:127, 211`, `TypingTestResults.tsx:149-157, 205`, `resultsAnalytics.ts:143-182`, `standardCorpora.ts:205-207` | **High-Priority Integrity Defect + PO Alignment Gap.** Requires fixing backend `"CODE"` exclusion & harmonizing 15s Sprint vs 60s Official PB matrix. |
| **GAP-11** | Backend Persistence Tech Debt | **In-Memory Daily Goal Target:** `DashboardService.java:27, 36, 298` keeps `dailyGoalMinutes` in an in-memory instance field (`DEFAULT_DAILY_GOAL_MINUTES = 20`) instead of persisting `DAILY_GOAL_SETTING_KEY` into the existing V1 `user_settings` table (`V1__create_initial_schema.sql:17-20`). No Settings JPA entity/repository exists yet. | `DashboardService.java:27, 36, 297-328`, `V1__create_initial_schema.sql:17-20` | **Technical Debt (Zero Migration Needed).** Custom daily goals reset to `20` on backend restart; fix requires no new Flyway migration. |
| **GAP-12** | UI / Legacy Cleanup | **Hardcoded Chrome & Legacy Typing Prototype:** `Sidebar.tsx:128-158` hardcodes `Level 1 • Novice`, `XP: 0 / 100`, and `0d` instead of binding to `UserStatusDto`; `StatusBar.tsx:68` reads `"Typing Trainer Desktop Shell (Phase 1)"`; obsolete `<textarea>` prototype `TypingTest.tsx` (only referenced by `desktop/src/features/typing-test/index.ts:1` and `desktop/src/features/typing-test/__tests__/TypingTest.test.tsx:4`, unused by `App.tsx`) and `/test-selector` (`TypingTestSelector.tsx`) remain in the tree. | `Sidebar.tsx:128-158`, `StatusBar.tsx:68`, `TypingTest.tsx`, `index.ts:1`, `TypingTest.test.tsx:4`, `TypingTestSelector.tsx` | **Non-Blocking Cleanup Debt.** Zero functional impact on live typing arenas. |
| **GAP-13** | Verification / Desktop Native | **Missing WebView2 `F5`/`Ctrl+R` Reload Guard & Standing E2E/ETW Gates:** `desktop/src-tauri/src/lib.rs` (58 lines) and `Cargo.toml` (`tauri = "2.12.6"`) do not yet suppress native WebView2 browser accelerator keys (`F5`, `Ctrl+R`), creating mid-drill reload risk for `D5_REVIEW_RESOLUTION.md` Finding 6; `useKeyboardShortcuts.ts` has no `F5`/`Ctrl+R` trap; standing `desktop/e2e/` CDP `longtask` suite and physical ETW 60Hz verification (`STAGE_2_5_TEST_STRATEGY.md` §8.4) remain open. | `desktop/src-tauri/src/lib.rs`, `Cargo.toml`, `useKeyboardShortcuts.ts`, `D5_REVIEW_RESOLUTION.md:144-156` | **Mandatory Pre-Stage 2.5.3 Protection + Deferred ETW Gate.** Native reload protection must activate cleanly without blocking `F1` or `Ctrl+1..8`. |

---

## 6. SQLite Persistence, Backend API & Dashboard Integration Status

- **`POST /api/v1/sessions` Integration:** Verified live against Spring Boot + SQLite. Request payload carries typed `SessionCompletionPayload` fields plus bounded `keyTelemetry[]`.
- **Database Tables Populated:**
  - `typing_sessions` (stores `session_mode`, `test_duration_target`, `is_official_benchmark`, `xp_earned`, WPM, accuracy, errors).
  - `key_telemetry` (aggregated per-key opportunities, errors, and total latency ms per session; strictly excludes raw keystroke timestamps or typed strings).
  - `user_gamification` & `user_reward_ledger` (idempotent reward ledger keyed by `reward_event_id`).
- **Dashboard (`GET /api/v1/dashboard/summary`):** Verified in prior Step 4 E2E checks and `DashboardService` unit/integration tests that submitted Typing Test sessions update `recentSessions`, `primaryMetrics`, `wpmTrend`, `weeklyActivity`, `personalBests`, and `weakKeyRecommendations` (`W-01`..`W-11` widgets).

---

## 7. Verified Facts vs. Assumptions vs. Recommendations

- **Verified Facts:** All file names, symbol behaviors, SQLite migration contents (`V1`, `V2`), test totals (`275/275` frontend, `98/98` backend), screenshot geometry checks, and discrepancies (`GAP-01`..`GAP-13`) were directly observed in workspace files and execution logs.
- **Assumptions:** None required for Stage 2.5.2 closure; all gaps above are documented directly from source inspection.
- **Recommendations:**
  1. Formally lock Stage 2.5.2 as **Closed & Accepted** with **zero Step 5 invention**.
  2. Schedule high-leverage low-risk fixes (`GAP-09` preview XP alignment, `GAP-10` 15s PB alignment, `GAP-11` `user_settings` daily goal persistence, and `GAP-13` WebView2 accelerator guard + standing Playwright CDP `longtask` CI test) either as targeted hygiene items or explicitly bundled into the next stage's prerequisites/first step, subject to Product Owner decision.
