# Next Stage Architecture Proposal — Stage 2.5.3: Learning Mode & Touch-Typing Curriculum

**Project:** Typing Trainer (Phase 3)  
**Proposed Stage:** Stage 2.5.3 — Learning Mode & Touch-Typing Curriculum (D5: `SCR-301`–`SCR-304`)  
**Status:** Architecture Proposal Only (No Code Implemented)  
**Date:** 2026-11-25

---

## 1. Executive Summary & Current Application Status

Following accepted closure of Stage 2.5.2 (Typing Test Arena), Typing Trainer has a verified offline-first foundation spanning Tauri 2 + Rust, React 19 + TypeScript + Vite + Tailwind + shadcn/ui + Zustand, Spring Boot 3 + Java 21, and SQLite + Flyway (`V1`, `V2`). The headless typing engine, Dashboard (`SCR-101`), and Typing Test flow (`SCR-201..203`) are complete (`275/275` frontend tests, `98/98` backend tests).

Stage 2.5.3 activates `/learning-mode` (`Ctrl+3`) by delivering a deterministic, offline touch-typing curriculum (**4 progressive modules, 32 lessons** across **`SCR-301`–`SCR-304`**) built directly on Stage 2.5.2's engine and Stage 2.5.1's `GamificationService`.

---

## 2. Next-Stage Objective

Deliver an engaging, beginner-to-intermediate structured curriculum that teaches proper 10-finger home-row touch-typing mechanics without memorizing raw text or relying on cloud/AI coaching, while preserving sub-millisecond keystroke handling and idempotent local SQLite progression.

---

## 3. Functional Requirements (Verified Against `D5-learning-mode/` Specs)

1. **Curriculum Structure:** 4 progressive modules of 8 lessons each (`32` total lessons, each module concluding with a Capstone Assessment — Lessons `08`, `16`, `24`, `32`), per `CURRICULUM_ROADMAP_SPECIFICATION.md` §4 & `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2.1:
   - **Module 1:** Home Row (Lessons `01–08`, `WPM_target = 20.0 WPM`)
   - **Module 2:** Upper Row (Lessons `09–16`, `WPM_target = 30.0 WPM`)
   - **Module 3:** Bottom Row (Lessons `17–24`, `WPM_target = 40.0 WPM`)
   - **Module 4:** Numbers & Advanced (Lessons `25–32`, `WPM_target = 50.0 WPM`)
2. **Progression & Locking:**
   - Lesson 01 in Module 1 starts unlocked.
   - Standard lessons unlock sequentially upon achieving `>= 1` star (`>= 90.0%` Accuracy).
   - **Module Capstone Rule:** Achieving `1` Star (`90.0% <= Acc < 95.0%`, or `< WPM_target`) or achieving `2` Stars purely on accuracy (`>= 98.0% Acc` with `Speed < WPM_target`) marks the Capstone `INCOMPLETE*` (`capstonePassed = false`) and keeps Module `N+1` **locked**. Module Mastery and Module `N+1` unlock require **`>= 2` Stars WITH `>= 95.0%` Accuracy AND `Speed >= WPM_target`**.
3. **Deterministic Star Rating Formula (`PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2):**
   - **0 Stars (`INCOMPLETE`):** `Accuracy < 90.0%` (any speed) — repeat required; does not unlock next lesson.
   - **1 Star (`PASSED` standard / `INCOMPLETE*` capstone):** `90.0% <= Accuracy < 95.0%` (any speed), OR `95.0% <= Accuracy < 98.0%` with `Speed < WPM_target`.
   - **2 Stars (`PASSED` standard; Capstone `MASTERED` only if `Speed >= WPM_target`):** `95.0% <= Accuracy < 98.0%` with `Speed >= WPM_target` (unlocks next module), OR `Accuracy >= 98.0%` with `Speed < WPM_target` (passes standard lesson, **does NOT unlock next module** on Capstone).
   - **3 Stars (`PASSED` & `MASTERED`):** `Accuracy >= 98.0%` AND `Speed >= WPM_target`.
