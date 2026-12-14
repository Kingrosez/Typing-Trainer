# Stage 2.5.2 Readiness Review and Implementation Proposal: Typing Test Arena

**Project:** Typing Trainer, Windows Desktop Application  
**Phase:** 3  
**Stage:** 2.5.2 (Typing Test Arena: SCR-201, SCR-202, SCR-203)  
**Author:** Antigravity (Lead Engineer & Technical Architect)  
**Product Owner:** Fairoz  
**Status:** **APPROVED BY PRODUCT OWNER — PENDING IMPLEMENTATION AUTHORIZATION**  
**Execution Mode:** Review and Planning Only (Implementation NOT Authorized)  
**Date:** 2026-11-23  

---

## 1. Executive Summary

With the successful technical acceptance and closure of Stage 2.5.1, the Typing Trainer project is prepared to transition to **Stage 2.5.2: Typing Test Arena Implementation (D4)**.

Stage 2.5.2 implements the first complete user-facing practice arena, encompassing:
1. **SCR-201: Typing Test Configurator:** Target duration selector (15s sprint, 30s, 60s official benchmark, 120s marathon), standard corpus selector (common words, quotes, custom), and pace-car toggle.
2. **SCR-202: Live Typing Arena:** 5-line windowed reading stage strictly conforming to the approved D-03 constraints (exactly 5 visually visible lines, maximum 20 line elements in the active DOM chunk), liquid gliding caret, real-time WPM/accuracy tickers, and pause modal on `Esc`.
3. **SCR-203: Typing Test Results Scorecard:** Final Net WPM, Gross WPM, Accuracy, Consistency, 1-second WPM sparkline, official benchmark qualification badge, and Weak-Key drill CTA.
4. **Live Ingestion Loop:** Session submission via `POST /api/v1/sessions` delivering per-key diagnostic telemetry to the backend, immediately updating Dashboard widgets (W-01 through W-10).

Before initiating Stage 2.5.2 UI construction, six outstanding technical findings from the Stage 2.5.0 review must be resolved within the typing engine foundation:
- **REV-01 (HIGH / D-06):** Zustand in-place mutation preventing reliable React re-rendering.
- **REV-02 (MEDIUM):** Independent monotonic clocks causing timer drift between hook and store.
- **REV-03 (MEDIUM):** Missing `COMPLETE` transition from `PAUSED` state and pause duration finalization.
- **REV-04 (LOW):** Strict FSM reset enforcement, state-machine validation, and atomic session reinitialization.
- **REV-05 (LOW / D-05):** Conflation of cumulative incorrect strokes and active uncorrected errors on Backspace.
- **REV-08 (LOW / D-07):** Double-space tokenization and custom-text normalization contract (zero silent content loss; trailing newlines preserved by default; explicit caller-supplied opt-in for clipboard artifact cleanup).

The Product Owner has reviewed the technical direction and approved decisions **D-05**, **D-06** (preserving the D-03 5-line viewport and 20-line DOM chunk), and **D-07** (with trailing newline preservation and Zero Silent Content Loss), along with strict implementation conditions for **REV-02**, **REV-03**, and **REV-04**.

---

## 2. Detailed Technical Audit and Remediation Plans

### 2.1 REV-01 (D-06): Zustand In-Place Mutation Prevents Reliable React Re-Rendering

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`:
- Lines 202–225: Keystroke processing directly mutates the active character node: `characters[cursorIndex] = updatedNode;`.
- Lines 239–243: Smart auto-advance mutates indentation characters directly: `characters[nextCursorIndex] = { ...candidateNode, status: 'correct' };`.
- Lines 270–273: State update is dispatched via:
  ```typescript
  set({
    cursorIndex: nextCursorIndex,
    metrics: nextMetrics,
  });
  ```
  `characters` is completely omitted from the `set()` payload.
- Lines 346–349 & 361–373: Backspace handling mutates `characters[prevIndex]` in place and again omits `characters` from `set()`.

**Supporting Evidence:** In React 19 and Zustand 5 (`useSyncExternalStore`), state change detection evaluates `Object.is(previousSelection, nextSelection)`. When React components subscribe to characters via `const characters = useTypingEngineStore(s => s.characters)`, the array reference never changes. React skips component re-renders, resulting in a frozen UI where typed characters never update visually.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`
- Methods: `handleClassifiedKey` (lines 136–279), `handleBackspace` (lines 306–374).

#### 3. Root Cause
The engine author intentionally avoided array copies to minimize garbage collection overhead in headless benchmarks (`// Direct update of the active character node (in-place to prevent GC pressure)`). While effective in headless Node.js unit tests that inspect store state directly, it violates React's immutability contract.

#### 4. Approved Technical Correction (D-06)
The Product Owner has approved D-06 with a specific design correction preserving D-03:
1. **Store-Level Shallow Immutability:** When a character or backspace is processed, update via a shallow array copy:
   ```typescript
   const nextCharacters = [...characters];
   nextCharacters[cursorIndex] = updatedNode;
   set({
     characters: nextCharacters,
     cursorIndex: nextCursorIndex,
     metrics: nextMetrics,
   });
   ```
2. **Preserve D-03 Design Constraints (SCR-202):**
   - **Exactly 5 visually visible lines** (lines $i-2$, $i-1$, active line $i$, $i+1$, $i+2$) with viewport height locked to $5 \times \text{line-height}$ and `overflow: hidden`.
   - **Maximum 20 line elements in active DOM chunk** (maximum 20 lines per chunk) to eliminate off-screen DOM overhead.
   - **Do NOT replace the approved 5-line viewport with a 3-line viewport.**
   - **Sub-millisecond Performance:** Use memoized line and character components and selective Zustand subscriptions (atomic index selectors or shallow comparisons) to ensure keystroke processing latency remains $< 1.0\text{ ms}$ (p99 $< 2.0\text{ ms}$) without rendering off-screen nodes.

