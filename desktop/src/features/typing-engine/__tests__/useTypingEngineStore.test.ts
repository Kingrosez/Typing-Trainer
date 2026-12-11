/**
 * Integration & Performance Benchmark Tests for useTypingEngineStore (Stage 2.5.2)
 *
 * Covers:
 * - REV-01: Zustand immutability, reference updates, and subscription emission
 * - REV-03: PAUSED session completion with pause interval finalization
 * - REV-04: Strict FSM Reset Enforcement and initializeSession rejection during active runs
 * - Full session lifecycle and FSM state transitions
 * - Modifier key filtering (Shift, Ctrl, Alt produce 0 strokes and 0 errors)
 * - Developer Mode Smart Auto-Advance and indentation handling
 * - Performance Benchmark (Test 1 from D-04): 500 keystrokes @ 12.5 inputs/sec simulating
 *   150 WPM, verifying p99 < 2.0ms and mean < 0.8ms in Node.js 20 / jsdom.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useTypingEngineStore } from '../store/useTypingEngineStore';
import type { CharacterNode } from '../types';

describe('useTypingEngineStore (Stage 2.5.2)', () => {
  beforeEach(() => {
    const s = useTypingEngineStore.getState();
    if (s.engineState !== 'IDLE') {
      s.resetSession();
    }
  });

  describe('REV-01: Zustand Immutability and React Subscription Detection', () => {
    it('produces a new array reference for characters on keystroke update', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('test');

      const initialCharacters = useTypingEngineStore.getState().characters;
      let emittedCharacters: CharacterNode[] | null = null;

      const unsub = useTypingEngineStore.subscribe((state) => {
        emittedCharacters = state.characters;
      });

      store.handleKeyPress('t');

      expect(emittedCharacters).not.toBeNull();
      expect(emittedCharacters).not.toBe(initialCharacters);
      expect(emittedCharacters![0]?.status).toBe('correct');
      expect(useTypingEngineStore.getState().characters).not.toBe(initialCharacters);

      unsub();
    });

    it('produces a new array reference for characters on Backspace', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('test');
      store.handleKeyPress('x'); // Mistake

      const charsAfterError = useTypingEngineStore.getState().characters;
      expect(charsAfterError[0]?.status).toBe('incorrect');

      store.handleBackspace();

      const charsAfterBackspace = useTypingEngineStore.getState().characters;
      expect(charsAfterBackspace).not.toBe(charsAfterError);
      expect(charsAfterBackspace[0]?.status).toBe('pending');
    });
  });

  describe('REV-03: Pause Duration Finalization on completeSession()', () => {
    it('completes a session directly from PAUSED state without throwing', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('abc');
      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);

      store.handleKeyPress('a', false, t0 + 500);
      store.pauseSession(t0 + 500);
      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

      // Complete session while paused at t = 2000 (pause duration = 1500ms)
      const payload = store.completeSession(t0 + 2000);

      expect(useTypingEngineStore.getState().engineState).toBe('COMPLETED');
      expect(payload.sessionMode).toBe('typing-test');
      expect(payload.durationSeconds).toBeCloseTo(0.5, 1);
    });

    it('excludes paused intervals from active duration when completed from PAUSED', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('quick test');
      const t0 = 0;
      store.startRunning();
      store.clock.start(t0);

      // Type for 2 seconds (t = 2000)
      store.handleKeyPress('q', false, 2000);

      // Pause at t = 2000 for 10 seconds until t = 12000
      store.pauseSession(2000);

      // Complete session at t = 12000 while paused
      const payload = store.completeSession(12000);

      // Active duration must be 2.0s, NOT 12.0s
      expect(payload.durationSeconds).toBeCloseTo(2.0, 1);
      expect(store.clock.getCumulativePauseDurationMs()).toBe(10000);
    });
  });

  describe('REV-04: Strict FSM Reset Enforcement and Session Guard', () => {
    it('resets RUNNING session cleanly to IDLE through transitionEngine', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('running test');
      store.startRunning();
      store.handleKeyPress('r');
      store.handleKeyPress('u');

      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(2);

      store.resetSession();

      const state = useTypingEngineStore.getState();
      expect(state.engineState).toBe('IDLE');
      expect(state.cursorIndex).toBe(0);
      expect(state.characters.every((c) => c.status === 'pending')).toBe(true);
      expect(state.metrics.totalStrokes).toBe(0);
      expect(state.metrics.correctStrokes).toBe(0);
      expect(state.metrics.incorrectStrokes).toBe(0);
      expect(state.wpmHistory).toHaveLength(0);
      expect(state.clock.getActiveDurationSeconds()).toBe(0);
      expect(state.telemetryCollector.getDistinctKeyCount()).toBe(0);
    });

    it('resets PAUSED session cleanly to IDLE with pause accounting reset', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('pause reset test');
      store.startRunning();
      store.pauseSession();

      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

      store.resetSession();

      const state = useTypingEngineStore.getState();
      expect(state.engineState).toBe('IDLE');
      expect(state.clock.getCumulativePauseDurationMs()).toBe(0);
      expect(state.clock.getActiveDurationSeconds()).toBe(0);
    });

    it('strictly throws an error if initializeSession() is called during an active session without reset', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('active test');
      store.startRunning();

      expect(() => {
        store.initializeSession('attempted hijack');
      }).toThrowError(/Cannot initialize session while engine is in state "RUNNING"/);

      store.pauseSession();

      expect(() => {
        store.initializeSession('attempted hijack 2');
      }).toThrowError(/Cannot initialize session while engine is in state "PAUSED"/);
    });

    it('strictly throws an error if resetSession() is called when already IDLE', () => {
      const store = useTypingEngineStore.getState();
      expect(store.engineState).toBe('IDLE');

      expect(() => {
        store.resetSession();
      }).toThrowError(/Illegal typing engine transition from state "IDLE" via event "RESET"/);
    });
  });

  describe('Full Session Lifecycle & State Transitions', () => {
    it('initializes in IDLE state and transitions to RUNNING on first keystroke', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('quick test');

      expect(useTypingEngineStore.getState().engineState).toBe('IDLE');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(0);

      // First keystroke auto-starts the session
      store.handleKeyPress('q');

      const state = useTypingEngineStore.getState();
      expect(state.engineState).toBe('RUNNING');
      expect(state.cursorIndex).toBe(1);
      expect(state.characters[0]?.status).toBe('correct');
      expect(state.metrics.totalStrokes).toBe(1);
      expect(state.metrics.correctStrokes).toBe(1);
    });

    it('handles Pause and Resume cleanly, freezing active timer duration', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('speed test');
      store.startRunning();

      store.handleKeyPress('s');
      store.handleKeyPress('p');

      // Pause session (Esc)
      store.pauseSession();
      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

      // Keystrokes during PAUSED state must be ignored
      store.handleKeyPress('e');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(2);

      // Resume session
      store.resumeSession();
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');

      // Keystrokes now register again
      store.handleKeyPress('e');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(3);
    });

    it('completes the session on the final character for untimed passages and returns a valid SessionCompletionPayload', () => {
      const store = useTypingEngineStore.getState();
      const passage = 'abc';
      store.initializeSession(passage, { mode: 'typing-test', targetDurationSeconds: undefined });
      store.startRunning();

      store.handleKeyPress('a');
      store.handleKeyPress('b');
      store.handleKeyPress('c');

      const state = useTypingEngineStore.getState();
      expect(state.engineState).toBe('COMPLETED');
      expect(state.cursorIndex).toBe(3);

      const payload = store.completeSession();
      expect(payload.passage).toBe('abc');
      expect(payload.accuracy).toBe(100.0);
      expect(payload.correctCharacters).toBe(3);
      expect(payload.rawCharacters).toBe(3);
      expect(payload.totalErrors).toBe(0);
      expect(payload.sessionMode).toBe('typing-test');
      expect(payload.isOfficialBenchmark).toBe(false); // Untimed test is not a timed official benchmark
      expect(payload.keyTelemetry).toBeDefined();
      expect(payload.keyTelemetry).toHaveLength(3);
      expect(payload.telemetryOverflow).toBe(false);
    });
  });

  describe('Modifier Key Filtering & Special Keys', () => {
    it('generates 0 character counts and 0 errors for modifier and navigation keys', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('hello');
      store.startRunning();

      const modifiers = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'ArrowLeft', 'ArrowRight', 'Home'];
      for (const mod of modifiers) {
        store.handleKeyPress(mod);
      }

      const state = useTypingEngineStore.getState();
      expect(state.metrics.totalStrokes).toBe(0);
      expect(state.metrics.incorrectStrokes).toBe(0);
      expect(state.metrics.correctStrokes).toBe(0);
      expect(state.cursorIndex).toBe(0);
    });

    it('suppresses intermediate IME composition characters (D-02)', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('tokyo');
      store.startRunning();

      store.handleKeyPress('t', true); // isComposing = true
      store.handleKeyPress('o', true); // isComposing = true

      const state = useTypingEngineStore.getState();
      expect(state.cursorIndex).toBe(0);
      expect(state.metrics.totalStrokes).toBe(0);

      // Final committed keystroke
      store.handleKeyPress('t', false);
      expect(useTypingEngineStore.getState().cursorIndex).toBe(1);
      expect(useTypingEngineStore.getState().metrics.totalStrokes).toBe(1);
    });
  });

  describe('Developer Mode: Smart Auto-Advance Indentation', () => {
    it('automatically marks leading whitespace as correct when pressing Enter on a newline without user strokes', () => {
      const store = useTypingEngineStore.getState();
      const codeSnippet = 'a\n  b';
      store.initializeSession(codeSnippet, { smartAutoAdvance: true });
      store.startRunning();

      store.handleKeyPress('a');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(1);

      // Press Enter to complete newline at index 1
      store.handleKeyPress('Enter');

      const state = useTypingEngineStore.getState();
      // Caret must have auto-advanced across the 2 leading spaces: index 1 ('\n') -> 2 (' ') -> 3 (' ') -> 4 ('b')
      expect(state.cursorIndex).toBe(4);
      expect(state.characters[2]?.status).toBe('correct');
      expect(state.characters[3]?.status).toBe('correct');
      expect(state.characters[2]?.attempts).toBe(0); // Auto-advanced spaces do NOT count towards attempts
      expect(state.characters[3]?.attempts).toBe(0);
      // N_total: 1 for 'a' + 1 for 'Enter' = 2 strokes (auto-advanced spaces are excluded from strokes)
      expect(state.metrics.totalStrokes).toBe(2);
      expect(state.metrics.correctStrokes).toBe(2);
    });

    it('smartly retreats across auto-advanced indentation on Backspace', () => {
      const store = useTypingEngineStore.getState();
      const codeSnippet = 'a\n  b';
      store.initializeSession(codeSnippet, { smartAutoAdvance: true });
      store.startRunning();

      store.handleKeyPress('a');
      store.handleKeyPress('Enter');
      expect(useTypingEngineStore.getState().cursorIndex).toBe(4);

      // Press Backspace before typing 'b'
      store.handleBackspace();

      const state = useTypingEngineStore.getState();
      // Caret retreats back past the auto-indented block to the newline position
      expect(state.cursorIndex).toBe(1);
      expect(state.characters[2]?.status).toBe('pending');
      expect(state.characters[3]?.status).toBe('pending');
    });
  });

  describe('REV-13: Timed Benchmark Authoritative Duration & Passage Continuation', () => {
    it('proves a 60-second benchmark remains RUNNING after passage exhaustion at 5.5 seconds', () => {
      const store = useTypingEngineStore.getState();
      const shortPassage = 'The quick brown fox jumps over the lazy dog and runs freely.'; // 60 chars
      store.initializeSession(shortPassage, {
        mode: 'typing-test',
        targetDurationSeconds: 60,
      });

      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);

      // Type all 60 characters rapidly within 5.5 seconds (t = 1000 to t = 6500)
      const interval = 5500 / shortPassage.length; // ~91.6ms per stroke
      for (let i = 0; i < shortPassage.length; i++) {
        const char = shortPassage[i]!;
        store.handleKeyPress(char, false, t0 + i * interval);
      }

      const stateAfterExhaustion = useTypingEngineStore.getState();

      // INVARIANT 1: Test MUST remain RUNNING!
      expect(stateAfterExhaustion.engineState).toBe('RUNNING');

      // INVARIANT 2: Deterministic continuation occurred without resetting metrics
      expect(stateAfterExhaustion.cursorIndex).toBe(60);
      expect(stateAfterExhaustion.characters.length).toBeGreaterThan(60); // Base passage appended
      expect(stateAfterExhaustion.metrics.totalStrokes).toBe(60);
      expect(stateAfterExhaustion.metrics.correctStrokes).toBe(60);
      expect(stateAfterExhaustion.metrics.incorrectStrokes).toBe(0);

      // INVARIANT 3: Clock and elapsed duration are intact (~5.5s)
      const elapsed = stateAfterExhaustion.clock.getActiveDurationSeconds(t0 + 5500);
      expect(elapsed).toBeCloseTo(5.5, 1);

      // User continues typing into the continuation text
      const continuationChar = stateAfterExhaustion.characters[60]!.char;
      store.handleKeyPress(continuationChar, false, t0 + 5600);

      const stateAfterContinuation = useTypingEngineStore.getState();
      expect(stateAfterContinuation.cursorIndex).toBe(61);
      expect(stateAfterContinuation.metrics.totalStrokes).toBe(61);
      expect(stateAfterContinuation.engineState).toBe('RUNNING');

      // Complete only when 60s timer expires
      store.tickTimer(t0 + 60000);
      const finalState = useTypingEngineStore.getState();
      expect(finalState.engineState).toBe('COMPLETED');
      expect(finalState.metrics.elapsedSeconds).toBeCloseTo(60.0, 0);
    });

    it('verifies passage continuation across 15s, 30s, 60s, and 120s timed configurations', () => {
      const presets = [15, 30, 60, 120];

      for (const duration of presets) {
        const store = useTypingEngineStore.getState();
        if (store.engineState !== 'IDLE') {
          store.resetSession();
        }

        const baseText = 'short text for testing.'; // 23 chars
        store.initializeSession(baseText, {
          mode: 'typing-test',
          targetDurationSeconds: duration,
        });

        const t0 = 1000;
        store.startRunning();
        store.clock.start(t0);

        // Exhaust text in 2 seconds
        for (let i = 0; i < baseText.length; i++) {
          store.handleKeyPress(baseText[i]!, false, t0 + i * 50);
        }

        // Must remain RUNNING in all duration configurations
        const current = useTypingEngineStore.getState();
        expect(current.engineState).toBe('RUNNING');
        expect(current.characters.length).toBeGreaterThan(baseText.length);
        expect(current.cursorIndex).toBe(baseText.length);
        expect(current.metrics.totalStrokes).toBe(baseText.length);

        // Expiry at duration finishes session
        store.tickTimer(t0 + duration * 1000);
        expect(useTypingEngineStore.getState().engineState).toBe('COMPLETED');
      }
    });

    it('proves a 15-second timed session completes at exactly 15.0s active duration, strictly excluding paused intervals (REV-18)', () => {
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
      expect(store.clock.getActiveDurationSeconds(t0 + 5000)).toBeCloseTo(5.0, 2);

      // 2. Pause test at t = 6000 (after 5s active)
      store.pauseSession(t0 + 5000);
      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

      // 3. User remains idle in pause modal for 10 wall-clock seconds (t = 6000 to t = 16000)
      expect(store.clock.getActiveDurationSeconds(t0 + 15000)).toBeCloseTo(5.0, 2);

      // 4. Resume test at t = 16000
      store.resumeSession(t0 + 15000);
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');

      // 5. Type for another 9.9 active seconds (t = 15000 to t = 24900; active = 5.0 + 9.9 = 14.9s)
      store.handleKeyPress('c', false, t0 + 24900);
      store.tickTimer(t0 + 24900);
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING'); // Stays RUNNING at 14.9s active

      // 6. Monotonic timer ticks at active 15.0s (wall clock t = 26000ms: 25s total - 10s pause = 15.0s active)
      store.tickTimer(t0 + 25000);
      const finalState = useTypingEngineStore.getState();

      // INVARIANTS:
      expect(finalState.engineState).toBe('COMPLETED');
      expect(finalState.metrics.elapsedSeconds).toBe(15.0);
    });

    it('ensures early passage exhaustion cannot generate an official personal-best result', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('quick brown fox', {
        mode: 'typing-test',
        targetDurationSeconds: 60,
      });

      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);

      // Type 5 chars in 0.5s and force early completion
      for (const ch of 'quick') {
        store.handleKeyPress(ch, false, t0 + 100);
      }

      // If somehow completeSession was called at 0.5s before 60s expiry:
      const payload = store.completeSession(t0 + 500);

      // INVARIANT: Early completion CANNOT be flagged as an official benchmark
      expect(payload.isOfficialBenchmark).toBe(false);
      expect(payload.durationSeconds).toBeLessThan(60);
    });

    it('REV-02: buildPayload flags full-duration 15s/60s typing tests without flagging 120s endurance runs', () => {
      const store = useTypingEngineStore.getState();

      // 120s full duration must NOT set isOfficialBenchmark = true
      store.initializeSession('endurance '.repeat(40), {
        mode: 'typing-test',
        targetDurationSeconds: 120,
      });
      let t = 1000;
      store.startRunning();
      store.clock.start(t);
      store.handleKeyPress('e', false, t + 100);
      const endurancePayload = store.completeSession(t + 120_000);
      expect(endurancePayload.isOfficialBenchmark).toBe(false);

      // 15s full duration sets isOfficialBenchmark candidate true
      store.resetSession();
      store.initializeSession('sprint '.repeat(20), {
        mode: 'typing-test',
        targetDurationSeconds: 15,
      });
      t = 200000;
      store.startRunning();
      store.clock.start(t);
      store.handleKeyPress('s', false, t + 100);
      const sprintPayload = store.completeSession(t + 15_000);
      expect(sprintPayload.isOfficialBenchmark).toBe(true);
    });

    it('evaluates cadence consistency from collected IKIs and excludes pause intervals (REV-15)', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('abcdefghijklmnopqrstuvwxyz', { mode: 'typing-test' });

      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);

      // Type 12 characters with steady 150ms intervals
      let cur = t0;
      for (let i = 0; i < 6; i++) {
        cur += 150;
        store.handleKeyPress(String.fromCharCode(97 + i), false, cur);
      }

      // Pause for 10 seconds (10,000ms)
      store.pauseSession(cur);
      cur += 10000;
      store.resumeSession(cur);

      // Type 6 more characters with steady 150ms intervals
      for (let i = 6; i < 12; i++) {
        cur += 150;
        store.handleKeyPress(String.fromCharCode(97 + i), false, cur);
      }

      const payload = store.completeSession(cur);

      // 10-second pause interval was excluded from IKIs
      // Steady 150ms cadence results in high consistency (>= 90%)
      expect(useTypingEngineStore.getState().metrics.consistency).toBeGreaterThanOrEqual(90);
      expect(payload.grossWpm).toBeGreaterThan(0);
    });
  });

  describe('Performance Benchmark: 150 WPM Keystroke Latency (Test 1 / D-04)', () => {
    it('processes 500 consecutive synthetic keystrokes at 12.5 inputs/sec with p99 < 2.0ms and mean < 0.8ms in Node.js / jsdom', () => {
      const store = useTypingEngineStore.getState();
      const passageWord = 'performance ';
      const targetText = passageWord.repeat(50); // 600 characters
      store.initializeSession(targetText);
      store.startRunning();

      const sampleSize = 500;
      const latencies: number[] = new Array(sampleSize);

      // Warm-up loop: 50 strokes to warm V8 JIT and inline caches
      const warmUpStore = useTypingEngineStore.getState();
      warmUpStore.resetSession();
      warmUpStore.initializeSession('warmup '.repeat(15));
      warmUpStore.startRunning();
      for (let i = 0; i < 50; i++) {
        warmUpStore.handleKeyPress('w');
      }
      warmUpStore.resetSession();

      // Re-initialize active session for actual benchmark measurement
      store.initializeSession(targetText);
      store.startRunning();

      const intervalMs = 80.0;
      let virtualTimestamp = performance.now();

      for (let i = 0; i < sampleSize; i++) {
        virtualTimestamp += intervalMs;
        const expectedChar = targetText[i] ?? ' ';

        const tStart = performance.now();
        store.handleKeyPress(expectedChar, false, virtualTimestamp);
        const tEnd = performance.now();

        latencies[i] = tEnd - tStart;
      }

      latencies.sort((a, b) => a - b);
      const sum = latencies.reduce((acc, v) => acc + v, 0);
      const mean = sum / sampleSize;
      const p99Index = Math.floor(sampleSize * 0.99);
      const p99 = latencies[p99Index] ?? 0;
      const max = latencies[sampleSize - 1] ?? 0;

      console.log(
        `[Benchmark Test 1] Processed ${sampleSize} keystrokes @ 12.5 inputs/sec (150 WPM simulation):\n` +
          `  Mean Latency: ${mean.toFixed(3)} ms\n` +
          `  p99 Latency:  ${p99.toFixed(3)} ms\n` +
          `  Max Latency:  ${max.toFixed(3)} ms`
      );

      // Acceptance Criteria Gate Assertions (STAGE_2_5_TEST_STRATEGY.md Sec 8.1 / D-04):
      // PASS: 99th percentile (p99) latency < 2.0 ms; mean latency < 0.8 ms
      expect(mean).toBeLessThan(0.8);
      expect(p99).toBeLessThan(2.0);
    });
  });
});
