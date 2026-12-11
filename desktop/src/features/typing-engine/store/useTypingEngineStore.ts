/**
 * Central Zustand Store for Typing Trainer Headless Typing Engine (Stage 2.5.0)
 *
 * Coordinates:
 * - Deterministic FSM state transitions (IDLE, COUNTDOWN, RUNNING, PAUSED, COMPLETED, ABORTED)
 * - Monotonic high-resolution clock synchronization
 * - Keystroke validation, backspace retreat, and correction tracking
 * - Real-time metric calculation (Gross WPM, Net WPM with 5-stroke word penalty, Accuracy %, Consistency)
 * - Diagnostic key telemetry collection with D-01 100-key payload bounds and overflow fallback
 * - IME composition event suppression (D-02)
 */

import { create } from 'zustand';
import type {
  CharacterNode,
  EngineState,
  SessionConfig,
  SessionCompletionPayload,
  TypingMetrics,
  KeystrokeClassification,
} from '../types';
import { calculateMetrics, calculateConsistencyFromIkis, roundToOneDecimal } from '../core/metricCalculator';
import { TelemetryCollector } from '../core/telemetryCollector';
import { MonotonicClock } from '../core/monotonicClock';
import { transitionEngine } from '../core/typingStateMachine';

export interface TypingEngineStoreState {
  // Session Configuration & Target Text
  targetText: string;
  basePassage: string;
  characters: CharacterNode[];
  cursorIndex: number;
  config: SessionConfig;

  // Lifecycle & State Machine
  engineState: EngineState;

  // Performance Metrics
  metrics: TypingMetrics;
  wpmHistory: number[]; // 1-second interval Net WPM sparkline buffer
  rawIkis: number[];    // Inter-keystroke intervals (ms) for cadence consistency (D4 Section 3.5)
  lastKeystrokeTime: number | null;
  wasPaused: boolean;

  // Internal Engine Singletons
  clock: MonotonicClock;
  telemetryCollector: TelemetryCollector;
  lastWpmSecondRecorded: number;

  // Actions
  initializeSession: (targetText: string, config?: Partial<SessionConfig>) => void;
  startCountdown: () => void;
  startRunning: () => void;
  handleClassifiedKey: (classification: KeystrokeClassification, now?: number) => void;
  handleKeyPress: (key: string, isComposing?: boolean, now?: number) => void;
  handleBackspace: () => void;
  pauseSession: (now?: number) => void;
  resumeSession: (now?: number) => void;
  completeSession: (now?: number) => SessionCompletionPayload;
  abortSession: () => void;
  resetSession: () => void;
  tickTimer: (now?: number) => void;
}

const DEFAULT_METRICS: TypingMetrics = {
  grossWpm: 0.0,
  netWpm: 0.0,
  accuracy: 100.0,
  consistency: null,
  totalStrokes: 0,
  correctStrokes: 0,
  incorrectStrokes: 0,
  uncorrectedErrors: 0,
  correctedErrors: 0,
  elapsedSeconds: 0.0,
};

const DEFAULT_CONFIG: SessionConfig = {
  mode: 'typing-test',
  targetDurationSeconds: undefined,
  smartAutoAdvance: false,
  allowPause: true,
  countdownSeconds: 0,
};

