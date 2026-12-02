# STAGE 2.5 RISK REGISTER: PRACTICE ARENAS
## Technical Risk Identification, Security Assessment, Architectural Mitigation Strategies, and Contingency Plans

**Project:** Typing Trainer, Windows Desktop Application  
**Phase:** 3  
**Stage:** 2.5 (Practice Arenas: Typing Test, Learning Mode, Developer Mode)  
**Approved Baseline Commit:** `691c7b132c78ada8be9201852798ee993716ccde`  
**Execution Mode:** Risk Assessment & Planning Only (No Implementation Authorized)  
**Author:** Antigravity (Lead Engineer)  
**Product Owner:** Fairoz  

---

## 1. Technical Risk Matrix Overview

| Risk ID | Risk Category | Risk Summary | Probability | Impact | Severity Score | Status |
|---|---|---|:---:|:---:|:---:|:---:|
| **R-01** | Performance | High-Frequency Keystroke Input Jitter / React Re-render Lag at 120+ WPM | Medium | High | **HIGH** | Mitigated by Architecture |
| **R-02** | Database | SQLite Write Latency / Lock Contention during Large Telemetry Batch Ingestion | Low | High | **MEDIUM** | Mitigated by Architecture |
| **R-03** | Data Integrity | Line Ending (`CRLF` vs `LF`) and Indentation Whitespace Drift in Developer Mode | High | Medium | **HIGH** | Mitigated by Architecture |
| **R-04** | Reliability | Offline Session Loss upon Sudden Desktop Window Exit or Backend Crash | Medium | High | **HIGH** | Mitigated by Architecture |
| **R-05** | State Sync | Curriculum Star Rating Desynchronization between Client Cache and Database | Low | Medium | **LOW** | Mitigated by Architecture |
| **R-06** | Security | Unsafe Code Execution or XSS from Malicious Imported Code Files | Low | Critical | **HIGH** | Mitigated by Architecture |
| **R-07** | Performance | DOM Memory Bloat during Long Multi-Part Code File Practice | Low | Medium | **LOW** | Mitigated by Architecture |

---

## 2. Detailed Technical Risk Assessments & Mitigations

### R-01: High-Frequency Keystroke Input Jitter / React Re-render Lag
- **Category:** Performance
- **Likelihood:** Medium
- **Impact:** High
- **Severity Score:** **HIGH**
- **Description:** A typist typing at 120–150 WPM produces 10–13 keystrokes per second. If each key event triggers a full React component re-render across the entire arena tree, input latency will spike above 16 ms, causing dropped frames and sluggish caret gliding.
- **Root Cause:** Passing high-frequency keystroke state (cursor index, buffer array, live WPM) through broad React context or parent props.
- **Mitigation Strategy:**
  1. Localize high-frequency state updates to isolated leaf components (`ActiveWordSpan`, `LiquidCaret`) using selective Zustand subscriptions (`useTypingEngineStore(state => state.cursorIndex)`).
  2. Compute live Gross/Net WPM on a throttled 250 ms ticker rather than on every individual keystroke.
  3. Ensure keystroke capture executes natively in `<div tabIndex={0}>` with `preventDefault()` on Backspace and Space to eliminate browser reflow delays.
- **Contingency Plan:** If profiling shows frame drops on lower-spec hardware, fall back to direct DOM ref updates for the liquid caret position during active words.
- **Verification Criteria:**
  - Automated Vitest suite (`metricCalculator.test.ts`, `useTypingEngineStore.test.ts`) and React Profiler benchmarks simulating 150 WPM (12.5 keystrokes/sec).
  - Asserts input-to-render latency remains $< 16\text{ ms}$ (60 FPS).
  - Confirms caret animation executes smoothly with zero dropped frames.

---

### R-02: SQLite Write Latency during Key Telemetry Batch Ingestion
- **Category:** Database
- **Likelihood:** Low
- **Impact:** High
- **Severity Score:** **MEDIUM**
- **Description:** A typical 60-second typing test generates telemetry entries for 30–50 distinct characters (up to 100 max). If inserted row-by-row via individual JDBC statements, SQLite may experience write latency and thread starvation.
- **Root Cause:** SQLite write transaction overhead on Windows desktop filesystems when executing sequential unbatched inserts.
- **Mitigation Strategy:**
  1. Batch insert all `KeyTelemetryEntity` rows using Spring Data JPA `saveAll()` within the existing `@Transactional` boundary in `TypingSessionService.submitSession()`.
  2. The database is already configured in WAL (`Write-Ahead Logging`) mode with `busy_timeout = 5000ms`, allowing concurrent reads during telemetry writes.
  3. Pre-existing indexes `key_telemetry(key_char, recorded_at)` and `key_telemetry(session_id)` ensure high-speed lookups for D6 engine.
