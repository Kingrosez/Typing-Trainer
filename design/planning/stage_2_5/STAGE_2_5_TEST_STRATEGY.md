# STAGE 2.5 TEST STRATEGY: PRACTICE ARENAS
## Multi-Layer Testing Architecture, Concrete Test Specifications, and Quality Acceptance Criteria

**Project:** Typing Trainer, Windows Desktop Application  
**Phase:** 3  
**Stage:** 2.5 (Practice Arenas: Typing Test, Learning Mode, Developer Mode)  
**Approved Baseline Commit:** `691c7b132c78ada8be9201852798ee993716ccde`  
**Execution Mode:** Test Strategy & Quality Planning Only (Implementation Authorization NOT GRANTED)  
**Author:** Antigravity (Lead Engineer)  
**Product Owner:** Fairoz  

---

## 1. Quality Acceptance Criteria & Dual-Tier Verification Gates (D-04)

In accordance with Product Owner decisions (D-04) and engineering standards, fixed future test-count quotas are replaced with **rigorous, objective quality acceptance gates** partitioned into two mutually exclusive verification environments: **Automated CI Gates** and **Native Windows Desktop Acceptance Gates**.

### 1.1 Automated CI Quality & Performance Gates (Headless Virtualized Environment)
All automated CI checks must run deterministically in GitHub Actions headless runners without physical GPU or display server access:
1. **Regression Invariant:** All 58 existing backend tests (`mvnw test`) and all 88 existing frontend tests (`npm test`) continue to pass without failure or skipped assertions.
2. **New Coverage Invariant:** All newly implemented Stage 2.5 unit, component, and integration tests pass with 100% success rate.
3. **Static Analysis & Compilers:**
   - `tsc --noEmit` exits with **0 errors**.
   - `eslint .` exits with **0 errors**.
   - `npm run build` completes successfully and produces production assets in `desktop/dist/`.
   - `cargo check` and `cargo test` on `desktop/src-tauri/` pass with **0 errors and 0 warnings**.
4. **Backend Integration & Idempotency:** Database migrations, transactional rollback on failure, and idempotency on duplicate submission are verified against a live local SQLite database.
5. **Headless Engine Performance Gate (D-04):**
   - JavaScript keystroke processing latency: $p99 < 2.0\text{ ms}$, mean $< 0.8\text{ ms}$ (measured in-process via `performance.now()` in Node.js 20 / jsdom via Vitest across 500 consecutive synthetic keystrokes at 12.5 inputs/sec simulating 150 WPM; pure algorithmic execution, not browser rendering).
   - SQLite telemetry transaction commit latency: $p95 < 25\text{ ms}$, average $< 15\text{ ms}$ (measured across 50 sequential transactions of up to 97 standard supported inputs under SQLite WAL mode; 100-item boundary tested independently).
6. **Main-Thread Responsiveness Gate (Correction B):**
   - Zero Long Tasks ($> 50\text{ ms}$) observed via Chrome DevTools Protocol (`PerformanceObserver`) in Playwright-controlled headless Chromium during a 30-second simulated 150 WPM typing run (375 character inputs at 12.5 inputs/sec).
   - *Technical Note:* Long Task observation verifies the absence of CPU execution stalls on the browser main thread in CI; it does **not** assert physical VSYNC frame presentation, which requires a native desktop compositor.

### 1.2 Native Windows Desktop Acceptance Gates (Physical WebView2 Hardware Environment)
The final desktop acceptance criteria are verified on native Windows 11 hardware running the compiled `app.exe`:
1. **Physical Frame Presentation Rate (D-04 & Correction B):**
   - On a nominal 60 Hz display ($16.67\text{ ms}$ nominal refresh interval), $\ge 99.0\%$ of frames presented within one VSYNC refresh cycle ($\Delta t \le 18.0\text{ ms}$ accounting for display sync tolerance; $< 1.0\%$ dropped frames).
   - Zero multi-frame stalls ($\Delta t \ge 35.0\text{ ms}$, corresponding to $\ge 2$ consecutively dropped VSYNC cycles).
   - Smooth liquid caret animation and 5-line active chunk viewport transitions without visual jitter.
2. **Process Lifecycle & Sandbox Isolation:**
   - Tauri desktop shell launches and terminates the Java 21 Spring Boot child process cleanly via Windows Job Objects.
   - Loopback-only binding (`127.0.0.1`) on a dynamic port with per-launch cryptographic handshake token (`X-TypingTrainer-Request-Token`).
   - 100% offline-first execution with zero external network connectivity or telemetry transmission.
