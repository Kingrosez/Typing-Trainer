/**
 * SCR-203: Typing Test Results and Performance Breakdown (Stage 2.5.2 Step 4)
 *
 * Implements the authoritative results screen adhering strictly to:
 * - D4 Results Screen Specification (RESULTS_SCREEN_SPECIFICATION.md)
 * - Decision D-01: Capped telemetry batch (<= 100 unique keys) with canonical key normalization
 * - Decision D-05: Cumulative mistake accounting (Backspace does NOT erase mistakes)
 * - Strict Personal Best eligibility rules (PO-253-07 Option B: 15s Sprint & 60s Standard benchmarks on standard corpora, >=95% accuracy, <=2 pauses & <=60s pause time for 60s only)
 * - Idempotent local persistence via POST /api/v1/sessions
 * - Deterministic weak-key diagnostics with touch-typing reach identification
 * - 1100px stage, Dark/Light mode support, WCAG AA contrast >= 4.5:1
 */

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  Trophy,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sliders,
  ArrowLeft,
  RefreshCw,
  Target,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sessionService } from '@/services/api/sessionService';
import { dashboardService } from '@/services/api/dashboardService';
import { enqueueTypingSessionOutbox } from '@/services/api/outboxService';
import { useShellStore } from '@/store/useShellStore';
import type { SessionCompletionPayload } from '../../typing-engine/types';
import type { ActiveTestConfig } from '../types';
import type { KeyTelemetryDto, TypingSessionSubmissionRequest } from '@/services/api/types';
import {
  extractWeakKeys,
  evaluatePersonalBest,
  calculateXpEarned,
} from '../utils/resultsAnalytics';
import { Stylized3DEmblem, VisualAssetBoundary } from '@/components/visuals';

// ==========================================
// Component Props Interface
// ==========================================

export interface TypingTestResultsProps {
  payload: SessionCompletionPayload;
  config: ActiveTestConfig;
  sessionId?: string;
  consistency?: number | null;
  wpmHistory?: number[];
  pauseCount?: number;
  cumulativePauseSeconds?: number;
  rawIkis?: number[];
  correctedErrors?: number;
  previousBest15sWpm?: number | null;
  previousBest60sWpm?: number | null;
  waitForPriorSubmission?: () => Promise<void>;
  onSubmissionPromise?: (promise: Promise<void>) => void;
  onRetry: () => void;
  onConfigureNew: () => void;
  onReturnToDashboard: () => void;
  onPracticeWeakKeys?: (weakKeys: string[]) => void;
  className?: string;
}