- **Contingency Plan:** If telemetry volume grows, cap telemetry ingestion to the top 40 most active keys per session.
- **Verification Criteria:**
  - JUnit 5 integration test `TypingSessionServiceTest` persisting a 100-key batch via `saveAll()`.
  - Asserts total database transaction commit duration is $< 25\text{ ms}$ under SQLite WAL mode without locking read queries.

---

### R-03: Line Ending (`CRLF` vs `LF`) and Indentation Drift in Developer Mode
- **Category:** Data Integrity
- **Likelihood:** High
- **Impact:** Medium
- **Severity Score:** **HIGH**
- **Description:** Code files created on Windows use `\r\n` (CRLF), whereas Linux/macOS files use `\n` (LF). If not normalized, invisible `\r` carriage returns will cause unexpected caret offsets, false error counts, and broken line matching in SCR-603.
- **Root Cause:** Operating system line ending variations in custom uploaded files.
- **Mitigation Strategy (Dual Representation Architecture):**
  1. Store the exact raw byte stream as `raw_source_bytes` in SQLite for uncorrupted download/export.
  2. Normalize all line breaks in the working text buffer strictly to `\n` (LF) upon file import:
     `const workingText = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');`
  3. Convert Tabs to 4 standard spaces (`\t` $\rightarrow$ `    `) for consistent character-by-character caret navigation.
  4. In Smart Auto-Advance mode, upon pressing Enter, calculate the indentation level of the target line and automatically advance the caret across leading spaces.
- **Contingency Plan:** Provide an explicit "Toggle Indentation Mode" button in SCR-602 allowing users to switch between Smart Auto-Advance and Full Manual Spacebar Typing.
- **Verification Criteria:**
  - Vitest suite `customImporter.test.ts` (TC-DEV-03) importing Windows CRLF (`\r\n`), Unix LF (`\n`), and mixed-format code files.
  - Asserts all line breaks in working buffer normalize strictly to `\n`.
  - Asserts raw byte stream preserved in `raw_source_bytes` matches the original byte-for-byte upon re-export.
  - Asserts caret offsets match exact character indices across multi-line transitions.

---

### R-04: Offline Session Loss upon Sudden Desktop Window Exit or Crash
- **Category:** Reliability
- **Likelihood:** Medium
- **Impact:** High
- **Severity Score:** **HIGH**
- **Description:** If a user closes the desktop application immediately after completing a test before the REST request finishes, the completed session and XP could be lost.
- **Root Cause:** Asynchronous network lag between webview and local Spring Boot backend.
- **Mitigation Strategy:**
  1. Implement an in-memory Outbox queue in the frontend. When a test completes, the session is staged immediately in `localStorage` before initiating the API call.
  2. Upon receiving `201 Created` from `POST /api/v1/sessions`, the staged record is purged.
  3. On application startup, `AppProviders` checks for any un-synced outbox sessions and automatically posts them to the backend.
- **Contingency Plan:** Tauri window close event hook (`onCloseRequested`) will block window exit for up to 2 seconds if an active session submission is in flight.
- **Verification Criteria:**
  - Frontend Vitest unit test simulating network disconnect during session submission.
  - Asserts session is staged in `localStorage`.
  - Asserts that upon reconnect / restart, the staged session is submitted and purged from outbox without duplicate XP award.

---

### R-05: Curriculum Star Rating Desynchronization
- **Category:** State Sync
- **Likelihood:** Low
- **Impact:** Medium
- **Severity Score:** **LOW**
- **Description:** If local frontend store updates lesson progress optimistically but the backend fails to commit, the user might see unlocked lessons that revert upon page refresh.
- **Root Cause:** Premature optimistic client state updates without backend confirmation.
- **Mitigation Strategy:**
  1. Enforce authoritative backend confirmation: Lesson completion state is updated only after receiving `200 OK` from `POST /api/v1/learning/lessons/{id}/complete`.
  2. The response returns the authoritative updated star count, pass/fail status, and the identifier of the next unlocked lesson.
- **Contingency Plan:** Provide a "Sync Progress" fallback in Settings that reconciles frontend state against `GET /api/v1/learning/progress`.
- **Verification Criteria:**
  - MockMvc integration test for `POST /api/v1/learning/lessons/{id}/complete` simulating database constraint failure.
  - Asserts frontend Zustand store does not unlock subsequent lesson until `200 OK` is verified.
  - Asserts replaying a lesson with lower score preserves higher existing star count in database.

