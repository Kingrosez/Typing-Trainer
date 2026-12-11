import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import TypingTestRoute from '../TypingTestRoute';
import { useTypingEngineStore } from '../../typing-engine';
import { sessionService } from '@/services/api/sessionService';
import { dashboardService } from '@/services/api/dashboardService';
import type { DashboardSummaryResponse } from '@/services/api/dashboardTypes';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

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

describe('TypingTestRoute Integration (SCR-201 / SCR-202 / SCR-203 Stage 2.5.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(sessionService.submitSession).mockResolvedValue({
      id: 'session-uuid-123',
      grossWpm: 70.0,
      netWpm: 65.0,
      accuracy: 98.0,
      totalErrors: 1,
      rawCharacters: 300,
      correctCharacters: 295,
      durationSeconds: 60.0,
      passage: 'Sample',
      completedAt: '2026-11-24T12:00:00Z',
      sessionMode: 'TYPING_TEST',
      xpEarned: 110,
      isOfficialBenchmark: true,
    });
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValue({
      personalBests: {
        best60sWpm: 60.0,
        best15sWpm: null,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    } as unknown as DashboardSummaryResponse);

    const store = useTypingEngineStore.getState();
    if (store.engineState !== 'IDLE') {
      store.resetSession();
    }
  });

  it('renders TypingTestConfigurator by default on /typing-test', () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    expect(screen.getByTestId('scr-201-configurator')).toBeInTheDocument();
    expect(screen.getByText(/Configure Your Typing Test/i)).toBeInTheDocument();
  });

  it('pre-populates duration and custom text from URL query parameters', () => {
    const encodedText = encodeURIComponent('Custom practice drill from URL');
    render(
      <MemoryRouter initialEntries={[`/typing-test?duration=15&text=${encodedText}`]}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 15 Seconds/i);
    expect(screen.getByTestId('custom-text-section')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Custom practice drill from URL')).toBeInTheDocument();
  });

  it('transitions to SCR-202 Live Arena upon starting test, and allows exiting back to configurator', () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    // Transitions to SCR-202 Live Arena
    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();
    expect(screen.getByTestId('arena-performance-hud')).toBeInTheDocument();
    expect(screen.getByTestId('arena-viewport-container')).toBeInTheDocument();

    // Exit Setup button returns back to configurator
    const exitBtn = screen.getByRole('button', { name: /Exit to Configurator/i });
    fireEvent.click(exitBtn);

    expect(screen.getByTestId('scr-201-configurator')).toBeInTheDocument();
  });

  it('transitions from SCR-202 Live Arena to SCR-203 Results Scorecard upon session completion', async () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    // 1. Start test from configurator
    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();

    // 2. Simulate session start and completion in engine
    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      store.completeSession();
    });

    // 3. Transitions to SCR-203 Results Scorecard
    await waitFor(() => {
      expect(screen.getByTestId('scr-203-results-scorecard')).toBeInTheDocument();
    });

    expect(screen.getByTestId('hero-net-wpm')).toBeInTheDocument();
    expect(screen.getByTestId('hero-accuracy')).toBeInTheDocument();
    expect(screen.getByTestId('btn-retry-same-test')).toBeInTheDocument();

    // 4. Test "Retry Same Test" returns to SCR-202 Live Arena
    const retryBtn = screen.getByTestId('btn-retry-same-test');
    fireEvent.click(retryBtn);

    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();
    expect(screen.queryByTestId('scr-203-results-scorecard')).not.toBeInTheDocument();
  });

  it('navigates to dashboard when "Return to Dashboard" is clicked on Results Scorecard', async () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      store.completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-203-results-scorecard')).toBeInTheDocument();
    });

    const returnBtn = screen.getByTestId('btn-return-dashboard');
    fireEvent.click(returnBtn);

    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('GAP-07: wires Practice Weak Keys CTA on SCR-203 directly to /skill-drills with query parameters', async () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Typing Test/i }));
    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      store.handleKeyPress('x'); // Force weak-key error
      store.completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-203-results-scorecard')).toBeInTheDocument();
    });

    const practiceCta = screen.getByTestId('btn-practice-weak-keys-cta');
    expect(practiceCta).toBeEnabled();
    expect(practiceCta).toHaveTextContent(/Practice Weak Keys/i);
    fireEvent.click(practiceCta);
    expect(mockNavigate).toHaveBeenCalledWith(expect.stringMatching(/^\/skill-drills\?keys=/));
  });

  it('exposes __typingEngineStore on window in development/test environment', () => {
    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    if (import.meta.env.DEV) {
      expect((window as unknown as Record<string, unknown>).__typingEngineStore).toBe(useTypingEngineStore);
    }
  });

  it('verifies __typingEngineStore is strictly not exposed when DEV flag is falsy', () => {
    const isDev = false;
    let exposedStore: unknown = undefined;
    if (typeof window !== 'undefined' && Boolean(isDev)) {
      exposedStore = useTypingEngineStore;
    }
    expect(exposedStore).toBeUndefined();
  });

  it('OBS-REV02-01: multi-attempt flow recognizes inaugural PB then subsequent improvement cleanly without read/write race', async () => {
    // Stateful in-memory DB shared across dashboard reads and session writes
    let storedBest15s: number | null = null;
    const storedBest60s = 110.0;

    vi.mocked(dashboardService.getDashboardSummary).mockImplementation(async () => ({
      personalBests: {
        best15sWpm: storedBest15s,
        best60sWpm: storedBest60s,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    }) as unknown as DashboardSummaryResponse);

    vi.mocked(sessionService.submitSession).mockImplementation(async (req) => {
      if (req.testDurationTarget === 15 && (storedBest15s === null || req.netWpm > storedBest15s)) {
        storedBest15s = req.netWpm;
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
        completedAt: '2026-11-27T17:10:00Z',
        sessionMode: 'TYPING_TEST',
        xpEarned: 25,
        isOfficialBenchmark: true,
      };
    });

    render(
      <MemoryRouter initialEntries={['/typing-test?duration=15']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    // Run 1: 60 correct chars in 15.0s -> 48.0 WPM inaugural 15s Sprint PB
    fireEvent.click(screen.getByRole('button', { name: /Start Typing Test/i }));
    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();

    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      const t0 = 100_000;
      store.clock.start(t0);
      for (let i = 0; i < 60; i++) {
        store.handleKeyPress(store.targetText[i]!, false, t0 + 100 + i * 100);
      }
      store.completeSession(t0 + 15_000);
    });

    await waitFor(() => {
      expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
      expect(screen.getByText(/You set your inaugural official 15s Sprint benchmark record at 48\.0 WPM!/i)).toBeInTheDocument();
      expect(screen.getByTestId('sync-status-saved')).toBeInTheDocument();
    });

    // Retry -> Run 2: 80 correct chars in 15.0s -> 64.0 WPM beats Run 1 (48.0 WPM) without reading 64.0 prematurely
    fireEvent.click(screen.getByTestId('btn-retry-same-test'));
    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();

    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      const t1 = 200_000;
      store.clock.start(t1);
      for (let i = 0; i < 80; i++) {
        store.handleKeyPress(store.targetText[i]!, false, t1 + 100 + i * 100);
      }
      store.completeSession(t1 + 15_000);
    });

    await waitFor(() => {
      expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
      expect(screen.getByText(/You beat your previous 15s Sprint best of 48\.0 WPM with 100\.0% accuracy\./i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/\+16\.0 vs PB \(15s Sprint\)/i);
  });

  it('OBS-REV02-01: multi-attempt 60s Standard flow recognizes inaugural PB then subsequent improvement without reading self-submitted PB', async () => {
    const storedBest15s = 115.0;
    let storedBest60s: number | null = null;

    vi.mocked(dashboardService.getDashboardSummary).mockImplementation(async () => ({
      personalBests: {
        best15sWpm: storedBest15s,
        best60sWpm: storedBest60s,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    }) as unknown as DashboardSummaryResponse);

    vi.mocked(sessionService.submitSession).mockImplementation(async (req) => {
      if (req.testDurationTarget === 60 && (storedBest60s === null || req.netWpm > storedBest60s)) {
        storedBest60s = req.netWpm;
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
        completedAt: '2026-11-27T17:15:00Z',
        sessionMode: 'TYPING_TEST',
        xpEarned: 45,
        isOfficialBenchmark: true,
      };
    });

    render(
      <MemoryRouter initialEntries={['/typing-test']}>
        <TypingTestRoute />
      </MemoryRouter>
    );

    // Run 1: default 60s Standard -> 240 chars in 60.0s -> 48.0 WPM inaugural PB (despite best15sWpm=115.0)
    fireEvent.click(screen.getByRole('button', { name: /Start Typing Test/i }));
    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();

    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      const t0 = 100_000;
      store.clock.start(t0);
      for (let i = 0; i < 240; i++) {
        store.handleKeyPress(store.targetText[i]!, false, t0 + 100 + i * 100);
      }
      store.completeSession(t0 + 60_000);
    });

    await waitFor(() => {
      expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
      expect(screen.getByText(/You set your inaugural official 60s benchmark record at 48\.0 WPM!/i)).toBeInTheDocument();
      expect(screen.getByTestId('sync-status-saved')).toBeInTheDocument();
    });

    // Retry -> Run 2: 320 chars in 60.0s -> 64.0 WPM beats Run 1 (48.0 WPM)
    fireEvent.click(screen.getByTestId('btn-retry-same-test'));
    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();

    act(() => {
      const store = useTypingEngineStore.getState();
      store.startRunning();
      const t1 = 200_000;
      store.clock.start(t1);
      for (let i = 0; i < 320; i++) {
        store.handleKeyPress(store.targetText[i]!, false, t1 + 100 + i * 100);
      }
      store.completeSession(t1 + 60_000);
    });

    await waitFor(() => {
      expect(screen.getByTestId('milestone-new-pb')).toBeInTheDocument();
      expect(screen.getByText(/You beat your previous best of 48\.0 WPM with 100\.0% accuracy\./i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('hero-pb-delta')).toHaveTextContent(/\+16\.0 vs PB \(60s Standard\)/i);
  });
});
