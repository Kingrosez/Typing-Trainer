/**
 * SCR-202: Live Typing Test Arena (Stage 2.5.2 Step 3)
 *
 * Implements the live typing test experience adhering strictly to:
 * - D4 Live Typing Interface Specification (LIVE_TYPING_INTERFACE_SPECIFICATION.md)
 * - Decision D-03: Exactly 5 visually visible passage lines, <= 20 line elements in the active DOM chunk
 * - Decision D-04: Sub-2ms keystroke processing latency
 * - Decision D-05: Cumulative incorrect-stroke tracking (Backspace does NOT erase mistakes)
 * - Decision D-02: Strict IME intermediate composition event suppression
 * - Authoritative Monotonic Clock integration via useMonotonicTimer and useTypingEngineStore
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Clock,
  Gauge,
  Target,
  AlertTriangle,
  Pause,
  Play,
  RotateCcw,
  ArrowLeft,
  Eye,
  EyeOff,
  Trophy,
  CheckCircle2,
} from 'lucide-react';
import { useTypingEngineStore } from '../../typing-engine';
import { useMonotonicTimer } from '../../typing-engine/hooks/useMonotonicTimer';
import { useKeystrokeCapture } from '../../typing-engine/hooks/useKeystrokeCapture';
import type { SessionCompletionPayload } from '../../typing-engine/types';
import type { TypingTestArenaProps } from '../types';
import {
  partitionTextIntoLines,
  calculateChunkState,
  VISIBLE_LINES_COUNT,
  LINE_HEIGHT_PX,
} from '../utils/viewportLineChunker';
import { getBenchmarkCategory, isOfficialBenchmarkEligible } from '../corpora/standardCorpora';
import { VirtualKeyboard } from './VirtualKeyboard';
import { typingVisualBridge } from '../../../components/visuals/3d';
import { resolveKeyTarget } from '../../../components/visuals';
import { useShellStore } from '../../../store/useShellStore';
import { mechanicalAudioEngine } from '../../../services/audio/mechanicalAudioEngine';

export const TypingTestArena: React.FC<TypingTestArenaProps> = ({
  config,
  onComplete,
  onRestart,
  onExit,
  className = '',
}) => {
  // Headless Typing Engine State & Actions
  const engineStore = useTypingEngineStore();
  const engineState = useTypingEngineStore((s) => s.engineState);
  const characters = useTypingEngineStore((s) => s.characters);
  const cursorIndex = useTypingEngineStore((s) => s.cursorIndex);
  const metrics = useTypingEngineStore((s) => s.metrics);
  const targetText = useTypingEngineStore((s) => s.targetText);

  // Shell Preferences & Global Zen Mode (GAP-05)
  const isZenMode = useShellStore((s) => s.zenMode);
  const toggleZenMode = useShellStore((s) => s.toggleZenMode);
  const mechanicalSoundEnabled = useShellStore((s) => s.mechanicalSoundEnabled);
  const shellShowKeyboard = useShellStore((s) => s.showKeyboard);

  // Local UI State
  const [isKeyboardVisible, setIsKeyboardVisible] = useState<boolean>(shellShowKeyboard);
  const [isHandGuideVisible, setIsHandGuideVisible] = useState<boolean>(true);
  const [isPauseModalOpen, setIsPauseModalOpen] = useState<boolean>(false);
  const [isRestartConfirmOpen, setIsRestartConfirmOpen] = useState<boolean>(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [hasCompleted, setHasCompleted] = useState<boolean>(false);
  const [completionPayload, setCompletionPayload] = useState<SessionCompletionPayload | null>(null);

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const lastOutcomeRef = useRef<'correct' | 'incorrect' | 'modifier' | 'neutral'>('neutral');

  // Handle Complete Test (Idempotent completion protection)
  const handleCompleteTest = useCallback(() => {
    if (hasCompleted) {
      return;
    }
    setHasCompleted(true);
    const payload = engineStore.completeSession();
    setCompletionPayload(payload);
    onComplete?.(payload);
  }, [hasCompleted, engineStore, onComplete]);

  // Authoritative Monotonic Timer Hook (REV-02: uses store clock)
  const { remainingSeconds, activeSeconds } = useMonotonicTimer({
    engineState,
    targetDurationSeconds: config.duration,
    onExpire: useCallback(() => {
      handleCompleteTest();
    }, [handleCompleteTest]),
    onTick: useCallback(() => {
      engineStore.tickTimer();
    }, [engineStore]),
    tickIntervalMs: 100,
  });

  // Reactive engine completion sync
  useEffect(() => {
    if (engineState === 'COMPLETED' && !hasCompleted) {
      handleCompleteTest();
    }
  }, [engineState, hasCompleted, handleCompleteTest]);

  const focusSurfaceRef = useRef<() => void>(() => {});
  const focusCanvas = useCallback(() => {
    focusSurfaceRef.current();
  }, []);

  // Handle Pause
  const handlePause = useCallback(() => {
    if (engineState === 'RUNNING') {
      engineStore.pauseSession();
      setIsPauseModalOpen(true);
    }
  }, [engineState, engineStore]);

  // Handle Resume
  const handleResume = useCallback(() => {
    setIsPauseModalOpen(false);
    if (engineState === 'PAUSED') {
      engineStore.resumeSession();
      focusCanvas();
    }
  }, [engineState, engineStore, focusCanvas]);

  // Cancel Restart Confirmation (Keep Typing)
  const handleCancelRestartConfirm = useCallback(() => {
    setIsRestartConfirmOpen(false);
    if (engineState === 'PAUSED') {
      engineStore.resumeSession();
    }
    focusCanvas();
  }, [engineState, engineStore, focusCanvas]);

  // Handle Restart
  const handleRestart = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setIsPauseModalOpen(false);
    setIsRestartConfirmOpen(false);
    setHasCompleted(false);
    setCompletionPayload(null);
    setCountdownValue(null);

    if (engineStore.engineState !== 'IDLE') {
      engineStore.resetSession();
    }

    if (onRestart) {
      onRestart();
    } else {
      // Re-initialize session with identical configuration
      engineStore.initializeSession(config.passage, {
        mode: 'typing-test',
        targetDurationSeconds: config.duration,
        smartAutoAdvance: config.corpus === 'code',
        allowPause: true,
      });
      focusCanvas();
    }
  }, [engineStore, config, onRestart, focusCanvas]);

  // Trigger Restart with >10s Confirmation Protection (§6.2, including paused sessions)
  const requestRestart = useCallback(() => {
    if ((engineState === 'RUNNING' || engineState === 'PAUSED') && activeSeconds > 10) {
      if (engineState === 'RUNNING') {
        engineStore.pauseSession();
      }
      setIsPauseModalOpen(false);
      setIsRestartConfirmOpen(true);
    } else {
      handleRestart();
    }
  }, [engineState, activeSeconds, engineStore, handleRestart]);

  // Scoped Keystroke Capture Hook
  const { containerRef, focusSurface } = useKeystrokeCapture({
    isActive:
      !isPauseModalOpen &&
      !isRestartConfirmOpen &&
      (engineState === 'RUNNING' || engineState === 'IDLE' || engineState === 'COUNTDOWN'),
    allowPause: true,
    onEscape: () => {
      if (engineState === 'RUNNING') {
        handlePause();
      } else if (engineState === 'PAUSED') {
        handleResume();
      }
    },
    onClassifiedKey: (classification) => {
      // Keystrokes suppressed during active countdown
      if (countdownValue !== null && countdownValue > 0) {
        lastOutcomeRef.current = 'neutral';
        return;
      }
      if (classification.type === 'MODIFIER') {
        lastOutcomeRef.current = 'modifier';
      } else {
        const prevIncorrect = useTypingEngineStore.getState().metrics.incorrectStrokes;
        engineStore.handleClassifiedKey(classification);
        const nextIncorrect = useTypingEngineStore.getState().metrics.incorrectStrokes;
        const outcome = nextIncorrect > prevIncorrect ? 'incorrect' : 'correct';
        lastOutcomeRef.current = outcome;
        mechanicalAudioEngine.playKeystroke(
          classification.type === 'BACKSPACE' ? 'backspace' : outcome,
          mechanicalSoundEnabled
        );
        return;
      }
      engineStore.handleClassifiedKey(classification);
    },
    onPhysicalKeyActivity: (activity) => {
      if (countdownValue !== null && countdownValue > 0 && activity.phase === 'down') {
        return;
      }
      const code =
        activity.code && activity.code !== ''
          ? activity.code
          : activity.key === 'Backspace'
            ? 'Backspace'
            : (resolveKeyTarget(activity.key)?.primaryKeyId ?? activity.key);
      if (!code) {
        return;
      }
      typingVisualBridge.emit({
        code,
        phase: activity.phase,
        outcome: activity.phase === 'down' ? lastOutcomeRef.current : 'neutral',
        timestampMs: performance.now(),
      });
    },
  });

  focusSurfaceRef.current = focusSurface;

  // Initial focus and session guarantee on mount
  useEffect(() => {
    focusCanvas();

    // Check if store requires initialization
    if (engineStore.targetText !== config.passage || engineStore.engineState === 'IDLE') {
      if (engineStore.engineState !== 'IDLE') {
        engineStore.resetSession();
      }
      engineStore.initializeSession(config.passage, {
        mode: 'typing-test',
        targetDurationSeconds: config.duration,
        smartAutoAdvance: config.corpus === 'code',
        allowPause: true,
      });
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Arena Accelerators (Esc, F5, F8, F2, Ctrl+1)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Modal open: Escape resumes & restores canvas focus; block F5/Ctrl+R and Arena accelerators
      if (isRestartConfirmOpen || isPauseModalOpen) {
        if (e.key === 'Escape') {
          // Ignore already-prevented Escape events (prevents same-event pause->resume bounce in Chromium)
          if (e.defaultPrevented) {
            return;
          }
          e.preventDefault();
          if (isRestartConfirmOpen) {
            handleCancelRestartConfirm();
          } else {
            handleResume();
          }
        }
        return;
      }

      // Suppress Arena accelerators if an external dialog (e.g., Command Palette) is active
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]') !== null) {
        return;
      }

      // Ctrl+1: Exit to Setup / Dashboard
      if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        onExit?.();
        return;
      }

      // F5 or Ctrl+R: Quick Restart (respects >10s elapsed confirmation modal)
      if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'r')) {
        e.preventDefault();
        requestRestart();
        return;
      }

      // F8 or Ctrl+Shift+H: Zen Mode Toggle (§4.3)
      if (e.key === 'F8' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        toggleZenMode();
        return;
      }

      // F2: Toggle Virtual Keyboard
      if (e.key === 'F2') {
        e.preventDefault();
        setIsKeyboardVisible((prev) => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [
    onExit,
    requestRestart,
    isPauseModalOpen,
    isRestartConfirmOpen,
    handleResume,
    handleCancelRestartConfirm,
    toggleZenMode,
  ]);

  // Start Countdown Sequence (3... 2... 1... GO!)
  const triggerCountdown = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    engineStore.startCountdown();
    setCountdownValue(3);

    let currentVal = 3;
    countdownIntervalRef.current = setInterval(() => {
      currentVal -= 1;
      if (currentVal <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        setCountdownValue(null);
        engineStore.startRunning();
        focusSurface();
      } else {
        setCountdownValue(currentVal);
      }
    }, 1000);
  }, [engineStore, focusSurface]);

  // D-03 5-Line Viewport & <=20 Active DOM Line Elements Calculation
  const isDeveloperMode = config.corpus === 'code';
  const allLines = useMemo(
    () => partitionTextIntoLines(targetText || config.passage, isDeveloperMode),
    [targetText, config.passage, isDeveloperMode]
  );

  const chunkState = useMemo(
    () => calculateChunkState(allLines, cursorIndex, LINE_HEIGHT_PX),
    [allLines, cursorIndex]
  );

  // Active expected character and previous character (for CUR-02 L/R thumb alternation)
  const activeExpectedChar =
    cursorIndex < characters.length ? characters[cursorIndex]?.char : undefined;
  const previousExpectedChar =
    cursorIndex > 0 ? characters[cursorIndex - 1]?.char : undefined;

  // Format Timer Display: mm:ss
  const formatTime = (secs: number) => {
    const clamped = Math.max(0, Math.ceil(secs));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const timerRatio = config.duration > 0 ? Math.max(0, Math.min(1, remainingSeconds / config.duration)) : 1;

  // Render Completed Summary View (Step 3 Boundary)
  if (engineState === 'COMPLETED' || hasCompleted) {
    const netWpm = completionPayload ? completionPayload.netWpm : metrics.netWpm;
    const grossWpm = completionPayload ? completionPayload.grossWpm : metrics.grossWpm;
    const accuracy = completionPayload ? completionPayload.accuracy : metrics.accuracy;
    const totalMistakes = completionPayload ? completionPayload.totalErrors : metrics.incorrectStrokes;
    const durationSecs = completionPayload ? completionPayload.durationSeconds : metrics.elapsedSeconds;
    const totalStrokes = completionPayload ? completionPayload.rawCharacters : metrics.totalStrokes;
    const correctStrokes = completionPayload ? completionPayload.correctCharacters : metrics.correctStrokes;
    const uncorrected = metrics.uncorrectedErrors;
    const consistency = metrics.consistency;

    return (
      <div
        className={`w-full max-w-4xl mx-auto px-4 py-8 transition-colors ${className}`}
        data-testid="scr-202-completed-view"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-md">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  Typing Test Completed!
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Performance metrics computed via authoritative monotonic engine clock.
                </p>
              </div>
            </div>

            {config.isOfficialBenchmark && isOfficialBenchmarkEligible(config.duration, config.corpus) && (
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded-full self-start sm:self-auto"
                data-testid="arena-benchmark-badge"
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>
                  {getBenchmarkCategory(config.duration) === 'best15sWpm'
                    ? 'Official 15s Sprint Benchmark Run'
                    : 'Official 60s Benchmark Run'}
                </span>
              </div>
            )}
          </div>

          {/* Primary Scorecard Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-6">
            {/* Net WPM Hero */}
            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                Net WPM
              </span>
              <span
                className="text-3xl sm:text-4xl font-bold font-mono text-blue-950 dark:text-blue-100"
                data-testid="final-net-wpm"
              >
                {netWpm}
              </span>
            </div>

            {/* Accuracy */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Accuracy
              </span>
              <span
                className="text-3xl sm:text-4xl font-bold font-mono text-emerald-600 dark:text-emerald-400"
                data-testid="final-accuracy"
              >
                {accuracy.toFixed(1)}%
              </span>
            </div>

            {/* Gross WPM */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Gross WPM
              </span>
              <span
                className="text-3xl sm:text-4xl font-bold font-mono text-slate-700 dark:text-slate-300"
                data-testid="final-gross-wpm"
              >
                {grossWpm}
              </span>
            </div>

            {/* Uncorrected / Total Errors */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Total Mistakes
              </span>
              <span
                className="text-3xl sm:text-4xl font-bold font-mono text-rose-600 dark:text-rose-400"
                data-testid="final-errors"
              >
                {totalMistakes}
              </span>
            </div>
          </div>

          {/* Secondary Details */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-3">
            <span>Duration: {durationSecs.toFixed(1)}s</span>
            <span>Total Strokes: {totalStrokes}</span>
            <span>Correct Strokes: {correctStrokes}</span>
            <span>Uncorrected: {uncorrected}</span>
            <span data-testid="final-consistency">
              Consistency: {consistency !== null ? `${consistency.toFixed(1)}%` : 'N/A'}
            </span>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-slate-100 dark:border-slate-800 mt-6">
            <button
              type="button"
              onClick={onExit}
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Configure New Test (Ctrl+1)
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="w-full sm:w-[220px] h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-lg shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              data-testid="retry-test-button"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Same Test (F5)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-6xl mx-auto px-3 py-1 md:py-2 transition-colors ${className}`}
      data-testid="scr-202-arena"
    >
      {/* SECTION 1: TOP NAVIGATION AND ZEN TOGGLE */}
      <div className="max-w-4xl mx-auto flex items-center justify-between mb-2 text-xs">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
          aria-label="Exit to Configurator"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Setup</span>
          <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded border border-slate-200 dark:border-slate-700">
            Ctrl+1
          </kbd>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleZenMode}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors rounded px-2 py-1"
            title="Toggle Zen Mode (F8)"
            data-testid="zen-mode-toggle"
          >
            {isZenMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isZenMode ? 'Show HUD' : 'Zen Mode'}</span>
            <kbd className="hidden md:inline-block text-[10px] font-mono text-slate-400 ml-1">F8</kbd>
          </button>

          {config.paceCar && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-mono text-[10px]"
              data-testid="pace-car-hud"
            >
              Pace Car 60 WPM (
              {cursorIndex - Math.min(characters.length, Math.floor((activeSeconds / 60) * 60 * 5)) >= 0
                ? `+${cursorIndex - Math.min(characters.length, Math.floor((activeSeconds / 60) * 60 * 5))}`
                : cursorIndex - Math.min(characters.length, Math.floor((activeSeconds / 60) * 60 * 5))}
              )
            </span>
          )}

          <span className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">
            SCR-202 • Live Arena
          </span>
        </div>
      </div>

      {/* SECTION 2: LIVE PERFORMANCE HUD (Collapsed to 4px bar in Zen Mode) */}
      <div className="max-w-4xl mx-auto">
        {!isZenMode ? (
          <div
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 mb-2.5 shadow-sm"
            data-testid="arena-performance-hud"
          >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center sm:text-left">
            {/* Timer Remaining */}
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
              <Clock className="w-4 h-4 text-blue-500 shrink-0" />
              <div>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Time Remaining
                </span>
                <span
                  className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100"
                  data-testid="hud-remaining-time"
                >
                  {formatTime(remainingSeconds)}
                </span>
              </div>
            </div>

            {/* Rolling Net WPM */}
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
              <Gauge className="w-4 h-4 text-sky-500 shrink-0" />
              <div>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Net WPM
                </span>
                <span
                  className="text-lg font-bold font-mono text-blue-600 dark:text-sky-400"
                  data-testid="hud-net-wpm"
                >
                  {metrics.netWpm}
                </span>
              </div>
            </div>

            {/* Accuracy */}
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
              <Target className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Accuracy
                </span>
                <span
                  className={`text-lg font-bold font-mono ${
                    metrics.accuracy >= 95
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : metrics.accuracy >= 90
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                  data-testid="hud-accuracy"
                >
                  {metrics.accuracy.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Uncorrected / Total Errors */}
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <div>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Uncorrected
                </span>
                <span
                  className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400"
                  data-testid="hud-errors"
                >
                  {metrics.uncorrectedErrors}
                </span>
              </div>
            </div>
          </div>

          {/* Slim Progress Track */}
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-blue-600 dark:bg-blue-500 h-full transition-all duration-100 ease-linear"
              style={{ width: `${timerRatio * 100}%` }}
              data-testid="hud-progress-bar"
            />
          </div>
        </div>
      ) : (
        /* Zen Mode Hairline Progress Bar */
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 rounded-full mb-2.5 overflow-hidden">
          <div
            className="bg-blue-600 dark:bg-blue-500 h-full transition-all duration-100 ease-linear"
            style={{ width: `${timerRatio * 100}%` }}
          />
        </div>
      )}
      </div>

      {/* SECTION 3: PRIMARY 5-LINE VIEWPORT CANVAS (Decision D-03) */}
      <div className="relative max-w-4xl mx-auto">
        {/* Visual Focus Prompt / Status Overlay */}
        {engineState === 'IDLE' && (
          <div className="absolute top-2 right-3 z-10 text-[11px] font-mono text-slate-400 dark:text-slate-500 bg-white/80 dark:bg-slate-900/80 px-2 py-0.5 rounded border border-slate-200/60 dark:border-slate-800/60 pointer-events-none">
            Type any key to start
          </div>
        )}

        {/* 3-Second Countdown Overlay */}
        {countdownValue !== null && countdownValue > 0 && (
          <div
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs rounded-xl z-30 flex flex-col items-center justify-center text-white select-none"
            data-testid="countdown-overlay"
          >
            <span className="text-xs font-mono uppercase tracking-widest text-blue-400 mb-1">Get Ready</span>
            <span
              className="text-6xl font-bold font-mono animate-pulse"
              data-testid="countdown-number"
            >
              {countdownValue}
            </span>
          </div>
        )}

        {/* 5-Line Fixed Height Viewport Container (D-03: exactly 5 lines visible, <=20 lines in active chunk) */}
        <div
          ref={(node) => {
            // Forward ref to both containerRef and canvasContainerRef
            containerRef.current = node;
            canvasContainerRef.current = node;
          }}
          tabIndex={0}
          onClick={focusCanvas}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 px-4 sm:px-6 py-6 shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-text select-none overflow-hidden"
          style={{ height: `${VISIBLE_LINES_COUNT * LINE_HEIGHT_PX + 48}px` }}
          data-testid="arena-viewport-container"
          aria-label="Typing Practice Surface"
        >
          {/* Strict 5-Line Clipping Window (Exact 240px: 5 lines * 48px, zero partial 6th line) */}
          <div
            className="w-full overflow-hidden"
            style={{ height: `${VISIBLE_LINES_COUNT * LINE_HEIGHT_PX}px` }}
            data-testid="arena-viewport-window"
          >
            {/* Sliding Content Track with Smooth Vertical Transform */}
            <div
              className="transition-transform duration-200 ease-out font-mono text-base sm:text-lg md:text-xl"
              style={{ transform: `translateY(${chunkState.translateY}px)` }}
              data-testid="chunk-track"
            >
            {chunkState.chunkLines.map((line) => {
              const isLineActive = line.lineIndex === chunkState.activeLineIndex;

              return (
                <div
                  key={line.lineIndex}
                  className={`h-12 flex items-center leading-relaxed tracking-wide transition-opacity whitespace-pre ${
                    isLineActive
                      ? 'opacity-100'
                      : line.lineIndex < chunkState.activeLineIndex
                      ? 'opacity-40'
                      : 'opacity-70'
                  }`}
                  data-testid="passage-line"
                >
                  {/* Render Characters within Line */}
                  {Array.from({ length: line.endIndex - line.startIndex }).map((_, charOffset) => {
                    const globalCharIndex = line.startIndex + charOffset;
                    const charNode = characters[globalCharIndex];
                    const isCaretHere = globalCharIndex === cursorIndex;
                    const paceTargetIndex = Math.min(
                      characters.length - 1,
                      Math.floor((activeSeconds / 60) * 60 * 5)
                    );
                    const isPaceCarHere =
                      config.paceCar &&
                      engineState === 'RUNNING' &&
                      globalCharIndex === paceTargetIndex &&
                      !isCaretHere;

                    if (!charNode) {
                      return null;
                    }

                    // Display symbol for space / newline
                    const isSpace = charNode.char === ' ';
                    const isNewline = charNode.char === '\n' || charNode.char === '\r';

                    let charClass = 'text-slate-500 dark:text-slate-400';
                    if (charNode.status === 'correct') {
                      charClass = 'text-sky-600 dark:text-sky-400 font-medium';
                    } else if (charNode.status === 'corrected') {
                      charClass = 'text-emerald-600 dark:text-emerald-400 font-medium';
                    } else if (charNode.status === 'incorrect') {
                      charClass =
                        'text-rose-600 dark:text-rose-400 underline decoration-wavy decoration-rose-500 decoration-2 font-medium bg-rose-50/50 dark:bg-rose-950/40 rounded-xs';
                    }

                    return (
                      <span key={globalCharIndex} className="relative inline-block">
                        {/* Caret Bar */}
                        {isCaretHere && (
                          <span
                            className={`absolute -left-[2px] top-[3px] bottom-[3px] w-[3px] bg-blue-600 dark:bg-blue-500 rounded-sm z-20 ${
                              engineState === 'IDLE' ? 'animate-pulse' : 'opacity-100'
                            }`}
                            data-testid="typing-caret"
                          />
                        )}
                        {isPaceCarHere && (
                          <span
                            className="absolute -left-[2px] top-[3px] bottom-[3px] w-[2px] bg-amber-500/80 rounded-sm z-10 pointer-events-none"
                            data-testid="pace-car-caret"
                            aria-hidden="true"
                          />
                        )}

                        <span className={charClass}>
                          {isSpace ? ' ' : isNewline ? '↵\n' : charNode.char}
                        </span>
                      </span>
                    );
                  })}

                  {/* Caret at end of active line */}
                  {isLineActive && cursorIndex === line.endIndex && (
                    <span
                      className={`inline-block w-[3px] h-6 bg-blue-600 dark:bg-blue-500 rounded-sm ml-0.5 ${
                        engineState === 'IDLE' ? 'animate-pulse' : 'opacity-100'
                      }`}
                      data-testid="typing-caret"
                    />
                  )}
                </div>
              );
            })}
          </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: IN-ARENA BOTTOM CONTROLS */}
      <div className="max-w-4xl mx-auto flex items-center justify-between mt-2 px-1 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          {engineState === 'RUNNING' && (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus:outline-none"
              data-testid="pause-button"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause (Esc)</span>
            </button>
          )}

          {engineState === 'PAUSED' && (
            <button
              type="button"
              onClick={handleResume}
              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline focus:outline-none"
              data-testid="resume-button"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume (Esc)</span>
            </button>
          )}

          {engineState === 'IDLE' && (
            <button
              type="button"
              onClick={triggerCountdown}
              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium hover:underline focus:outline-none"
              data-testid="start-countdown-button"
            >
              <Play className="w-3.5 h-3.5" />
              <span>3s Countdown</span>
            </button>
          )}

          <span>•</span>

          <button
            type="button"
            onClick={requestRestart}
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus:outline-none"
            data-testid="quick-restart-button"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart (F5)</span>
          </button>
        </div>

        <div className="text-[11px] font-mono text-slate-400">
          <span>{cursorIndex} / {characters.length} Chars</span>
        </div>
      </div>

      {/* SECTION 5: INTERACTIVE 3D MECHANICAL KEYBOARD & GHOST GLASS ANATOMICAL HANDS */}
      <div className="mt-2.5">
        <VirtualKeyboard
          activeChar={activeExpectedChar}
          previousChar={previousExpectedChar}
          isCollapsed={!isKeyboardVisible}
          onToggleCollapse={() => setIsKeyboardVisible((prev) => !prev)}
          showHandGuide={isHandGuideVisible}
          onToggleHandGuide={() => setIsHandGuideVisible((prev) => !prev)}
          defaultHandMode="ghost"
          defaultCameraPreset="arena-ergonomic"
          isPaused={isPauseModalOpen || isRestartConfirmOpen || engineState === 'PAUSED'}
          handDockMode="beside"
        />
      </div>

      {/* PAUSE MODAL OVERLAY (§6.1) */}
      {isPauseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          data-testid="pause-modal"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3
              id="pause-modal-title"
              className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-2"
            >
              <Pause className="w-5 h-5 text-amber-500" />
              Test Paused
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Timer is frozen. Keystroke telemetry recording is halted.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs font-mono">
              <div>
                <span className="text-slate-400 block text-[10px]">Elapsed Time</span>
                <span className="text-slate-800 dark:text-slate-200 font-bold">{metrics.elapsedSeconds.toFixed(1)}s</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Current Net WPM</span>
                <span className="text-slate-800 dark:text-slate-200 font-bold">{metrics.netWpm}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleResume}
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                data-testid="modal-resume-button"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Test (Esc / Space)</span>
              </button>

              <button
                type="button"
                onClick={requestRestart}
                className="w-full py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                data-testid="modal-restart-button"
              >
                Restart Test
              </button>

              <button
                type="button"
                onClick={onExit}
                className="w-full py-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs transition-colors"
              >
                Exit to Setup (Ctrl+1)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESTART CONFIRMATION MODAL (>10s Active Run Protection §6.2) */}
      {isRestartConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restart-confirm-modal-title"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          data-testid="restart-confirm-modal"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3
              id="restart-confirm-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2"
            >
              Restart Active Test?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Your active run of {metrics.netWpm} WPM ({activeSeconds.toFixed(0)}s elapsed) will be discarded.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancelRestartConfirm}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Keep Typing (Esc)
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
                data-testid="confirm-restart-button"
              >
                Discard & Restart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TypingTestArena;
