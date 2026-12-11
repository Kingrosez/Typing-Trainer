/**
 * Unit Tests for Backspace Accounting and Error Penalties (Stage 2.5.0)
 *
 * Implements test specifications TC-ENG-05 through TC-ENG-08:
 * - TC-ENG-05: Backspace N_total Non-Contribution
 * - TC-ENG-06: Corrected Error Avoids 5-Stroke Word Penalty
 * - TC-ENG-07: Corrected Errors Reduce Accuracy
 * - TC-ENG-08: Uncorrected Error Assesses Full 5-Stroke Word Penalty
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useTypingEngineStore } from '../store/useTypingEngineStore';

describe('backspaceAccounting (Stage 2.5.0 / Stage 2.5.2 REV-05)', () => {
  beforeEach(() => {
    const s = useTypingEngineStore.getState();
    if (s.engineState !== 'IDLE') {
      s.resetSession();
    }
  });

  describe('TC-ENG-05: Backspace N_total Non-Contribution and Cumulative Error Tracking (REV-05)', () => {
    it('strictly excludes Backspace from N_total and preserves cumulative incorrectStrokes', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('hello');
      store.startRunning();

      // User types: 'h', 'e', 'l', 'x' (error!), Backspace, 'l', 'o'
      store.handleKeyPress('h');
      store.handleKeyPress('e');
      store.handleKeyPress('l');
      store.handleKeyPress('x'); // Incorrect stroke attempt (N_total = 4, incorrect = 1, uncorrected = 1)
      store.handleBackspace();   // Retreats caret, does NOT decrement N_total, does NOT decrement incorrectStrokes!
      store.handleKeyPress('l'); // Corrected stroke (N_total = 5, correct = 4)
      store.handleKeyPress('o'); // Correct stroke (N_total = 6, correct = 5)

      const state = useTypingEngineStore.getState();

      // Total user key presses were 7 (6 letters + 1 Backspace)
      // N_total MUST strictly equal 6 (Backspace is strictly excluded from N_total)
      expect(state.metrics.totalStrokes).toBe(6);
      expect(state.metrics.correctStrokes).toBe(5);
      expect(state.metrics.incorrectStrokes).toBe(1); // Preserved cumulatively (REV-05 / D-05)
      expect(state.metrics.uncorrectedErrors).toBe(0); // Erased from active text
      expect(state.metrics.correctedErrors).toBe(1);  // Recorded as fixed mistake
      expect(state.cursorIndex).toBe(5);

      // Verify Gross WPM uses N_total = 6 / 5 = 1.2 words, NOT 7 / 5 = 1.4 words
      const wordsTyped = state.metrics.totalStrokes / 5.0;
      expect(wordsTyped).toBe(1.2);
    });

    it('preserves multiple incorrect attempts cumulatively when backspaced repeatedly', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('cat');
      store.startRunning();

      // Type 'c', then wrong 'x', backspace, wrong 'y', backspace, correct 'a', correct 't'
      store.handleKeyPress('c');
      store.handleKeyPress('x'); // incorrectStrokes = 1, uncorrectedErrors = 1
      expect(useTypingEngineStore.getState().metrics.incorrectStrokes).toBe(1);
      expect(useTypingEngineStore.getState().metrics.uncorrectedErrors).toBe(1);

      store.handleBackspace();   // incorrectStrokes remains 1, uncorrectedErrors = 0
      expect(useTypingEngineStore.getState().metrics.incorrectStrokes).toBe(1);
      expect(useTypingEngineStore.getState().metrics.uncorrectedErrors).toBe(0);

      store.handleKeyPress('y'); // incorrectStrokes = 2, uncorrectedErrors = 1
      expect(useTypingEngineStore.getState().metrics.incorrectStrokes).toBe(2);
      expect(useTypingEngineStore.getState().metrics.uncorrectedErrors).toBe(1);

      store.handleBackspace();   // incorrectStrokes remains 2, uncorrectedErrors = 0
      expect(useTypingEngineStore.getState().metrics.incorrectStrokes).toBe(2);
      expect(useTypingEngineStore.getState().metrics.uncorrectedErrors).toBe(0);

      store.handleKeyPress('a');
      store.handleKeyPress('t');

      const finalState = useTypingEngineStore.getState();
      // Total strokes = 5 ('c', 'x', 'y', 'a', 't'), backspaces = 2 (not counted in N_total)
      expect(finalState.metrics.totalStrokes).toBe(5);
      expect(finalState.metrics.correctStrokes).toBe(3);
      expect(finalState.metrics.incorrectStrokes).toBe(2); // strictly cumulative!
      expect(finalState.metrics.uncorrectedErrors).toBe(0);
      expect(finalState.metrics.accuracy).toBe(60.0); // 3 correct / 5 total = 60.0%
    });
  });

  describe('TC-ENG-06: Corrected Error Avoids 5-Stroke Word Penalty', () => {
    it('assesses 0 word penalty against Net WPM when mistake was erased with Backspace', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('hello');
      store.startRunning();

      // Type 'h', 'e', 'l', 'x', Backspace, 'l', 'o'
      store.handleKeyPress('h');
      store.handleKeyPress('e');
      store.handleKeyPress('l');
      store.handleKeyPress('x');
      store.handleBackspace();
      store.handleKeyPress('l');
      store.handleKeyPress('o');

      const payload = store.completeSession();

      // In the submitted text, zero uncorrected errors remain
      expect(payload.accuracy).toBe(83.3); // (5 / 6) * 100 = 83.3%
      // Gross words = 6 / 5 = 1.2. Net words = 1.2 - 0 = 1.2 (NO word penalty)
      expect(payload.netWpm).toBe(payload.grossWpm);
    });
  });

  describe('TC-ENG-07: Corrected Errors Reduce Accuracy', () => {
    it('preserves the mistake in Accuracy calculation ((5 / 6) * 100 = 83.3%)', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('hello');
      store.startRunning();

      store.handleKeyPress('h');
      store.handleKeyPress('e');
      store.handleKeyPress('l');
      store.handleKeyPress('x'); // Mistake
      store.handleBackspace();
      store.handleKeyPress('l');
      store.handleKeyPress('o');

      const state = useTypingEngineStore.getState();

      // Accuracy must reflect the mistake: 5 correct / 6 total = 83.3%
      expect(state.metrics.accuracy).toBe(83.3);
      expect(state.metrics.accuracy).not.toBe(100.0);
    });
  });

  describe('TC-ENG-08: Uncorrected Error Assesses Full 5-Stroke Word Penalty', () => {
    it('penalizes 1 full word (5 strokes) for each uncorrected error remaining in text', () => {
      const store = useTypingEngineStore.getState();
      // Target: "test passage" (12 characters)
      store.initializeSession('test passage');
      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);

      // User types "text passage" without correcting 'x'
      // index 0: 't' (matches 't')
      // index 1: 'e' (matches 'e')
      // index 2: 'x' (target 's' -> INCORRECT)
      // index 3: 't' (matches 't')
      // Total 12 strokes across 6.0 seconds (500ms per stroke)
      const typed = 'text passage';
      typed.split('').forEach((char, i) => {
        store.handleKeyPress(char, false, t0 + (i + 1) * 500);
      });

      const state = useTypingEngineStore.getState();

      // Character 'x' was typed at index 2 instead of 's'
      expect(state.characters[2]?.status).toBe('incorrect');
      expect(state.metrics.uncorrectedErrors).toBe(1);
      expect(state.metrics.totalStrokes).toBe(12);

      // Over 6.0 seconds (0.1 min):
      // Gross words = 12 / 5 = 2.4 words -> 24.0 WPM
      // Net words = (12 / 5) - 1.0 (uncorrected error penalty) = 1.4 words -> 14.0 WPM
      // Net WPM must be strictly less than Gross WPM
      expect(state.metrics.grossWpm).toBe(24.0);
      expect(state.metrics.netWpm).toBe(14.0);
      expect(state.metrics.netWpm).toBeLessThan(state.metrics.grossWpm);
      expect(state.metrics.accuracy).toBe(91.7); // 11 correct / 12 total = 91.666... -> 91.7%
    });
  });
});