4. **Daily Diminishing Returns XP & Milestone Bonuses (`PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §4 & `GamificationService.applyDiminishingReturns`):**
   - **Minimum Quality Gate:** `< 30` active seconds OR `< 20` words typed yields `0` Base XP.
   - Attempts `1–3` on the same `lessonId` in a local calendar day earn **100%** adjusted base XP (`Attempt 1` includes initial completion); attempts `4–5` earn **50%**; attempts `6+` earn **0 XP** (active seconds and key telemetry still count `100%` toward daily goal & streak).
   - One-time additive milestone bonuses protected by `user_reward_ledger`: `+25 XP` first lesson pass (`>= 1` star), `+15 XP` first `3`-star distinction, `+150 XP` first Module Capstone pass (`>= 2` stars with `Speed >= WPM_target`), plus independent `+150 XP` daily goal bonus.
5. **Interactive Drill Rules (`SCR-303`):**
   - **Untimed Session Mode:** Completes when user finishes the lesson prompt (`targetDurationSeconds` omitted in `SessionConfig`).
   - **Unrestricted Multi-Word Backspace:** Already supported by `useTypingEngineStore.handleBackspace()`, allowing learners to correct earlier mistakes instead of moving forward prematurely.
   - **Zero-Network Keystroke Loop:** All evaluation, WPM, accuracy, and key telemetry runs locally in memory until lesson submission.
   - **Toggleable Finger Guidance (`F1`):** Displays active finger-to-key highlight on `VirtualKeyboard` and finger pill without stealing typing focus.

---

## 4. UI/UX Screens & User Journeys

| Screen ID | Name | Proposed Route | Key Components & Theme Rules |
| :--- | :--- | :--- | :--- |
| **`SCR-301`** | Curriculum Roadmap | `/learning-mode` | Module accordion/stepper cards showing unlock lock-state, lesson badges, `0–3` star indicators, best WPM/Accuracy, daily attempt XP indicator (`3/3 full XP left today`), and primary `"Continue Lesson"` CTA. Supports Light & Dark themes and color-independent iconography/labels (`Locked`, `Completed`, `Mastered`). |
| **`SCR-302`** | Lesson Briefing | `/learning-mode/lesson/:lessonId` | Introduces all required lesson keys in initial state (plus Module 4 `MOD4_LES25`–`32` opposite-hand `Shift` chords per `PO-253-02-D05`), interactive **SVG Anatomical Left/Right Hand Rig + optional compact SVG Side-Profile Posture inset** (`PO-253-02` Option A / `D03`), D2 5-color finger zones + non-color labels (`D04`), target thresholds (`Minimum WPM`, `Target Accuracy`), and `Start Drill` / `Back` controls. *(Governed by `design/D5-learning-mode/` specs per `D01`.)* |
| **`SCR-303`** | Interactive Drill Stage | `/learning-mode/lesson/:lessonId/drill` | Reuses D-03 `viewportLineChunker` (`48px` line height, `<= 20` DOM line nodes), headless typing engine store, Escape-triggered Pause modal, `VirtualKeyboard` (baseline: D2 5-color `Mint/Cream/Rose/Lavender/Slate` finger zones + homing ridges + target key + reach arcs + `D05` opposite-hand `Shift` + non-color badges), collapsible `F1` Finger Hint pill, and optional non-mandatory Ghost Hand SVG (`PO-253-02-D02`). *(Runtime latency targets unvalidated until authorized implementation.)* |
| **`SCR-304`** | Lesson / Module Mastery Result | `/learning-mode/lesson/:lessonId/result` (or `/learning-mode/module/:moduleId/mastery`) | Displays deterministic 0–3 star emblem, Net/Gross WPM, Accuracy, Consistency, XP awarded (showing diminishing-returns multiplier transparently, e.g., `Attempt 2 of 3 Full XP`), updated weak-key insight + retained `D02` hover mini-hand finger confirmation (`LEARNING_MODE_INTERACTIONS.md#L73`), Capstone pass/fail unlock banner, and `Next Lesson` / `Retry` / `Back to Roadmap` actions. |

---

## 5. Frontend Architecture & Component Design

### Existing Code Reused Without Duplication
- `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (`SessionMode = 'learning-mode'`, `targetDurationSeconds: undefined`, `handleBackspace()`, `telemetryCollector`).
- `desktop/src/features/typing-engine/core/metricCalculator.ts`, `keystrokeClassifier.ts`, `typingStateMachine.ts`.
- `desktop/src/features/typing-test/utils/viewportLineChunker.ts` (strict 5-line `240px` bounded DOM viewport).
- `desktop/src/features/typing-test/components/VirtualKeyboard.tsx` (reused; extended via optional props for finger zone coloring, homing ridges `F`/`J`, and optional miss flash without breaking `SCR-202`).
- `desktop/src/services/api/apiClient.ts` (`X-Request-Token` auth transport).

### Proposed New Frontend Modules (`desktop/src/features/learning-mode/`)
- `types.ts`: Strictly typed DTOs matching backend contracts (`CurriculumModule`, `LessonDefinition`, `LessonProgressDto`, `LessonAttemptResultDto`, `FingerId`, `StarRating`).
- `data/curriculumCatalog.ts` (or hydrated from `GET /api/v1/learning/curriculum`): Deterministic 32-lesson metadata, prompts, finger mappings (`L_PINKY`..`R_PINKY`), and star thresholds.
- `utils/starRating.ts`: Pure deterministic star-preview evaluator matching backend Java logic verbatim.
- `store/useLearningStore.ts`: Zustand store caching server curriculum progress, loading/error states, active drill selection, and triggering Dashboard cache invalidation upon lesson completion.
- `components/CurriculumRoadmap.tsx` (`SCR-301`)
- `components/LessonBriefing.tsx` (`SCR-302`) + `components/AnatomicalHandGuide.tsx` (pure accessible React + SVG hands)
- `components/LearningDrillArena.tsx` (`SCR-303`)
- `components/LessonMasteryResults.tsx` (`SCR-304`)
- `LearningModeRoute.tsx`: Orchestrates routes and syncs with `desktop/src/App.tsx`.

### Files Expected to Change (Frontend & Native)
- `desktop/src/App.tsx`: Mount `/learning-mode/*` routes (with `/learning/*` redirect alias if Option A approved).
- `desktop/src/pages/LearningMode.tsx`: Delegate cleanly to `LearningModeRoute.tsx`.
- `desktop/src/features/typing-test/components/VirtualKeyboard.tsx`: Add optional `fingerZonesEnabled` / `flashedErrorKey` / `showHomingRidges` props (backward compatible).
- `desktop/src-tauri/src/lib.rs`: Disable native browser refresh/print accelerators (`F5`, `Ctrl+R`, `Ctrl+P`, etc.) in WebView2 via `put_AreBrowserAcceleratorKeysEnabled(FALSE)` on Windows release/webview builds (`D5_REVIEW_RESOLUTION.md` Finding 6).

---

## 6. Backend Architecture & Services

### Existing Backend Services Reused
- `GamificationService.java`:
  - `calculateBaseXp(correctCharacters, activeSeconds)`
  - `getAccuracyMultiplier(accuracyPercentage)`
  - `calculateAdjustedBaseXp(baseXp, accuracyPercentage)`
  - `applyDiminishingReturns(adjustedBaseXp, attemptNumberToday)` *(already built and tested!)*
  - `awardReward(...)` (`reward_event_id` primary-key idempotency)
  - `evaluateDailyStreak(...)`, `checkAndAwardDailyGoalBonus(...)`
- `TypingSessionService.java` & `TypingSessionRepository.java`: Persist underlying `TypingSessionEntity` (`sessionMode = 'LEARNING_MODE'`, `isOfficialBenchmark = false`) and bounded `key_telemetry` entries so Dashboard `W-01..W-11` widgets reflect learning practice time and weak keys automatically.
- `RequestTokenFilter.java`, `CorsConfig.java`, `GlobalExceptionHandler.java`.

### Proposed New Backend Package (`backend/src/main/java/com/typingtrainer/learning/`)
- `controller/LearningController.java`: Exposes `/api/v1/learning/*` REST endpoints with Jakarta Bean Validation.
- `service/LearningService.java`: Single `@Transactional` boundary per submission:
  1. Validates `lessonId` against immutable curriculum catalog (`CurriculumRegistry`).
  2. Checks idempotency via `sessionId` (reuses `TypingSessionRepository` / `lesson_attempts`).
  3. Verifies lesson unlock status (prevents spoofed progression on locked lessons).
  4. Recomputes authoritative metrics (`grossWpm`, `netWpm`, `accuracy`, deterministic `starsEarned`, `capstonePassed`).
  5. Queries count of attempts today in `lesson_attempts` matching `(user_id, lesson_id, local_practice_date)` computed from sanitized `X-Timezone` header (fallback `ZoneId.systemDefault()`).
  6. Invokes `GamificationService.applyDiminishingReturns(...)` and awards XP idempotently.
  7. Persists `TypingSessionEntity`, `KeyTelemetryEntity`, `LessonAttemptEntity`, and upserts `LearningProgressEntity` (unlocking next lesson, or unlocking next module only when `isCapstone && starsEarned >= 2`).
- `curriculum/CurriculumRegistry.java` + `resources/curriculum/lessons-v1.json`: Authoritative 32-lesson catalog (`id`, `moduleNumber`, `orderIndex`, `isCapstone`, `targetAccuracy`, `minimumWpm`, `newKeys`, `targetText`).
- `entity/LearningProgressEntity.java`, `entity/LessonAttemptEntity.java`.
- `repository/LearningProgressRepository.java`, `repository/LessonAttemptRepository.java`.
- `dto/*`: Explicit request/response records with Bean Validation (`LessonCompletionRequest`, `LessonCompletionResponse`, `CurriculumProgressResponse`, etc.).

---

## 7. Database Impact & Proposed Flyway Migration (`V3`)

> **Pending PO Decision (`PO-253-01`):** Proposal defaults to Option A (`V3__create_learning_mode_schema.sql`), keeping Developer Mode tables cleanly separated in future `V4`.

### Proposed Schema (`V3__create_learning_mode_schema.sql`)

```sql
CREATE TABLE learning_progress (
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    module_id TEXT NOT NULL,
    is_unlocked BOOLEAN NOT NULL DEFAULT 0,
    is_completed BOOLEAN NOT NULL DEFAULT 0,
    best_stars INTEGER NOT NULL DEFAULT 0 CHECK (best_stars BETWEEN 0 AND 3),
    best_wpm REAL NOT NULL DEFAULT 0,
    best_accuracy REAL NOT NULL DEFAULT 0,
    total_attempts INTEGER NOT NULL DEFAULT 0,
    first_completed_at TEXT,
    last_practiced_at TEXT,
    PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE lesson_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES user_profile(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL REFERENCES typing_sessions(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    local_practice_date TEXT NOT NULL, -- YYYY-MM-DD in resolved user timezone
    stars_earned INTEGER NOT NULL CHECK (stars_earned BETWEEN 0 AND 3),
    net_wpm REAL NOT NULL,
    accuracy REAL NOT NULL,
    xp_awarded INTEGER NOT NULL DEFAULT 0,
    attempt_number_today INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX idx_lesson_attempts_daily
    ON lesson_attempts (user_id, lesson_id, local_practice_date);

CREATE UNIQUE INDEX uq_lesson_attempts_session
    ON lesson_attempts (session_id);
```

- **Data Preservation:** V1 and V2 tables (`typing_sessions`, `user_settings`, `user_profile`, `user_gamification`, `user_reward_ledger`, `key_telemetry`) remain intact; existing user profiles/sessions migrate seamlessly.

---

## 8. API Contracts (`API_CONTRACT.md` Addition Proposal)

All endpoints require `X-Request-Token`, return standard `GlobalExceptionHandler` error JSON on validation/business-rule failures, and support `X-Timezone` header validation (falling back to JVM local timezone when absent/invalid).

1. **`GET /api/v1/learning/progress`**
   - **Response (`200 OK`):** User summary (`currentStreak`, `totalXp`), modules (`moduleId`, `title`, `isUnlocked`, `capstonePassed`, `masteryPercentage`), and all 32 lessons combining static metadata (`targetAccuracy`, `minimumWpm`, `newKeys`, `isCapstone`) with user progress (`isUnlocked`, `bestStars`, `bestWpm`, `bestAccuracy`, `attemptsToday`).
2. **`POST /api/v1/learning/lessons/{lessonId}/complete`**
   - **Request (`LessonCompletionRequest`):** `sessionId` (UUID), `rawCharacters`, `correctCharacters`, `uncorrectedErrors`, `durationSeconds`, `clientComputedWpm`, `clientComputedAccuracy`, `keyTelemetry[]` (`<= 100` unique keys), `telemetryOverflow`.
   - **Response (`201 Created` or `200 OK` on idempotent duplicate `sessionId`):** `starsEarned`, `bestStars`, `isPassed`, `unlockedLessonIds[]`, `unlockedModuleId`, `xpEarned`, `attemptNumberToday`, `diminishingReturnsFactor` (`1.0 | 0.5 | 0.0`), `dailyGoalCompleted`, updated `userStatus`.
   - **Error Semantics:** `403/409` structured API error if user attempts to submit a locked lesson; `400` on Bean Validation failure or unknown `lessonId`; `404` on unknown lesson.

---

## 9. Security, Privacy & Performance Requirements

- **Strict Offline & Local-Only Invariants:** Spring Boot bound strictly to `127.0.0.1`; no cloud sync, no Ollama/LLM calls, no global keylogging.
- **No Raw Keystroke Streams Stored or Logged:** Only per-key aggregate telemetry (`opportunities`, `errors`, `totalLatencyMs`) saved to `key_telemetry`; individual keystroke timestamps discarded at session end.
- **XSS Prevention:** All lesson prompts, key labels, and explanations rendered purely as escaped React text nodes (`never` `dangerouslySetInnerHTML`).
- **WebView2 Input Safety (`D5_REVIEW_RESOLUTION` Finding 6):** Disable browser accelerator keys (`F5`, `Ctrl+R`, `Alt+Left`) via native WebView2 configuration in `desktop/src-tauri/src/lib.rs` so pressing `F5` during a lesson drill never discards unsaved typing state.
- **Frame & Latency Budget:** Zero React state allocations outside drill viewport (`<= 20` DOM lines), zero network requests during typing, CDP Long Task (`> 50ms`) target = `0` per drill run.

---

## 9A. Authoritative XP Contract & Preview Consistency (`GAP-09`)

1. **Single Authoritative Source (`GamificationService.java`):** Backend `GamificationService` + `LearningService` (`TypingSessionService` for timed tests) remain the **sole authoritative source** of awarded XP, level progression (`floor`/`round` via `calculateLevelFromXp`), reward ledger rows (`user_reward_ledger`), and Dashboard XP metrics (`user_gamification`).
2. **Formula Parity:** Frontend preview calculators (`desktop/src/features/typing-test/utils/resultsAnalytics.ts:188-216` and proposed Learning preview helper) must mirror `GamificationService.java:67-113` identically (`correctCharacters / 5.0` rounded half-up per component, multipliers `1.50` `>=98%`, `1.20` `95–97.9%`, `1.00` `90–94.9%`, `0.75` `80–89.9%`, `0.50` `<80%`) with zero synthetic unpersisted bonuses (`+100` PB bonus removed from `resultsAnalytics.ts` unless approved in backend ledger).
3. **UI Presentation & Transactional Idempotency:**
   - Before HTTP `201 Created`/`200 OK` returns (or on save failure), `SCR-203` (`TypingTestResults.tsx:173`) and `SCR-304` (`LessonMasteryResults.tsx`) MUST clearly label client values as **"Estimated (~XX XP pending sync)"** and **never** display `"Awarded"` until persisted.
   - Upon server ack, the UI overwrites estimate state strictly with authoritative backend `xpEarned` and `userStatus` DTO fields.
   - Duplicate submission (`sessionId`) returns `200 OK` with the previously committed authoritative session/lesson result and zero additional ledger writes (`reward_event_id` PK guard).

---

## 9B. Authoritative Benchmark Eligibility Matrix (`GAP-10`)

To eliminate the current 3-way mismatch between D4 (`60s` standard only), D3 `W-09` (`best15sWpm` + `best60sWpm`), and backend `"CODE"` corpus acceptance (`TypingSessionService.java:145`), one shared contract shall govern both `TypingSessionService.evaluateBenchmarkEligibility` and `resultsAnalytics.ts` / `standardCorpora.ts`:

| Duration / Configuration | Allowed Corpora | Accuracy Gate | Pause Limit | Excluded Modes / Types | Current Discrepancy & Required Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **60s Official Standard PB** (`duration = 60`) | `COMMON`, `QUOTES` only | `>= 95.0%` | `<= 2` pauses AND `<= 60.0s` total pause | `CUSTOM`, `CODE`, `RANDOM`, custom durations, `LEARNING_MODE` | **Backend Bug (`TypingSessionService.java:145`):** Currently blocks `"CUSTOM"` only, leaking `"CODE"` into `isOfficialBenchmark = true`. Fix to exclude `"CODE"` immediately and compare `corpusType`/`pauseCount`/`cumulativePauseSeconds` in `isPayloadIdentical`. |
| **15s Sprint Benchmark** (`duration = 15`) *(Pending `PO-253-07`)* | `COMMON`, `QUOTES` only *(never `CODE` / `CUSTOM`)* | `>= 95.0%` | Pending `PO-253-07` (`<= 2 / <= 60s` or `0` pauses) | `CUSTOM`, `CODE`, custom durations | **Spec Conflict:** `DashboardService:211` queries `15s` benchmarks for `W-09 best15sWpm` while `standardCorpora.ts:205` / `resultsAnalytics.ts:144` reject `15s`. Align strictly per `PO-253-07` Option A or B with matching boundary tests. |
| **30s, 120s, Custom Duration (`10–300s`), `CODE`, `CUSTOM`** | Any | N/A | N/A | **All Ineligible** (`isOfficialBenchmark = false`) | Enforce uniformly in both backend `TypingSessionService` and frontend `resultsAnalytics.ts`. |

---

## 9C. Learning Mode Integrity Invariants

1. **Transactional Atomic Completion:** `LearningService.completeLesson` runs in one `@Transactional` SQLite transaction writing `TypingSessionEntity`, `KeyTelemetryEntity`, `LessonAttemptEntity`, `LearningProgressEntity`, and `GamificationService` ledger/streak updates.
2. **Idempotency Constraints:** Duplicate retries for the same `sessionId` hit `typing_sessions(id)` / `uq_lesson_attempts_session` + `user_reward_ledger(reward_event_id)` PKs and return the stored authoritative response with zero double rewards.
3. **Deterministic Star & Capstone Rules:** Follows `PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2 verbatim; Capstones `08`/`16`/`24`/`32` advance Module `N+1` **strictly when `starsEarned >= 2 && accuracy >= 95.0 && netWpm >= moduleTargetWpm`**.
4. **Engine Multi-Word Backspace & Telemetry Parity:** Verified in `useTypingEngineStore.ts:259-273, 350-361, 399-471` and `telemetryCollector.ts:47-93` — untimed passage finishes cleanly on final char; multi-word `Backspace` rewinds `correctStrokes`/`uncorrectedErrors` cleanly without decrementing cumulative `incorrectStrokes` or incrementing `totalStrokes`; retried characters switch from `'incorrect'` to `'corrected'` while retaining `hasDiagnosticError = true` and immutable `KeyTelemetrySummary` error counts.

---

## 9D. Future Persistent Offline Outbox Architecture (`GAP-08` — Explicitly Deferred to Stage 2.5.5)

Offline queueing beyond Stage 2.5.3's in-view manual Retry (`SCR-203` / `SCR-304`) remains **explicitly deferred to Stage 2.5.5** (`R-04` / `D3` Finding 6) and will implement:
1. **Durable Local Queue:** Client-side persistent store (`IndexedDB` object store `pending_submissions` or bounded `localStorage` fallback), strictly storing immutable `sessionId` UUID, endpoint path, sanitized completion payload (`no` `X-Request-Token`, `no` internal FS paths, `no` raw keystroke arrays), `localPracticeDate`, `createdAt`, `attemptCount`, `nextRetryAt`, and `status` (`QUEUED | SYNCING | CONFLICT_QUARANTINED`).
2. **Ordering & Retry Policy:** Exponential backoff (`1s -> 2s -> 4s -> 8s -> 16s -> 30s` cap) on transient failures (`HTTP 5xx`, `SQLITE_BUSY`, network timeout). Independent Typing Test entries drain in any order; dependent Learning Mode lesson completions must drain strictly **FIFO** per `createdAt` so prerequisite lesson `N` commits before lesson `N+1`.
3. **Idempotency & Conflict Resolution:** Matches `sessionId` UUID (`200`/`201` purges queue entry and reconciles `userStatus`; `409 Conflict` / `400` / `404` halts retries and marks entry quarantined with user diagnostic alert rather than infinite retry loops).
4. **Startup Recovery & Visibility:** `AppProviders` inspects queued items once `useBackendHealth` reports `"Online"` on next launch and renders non-blocking pending sync badge in `StatusBar` (`Syncing N queued session(s)`) without fabricating confirmed `"Awarded"` XP prior to backend commit.

---

## 9E. Explicitly Deferred Issues & Cleanup Separation (`GAP-11`, `GAP-12`, `GAP-07`)

- **`GAP-11` (Daily Goal Persistence):** Not required for Stage 2.5.3 functionality. When scheduled in cleanup/Settings stage, `DashboardService.dailyGoalMinutes` will persist via a new JPA entity/repository mapped to the **existing `V1` `user_settings` table** (`V1__create_initial_schema.sql:17-20`) with **zero Flyway migration**.
- **`GAP-12` (Gamification Chrome & Legacy UI Cleanup):** Hardcoded `Sidebar.tsx:128-158` (`Level 1 • Novice`, `0 / 100 XP`, `0d`), `StatusBar.tsx:68` (`"Phase 1"` label), and legacy `<textarea>` prototype `TypingTest.tsx` (exported only by `index.ts:1` and tested by `TypingTest.test.tsx:4`) have zero dependency on Stage 2.5.3 and remain explicitly deferred.
- **`GAP-07` (Skill Drills Navigation):** Building Skill Drills (`SCR-402`) remains explicitly deferred to Phase 6; Stage 2.5.3 only recommends preventing silent `/` redirects by showing a disabled/informational state on `SCR-203` Weak-Key CTA (`PO-253-08`).

---

## 10. Mandatory Review Alignment Matrix

| Proposed Feature | Existing Code Reused | Files Expected to Change | Feature Rationale | Potential Regressions | Acceptance Summary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Learning Curriculum Engine Mode** | `useTypingEngineStore`, `metricCalculator`, `telemetryCollector` | `learning-mode/*`, existing unit tests | Avoid duplicate typing loop & guarantee metric consistency | Backspace/untimed completion edge case breaking timed tests | Untimed passage finishes on final char; multi-word backspace updates `corrected` cleanly; zero regression in 275 existing FE tests |
| **SCR-301..304 UI Screens** | `viewportLineChunker`, `VirtualKeyboard`, `apiClient` | `App.tsx`, `LearningMode.tsx`, `VirtualKeyboard.tsx`, `learning-mode/*` | Deliver complete Phase 5 / D5 touch-typing journey | `VirtualKeyboard` visual change breaking `SCR-202` spacing | `1440 × 900` dark/light renders zero clipping; `SCR-202` tests stay green |
| **Backend `LearningService` & V3 Schema** | `GamificationService`, `TypingSessionRepository`, `KeyTelemetryEntity` | `learning/*`, `V3__create_learning_mode_schema.sql`, `API_CONTRACT.md`, `DATABASE.md` | Authoritative progression, diminishing XP returns, capstone gating | V2->V3 upgrade failing on existing DBs; duplicate XP on retry | Fresh & V2->V3 upgrade tests pass; idempotent double-POST creates 1 session & 1 reward |
| **XP Authority & Benchmark Parity (`GAP-09`, `GAP-10`)** | `GamificationService`, `TypingSessionService`, `resultsAnalytics.ts`, `TypingTestResults.tsx` | `resultsAnalytics.ts`, `TypingTestResults.tsx`, `standardCorpora.ts`, `TypingSessionService.java` | Fix `"CODE"` benchmark leak; enforce estimate vs awarded UI label & D3/D5 XP parity | Existing `TypingTestResults` / `resultsAnalytics` test updates | Unsynced UI never claims `"Awarded"`; FE/BE eligibility matrix agrees across 100% of test cases |
| **WebView2 `F5` / Accelerator Guard (`GAP-13`)** | `desktop/src-tauri/src/lib.rs`, `useKeyboardShortcuts.ts` | `lib.rs`, `Cargo.toml` (only if COM crate needed per `PO-253-09`), drill listener | Prevent mid-drill `F5`/`Ctrl+R` reload data loss (`D5` Finding 6) | Disabling app-level shortcuts like `Ctrl+1..8`, `F1`, `Esc` | `F1`, `Esc`, & `Ctrl+1..8` work cleanly; `F5`/`Ctrl+R` do not reload WebView |

*(See companion documents [`NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md`](./NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md), [`NEXT_STAGE_TEST_STRATEGY.md`](./NEXT_STAGE_TEST_STRATEGY.md), [`NEXT_STAGE_RISK_REGISTER.md`](./NEXT_STAGE_RISK_REGISTER.md), and [`NEXT_STAGE_ACCEPTANCE_CRITERIA.md`](./NEXT_STAGE_ACCEPTANCE_CRITERIA.md) for detailed schedules, test suites, mitigations, and DoD checklists.)*
