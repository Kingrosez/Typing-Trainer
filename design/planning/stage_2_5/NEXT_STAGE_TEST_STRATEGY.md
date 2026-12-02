# Next Stage Test Strategy — Stage 2.5.3 (Learning Mode & Curriculum)

**Project:** Typing Trainer (Phase 3)  
**Target Stage:** Stage 2.5.3 — Learning Mode & Touch-Typing Curriculum (`SCR-301`–`SCR-304`)  
**Status:** Proposed Verification Plan (No Tests Added Yet)  
**Date:** 2026-11-25

---

## 1. Test Pyramid & Regression Baseline Policy

Stage 2.5.3 must preserve **100% of the Stage 2.5.2 verified test baseline** with zero removed, skipped, or weakened assertions:
- **Frontend Vitest + RTL Baseline:** `>= 275` existing tests (`31` files) green.
- **Backend JUnit 5 + MockMvc Baseline:** `>= 98` existing tests green.
- **Static Checks:** `0` TypeScript errors, `0` ESLint errors, clean production `vite build`.

---

## 2. Frontend Unit & Engine Tests (Vitest)

| Test ID | Target Module | Verification Scope |
| :--- | :--- | :--- |
| **`TC-LEA-01`** | `useTypingEngineStore` (Learning Mode) | Untimed termination (`targetDurationSeconds === undefined`) ends on exact final character; unrestricted multi-word `handleBackspace()` rewinds across word boundaries, reverts node status without decrementing cumulative `incorrectStrokes` (`REV-05`) or incrementing `totalStrokes`, sets `'corrected'` state when retyped cleanly, retains `hasDiagnosticError`, and preserves `TelemetryCollector` accuracy attribution. |
| **`TC-LEA-02`** | `starRating.ts` | Parameterized truth-table tests across all 7 accuracy/speed cells in `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2 (`<90%` -> `0★`; `90–94.9%` -> `1★`; `95–97.9%` `< WPM_target` -> `1★`; `95–97.9%` `>= WPM_target` -> `2★` & Capstone PASS; `>=98%` `< WPM_target` -> `2★` & Capstone INCOMPLETE*; `>=98%` `>= WPM_target` -> `3★` & Capstone PASS) across Module 1–4 targets (`20`, `30`, `40`, `50` WPM). |
| **`TC-LEA-03`** | `useLearningStore` / XP Contract (`GAP-09`) | Daily diminishing-returns labels & multipliers (`attempt 1..3 => 1.0x`, `4..5 => 0.5x`, `6+ => 0.0x`), estimate parity against `GamificationService.java` (`correctCharacters / 5.0`, `1.20x`, `0.50x < 80%`, zero fabricated `+100` PB bonus), unsubmitted UI strictly showing `"Estimated / Pending sync"` (never `"Awarded"`), and post-201 overwrite with authoritative `xpEarned`. |
| **`TC-LEA-04`** | `curriculumCatalog.ts` | Validates all `4` modules and `32` lessons: unique sequential IDs, exactly `1` Capstone per module, non-empty plaintext prompts (no HTML tags), valid `FingerId` enum entries, monotonic difficulty progression. |
| **`TC-BENCH-01`** | `resultsAnalytics.ts` & `standardCorpora.ts` (`GAP-10`) | Boundary tests matching the authoritative Eligibility Matrix across durations (`15s`, `30s`, `60s`, `120s`, custom `45s`), corpora (`common`, `quotes`, `code`, `custom`), accuracy (`94.99%` vs `95.00%`), pause counts (`2` vs `3`), and cumulative pause time (`60.0s` vs `60.01s`). |

---

## 3. Frontend Component & Accessibility Tests (React Testing Library)

| Screen | Verification Scenarios |
| :--- | :--- |
| **`SCR-301` (`CurriculumRoadmap`)** | Renders 4 modules & 32 lessons; locked lessons cannot launch and show non-color lock indicator + ARIA label; Capstone earned with `1` star explicitly displays mastery-required indicator keeping next module locked; keyboard navigation & `"Continue Lesson"` target matches lowest unlocked lesson. |
| **`SCR-302` (`LessonBriefing` & `AnatomicalHandGuide`)** | Displays introduced key badges, WPM/accuracy targets, interactive SVG hand highlight matching active finger zone, and clean transitions to `/learning-mode/lesson/:id/drill` and back. |
| **`SCR-303` (`LearningDrillArena`)** | Renders bounded `5`-line viewport (`<= 20` DOM line elements per `viewportLineChunker`); `F1` toggles Finger Hint pill **without blurring the typing surface**; `Esc` opens Pause modal and freezes `useMonotonicTimer`; `VirtualKeyboard` highlights active target key + homing ridges while preserving existing `SCR-202` behavior. |
| **`SCR-304` (`LessonMasteryResults`)** | Displays `0–3` star outcome, XP multiplier breakdown, weak-key insight, explicit backend persistence status badge, `Next Lesson` button disabled when Capstone < 2 stars, and safe in-place `Retry Sync` on simulated HTTP 5xx failure. |

---

## 4. Backend Unit, API & SQLite Migration Tests (JUnit 5 + Spring Boot Test + MockMvc)

| Test ID | Layer | Verification Scenarios |
| :--- | :--- | :--- |
| **`TC-LEA-BE-01`** | `LearningService` (Unit) | Authoritative metric recalculation from raw/correct counts; deterministic `0–3` star matching against `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2; both `1`-star Capstone AND `2`-star speed-short Capstone (`>= 98%` Acc, `< WPM_target`) keep next module locked (`capstonePassed = false`), while `>= 95%` Acc AND `>= WPM_target` unlocks next module; `< 30s` or `< 20` words enforces `0` Base XP quality gate. |
| **`TC-LEA-BE-02`** | `LearningService` Timezone Boundary | Submits attempts across simulated `X-Timezone` day transitions: attempts `1..3` award `100%`, `4..5` award `50%`, `6+` award `0` Base XP while preserving `100%` practice seconds toward daily goal and milestone awards (`+25` pass, `+15` 3-star, `+150` capstone); midnight rollover resets `attempt_number_today` to `1`; malformed `X-Timezone` string falls back safely to `ZoneId.systemDefault()` without 500 error. |
| **`TC-LEA-BE-03`** | Idempotency & Gamification | Duplicate `POST /api/v1/learning/lessons/{lessonId}/complete` with identical `sessionId` returns `200 OK` (or idempotent existing result) and guarantees SQLite counts remain `typing_sessions = 1`, `lesson_attempts = 1`, `user_reward_ledger = 1` (single XP award). |
| **`TC-LEA-BE-04`** | MockMvc Validation & Security | Missing `X-Request-Token` rejected; unknown `lessonId` returns structured `404`; out-of-range metrics, negative duration, or `keyTelemetry.size() > 100` return `400` validation JSON (`GlobalExceptionHandler`); submitting a locked lesson returns `403`/`409`. |
| **`TC-LEA-MIG-01`** | Flyway + SQLite Integration | Executes Flyway migrations from empty DB (`V1 -> V2 -> V3`) AND from pre-populated `V2` DB containing existing `typing_sessions`, `user_profile`, `user_gamification`, `user_reward_ledger`, and `key_telemetry` rows — proving zero rows lost, constraints enforced, and indexes created. |
| **`TC-BENCH-BE-01`** | `TypingSessionService` (`GAP-10` / `GAP-09`) | Parameterized matrix proving `"CODE"` and `"CUSTOM"` are rejected from `isOfficialBenchmark`, `15s` & `60s` pause/accuracy thresholds match `PO-253-07`, `isPayloadIdentical` validates corpus & pause fields, and duplicate `sessionId` returns stored `xpEarned` without invoking `GamificationService.awardReward`. |