#### 5. Affected Components and Dependencies
- Store: `useTypingEngineStore.ts`
- Stage 2.5.2 UI: `LiveTypingArena.tsx`, `CaretGlider.tsx`, `MonospaceParagraph.tsx`.

#### 6. Test Strategy
- **Unit Test:** `useTypingEngineStore.test.ts`: Verify store subscription emission:
  ```typescript
  let emittedCharacters: CharacterNode[] | null = null;
  const unsub = useTypingEngineStore.subscribe(state => {
    emittedCharacters = state.characters;
  });
  store.handleKeyPress('a');
  expect(emittedCharacters).not.toBe(initialCharacters);
  expect(emittedCharacters[0].status).toBe('correct');
  unsub();
  ```
- **Component Test:** Render a test harness subscribing to `s.characters`, simulate keypresses, and assert that the DOM updates character classes (`text-emerald-500` for correct, `text-rose-500` for incorrect).
- **Benchmark Regression:** Re-run 150 WPM latency benchmark to verify p99 remains $< 2.0\text{ ms}$.

#### 7. Acceptance Criteria
- React components subscribing to `characters` re-render on every keystroke.
- P99 keystroke processing latency remains $< 2.0\text{ ms}$ on a 500-keystroke test.
- Viewport strictly renders 5 visible lines with $\le 20$ lines in the active DOM chunk.

#### 8. Risks and Regressions
- Minimal memory allocation: 500 element array allocation at 12.5 keystrokes/sec requires $< 50\text{ KB/sec}$, cleanly collected in V8 generation 0.

#### 9. Implementation Sequence
- **Priority 1 (First).** Prerequisite for any React component integration.

---

### 2.2 REV-02: Authoritative Store Clock in `useMonotonicTimer`

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/hooks/useMonotonicTimer.ts` (line 113):
```typescript
const clockRef = useRef<MonotonicClock>(new MonotonicClock());
```
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (line 83):
```typescript
const clock = new MonotonicClock();
```
**Supporting Evidence:** The UI timer countdown hook runs on `clockRef`, while metric calculation, WPM sparkline sampling, and session completion payloads run on the store's `clock`. When `startRunning()` is called, the store clock starts immediately; `useMonotonicTimer` only starts when React runs the `useEffect` on the next frame. Over a 60-second test with pause/resume cycles, this introduces 10–50 ms of timer drift between the UI display and submitted database metrics.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/hooks/useMonotonicTimer.ts` (lines 106–175).

#### 3. Root Cause
Instantiation of an independent timer engine in the hook adapter instead of referencing the store's authoritative clock.

#### 4. Approved Technical Correction and Implementation Condition
The Product Owner has established the following implementation condition:
> **REV-02 Condition:** The store clock remains authoritative. Do NOT instantiate independent clocks in `useMonotonicTimer`.

- `useMonotonicTimer` directly accesses the authoritative store clock from `useTypingEngineStore`.
- Remove `clockRef = useRef<MonotonicClock>(new MonotonicClock())` entirely.
- In test scenarios or custom options, accept an optional `clock?: MonotonicClock`, defaulting directly to `useTypingEngineStore.getState().clock`. No fallback to instantiating an independent clock is permitted.
- All tick evaluations, elapsed calculations, and remaining duration calculations derive exclusively from the authoritative store clock.

#### 5. Affected Components and Dependencies
- Hook: `useMonotonicTimer.ts`
- Store: `useTypingEngineStore.ts`
- Arena UI: `LiveTypingArena.tsx`, `TypingTestResults.tsx`.

#### 6. Test Strategy
- **Unit Test:** `monotonicTimer.test.ts`: Mount `useMonotonicTimer`, start the session, pause for 500ms, resume, and assert that `activeSeconds` matches `store.clock.getActiveDurationSeconds()` within $\pm 0.001\text{ s}$.
- Assert that no secondary `MonotonicClock` instance is constructed during hook lifecycle.

#### 7. Acceptance Criteria
- Absolute zero clock drift between UI timer display and session submission payload.
- No independent `MonotonicClock` instances exist in `useMonotonicTimer`.

#### 8. Risks and Regressions
- Tests of `useMonotonicTimer` must pass an explicit clock or initialize the store clock beforehand.

#### 9. Implementation Sequence
- **Priority 2.** Implemented immediately after REV-01.

---