3. **Native Desktop File Dialog Security:**
   - Rust-owned native Save dialog enforces user-selected destination path validation, extension whitelist, 500 KB payload bounds, and atomic replacement semantics.

---

## 2. Verified Existing Test Baseline (Executed & Passing)

The following test suites exist at commit `691c7b1` and have been verified by actual command execution:
- **Backend Tests:** **58 tests run, 0 failures, 0 errors** (`mvnw test` executed in 1m 01s).
  - `BackendStartupListenerTest` (2 tests): Port and handshake file generation.
  - `RequestTokenFilterTest` (7 tests): Token authentication and origin validation.
  - `SqlitePersistenceTest` (1 test): Flyway V1 and V2 migrations, SQLite WAL mode, busy timeout, foreign keys.
  - `DashboardControllerTest` & `DashboardServiceTest` (18 tests): W-01 through W-10 DTO mapping, timezone grouping, mock reward rollback.
  - `GamificationServiceTest` (10 tests): D5 Base Effort XP, quadratic level curve, reward idempotency, streaks.
  - `RecommendationServiceTest` & `D6ErrorAttributionAndMasteryTest` (12 tests): D6 6-state selection, WPI scoring, mastery gates.
  - `TypingSessionControllerTest` & `TypingSessionServiceTest` (8 tests): REST endpoints and benchmark validation.
- **Frontend Tests:** **18 test suites passed, 88 tests passed** (`npm test`).
  - Unit and component tests for all Dashboard widgets (W-01 through W-10), shell layout, and API client.

*Notice: All test cases detailed below represent planned test coverage to be implemented in Stage 2.5. None are claimed as currently passed.*

---

## 3. Concrete Test Cases: Headless Typing Engine Core

### 3.1 Typing Engine Calculation Edge Cases
File: `desktop/src/features/typing-engine/__tests__/metricCalculator.test.ts`
- **TC-ENG-01: Zero Duration:** Inputs typed with elapsed time $= 0.0\text{s} \rightarrow$ returns `0.0 Gross WPM`, `0.0 Net WPM`, `100.0% Accuracy` without `NaN` or divide-by-zero errors.
- **TC-ENG-02: Zero Input:** Timer expires with $0$ characters typed $\rightarrow$ returns `0.0 Gross WPM`, `0.0 Net WPM`, `100.0% Accuracy`.
- **TC-ENG-03: 100% Error Rate:** All characters typed are incorrect $\rightarrow$ returns `Accuracy = 0.0%`, `Net WPM = 0.0 WPM` (floored at zero).
- **TC-ENG-04: High WPM Precision:** 200 words ($1000\text{ strokes}$) in $60.0\text{s} \rightarrow$ returns exactly `200.0 Gross WPM`.

### 3.2 Backspace & Correction Accounting Invariants
File: `desktop/src/features/typing-engine/__tests__/backspaceAccounting.test.ts`
- **TC-ENG-05: Backspace $N_{\text{total}}$ Non-Contribution:**
  - Target: `"hello"`. User strokes: `h`, `e`, `l`, `x`, `Backspace`, `l`, `o`.
  - Asserts: $N_{\text{correct}} = 5$, $N_{\text{incorrect}} = 1$.
  - Asserts: $N_{\text{total}} = 6$ (Backspace is strictly excluded from $N_{\text{total}}$).
  - Asserts: Gross WPM uses $N_{\text{total}} = 6 / 5 = 1.2\text{ words}$, NOT $7 / 5$.
- **TC-ENG-06: Corrected Error Avoids 5-Stroke Word Penalty:**
  - In TC-ENG-05, because `x` was erased with Backspace before word submission, $E_{\text{uncorrected}} = 0$.
  - Asserts: Net WPM formula evaluates $(6 / 5) - 0 = 1.2\text{ words}$ (zero word penalty assessed!).
- **TC-ENG-07: Corrected Errors Reduce Accuracy:**
  - In TC-ENG-05, Asserts: $\text{Accuracy} = (5 / 6) \times 100 = 83.3\%$. (Proves mistake is not erased from accuracy).
- **TC-ENG-08: Uncorrected Error Assesses Full 5-Stroke Word Penalty:**
  - Target: `"test passage"`. User types `"text passage"` and commits Space without backspacing `x`.
  - Asserts: $E_{\text{uncorrected}} = 1$.
  - Asserts: Net WPM subtracts $1\text{ word}$ ($5\text{ strokes}$): $\text{Net Words} = (N_{\text{total}} / 5) - 1.0$.

