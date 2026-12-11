/**
 * SCR-201: Typing Test Configurator (Stage 2.5.2)
 *
 * Implements the approved configuration screen conforming to TEST_CONFIGURATION_SPECIFICATION.md.
 * Allows typists to select duration (15s, 30s, 60s PB benchmark, 120s, custom),
 * corpus category (Common Words, Quotes, Code, Custom), difficulty tiers, and modifiers.
 *
 * Enforces validation, duplicate start prevention, and seamless handoff to the headless typing engine.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  BookOpen,
  Award,
  Sliders,
  Play,
  ArrowLeft,
  Trophy,
  AlertCircle,
  Code,
  FileText,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { dashboardService } from '@/services/api/dashboardService';
import { useTypingEngineStore } from '../../typing-engine';
import {
  DURATION_OPTIONS,
  CORPUS_OPTIONS,
  DIFFICULTY_OPTIONS,
  getBenchmarkCategory,
  getNormalizedPassage,
  isOfficialBenchmarkEligible,
} from '../corpora/standardCorpora';
import type {
  ActiveTestConfig,
  CorpusCategory,
  DifficultyTier,
  TestDurationPreset,
  TypingTestConfiguratorProps,
} from '../types';

export const TypingTestConfigurator: React.FC<TypingTestConfiguratorProps> = ({
  initialDuration = 60,
  initialCorpus = 'common',
  initialDifficulty = 'intermediate',
  initialCustomText = '',
  onStart,
  onCancel,
  className = '',
}) => {
  const navigate = useNavigate();
  const customTextareaRef = useRef<HTMLTextAreaElement>(null);

  // State: Duration
  const [durationPreset, setDurationPreset] = useState<TestDurationPreset | 'custom'>(() => {
    if ([15, 30, 60, 120].includes(initialDuration)) {
      return initialDuration as TestDurationPreset;
    }
    return 'custom';
  });
  const [duration, setDuration] = useState<number>(initialDuration);
  const [customDurationInput, setCustomDurationInput] = useState<string>(
    [15, 30, 60, 120].includes(initialDuration) ? '60' : initialDuration.toString()
  );

  // State: Corpus & Difficulty
  const [corpus, setCorpus] = useState<CorpusCategory>(initialCorpus);
  const [difficulty, setDifficulty] = useState<DifficultyTier>(initialDifficulty);

  // State: Modifiers (Defaults derived from Intermediate tier)
  const [punctuation, setPunctuation] = useState<boolean>(true);
  const [numbers, setNumbers] = useState<boolean>(false);
  const [capitalization, setCapitalization] = useState<boolean>(true);
  const [paceCar, setPaceCar] = useState<boolean>(false);
  const [hasCustomizedModifiers, setHasCustomizedModifiers] = useState<boolean>(false);

  // State: Custom Text & Validation
  const [customText, setCustomText] = useState<string>(initialCustomText);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const isStartingRef = useRef<boolean>(false);
  const [personalBests, setPersonalBests] = useState<{
    best15sWpm: number | null;
    best60sWpm: number | null;
  }>({ best15sWpm: null, best60sWpm: null });

  // Load separate category Personal Bests cleanly (fail gracefully offline)
  useEffect(() => {
    let isMounted = true;
    dashboardService
      .getDashboardSummary()
      .then((summary) => {
        if (!isMounted || !summary?.personalBests) {
          return;
        }
        const next15 = summary.personalBests.best15sWpm ?? null;
        const next60 = summary.personalBests.best60sWpm ?? null;
        if (next15 !== null || next60 !== null) {
          setPersonalBests({
            best15sWpm: next15,
            best60sWpm: next60,
          });
        }
      })
      .catch(() => {
        // Offline or initial launch; skip PB display safely
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Difficulty Tier Change Handler: updates baseline modifier defaults
  const handleDifficultyChange = (newTier: DifficultyTier) => {
    setDifficulty(newTier);
    const meta = DIFFICULTY_OPTIONS.find((d) => d.tier === newTier);
    if (meta) {
      setPunctuation(meta.punctuationDefault);
      setNumbers(meta.numbersDefault);
      setCapitalization(meta.capitalizationDefault);
      setHasCustomizedModifiers(false);
    }
  };

  // Duration Preset Change Handler
  const handleDurationPresetSelect = (preset: TestDurationPreset | 'custom') => {
    setDurationPreset(preset);
    setValidationError(null);
    if (preset !== 'custom') {
      setDuration(preset);
    } else {
      const parsed = parseInt(customDurationInput, 10);
      setDuration(isNaN(parsed) ? 60 : Math.min(300, Math.max(10, parsed)));
    }
  };

  // Custom Duration Blur / Clamp
  const handleCustomDurationBlur = () => {
    const val = parseInt(customDurationInput, 10);
    if (isNaN(val) || val < 10) {
      setCustomDurationInput('10');
      setDuration(10);
    } else if (val > 300) {
      setCustomDurationInput('300');
      setDuration(300);
    } else {
      setDuration(val);
    }
  };

  const handleCustomDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setCustomDurationInput(raw);
    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed) && parsed >= 10 && parsed <= 300) {
      setDuration(parsed);
      setValidationError(null);
    }
  };

  // Return to Dashboard Action
  const handleReturnToDashboard = useCallback(() => {
    if (onCancel) {
      onCancel();
    } else {
      navigate('/');
    }
  }, [onCancel, navigate]);

  // Start Test Action with Validation and Handoff
  const handleStartTest = useCallback(() => {
    // REV-11: Synchronous atomic guard against duplicate initializations
    if (isStartingRef.current) {
      return;
    }

    setValidationError(null);

    // Validate Custom Text
    if (corpus === 'custom') {
      if (!customText.trim()) {
        setValidationError('Please enter or paste custom practice text before starting.');
        customTextareaRef.current?.focus();
        return;
      }
    }

    // Validate Duration
    if (duration < 10 || duration > 300) {
      setValidationError('Test duration must be between 10 and 300 seconds.');
      return;
    }

    // Atomically set lock synchronously before React re-render
    isStartingRef.current = true;
    setIsStarting(true);

    try {
      // 1. Retrieve and normalize passage according to corpus mode & modifiers (GAP-01)
      const normalizedPassage = getNormalizedPassage(corpus, difficulty, customText, {
        punctuation,
        numbers,
        capitalization,
      });

      if (!normalizedPassage || normalizedPassage.length === 0) {
        setValidationError('Selected passage is empty after normalization. Please check input text.');
        isStartingRef.current = false;
        setIsStarting(false);
        return;
      }

      // 2. Hand off configuration to headless typing engine store
      const engineStore = useTypingEngineStore.getState();
      if (engineStore.engineState !== 'IDLE') {
        engineStore.resetSession();
      }

      engineStore.initializeSession(normalizedPassage, {
        mode: 'typing-test',
        targetDurationSeconds: duration,
        smartAutoAdvance: corpus === 'code',
        allowPause: true,
      });

      // 3. Construct active configuration payload
      const isBenchmark = isOfficialBenchmarkEligible(duration, corpus);
      const activeConfig: ActiveTestConfig = {
        duration,
        durationPreset,
        corpus,
        difficulty,
        punctuation,
        numbers,
        capitalization,
        paceCar,
        passage: normalizedPassage,
        isOfficialBenchmark: isBenchmark,
      };

      // 4. Delegate to caller onStart or navigate
      if (onStart) {
        onStart(activeConfig);
      }
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'An error occurred while preparing the typing test session.'
      );
      isStartingRef.current = false;
      setIsStarting(false);
    }
  }, [
    corpus,
    customText,
    duration,
    durationPreset,
    difficulty,
    punctuation,
    numbers,
    capitalization,
    paceCar,
    onStart,
  ]);

  // Global Keyboard Shortcuts (Ctrl+1: Dashboard, Enter: Start test)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+1: Return to Dashboard
      if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        handleReturnToDashboard();
        return;
      }

      // Enter to start test (only when not actively typing multiline text inside custom textarea)
      if (e.key === 'Enter') {
        const isTextareaFocused = document.activeElement === customTextareaRef.current;
        if (!isTextareaFocused || e.ctrlKey) {
          e.preventDefault();
          handleStartTest();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleReturnToDashboard, handleStartTest]);

  // Dynamic preview text snippet & benchmark category alignment (PO-253-07 Option B & GAP-01)
  const previewSnippet = getNormalizedPassage(corpus, difficulty, customText, {
    punctuation,
    numbers,
    capitalization,
  }).slice(0, 140);
  const benchmarkCategory = getBenchmarkCategory(duration);
  const isOfficialPB = isOfficialBenchmarkEligible(duration, corpus);
  const activeCategoryBestWpm =
    isOfficialPB && benchmarkCategory === 'best15sWpm'
      ? personalBests.best15sWpm
      : isOfficialPB && benchmarkCategory === 'best60sWpm'
      ? personalBests.best60sWpm
      : null;

  return (
    <div
      className={`w-full max-w-4xl mx-auto px-4 py-6 md:py-8 transition-colors ${className}`}
      data-testid="scr-201-configurator"
    >
      {/* Top Breadcrumb & Return Action */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handleReturnToDashboard}
          className="inline-flex items-center gap-1.5 text-xs md:text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1.5 py-1"
          aria-label="Return to Dashboard"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Dashboard</span>
          <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded border border-slate-200 dark:border-slate-700">
            Ctrl+1
          </kbd>
        </button>

        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">SCR-201 • Arena Setup</span>
      </div>

      {/* Main Configuration Card Container (920px Standard Stage) */}
      <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-xl overflow-hidden">
        {/* Card Header */}
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Configure Your Typing Test
              </CardTitle>
              <CardDescription className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Customize duration, vocabulary, and difficulty parameters before starting.
              </CardDescription>
            </div>

            {/* Official PB Badge */}
            {isOfficialPB && (
              <div className="flex flex-col sm:items-end gap-1 self-start sm:self-auto">
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded-full shadow-sm"
                  data-testid="official-pb-indicator"
                  title={
                    benchmarkCategory === 'best15sWpm'
                      ? 'Eligible for official 15s Sprint Personal Best records (best15sWpm; requires ≥ 95% accuracy, no pause limit)'
                      : 'Eligible for official 60s Standard Personal Best records (best60sWpm; requires ≥ 95% accuracy, ≤ 2 pauses, ≤ 60s paused)'
                  }
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {benchmarkCategory === 'best15sWpm'
                      ? 'Eligible for Official PB (15s Sprint • ≥95% Acc • No Pause Limit)'
                      : 'Eligible for Official PB (60s Standard • ≥95% Acc • ≤2 Pauses)'}
                  </span>
                </div>
                {activeCategoryBestWpm !== null && (
                  <span
                    className="text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-300 px-1"
                    data-testid="category-current-pb"
                  >
                    {benchmarkCategory === 'best15sWpm'
                      ? `Current 15s Sprint PB: ${activeCategoryBestWpm.toFixed(1)} WPM`
                      : `Current 60s Standard PB: ${activeCategoryBestWpm.toFixed(1)} WPM`}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* First-Time User Recommendation Banner */}
          <div className="mt-4 p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 rounded-lg flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Recommended for official benchmarks:</span> 60-Second
              Standard Benchmark (≤2 pauses, ≤60s paused) or 15-Second Sprint (no pause limit) on Common Words or Quotes (≥95% accuracy).
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 md:p-6 space-y-6">
          {/* SECTION 1: TEST DURATION */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-500" />
                01. Test Duration
              </label>
              <span
                data-testid="active-duration-display"
                className="text-xs font-mono text-slate-500 dark:text-slate-400"
              >
                Active: <span className="font-semibold text-slate-800 dark:text-slate-200">{duration} Seconds</span>
              </span>
            </div>

            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
              role="radiogroup"
              aria-label="Test Duration Presets"
            >
              {DURATION_OPTIONS.map((opt) => {
                const isSelected = durationPreset === opt.preset;
                return (
                  <button
                    key={opt.preset}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleDurationPresetSelect(opt.preset)}
                    className={`relative p-3 rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100 shadow-sm ring-1 ring-blue-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{opt.label}</span>
                      {opt.isBenchmark && <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.sublabel}</p>
                  </button>
                );
              })}
            </div>

            {/* Custom Duration Input */}
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                role="radio"
                aria-checked={durationPreset === 'custom'}
                onClick={() => handleDurationPresetSelect('custom')}
                className={`text-xs font-medium px-3 py-1.5 rounded-md border transition-colors cursor-pointer ${
                  durationPreset === 'custom'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Custom Duration
              </button>

              {durationPreset === 'custom' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="10"
                    max="300"
                    value={customDurationInput}
                    onChange={handleCustomDurationChange}
                    onBlur={handleCustomDurationBlur}
                    className="w-20 px-2 py-1 text-xs font-mono font-semibold text-center border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="Custom Duration in Seconds (10-300)"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">Seconds (10 to 300s)</span>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: TEXT CORPUS SOURCE */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                02. Text Corpus Source
              </label>
              <span
                data-testid="active-corpus-display"
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                Mode: <span className="font-semibold text-slate-700 dark:text-slate-300 capitalize">{corpus}</span>
              </span>
            </div>

            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
              role="radiogroup"
              aria-label="Text Corpus Options"
            >
              {CORPUS_OPTIONS.map((opt) => {
                const isSelected = corpus === opt.id;
                const IconComponent =
                  opt.id === 'code' ? Code : opt.id === 'custom' ? FileText : BookOpen;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setCorpus(opt.id);
                      setValidationError(null);
                    }}
                    className={`p-3 rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 shadow-sm ring-1 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <IconComponent className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-semibold text-sm">{opt.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-tight">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom Textarea if Custom corpus selected */}
            {corpus === 'custom' && (
              <div className="mt-3.5 space-y-2" data-testid="custom-text-section">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Paste or Enter Custom Literature
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {customText.length} Characters • D-07 Zero Silent Loss
                  </span>
                </div>
                <textarea
                  ref={customTextareaRef}
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Paste or type your custom practice literature here (exact line breaks, trailing spaces, and newlines will be preserved)..."
                  rows={4}
                  className="w-full p-3 font-mono text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                  aria-label="Custom Practice Literature Text Area"
                />
              </div>
            )}
          </div>

          {/* SECTION 3: DIFFICULTY TIER */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-500" />
                03. Difficulty Tier
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tier: <span className="font-semibold text-slate-700 dark:text-slate-300 capitalize">{difficulty}</span>
              </span>
            </div>

            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
              role="radiogroup"
              aria-label="Difficulty Tiers"
            >
              {DIFFICULTY_OPTIONS.map((opt) => {
                const isSelected = difficulty === opt.tier;
                return (
                  <button
                    key={opt.tier}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleDifficultyChange(opt.tier)}
                    className={`p-3 rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 shadow-sm ring-1 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="font-semibold text-sm block">{opt.label}</span>
                    <span className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300 font-medium">
                      {opt.wordLength}
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-tight">
                      {opt.casing}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 4: ADDITIONAL MODIFIERS & PACE CAR */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-purple-500" />
                04. Additional Modifiers
              </label>
              {hasCustomizedModifiers && (
                <span className="text-xs text-purple-600 dark:text-purple-400 font-semibold">
                  (Customized Modifiers)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* Punctuation */}
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={punctuation}
                  onChange={(e) => {
                    setPunctuation(e.target.checked);
                    setHasCustomizedModifiers(true);
                  }}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Punctuation</span>
              </label>

              {/* Numbers */}
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={numbers}
                  onChange={(e) => {
                    setNumbers(e.target.checked);
                    setHasCustomizedModifiers(true);
                  }}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Numbers</span>
              </label>

              {/* Capitalization */}
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={capitalization}
                  onChange={(e) => {
                    setCapitalization(e.target.checked);
                    setHasCustomizedModifiers(true);
                  }}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Capitalization</span>
              </label>

              {/* Pace Car */}
              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={paceCar}
                  onChange={(e) => setPaceCar(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Pace Car Shadow</span>
              </label>
            </div>
          </div>

          {/* SECTION 5: ACTIVE CONFIGURATION SUMMARY & PREVIEW */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700/60 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-400">ACTIVE SELECTION:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {benchmarkCategory === 'best15sWpm' && isOfficialPB
                    ? '15s Sprint PB'
                    : benchmarkCategory === 'best60sWpm' && isOfficialPB
                    ? '60s Official Benchmark'
                    : `${duration}s Practice`}{' '}
                  •{' '}
                  {CORPUS_OPTIONS.find((c) => c.id === corpus)?.label} •{' '}
                  {DIFFICULTY_OPTIONS.find((d) => d.tier === difficulty)?.label} Tier
                  {hasCustomizedModifiers && ' • Custom Modifiers'}
                </span>
              </div>

              {/* Snippet Preview */}
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900/60 p-2.5 rounded border border-slate-200 dark:border-slate-800 truncate">
                <span className="text-slate-400 dark:text-slate-500 select-none mr-1">Preview:</span>
                &ldquo;{previewSnippet}&hellip;&rdquo;
              </div>
            </div>
          </div>

          {/* Validation Error Alert */}
          {validationError && (
            <div
              className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs rounded-lg flex items-center gap-2"
              role="alert"
              aria-live="assertive"
              data-testid="configurator-validation-error"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* SECTION 6: ACTIONS */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleReturnToDashboard}
              className="w-full sm:w-auto text-xs px-4 py-2"
            >
              Cancel
            </Button>

            <Button
              type="button"
              onClick={handleStartTest}
              disabled={isStarting || (corpus === 'custom' && !customText.trim())}
              className="w-full sm:w-[260px] h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all rounded-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="start-test-button"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isStarting ? 'Preparing Test...' : 'Start Typing Test'}</span>
              <kbd className="ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-blue-700/60 text-white/90 rounded border border-blue-400/30">
                Enter
              </kbd>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Status Bar Footnote */}
      <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400 space-x-3">
        <span>
          <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            Enter
          </kbd>{' '}
          Start Test
        </span>
        <span>•</span>
        <span>
          <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            Tab
          </kbd>{' '}
          Navigate Options
        </span>
        <span>•</span>
        <span>
          <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            Ctrl+1
          </kbd>{' '}
          Dashboard
        </span>
      </div>
    </div>
  );
};

export default TypingTestConfigurator;