### 2.3 REV-03: `PAUSED` State Transition and Accumulated Pause Finalization

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/core/typingStateMachine.ts` (line 29):
```typescript
const VALID_TRANSITIONS: Record<EngineState, EngineEvent['type'][]> = {
  // ...
  PAUSED: ['RESUME', 'ABORT', 'RESET'],
};
```
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (lines 404–405):
```typescript
completeSession: (now: number = performance.now()): SessionCompletionPayload => {
  // ...
  const nextState = transitionEngine(state.engineState, { type: 'COMPLETE' });
```
**Supporting Evidence:** If a user pauses the test (e.g. opens the pause modal with `Esc`) and clicks "Finish / Submit Test", or if a timed sprint's timer expires while paused, `completeSession()` throws an unhandled exception: `Error: Illegal typing engine transition from state "PAUSED" via event "COMPLETE"`.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/core/typingStateMachine.ts` (line 29)
- File: `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (lines 404–440).

#### 3. Root Cause
Omission of `'COMPLETE'` from the list of valid events in the `PAUSED` state, combined with unfinalized pause intervals when terminating directly from `PAUSED`.

#### 4. Approved Technical Correction and Implementation Condition
The Product Owner has established the following implementation condition:
> **REV-03 Condition:** Completing a paused session must correctly finalize accumulated pause duration before calculating final session metrics.

1. In `typingStateMachine.ts`, add `'COMPLETE'` to `VALID_TRANSITIONS.PAUSED`:
   ```typescript
   PAUSED: ['RESUME', 'COMPLETE', 'ABORT', 'RESET'],
   ```
2. In `useTypingEngineStore.ts` (`completeSession`):
   - When completing while `engineState === 'PAUSED'`, finalize the in-flight pause interval:
     ```typescript
     if (engineState === 'PAUSED') {
       clock.finalizeCurrentPause(now); // Finalizes accumulatedPauseDurationMs
     }
     ```
   - Transition to `COMPLETED`:
     ```typescript
     const nextState = transitionEngine(state.engineState, { type: 'COMPLETE' });
     ```
   - Calculate final metrics (Gross WPM, Net WPM, accuracy, consistency) using the finalized active duration ($t_{\text{active}} = t_{\text{total}} - t_{\text{accumulated\_pause}}$).

#### 5. Affected Components and Dependencies
- Core FSM: `typingStateMachine.ts`
- Monotonic Clock: `MonotonicClock.ts`
- Store: `useTypingEngineStore.ts`
- Pause Modal: `PauseModal.tsx`.

#### 6. Test Strategy
- **Unit Test:** `typingStateMachine.test.ts`:
  - `expect(canTransition('PAUSED', { type: 'COMPLETE' })).toBe(true);`
  - `expect(transitionEngine('PAUSED', { type: 'COMPLETE' })).toBe('COMPLETED');`
- **Store Integration Test:** Call `pauseSession()`, wait 500ms, then call `completeSession()`. Verify:
  - Session transitions to `COMPLETED`.
  - `accumulatedPauseDurationMs` reflects the full 500ms pause.
  - Active duration correctly excludes the 500ms pause.
  - Metrics are computed accurately without NaN or negative values.

#### 7. Acceptance Criteria
- `completeSession()` executes cleanly from `PAUSED` state.
- Accumulated pause duration is finalized exactly upon completion.

#### 8. Risks and Regressions
- None. Safe additive transition with robust time accounting.

#### 9. Implementation Sequence
- **Priority 3.** Prerequisite for Pause Modal implementation.

---

### 2.4 REV-04: Strict FSM Reset Enforcement and Atomic State Reinitialization

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/core/typingStateMachine.ts` (line 28):
```typescript
RUNNING: ['PAUSE', 'COMPLETE', 'ABORT'],
```
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (lines 448–451):
```typescript
resetSession: () => {
  const { targetText, config } = get();
  get().initializeSession(targetText, config);
},
```
**Supporting Evidence:**
1. `VALID_TRANSITIONS.RUNNING` omits `'RESET'`, making `{ type: 'RESET' }` an illegal transition from `RUNNING`.
2. `resetSession()` bypasses the state machine entirely by directly invoking `initializeSession()`, which hardcodes `engineState: 'IDLE'`.
3. If an external caller or shortcut invokes `initializeSession()` while the engine is in `RUNNING` or `PAUSED`, it forcefully wipes out the session without FSM validation.
4. The previous proposal calculated `const nextState = transitionEngine(engineState, { type: 'RESET' })` but then called `initializeSession()`, which discarded `nextState` and permitted an unvalidated bypass.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/core/typingStateMachine.ts` (lines 25–33, 53–70)
- File: `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (`initializeSession` lines 98–119, `resetSession` lines 448–451).

#### 3. Root Cause
Incomplete transition definitions for `RUNNING` combined with an architectural shortcut in `resetSession()` and lack of FSM preconditions in `initializeSession()`.

#### 4. Approved Technical Correction and Implementation Specification
The Product Owner has established the following mandatory requirements:
> **REV-04 Requirements:**
> - The validated FSM transition result must determine the resulting engine state.
> - Reset cannot independently bypass FSM validation.
> - All session state, metrics, cursor positions, character statuses, timers, and pause accounting must be reset consistently.
> - `RUNNING` $\to$ `RESET` and `PAUSED` $\to$ `RESET` must be covered by tests.
> - Invalid transitions must remain strictly rejected.

##### 1. FSM Transition Invariants (`typingStateMachine.ts`)
Add `'RESET'` to `VALID_TRANSITIONS.RUNNING`:
```typescript
const VALID_TRANSITIONS: Record<EngineState, EngineEvent['type'][]> = {
  IDLE: ['START_COUNTDOWN', 'START_RUNNING'],
  COUNTDOWN: ['START_RUNNING', 'ABORT', 'RESET'],
  RUNNING: ['PAUSE', 'COMPLETE', 'ABORT', 'RESET'], // Added in REV-04
  PAUSED: ['RESUME', 'COMPLETE', 'ABORT', 'RESET'],  // COMPLETE in REV-03; RESET supported
  COMPLETED: ['RESET'],
  ABORTED: ['RESET'],
};
```
- In `transitionEngine(currentState, event)`:
  - For `event.type === 'RESET'`: returns `'IDLE'`.
  - For `currentState === 'IDLE'` and event `RESET`: `canTransition('IDLE', { type: 'RESET' })` evaluates to `false`. `transitionEngine` throws `Illegal typing engine transition from state "IDLE" via event "RESET"`. Invalid transitions remain strictly rejected.

##### 2. Store Implementation (`useTypingEngineStore.ts`)
- **Strict FSM Validation in `resetSession()`:**
  `resetSession()` must execute `transitionEngine()` and use the validated result to assign `engineState`:
  ```typescript
  resetSession: () => {
    const { engineState, targetText, clock, telemetryCollector } = get();

    // 1. Strict FSM transition check - throws if transition is illegal
    const nextEngineState = transitionEngine(engineState, { type: 'RESET' });

    // 2. Consistent timer and pause accounting reset
    clock.reset(); // Resets startTime, endTime, isPaused, accumulatedPauseDurationMs = 0

    // 3. Clear telemetry buffers and overflow accounting
    telemetryCollector.reset();

    // 4. Reconstruct clean character array with pending status
    const resetCharacters: CharacterNode[] = targetText.split('').map((char) => ({
      char,
      status: 'pending',
      attempts: 0,
      hasDiagnosticError: false,
    }));

    // 5. Atomic state update using the validated FSM nextEngineState
    set({
      engineState: nextEngineState, // Guaranteed 'IDLE' from FSM
      characters: resetCharacters,
      cursorIndex: 0,
      metrics: { ...DEFAULT_METRICS },
      wpmHistory: [],
      lastWpmSecondRecorded: 0,
    });
  },
  ```

- **Precondition Guard on `initializeSession()`:**
  `initializeSession(targetText, config)` is reserved strictly for setting up a session when the engine is in `IDLE`. It cannot be used to bypass an active session:
  ```typescript
  initializeSession: (targetText: string, config?: Partial<SessionConfig>) => {
    const { engineState, clock, telemetryCollector } = get();
    if (engineState !== 'IDLE') {
      throw new Error(
        `Cannot initialize session while engine is in state "${engineState}". Active sessions must be reset via resetSession() first.`
      );
    }

    clock.reset();
    telemetryCollector.reset();

    const characterNodes: CharacterNode[] = targetText.split('').map((char) => ({
      char,
      status: 'pending',
      attempts: 0,
      hasDiagnosticError: false,
    }));

    set({
      targetText,
      characters: characterNodes,
      cursorIndex: 0,
      config: { ...DEFAULT_CONFIG, ...config },
      engineState: 'IDLE',
      metrics: { ...DEFAULT_METRICS },
      wpmHistory: [],
      lastWpmSecondRecorded: 0,
    });
  },
  ```

#### 5. Affected Components and Dependencies
- Core FSM: `typingStateMachine.ts`
- Store: `useTypingEngineStore.ts`
- Arena UI: Restart button, keyboard restart shortcut (`Tab + Enter`), Pause Modal restart action.

#### 6. Test Strategy
- **Unit Tests (`typingStateMachine.test.ts`):**
  - `expect(canTransition('RUNNING', { type: 'RESET' })).toBe(true);`
  - `expect(transitionEngine('RUNNING', { type: 'RESET' })).toBe('IDLE');`
  - `expect(canTransition('PAUSED', { type: 'RESET' })).toBe(true);`
  - `expect(transitionEngine('PAUSED', { type: 'RESET' })).toBe('IDLE');`
  - `expect(canTransition('COMPLETED', { type: 'RESET' })).toBe(true);`
  - `expect(transitionEngine('COMPLETED', { type: 'RESET' })).toBe('IDLE');`
  - `expect(canTransition('ABORTED', { type: 'RESET' })).toBe(true);`
  - `expect(transitionEngine('ABORTED', { type: 'RESET' })).toBe('IDLE');`
  - `expect(canTransition('IDLE', { type: 'RESET' })).toBe(false);`
  - `expect(() => transitionEngine('IDLE', { type: 'RESET' })).toThrow(/Illegal typing engine transition/);`
- **Store Integration Tests (`useTypingEngineStore.test.ts`):**
  - **RUNNING $\to$ RESET:** Start session, type 5 characters, advance timer, call `resetSession()`. Verify:
    - `engineState === 'IDLE'`.
    - `cursorIndex === 0`.
    - All characters have `status: 'pending'`, `attempts: 0`.
    - `metrics` match `DEFAULT_METRICS` (0 WPM, 100% accuracy, 0 strokes).
    - `clock.getActiveDurationSeconds() === 0`.
    - `telemetryCollector.getEvents()` is empty.
  - **PAUSED $\to$ RESET:** Start session, pause session, verify `accumulatedPauseDurationMs > 0`, call `resetSession()`. Verify clean reset to `IDLE` with pause accounting reset to 0.
  - **Bypass Prevention:** While in `RUNNING` or `PAUSED`, calling `initializeSession('new text')` throws an error and leaves the running session undisturbed.
  - **Invalid Transition Rejection:** Calling `resetSession()` when already `IDLE` throws an error.

#### 7. Acceptance Criteria
- `resetSession()` determines engine state solely through `transitionEngine(engineState, { type: 'RESET' })`.
- Neither `resetSession()` nor `initializeSession()` can bypass FSM validation.
- All session state, metrics, cursor position, character statuses, timers, and pause accounting are completely and consistently reset.
- `RUNNING` $\to$ `RESET` and `PAUSED` $\to$ `RESET` are verified by unit and store tests.
- Invalid transitions are strictly rejected.

#### 8. Risks and Regressions
- None. Strengthens FSM invariants and eliminates potential memory/state leaks across sessions.

#### 9. Implementation Sequence
- **Priority 4.** Paired with REV-03.

---

### 2.5 REV-05 (D-05): Cumulative Error Tracking vs. Active Uncorrected Errors

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`:
- When typing a wrong character (lines 221–222):
  ```typescript
  nextIncorrectStrokes += 1;
  nextUncorrectedErrors += 1;
  ```
- When backspacing over a wrong character (lines 340–343):
  ```typescript
  } else if (prevNode.status === 'incorrect') {
    nextIncorrectStrokes = Math.max(0, nextIncorrectStrokes - 1);
    nextUncorrectedErrors = Math.max(0, nextUncorrectedErrors - 1);
  }
  ```
**Supporting Evidence:** Decrementing `nextIncorrectStrokes` causes `incorrectStrokes` to equal `uncorrectedErrors` at all times. If a typist makes 10 errors and backspaces over all 10 of them, `incorrectStrokes` drops back to 0. Historical error attempts are erased, distorting accuracy and telemetry.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`
- Method: `handleBackspace` (lines 334–344).

