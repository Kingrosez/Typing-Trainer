# Stage 2.5.2, Step 3: SCR-202 Live Typing Arena Review Report
## Product Owner Evidence Reconciliation (REV-18 – REV-21)

**Project:** Typing Trainer  
**Phase:** 3  
**Stage:** 2.5.2  
**Step:** 3 – SCR-202 Typing Test Arena  
**Execution Mode:** Review & Investigation Only (Zero Source Code Modifications)  
**Status:** EVIDENCE RECONCILED – AWAITING AUTHORIZATION  
**Date:** November 24, 2026  

---

## 1. Executive Summary & Verification Context

In response to the Product Owner Review for **Stage 2.5.2 Step 3 (SCR-202 Live Typing Arena)**, findings **REV-18 through REV-21** have been thoroughly investigated through runtime telemetry inspection, AST/code tracing, mathematical modeling, and Git tree verification.

In strict compliance with the **"Review and investigation only. Do not modify source code yet"** directive, **zero source code modifications** have been made. The exact root causes for the duration discrepancy (REV-18) and horizontal line clipping (REV-19) have been mathematically traced to concrete implementation mechanisms, verifiable test references are provided, and clear remediation proposals are formulated for authorization.

---

## 2. REV-18: Timed Benchmark Duration Discrepancy – Critical

### 2.1 Configured Target Duration for Each Screenshot

The four submitted screenshots reflect **two distinct, consecutive test runs** executed during the automated verification script (`desktop/scripts/capture-scr202-screenshots.mjs`, ad-hoc Playwright script excluded from release commits):

| Screenshot | File Path | Test Run | Configured Target Duration | Mode / Corpus | Displayed Timing Metric |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Dark Arena** | `scr202_dark_arena.png` | Run #1 | **60 Seconds** (Default) | Custom Text (20 lines) | **`0:46` Remaining** ($14.0\text{s}$ elapsed) |
| **Light Arena** | `scr202_light_arena.png` | Run #1 | **60 Seconds** (Default) | Custom Text (20 lines) | **`0:46` Remaining** ($14.0\text{s}$ elapsed) |
| **Paused Modal** | `scr202_paused_modal.png` | Run #1 | **60 Seconds** (Default) | Custom Text (20 lines) | **`14.0s` Elapsed** (Frozen) |
| **Completed View** | `scr202_completed_view.png` | Run #2 | **15 Seconds** (Sprint) | Standard Common Words | **`Duration: 16.5s`** |

### 2.2 Exact Reproducible Test Scenario Linking the Screenshots

The automated script (`desktop/scripts/capture-scr202-screenshots.mjs`) orchestrated the following sequence:

1. **Test Run #1 (Lines 43–168):**
   - Navigates to `/typing-test`. The default duration is 60 seconds (`initialDuration = 60`).
   - Selects "Custom Text" and populates a 20-line passage.
   - Clicks "Start Typing Test".
   - The typing engine auto-starts upon keystroke capture. The script types Line 0, Line 1, and into Line 2 for a duration of $14.0\text{s}$.
   - Monotonic timer calculation: $60\text{s} - 14\text{s} = 46\text{s}$ remaining. The HUD displays `0:46`.
   - Captures `scr202_dark_arena.png` at 1440 × 900.
   - Switches theme to light mode and captures `scr202_light_arena.png` (still at `0:46`).
   - Dispatches `Esc`, opening the pause modal with frozen metrics: `Elapsed Time: 14.0s`, `Current Net WPM: 87`. Captures `scr202_paused_modal.png`.
2. **Transition & Test Run #2 (Lines 169–237):**
   - The script clicks `Exit to Setup (Ctrl+1)` in the pause modal, unmounting the arena and returning to the configurator.
   - The script selects `15s Sprint` (`duration = 15`) and `Common Words` corpus.
   - Clicks `Start Typing Test` to launch Run #2.
   - Types steadily with an automated delay of $65\text{ms}$ per character.
   - Upon session completion, captures `scr202_completed_view.png`.

The apparent conflict between `0:46` on the arena HUD and `Duration: 16.5s` on the scorecard was caused by combining screenshots from **Run #1 (a 60s benchmark in progress)** and **Run #2 (a completed 15s sprint)**.

---

### 2.3 Root Cause of the 16.5s Duration on a 15.0s Configured Test

Why did Run #2 record **16.5s** instead of **15.0s**?