### 3.3 Timing Precision & Pause Freezing
File: `desktop/src/features/typing-engine/__tests__/monotonicTimer.test.ts`
- **TC-ENG-09: Pause Duration Subtraction:**
  - Clock runs for $10\text{s}$, user presses `Esc` for $15\text{s}$ pause, clock runs for $10\text{s}$ more. Total wall time $= 35\text{s}$.
  - Asserts: $t_{\text{active}} = 20.0\text{s} \pm 0.05\text{s}$. Cumulative pause $= 15.0\text{s}$.
- **TC-ENG-10: Clock Immunity to OS Clock Changes:**
  - Simulating an artificial jump in `Date.now()` during test execution does not alter `performance.now()` duration.

---

## 4. Concrete Test Cases: Telemetry & D6 Weak-Key Aggregation

File: `desktop/src/features/typing-engine/__tests__/telemetryCollector.test.ts`
Backend File: `backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java`

- **TC-TEL-01: Diagnostic Initial Error Attribution:**
  - Target key: `k`. User strikes `j` (incorrect), then presses Backspace and strikes `k`.
  - Asserts: Telemetry for key `k` records `opportunities: 1`, `errors: 1`. (Diagnostic error preserved).
- **TC-TEL-02: Key Isolation Invariant:**
  - Typing errors on key `q` do not increment error counts for adjacent key `w`.
- **TC-TEL-03: D6 Ingestion & Mastery Gate Verification:**
  - Submits 3 consecutive qualifying drill sessions ($O \ge 30$, error rate $\le 3.0\%$) via backend API.
  - Asserts: `RecommendationService.analyzeRecommendations()` classifies key as `"Mastered"` with overall status `"MASTERED"`.
- **TC-TEL-04: Telemetry Boundary - Exactly 100 Items Payload Validation (D-01):**
  - Independently tests the REST contract boundary by submitting an API payload containing exactly 100 unique key summaries.
  - Distinguishes this payload validation test from the standard practice typing workload (which contains up to 97 distinct standard supported inputs: 95 printable ASCII + Enter + Tab).
  - Asserts: Response is `200 OK`; exactly 100 records are persisted into `key_telemetry`.
- **TC-TEL-05: Telemetry Overflow Rejection - 101 Items Boundary Rejection (D-01):**
  - Independently tests the REST boundary rejection by submitting a payload containing 101 key summaries.
  - Asserts: Response is `400 Bad Request` with message `"Key telemetry batch cannot exceed 100 unique keys"`.
  - Asserts: Zero records are persisted; transaction rollback is verified.
- **TC-TEL-06: Non-Standard / Extended UTF-8 Input Handling (D-01):**
  - Submits multi-byte UTF-8 character summaries (`ä`, `ö`, `ü`, `ß`, `é`, `ñ`, `ç`, `€`) within an authorized $\le 100$ key payload.
  - Asserts: Response is `200 OK`; UTF-8 strings are stored intact; D6 engine correctly aggregates opportunities and error rates.
  - Clarification: Confirms backend schema can safely store multi-byte UTF-8, but verifies that comprehensive international keyboard layout support remains explicitly deferred to a future phase per D-01. Unsupported international inputs are never introduced merely to reach the 100-item payload ceiling in standard workloads.
- **TC-TEL-07: Duplicate Key Entry Rejection:**
  - Submits a payload containing duplicate `keyChar` entries (e.g. two objects with `keyChar: "e"`).
  - Asserts: Response is `400 Bad Request` ("Duplicate key telemetry entries detected").
- **TC-TEL-08: Client Telemetry Overflow Fallback (D-01):**
  - When client typing buffer encounters $> 100$ unique keys in an extraordinary multi-language passage.
  - Asserts: Client flags `telemetryOverflow = true`, omits `keyTelemetry` from API payload, and successfully saves session metrics without crash or silent truncation.
- **TC-TEL-09: IME Composition Keystroke Suppression (D-02):**
  - Simulates keyboard input during active IME composition (`e.isComposing === true` during `compositionstart` / `compositionupdate`).
  - Asserts: Intermediate composing keystrokes are completely suppressed by `useTypingEngineStore`.
  - Asserts: Neither opportunities nor errors are incremented during composition.
  - Asserts: Key telemetry buffer records zero entries for intermediate composition keystrokes.

---

## 5. Concrete Test Cases: Practice Arenas