#### 3. Root Cause
Conflation of **cumulative keystroke errors** ($E_{\text{stroke}}$, an immutable count of mistyped characters) with **active uncorrected errors** ($E_{\text{uncorrected}}$, remaining mistakes in the text).

#### 4. Approved Technical Correction (D-05)
The Product Owner has approved D-05:
> **D-05: Cumulative Error Tracking — APPROVED:**
> - `incorrectStrokes` must remain cumulative within the current session.
> - Backspace must never decrement `incorrectStrokes`.
> - `uncorrectedErrors` tracks active mistakes remaining in the text.
> - Backspace decrements only `uncorrectedErrors` when removing an incorrect character.
> - Preserve original typo attribution for accuracy and D6 telemetry.

In `handleBackspace()`:
```typescript
if (prevNode.status === 'correct' || prevNode.status === 'corrected') {
  nextCorrectStrokes = Math.max(0, nextCorrectStrokes - 1);
} else if (prevNode.status === 'incorrect') {
  // Cumulative incorrectStrokes remains untouched!
  nextUncorrectedErrors = Math.max(0, nextUncorrectedErrors - 1);
}
```
- Backspace preserves cumulative `incorrectStrokes`.
- Accuracy calculation:
  $$\text{Accuracy} = \frac{\text{correctStrokes}}{\text{totalStrokes}} \times 100 = \frac{\text{correctStrokes}}{\text{correctStrokes} + \text{incorrectStrokes}} \times 100$$
