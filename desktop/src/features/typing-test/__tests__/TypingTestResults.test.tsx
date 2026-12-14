import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { TypingTestResults, type TypingTestResultsProps } from '../components/TypingTestResults';
import { sessionService } from '@/services/api/sessionService';
import { dashboardService } from '@/services/api/dashboardService';
import type { DashboardSummaryResponse } from '@/services/api/dashboardTypes';
import type { SessionCompletionPayload } from '../../typing-engine/types';
import type { ActiveTestConfig } from '../types';

// Mock sessionService and dashboardService
vi.mock('@/services/api/sessionService', () => ({
  sessionService: {
    submitSession: vi.fn(),
  },
}));

vi.mock('@/services/api/dashboardService', () => ({
  dashboardService: {
    getDashboardSummary: vi.fn(),
  },
}));

describe('SCR-203: TypingTestResults Scorecard (Stage 2.5.2 Step 4)', () => {
  const baseConfig: ActiveTestConfig = {
    duration: 60,
    durationPreset: 60,
    corpus: 'common',
    difficulty: 'intermediate',
    punctuation: false,
    numbers: false,
    capitalization: false,
    paceCar: false,
    passage: 'The quick brown fox jumps over the lazy dog repeatedly for sixty seconds.',
    isOfficialBenchmark: true,
  };

  const basePayload: SessionCompletionPayload = {
    grossWpm: 76.5,
    netWpm: 72.4,
    accuracy: 98.4,
    totalErrors: 6,
    rawCharacters: 360,
    correctCharacters: 354,
    durationSeconds: 60.0,
    passage: baseConfig.passage,
    sessionMode: 'typing-test',
    isOfficialBenchmark: true,
    testDurationTarget: 60,
    keyTelemetry: [
      { keyChar: 'r', opportunities: 20, errors: 2, totalLatencyMs: 3000 },
      { keyChar: 't', opportunities: 25, errors: 2, totalLatencyMs: 3800 },
      { keyChar: 'p', opportunities: 10, errors: 1, totalLatencyMs: 1800 },
      { keyChar: 'e', opportunities: 40, errors: 0, totalLatencyMs: 5000 },
    ],
    telemetryOverflow: false,
  };

  const defaultProps = {
    payload: basePayload,
    config: baseConfig,
    consistency: 86.2,
    wpmHistory: [60, 68, 72, 75, 71, 74, 72.4],
    pauseCount: 1,
    cumulativePauseSeconds: 2.5,
    rawIkis: [160, 165, 170, 155, 180, 166],
    correctedErrors: 5,
    previousBest60sWpm: 68.0,
    onRetry: vi.fn(),
    onConfigureNew: vi.fn(),
    onReturnToDashboard: vi.fn(),
    onPracticeWeakKeys: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(sessionService.submitSession).mockResolvedValue({
      id: 'session-uuid-123',
      grossWpm: 76.5,
      netWpm: 72.4,
      accuracy: 98.4,
      totalErrors: 6,
      rawCharacters: 360,
      correctCharacters: 354,
      durationSeconds: 60.0,
      passage: baseConfig.passage,
      completedAt: '2026-11-24T12:00:00Z',
      sessionMode: 'TYPING_TEST',
      xpEarned: 129,
      isOfficialBenchmark: true,
    });
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValue({
      personalBests: {
        best60sWpm: 68.0,
        best15sWpm: null,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    } as unknown as DashboardSummaryResponse);
  });

  const renderScorecard = async (customProps?: Partial<TypingTestResultsProps>) => {
    const props = { ...defaultProps, ...customProps };
    const rendered = render(<TypingTestResults {...props} />);
    await waitFor(() => {
      expect(screen.getByTestId('scr-203-results-scorecard')).toBeInTheDocument();
    });
    return rendered;
  };

  // ==========================================
  // 1. Core Metrics Rendering
  // ==========================================
  it('renders primary hero metrics: Net WPM, Accuracy, Gross WPM, and Consistency', async () => {
    await renderScorecard();

    expect(screen.getByTestId('hero-net-wpm')).toHaveTextContent('72.4');
    expect(screen.getByTestId('hero-accuracy')).toHaveTextContent('98.4');
    expect(screen.getByTestId('hero-gross-wpm')).toHaveTextContent('76.5');
    expect(screen.getByTestId('hero-consistency')).toHaveTextContent('86.2%');
  });

  it('renders "N/A" for consistency when N < 10 samples (null consistency)', async () => {
    await renderScorecard({ consistency: null });

    expect(screen.getByTestId('hero-consistency')).toHaveTextContent('N/A');
    expect(screen.getByText(/Requires ≥10 strokes/i)).toBeInTheDocument();
  });

  it('renders "0.0%" for consistency when population SD yields 0.0%', async () => {
    await renderScorecard({ consistency: 0.0 });

    expect(screen.getByTestId('hero-consistency')).toHaveTextContent('0.0%');
  });

  // ==========================================
  // 2. Personal Best Eligibility & Milestone Badges
  // ==========================================
  it('awards "NEW ALL-TIME PERSONAL BEST!" when 60s benchmark beats previous best', async () => {
    await renderScorecard({ previousBest60sWpm: 68.0 });

    expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
    expect(screen.getByText(/NEW ALL-TIME PERSONAL BEST!/i)).toBeInTheDocument();
    expect(screen.getByText(/You beat your previous best of 68.0 WPM with 98.4% accuracy/i)).toBeInTheDocument();
    expect(screen.getByText(/vs PB/i)).toBeInTheDocument();
  });

  it('awards "NEW ALL-TIME PERSONAL BEST!" for inaugural benchmark when no previous record exists', async () => {
    await renderScorecard({ previousBest60sWpm: null });

    expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
    expect(screen.getByText(/You set your inaugural official 60s benchmark record at 72.4 WPM!/i)).toBeInTheDocument();
  });

  it('shows "Official 60s Benchmark Completed" when 60s test is eligible but does not beat PB', async () => {
    await renderScorecard({ previousBest60sWpm: 80.0 });

    expect(screen.getByTestId('milestone-pb-eligible')).toBeInTheDocument();
    expect(screen.getByText(/Official 60s Benchmark Completed/i)).toBeInTheDocument();
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();
  });

  it('awards "NEW 15s SPRINT PERSONAL BEST!" for qualifying 15s Sprint even with >2 pauses and >60s paused, comparing strictly against best15sWpm', async () => {
    const sprintConfig = { ...baseConfig, duration: 15, durationPreset: 15 as const };
    const sprintPayload = { ...basePayload, netWpm: 88.5, accuracy: 95.0, durationSeconds: 15.0, testDurationTarget: 15 };

    // 1. Inaugural 15s Sprint with 4 pauses and 75.0s cumulative pause (high 60s PB of 99.0 must NOT block 15s PB!)
    await renderScorecard({
      config: sprintConfig,
      payload: sprintPayload,
      pauseCount: 4,
      cumulativePauseSeconds: 75.0,
      previousBest15sWpm: null,
      previousBest60sWpm: 99.0,
    });

    expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
    expect(screen.getByText(/NEW 15s SPRINT PERSONAL BEST!/i)).toBeInTheDocument();
    expect(screen.getByText(/You set your inaugural official 15s Sprint benchmark record at 88\.5 WPM!/i)).toBeInTheDocument();
    expect(screen.queryByTestId('hero-pb-delta')).not.toBeInTheDocument();
  });

  it('beats prior best15sWpm cleanly while ignoring best60sWpm, and displays Official 15s Sprint Benchmark Completed when un-beaten', async () => {
    const sprintConfig = { ...baseConfig, duration: 15, durationPreset: 15 as const };
    const sprintPayload = { ...basePayload, netWpm: 88.5, accuracy: 96.0, durationSeconds: 15.0, testDurationTarget: 15 };

    // Fetches best15sWpm=84.0 & best60sWpm=110.0 from dashboard -> compares strictly against 84.0!
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValueOnce({
      personalBests: {
        best15sWpm: 84.0,
        best60sWpm: 110.0,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    } as unknown as DashboardSummaryResponse);

    const { unmount } = await renderScorecard({
      config: sprintConfig,
      payload: sprintPayload,
      pauseCount: 3,
      cumulativePauseSeconds: 65.0,
      previousBest15sWpm: undefined,
      previousBest60sWpm: undefined,
    });

    await waitFor(() => {
      expect(screen.getByText(/You beat your previous 15s Sprint best of 84\.0 WPM with 96\.0% accuracy\./i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/\+4\.5 vs PB \(15s Sprint\)/i);

    unmount();

    // When 15s Sprint qualifies (>=95%, standard corpus) but does not beat best15sWpm (92.0)
    await renderScorecard({
      config: sprintConfig,
      payload: sprintPayload,
      pauseCount: 5,
      cumulativePauseSeconds: 90.0,
      previousBest15sWpm: 92.0,
      previousBest60sWpm: 50.0,
    });

    expect(screen.getByTestId('milestone-pb-eligible')).toBeInTheDocument();
    expect(screen.getByText(/Official 15s Sprint Benchmark Completed/i)).toBeInTheDocument();
    expect(screen.getByText(/Current 15s Sprint record remains 92\.0 WPM\./i)).toBeInTheDocument();
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/-3\.5 vs PB \(92\.0 • 15s Sprint\)/i);
  });

  it('marks 15s Sprint with accuracy < 95.0% ineligible for Personal Best', async () => {
    const sprintConfig = { ...baseConfig, duration: 15, durationPreset: 15 as const };
    const lowAccSprintPayload = { ...basePayload, accuracy: 94.9, durationSeconds: 15.0, testDurationTarget: 15 };

    await renderScorecard({ config: sprintConfig, payload: lowAccSprintPayload, previousBest15sWpm: 70.0 });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Accuracy below 95\.0% threshold/i)).toBeInTheDocument();
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();
    expect(screen.queryByTestId('hero-pb-delta')).not.toBeInTheDocument();
  });

  it('marks Custom text corpus strictly ineligible for Personal Best', async () => {
    const customConfig = { ...baseConfig, corpus: 'custom' as const };
    await renderScorecard({ config: customConfig });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Custom text \(ineligible for official records\)/i)).toBeInTheDocument();
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();
  });

  it('marks Code corpus strictly ineligible for Personal Best across 60s and 15s', async () => {
    const codeConfig = { ...baseConfig, corpus: 'code' as const };
    const { unmount } = await renderScorecard({ config: codeConfig });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Code syntax mode \(ineligible for official records\)/i)).toBeInTheDocument();
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();

    unmount();

    const sprintCodeConfig = { ...baseConfig, duration: 15, durationPreset: 15 as const, corpus: 'code' as const };
    const sprintPayload = { ...basePayload, durationSeconds: 15.0, testDurationTarget: 15 };
    await renderScorecard({ config: sprintCodeConfig, payload: sprintPayload });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Code syntax mode \(ineligible for official records\)/i)).toBeInTheDocument();
  });

  it('marks accuracy < 95.0% strictly ineligible for Personal Best', async () => {
    const lowAccPayload = { ...basePayload, accuracy: 94.8 };
    await renderScorecard({ payload: lowAccPayload });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Accuracy below 95.0% threshold/i)).toBeInTheDocument();
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();
  });

  it('marks 60s sessions exceeding pause limits (>2 pauses or >60s pause time) ineligible, while accepting exact boundary (2 pauses, 60.0s)', async () => {
    const { unmount } = await renderScorecard({ pauseCount: 3 });

    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Exceeded pause allowance \(>2 pauses\)/i)).toBeInTheDocument();
    unmount();

    const { unmount: unmount2 } = await renderScorecard({ pauseCount: 2, cumulativePauseSeconds: 60.1 });
    expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    expect(screen.getByText(/Exceeded pause duration \(>60s paused\)/i)).toBeInTheDocument();
    unmount2();

    // Boundary pass: 95.0% accuracy, 2 pauses, 60.0s paused
    const boundaryPayload = { ...basePayload, accuracy: 95.0 };
    await renderScorecard({
      payload: boundaryPayload,
      pauseCount: 2,
      cumulativePauseSeconds: 60.0,
      previousBest60sWpm: 68.0,
    });
    expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
  });

  it('OBS-REV02-01: resolves pre-submit Sprint and Standard baselines strictly BEFORE POST /sessions so concurrent submission cannot self-shadow first or improved PBs', async () => {
    const sprintConfig = { ...baseConfig, duration: 15, durationPreset: 15 as const };
    const sprintPayload = { ...basePayload, netWpm: 88.5, accuracy: 96.0, durationSeconds: 15.0, testDurationTarget: 15 };

    // Stateful simulated backend DB: if POST /sessions ran BEFORE GET /dashboard/summary,
    // dashboard would read back the just-submitted WPM (88.5 or 72.4) and falsely reject the new PB!
    let dbBest15s: number | null = null;
    let dbBest60s: number | null = null;
    const callOrder: string[] = [];

    let resolveDeferredDashboard!: (val: DashboardSummaryResponse) => void;
    vi.mocked(dashboardService.getDashboardSummary).mockImplementation(() => {
      callOrder.push('getDashboardSummary');
      return new Promise((resolve) => {
        resolveDeferredDashboard = resolve;
      });
    });
    vi.mocked(sessionService.submitSession).mockImplementation(async (req) => {
      callOrder.push(`submitSession:${req.testDurationTarget}:${req.netWpm}`);
      if (req.testDurationTarget === 15 && (dbBest15s === null || req.netWpm > dbBest15s)) {
        dbBest15s = req.netWpm;
      }
      if (req.testDurationTarget === 60 && (dbBest60s === null || req.netWpm > dbBest60s)) {
        dbBest60s = req.netWpm;
      }
      return {
        id: req.sessionId,
        grossWpm: req.grossWpm,
        netWpm: req.netWpm,
        accuracy: req.accuracy,
        totalErrors: req.totalErrors,
        rawCharacters: req.rawCharacters,
        correctCharacters: req.correctCharacters,
        durationSeconds: req.durationSeconds,
        passage: req.passage ?? '',
        completedAt: '2026-11-27T17:00:00Z',
        sessionMode: 'TYPING_TEST',
        xpEarned: 45,
        isOfficialBenchmark: true,
      };
    });

    // 1. First Sprint PB (dbBest15s starts null, even with high 60s baseline = 110.0)
    dbBest60s = 110.0;
    const r1 = render(
      <TypingTestResults
        {...defaultProps}
        config={sprintConfig}
        payload={sprintPayload}
        previousBest15sWpm={undefined}
        previousBest60sWpm={undefined}
      />
    );
    expect(screen.getByTestId('milestone-pb-loading')).toBeInTheDocument();
    expect(sessionService.submitSession).not.toHaveBeenCalled();

    resolveDeferredDashboard({
      personalBests: { best15sWpm: dbBest15s, best60sWpm: dbBest60s, bestDevModeWpm: null, longestSessionSeconds: null },
    } as unknown as DashboardSummaryResponse);

    await waitFor(() => {
      expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
      expect(sessionService.submitSession).toHaveBeenCalledTimes(1);
    });
    expect(callOrder).toEqual(['getDashboardSummary', 'submitSession:15:88.5']);
    expect(screen.getByText(/You set your inaugural official 15s Sprint benchmark record at 88\.5 WPM!/i)).toBeInTheDocument();
    r1.unmount();

    // 2. Subsequent Sprint PB improvement (dbBest15s = 88.5 -> new 93.2 WPM must compare against 88.5, not 93.2!)
    callOrder.length = 0;
    const r2 = render(
      <TypingTestResults
        {...defaultProps}
        config={sprintConfig}
        payload={{ ...sprintPayload, netWpm: 93.2 }}
        previousBest15sWpm={undefined}
        previousBest60sWpm={undefined}
      />
    );
    expect(screen.getByTestId('milestone-pb-loading')).toBeInTheDocument();
    expect(sessionService.submitSession).toHaveBeenCalledTimes(1);
    expect(callOrder).toEqual(['getDashboardSummary']);
    resolveDeferredDashboard({
      personalBests: { best15sWpm: dbBest15s, best60sWpm: dbBest60s, bestDevModeWpm: null, longestSessionSeconds: null },
    } as unknown as DashboardSummaryResponse);

    await waitFor(() => {
      expect(screen.getByText(/You beat your previous 15s Sprint best of 88\.5 WPM with 96\.0% accuracy\./i)).toBeInTheDocument();
      expect(sessionService.submitSession).toHaveBeenCalledTimes(2);
    });
    expect(callOrder).toEqual(['getDashboardSummary', 'submitSession:15:93.2']);
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/\+4\.7 vs PB \(15s Sprint\)/i);
    r2.unmount();

    // 3. First Standard PB (reset dbBest60s to null while dbBest15s = 93.2 remains isolated)
    dbBest60s = null;
    callOrder.length = 0;
    const r3 = render(
      <TypingTestResults
        {...defaultProps}
        config={baseConfig}
        payload={basePayload}
        previousBest15sWpm={undefined}
        previousBest60sWpm={undefined}
      />
    );
    expect(screen.getByTestId('milestone-pb-loading')).toBeInTheDocument();
    expect(sessionService.submitSession).toHaveBeenCalledTimes(2);
    expect(callOrder).toEqual(['getDashboardSummary']);
    resolveDeferredDashboard({
      personalBests: { best15sWpm: dbBest15s, best60sWpm: dbBest60s, bestDevModeWpm: null, longestSessionSeconds: null },
    } as unknown as DashboardSummaryResponse);

    await waitFor(() => {
      expect(screen.getByText(/You set your inaugural official 60s benchmark record at 72\.4 WPM!/i)).toBeInTheDocument();
      expect(sessionService.submitSession).toHaveBeenCalledTimes(3);
    });
    expect(callOrder).toEqual(['getDashboardSummary', 'submitSession:60:72.4']);
    r3.unmount();

    // 4. Subsequent Standard PB improvement (dbBest60s = 72.4 -> new 79.1 WPM must compare against 72.4, not 79.1!)
    callOrder.length = 0;
    render(
      <TypingTestResults
        {...defaultProps}
        config={baseConfig}
        payload={{ ...basePayload, netWpm: 79.1 }}
        previousBest15sWpm={undefined}
        previousBest60sWpm={undefined}
      />
    );
    expect(screen.getByTestId('milestone-pb-loading')).toBeInTheDocument();
    expect(sessionService.submitSession).toHaveBeenCalledTimes(3);
    expect(callOrder).toEqual(['getDashboardSummary']);
    resolveDeferredDashboard({
      personalBests: { best15sWpm: dbBest15s, best60sWpm: dbBest60s, bestDevModeWpm: null, longestSessionSeconds: null },
    } as unknown as DashboardSummaryResponse);

    await waitFor(() => {
      expect(screen.getByText(/You beat your previous best of 72\.4 WPM with 98\.4% accuracy\./i)).toBeInTheDocument();
      expect(sessionService.submitSession).toHaveBeenCalledTimes(4);
    });
    expect(callOrder).toEqual(['getDashboardSummary', 'submitSession:60:79.1']);
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/\+6\.7 vs PB \(60s Standard\)/i);
  });

  it('OBS-REV02-01 & OBS-REV02-03: keeps offline baseline failures non-misleading and rejects insufficient actual elapsed duration', async () => {
    // 1. Dashboard fetch fails offline -> shows neutral baseline-unavailable message (never false inaugural PB)
    vi.mocked(dashboardService.getDashboardSummary).mockRejectedValueOnce(new Error('Offline'));
    const { unmount } = render(
      <TypingTestResults
        {...defaultProps}
        previousBest15sWpm={undefined}
        previousBest60sWpm={undefined}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('milestone-pb-unavailable')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('milestone-new-pb')).not.toBeInTheDocument();
    expect(screen.queryByTestId('hero-pb-delta')).not.toBeInTheDocument();
    unmount();

    // 2. Insufficient actual duration on 15s Sprint (13.9s < 14.0s) and 60s Standard (58.9s < 59.0s) -> ineligible
    const shortSprint = render(
      <TypingTestResults
        {...defaultProps}
        config={{ ...baseConfig, duration: 15, durationPreset: 15 as const }}
        payload={{ ...basePayload, durationSeconds: 13.9, testDurationTarget: 15 }}
        previousBest15sWpm={null}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    });
    expect(screen.getByText(/Incomplete test duration/i)).toBeInTheDocument();
    shortSprint.unmount();

    const shortStandard = render(
      <TypingTestResults
        {...defaultProps}
        config={baseConfig}
        payload={{ ...basePayload, durationSeconds: 58.9, testDurationTarget: 60 }}
        previousBest60sWpm={null}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('milestone-practice-session')).toBeInTheDocument();
    });
    expect(screen.getByText(/Incomplete test duration/i)).toBeInTheDocument();
    shortStandard.unmount();

    // 3. Valid boundary actual duration (14.0s Sprint, 59.0s Standard) -> eligible
    await renderScorecard({
      config: { ...baseConfig, duration: 15, durationPreset: 15 as const },
      payload: { ...basePayload, durationSeconds: 14.0, testDurationTarget: 15 },
      previousBest15sWpm: null,
    });
    expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
  });

  // ==========================================
  // 3. Progression Timeline & Keystroke Breakdown
  // ==========================================
  it('renders SVG progression curve and detailed keystroke statistics', async () => {
    await renderScorecard();

    // WPM Progression Chart
    expect(screen.getByTestId('wpm-progression-chart')).toBeInTheDocument();
    expect(screen.getByText(/Speed & Cadence Progression/i)).toBeInTheDocument();
    expect(screen.getByText(/Avg 72 WPM/i)).toBeInTheDocument();

    // Keystroke breakdown
    expect(screen.getByTestId('stat-total-strokes')).toHaveTextContent('360');
    expect(screen.getByTestId('stat-correct-strokes')).toHaveTextContent('354 (98.4%)');
    expect(screen.getByTestId('stat-incorrect-strokes')).toHaveTextContent('6');
    expect(screen.getByTestId('stat-corrected-mistakes')).toHaveTextContent('5');
    expect(screen.getByTestId('stat-duration')).toHaveTextContent('60.0s');
    expect(screen.getByTestId('stat-avg-latency')).toHaveTextContent('166 ms');
  });

  // ==========================================
  // 4. Deterministic Weak-Key & Reach Diagnostics
  // ==========================================
  it('identifies weak keys with error rate > 5% and displays reach diagnosis', async () => {
    await renderScorecard();

    expect(screen.getByTestId('weak-keys-diagnostics-section')).toBeInTheDocument();
    expect(screen.getByTestId('weak-key-badge-r')).toBeInTheDocument();
    expect(screen.getByTestId('weak-key-badge-t')).toBeInTheDocument();
    expect(screen.getByTestId('weak-key-badge-p')).toBeInTheDocument();

    // Key 'e' had 0 errors so must not appear as weak key
    expect(screen.queryByTestId('weak-key-badge-e')).not.toBeInTheDocument();

    // Reach explanation text
    expect(screen.getByText(/Diagnosis:/i)).toBeInTheDocument();
    expect(screen.getByTestId('btn-practice-weak-keys')).toBeInTheDocument();
  });

  it('renders clean rhythm banner when no weak keys exceed 5% error rate', async () => {
    const cleanPayload: SessionCompletionPayload = {
      ...basePayload,
      keyTelemetry: [
        { keyChar: 'a', opportunities: 30, errors: 1, totalLatencyMs: 3000 }, // 3.3% error rate <= 5%
        { keyChar: 'b', opportunities: 40, errors: 0, totalLatencyMs: 4000 },
      ],
    };

    await renderScorecard({ payload: cleanPayload });

    expect(screen.getByTestId('no-weak-keys-banner')).toBeInTheDocument();
    expect(screen.getByText(/Clean rhythm! No frequent keystroke errors detected/i)).toBeInTheDocument();
  });

  // ==========================================
  // 5. Backend Persistence, XP Authority & Idempotency (GAP-09 / GAP-07)
  // ==========================================
  it('displays Estimated XP prior to backend confirmation and switches to Awarded after sync', async () => {
    let resolveSubmit!: (val: Awaited<ReturnType<typeof sessionService.submitSession>>) => void;
    vi.mocked(sessionService.submitSession).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );

    render(<TypingTestResults {...defaultProps} />);

    // Before HTTP 201 returns: client preview shows ~29 XP Estimated (never "Awarded")
    const pill = screen.getByTestId('xp-reward-pill');
    expect(pill).toHaveTextContent(/~29 XP Estimated/i);
    expect(pill).not.toHaveTextContent(/Awarded/i);

    resolveSubmit({
      id: 'session-uuid-123',
      grossWpm: 76.5,
      netWpm: 72.4,
      accuracy: 98.4,
      totalErrors: 6,
      rawCharacters: 360,
      correctCharacters: 354,
      durationSeconds: 60.0,
      passage: baseConfig.passage,
      completedAt: '2026-11-24T12:00:00Z',
      sessionMode: 'TYPING_TEST',
      xpEarned: 129,
      isOfficialBenchmark: true,
    });

    await waitFor(() => {
      expect(screen.getByTestId('xp-reward-pill')).toHaveTextContent(/\+129 XP Awarded/i);
    });
  });

  it('keeps XP labeled Estimated (never Awarded) when backend save fails', async () => {
    vi.mocked(sessionService.submitSession).mockRejectedValueOnce(new Error('Offline'));

    render(<TypingTestResults {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/Save failed/i)).toBeInTheDocument();
    });

    const pill = screen.getByTestId('xp-reward-pill');
    expect(pill).toHaveTextContent(/~29 XP Estimated/i);
    expect(pill).not.toHaveTextContent(/Awarded/i);
  });

  it('renders disabled informational Skill Drills CTA when weak-key drill route is unavailable (GAP-07)', async () => {
    await renderScorecard({ onPracticeWeakKeys: undefined });

    const cta = screen.getByTestId('btn-practice-weak-keys-cta');
    expect(cta).toBeDisabled();
    expect(cta).toHaveTextContent(/Skill Drills Coming Phase 6/i);
    expect(screen.getByTestId('btn-practice-weak-keys-disabled')).toBeDisabled();
  });

  it('submits session to local backend on mount and displays "Saved offline" badge', async () => {
    await renderScorecard();

    await waitFor(() => {
      expect(sessionService.submitSession).toHaveBeenCalledTimes(1);
    });

    const callArg = vi.mocked(sessionService.submitSession).mock.calls[0]![0];
    expect(callArg.netWpm).toBe(72.4);
    expect(callArg.grossWpm).toBe(76.5);
    expect(callArg.accuracy).toBe(98.4);
    expect(callArg.sessionMode).toBe('TYPING_TEST');
    expect(callArg.testDurationTarget).toBe(60);
    expect(callArg.corpusType).toBe('COMMON');

    await waitFor(() => {
      expect(screen.getByTestId('sync-status-saved')).toBeInTheDocument();
      expect(screen.getByText(/Saved offline/i)).toBeInTheDocument();
    });
  });

  it('handles backend submission failure and allows retrying sync with same sessionId', async () => {
    vi.mocked(sessionService.submitSession)
      .mockRejectedValueOnce(new Error('Connection refused'))
      .mockResolvedValueOnce({
        id: 'session-uuid-123',
        grossWpm: 76.5,
        netWpm: 72.4,
        accuracy: 98.4,
        totalErrors: 6,
        rawCharacters: 360,
        correctCharacters: 354,
        durationSeconds: 60.0,
        passage: baseConfig.passage,
        completedAt: '2026-11-24T12:00:00Z',
        sessionMode: 'TYPING_TEST',
        xpEarned: 129,
        isOfficialBenchmark: true,
      });

    render(<TypingTestResults {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/Save failed/i)).toBeInTheDocument();
    });

    const retryBtn = screen.getByTestId('btn-retry-sync');
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(sessionService.submitSession).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('sync-status-saved')).toBeInTheDocument();
    });

    // Verify session ID remained identical across retries
    const call1Id = vi.mocked(sessionService.submitSession).mock.calls[0]![0].sessionId;
    const call2Id = vi.mocked(sessionService.submitSession).mock.calls[1]![0].sessionId;
    expect(call1Id).toBe(call2Id);
  });

  // ==========================================
  // 6. Action Controls & Keyboard Navigation
  // ==========================================
  it('autofocuses "Retry Same Test" button on mount and triggers onRetry on click', async () => {
    await renderScorecard();

    const retryBtn = screen.getByTestId('btn-retry-same-test');
    expect(retryBtn).toHaveFocus();

    fireEvent.click(retryBtn);
    expect(defaultProps.onRetry).toHaveBeenCalledTimes(1);
  });

  it('triggers onRetry when Enter key is pressed', async () => {
    await renderScorecard();

    fireEvent.keyDown(window, { key: 'Enter' });
    expect(defaultProps.onRetry).toHaveBeenCalledTimes(1);
  });

  it('triggers onRetry when F5 or Ctrl+R is pressed', async () => {
    await renderScorecard();

    fireEvent.keyDown(window, { key: 'F5' });
    expect(defaultProps.onRetry).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'r', ctrlKey: true });
    expect(defaultProps.onRetry).toHaveBeenCalledTimes(2);
  });

  it('triggers onConfigureNew when Ctrl+N is pressed or button is clicked', async () => {
    await renderScorecard();

    fireEvent.keyDown(window, { key: 'n', ctrlKey: true });
    expect(defaultProps.onConfigureNew).toHaveBeenCalledTimes(1);

    const configBtn = screen.getByTestId('btn-configure-new');
    fireEvent.click(configBtn);
    expect(defaultProps.onConfigureNew).toHaveBeenCalledTimes(2);
  });

  it('triggers onReturnToDashboard when Ctrl+1 or Escape is pressed or button is clicked', async () => {
    await renderScorecard();

    fireEvent.keyDown(window, { key: '1', ctrlKey: true });
    expect(defaultProps.onReturnToDashboard).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(defaultProps.onReturnToDashboard).toHaveBeenCalledTimes(2);

    const returnBtn = screen.getByTestId('btn-return-dashboard');
    fireEvent.click(returnBtn);
    expect(defaultProps.onReturnToDashboard).toHaveBeenCalledTimes(3);
  });
});