### 5.1 Learning Mode Curriculum & Star Thresholds (D5)
File: `desktop/src/features/learning-mode/__tests__/curriculumProgression.test.ts`
- **TC-LEA-01: 1-Star Threshold (Minimum Pass):** Accuracy $90.0\% \rightarrow 1\text{ Star}$. Lesson marked passed; unlocks Lesson $i+1$.
- **TC-LEA-02: 1-Star Fail Boundary:** Accuracy $89.9\% \rightarrow 0\text{ Stars}$. Lesson marked failed; Lesson $i+1$ remains locked.
- **TC-LEA-03: 2-Star Competent Threshold:** Accuracy $95.0\%$ + Target WPM met $\rightarrow 2\text{ Stars}$.
- **TC-LEA-04: 3-Star Mastery Threshold:** Accuracy $98.0\%$ + Target WPM met $\rightarrow 3\text{ Stars}$.
- **TC-LEA-05: Module Capstone Gate (`M4-PO-06`):** Module Capstones (`08`, `16`, `24`, `32`) require **$\ge 2\text{ Stars}$ ($\ge 95\%$ accuracy AND speed $\ge WPM_{target}$)** to set `capstonePassed = true` / `is_completed = true` and unlock Module $N+1$; 1-star or speed-short Capstone attempts remain `is_completed = false` with Module $N+1$ locked.
- **TC-LEA-06: Recovery on Replay:** Replaying a 3-star lesson and scoring 1 star preserves the existing 3-star rating in SQLite.

### 5.2 Developer Mode Chunking & File Validation (D7)
File: `desktop/src/features/developer-mode/__tests__/customImporter.test.ts`
- **TC-DEV-01: 500 KB Limit Enforcement:** Uploading a file of $512,001\text{ bytes}$ is rejected immediately with explicit size limit error before parsing.
- **TC-DEV-02: Strict UTF-8 Byte Validation:** Uploading an invalid binary/ISO-8859 byte sequence triggers a descriptive encoding validation error.
- **TC-DEV-03: Deterministic Bounded Pagination Table Verification:**
  - Validates exact mathematical partition ranges across the approved specification table:
    $N = 20 \rightarrow [20]$; $N = 30 \rightarrow [30]$; $N = 31 \rightarrow [16, 15]$; $N = 41 \rightarrow [14, 14, 13]$; $N = 49 \rightarrow [17, 16, 16]$; $N = 60 \rightarrow [20, 20, 20]$; $N = 61 \rightarrow [16, 15, 15, 15]$; $N = 79 \rightarrow [20, 20, 20, 19]$.
  - Asserts: No partition ever exceeds $20\text{ lines}$. All source lines are preserved in order without loss or duplication.
- **TC-DEV-04: Smart Auto-Advance on Enter:** In Smart Auto-Advance mode, pressing Enter on a block automatically advances the caret across leading indentation spaces.
- **TC-DEV-05: Rust-Owned Save Dialog & Safe Replacement Export (Issue 2):**
  - In desktop mode, invoking custom snippet export calls Rust `export_snippet_file`.
  - Asserts: Frontend does not pass any filesystem path.
  - Asserts: User cancellation in native dialog returns `{ success: false, cancelled: true }` with 0 bytes written.
  - Asserts: Extension whitelist enforced; invalid extensions rejected.
  - Asserts: Payloads $> 512,000\text{ bytes}$ rejected upfront with `Payload exceeds 500 KB limit`.
  - Asserts: Existing destination prompts OS replacement; writes to temporary sibling file, flushes buffers with `sync_all()`, and executes safe replacement pattern (no raw `std::fs::write` atomicity assumption).
- **TC-DEV-06: Browser Fallback Deferred Cleanup (Issue 3):**
  - In non-Tauri preview environments (headless Chromium/Vitest):
  - Spies on `URL.createObjectURL`, `URL.revokeObjectURL`, and programmatic anchor click.
  - Asserts: Blob MIME type is `text/plain;charset=utf-8`.
  - Asserts: Anchor download filename matches `${filename}.${extension}`.
  - Asserts: `URL.revokeObjectURL` is NOT executed synchronously on the immediate event tick, but deferred via timer to ensure the browser download manager completes retrieval.

---

## 6. Concrete Test Cases: Backend Persistence & Idempotency

File: `backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceIntegrationTest.java`
- **TC-BAC-01: Atomic Transaction Rollback:**
  - Simulating an unchecked database exception during `key_telemetry` batch insert verifies that `typing_sessions`, `user_reward_ledger`, and `key_telemetry` all roll back completely. Zero partial writes exist.