- Net WPM calculation penalty continues to apply uncorrected errors at session end:
  $$W_{\text{net}} = \max\left(0, W_{\text{gross}} - \frac{\text{uncorrectedErrors} \times 5}{t_{\text{active}}}\right)$$
- D6 telemetry preserves the recorded mistyped character events in the key telemetry buffer.

#### 5. Affected Components and Dependencies
- Store: `useTypingEngineStore.ts`
- Scorecard: `TypingTestResults.tsx` (displays "Corrected Errors: X, Uncorrected Errors: Y").

#### 6. Test Strategy
- **Unit Test:** `backspaceAccounting.test.ts`:
  1. Type wrong character: `incorrectStrokes = 1, uncorrectedErrors = 1`.
  2. Press Backspace: `incorrectStrokes = 1` (preserved), `uncorrectedErrors = 0`.
  3. Type correct character: `totalStrokes = 2, correctStrokes = 1, incorrectStrokes = 1, correctedErrors = 1`.
  4. Assert `accuracy = 50%` ($1 / 2$).

#### 7. Acceptance Criteria
- Backspace preserves cumulative `incorrectStrokes` while decrementing active `uncorrectedErrors`.
- Backspace never increments `totalStrokes`.
- Original typo attribution is preserved for D6 telemetry.

#### 8. Risks and Regressions
- Tests expecting `incorrectStrokes == uncorrectedErrors` must be updated to reflect the approved distinction.

#### 9. Implementation Sequence
- **Priority 5.** Pre-requisite for Results Scorecard metric display.

---

### 2.6 REV-08 (D-07): Custom-Text Normalization Contract and Corpus Sanitation Pipeline

#### 1. Original Finding and Supporting Evidence
In `desktop/src/features/typing-engine/store/useTypingEngineStore.ts` (line 102):
```typescript
const characterNodes: CharacterNode[] = targetText.split('').map((char) => ({ ... }));
```
**Supporting Evidence:**
1. If standard prose text contains consecutive spaces (e.g. double spaces after periods) or tabs, standard HTML collapses them unless `white-space: pre-wrap` is set, causing cursor desynchronization.
2. In custom user text, arbitrary combinations of horizontal whitespace collapsing (e.g. `/[ \t]+/g` $\to$ `' '`) and outer `.trim()` silently delete meaningful content, such as intentional stanza indentation in poetry, dialogue formatting, multi-space layout, or tabular structures.
3. Automatically stripping trailing newlines via string-only inspection (`text.replace(/\n$/, '')`) deletes author-intended trailing line breaks because string inspection cannot distinguish clipboard software artifacts from user intent.
4. Unsanitized Unicode control characters (zero-width spaces `\u200B`, BOM `\uFEFF`, non-breaking spaces `\u00A0`) trap the user's cursor because standard keyboards cannot input them.
5. If the UI reading stage and the typing engine's internal character node array consume different variants of a text string, the user visually observes characters they cannot type or enters characters that do not match the target nodes.

#### 2. Affected Source Files and Methods
- File: `desktop/src/features/typing-engine/store/useTypingEngineStore.ts`
- File: `desktop/src/features/typing-test/config.ts` (corpus generators)
- Future Stage 2.5.2 UI: `desktop/src/features/typing-test/components/LiveTypingArena.tsx`.

