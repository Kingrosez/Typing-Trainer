import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter as Router } from 'react-router-dom';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { TypingTestConfigurator } from '../components/TypingTestConfigurator';
import { useTypingEngineStore } from '../../typing-engine';
import { dashboardService } from '@/services/api/dashboardService';
import type { DashboardSummaryResponse } from '@/services/api/dashboardTypes';

vi.mock('@/services/api/dashboardService', () => ({
  dashboardService: {
    getDashboardSummary: vi.fn(),
  },
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('SCR-201: TypingTestConfigurator Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValue({
      personalBests: {
        best15sWpm: null,
        best60sWpm: null,
        bestDevModeWpm: null,
        longestSessionSeconds: null,
      },
    } as unknown as DashboardSummaryResponse);
    const store = useTypingEngineStore.getState();
    if (store.engineState !== 'IDLE') {
      store.resetSession();
    }
  });

  const renderConfigurator = (props = {}) => {
    return render(
      <Router>
        <TypingTestConfigurator {...props} />
      </Router>
    );
  };

  it('renders SCR-201 with default configuration parameters', () => {
    renderConfigurator();

    expect(screen.getByText(/Configure Your Typing Test/i)).toBeInTheDocument();
    expect(screen.getByText(/01\. Test Duration/i)).toBeInTheDocument();
    expect(screen.getByText(/02\. Text Corpus Source/i)).toBeInTheDocument();
    expect(screen.getByText(/03\. Difficulty Tier/i)).toBeInTheDocument();
    expect(screen.getByText(/04\. Additional Modifiers/i)).toBeInTheDocument();

    // Default duration: 60s
    expect(screen.getByRole('radio', { name: /60s Benchmark/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('official-pb-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('official-pb-indicator')).toHaveTextContent(/Eligible for Official PB/i);

    // Start CTA
    expect(screen.getByRole('button', { name: /Start Typing Test/i })).toBeInTheDocument();
  });

  it('supports selecting all 4 standardized durations (15s Sprint PB, 30s, 60s Standard PB, 120s)', () => {
    renderConfigurator();

    // Select 15s Sprint (Official Sprint PB under PO-253-07 Option B)
    const btn15 = screen.getByRole('radio', { name: /15s Sprint/i });
    fireEvent.click(btn15);
    expect(btn15).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 15 Seconds/i);
    expect(screen.getByTestId('official-pb-indicator')).toHaveTextContent(/15s Sprint/i);
    expect(screen.getByTestId('official-pb-indicator')).toHaveTextContent(/No Pause Limit/i);

    // Select 30s (Practice only)
    const btn30 = screen.getByRole('radio', { name: /30s Short/i });
    fireEvent.click(btn30);
    expect(btn30).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 30 Seconds/i);
    expect(screen.queryByTestId('official-pb-indicator')).not.toBeInTheDocument();

    // Select 120s (Practice only)
    const btn120 = screen.getByRole('radio', { name: /120s Endurance/i });
    fireEvent.click(btn120);
    expect(btn120).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 120 Seconds/i);
    expect(screen.queryByTestId('official-pb-indicator')).not.toBeInTheDocument();

    // Select 60s (Official 60s Standard PB)
    const btn60 = screen.getByRole('radio', { name: /60s Benchmark/i });
    fireEvent.click(btn60);
    expect(btn60).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 60 Seconds/i);
    expect(screen.getByTestId('official-pb-indicator')).toHaveTextContent(/60s Standard/i);
    expect(screen.getByTestId('official-pb-indicator')).toHaveTextContent(/≤2 Pauses/i);
  });

  it('REV-02: fetches and displays separate current PB category per duration without crossing 15s and 60s or showing on Code/Custom', async () => {
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValue({
      personalBests: {
        best15sWpm: 91.5,
        best60sWpm: 74.2,
        bestDevModeWpm: 60.0,
        longestSessionSeconds: 300,
      },
    } as unknown as DashboardSummaryResponse);

    renderConfigurator();

    // Default 60s shows 60s Standard PB (74.2) and NOT 15s Sprint PB (91.5)
    await waitFor(() => {
      expect(screen.getByTestId('category-current-pb')).toHaveTextContent(/Current 60s Standard PB: 74\.2 WPM/i);
    });
    expect(screen.getByTestId('category-current-pb')).not.toHaveTextContent(/91\.5/);

    // Switch to 15s Sprint -> shows 15s Sprint PB (91.5) and NOT 60s Standard PB (74.2)
    fireEvent.click(screen.getByRole('radio', { name: /15s Sprint/i }));
    expect(screen.getByTestId('category-current-pb')).toHaveTextContent(/Current 15s Sprint PB: 91\.5 WPM/i);
    expect(screen.getByTestId('category-current-pb')).not.toHaveTextContent(/74\.2/);

    // Switch to Programming Code -> PB indicator and category PB disappear completely
    fireEvent.click(screen.getByRole('radio', { name: /Programming Code/i }));
    expect(screen.queryByTestId('official-pb-indicator')).not.toBeInTheDocument();
    expect(screen.queryByTestId('category-current-pb')).not.toBeInTheDocument();

    // Switch to Custom Text while on Quotes/Common 60s -> stays hidden
    fireEvent.click(screen.getByRole('radio', { name: /60s Benchmark/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Custom Text/i }));
    expect(screen.queryByTestId('official-pb-indicator')).not.toBeInTheDocument();
    expect(screen.queryByTestId('category-current-pb')).not.toBeInTheDocument();
  });

  it('allows custom duration within the 10s to 300s range', () => {
    renderConfigurator();

    const customBtn = screen.getByRole('radio', { name: /Custom Duration/i });
    fireEvent.click(customBtn);

    const input = screen.getByLabelText(/Custom Duration in Seconds/i);
    expect(input).toBeInTheDocument();

    // Change to 45s
    fireEvent.change(input, { target: { value: '45' } });
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 45 Seconds/i);

    // Clamps below 10s on blur
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(10);
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 10 Seconds/i);

    // Clamps above 300s on blur
    fireEvent.change(input, { target: { value: '500' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(300);
    expect(screen.getByTestId('active-duration-display')).toHaveTextContent(/Active: 300 Seconds/i);
  });

  it('switches text corpus options and shows custom textarea when Custom is selected', () => {
    renderConfigurator();

    // Default: Common Words
    expect(screen.getByRole('radio', { name: /Common Words/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByTestId('custom-text-section')).not.toBeInTheDocument();

    // Select Quotes
    fireEvent.click(screen.getByRole('radio', { name: /Sentences & Quotes/i }));
    expect(screen.getByRole('radio', { name: /Sentences & Quotes/i })).toHaveAttribute('aria-checked', 'true');

    // Select Code
    fireEvent.click(screen.getByRole('radio', { name: /Programming Code/i }));
    expect(screen.getByRole('radio', { name: /Programming Code/i })).toHaveAttribute('aria-checked', 'true');

    // Select Custom Text
    fireEvent.click(screen.getByRole('radio', { name: /Custom Text/i }));
    expect(screen.getByTestId('custom-text-section')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Paste or type your custom practice literature/i)).toBeInTheDocument();
  });

  it('updates baseline modifier checkboxes when changing difficulty tier', () => {
    renderConfigurator();

    // Default: Intermediate (Punctuation=true, Numbers=false, Capitalization=true)
    const punctCheckbox = screen.getByLabelText(/Punctuation/i) as HTMLInputElement;
    const numsCheckbox = screen.getByLabelText(/Numbers/i) as HTMLInputElement;
    const capsCheckbox = screen.getByLabelText(/Capitalization/i) as HTMLInputElement;

    expect(punctCheckbox.checked).toBe(true);
    expect(numsCheckbox.checked).toBe(false);
    expect(capsCheckbox.checked).toBe(true);

    // Switch to Beginner (all false)
    fireEvent.click(screen.getByRole('radio', { name: /Beginner/i }));
    expect(punctCheckbox.checked).toBe(false);
    expect(numsCheckbox.checked).toBe(false);
    expect(capsCheckbox.checked).toBe(false);

    // Switch to Advanced (all true)
    fireEvent.click(screen.getByRole('radio', { name: /Advanced/i }));
    expect(punctCheckbox.checked).toBe(true);
    expect(numsCheckbox.checked).toBe(true);
    expect(capsCheckbox.checked).toBe(true);
  });

  it('allows overriding modifiers independently and marks configuration as customized', () => {
    renderConfigurator();

    expect(screen.queryByText(/\(Customized Modifiers\)/i)).not.toBeInTheDocument();

    const numsCheckbox = screen.getByLabelText(/Numbers/i) as HTMLInputElement;
    fireEvent.click(numsCheckbox);

    expect(numsCheckbox.checked).toBe(true);
    expect(screen.getByText(/\(Customized Modifiers\)/i)).toBeInTheDocument();
  });

  it('prevents starting with empty custom text and displays validation feedback', () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    // Select Custom Text
    fireEvent.click(screen.getByRole('radio', { name: /Custom Text/i }));

    const textarea = screen.getByPlaceholderText(/Paste or type your custom practice literature/i);
    expect(textarea).toHaveValue('');

    // Start button should be disabled when custom text is empty
    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    expect(startBtn).toBeDisabled();

    // Type spaces only
    fireEvent.change(textarea, { target: { value: '    ' } });
    expect(startBtn).toBeDisabled();

    expect(onStartMock).not.toHaveBeenCalled();
  });

  it('successfully initializes typing engine session and passes configuration to onStart', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });

    const activeConfig = onStartMock.mock.calls[0]![0];
    expect(activeConfig.duration).toBe(60);
    expect(activeConfig.corpus).toBe('common');
    expect(activeConfig.difficulty).toBe('intermediate');
    expect(activeConfig.isOfficialBenchmark).toBe(true);
    expect(activeConfig.passage.length).toBeGreaterThan(50);

    // Verify Headless Typing Engine state handoff
    const engineState = useTypingEngineStore.getState();
    expect(engineState.engineState).toBe('IDLE');
    expect(engineState.config.targetDurationSeconds).toBe(60);
    expect(engineState.config.mode).toBe('typing-test');
    expect(engineState.targetText).toBe(activeConfig.passage);
    expect(engineState.characters.length).toBe(activeConfig.passage.length);
  });

  it('normalizes custom text with custom mode upon handoff', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    // Select Custom Text
    fireEvent.click(screen.getByRole('radio', { name: /Custom Text/i }));
    const textarea = screen.getByPlaceholderText(/Paste or type your custom practice literature/i);

    // Enter custom text with intentional trailing newline
    const customPassage = 'Custom literature line 1\nLine 2\n';
    fireEvent.change(textarea, { target: { value: customPassage } });

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    expect(startBtn).not.toBeDisabled();
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });

    const activeConfig = onStartMock.mock.calls[0]![0];
    expect(activeConfig.passage).toBe(customPassage);

    const engineState = useTypingEngineStore.getState();
    expect(engineState.targetText).toBe(customPassage);
  });

  it('normalizes code with developer mode stripping line-trailing spaces', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    fireEvent.click(screen.getByRole('radio', { name: /Programming Code/i }));

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });

    const activeConfig = onStartMock.mock.calls[0]![0];
    expect(activeConfig.corpus).toBe('code');
    expect(activeConfig.passage).toContain('\n');
    expect(activeConfig.passage).not.toMatch(/[ \t]+$/m);

    const engineState = useTypingEngineStore.getState();
    expect(engineState.config.smartAutoAdvance).toBe(true);
  });

  it('prevents accidental duplicate start actions', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });

    // Multiple rapid clicks
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });
  });

  it('strictly enforces difficulty and modifier precedence across multiple tier selections (REV-10)', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    const punctCheckbox = screen.getByLabelText(/Punctuation/i) as HTMLInputElement;
    const numsCheckbox = screen.getByLabelText(/Numbers/i) as HTMLInputElement;
    const capsCheckbox = screen.getByLabelText(/Capitalization/i) as HTMLInputElement;

    // 1. Initial default is Intermediate baseline
    expect(punctCheckbox.checked).toBe(true);
    expect(numsCheckbox.checked).toBe(false);
    expect(capsCheckbox.checked).toBe(true);
    expect(screen.queryByText(/\(Customized Modifiers\)/i)).not.toBeInTheDocument();

    // 2. Override modifier manually (Numbers ON) -> marks as customized
    fireEvent.click(numsCheckbox);
    expect(numsCheckbox.checked).toBe(true);
    expect(screen.getByText(/\(Customized Modifiers\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Custom Modifiers/i)).toBeInTheDocument();

    // 3. Switch to Beginner tier -> resets all modifiers to Beginner baseline (all false) & clears customized indicator
    fireEvent.click(screen.getByRole('radio', { name: /Beginner/i }));
    expect(punctCheckbox.checked).toBe(false);
    expect(numsCheckbox.checked).toBe(false);
    expect(capsCheckbox.checked).toBe(false);
    expect(screen.queryByText(/\(Customized Modifiers\)/i)).not.toBeInTheDocument();

    // 4. Override modifier in Beginner (Punctuation ON) -> marks as customized again
    fireEvent.click(punctCheckbox);
    expect(punctCheckbox.checked).toBe(true);
    expect(screen.getByText(/\(Customized Modifiers\)/i)).toBeInTheDocument();

    // 5. Switch to Expert tier -> consistently reapplies Expert baseline (all true) & clears customized indicator
    fireEvent.click(screen.getByRole('radio', { name: /Expert/i }));
    expect(punctCheckbox.checked).toBe(true);
    expect(numsCheckbox.checked).toBe(true);
    expect(capsCheckbox.checked).toBe(true);
    expect(screen.queryByText(/\(Customized Modifiers\)/i)).not.toBeInTheDocument();

    // 6. Start test: activeConfig strictly reflects the exact displayed modifier state
    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });

    const activeConfig = onStartMock.mock.calls[0]![0];
    expect(activeConfig.difficulty).toBe('expert');
    expect(activeConfig.punctuation).toBe(true);
    expect(activeConfig.numbers).toBe(true);
    expect(activeConfig.capitalization).toBe(true);
  });

  it('synchronously protects against duplicate start actions across rapid clicks and keydowns (REV-11)', async () => {
    const onStartMock = vi.fn();
    renderConfigurator({ onStart: onStartMock });

    const store = useTypingEngineStore.getState();
    const initSpy = vi.spyOn(store, 'initializeSession');

    const startBtn = screen.getByRole('button', { name: /Start Typing Test/i });

    // Rapid synchronous burst: 3 button clicks and 2 Enter keydowns fired synchronously
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.click(startBtn);
    fireEvent.keyDown(window, { key: 'Enter' });

    await waitFor(() => {
      expect(onStartMock).toHaveBeenCalledTimes(1);
    });

    // Verify engine was initialized exactly once
    expect(initSpy).toHaveBeenCalledTimes(1);
    // Verify start button is disabled while starting
    expect(startBtn).toBeDisabled();

    initSpy.mockRestore();
  });

  it('supports keyboard shortcuts: Enter launches test and Ctrl+1 returns to dashboard', () => {
    const onCancelMock = vi.fn();
    const onStartMock = vi.fn();
    renderConfigurator({ onCancel: onCancelMock, onStart: onStartMock });

    // Ctrl+1
    fireEvent.keyDown(window, { key: '1', ctrlKey: true });
    expect(onCancelMock).toHaveBeenCalledTimes(1);

    // Enter
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onStartMock).toHaveBeenCalledTimes(1);
  });
});