- **TC-BAC-02: Session Submission Retry Idempotency:**
  - Sending the same `sessionId` twice returns the original response with HTTP 200/201 without incrementing `total_xp` twice or inserting duplicate telemetry rows.
- **TC-BAC-03: Flyway V3 Schema Migration Upgrade:**
  - Executes Flyway migration on an existing SQLite database containing V1 and V2 tables.
  - Verifies that `learning_progress`, `developer_snippets`, and `developer_snippet_stats` are created cleanly without errors.
  - Verifies that existing `key_telemetry` and session records remain completely unharmed.
- **TC-BAC-04: Concurrent Submission Handling:**
  - Verifies that SQLite WAL single-writer lock serializes concurrent write transactions without database corruption, resolving with standard `busy_timeout` handling.

---

## 7. End-to-End Workflow Testing (Playwright)

File: `e2e/practice_arenas.spec.ts`
- **TC-E2E-01: Typing Test $\rightarrow$ Dashboard Cross-Module Sync:**
  1. Opens `/typing-test`, selects 15s sprint, types text, completes test.
  2. Verifies SCR-203 scorecard displays Net WPM and 15s benchmark badge.
  3. Navigates to `/dashboard`.
  4. Verifies W-01 (XP), W-02 (Daily Goal ring progress), W-03 (Primary Metrics), W-08 (Level progress), W-09 (Personal Best 15s sprint), and W-10 (Recent sessions row) all reflect the new test session.
- **TC-E2E-02: Native Desktop Process & Offline Invariant:**
  - Verifies Tauri window launches, supervises Java 21 child process on loopback `127.0.0.1`, communicates via memory IPC token, and operates fully offline with network disconnected.

---

## 8. Concrete Performance Test Specifications & Benchmarks (D-04, Corrections A & B)

To ensure strict, objective enforcement of non-functional performance requirements without relying on unrealistic CI frame-rate assumptions, performance verification is split into **Automated CI Gates** (headless execution) and **Native Desktop Acceptance Gates** (hardware execution).

All typing throughput simulations strictly adhere to the standard 5-character word convention ($150\text{ WPM} = 150 \times 5 / 60 = 12.5\text{ character inputs/second}$; Correction A). Furthermore, main-thread Long Tasks ($> 50\text{ ms}$) are explicitly decoupled from physical frame drops (missed VSYNC presentation cycles, $\Delta t_{\text{present}} \ge 25.0\text{ ms}$); Long Tasks detect execution stalls in CI, whereas frame presentation requires native Windows compositor measurement (Correction B).

```
+---------------------------------------------------------------------------------------------------+
|                                STAGE 2.5 PERFORMANCE VERIFICATION ARCHITECTURE                    |
+---------------------------------------------------------------------------------------------------+
|  AUTOMATED CI GATES (GitHub Actions Virtualized Runners)                                          |
|  - Test 1: JS Keystroke Engine Latency  -->  p99 < 2.0 ms  (Node.js 20 / jsdom via Vitest)        |
|  - Test 2: SQLite Transaction Commit    -->  p95 < 25 ms, Avg < 15 ms (JVM / JUnit 5, up to 97 keys)|
|  - Test 3: Main-Thread Long Task Check  -->  0 Long Tasks > 50 ms (Headless Chromium / Playwright)|
+---------------------------------------------------------------------------------------------------+
|  NATIVE DESKTOP ACCEPTANCE GATES (Windows 11 Physical Hardware, 60 Hz Display)                    |
|  - Compiled Tauri desktop executable (app.exe) + WebView2 + DWM Presentation Tracing              |
|  - Test 4: Physical Frame Delivery      -->  >= 99.0% frames <= 18.0 ms, 0 stalls >= 35.0 ms      |
|  - Liquid Caret & Active Chunk Motion   -->  Jitter-free 5-line windowing, zero DOM thrashing    |
+---------------------------------------------------------------------------------------------------+
```

### 8.1 Test 1: Typing-Engine JavaScript Processing Latency (Automated CI Gate)

1. **Metric Name & Gate Classification:**  
   Typing-Engine Keystroke Processing Latency (Automated CI Quality Gate).
2. **Measurement Method & Instrumentation:**  
   High-resolution in-process `performance.now()` benchmarking within the Vitest store test harness. Measures elapsed time from entry of synthetic `onKeyDown` dispatch to the final synchronous state resolution of `useTypingEngineStore.getState().handleKeyPress()`.