#### 3. Root Cause
Lack of an explicit, mode-aware normalization specification that distinguishes between flowing drill prose, structured code, and user-provided custom literature, combined with blind string heuristics attempting to detect clipboard artifacts.

#### 4. Approved Technical Correction (D-07 Contract)
The Product Owner has approved D-07 with the following strict contract:
> **D-07 Normalization Contract:**
> - Built-in standard corpora continue to collapse consecutive whitespace.
> - Developer Mode preserves indentation and meaningful whitespace.
> - Custom text preserves intentional line breaks, paragraph breaks, meaningful spacing, and **trailing newlines by default**.
> - Do not infer clipboard artifacts from the string alone.
> - If clipboard cleanup is required, expose it as an explicit option or paste-source metadata supplied by the calling component (`stripClipboardTrailingNewline?: boolean`), applied only when the calling component reliably establishes that the final newline is an unwanted artifact.
> - The **Zero Silent Content Loss** principle remains strictly mandatory.
> - Every permitted normalization operation is explicitly documented and tested.
> - The displayed passage and typing-engine target consume exactly the same normalized string.

Create a dedicated normalization utility `desktop/src/features/typing-engine/utils/normalizeCorpusText.ts`:

```typescript
export type CorpusNormalizationMode = 'standard' | 'developer' | 'custom';

export interface NormalizeCorpusOptions {
  mode?: CorpusNormalizationMode;
  /**
   * Explicit opt-in for clipboard artifact removal.
   * Strip an unwanted trailing newline if and only if the caller (e.g., paste handler
   * or file importer) explicitly determines from external event metadata that an
   * extraneous newline was appended by clipboard software.
   * Default: false (preserves trailing newlines).
   */
  stripClipboardTrailingNewline?: boolean;
}

export function normalizeCorpusText(
  text: string,
  options?: CorpusNormalizationMode | NormalizeCorpusOptions
): string;
```

#### 5. Explicit Permitted Operations by Mode

##### Mode A: Built-in Standard Corpora (`mode: 'standard'`)
Designed for standard flowing touch-typing benchmarks (Top 200/1000 words, famous quotes):
1. **CRLF Canonicalization:** Replace `\r\n` and `\r` with `\n`.
2. **Invisible Character Stripping:** Remove zero-width spaces (`\u200B`, `\u200C`, `\u200D`) and BOM (`\uFEFF`).
3. **Non-Breaking Space Conversion:** Convert non-breaking space `\u00A0` and Unicode fixed spaces (`\u202F`, `\u2007`, `\u205F`) to standard ASCII space `\u0020`.
4. **Whitespace Collapsing:** Collapse all consecutive whitespace characters (spaces, tabs, newlines) into a single ASCII space `text.replace(/\s+/g, ' ')`.
5. **Outer Trim:** Strip leading and trailing whitespace (`.trim()`).

##### Mode B: Developer Mode (`mode: 'developer'`)
Designed for code typing practice (JavaScript, TypeScript, Python, Rust, Java, etc.):
1. **CRLF Canonicalization:** Replace `\r\n` and `\r` with `\n`.
2. **Invisible Character Stripping:** Remove zero-width characters (`\u200B`, `\u200C`, `\u200D`, `\uFEFF`).
3. **Non-Breaking Space Conversion:** Convert `\u00A0` and Unicode spaces to standard ASCII space `\u0020`.
4. **Indentation Preservation:** Preserve all leading line spaces, tabs, and multi-space alignment verbatim.
5. **Trailing Whitespace Cleanup:** Strip trailing spaces and tabs from lines (`.replace(/[ \t]+$/gm, '')`) without altering line breaks or indentation.
6. **No Aggressive Outer Trim:** Do not strip leading indentation from line 1.

##### Mode C: Custom User Text (`mode: 'custom'`)
Designed for user-pasted literature, articles, poetry, dialogue, and custom drills.
**Core Principle: Zero Silent Content Loss.** Never delete printable text, intentional punctuation, author formatting, or meaningful spacing.
**Exhaustive List of Permitted Operations (Only the following 4 operations are allowed):**
1. **Line Ending Canonicalization:** Convert `\r\n` (Windows CRLF) and `\r` (legacy Mac) to canonical `\n` (Unix LF).
2. **Invisible & Zero-Width Character Sanitization:** Strip `\u200B`, `\u200C`, `\u200D`, and `\uFEFF` to prevent cursor traps.
3. **Non-Breaking Space Conversion:** Convert `\u00A0`, `\u202F`, `\u2007`, and `\u205F` to standard typable ASCII space `\u0020`.
4. **Explicit Clipboard Artifact Cleanup (Opt-in Only):**
   When and only when the calling component supplies `stripClipboardTrailingNewline: true` based on verified external event metadata, strip the final unwanted newline (`text.replace(/\n$/, '')`).

**Explicit Prohibitions for Custom Text:**
- **NO Default Trailing Newline Stripping:** Trailing newlines (single or multiple) are **strictly preserved by default**.
- **NO String-Only Artifact Inference:** The normalization function never guesses whether a newline is a clipboard artifact from string content alone.
- **NO Horizontal Space Collapsing:** Multi-space sequences (e.g. double spaces after periods, caesura in poetry, indentation) are **preserved verbatim**.
- **NO General Trim:** Leading spaces, indentation, and paragraph margins are **preserved verbatim**.
- **NO Line-Break / Paragraph Removal:** All single line breaks (`\n`) and multiple paragraph breaks (`\n\n`) are **preserved verbatim**.
- **NO Character Deletion:** All printable Unicode characters, symbols, and punctuation remain unaltered.