export const useTypingEngineStore = create<TypingEngineStoreState>((set, get) => {
  const clock = new MonotonicClock();
  const telemetryCollector = new TelemetryCollector();

  return {
    targetText: '',
    basePassage: '',
    characters: [],
    cursorIndex: 0,
    config: DEFAULT_CONFIG,
    engineState: 'IDLE',
    metrics: { ...DEFAULT_METRICS },
    wpmHistory: [],
    rawIkis: [],
    lastKeystrokeTime: null,
    wasPaused: false,
    clock,
    telemetryCollector,
    lastWpmSecondRecorded: 0,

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
        basePassage: targetText,
        characters: characterNodes,
        cursorIndex: 0,
        config: { ...DEFAULT_CONFIG, ...config },
        engineState: 'IDLE',
        metrics: { ...DEFAULT_METRICS },
        wpmHistory: [],
        rawIkis: [],
        lastKeystrokeTime: null,
        wasPaused: false,
        lastWpmSecondRecorded: 0,
      });
    },

    startCountdown: () => {
      const { engineState } = get();
      const nextState = transitionEngine(engineState, { type: 'START_COUNTDOWN' });
      set({ engineState: nextState });
    },

    startRunning: () => {
      const { engineState, clock, telemetryCollector } = get();
      const nextState = transitionEngine(engineState, { type: 'START_RUNNING' });
      const now = performance.now();
      clock.start(now);
      telemetryCollector.resetTimingAnchor(now);
      set({ engineState: nextState });
    },

    handleClassifiedKey: (classification: KeystrokeClassification, now: number = performance.now()) => {
      const state = get();

      // Decision D-02: Suppress all intermediate IME composition events
      if (classification.type === 'COMPOSING') {
        return;
      }

      // Ignore modifiers or navigation/shortcut keys
      if (classification.type === 'MODIFIER' || classification.type === 'IGNORED') {
        return;
      }

      // Handle Backspace
      if (classification.type === 'BACKSPACE') {
        state.handleBackspace();
        return;
      }

      // If session is IDLE or COUNTDOWN, a printable/enter/tab key stroke auto-starts the session
      if (state.engineState === 'IDLE' || state.engineState === 'COUNTDOWN') {
        state.startRunning();
      }

      // Only process character keys while RUNNING
      if (get().engineState !== 'RUNNING') {
        return;
      }

      // Check if target duration has expired (REV-13 / REV-18)
      if (state.config.targetDurationSeconds && state.config.targetDurationSeconds > 0) {
        const activeDurationSecs = state.clock.getActiveDurationSeconds(now);
        if (activeDurationSecs >= state.config.targetDurationSeconds) {
          get().completeSession(now);
          return;
        }
      }

      let inputChar: string;
      if (classification.type === 'PRINTABLE') {
        inputChar = classification.char;
      } else if (classification.type === 'ENTER') {
        inputChar = '\n';
      } else if (classification.type === 'TAB') {
        inputChar = '\t';
      } else {
        return;
      }

      const { characters, cursorIndex, telemetryCollector, clock } = get();

      if (cursorIndex >= characters.length) {
        state.completeSession();
        return;
      }

      const activeNode = characters[cursorIndex];
      if (!activeNode) {
        return;
      }
      const isTargetNewline = activeNode.char === '\n' || activeNode.char === '\r';
      const isInputNewline = inputChar === '\n';

      // Match condition: direct char match or Enter on newline
      const isMatch = isTargetNewline ? isInputNewline : inputChar === activeNode.char;
      const isFirstAttempt = activeNode.attempts === 0;

      // Telemetry recording
      telemetryCollector.recordKeystroke(
        activeNode.char,
        isMatch,
        now,
        isFirstAttempt
      );

      // Record Inter-Keystroke Interval (IKI) for cadence consistency (REV-15 / D4 Section 3.5)
      let nextRawIkis = state.rawIkis;
      let nextLastKeystrokeTime = state.lastKeystrokeTime;
      let nextWasPaused = state.wasPaused;

      if (
        classification.type === 'PRINTABLE' ||
        classification.type === 'ENTER' ||
        classification.type === 'TAB'
      ) {
        if (state.lastKeystrokeTime !== null && !state.wasPaused) {
          const deltaMs = Math.round(now - state.lastKeystrokeTime);
          if (deltaMs >= 0) {
            nextRawIkis = [...state.rawIkis, deltaMs];
          }
        }
        nextLastKeystrokeTime = now;
        nextWasPaused = false;
      }

      // Shallow copy for React immutability (REV-01)
      const nextCharacters = [...characters];
      const updatedNode: CharacterNode = { ...activeNode, attempts: activeNode.attempts + 1 };

      let nextCorrectStrokes = state.metrics.correctStrokes;
      let nextIncorrectStrokes = state.metrics.incorrectStrokes;
      let nextCorrectedErrors = state.metrics.correctedErrors;
      let nextUncorrectedErrors = state.metrics.uncorrectedErrors;

      if (isMatch) {
        if (isFirstAttempt) {
          updatedNode.status = 'correct';
        } else {
          updatedNode.status = 'corrected';
          nextCorrectedErrors += 1;
        }
        nextCorrectStrokes += 1;
      } else {
        updatedNode.status = 'incorrect';
        updatedNode.hasDiagnosticError = true;
        nextIncorrectStrokes += 1;
        nextUncorrectedErrors += 1;
      }

      nextCharacters[cursorIndex] = updatedNode;

      // N_total increments on every character stroke attempt (Backspace excluded)
      const nextTotalStrokes = state.metrics.totalStrokes + 1;
      let nextCursorIndex = cursorIndex + 1;

      // Developer Mode: Smart Auto-Advance across leading indentation on newline
      if (state.config.smartAutoAdvance && isMatch && isTargetNewline) {
        while (nextCursorIndex < nextCharacters.length) {
          const candidateNode = nextCharacters[nextCursorIndex];
          if (!candidateNode || (candidateNode.char !== ' ' && candidateNode.char !== '\t')) {
            break;
          }
          // Auto-advanced spaces do NOT count towards user strokes (Example 5)
          nextCharacters[nextCursorIndex] = {
            ...candidateNode,
            status: 'correct',
            attempts: 0,
          };
          nextCursorIndex += 1;
        }
      }

      const elapsedSeconds = clock.getActiveDurationSeconds(now);
      const computed = calculateMetrics({
        totalStrokes: nextTotalStrokes,
        correctStrokes: nextCorrectStrokes,
        incorrectStrokes: nextIncorrectStrokes,
        uncorrectedErrors: nextUncorrectedErrors,
        elapsedSeconds,
      });

      const nextMetrics: TypingMetrics = {
        ...state.metrics,
        grossWpm: computed.grossWpm,
        netWpm: computed.netWpm,
        accuracy: computed.accuracy,
        totalStrokes: nextTotalStrokes,
        correctStrokes: nextCorrectStrokes,
        incorrectStrokes: nextIncorrectStrokes,
        uncorrectedErrors: nextUncorrectedErrors,
        correctedErrors: nextCorrectedErrors,
        elapsedSeconds,
      };

      // Check for passage completion or continuation (REV-13)
      if (nextCursorIndex >= characters.length) {
        if (state.config.targetDurationSeconds && state.config.targetDurationSeconds > 0) {
          // REV-13: The configured test duration must remain authoritative for timed benchmarks.
          // Exhausting the passage must NOT prematurely complete an official timed test!
          // Deterministically append continuous content without resetting metrics, elapsed time, or telemetry
          const isCode = state.config.mode === 'developer-mode' || state.config.smartAutoAdvance;
          const separator = isCode ? '\n' : ' ';
          const continuationPassage = separator + (state.basePassage || state.targetText);
          const continuationNodes: CharacterNode[] = continuationPassage.split('').map((char) => ({
            char,
            status: 'pending',
            attempts: 0,
            hasDiagnosticError: false,
          }));

          const extendedCharacters = [...nextCharacters, ...continuationNodes];
          const extendedTargetText = state.targetText + continuationPassage;

          set({
            targetText: extendedTargetText,
            characters: extendedCharacters,
            cursorIndex: nextCursorIndex,
            metrics: nextMetrics,
            rawIkis: nextRawIkis,
            lastKeystrokeTime: nextLastKeystrokeTime,
            wasPaused: nextWasPaused,
          });
          // Session remains RUNNING! Do NOT call completeSession!
          return;
        } else {
          // Untimed session: completion occurs when all characters are typed
          set({
            characters: nextCharacters,
            cursorIndex: nextCursorIndex,
            metrics: nextMetrics,
            rawIkis: nextRawIkis,
            lastKeystrokeTime: nextLastKeystrokeTime,
            wasPaused: nextWasPaused,
          });
          get().completeSession(now);
          return;
        }
      }

      set({
        characters: nextCharacters,
        cursorIndex: nextCursorIndex,
        metrics: nextMetrics,
        rawIkis: nextRawIkis,
        lastKeystrokeTime: nextLastKeystrokeTime,
        wasPaused: nextWasPaused,
      });
    },

    handleKeyPress: (key: string, isComposing: boolean = false, now: number = performance.now()) => {
      // Direct raw key adapter routing to handleClassifiedKey
      if (isComposing) {
        get().handleClassifiedKey({ type: 'COMPOSING' }, now);
        return;
      }
      if (key === 'Backspace') {
        get().handleClassifiedKey({ type: 'BACKSPACE' }, now);
        return;
      }
      if (key === 'Enter') {
        get().handleClassifiedKey({ type: 'ENTER' }, now);
        return;
      }
      if (key === 'Tab') {
        get().handleClassifiedKey({ type: 'TAB' }, now);
        return;
      }
      if (key.length === 1) {
        get().handleClassifiedKey({ type: 'PRINTABLE', char: key }, now);
        return;
      }
      get().handleClassifiedKey({ type: 'IGNORED', key }, now);
    },

    handleBackspace: () => {
      const state = get();
      if (state.engineState !== 'RUNNING' || state.cursorIndex <= 0) {
        return;
      }

      const { cursorIndex, clock } = state;
      // Shallow copy for React immutability (REV-01)
      const nextCharacters = [...state.characters];
      let prevIndex = cursorIndex - 1;

      // Smart Auto-Advance retreat: skip auto-indented whitespace blocks
      if (state.config.smartAutoAdvance) {
        while (prevIndex > 0) {
          const candidate = nextCharacters[prevIndex];
          if (!candidate || (candidate.char !== ' ' && candidate.char !== '\t') || candidate.attempts !== 0) {
            break;
          }
          nextCharacters[prevIndex] = {
            ...candidate,
            status: 'pending',
          };
          prevIndex -= 1;
        }
      }

      const prevNode = nextCharacters[prevIndex];
      if (!prevNode) {
        return;
      }
      let nextCorrectStrokes = state.metrics.correctStrokes;
      const nextIncorrectStrokes = state.metrics.incorrectStrokes; // REV-05: Cumulative, never decrements!
      let nextUncorrectedErrors = state.metrics.uncorrectedErrors;

      if (prevNode.status === 'correct' || prevNode.status === 'corrected') {
        nextCorrectStrokes = Math.max(0, nextCorrectStrokes - 1);
      } else if (prevNode.status === 'incorrect') {
        // REV-05: decrement ONLY uncorrectedErrors; incorrectStrokes remains cumulative
        nextUncorrectedErrors = Math.max(0, nextUncorrectedErrors - 1);
      }

      // Revert character to pending (erasing mistake from active text)
      // preserve hasDiagnosticError so typo attribution is not lost
      nextCharacters[prevIndex] = {
        ...prevNode,
        status: 'pending',
      };

      // Invariant: Backspace strictly does NOT increment totalStrokes (N_total)
      const elapsedSeconds = clock.getActiveDurationSeconds();
      const computed = calculateMetrics({
        totalStrokes: state.metrics.totalStrokes,
        correctStrokes: nextCorrectStrokes,
        incorrectStrokes: nextIncorrectStrokes,
        uncorrectedErrors: nextUncorrectedErrors,
        elapsedSeconds,
      });

      set({
        characters: nextCharacters,
        cursorIndex: prevIndex,
        metrics: {
          ...state.metrics,
          grossWpm: computed.grossWpm,
          netWpm: computed.netWpm,
          accuracy: computed.accuracy,
          correctStrokes: nextCorrectStrokes,
          incorrectStrokes: nextIncorrectStrokes,
          uncorrectedErrors: nextUncorrectedErrors,
          elapsedSeconds,
        },
      });
    },

    pauseSession: (now: number = performance.now()) => {
      const { engineState, clock } = get();
      if (engineState !== 'RUNNING') {
        return;
      }
      const nextState = transitionEngine(engineState, { type: 'PAUSE' });
      clock.pause(now);
      set({ engineState: nextState, wasPaused: true, lastKeystrokeTime: null });
    },

    resumeSession: (now: number = performance.now()) => {
      const { engineState, clock, telemetryCollector } = get();
      if (engineState !== 'PAUSED') {
        return;
      }
      const nextState = transitionEngine(engineState, { type: 'RESUME' });
      clock.resume(now);
      telemetryCollector.resetTimingAnchor(now);
      set({ engineState: nextState, wasPaused: true, lastKeystrokeTime: null });
    },

    completeSession: (now: number = performance.now()): SessionCompletionPayload => {
      const state = get();
      if (state.engineState === 'COMPLETED') {
        return buildPayload(state);
      }

      // REV-03: Finalize active pause interval before computing metrics
      if (state.engineState === 'PAUSED') {
        state.clock.finalizeCurrentPause(now);
      } else {
        state.clock.pause(now);
      }

      const nextState = transitionEngine(state.engineState, { type: 'COMPLETE' });

      const elapsedSeconds = Math.max(0.1, state.clock.getActiveDurationSeconds(now));
      const uncorrectedErrors = state.characters.filter((n) => n.status === 'incorrect').length;

      const computed = calculateMetrics({
        totalStrokes: state.metrics.totalStrokes,
        correctStrokes: state.metrics.correctStrokes,
        incorrectStrokes: state.metrics.incorrectStrokes,
        uncorrectedErrors,
        elapsedSeconds,
      });

      // REV-15: Evaluate cadence consistency via Coefficient of Variation of IKIs
      const consistencyEval = calculateConsistencyFromIkis(state.rawIkis);
      const finalConsistency = consistencyEval.consistency;

      const finalMetrics: TypingMetrics = {
        ...state.metrics,
        grossWpm: computed.grossWpm,
        netWpm: computed.netWpm,
        accuracy: computed.accuracy,
        consistency: finalConsistency,
        uncorrectedErrors,
        elapsedSeconds: roundToOneDecimal(elapsedSeconds),
      };

      set({
        engineState: nextState,
        metrics: finalMetrics,
      });

      return buildPayload({ ...state, engineState: nextState, metrics: finalMetrics });
    },

    abortSession: () => {
      const { engineState, clock } = get();
      if (engineState === 'COMPLETED' || engineState === 'IDLE') {
        return;
      }
      const nextState = transitionEngine(engineState, { type: 'ABORT' });
      clock.reset();
      set({ engineState: nextState });
    },

    resetSession: () => {
      const { engineState, basePassage, targetText, clock, telemetryCollector } = get();
      // REV-04: Strict FSM transition check - throws if transition is illegal (e.g. from IDLE)
      const nextEngineState = transitionEngine(engineState, { type: 'RESET' });

      clock.reset();
      telemetryCollector.reset();

      const resetTarget = basePassage || targetText;
      const characterNodes: CharacterNode[] = resetTarget.split('').map((char) => ({
        char,
        status: 'pending',
        attempts: 0,
        hasDiagnosticError: false,
      }));

      set({
        targetText: resetTarget,
        engineState: nextEngineState,
        characters: characterNodes,
        cursorIndex: 0,
        metrics: { ...DEFAULT_METRICS },
        wpmHistory: [],
        rawIkis: [],
        lastKeystrokeTime: null,
        wasPaused: false,
        lastWpmSecondRecorded: 0,
      });
    },

    tickTimer: (now: number = performance.now()) => {
      const state = get();
      if (state.engineState !== 'RUNNING') {
        return;
      }

      const activeSeconds = state.clock.getActiveDurationSeconds(now);
      const currentFullSecond = Math.floor(activeSeconds);

      // Snapshot 1-second interval Net WPM for sparkline and consistency
      if (currentFullSecond > state.lastWpmSecondRecorded && activeSeconds > 0) {
        const currentNetWpm = calculateMetrics({
          totalStrokes: state.metrics.totalStrokes,
          correctStrokes: state.metrics.correctStrokes,
          incorrectStrokes: state.metrics.incorrectStrokes,
          uncorrectedErrors: state.metrics.uncorrectedErrors,
          elapsedSeconds: activeSeconds,
        }).netWpm;

        const nextHistory = [...state.wpmHistory, currentNetWpm];
        const currentConsistency = calculateConsistencyFromIkis(state.rawIkis).consistency;

        set({
          wpmHistory: nextHistory,
          lastWpmSecondRecorded: currentFullSecond,
          metrics: {
            ...state.metrics,
            netWpm: currentNetWpm,
            consistency: currentConsistency,
            elapsedSeconds: roundToOneDecimal(activeSeconds),
          },
        });
      } else {
        set({
          metrics: {
            ...state.metrics,
            elapsedSeconds: roundToOneDecimal(activeSeconds),
          },
        });
      }

      // Check target duration countdown expiry
      if (state.config.targetDurationSeconds && activeSeconds >= state.config.targetDurationSeconds) {
        state.completeSession(now);
      }
    },
  };
});