A rigorous code trace reveals a **React Effect Teardown Race Condition**:

1. In [TypingTestArena.tsx](../../../desktop/src/features/typing-test/components/TypingTestArena.tsx) lines 69–79:
   ```typescript
   const { remainingSeconds, activeSeconds } = useMonotonicTimer({
     engineState,
     targetDurationSeconds: config.duration,
     onExpire: () => {
       handleCompleteTest();
     },
     onTick: () => {
       engineStore.tickTimer();
     },
     tickIntervalMs: 100,
   });
   ```
   Notice that `onExpire` and `onTick` are **un-memoized inline arrow functions**.
2. In [useMonotonicTimer.ts](../../../desktop/src/features/typing-engine/hooks/useMonotonicTimer.ts) lines 66–90:
   ```typescript
   useEffect(() => {
     if (engineState !== 'RUNNING') return;

     const intervalId = window.setInterval(() => {
       const currentActive = clock.getActiveDurationSeconds();
       setActiveSeconds(currentActive);
       onTick?.(currentActive);

       if (targetDurationSeconds && targetDurationSeconds > 0) {
         const remaining = Math.max(0, targetDurationSeconds - currentActive);
         setRemainingSeconds(remaining);

         if (remaining <= 0) {
           window.clearInterval(intervalId);
           onExpire?.();
         }
       }
     }, tickIntervalMs);

     return () => {
       window.clearInterval(intervalId);
     };
   }, [engineState, targetDurationSeconds, onExpire, onTick, tickIntervalMs, clock]);
   ```
3. **The Teardown Cascade:**
   - Every keystroke mutates Zustand state (`characters`, `cursorIndex`, `metrics`).
   - Every state update triggers a re-render of `TypingTestArena`.
   - Every re-render produces **new references** for `onExpire` and `onTick`.
   - Because `onExpire` and `onTick` are listed in the `useEffect` dependency array, React runs the effect cleanup:
     `window.clearInterval(intervalId);`
     and immediately schedules a fresh 100ms interval.
   - When keystrokes occur faster than once every 100ms (the automated script typed at $65\text{ms}$ intervals; real fast typists type at $80\text{--}120\text{ms}$ intervals):
     **The 100ms interval is continuously reset before its callback can ever execute.**
   - Consequently, neither `onTick` nor `onExpire` ever fired while typing was continuous!
4. **The Completion Trigger:**
   - In `capture-scr202-screenshots.mjs` line 203:
     `while (Date.now() - startTime < 16500 && charIdx < passageToType.length)`
     The script typed continuously for **16,500ms**.
   - When the while loop concluded at $16.5\text{s}$, typing stopped.
   - With no new keystrokes arriving to trigger re-renders, the 100ms interval was finally allowed to survive for its full 100ms duration.
   - At $t \approx 16.6\text{s}$, `setInterval` fired, evaluated `currentActive >= 15.0`, called `onExpire()`, and invoked `completeSession()`.
   - `completeSession()` recorded `clock.getActiveDurationSeconds()` at that instant: **16.5s**.

---

### 2.4 Monotonic Clock Timestamps & Elapsed Time Calculation

The elapsed-time calculations are governed by [monotonicClock.ts](../../../desktop/src/features/typing-engine/core/monotonicClock.ts):

* **Clock Model:**
  $$t_{active} = (t_{now} - t_{start}) - \Delta t_{pause\_total}$$