#### 6. Single Source of Truth Invariant
- `LiveTypingArena.tsx` and `useTypingEngineStore.initializeSession()` consume the exact same normalized text instance.
- Monospace reading stage styles:
  ```css
  white-space: pre-wrap;
  word-break: break-word;
  tab-size: 4;
  ```
- Every character node at index $k$ in the store corresponds 1:1 with the rendered glyph at position $k$ in the DOM.

#### 7. Test Strategy (`normalizeCorpusText.test.ts`)
- **Standard Mode:**
  - `"The   quick\tbrown\r\nfox"` $\to$ `"The quick brown fox"`.
  - Leading/trailing whitespace trimmed.
- **Developer Mode:**
  - `"  function test() {\n    return 42;\n  }"` preserved with indentation intact.
  - Trailing spaces on lines stripped, but empty lines preserved.
- **Custom Text Mode (Zero Silent Content Loss & Trailing Newline Preservation):**
  - **Intentionally Supplied Trailing Newline (Default):**
    `normalizeCorpusText("Line 1\nLine 2\n", 'custom')` $\to$ `"Line 1\nLine 2\n"` (preserved verbatim).
  - **Multiple Trailing Newlines (Default):**
    `normalizeCorpusText("Poem stanza\n\n\n", 'custom')` $\to$ `"Poem stanza\n\n\n"` (all three newlines preserved).
  - **Clipboard Input With Explicitly Identified Unwanted Final Newline:**
    `normalizeCorpusText("Line 1\nLine 2\n", { mode: 'custom', stripClipboardTrailingNewline: true })` $\to$ `"Line 1\nLine 2"`.
  - **Normal Pasted Text Without Content Loss:**
    `normalizeCorpusText("  Line 1    with   spaces\n\n  Line 2\n", 'custom')` $\to$ `"  Line 1    with   spaces\n\n  Line 2\n"`.
  - **Sanitize Non-Breaking Spaces:** `"A\u00A0B\n"` $\to$ `"A B\n"`.
  - **Sanitize Zero-Width Characters:** `"Word\u200B\uFEFF1\n"` $\to$ `"Word1\n"`.
  - **Normalize CRLF:** `"Line 1\r\nLine 2\r\n"` $\to$ `"Line 1\nLine 2\n"`.
- **Single Source of Truth Test:**
  Assert that character nodes generated in store match `normalizeCorpusText(input, 'custom').split('')` exactly without discrepancy.

#### 8. Acceptance Criteria
- Built-in corpora collapse whitespace; Developer Mode preserves code formatting; Custom Text preserves all intentional spacing, line breaks, and trailing newlines by default.
- No meaningful custom content is silently deleted.
- Clipboard trailing-newline cleanup is applied only when explicitly requested via caller metadata.
- Displayed passage and typing engine consume the identical normalized string.

#### 9. Risks and Regressions
- None. Strict mode separation and opt-in metadata prevent conflicting rules from impacting standard tests.

#### 10. Implementation Sequence
- **Priority 6.** Implemented during corpus loading setup in Stage 2.5.2.

---

## 3. Stage 2.5.2 Implementation Breakdown and WBS

```
STAGE 2.5.2: TYPING TEST ARENA (3 PERSON-DAYS)
├── Step 1: Engine Foundation Hardening (0.5 Person-Day)
│   ├── Remediate REV-01 (D-06: shallow-copy immutability in Zustand)
│   ├── Remediate REV-02 (authoritative store clock in useMonotonicTimer)
│   ├── Remediate REV-03 (COMPLETE in VALID_TRANSITIONS.PAUSED + pause finalization)
│   ├── Remediate REV-04 (RESET in VALID_TRANSITIONS.RUNNING + FSM-governed reset)
│   ├── Remediate REV-05 (D-05: cumulative incorrectStrokes preservation)
│   └── Remediate REV-08 (D-07: normalizeCorpusText utility + trailing newline preservation)
│
├── Step 2: SCR-201 TypingTestConfigurator (0.75 Person-Day)
│   ├── Duration picker: 15s (Sprint), 30s, 60s (Official Benchmark), 120s (Marathon)
│   ├── Corpus selector: Top 200 Words, Top 1000 Words, Famous Quotes, Custom Text
│   ├── Pace Car toggle: visual target speed shadow (default disabled)
│   └── Start CTA & Hotkey bindings (Space/Enter to launch)
│
├── Step 3: SCR-202 LiveTypingArena (1.0 Person-Day)
│   ├── Monospace reading stage strictly conforming to D-03:
│   │   ├── Exactly 5 visually visible lines (lines i-2 through i+2)
│   │   ├── Viewport locked to 5 × line-height with overflow: hidden
│   │   └── Maximum 20 line elements in the active DOM chunk
│   ├── Smooth liquid gliding caret (CSS transform transition: left 75ms ease-out)
│   ├── Character state styling: pending (muted), correct (emerald), incorrect (rose underline)
│   ├── Real-time ticker banner: Net WPM, Gross WPM, Accuracy %, Elapsed/Remaining Timer
│   ├── Pause Modal on Esc: Resume, Restart, Quit to Dashboard
│   └── Scoped DOM event capture with IME composition suppression (D-02)
│
└── Step 4: SCR-203 TypingTestResults & Live Backend Synchronization (0.75 Person-Day)
    ├── Scorecard metrics: Net WPM, Gross WPM, Accuracy %, Consistency %, Total Errors
    ├── Official Benchmark Qualification Badge (15s/60s, ≥ 95% accuracy, standard corpus)
    ├── 1-Second WPM Sparkline chart (Recharts)
    ├── Weak-Key Drill CTA (links to D6 recommended keys)
    ├── Session Submission: POST /api/v1/sessions with key telemetry
    └── Reactive Dashboard Sync: updates Dashboard store upon navigating to /dashboard
```