export const TypingTestResults: React.FC<TypingTestResultsProps> = ({
  payload,
  config,
  sessionId: initialSessionId,
  consistency: explicitConsistency,
  wpmHistory = [],
  pauseCount = 0,
  cumulativePauseSeconds = 0,
  rawIkis = [],
  correctedErrors: explicitCorrectedErrors = 0,
  previousBest15sWpm: propPreviousBest15sWpm,
  previousBest60sWpm: propPreviousBest60sWpm,
  waitForPriorSubmission,
  onSubmissionPromise,
  onRetry,
  onConfigureNew,
  onReturnToDashboard,
  onPracticeWeakKeys,
  className = '',
}) => {
  // Stable client UUID for idempotent submission
  const sessionIdRef = useRef<string>(initialSessionId || crypto.randomUUID());
  const sessionId = sessionIdRef.current;

  // Stored Personal Best state per disjoint category (fetched from dashboard if not provided via props)
  const [storedBest15sWpm, setStoredBest15sWpm] = useState<number | null>(
    propPreviousBest15sWpm !== undefined ? propPreviousBest15sWpm : null
  );
  const [storedBest60sWpm, setStoredBest60sWpm] = useState<number | null>(
    propPreviousBest60sWpm !== undefined ? propPreviousBest60sWpm : null
  );

  // Backend Persistence Lifecycle State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isQueuedOffline, setIsQueuedOffline] = useState<boolean>(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [backendXp, setBackendXp] = useState<number | null>(null);

  // Synchronous guard ref to prevent multiple invocations on re-render
  const hasSubmittedRef = useRef<boolean>(false);

  // Focus ref for primary CTA button
  const retryButtonRef = useRef<HTMLButtonElement | null>(null);

  // Pre-evaluate non-baseline eligibility (duration, corpus, accuracy, actual elapsed duration, pause limits)
  const candidateEligibility = useMemo(
    () =>
      evaluatePersonalBest({
        duration: config.duration,
        corpus: config.corpus,
        accuracy: payload.accuracy,
        pauseCount,
        cumulativePauseSeconds,
        durationSeconds: payload.durationSeconds,
        netWpm: payload.netWpm,
        sessionMode: 'TYPING_TEST',
        previousBest15sWpm: null,
        previousBest60sWpm: null,
      }),
    [
      config.duration,
      config.corpus,
      payload.accuracy,
      pauseCount,
      cumulativePauseSeconds,
      payload.durationSeconds,
      payload.netWpm,
    ]
  );

  const needs15sFetch = config.duration === 15 && propPreviousBest15sWpm === undefined;
  const needs60sFetch = config.duration === 60 && propPreviousBest60sWpm === undefined;
  const needsBaselineFetch = candidateEligibility.isEligible && (needs15sFetch || needs60sFetch);

  const [baselineStatus, setBaselineStatus] = useState<'loading' | 'ready' | 'error'>(
    needsBaselineFetch ? 'loading' : 'ready'
  );
  const hasResolvedBaselineRef = useRef<boolean>(!needsBaselineFetch);
  const baselineFetchPromiseRef = useRef<Promise<boolean> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const isBaselineLoading = needsBaselineFetch && baselineStatus === 'loading';
  const isBaselineUnavailable = needsBaselineFetch && baselineStatus === 'error';
  const isBaselineReady = !needsBaselineFetch || baselineStatus === 'ready';

  // Primary Metrics
  const netWpm = payload.netWpm;
  const grossWpm = payload.grossWpm;
  const accuracy = payload.accuracy;
  const totalStrokes = payload.rawCharacters;
  const correctStrokes = payload.correctCharacters;
  const incorrectStrokes = payload.totalErrors; // Cumulative gross mistakes
  const durationSeconds = payload.durationSeconds;
  const uncorrectedErrors = Math.max(0, totalStrokes - correctStrokes - explicitCorrectedErrors);
  const correctedErrors = explicitCorrectedErrors;

  // Consistency metric (REV-15A: population SD divisor N, null if N < 10)
  const consistency = explicitConsistency !== undefined ? explicitConsistency : null;

  // Average Latency (Mean IKI)
  const avgLatencyMs = useMemo(() => {
    if (rawIkis && rawIkis.length > 0) {
      const sum = rawIkis.reduce((acc, v) => acc + v, 0);
      return Math.round(sum / rawIkis.length);
    }
    if (totalStrokes > 0 && durationSeconds > 0) {
      return Math.round((durationSeconds * 1000) / totalStrokes);
    }
    return 0;
  }, [rawIkis, totalStrokes, durationSeconds]);

  // Personal Best Evaluation (strictly separates best15sWpm vs best60sWpm per PO-253-07 Option B)
  const effectiveBest15s = propPreviousBest15sWpm !== undefined ? propPreviousBest15sWpm : storedBest15sWpm;
  const effectiveBest60s = propPreviousBest60sWpm !== undefined ? propPreviousBest60sWpm : storedBest60sWpm;
  const pbResult = useMemo(
    () =>
      evaluatePersonalBest({
        duration: config.duration,
        corpus: config.corpus,
        accuracy,
        pauseCount,
        cumulativePauseSeconds,
        durationSeconds,
        netWpm,
        sessionMode: 'TYPING_TEST',
        previousBest15sWpm: effectiveBest15s,
        previousBest60sWpm: effectiveBest60s,
      }),
    [
      config.duration,
      config.corpus,
      accuracy,
      pauseCount,
      cumulativePauseSeconds,
      durationSeconds,
      netWpm,
      effectiveBest15s,
      effectiveBest60s,
    ]
  );
  const categoryPreviousBest = pbResult.previousBestWpm;
  const isSprintBenchmark = pbResult.benchmarkCategory === 'best15sWpm';

  // Deterministic Client XP Estimate (aligned strictly with backend GamificationService — GAP-09)
  const estimatedXp = useMemo(
    () =>
      calculateXpEarned({
        correctCharacters: correctStrokes,
        durationSeconds,
        accuracy,
      }),
    [correctStrokes, durationSeconds, accuracy]
  );

  const hasAuthoritativeXp = isSubmitted && backendXp !== null;
  const displayXp = hasAuthoritativeXp ? backendXp : estimatedXp;
  const xpStatusLabel = hasAuthoritativeXp ? 'Awarded' : 'Estimated';

  // Weak Key Extraction
  const weakKeys = useMemo(() => extractWeakKeys(payload.keyTelemetry), [payload.keyTelemetry]);

  // Backend Session Submission Trigger (dispatched strictly after pre-submit PB baseline settles)
  const submitSessionOnly = useCallback(async () => {
    if (!isMountedRef.current) {
      return;
    }

    setIsSubmitting(true);
    setIsSubmitted(false);
    setBackendXp(null);
    setSubmissionError(null);

    // Canonical key normalization for telemetry batch
    const telemetryBatch: KeyTelemetryDto[] | undefined = payload.keyTelemetry
      ? payload.keyTelemetry.map((t) => ({
          keyChar: t.keyChar === ' ' ? 'Space' : t.keyChar === '\n' ? 'Enter' : t.keyChar === '\t' ? 'Tab' : t.keyChar,
          opportunities: t.opportunities,
          errors: t.errors,
          totalLatencyMs: t.totalLatencyMs,
        }))
      : undefined;

    const request: TypingSessionSubmissionRequest = {
      sessionId,
      grossWpm,
      netWpm,
      accuracy,
      totalErrors: incorrectStrokes,
      rawCharacters: totalStrokes,
      correctCharacters: correctStrokes,
      durationSeconds,
      passage: payload.passage,
      sessionMode: 'TYPING_TEST',
      testDurationTarget: config.duration,
      corpusType: config.corpus.toUpperCase(),
      pauseCount,
      cumulativePauseSeconds,
      keyTelemetry: payload.telemetryOverflow ? undefined : telemetryBatch,
      telemetryOverflow: payload.telemetryOverflow,
    };

    const submitPromise = sessionService.submitSession(request);
    onSubmissionPromise?.(submitPromise.then(() => undefined, () => undefined));

    try {
      const response = await submitPromise;
      if (!isMountedRef.current) {
        return;
      }
      setIsSubmitted(true);
      setIsQueuedOffline(false);
      if (response && typeof response.xpEarned === 'number') {
        setBackendXp(response.xpEarned);
      }
      void useShellStore.getState().hydrateFromBackend();
    } catch (err: unknown) {
      let queued = false;
      try {
        await enqueueTypingSessionOutbox(sessionId, request);
        await useShellStore.getState().refreshOutboxCount();
        queued = true;
      } catch {
        queued = false;
      }
      if (!isMountedRef.current) {
        return;
      }
      const message = err instanceof Error ? err.message : 'Failed to save session to local backend';
      if (queued) {
        setIsQueuedOffline(true);
      }
      setSubmissionError(message);
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, [
    sessionId,
    grossWpm,
    netWpm,
    accuracy,
    incorrectStrokes,
    totalStrokes,
    correctStrokes,
    durationSeconds,
    payload.passage,
    payload.keyTelemetry,
    payload.telemetryOverflow,
    config.duration,
    config.corpus,
    pauseCount,
    cumulativePauseSeconds,
    onSubmissionPromise,
  ]);

  // Sequence: resolve pre-submission Sprint & Standard PB baselines BEFORE POST /sessions executes
  const ensureBaselineThenSubmit = useCallback(async () => {
    if (needsBaselineFetch && !hasResolvedBaselineRef.current) {
      if (isMountedRef.current) {
        setBaselineStatus('loading');
      }
      if (!baselineFetchPromiseRef.current) {
        baselineFetchPromiseRef.current = (async () => {
          try {
            if (waitForPriorSubmission) {
              await waitForPriorSubmission();
            }
            const summary = await dashboardService.getDashboardSummary();
            if (!summary?.personalBests) {
              if (isMountedRef.current) {
                setBaselineStatus('error');
              }
              return false;
            }
            if (isMountedRef.current) {
              setStoredBest15sWpm(summary.personalBests.best15sWpm ?? null);
              setStoredBest60sWpm(summary.personalBests.best60sWpm ?? null);
              setBaselineStatus('ready');
            }
            hasResolvedBaselineRef.current = true;
            return true;
          } catch {
            if (isMountedRef.current) {
              setBaselineStatus('error');
            }
            return false;
          } finally {
            baselineFetchPromiseRef.current = null;
          }
        })();
      }
      await baselineFetchPromiseRef.current;
    }

    if (!isMountedRef.current) {
      return;
    }

    await submitSessionOnly();
  }, [needsBaselineFetch, waitForPriorSubmission, submitSessionOnly]);

  // Run idempotent baseline-then-submit sequence once on mount
  useEffect(() => {
    isMountedRef.current = true;
    if (!hasSubmittedRef.current) {
      hasSubmittedRef.current = true;
      void ensureBaselineThenSubmit();
    }
    return () => {
      isMountedRef.current = false;
    };
  }, [ensureBaselineThenSubmit]);

  // Focus primary CTA button on mount without scrolling viewport
  useEffect(() => {
    retryButtonRef.current?.focus({ preventScroll: true });
  }, []);

  // Global Keyboard Shortcuts (Enter, F5, Ctrl+R, Ctrl+N, Ctrl+1, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input/textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      // Enter: Trigger Primary CTA (Retry Same Test) when no modifiers pressed
      if (e.key === 'Enter' && !e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        onRetry();
        return;
      }

      // F5 or Ctrl+R: Quick Restart
      if (
        (e.key === 'F5' && !e.altKey) ||
        ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'r')
      ) {
        e.preventDefault();
        onRetry();
        return;
      }

      // Ctrl+N: Configure New Test
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onConfigureNew();
        return;
      }

      // Ctrl+1 or Escape: Return to Dashboard
      if (((e.ctrlKey || e.metaKey) && e.key === '1') || e.key === 'Escape') {
        e.preventDefault();
        onReturnToDashboard();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onRetry, onConfigureNew, onReturnToDashboard]);

  // WPM Progression Curve Points Calculation (SVG)
  const chartPoints = useMemo(() => {
    const history = wpmHistory.length > 0 ? wpmHistory : [netWpm];
    if (history.length === 1) {
      return [0, history[0]!];
    }
    return history;
  }, [wpmHistory, netWpm]);

  const svgWidth = 540;
  const svgHeight = 135;
  const paddingLeft = 35;
  const paddingRight = 15;
  const paddingTop = 10;
  const paddingBottom = 20;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const maxVal = Math.max(...chartPoints, netWpm, 60);
  const maxY = Math.ceil(maxVal / 10) * 10;

  const coords = chartPoints.map((val, idx) => {
    const x = paddingLeft + (idx / (chartPoints.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (val / maxY) * chartHeight;
    return { x, y, val, idx };
  });

  let linePathD = `M ${coords[0]!.x} ${coords[0]!.y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i]!;
    const next = coords[i + 1]!;
    const cpX = (curr.x + next.x) / 2;
    linePathD += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
  }

  const areaPathD = `${linePathD} L ${coords[coords.length - 1]!.x} ${paddingTop + chartHeight} L ${coords[0]!.x} ${paddingTop + chartHeight} Z`;
  const avgY = paddingTop + chartHeight - (netWpm / maxY) * chartHeight;

  return (
    <div
      className={`w-full max-w-[1100px] mx-auto px-4 py-0 animate-in fade-in duration-300 ${className}`}
      data-testid="scr-203-results-scorecard"
    >
      {/* ======================================================== */}
      {/* Header Navigation & Persistence Status                   */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2" data-testid="scorecard-header">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onReturnToDashboard}
            className="text-muted-foreground hover:text-foreground text-xs h-7 px-2.5 flex items-center gap-1.5"
            data-testid="btn-return-dashboard"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Dashboard</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-muted border border-border rounded text-muted-foreground">
              Ctrl+1
            </kbd>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onConfigureNew}
            className="text-xs h-7 px-2.5 flex items-center gap-1.5"
            data-testid="btn-configure-new"
          >
            <Sliders className="w-3.5 h-3.5 text-primary" />
            <span>Configure New</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-muted border border-border rounded text-muted-foreground">
              Ctrl+N
            </kbd>
          </Button>
        </div>

        {/* Database Persistence Status Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
          {isSubmitting && (
            <span
              className="inline-flex items-center gap-1 text-muted-foreground font-medium px-2 py-0.5 rounded-full bg-muted/60 text-[11px]"
              data-testid="sync-status-saving"
            >
              <RefreshCw className="w-3 h-3 animate-spin text-primary" />
              <span>Saving session...</span>
            </span>
          )}
          {isSubmitted && !isSubmitting && (
            <span
              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px]"
              data-testid="sync-status-saved"
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Saved offline</span>
            </span>
          )}
          {submissionError && (
            <div className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px]">
              <AlertCircle className="w-3 h-3" />
              <span>Save failed</span>
              {isQueuedOffline && (
                <span className="text-amber-600 dark:text-amber-400 font-normal" data-testid="sync-status-queued">
                  (Queued locally for auto-sync)
                </span>
              )}
              <button
                onClick={() => void ensureBaselineThenSubmit()}
                className="underline font-semibold ml-1 hover:text-rose-700 dark:hover:text-rose-300"
                data-testid="btn-retry-sync"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 0: Hero Scorecard & Milestone Badges                 */}
      {/* ======================================================== */}
      <div className="bg-card border border-border rounded-xl p-2.5 sm:p-3 shadow-xs mb-2 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        {/* Milestone / Personal Best Banner */}
        <div className="mb-2">
          {isBaselineLoading ? (
            <div
              className="p-2 sm:p-2.5 rounded-lg bg-muted/60 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-muted-foreground"
              data-testid="milestone-pb-loading"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-muted text-primary">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">
                    Verifying {config.duration === 15 ? '15s Sprint' : '60s Standard'} Benchmark Baseline...
                  </h4>
                  <p className="text-[10px] sm:text-[11px]">
                    Loading your prior {config.duration === 15 ? '15s Sprint' : '60s Standard'} record before saving this session.
                  </p>
                </div>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-muted rounded-full font-mono font-bold text-[11px] text-foreground self-start sm:self-auto"
                data-testid="xp-reward-pill"
                aria-label={`${xpStatusLabel} experience points`}
              >
                <Zap className="w-3 h-3 text-primary" />
                <span>{hasAuthoritativeXp ? `+${displayXp} XP Awarded` : `~${displayXp} XP Estimated`}</span>
              </div>
            </div>
          ) : isBaselineUnavailable ? (
            <div
              className="p-2 sm:p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-blue-600 dark:text-blue-400"
              data-testid="milestone-pb-unavailable"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-blue-500/20 text-blue-500">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold">
                    {config.duration === 15
                      ? 'Official 15s Sprint Benchmark Completed'
                      : 'Official 60s Benchmark Completed'}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] opacity-90">
                    Prior personal best baseline unavailable while offline; official record comparison requires backend sync.
                  </p>
                </div>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/20 rounded-full font-mono font-bold text-[11px] self-start sm:self-auto"
                data-testid="xp-reward-pill"
              >
                <Zap className="w-3 h-3 text-blue-500" />
                <span>{hasAuthoritativeXp ? `+${displayXp} XP Awarded` : `~${displayXp} XP Estimated`}</span>
              </div>
            </div>
          ) : pbResult.isNewPersonalBest ? (
            <div
              className="p-2 sm:p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-amber-600 dark:text-amber-400 animate-in zoom-in-95 duration-200"
              data-testid="milestone-new-pb"
            >
              <div className="flex items-center gap-2">
                <VisualAssetBoundary
                  assetName="Personal Best Trophy"
                  fallbackContent={
                    <div className="p-1 rounded-md bg-amber-500/20 text-amber-500">
                      <Trophy className="w-4 h-4 animate-pulse" />
                    </div>
                  }
                >
                  <Stylized3DEmblem variant="trophy-gold" size={30} unlocked />
                </VisualAssetBoundary>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                    <span>
                      {isSprintBenchmark
                        ? 'NEW 15s SPRINT PERSONAL BEST!'
                        : 'NEW ALL-TIME PERSONAL BEST!'}
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  </h3>
                  <p className="text-[10px] sm:text-[11px] opacity-90">
                    {categoryPreviousBest !== null && categoryPreviousBest > 0
                      ? isSprintBenchmark
                        ? `You beat your previous 15s Sprint best of ${categoryPreviousBest.toFixed(1)} WPM with ${accuracy.toFixed(1)}% accuracy.`
                        : `You beat your previous best of ${categoryPreviousBest.toFixed(1)} WPM with ${accuracy.toFixed(1)}% accuracy.`
                      : isSprintBenchmark
                      ? `You set your inaugural official 15s Sprint benchmark record at ${netWpm.toFixed(1)} WPM!`
                      : `You set your inaugural official 60s benchmark record at ${netWpm.toFixed(1)} WPM!`}
                  </p>
                </div>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/20 rounded-full font-mono font-bold text-[11px] self-start sm:self-auto"
                data-testid="xp-reward-pill"
              >
                <Zap className="w-3 h-3 text-amber-500" />
                <span>{hasAuthoritativeXp ? `+${displayXp} XP Awarded` : `~${displayXp} XP Estimated`}</span>
              </div>
            </div>
          ) : pbResult.isEligible ? (
            <div
              className="p-2 sm:p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-blue-600 dark:text-blue-400"
              data-testid="milestone-pb-eligible"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-blue-500/20 text-blue-500">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold">
                    {isSprintBenchmark
                      ? 'Official 15s Sprint Benchmark Completed'
                      : 'Official 60s Benchmark Completed'}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] opacity-90">
                    {categoryPreviousBest !== null
                      ? isSprintBenchmark
                        ? `Sprint benchmark met. Current 15s Sprint record remains ${categoryPreviousBest.toFixed(1)} WPM.`
                        : `Target benchmark met. Current all-time record remains ${categoryPreviousBest.toFixed(1)} WPM.`
                      : 'Benchmark verified and recorded in your permanent performance log.'}
                  </p>
                </div>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/20 rounded-full font-mono font-bold text-[11px] self-start sm:self-auto"
                data-testid="xp-reward-pill"
              >
                <Zap className="w-3 h-3 text-blue-500" />
                <span>{hasAuthoritativeXp ? `+${displayXp} XP Awarded` : `~${displayXp} XP Estimated`}</span>
              </div>
            </div>
          ) : (
            <div
              className="p-2 sm:p-2.5 rounded-lg bg-muted/60 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-muted-foreground"
              data-testid="milestone-practice-session"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md bg-muted text-muted-foreground">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground">Practice Session Completed</h4>
                  <p className="text-[10px] sm:text-[11px]">
                    {pbResult.ineligibilityReason || 'Practice session recorded for training analytics.'}
                  </p>
                </div>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-muted rounded-full font-mono font-bold text-[11px] text-foreground self-start sm:self-auto"
                data-testid="xp-reward-pill"
                aria-label={`${xpStatusLabel} experience points`}
              >
                <Zap className="w-3 h-3 text-primary" />
                <span>{hasAuthoritativeXp ? `+${displayXp} XP Awarded` : `~${displayXp} XP Estimated`}</span>
              </div>
            </div>
          )}
        </div>

        {/* Primary Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-2.5">
          {/* Net WPM (Giant Primary Hero) */}
          <div className="col-span-2 md:col-span-1 p-2 sm:p-2.5 rounded-lg bg-primary/5 border border-primary/20 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider block mb-0.5">
                Net WPM
              </span>
              <div className="flex items-baseline gap-1">
                <span
                  className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-foreground"
                  data-testid="hero-net-wpm"
                >
                  {netWpm.toFixed(1)}
                </span>
                <span className="text-[10px] font-medium text-muted-foreground">WPM</span>
              </div>
            </div>
            {isBaselineReady && pbResult.isEligible && categoryPreviousBest !== null && (
              <div className="mt-0.5 text-[10px] font-medium flex items-center gap-1" data-testid="hero-pb-delta">
                {netWpm >= categoryPreviousBest ? (
                  <span className="text-emerald-500 font-mono">
                    +{Math.max(0, netWpm - categoryPreviousBest).toFixed(1)} vs PB (
                    {isSprintBenchmark ? '15s Sprint' : '60s Standard'})
                  </span>
                ) : (
                  <span className="text-muted-foreground font-mono">
                    -{(categoryPreviousBest - netWpm).toFixed(1)} vs PB ({categoryPreviousBest.toFixed(1)} •{' '}
                    {isSprintBenchmark ? '15s Sprint' : '60s Standard'})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Accuracy % */}
          <div className="p-2 sm:p-2.5 rounded-lg bg-card border border-border flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-0.5">
                Accuracy
              </span>
              <div className="flex items-baseline gap-1">
                <span
                  className="text-2xl sm:text-3xl font-bold font-mono text-emerald-500"
                  data-testid="hero-accuracy"
                >
                  {accuracy.toFixed(1)}
                </span>
                <span className="text-xs font-bold font-mono text-emerald-500">%</span>
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              {accuracy >= 98.0
                ? 'Flawless Precision'
                : accuracy >= 95.0
                ? 'Benchmark Tier'
                : 'Below 95% Gate'}
            </span>
          </div>

          {/* Raw / Gross WPM */}
          <div className="p-2 sm:p-2.5 rounded-lg bg-card border border-border flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-0.5">
                Gross WPM
              </span>
              <div className="flex items-baseline gap-1">
                <span
                  className="text-2xl sm:text-3xl font-bold font-mono text-foreground/80"
                  data-testid="hero-gross-wpm"
                >
                  {grossWpm.toFixed(1)}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">WPM</span>
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Gross stroke cadence
            </span>
          </div>

          {/* Consistency % */}
          <div className="p-2 sm:p-2.5 rounded-lg bg-card border border-border flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-sky-500 dark:text-sky-400 uppercase tracking-wider block mb-0.5">
                Consistency
              </span>
              <div className="flex items-baseline gap-1">
                <span
                  className="text-2xl sm:text-3xl font-bold font-mono text-sky-500 dark:text-sky-400"
                  data-testid="hero-consistency"
                >
                  {consistency !== null ? `${consistency.toFixed(1)}%` : 'N/A'}
                </span>
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              {consistency === null ? 'Requires ≥10 strokes' : 'Cadence regularity'}
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 1: WPM Progression Curve & Keystroke Breakdown       */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-2.5 mb-2">
        {/* Left Column (~60%): Second-by-Second WPM Curve */}
        <div className="lg:col-span-7 bg-card border border-border rounded-xl p-2.5 sm:p-3 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-0.5">
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                Speed & Cadence Progression
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground">
                Second-by-Second
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mb-1.5">
              Real-time Net WPM trajectory calculated over the active test duration.
            </p>
          </div>

          {/* SVG Progression Timeline */}
          <div className="w-full overflow-hidden" data-testid="wpm-progression-chart">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto max-h-[115px]"
              role="img"
              aria-label="WPM Progression Curve"
            >
              <defs>
                <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              <line
                x1={paddingLeft}
                y1={paddingTop}
                x2={svgWidth - paddingRight}
                y2={paddingTop}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <line
                x1={paddingLeft}
                y1={paddingTop + chartHeight / 2}
                x2={svgWidth - paddingRight}
                y2={paddingTop + chartHeight / 2}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <line
                x1={paddingLeft}
                y1={paddingTop + chartHeight}
                x2={svgWidth - paddingRight}
                y2={paddingTop + chartHeight}
                stroke="currentColor"
                className="text-border"
              />

              {/* Y Axis Labels */}
              <text
                x={paddingLeft - 8}
                y={paddingTop + 4}
                textAnchor="end"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                {maxY}
              </text>
              <text
                x={paddingLeft - 8}
                y={paddingTop + chartHeight / 2 + 3}
                textAnchor="end"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                {Math.round(maxY / 2)}
              </text>
              <text
                x={paddingLeft - 8}
                y={paddingTop + chartHeight + 2}
                textAnchor="end"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                0
              </text>

              {/* Average WPM Reference Line */}
              <line
                x1={paddingLeft}
                y1={avgY}
                x2={svgWidth - paddingRight}
                y2={avgY}
                stroke="#64748B"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={svgWidth - paddingRight - 4}
                y={avgY - 4}
                textAnchor="end"
                className="text-[9px] font-mono font-semibold fill-muted-foreground"
              >
                Avg {netWpm.toFixed(0)} WPM
              </text>

              {/* Shaded Area */}
              <path d={areaPathD} fill="url(#wpmGradient)" />

              {/* Smooth Speed Curve Line */}
              <path
                d={linePathD}
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* X Axis Time Labels */}
              <text
                x={paddingLeft}
                y={svgHeight - 6}
                textAnchor="start"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                0s
              </text>
              <text
                x={paddingLeft + chartWidth / 2}
                y={svgHeight - 6}
                textAnchor="middle"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                {Math.round(durationSeconds / 2)}s
              </text>
              <text
                x={svgWidth - paddingRight}
                y={svgHeight - 6}
                textAnchor="end"
                className="text-[10px] font-mono fill-muted-foreground"
              >
                {Math.round(durationSeconds)}s
              </text>
            </svg>
          </div>
        </div>

        {/* Right Column (~40%): Keystroke Breakdown Definition List */}
        <div className="lg:col-span-5 bg-card border border-border rounded-xl p-2.5 sm:p-3 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-foreground mb-0.5">
              Keystroke Breakdown
            </h3>
            <p className="text-[10px] text-muted-foreground mb-1.5">
              Deterministic attempt tallies and error attribution.
            </p>
          </div>

          <dl className="divide-y divide-border text-[11px] font-sans" data-testid="keystroke-breakdown-list">
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Total Strokes (N_total):</dt>
              <dd className="font-mono font-semibold text-foreground" data-testid="stat-total-strokes">
                {totalStrokes}
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Correct Keystrokes (N_correct):</dt>
              <dd className="font-mono font-semibold text-emerald-500" data-testid="stat-correct-strokes">
                {correctStrokes} ({accuracy.toFixed(1)}%)
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Incorrect Strokes (N_incorrect):</dt>
              <dd className="font-mono font-semibold text-rose-500" data-testid="stat-incorrect-strokes">
                {incorrectStrokes}
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Corrected via Backspace:</dt>
              <dd className="font-mono font-semibold text-foreground/80" data-testid="stat-corrected-mistakes">
                {correctedErrors}
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Uncorrected Errors (E_uncorrected):</dt>
              <dd className="font-mono font-semibold text-rose-400" data-testid="stat-uncorrected-errors">
                {uncorrectedErrors}
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Test Duration (t_active):</dt>
              <dd className="font-mono font-semibold text-foreground" data-testid="stat-duration">
                {durationSeconds.toFixed(1)}s
              </dd>
            </div>
            <div className="py-1 flex items-center justify-between">
              <dt className="text-muted-foreground">Average Keystroke Latency:</dt>
              <dd className="font-mono font-semibold text-foreground" data-testid="stat-avg-latency">
                {avgLatencyMs} ms
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 2: Deterministic Weak-Key & Reach Diagnostics        */}
      {/* ======================================================== */}
      <div
        className="bg-card border border-primary/30 rounded-xl p-3 sm:p-3.5 shadow-sm mb-2.5"
        data-testid="weak-keys-diagnostics-section"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-primary/10 text-primary">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                Weak-Key & Reach Diagnostics
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Character-isolated error rates (&gt;5% threshold) mapped to finger mechanics.
              </p>
            </div>
          </div>

          {weakKeys.length > 0 && (
            onPracticeWeakKeys ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPracticeWeakKeys(weakKeys.map((w) => w.keyChar))}
                className="text-xs font-semibold text-primary border-primary/40 hover:bg-primary/10 self-start sm:self-auto h-7 px-2.5"
                data-testid="btn-practice-weak-keys"
              >
                Practice Weak Keys (3m Drill) →
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled
                title="Targeted Skill Drills unlock in Phase 6. Weak-key telemetry is saved to your Dashboard."
                className="text-xs font-medium self-start sm:self-auto h-7 px-2.5 opacity-75 cursor-not-allowed"
                data-testid="btn-practice-weak-keys-disabled"
              >
                Skill Drills (Phase 6)
              </Button>
            )
          )}
        </div>

        {weakKeys.length > 0 ? (
          <div>
            {/* Weak Key Chips */}
            <div className="flex flex-wrap gap-2 mb-2.5" data-testid="weak-key-chips">
              {weakKeys.map((item) => (
                <div
                  key={item.keyChar}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-mono"
                  data-testid={`weak-key-badge-${item.keyChar}`}
                >
                  <span className="font-bold text-xs bg-rose-500/20 px-1.5 py-0.5 rounded">
                    {item.keyChar === ' ' ? 'Space' : item.keyChar}
                  </span>
                  <span>{item.accuracy.toFixed(0)}% acc</span>
                  <span className="opacity-75">
                    ({item.errors} err / {item.opportunities} opp)
                  </span>
                </div>
              ))}
            </div>

            {/* Diagnostic Reach Explanation */}
            <div className="p-2.5 rounded-lg bg-muted/60 border border-border text-[11px] text-foreground/90 leading-relaxed">
              <p>
                <span className="font-semibold text-foreground">Diagnosis: </span>
                {weakKeys.length === 1 ? (
                  <>
                    Accuracy dropped on key{' '}
                    <strong className="text-foreground">
                      &apos;{weakKeys[0]!.keyChar === ' ' ? 'Space' : weakKeys[0]!.keyChar}&apos;
                    </strong>{' '}
                    ({weakKeys[0]!.reach?.description || 'standard reach'}), causing {weakKeys[0]!.errors} error
                    {weakKeys[0]!.errors > 1 ? 's' : ''}. Focusing on stable finger placement will improve your accuracy.
                  </>
                ) : (
                  <>
                    Most errors occurred on keys{' '}
                    {weakKeys.slice(0, 3).map((w, i) => (
                      <strong key={w.keyChar} className="text-foreground">
                        {i > 0 ? ', ' : ''}&apos;{w.keyChar === ' ' ? 'Space' : w.keyChar}&apos;
                      </strong>
                    ))}{' '}
                    ({weakKeys.slice(0, 3).map((w) => w.reach?.description || 'reach').join(', ')}). Targeting these
                    specific reach patterns will stabilize your cadence above {Math.round(netWpm)} WPM.
                  </>
                )}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm flex items-center gap-2"
            data-testid="no-weak-keys-banner"
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>
              Clean rhythm! No frequent keystroke errors detected in this session (all keys maintained ≥95% accuracy).
            </span>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ROW 3: Action Controls & Primary CTA                     */}
      {/* ======================================================== */}
      <div
        className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 pb-1"
        data-testid="results-action-controls"
      >
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Primary CTA: Retry Same Test */}
          <Button
            ref={retryButtonRef}
            onClick={onRetry}
            size="default"
            className="w-full sm:w-auto px-6 py-2 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center justify-center gap-2 h-9"
            data-testid="btn-retry-same-test"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry Same Test</span>
            <kbd className="px-1.5 py-0.5 text-xs font-mono bg-primary-foreground/20 text-primary-foreground rounded">
              Enter
            </kbd>
          </Button>

          {/* Secondary Action: Practice Weak Keys */}
          {weakKeys.length > 0 && (
            onPracticeWeakKeys ? (
              <Button
                variant="outline"
                size="default"
                onClick={() => onPracticeWeakKeys(weakKeys.map((w) => w.keyChar))}
                className="w-full sm:w-auto text-xs font-semibold flex items-center justify-center gap-2 border-primary/40 text-primary hover:bg-primary/10 h-9 px-4"
                data-testid="btn-practice-weak-keys-cta"
              >
                <Target className="w-4 h-4" />
                <span>Practice Weak Keys</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="default"
                disabled
                title="Targeted weak-key drills unlock in Phase 6 — weak keys recorded for Dashboard"
                className="w-full sm:w-auto text-xs font-medium flex items-center justify-center gap-2 h-9 px-4 opacity-75 cursor-not-allowed"
                data-testid="btn-practice-weak-keys-cta"
              >
                <Target className="w-4 h-4" />
                <span>Skill Drills Coming Phase 6</span>
              </Button>
            )
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end text-xs text-muted-foreground">
          <Button
            variant="ghost"
            size="sm"
            onClick={onConfigureNew}
            className="text-muted-foreground hover:text-foreground text-xs h-8 px-2"
          >
            Configure New Test
          </Button>
          <span>•</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onReturnToDashboard}
            className="text-muted-foreground hover:text-foreground text-xs h-8 px-2"
          >
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TypingTestResults;