---

## 5. End-to-End, Performance & Native Windows Verification

1. **Real Spring Boot JAR + Clean SQLite E2E (Playwright):**
   - Start real Spring Boot backend against a fresh SQLite test DB on loopback `127.0.0.1` with ephemeral `X-Request-Token`.
   - Navigate `/learning-mode` (`Ctrl+3`) -> Lesson 1 Briefing -> complete interactive drill via realistic typing -> verify `SCR-304` displays `Saved offline` and authoritative synced XP (confirming unsubmitted phase showed estimate only) -> navigate to `/` Dashboard (`GET /api/v1/dashboard/summary`) and confirm practice minutes, total XP, streak state, and weak-key telemetry updated immediately -> reload page and confirm Lesson 1 remains starred and Lesson 2 remains unlocked from SQLite.
2. **CDP Main-Thread Performance Gate (`STAGE_2_5_TEST_STRATEGY.md` §8.3):**
   - Attach Chromium DevTools Protocol `PerformanceObserver` monitoring `longtask` (`duration > 50ms`) while driving 150 WPM synthetic input in `SCR-303`.
   - Assert **0 Long Tasks `> 50ms`** during typing loop.
3. **Visual Parity Gate (`1440 × 900` Dark & Light):**
   - Capture headless Playwright screenshots for `SCR-301`, `SCR-302`, `SCR-303`, and `SCR-304` in both themes, asserting zero unintended horizontal overflow, accessible focus rings, and readable SVG hand guide contrast.
4. **Native Windows WebView2 Verification Procedure (`GAP-13`):**
   - Launch Tauri Windows desktop build and enter Lesson 1 active drill (`SCR-303`).
   - Type partial lesson text (`elapsed <= 10s` and `elapsed > 10s` variants) and press **`F5`** and **`Ctrl+R`**: assert WebView2 never executes browser reload and active caret/telemetry remain intact (with `> 10s` restart confirmation guard if capture handler catches reload accelerator).
   - Verify normal typing input (all home/top/bottom row + symbols + `Backspace` + `Space`), **`F1`** finger-hint toggle, **`Esc`** pause modal, and **`Ctrl+1..8`** navigation (when not typing inside inputs/modals) continue operating cleanly.
