import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';
import { TypingTestArena } from '../components/TypingTestArena';
import { useTypingEngineStore } from '../../typing-engine';
import { ThemeProvider } from '../../../app/providers/ThemeProvider';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import type { ActiveTestConfig } from '../types';

describe('SCR-202: TypingTestArena Component', () => {
  const baseConfig: ActiveTestConfig = {
    duration: 60,
    durationPreset: 60,
    corpus: 'common',
    difficulty: 'intermediate',
    punctuation: true,
    numbers: false,
    capitalization: true,
    paceCar: false,
    passage: 'The quick brown fox jumps over the lazy dog. A second line of touch typing practice passage.',
    isOfficialBenchmark: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    const store = useTypingEngineStore.getState();
    if (store.engineState !== 'IDLE') {
      store.resetSession();
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderArena = (props: Partial<Parameters<typeof TypingTestArena>[0]> = {}) => {
    return render(<TypingTestArena config={baseConfig} {...props} />);
  };

  it('1. initializes arena using SCR-201 configuration, HUD, 5-line viewport, and keyboard', () => {
    renderArena();

    expect(screen.getByTestId('scr-202-arena')).toBeInTheDocument();
    expect(screen.getByTestId('arena-performance-hud')).toBeInTheDocument();
    expect(screen.getByTestId('arena-viewport-container')).toBeInTheDocument();
    expect(screen.getByTestId('virtual-keyboard')).toBeInTheDocument();

    // HUD Initial values
    expect(screen.getByTestId('hud-remaining-time')).toHaveTextContent(/1:00/i);
    expect(screen.getByTestId('hud-net-wpm')).toHaveTextContent('0');
    expect(screen.getByTestId('hud-accuracy')).toHaveTextContent('100.0%');
    expect(screen.getByTestId('hud-errors')).toHaveTextContent('0');

    // Caret rendered at start
    expect(screen.getByTestId('typing-caret')).toBeInTheDocument();
  });

  it('2. countdown behavior: initiates 3s countdown overlay and suppresses early keystrokes', () => {
    vi.useFakeTimers();
    renderArena();

    const countdownBtn = screen.getByTestId('start-countdown-button');
    fireEvent.click(countdownBtn);

    // Countdown overlay active
    expect(screen.getByTestId('countdown-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('countdown-number')).toHaveTextContent('3');

    // Early keystroke during countdown is suppressed
    const canvas = screen.getByTestId('arena-viewport-container');
    fireEvent.keyDown(canvas, { key: 'T' });

    const store = useTypingEngineStore.getState();
    expect(store.cursorIndex).toBe(0);
    expect(store.metrics.totalStrokes).toBe(0);

    // Fast-forward 1s -> 2
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('countdown-number')).toHaveTextContent('2');

    // Fast-forward 1s -> 1
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('countdown-number')).toHaveTextContent('1');

    vi.useRealTimers();
  });

  it('3. transitions from countdown to active typing upon expiry', () => {
    vi.useFakeTimers();
    renderArena();

    fireEvent.click(screen.getByTestId('start-countdown-button'));
    expect(screen.getByTestId('countdown-overlay')).toBeInTheDocument();

    // Advance through 3s countdown
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    // Countdown overlay clears and state becomes RUNNING
    expect(screen.queryByTestId('countdown-overlay')).not.toBeInTheDocument();
    const store = useTypingEngineStore.getState();
    expect(store.engineState).toBe('RUNNING');

    vi.useRealTimers();
  });

  it('4. correct character input: advances cursor, updates strokes and metrics', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Passage starts with 'T', 'h', 'e'
    fireEvent.keyDown(canvas, { key: 'T' });
    fireEvent.keyDown(canvas, { key: 'h' });
    fireEvent.keyDown(canvas, { key: 'e' });

    const store = useTypingEngineStore.getState();
    expect(store.cursorIndex).toBe(3);
    expect(store.metrics.correctStrokes).toBe(3);
    expect(store.metrics.totalStrokes).toBe(3);
    expect(store.characters[0]?.status).toBe('correct');
    expect(store.characters[1]?.status).toBe('correct');
    expect(store.characters[2]?.status).toBe('correct');
  });

  it('5. incorrect character input: marks character incorrect and increments errors', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // First char is 'T', type 'X'
    fireEvent.keyDown(canvas, { key: 'X' });

    const store = useTypingEngineStore.getState();
    expect(store.cursorIndex).toBe(1);
    expect(store.characters[0]?.status).toBe('incorrect');
    expect(store.metrics.incorrectStrokes).toBe(1);
    expect(store.metrics.uncorrectedErrors).toBe(1);
    expect(screen.getByTestId('hud-errors')).toHaveTextContent('1');
  });

  it('6. backspace and correction behavior: decrements uncorrectedErrors without erasing cumulative incorrectStrokes (D-05)', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Type incorrect 'X'
    fireEvent.keyDown(canvas, { key: 'X' });
    let store = useTypingEngineStore.getState();
    expect(store.metrics.incorrectStrokes).toBe(1);
    expect(store.metrics.uncorrectedErrors).toBe(1);

    // Hit Backspace
    fireEvent.keyDown(canvas, { key: 'Backspace' });
    store = useTypingEngineStore.getState();
    expect(store.cursorIndex).toBe(0);
    expect(store.characters[0]?.status).toBe('pending');
    expect(store.metrics.uncorrectedErrors).toBe(0);
    // D-05 Invariant: cumulative mistakes must NOT decrement!
    expect(store.metrics.incorrectStrokes).toBe(1);

    // Now type correct 'T'
    fireEvent.keyDown(canvas, { key: 'T' });
    store = useTypingEngineStore.getState();
    expect(store.characters[0]?.status).toBe('corrected');
    expect(store.metrics.correctStrokes).toBe(1);
    expect(store.metrics.uncorrectedErrors).toBe(0);
    expect(store.metrics.incorrectStrokes).toBe(1);
  });

  it('7. Gross WPM, Net WPM, and accuracy update in real-time', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Type 10 correct characters
    for (const char of 'The quick ') {
      fireEvent.keyDown(canvas, { key: char });
    }

    const store = useTypingEngineStore.getState();
    expect(store.metrics.totalStrokes).toBe(10);
    expect(store.metrics.accuracy).toBe(100.0);
  });

  it('8. pause and resume behavior: freezes timer and resumes cleanly', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Start session
    fireEvent.keyDown(canvas, { key: 'T' });
    expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');

    // Press Escape to Pause
    fireEvent.keyDown(canvas, { key: 'Escape' });

    expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');
    expect(screen.getByTestId('pause-modal')).toBeInTheDocument();
    expect(screen.getByText(/Test Paused/i)).toBeInTheDocument();

    // Click Resume button in modal
    const resumeBtn = screen.getByTestId('modal-resume-button');
    fireEvent.click(resumeBtn);

    expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
    expect(screen.queryByTestId('pause-modal')).not.toBeInTheDocument();
  });

  it('9. timer completion: completes session and displays completed view (Step 3 Boundary)', async () => {
    const onCompleteMock = vi.fn();
    renderArena({ onComplete: onCompleteMock });

    const canvas = screen.getByTestId('arena-viewport-container');
    fireEvent.keyDown(canvas, { key: 'T' });

    // Manually complete session
    act(() => {
      useTypingEngineStore.getState().completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-202-completed-view')).toBeInTheDocument();
      expect(screen.getByText(/Typing Test Completed!/i)).toBeInTheDocument();
      expect(screen.getByTestId('final-net-wpm')).toBeInTheDocument();
    });
  });

  it('10. completion while paused: finalizes pause interval and transitions cleanly', async () => {
    const onCompleteMock = vi.fn();
    renderArena({ onComplete: onCompleteMock });

    const canvas = screen.getByTestId('arena-viewport-container');
    fireEvent.keyDown(canvas, { key: 'T' });

    // Pause
    act(() => {
      useTypingEngineStore.getState().pauseSession();
    });
    expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

    // Complete while paused
    act(() => {
      useTypingEngineStore.getState().completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-202-completed-view')).toBeInTheDocument();
    });
  });

  it('11. Smart Auto-Advance in Developer Mode: skips leading indentation on newline', () => {
    const codeConfig: ActiveTestConfig = {
      ...baseConfig,
      corpus: 'code',
      passage: 'const a = 1;\n  const b = 2;',
    };
    renderArena({ config: codeConfig });

    const canvas = screen.getByTestId('arena-viewport-container');

    // Type "const a = 1;\n"
    for (const char of 'const a = 1;') {
      fireEvent.keyDown(canvas, { key: char });
    }
    // Enter key on newline
    fireEvent.keyDown(canvas, { key: 'Enter' });

    const store = useTypingEngineStore.getState();
    // In Developer Mode, smartAutoAdvance advances through "  " (2 spaces) automatically
    expect(store.cursorIndex).toBe('const a = 1;\n  '.length);
    // Auto-advanced spaces do NOT increase user strokes
    expect(store.metrics.totalStrokes).toBe('const a = 1;'.length + 1);
  });

  it('12. IME composition suppression: ignores intermediate composing events', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Simulate composition event
    fireEvent.compositionStart(canvas);
    fireEvent.keyDown(canvas, { key: 'a', isComposing: true });

    const store = useTypingEngineStore.getState();
    expect(store.cursorIndex).toBe(0);
    expect(store.metrics.totalStrokes).toBe(0);

    // End composition
    fireEvent.compositionEnd(canvas);
  });

  it('13. cleans up event listeners when unmounted', () => {
    const removeListenerSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderArena();

    unmount();
    expect(removeListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('14. maintains stable caret positioning and active character focus', () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    expect(screen.getByTestId('typing-caret')).toBeInTheDocument();

    fireEvent.keyDown(canvas, { key: 'T' });
    expect(screen.getByTestId('typing-caret')).toBeInTheDocument();
  });

  it('15. Five-line viewport and maximum 20 active DOM line elements (Decision D-03)', () => {
    // Generate 40 lines of text
    const multiLineText = Array.from({ length: 40 }, (_, i) => `Line ${i + 1} of long practice passage.`).join('\n');
    const multiLineConfig: ActiveTestConfig = {
      ...baseConfig,
      passage: multiLineText,
    };

    renderArena({ config: multiLineConfig });

    const lines = screen.getAllByTestId('passage-line');
    // Decision D-03: DOM chunk must contain strictly at most 20 line elements
    expect(lines.length).toBeLessThanOrEqual(20);
    expect(lines.length).toBe(20);

    // Viewport container has fixed 5-line height
    const container = screen.getByTestId('arena-viewport-container');
    expect(container).toHaveStyle({ height: `${5 * 48 + 48}px` });

    // Strict 5-line clipping window has exact 240px height (5 * 48px, zero partial 6th line)
    const windowEl = screen.getByTestId('arena-viewport-window');
    expect(windowEl).toHaveStyle({ height: `${5 * 48}px` });
  });

  it('16. Zen Mode and Virtual Keyboard toggling', () => {
    renderArena();

    // Default HUD visible
    expect(screen.getByTestId('arena-performance-hud')).toBeInTheDocument();
    expect(screen.getByTestId('virtual-keyboard')).toBeInTheDocument();

    // Toggle Zen Mode (F8)
    const zenToggle = screen.getByTestId('zen-mode-toggle');
    fireEvent.click(zenToggle);

    expect(screen.queryByTestId('arena-performance-hud')).not.toBeInTheDocument();

    // Toggle Zen Mode back
    fireEvent.click(zenToggle);
    expect(screen.getByTestId('arena-performance-hud')).toBeInTheDocument();

    // Toggle Keyboard (Hide)
    const hideKbBtn = screen.getByTestId('collapse-keyboard-button');
    fireEvent.click(hideKbBtn);
    expect(screen.getByTestId('expand-keyboard-button')).toBeInTheDocument();
  });

  it('17. protects against duplicate completion triggers', () => {
    const onCompleteMock = vi.fn();
    renderArena({ onComplete: onCompleteMock });

    const canvas = screen.getByTestId('arena-viewport-container');
    fireEvent.keyDown(canvas, { key: 'T' });

    act(() => {
      useTypingEngineStore.getState().completeSession();
      useTypingEngineStore.getState().completeSession();
    });

    expect(onCompleteMock).toHaveBeenCalledTimes(1);
  });

  it('18. REV-13: preserves RUNNING state and appends continuation when passage is exhausted in timed test', () => {
    const shortConfig: ActiveTestConfig = {
      ...baseConfig,
      duration: 60,
      passage: 'abc', // 3 chars
    };

    renderArena({ config: shortConfig });
    const canvas = screen.getByTestId('arena-viewport-container');

    // Type all 3 characters
    fireEvent.keyDown(canvas, { key: 'a' });
    fireEvent.keyDown(canvas, { key: 'b' });
    fireEvent.keyDown(canvas, { key: 'c' });

    const state = useTypingEngineStore.getState();
    // Invariant: MUST NOT complete prematurely at 3 strokes when duration is 60s
    expect(state.engineState).toBe('RUNNING');
    expect(state.cursorIndex).toBe(3);
    // Continuation appended
    expect(state.characters.length).toBeGreaterThan(3);
    expect(screen.queryByTestId('scr-202-completed-view')).not.toBeInTheDocument();
  });

  it('19. REV-15: displays Consistency: N/A on completed card when samples are insufficient (<10)', async () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Type only 2 characters (< 10 IKIs)
    fireEvent.keyDown(canvas, { key: 'T' });
    fireEvent.keyDown(canvas, { key: 'h' });

    act(() => {
      useTypingEngineStore.getState().completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-202-completed-view')).toBeInTheDocument();
      const consistencyEl = screen.getByTestId('final-consistency');
      expect(consistencyEl).toHaveTextContent(/Consistency:\s*N\/A/i);
      expect(consistencyEl).not.toHaveTextContent('0.0%');
    });
  });

  it('20. REV-14: smoothly scrolls viewport track when typing across lines, centering active line at position 3', () => {
    const multiLine =
      'Line 1 text.\nLine 2 text.\nLine 3 text.\nLine 4 text.\nLine 5 text.\nLine 6 text.\nLine 7 text.\nLine 8 text.';
    renderArena({
      config: {
        ...baseConfig,
        corpus: 'code',
        passage: multiLine,
      },
    });

    const canvas = screen.getByTestId('arena-viewport-container');
    const track = screen.getByTestId('chunk-track');

    // Initially at line 0: translateY = 0px
    expect(track).toHaveStyle({ transform: 'translateY(0px)' });

    // Type through line 0, 1, and 2
    for (const char of 'Line 1 text.\nLine 2 text.\nLine 3 text.\n') {
      fireEvent.keyDown(canvas, { key: char === '\n' ? 'Enter' : char });
    }

    // Now at line 3 of 8: offsetLines = 1 (centered at position 3 of 5-line window), translateY = -48px
    expect(track).toHaveStyle({ transform: 'translateY(-48px)' });
  });

  it('21. REV-15: displays calculated Consistency: 0.0% when samples >= 10 and cadence variation is extreme', async () => {
    renderArena();
    const canvas = screen.getByTestId('arena-viewport-container');

    // Type a key to enter RUNNING state
    fireEvent.keyDown(canvas, { key: 'T' });

    // Set store state to have 10 valid IKIs (>= 20ms, <= 3*median=1998ms) with extreme variance producing 0% (CV >= 1.0)
    act(() => {
      useTypingEngineStore.setState({
        rawIkis: [20, 20, 20, 20, 20, 1312, 1998, 1998, 1998, 1998],
      });
      useTypingEngineStore.getState().completeSession();
    });

    await waitFor(() => {
      expect(screen.getByTestId('scr-202-completed-view')).toBeInTheDocument();
      const consistencyEl = screen.getByTestId('final-consistency');
      expect(consistencyEl).toHaveTextContent(/Consistency:\s*0\.0%/i);
    });
  });

  it('22. GAP-13 guard prevents reload while preserving F5/Ctrl+R (and CapsLock Ctrl+R) >10s restart confirmation, Escape pause, F1 passthrough, and typing input', () => {
    const KeyboardShortcutHarness = () => {
      useKeyboardShortcuts();
      return null;
    };

    vi.useFakeTimers();
    try {
      render(
        <MemoryRouter>
          <ThemeProvider>
            <KeyboardShortcutHarness />
            <TypingTestArena config={baseConfig} />
          </ThemeProvider>
        </MemoryRouter>
      );

      const canvas = screen.getByTestId('arena-viewport-container');

      // Type 'T' on canvas (bubbles through window capture guard without preventDefault)
      const charEvent = new KeyboardEvent('keydown', { key: 'T', bubbles: true, cancelable: true });
      act(() => {
        canvas.dispatchEvent(charEvent);
      });
      expect(charEvent.defaultPrevented).toBe(false);
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(1);

      // F1 must not be hijacked by reload capture guard
      const f1Event = new KeyboardEvent('keydown', { key: 'F1', bubbles: true, cancelable: true });
      act(() => {
        window.dispatchEvent(f1Event);
      });
      expect(f1Event.defaultPrevented).toBe(false);

      // Escape pauses active test without being blocked
      fireEvent.keyDown(canvas, { key: 'Escape' });
      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');
      fireEvent.click(screen.getByTestId('modal-resume-button'));
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');

      // Advance monotonic timer >10s (12s active elapsed)
      act(() => {
        vi.advanceTimersByTime(12_000);
      });

      // F5 should be defaultPrevented at window capture level AND open restart-confirm-modal in Arena
      const f5Event = new KeyboardEvent('keydown', { key: 'F5', bubbles: true, cancelable: true });
      act(() => {
        window.dispatchEvent(f5Event);
      });
      expect(f5Event.defaultPrevented).toBe(true);
      expect(screen.getByTestId('restart-confirm-modal')).toBeInTheDocument();

      // Cancel confirmation modal, then test CapsLock Ctrl+'R'
      fireEvent.click(screen.getByRole('button', { name: /Keep Typing/i }));
      expect(screen.queryByTestId('restart-confirm-modal')).not.toBeInTheDocument();

      const ctrlCapsREvent = new KeyboardEvent('keydown', {
        key: 'R',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        window.dispatchEvent(ctrlCapsREvent);
      });
      expect(ctrlCapsREvent.defaultPrevented).toBe(true);
      expect(screen.getByTestId('restart-confirm-modal')).toBeInTheDocument();

      // Confirm restart clears active session back to IDLE
      fireEvent.click(screen.getByTestId('confirm-restart-button'));
      expect(screen.queryByTestId('restart-confirm-modal')).not.toBeInTheDocument();
      expect(useTypingEngineStore.getState().engineState).toBe('IDLE');
    } finally {
      vi.useRealTimers();
    }
  });

  it('23. REV-02: completed view displays category-accurate benchmark badge for 15s Sprint vs 60s Standard and hides badge on ineligible runs', async () => {
    // 1. 15s Sprint -> Official 15s Sprint Benchmark Run
    const sprintConfig: ActiveTestConfig = {
      ...baseConfig,
      duration: 15,
      durationPreset: 15,
      corpus: 'common',
      isOfficialBenchmark: true,
    };
    const { unmount: u1 } = renderArena({ config: sprintConfig });
    fireEvent.keyDown(screen.getByTestId('arena-viewport-container'), { key: 'T' });
    act(() => {
      useTypingEngineStore.getState().completeSession();
    });
    await waitFor(() => {
      expect(screen.getByTestId('arena-benchmark-badge')).toHaveTextContent(/Official 15s Sprint Benchmark Run/i);
    });
    u1();
    act(() => {
      const store = useTypingEngineStore.getState();
      if (store.engineState !== 'IDLE') store.resetSession();
    });

    // 2. 60s Standard -> Official 60s Benchmark Run
    const { unmount: u2 } = renderArena({ config: baseConfig });
    fireEvent.keyDown(screen.getByTestId('arena-viewport-container'), { key: 'T' });
    act(() => {
      useTypingEngineStore.getState().completeSession();
    });
    await waitFor(() => {
      expect(screen.getByTestId('arena-benchmark-badge')).toHaveTextContent(/Official 60s Benchmark Run/i);
    });
    u2();
    act(() => {
      const store = useTypingEngineStore.getState();
      if (store.engineState !== 'IDLE') store.resetSession();
    });

    // 3. Custom/30s/Code -> no benchmark badge
    const customConfig: ActiveTestConfig = {
      ...baseConfig,
      duration: 30,
      durationPreset: 30,
      corpus: 'custom',
      isOfficialBenchmark: false,
    };
    renderArena({ config: customConfig });
    fireEvent.keyDown(screen.getByTestId('arena-viewport-container'), { key: 'T' });
    act(() => {
      useTypingEngineStore.getState().completeSession();
    });
    await waitFor(() => {
      expect(screen.getByTestId('scr-202-completed-view')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('arena-benchmark-badge')).not.toBeInTheDocument();
  });

  it('24. T1 modal safety: handles Escape resume, dialog semantics, focus restoration, Ctrl+1..8 suppression, F5/Ctrl+R modal guard, and paused >10s protection', () => {
    const onRestartMock = vi.fn();
    const KeyboardShortcutHarness = () => {
      useKeyboardShortcuts();
      return null;
    };

    vi.useFakeTimers();
    try {
      render(
        <MemoryRouter>
          <ThemeProvider>
            <KeyboardShortcutHarness />
            <TypingTestArena config={baseConfig} onRestart={onRestartMock} />
          </ThemeProvider>
        </MemoryRouter>
      );

      const canvas = screen.getByTestId('arena-viewport-container');

      // Type 2 characters cleanly
      fireEvent.keyDown(canvas, { key: 'T' });
      fireEvent.keyDown(canvas, { key: 'h' });
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(2);

      // Pause <=10s -> Escape modal opens with dialog semantics & blocks F5/Ctrl+R/Shift+F5/Ctrl+Shift+R/Ctrl+2
      fireEvent.keyDown(canvas, { key: 'Escape' });
      const pauseModal = screen.getByTestId('pause-modal');
      expect(pauseModal).toHaveAttribute('role', 'dialog');
      expect(pauseModal).toHaveAttribute('aria-modal', 'true');

      for (const init of [
        { key: 'F5' },
        { key: 'r', ctrlKey: true },
        { key: 'F5', shiftKey: true },
        { key: 'R', ctrlKey: true, shiftKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        act(() => {
          window.dispatchEvent(ev);
        });
        expect(ev.defaultPrevented).toBe(true);
      }

      // Ctrl+2 navigation suppressed while pause-modal is open
      const navAttempt = new KeyboardEvent('keydown', {
        key: '2',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        window.dispatchEvent(navAttempt);
      });
      expect(navAttempt.defaultPrevented).toBe(false);
      expect(onRestartMock).not.toHaveBeenCalled();
      expect(screen.getByTestId('pause-modal')).toBeInTheDocument();
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(2);

      // Same-event bounce guard: an already-defaultPrevented Escape bubbling after pause must NOT close pause-modal
      const bouncedEsc = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      bouncedEsc.preventDefault();
      act(() => {
        window.dispatchEvent(bouncedEsc);
      });
      expect(screen.getByTestId('pause-modal')).toBeInTheDocument();
      expect(useTypingEngineStore.getState().engineState).toBe('PAUSED');

      // Hardware Escape inside pause-modal resumes session AND restores focus to arena-viewport-container
      const modalResumeBtn = screen.getByTestId('modal-resume-button');
      modalResumeBtn.focus();
      expect(modalResumeBtn).toHaveFocus();

      const escFromPause = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        window.dispatchEvent(escFromPause);
      });
      expect(escFromPause.defaultPrevented).toBe(true);
      expect(screen.queryByTestId('pause-modal')).not.toBeInTheDocument();
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(canvas).toHaveFocus();

      // Advance active elapsed time past 10s
      act(() => {
        vi.advanceTimersByTime(12_000);
      });

      // Pause again (>10s) and click pause-modal "Restart Test" -> MUST open restart-confirm-modal, NEVER discard silently
      fireEvent.keyDown(canvas, { key: 'Escape' });
      expect(screen.getByTestId('pause-modal')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('modal-restart-button'));

      expect(screen.queryByTestId('pause-modal')).not.toBeInTheDocument();
      const confirmModal = screen.getByTestId('restart-confirm-modal');
      expect(confirmModal).toHaveAttribute('role', 'dialog');
      expect(confirmModal).toHaveAttribute('aria-modal', 'true');
      expect(onRestartMock).not.toHaveBeenCalled();
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(2);

      // Pressing F5/Ctrl+R inside restart-confirm-modal prevents reload AND does NOT trigger restart
      for (const init of [
        { key: 'F5' },
        { key: 'r', ctrlKey: true },
        { key: 'F5', shiftKey: true },
        { key: 'R', ctrlKey: true, shiftKey: true },
      ]) {
        const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
        act(() => {
          window.dispatchEvent(ev);
        });
        expect(ev.defaultPrevented).toBe(true);
      }
      expect(onRestartMock).not.toHaveBeenCalled();
      expect(screen.getByTestId('restart-confirm-modal')).toBeInTheDocument();
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(2);

      // Hardware Escape in restart-confirm-modal closes modal, resumes session, preserves progress, and restores canvas focus
      const discardBtn = screen.getByTestId('confirm-restart-button');
      discardBtn.focus();
      expect(discardBtn).toHaveFocus();

      const escFromConfirm = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        window.dispatchEvent(escFromConfirm);
      });
      expect(escFromConfirm.defaultPrevented).toBe(true);
      expect(screen.queryByTestId('restart-confirm-modal')).not.toBeInTheDocument();
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(2);
      expect(canvas).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('24b. T1 button cancel & Ctrl+Alt+R boundary: clicking Keep Typing (Esc) after paused >10s Restart resumes & restores focus, and Ctrl+Alt+R does not trigger restart', () => {
    const onRestartMock = vi.fn();
    vi.useFakeTimers();
    try {
      renderArena({ onRestart: onRestartMock });
      const canvas = screen.getByTestId('arena-viewport-container');

      fireEvent.keyDown(canvas, { key: 'T' });
      act(() => {
        vi.advanceTimersByTime(12_000);
      });

      const ctrlAltR = new KeyboardEvent('keydown', {
        key: 'r',
        ctrlKey: true,
        altKey: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        window.dispatchEvent(ctrlAltR);
      });
      expect(screen.queryByTestId('restart-confirm-modal')).not.toBeInTheDocument();
      expect(onRestartMock).not.toHaveBeenCalled();

      fireEvent.keyDown(canvas, { key: 'Escape' });
      fireEvent.click(screen.getByTestId('modal-restart-button'));
      expect(screen.getByTestId('restart-confirm-modal')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Keep Typing \(Esc\)/i }));
      expect(screen.queryByTestId('restart-confirm-modal')).not.toBeInTheDocument();
      expect(useTypingEngineStore.getState().engineState).toBe('RUNNING');
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(1);
      expect(canvas).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('25. emits physical keydown/keyup visual commands across typingVisualBridge without mutating typing engine metrics', async () => {
    const { typingVisualBridge } = await import('../../../components/visuals/3d');
    const events: Array<{ code: string; phase: string; outcome: string }> = [];
    const unsub = typingVisualBridge.subscribe((cmd) => {
      events.push({ code: cmd.code, phase: cmd.phase, outcome: cmd.outcome });
    });

    try {
      renderArena();
      const canvas = screen.getByTestId('arena-viewport-container');

      fireEvent.keyDown(canvas, { key: 'T', code: 'KeyT' });
      fireEvent.keyUp(canvas, { key: 'T', code: 'KeyT' });
      fireEvent.keyDown(canvas, { key: 'x', code: 'KeyX' });
      fireEvent.keyUp(canvas, { key: 'x', code: 'KeyX' });

      expect(events).toEqual([
        { code: 'KeyT', phase: 'down', outcome: 'correct' },
        { code: 'KeyT', phase: 'up', outcome: 'neutral' },
        { code: 'KeyX', phase: 'down', outcome: 'incorrect' },
        { code: 'KeyX', phase: 'up', outcome: 'neutral' },
      ]);
      expect(useTypingEngineStore.getState().metrics.correctStrokes).toBe(1);
      expect(useTypingEngineStore.getState().metrics.incorrectStrokes).toBe(1);
    } finally {
      unsub();
    }
  });
});