3. **Target Test Environment:**  
   Vitest test runner executing inside **Node.js (v20) with `jsdom`** (as defined in `desktop/vitest.config.ts`).  
   *Technical Clarification:* This benchmark executes directly in the Node.js V8 runtime simulating DOM events via `jsdom`. It measures pure synchronous JavaScript state updates, keystroke validation, and metric calculation algorithms in Node.js; it does **not** evaluate browser layout, composite rendering, or Chromium engine performance.
4. **Exact Architectural Boundaries:**  
   - **Inside measurement:** Keystroke validation, character comparison against current passage node, accuracy/WPM incremental calculations, and Zustand store immutable state commit.
   - **Outside measurement:** OS hardware key interrupt latency, Tauri IPC communication, network transport, browser rendering pipeline, and SQLite disk persistence.
5. **Warm-up Period / Pre-conditioning:**  
   50 synthetic keystrokes processed in a discarded preliminary loop to trigger V8 JIT compilation and inline caching before recording metrics.
6. **Sample Size & Duration:**  
   500 consecutive synthetic keystrokes dispatched at a uniform cadence of $12.5\text{ character inputs/second}$ (simulating 150 WPM continuous typing for $40\text{ seconds}$ per Correction A).
7. **Pass / Fail Threshold Rules:**  
   - **PASS:** 99th percentile ($p99$) latency $< 2.0\text{ ms}$; mean latency $< 0.8\text{ ms}$.
   - **FAIL:** $p99 \ge 2.0\text{ ms}$ or any single keystroke $> 5.0\text{ ms}$.
8. **Failure Diagnostic & Remediation Protocol:**  
   Output V8 CPU profile artifact. Inspect for garbage collection thrashing (e.g. creating excessive transient closures or objects per stroke), unnecessary Zustand selector triggers, or heavy string manipulation in the active word slice.

---

### 8.2 Test 2: SQLite Telemetry Transaction Commit Latency (Automated CI Gate)

1. **Metric Name & Gate Classification:**  
   SQLite Telemetry Transaction Commit Latency (Automated CI Quality Gate).
2. **Measurement Method & Instrumentation:**  
   JUnit 5 integration test using `System.nanoTime()` wrapping the complete Spring `@Transactional` execution of `TypingSessionService.submitSession()`.  
   *Four-Phase Latency Breakdown:*
   - *Phase 1 (DTO-to-Entity Mapping):* In-memory mapping of incoming `KeyTelemetryDto` list to `KeyTelemetryEntity` objects with pre-assigned UUIDs.
   - *Phase 2 (Hibernate/JPA Flush & SQL Execution):* `entityManager.flush()` generating JDBC `INSERT INTO key_telemetry ...` prepared statements and index updates.
   - *Phase 3 (Transaction Completion & Commit):* Spring `TransactionInterceptor` invoking `connection.commit()`, which writes WAL page frames to the SQLite log file and releases the exclusive write lock.
   - *Phase 4 (Total Service-Level Transaction Latency):* Total execution time of `submitSession()` encapsulating Phases 1 through 3.
3. **Target Test Environment:**  
   Standard JVM test environment (Java 21) running against a physical local SQLite database file in WAL mode (`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;`).
4. **Exact Architectural Boundaries:**  
   - **Inside measurement:** Phases 1, 2, and 3 (the full transaction lifecycle through commit confirmation). The reported metric represents **completed, committed transactions**, rather than only `saveAll()` or flush execution.
   - **Outside measurement:** HTTP/REST JSON serialization/deserialization, Spring Security / `RequestTokenFilter` validation, and Tauri IPC transport.
5. **Warm-up Period / Pre-conditioning:**  
   5 full session submissions (each containing 97 standard supported inputs = 485 records) to warm HotSpot JIT compiler, load database schema metadata into SQLite page cache, and initialize connection pool.
6. **Workload, Sample Size & Duration (D-01):**  
   - *Realistic Workload:* 50 sequential session submissions, each containing up to 97 distinct valid key summaries corresponding to the standard supported US QWERTY inputs (95 printable ASCII codes 32–126, Enter, Tab). Total up to 4,850 entity insertions across 50 separate atomic transactions.
   - *Independent Payload Boundary Test:* An independent test verifies the collection boundary at exactly 100 items (accepted with HTTP 200).
   - *Independent Payload Rejection Test:* An independent test verifies rejection of 101 items (rejected with HTTP 400 Bad Request, verifying transaction rollback).
   - *Strict Exclusion:* International or extended characters are not artificially injected into the realistic workload merely to inflate the count to 100.