---

### R-06: Unsafe Code Execution or XSS from Malicious Imported Code Files
- **Category:** Security
- **Likelihood:** Low
- **Impact:** Critical
- **Severity Score:** **HIGH**
- **Description:** A user could import a `.js`, `.ts`, or `.html` file containing malicious scripts (`<script>`, `eval()`, malicious payloads). If rendered unsafely or executed, it could attempt cross-site scripting or local system exploits.
- **Root Cause:** Treating uploaded code files as executable software rather than inert plaintext strings.
- **Mitigation Strategy (Strict Plaintext Sandboxing):**
  1. **Zero Execution:** Uploaded code files are strictly treated as inert plaintext strings. No compiler, interpreter, TypeScript compiler API, Node.js `eval()`, `new Function()`, or shell subprocess will ever execute uploaded code.
  2. **Safe Plaintext Rendering:** Code lines are rendered as plaintext text nodes wrapped in styled `<span>` elements with static CSS token classes. HTML tags inside code are escaped using `textContent` / React JSX string interpolation.
  3. **Strict Content Security Policy (CSP):** The production Tauri CSP forbids `unsafe-eval` and forbids external script loading.
- **Contingency Plan:** File parser immediately rejects files with non-UTF-8 binary headers.
- **Verification Criteria:**
  - Vitest automated security tests importing `.js`, `.ts`, `.html` snippets containing `<script>alert(1)</script>`, `eval()`, and `new Function()`.
  - Asserts code renders strictly as text nodes inside static `<span>` elements without DOM execution.
  - Verifies production Tauri CSP blocks dynamic evaluation.

---

### R-07: DOM Memory Bloat during Long Multi-Part Code File Practice
- **Category:** Performance
- **Likelihood:** Low
- **Impact:** Medium
- **Severity Score:** **LOW**
- **Description:** Uploading large code files (e.g. 500 KB, ~10,000 lines) could consume excessive memory if the entire tokenized syntax tree is held in DOM memory simultaneously.
- **Root Cause:** Rendering unpartitioned multi-line code in webview DOM.
- **Mitigation Strategy:**
  1. Enforce the **500 KB raw byte ceiling** strictly before file parsing (`file.size <= 512,000 bytes`).
  2. Enforce the **Deterministic Bounded Pagination Algorithm**: Files $> 30$ lines are strictly divided into balanced parts of $\le 20$ lines ($K = \lceil N / 20 \rceil$).
  3. **Active Chunk Windowing (D-03, Correction C):** The active practice chunk renders its $\le 20$ line elements in the DOM without recycling during key events, while the visual viewport displays exactly 5 visible lines (centered with hardware-accelerated CSS vertical translation). Bounding DOM elements to $\le 20$ lines guarantees negligible memory footprint ($< 5\text{ KB}$ per chunk) while completely eliminating layout thrashing and caret jitter.
- **Contingency Plan:** Automatically garbage collect completed part buffers when switching parts.
- **Verification Criteria:**
  - Vitest / Playwright test importing maximum-size 500 KB code file (~10,000 lines).
  - Asserts deterministic chunking partitions file into $\le 20$-line parts.
  - DOM inspection confirms at most 20 line elements exist in the active practice DOM at any instant ($\le 20$ lines per chunk), with exactly 5 lines displayed within the visible viewport.

---

## 3. Security, Reliability & Lifecycle Audit

In strict compliance with `SECURITY.md` and `AGENTS.md`:
1. **Tauri IPC Boundaries:** Desktop boundary strictly verified; memory IPC token handshake enforces that only the authorized desktop webview can call local backend APIs.
2. **Local Loopback Security:** Spring Boot binds strictly to `127.0.0.1` on a dynamically assigned port with CORS restricted to the Tauri custom origin.
3. **Input Scope Invariant:** Keystroke listeners are strictly bounded to active, focused practice containers. Zero global keyboard hooks or system-wide monitoring will ever be introduced.
4. **Child Process Lifecycle:** Tauri supervises the Java 21 child process using Windows Job Objects (`desktop/src-tauri/src/backend/job_object.rs`), guaranteeing clean termination and zero orphaned background processes upon desktop shutdown.
5. **No AI / Cloud Dependencies:** Zero cloud APIs, zero telemetry transmission, and zero Ollama / local LLM dependencies.