function buildPayload(state: TypingEngineStoreState): SessionCompletionPayload {
  const isTargetDuration =
    state.config.targetDurationSeconds === 15 ||
    state.config.targetDurationSeconds === 60;

  // REV-13: Ensure early passage exhaustion cannot generate an official personal-best result.
  // The test must have run for the full configured target duration.
  const hasCompletedFullDuration =
    state.config.targetDurationSeconds !== undefined &&
    state.metrics.elapsedSeconds >= (state.config.targetDurationSeconds - 1.0);

  const isOfficial =
    state.config.mode === 'typing-test' &&
    isTargetDuration &&
    hasCompletedFullDuration;

  const summaries = state.telemetryCollector.getSummaries();
  const overflow = state.telemetryCollector.isOverflow();

  return {
    grossWpm: state.metrics.grossWpm,
    netWpm: state.metrics.netWpm,
    accuracy: state.metrics.accuracy,
    totalErrors: state.metrics.incorrectStrokes,
    rawCharacters: state.metrics.totalStrokes,
    correctCharacters: state.metrics.correctStrokes,
    durationSeconds: state.metrics.elapsedSeconds,
    passage: state.targetText,
    sessionMode: state.config.mode,
    isOfficialBenchmark: isOfficial,
    testDurationTarget: state.config.targetDurationSeconds,
    keyTelemetry: summaries,
    telemetryOverflow: overflow,
  };
}