7. **SQLite WAL & Hibernate Batching Configuration:**  
   - *SQLite WAL Mode:* SQLite is configured with `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;`. Under WAL mode, read transactions do not block writers.
   - *Synchronous Mode:* Under `PRAGMA synchronous=NORMAL;`, commits write WAL frames without performing a synchronous disk `fsync` on every individual transaction commit (fsync is deferred to WAL checkpoints).
   - *Hibernate JDBC Batching:* Spring Data JPA's `saveAll()` iterates over entities and invokes `persist()`. To ensure the JDBC driver executes a single batched statement rather than 97 individual network/driver calls, Hibernate batching must be explicitly configured when implementation begins (`spring.jpa.properties.hibernate.jdbc.batch_size=100`, `spring.jpa.properties.hibernate.order_inserts=true`). Because `KeyTelemetryEntity` uses client-assigned UUIDs (`@Id UUID id`), Hibernate does not disable batching.
   - *Verification Method:* Integration tests verify batch execution by inspecting Hibernate statistics (`sessionFactory.getStatistics().getPrepareStatementCount()` vs `getBatchExecutionCount()`) or enabling JDBC batch execution logging (`org.hibernate.engine.jdbc.batch.internal.BatchingBatch`).
8. **Pass / Fail Threshold Rules:**  
   - **PASS:** Average committed transaction latency $< 15.0\text{ ms}$; 95th percentile ($p95$) latency $< 25.0\text{ ms}$.
   - **FAIL:** $p95 \ge 25.0\text{ ms}$ or average $\ge 15.0\text{ ms}$.
9. **Failure Diagnostic & Remediation Protocol:**  
   Verify SQLite WAL mode is active. Inspect Flyway migration indexes to ensure no redundant or unindexed foreign keys exist. Verify batch sizing configuration in `spring.jpa.properties.hibernate.jdbc.batch_size=100`.

---

### 8.3 Test 3: Main-Thread Long Task Detection (Automated CI Gate)

1. **Metric Name & Gate Classification:**  
   Main-Thread Long Task Detection (Automated CI Quality Gate).
2. **Measurement Method & Instrumentation:**  
   Playwright CDP session tracking `PerformanceObserver` with `entryTypes: ['longtask']` (`performance.getEntriesByType('longtask')`).