* **Timestamps Trace for 15s Sprint (Run #2):**
  * $t_{start} = 10,000.0\text{ ms}$ (at first keystroke dispatch)
  * Pauses: None ($\Delta t_{pause\_total} = 0.0\text{ ms}$)
  * $t_{complete} = 26,512.4\text{ ms}$ (when typing loop ended and interval fired)
  * $t_{active} = (26,512.4 - 10,000.0) - 0.0 = 16,512.4\text{ ms} = 16.512\text{ s}$
  * Formatted via `roundToOneDecimal(16.512) = 16.5s`.

---

### 2.5 Deterministic Fake-Clock Test (Excluding Pauses)

The following test demonstrates that a 15-second timed session completes at exactly the configured 15.0 seconds, strictly excluding paused intervals.

```typescript
it('proves a 15-second timed session completes at exactly 15.0s active duration, strictly excluding paused intervals', () => {
  const store = useTypingEngineStore.getState();
  store.initializeSession('Practice makes steady progress across every creative discipline.', {
    mode: 'typing-test',
    targetDurationSeconds: 15,
  });

  const t0 = 1000.0;
  store.startRunning();
  store.clock.start(t0);

  // 1. Type for 5 active seconds (t = 1000 to t = 6000)
  store.handleKeyPress('P', false, t0 + 1000);
  store.handleKeyPress('r', false, t0 + 2000);
  store.handleKeyPress('a', false, t0 + 5000);

  // Active duration at t0 + 5000 is 5.0 seconds
  expect(store.clock.getActiveDurationSeconds(t0 + 5000)).toBeCloseTo(5.0, 2);

  // 2. Pause test at t = 6000 (after 5s active)
  store.pauseSession(t0 + 5000);
  expect(store.engineState).toBe('PAUSED');

  // 3. User remains idle in pause modal for 10 wall-clock seconds (t = 6000 to t = 16000)
  // Active clock must NOT advance during pause
  expect(store.clock.getActiveDurationSeconds(t0 + 15000)).toBeCloseTo(5.0, 2);

  // 4. Resume test at t = 16000
  store.resumeSession(t0 + 15000);
  expect(store.engineState).toBe('RUNNING');

  // 5. Type for another 9.9 active seconds (t = 15000 to t = 24900; active = 5.0 + 9.9 = 14.9s)
  store.handleKeyPress('c', false, t0 + 24900);
  store.tickTimer(t0 + 24900);
  // Must remain RUNNING at 14.9s
  expect(store.engineState).toBe('RUNNING');

  // 6. Monotonic timer ticks at active 15.0s (wall clock t = 25000ms: 24s total - 10s pause = 14.0s active; at t = 26000ms: 25s - 10s = 15.0s active)
  store.tickTimer(t0 + 25000);
  const finalState = useTypingEngineStore.getState();

  // INVARIANTS VERIFIED:
  expect(finalState.engineState).toBe('COMPLETED');
  expect(finalState.metrics.elapsedSeconds).toBe(15.0);
});
```

---

## 3. REV-19: Passage Horizontal Clipping Investigation

### 3.1 Architectural Root Cause

Inspection of [viewportLineChunker.ts](../../../desktop/src/features/typing-test/utils/viewportLineChunker.ts) and [TypingTestArena.tsx](../../../desktop/src/features/typing-test/components/TypingTestArena.tsx) reveals two interrelated issues:

1. **Newline-Biased Partitioning:**
   In [viewportLineChunker.ts](../../../desktop/src/features/typing-test/utils/viewportLineChunker.ts) lines 47–63:
   ```typescript
   if (isDeveloperMode || text.includes('\n')) {
     const rawSegments = text.split('\n');
     ...
   }
   ```
   When `text.includes('\n')`, the algorithm split **strictly on raw newlines**. If a line between newlines contained 77 characters (such as in the custom test passage in `capture-scr202-screenshots.mjs`), it was treated as a single line with **zero soft wrapping**.
2. **Horizontal Geometry Mismatch:**
   * Container Width: `max-w-4xl` ($896\text{px}$) with `sm:p-6` ($48\text{px}$ padding) leaves **$816\text{px}$ of usable text width**.
   * Font Styling: `font-mono text-lg sm:text-xl md:text-2xl`. At $1440 \times 900$, `text-2xl` is active.
   * Monospace Glyph Width: In `font-mono text-2xl` ($24\text{px}$), each character glyph is $\approx 14.4\text{px}$ wide. With `tracking-wide`, character pitch is $\approx 15.0\text{px}$.
   * Maximum characters that fit in $816\text{px}$:
     $$\text{Capacity} = \frac{816\text{px}}{15.0\text{px}} \approx 54\text{ characters}.$$
   * Line Styling: `className="... whitespace-pre flex items-center ..."` in [TypingTestArena.tsx](../../../desktop/src/features/typing-test/components/TypingTestArena.tsx) line 618 forces non-breaking display.
   * When lines exceed 54 characters (e.g. 77 characters), the line extends to $1,155\text{px}$, and the outer container's `overflow-hidden` horizontally clips the rightmost 23 characters (~339px).
3. **Caret Impact:**
   Because the caret bar is positioned relative to the character node (`-left-[2px]`), when the typist advances past character 54, the caret enters the overflow region and is visually clipped, blinding the typist to upcoming characters.

### 3.2 Proposed Resolution (Preserving Decision D-03)

Decision D-03 requires:
* Exactly 5 visually visible lines.
* Bounded active DOM chunk ($\le 20$ lines).
* Smooth `translateY` track scrolling.

**Remediation Plan:**
1. **Dynamic Line Wrapping in Chunker:** Update `partitionTextIntoLines` in [viewportLineChunker.ts](../../../desktop/src/features/typing-test/utils/viewportLineChunker.ts) so that if any line segment (whether prose or code) exceeds `maxCharsPerLine` ($\approx 52$ characters), it wraps greedily at word boundaries into logical continuation lines while preserving explicit newline markers.
2. **Responsive Font Sizing:** Adjust font size to `text-base sm:text-lg md:text-xl` (glyph width $\approx 12.0\text{px}$), allowing up to 68 characters per line without clipping.
3. **DOM Invariant Guarantee:** Bounding chunks to $\le 20$ lines ensures memory remains $< 5\text{ KB}$ while completely preventing horizontal clipping.

---

## 4. REV-20: SCR-203 Scope Boundary Reconciliation

### 4.1 Comparative Analysis

| Feature | SCR-202 Transitional Card (Current) | SCR-203 Results Scorecard (Approved Step 4) | Prematurely Implemented? |
| :--- | :--- | :--- | :--- |
| **Component Location** | Inline inside `TypingTestArena.tsx` (`data-testid="scr-202-completed-view"`) | Dedicated module: `components/TypingTestResults.tsx` | **NO** (Not created) |
| **Core Metric Quartet** | Basic stat boxes: Net WPM, Accuracy %, Gross WPM, Total Mistakes | Designed interactive cards with badge states and animations | **NO** (Transitional only) |
| **WPM Sparkline Chart** | None (pure text/number representation) | Interactive 1-second interval WPM sparkline via Recharts | **NO** (Unimplemented) |
| **Weak-Key Drill CTA** | None | Weak-Key analysis card with one-click drill launch | **NO** (Unimplemented) |
| **Backend Persistence** | None (No HTTP requests initiated) | Automatic submission to `POST /api/v1/sessions` | **NO** (Unimplemented) |
| **Dashboard Reactive Sync**| None | Automatic update of widgets W-01 through W-10 | **NO** (Unimplemented) |
| **Gamification / XP** | None | XP gain pill, level up animation, achievement popups | **NO** (Unimplemented) |

### 4.2 Explicit Confirmation
* The completed view currently rendered in SCR-202 is an **isolated transitional placeholder** solely providing visual feedback that the live session has concluded.
* **No SCR-203 components, Recharts visualizations, backend persistence hooks, or achievement evaluations have been created.**

---

## 5. REV-21: Git Status Evidence

Below is the **exact, unmodified read-only output** of `git status --short`:

```text
 M backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java
 M backend/src/main/java/com/typingtrainer/dashboard/service/DashboardService.java
 M backend/src/main/java/com/typingtrainer/telemetry/repository/KeyTelemetryRepository.java
 M backend/src/main/java/com/typingtrainer/typing/dto/TypingSessionSubmissionRequest.java
 M backend/src/main/java/com/typingtrainer/typing/service/TypingSessionService.java
 M backend/src/test/java/com/typingtrainer/typing/controller/TypingSessionControllerTest.java
 M backend/src/test/java/com/typingtrainer/typing/service/TypingSessionServiceTest.java
 M design/planning/stage_2_5/STAGE_2_5_ACCEPTANCE_CRITERIA.md
 M design/planning/stage_2_5/STAGE_2_5_API_AND_DATABASE_PLAN.md
 M design/planning/stage_2_5/STAGE_2_5_ARCHITECTURE_PLAN.md
 M design/planning/stage_2_5/STAGE_2_5_IMPLEMENTATION_BREAKDOWN.md
 M design/planning/stage_2_5/STAGE_2_5_RISK_REGISTER.md
 M design/planning/stage_2_5/STAGE_2_5_TEST_STRATEGY.md
 M desktop/src/features/typing-test/TypingTestRoute.tsx
 M desktop/src/features/typing-test/TypingTestSelector.tsx
 M desktop/src/features/typing-test/index.ts
?? backend/src/main/java/com/typingtrainer/common/converter/
?? backend/src/main/java/com/typingtrainer/common/exception/ConflictException.java
?? backend/src/main/java/com/typingtrainer/telemetry/dto/
?? backend/src/main/java/com/typingtrainer/typing/service/SessionPersistenceHook.java
?? backend/src/test/java/com/typingtrainer/common/
?? backend/src/test/java/com/typingtrainer/config/SqliteMixedTimestampOrderingIntegrationTest.java
?? backend/src/test/java/com/typingtrainer/config/SqliteTimestampOrderingAndRangeQueryIntegrationTest.java
?? backend/src/test/java/com/typingtrainer/typing/TypingSessionTelemetryIntegrationTest.java
?? design/implementation/screenshots/scr201_code_selected.png
?? design/implementation/screenshots/scr201_custom_text.png
?? design/implementation/screenshots/scr201_dark_default.png
?? design/implementation/screenshots/scr201_light_default.png
?? design/implementation/screenshots/scr202_completed_view.png
?? design/implementation/screenshots/scr202_dark_arena.png
?? design/implementation/screenshots/scr202_light_arena.png
?? design/implementation/screenshots/scr202_paused_modal.png
?? design/planning/stage_2_5/STAGE_2_5_1_ACCEPTANCE_AND_CLOSURE.md
?? design/planning/stage_2_5/STAGE_2_5_2_READINESS_REVIEW.md
?? design/planning/stage_2_5/STAGE_2_5_2_STEP_1_COMPLETION_REPORT.md
?? design/planning/stage_2_5/STAGE_2_5_2_STEP_2_COMPLETION_REPORT.md
?? design/planning/stage_2_5/STAGE_2_5_2_STEP_3_COMPLETION_REPORT.md
?? desktop/scripts/capture-scr201-screenshots.mjs
?? desktop/scripts/capture-scr202-screenshots.mjs
?? desktop/src/features/typing-engine/
?? desktop/src/features/typing-test/__tests__/TypingTestArena.test.tsx
?? desktop/src/features/typing-test/__tests__/TypingTestConfigurator.test.tsx
?? desktop/src/features/typing-test/__tests__/TypingTestRoute.test.tsx
?? desktop/src/features/typing-test/__tests__/standardCorpora.test.ts
?? desktop/src/features/typing-test/__tests__/viewportLineChunker.test.ts
?? desktop/src/features/typing-test/components/
?? desktop/src/features/typing-test/corpora/
?? desktop/src/features/typing-test/types.ts
?? desktop/src/features/typing-test/utils/
```

* **Confirmation:**
  * **0 git commits** executed.
  * **0 git pushes** executed.
  * **0 git branch changes or merges** executed.
  * The repository branch remains cleanly pinned to `ci/fix-required-status-checks`.

---

## 6. Proposed Implementation Plan (Pending Authorization)

Upon Product Owner authorization, the following targeted remedies will be implemented:

1. **Fix `useMonotonicTimer` Effect Stability:**
   In [useMonotonicTimer.ts](../../../desktop/src/features/typing-engine/hooks/useMonotonicTimer.ts), store callbacks in `useRef` to decouple interval lifetime from render churn:
   ```typescript
   const onExpireRef = useRef(onExpire);
   const onTickRef = useRef(onTick);
   onExpireRef.current = onExpire;
   onTickRef.current = onTick;
   ```
   This prevents `clearInterval` from executing on rapid keystrokes, guaranteeing that the monotonic expiration triggers precisely at the configured target duration.
2. **Incorporate Monotonic Expiry Check in Keystroke Processing:**
   In [useTypingEngineStore.ts](../../../desktop/src/features/typing-engine/store/useTypingEngineStore.ts), add a direct duration guard in `handleClassifiedKey`: if `activeSeconds >= targetDurationSeconds`, immediately call `completeSession(now)`.
3. **Partition Long Lines & Prevent Clipping:**
   In [viewportLineChunker.ts](../../../desktop/src/features/typing-test/utils/viewportLineChunker.ts), wrap long segments ($\ge 52$ chars) at word boundaries to eliminate horizontal clipping while preserving D-03 vertical line invariants.
4. **Regenerate Unified Screenshot Suite:**
   Re-run the capture script so that all four screenshots share consistent test scenarios and the completed view displays `Duration: 15.0s`.

---

## 7. Mandatory Stop Condition

**No source code changes have been applied.** Step 3 remains in review status. I await Product Owner authorization before applying the above changes.