---

## 4. Acceptance Criteria for Stage 2.5.2

1. **AC-201-1 (Configurator):** The configurator allows selecting 15s, 30s, 60s, 120s durations and supported corpora; settings persist in local store.
2. **AC-202-1 (Live Arena Rendering & D-03 Conformance):**
   - React components re-render smoothly on each keystroke without lag; p99 input latency $< 2.0\text{ ms}$.
   - Viewport strictly renders exactly 5 visually visible lines (lines $i-2$ through $i+2$) with height locked to $5 \times \text{line-height}$.
   - Active DOM chunk maintains $\le 20$ line elements at all times.
3. **AC-202-2 (Liquid Caret):** Caret glides smoothly between character positions; auto-scrolls at line boundaries within the 5-line window.
4. **AC-202-3 (Pause/Resume & Finalization):** Pressing `Esc` pauses the monotonic timer and opens the Pause Modal; resuming continues timer with zero drift; finishing while paused correctly finalizes accumulated pause duration before computing final metrics (REV-03).
5. **AC-202-4 (FSM Reset Enforcement):**
   - `resetSession()` determines engine state solely through `transitionEngine(engineState, { type: 'RESET' })`.
   - Cannot bypass FSM validation; calling `initializeSession()` while `RUNNING` or `PAUSED` is rejected with an error.
   - All session state, metrics, cursor positions, character statuses, timers, and pause durations are reset consistently.
   - `RUNNING` $\to$ `RESET` and `PAUSED` $\to$ `RESET` are verified by tests; invalid transitions remain rejected (REV-04).
6. **AC-202-5 (Corpus Normalization & Custom-Text Contract):**
   - Standard corpora collapse consecutive whitespace; Developer Mode preserves indentation; Custom text preserves intentional line breaks, trailing newlines by default, paragraph breaks, and multi-space formatting without silent content loss.
   - Trailing newlines in custom text are preserved by default; clipboard artifact removal is applied only when explicitly requested via caller metadata (`stripClipboardTrailingNewline: true`).
   - Non-breaking spaces are converted to ASCII space; zero-width characters are stripped; CRLF normalized.
   - Target text and displayed passage share the exact same normalized string (REV-08 / D-07).
7. **AC-203-1 (Scorecard):** Displays Net WPM, Gross WPM, Accuracy, Consistency, and 1-second interval sparkline.
8. **AC-203-2 (Official Benchmark):** A 15s or 60s test on standard corpus with $\ge 95\%$ accuracy displays the "Official Benchmark" badge.
9. **AC-SYNC-1 (Backend Persistence):** Completed session generates a valid `POST /api/v1/sessions` request with up to 100 diagnostic key telemetry records.
10. **AC-SYNC-2 (Dashboard Reactivity):** Navigating to `/dashboard` immediately reflects the new session in Recent Sessions (W-10), Primary Metrics (W-03), Personal Bests (W-09), Weekly Activity (W-04), and WPM Trend (W-05).

---

## 5. Summary of Approved Product Owner Decisions and Conditions

| Decision / Condition | Status | Summary of Approved Specification |
| :--- | :--- | :--- |
| **D-05 (Cumulative Error Tracking / REV-05)** | **APPROVED** | `incorrectStrokes` is cumulative across the session and never decremented on Backspace; `uncorrectedErrors` tracks active mistakes remaining and is decremented on Backspace; original typo attribution preserved for D6 telemetry. |
| **D-06 (Zustand Immutability / REV-01)** | **APPROVED WITH DESIGN CORRECTION** | Shallow-copy array immutability (`[...characters]`). Strict adherence to D-03: **exactly 5 visually visible lines**, **maximum 20 line elements in the active DOM chunk**, **maximum 20 lines per chunk**. Do NOT replace 5-line viewport with 3-line viewport. Use memoization and selective subscriptions. |
| **D-07 (Corpus Normalization / REV-08)** | **APPROVED WITH FINAL REVISION** | Built-in test corpora normalize `/\s+/g` $\to$ `' '`; Developer Mode preserves indentation; CRLF normalized (`\r\n` $\to$ `\n`); Custom text preserves intentional line breaks, **trailing newlines by default**, paragraphs, and meaningful spacing (zero silent content loss); clipboard artifact removal requires explicit caller metadata (`stripClipboardTrailingNewline: true`); single source of truth between display and engine. |
| **REV-02 Condition** | **APPROVED** | Authoritative store clock. Do NOT instantiate independent clocks in `useMonotonicTimer`. |
| **REV-03 Condition** | **APPROVED** | Completing a paused session must finalize accumulated pause duration before computing final metrics. |
| **REV-04 Condition** | **APPROVED WITH REVISED SPECIFICATION** | The validated FSM transition result determines engine state; reset cannot bypass FSM validation; `initializeSession()` blocked during active sessions; all metrics, cursor, characters, timer, and pause accounting reset consistently; `RUNNING` $\to$ `RESET` and `PAUSED` $\to$ `RESET` tested; invalid transitions rejected. |

---

## 6. Strict Stop Notice

This concludes the updated Stage 2.5.2 Readiness Review incorporating the final Product Owner corrections for REV-04 and D-07 (trailing newline preservation and opt-in clipboard cleanup).

**Status:** Implementation of Stage 2.5.2 is **STRICTLY NOT STARTED**.  
Awaiting explicit Product Owner authorization before beginning Step 1 (Engine Foundation Hardening).