3. **Target Test Environment:**  
   Playwright-controlled **headless Chromium** running in GitHub Actions CI environment during automated E2E test execution (leveraging Blink's native W3C Long Tasks API).
4. **Exact Architectural Boundaries:**  
   - **Inside measurement:** Full frontend DOM rendering pipeline during active typing session, including React component tree reconciliation, Active Chunk Windowing CSS translation, SVG circle animations, and metric sparkline rendering.
   - **Outside measurement:** Backend Spring Boot background tasks and native OS desktop compositor.
5. **Warm-up Period / Pre-conditioning:**  
   3-second countdown period before keystroke generation begins to ensure all initial arena DOM nodes and assets are mounted.
6. **Sample Size & Duration:**  
   30-second sustained simulated typing test at $12.5\text{ character inputs/second}$ ($375\text{ total inputs}$ across the run, simulating 150 WPM continuous typing; Correction A).
7. **Pass / Fail Threshold Rules (Strict Boundary Consistency):**  
   - **PASS:** Zero reported Long Task entries exceeding 50 ms ($> 50\text{ ms}$) during the 30-second measurement interval.
   - **FAIL:** One or more reported Long Task entries exceeding 50 ms ($> 50\text{ ms}$).
   - *Technical Distinction (Correction B):* Zero Long Tasks verifies that no discrete JavaScript execution block starved the browser main thread for $> 50\text{ ms}$. It confirms responsiveness in headless CI, but does **not** assert physical VSYNC frame presentation, which cannot be measured without native desktop hardware.
8. **Failure Diagnostic & Remediation Protocol:**  
   Extract CDP performance trace. Identify which component render cycle triggered the long execution block (e.g. memoization failure in unrendered lines, Recharts responsive container re-measuring on keystroke, or syntax highlighter reprocessing outside the 20-line active chunk).

---

### 8.4 Test 4: Native Windows Desktop Frame Delivery (Native Desktop Acceptance Gate)

1. **Metric Name & Gate Classification:**  
   Native Windows Desktop Frame Presentation Rate (Native Desktop Acceptance Gate).
2. **Measurement Method & Instrumentation:**  
   Native Windows 11 desktop test execution running the compiled `app.exe` (WebView2).  
   *Clarification on `requestAnimationFrame` (rAF):* rAF timestamps measure browser event loop callback scheduling timing before rendering. They do **not** independently establish physical display presentation, because a frame can be delayed or dropped by the WebView2 compositor, DirectX swapchain queue, or Windows Desktop Window Manager (DWM) without rAF being aware.  
   *Native Windows Presentation Measurement Protocol:*
   - *Instrumentation:* Event Tracing for Windows (ETW) captured via **Windows Performance Recorder (WPR)** using the `General` and `DX` (DirectX/DWM) profiles, or **PresentMon** CLI (`PresentMon-x64.exe`).
   - *Relevant Presentation Events:*
     - `Microsoft-Windows-Dwm-Core`: `SCHEDULE_PRESENT`, `TokenStateChanged` (tracking frame token transitions: Submitted -> Confirmed -> Presented to Screen).
     - `Microsoft-Windows-DXGI` / `Microsoft-Windows-DxgKrnl`: `PresentStop`, `PresentHistory`, and `MMIOFlip` events (capturing the exact hardware VSYNC flip timestamp when monitor scanout commences).
   - *Frame Interval Calculation:* The physical presentation interval $\Delta t_{\text{present}} = t_{\text{flip}}[i] - t_{\text{flip}}[i-1]$, representing the exact duration between successive hardware display flips.
3. **Target Test Environment:**  
   Native Windows 11 physical desktop environment running on baseline test hardware (Intel Core i5 8th Gen or equivalent, 8 GB RAM, standard Intel UHD integrated graphics) at 1080p display resolution @ 60 Hz VSYNC refresh rate.
4. **60 Hz Display Refresh Rate Handling & Nominal Interval:**  
   - On a nominal 60 Hz display, the hardware refresh cycle is $T_{\text{refresh}} = 1000\text{ ms} / 60 \approx 16.67\text{ ms}$ (or $16.68\text{ ms}$ on standard 59.94 Hz panels).
   - A strict $< 16.6\text{ ms}$ threshold is mathematically invalid because an ideally synchronized 60 Hz flip occurs at $\approx 16.67\text{ ms}$ and would falsely fail due to standard display clock intervals.
   - Therefore, an on-time frame delivered within a single VSYNC cycle is defined with standard sync tolerance as $\Delta t_{\text{present}} \le 18.0\text{ ms}$.
5. **Dropped or Delayed Frame Classification:**  
   - *On-time frame (1 VSYNC cycle):* $\Delta t_{\text{present}} \le 18.0\text{ ms}$.
   - *Dropped / Delayed frame (missed VSYNC, $\ge 2$ refresh cycles):* Frame misses its display flip deadline and is held over to subsequent VSYNC cycles ($\Delta t_{\text{present}} \ge 25.0\text{ ms}$, typically $\approx 33.33\text{ ms}$ for 1 dropped frame, or $\ge 50.0\text{ ms}$ for multi-frame hitch).
   - *Multi-frame stall:* $\Delta t_{\text{present}} \ge 35.0\text{ ms}$ ($\ge 2$ consecutively dropped VSYNC cycles).
6. **Sample Size & Duration:**  
   30-second continuous typing session at $12.5\text{ character inputs/second}$ (375 character inputs, evaluating approximately 1,800 display frames at 60 Hz).
7. **Pass / Fail Threshold Rules:**  
   - **PASS:** $\ge 99.0\%$ of frames presented within one VSYNC refresh cycle ($\Delta t_{\text{present}} \le 18.0\text{ ms}$; dropped frame rate $< 1.0\%$); zero multi-frame stalls ($\Delta t_{\text{present}} \ge 35.0\text{ ms}$); liquid caret gliding and 5-line chunk transitions remain visually fluid without layout thrashing.
   - **FAIL:** Dropped frame rate $\ge 1.0\%$ or any single frame presentation interval $\ge 35.0\text{ ms}$.
8. **Retention of Diagnostic Artifacts & Protocol Classification:**  
   - Session trace saved as an ETL file (`typing_trainer_frame_presentation.etl`).
   - PresentMon CSV export (`typing_trainer_presentmon.csv`) recording frame presentation times, dropped frame flags, and DWM sync latency.
   - Diagnostic inspection via Windows Performance Analyzer (WPA) inspecting the DWM compositor thread, GPU queue, and WebView2 render thread.
   - *Validation Protocol Classification:* ETW/PresentMon presentation tracing requires dedicated Windows host access and administrative privileges for kernel ETW session management. It is formally classified as a **Dedicated Native Desktop Acceptance Protocol** executed on physical staging hardware, preserving the approved boundary between headless virtualized CI gates and native desktop acceptance.
