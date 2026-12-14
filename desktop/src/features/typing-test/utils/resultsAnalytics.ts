/**
 * Results Analytics & Touch-Typing Diagnostics (Stage 2.5.2 Step 4)
 *
 * Implements deterministic diagnostic analysis, touch-typing reach identification,
 * personal best eligibility evaluation, and gamification XP calculation.
 */

import type { KeyTelemetrySummary } from '../../typing-engine/types';
import {
  BENCHMARK_MIN_ACCURACY,
  STANDARD_BENCHMARK_DURATION_SECONDS,
  STANDARD_BENCHMARK_MAX_CUMULATIVE_PAUSE_SECONDS,
  STANDARD_BENCHMARK_MAX_PAUSES,
  type BenchmarkCategory,
  getBenchmarkCategory,
  hasCompletedBenchmarkDuration,
  isApprovedBenchmarkCorpus,
  isApprovedBenchmarkMode,
} from '../corpora/standardCorpora';

export type { BenchmarkCategory };

// ==========================================
// Touch-Typing Reach Reference Map
// ==========================================

export interface KeyReachMapping {
  finger: string;
  hand: 'Left' | 'Right';
  row: 'Number' | 'Top' | 'Home' | 'Bottom';
  description: string;
}

export const KEY_REACH_MAP: Record<string, KeyReachMapping> = {
  // Left Pinky
  '`': { finger: 'Pinky', hand: 'Left', row: 'Number', description: 'left pinky backtick reach' },
  '1': { finger: 'Pinky', hand: 'Left', row: 'Number', description: 'left pinky number reach' },
  'q': { finger: 'Pinky', hand: 'Left', row: 'Top', description: 'left pinky upper-row reach' },
  'a': { finger: 'Pinky', hand: 'Left', row: 'Home', description: 'left pinky home row' },
  'z': { finger: 'Pinky', hand: 'Left', row: 'Bottom', description: 'left pinky bottom-row reach' },
  // Left Ring
  '2': { finger: 'Ring', hand: 'Left', row: 'Number', description: 'left ring number reach' },
  'w': { finger: 'Ring', hand: 'Left', row: 'Top', description: 'left ring upper-row reach' },
  's': { finger: 'Ring', hand: 'Left', row: 'Home', description: 'left ring home row' },
  'x': { finger: 'Ring', hand: 'Left', row: 'Bottom', description: 'left ring bottom-row reach' },
  // Left Middle
  '3': { finger: 'Middle', hand: 'Left', row: 'Number', description: 'left middle number reach' },
  'e': { finger: 'Middle', hand: 'Left', row: 'Top', description: 'left middle upper-row reach' },
  'd': { finger: 'Middle', hand: 'Left', row: 'Home', description: 'left middle home row' },
  'c': { finger: 'Middle', hand: 'Left', row: 'Bottom', description: 'left middle bottom-row reach' },
  // Left Index
  '4': { finger: 'Index', hand: 'Left', row: 'Number', description: 'left index number reach' },
  '5': { finger: 'Index', hand: 'Left', row: 'Number', description: 'left index number stretch' },
  'r': { finger: 'Index', hand: 'Left', row: 'Top', description: 'left index upper-row reach' },
  't': { finger: 'Index', hand: 'Left', row: 'Top', description: 'left index upper-row stretch' },
  'f': { finger: 'Index', hand: 'Left', row: 'Home', description: 'left index home row' },
  'g': { finger: 'Index', hand: 'Left', row: 'Home', description: 'left index lateral stretch' },
  'v': { finger: 'Index', hand: 'Left', row: 'Bottom', description: 'left index bottom-row reach' },
  'b': { finger: 'Index', hand: 'Left', row: 'Bottom', description: 'left index bottom-row diagonal stretch' },
  // Thumbs
  ' ': { finger: 'Thumb', hand: 'Right', row: 'Bottom', description: 'thumb spacebar' },
  'Space': { finger: 'Thumb', hand: 'Right', row: 'Bottom', description: 'thumb spacebar' },
  // Right Index
  '6': { finger: 'Index', hand: 'Right', row: 'Number', description: 'right index number stretch' },
  '7': { finger: 'Index', hand: 'Right', row: 'Number', description: 'right index number reach' },
  'y': { finger: 'Index', hand: 'Right', row: 'Top', description: 'right index upper-row stretch' },
  'u': { finger: 'Index', hand: 'Right', row: 'Top', description: 'right index upper-row reach' },
  'h': { finger: 'Index', hand: 'Right', row: 'Home', description: 'right index lateral stretch' },
  'j': { finger: 'Index', hand: 'Right', row: 'Home', description: 'right index home row' },
  'n': { finger: 'Index', hand: 'Right', row: 'Bottom', description: 'right index bottom-row stretch' },
  'm': { finger: 'Index', hand: 'Right', row: 'Bottom', description: 'right index bottom-row reach' },
  // Right Middle
  '8': { finger: 'Middle', hand: 'Right', row: 'Number', description: 'right middle number reach' },
  'i': { finger: 'Middle', hand: 'Right', row: 'Top', description: 'right middle upper-row reach' },
  'k': { finger: 'Middle', hand: 'Right', row: 'Home', description: 'right middle home row' },
  ',': { finger: 'Middle', hand: 'Right', row: 'Bottom', description: 'right middle bottom-row reach' },
  // Right Ring
  '9': { finger: 'Ring', hand: 'Right', row: 'Number', description: 'right ring number reach' },
  'o': { finger: 'Ring', hand: 'Right', row: 'Top', description: 'right ring upper-row reach' },
  'l': { finger: 'Ring', hand: 'Right', row: 'Home', description: 'right ring home row' },
  '.': { finger: 'Ring', hand: 'Right', row: 'Bottom', description: 'right ring bottom-row reach' },
  // Right Pinky
  '0': { finger: 'Pinky', hand: 'Right', row: 'Number', description: 'right pinky number reach' },
  '-': { finger: 'Pinky', hand: 'Right', row: 'Number', description: 'right pinky hyphen reach' },
  '=': { finger: 'Pinky', hand: 'Right', row: 'Number', description: 'right pinky equals reach' },
  'p': { finger: 'Pinky', hand: 'Right', row: 'Top', description: 'right pinky upper-row reach' },
  '[': { finger: 'Pinky', hand: 'Right', row: 'Top', description: 'right pinky bracket reach' },
  ']': { finger: 'Pinky', hand: 'Right', row: 'Top', description: 'right pinky bracket reach' },
  ';': { finger: 'Pinky', hand: 'Right', row: 'Home', description: 'right pinky home row' },
  '\'': { finger: 'Pinky', hand: 'Right', row: 'Home', description: 'right pinky apostrophe reach' },
  '/': { finger: 'Pinky', hand: 'Right', row: 'Bottom', description: 'right pinky bottom-row reach' },
  'Enter': { finger: 'Pinky', hand: 'Right', row: 'Home', description: 'right pinky enter reach' },
};

// ==========================================
// Weak-Key Extraction Helper
// ==========================================

export interface WeakKeyAnalysis {
  keyChar: string;
  opportunities: number;
  errors: number;
  errorRate: number; // 0 to 100
  accuracy: number;  // 0 to 100
  reach?: KeyReachMapping;
}

export function extractWeakKeys(summaries?: KeyTelemetrySummary[]): WeakKeyAnalysis[] {
  if (!summaries || summaries.length === 0) return [];

  return summaries
    .filter((s) => s.errors > 0 && s.opportunities > 0 && s.errors / s.opportunities > 0.05)
    .map((s) => {
      const errorRate = (s.errors / s.opportunities) * 100;
      const accuracy = Math.max(0, 100 - errorRate);
      const normalizedKey = s.keyChar.length === 1 ? s.keyChar.toLowerCase() : s.keyChar;
      return {
        keyChar: s.keyChar,
        opportunities: s.opportunities,
        errors: s.errors,
        errorRate: Math.round(errorRate * 10) / 10,
        accuracy: Math.round(accuracy * 10) / 10,
        reach: KEY_REACH_MAP[normalizedKey] || KEY_REACH_MAP[s.keyChar],
      };
    })
    .sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors);
}

// ==========================================
// Personal Best Evaluation Helper (PO-253-07 Option B)
// ==========================================

export interface PersonalBestCheckResult {
  isEligible: boolean;
  benchmarkCategory: BenchmarkCategory | null;
  previousBestWpm: number | null;
  ineligibilityReason?: string;
  isNewPersonalBest: boolean;
}

export function evaluatePersonalBest({
  duration,
  corpus,
  accuracy,
  pauseCount = 0,
  cumulativePauseSeconds = 0,
  durationSeconds,
  netWpm,
  sessionMode = 'TYPING_TEST',
  previousBest15sWpm = null,
  previousBest60sWpm = null,
}: {
  duration: number;
  corpus: string;
  accuracy: number;
  pauseCount?: number;
  cumulativePauseSeconds?: number;
  durationSeconds?: number;
  netWpm: number;
  sessionMode?: string;
  previousBest15sWpm?: number | null;
  previousBest60sWpm?: number | null;
}): PersonalBestCheckResult {
  // 1. Session mode check: Typing Test only (never LEARNING_MODE or DEVELOPER_MODE)
  if (!isApprovedBenchmarkMode(sessionMode)) {
    return {
      isEligible: false,
      benchmarkCategory: null,
      previousBestWpm: null,
      ineligibilityReason: 'Non-Typing Test mode (ineligible for official records)',
      isNewPersonalBest: false,
    };
  }

  // 2. Duration check: Approved categories are strictly 15s Sprint and 60s Standard
  const benchmarkCategory = getBenchmarkCategory(duration);
  if (benchmarkCategory === null) {
    return {
      isEligible: false,
      benchmarkCategory: null,
      previousBestWpm: null,
      ineligibilityReason: `${duration}s duration (PB requires 15s Sprint or 60s Standard benchmark)`,
      isNewPersonalBest: false,
    };
  }

  // 3. Corpus check: Approved standard corpora only (strict whitelist)
  if (!isApprovedBenchmarkCorpus(corpus)) {
    const lowerCorpus = corpus.trim().toLowerCase();
    const reason =
      lowerCorpus === 'custom'
        ? 'Custom text (ineligible for official records)'
        : lowerCorpus === 'code'
        ? 'Code syntax mode (ineligible for official records)'
        : 'Unapproved text corpus (ineligible for official records)';
    return {
      isEligible: false,
      benchmarkCategory: null,
      previousBestWpm: null,
      ineligibilityReason: reason,
      isNewPersonalBest: false,
    };
  }

  // 4. Actual duration completion check (REV-13 FE/BE parity: actual elapsed duration >= target - 1.0s)
  if (!hasCompletedBenchmarkDuration(duration, durationSeconds)) {
    return {
      isEligible: false,
      benchmarkCategory: null,
      previousBestWpm: null,
      ineligibilityReason: `Incomplete test duration (requires at least ${Math.max(0, duration - 1).toFixed(1)}s for ${duration}s benchmark)`,
      isNewPersonalBest: false,
    };
  }

  // 5. Accuracy gate: >= 95.0% for both 15s Sprint and 60s Standard
  if (!Number.isFinite(accuracy) || accuracy < BENCHMARK_MIN_ACCURACY) {
    return {
      isEligible: false,
      benchmarkCategory: null,
      previousBestWpm: null,
      ineligibilityReason: 'Accuracy below 95.0% threshold',
      isNewPersonalBest: false,
    };
  }

  // 5. Pause limits (PO-253-07 Option B):
  //    - 15s Sprint: no pause-count or cumulative pause-duration restriction
  //    - 60s Standard: <= 2 pauses and <= 60.0s cumulative pause duration
  if (duration === STANDARD_BENCHMARK_DURATION_SECONDS) {
    if (pauseCount > STANDARD_BENCHMARK_MAX_PAUSES) {
      return {
        isEligible: false,
        benchmarkCategory: null,
        previousBestWpm: null,
        ineligibilityReason: 'Exceeded pause allowance (>2 pauses)',
        isNewPersonalBest: false,
      };
    }
    if (cumulativePauseSeconds > STANDARD_BENCHMARK_MAX_CUMULATIVE_PAUSE_SECONDS) {
      return {
        isEligible: false,
        benchmarkCategory: null,
        previousBestWpm: null,
        ineligibilityReason: 'Exceeded pause duration (>60s paused)',
        isNewPersonalBest: false,
      };
    }
  }

  // 6. Disjoint Personal Best category lookup (15s Sprint <-> best15sWpm, 60s Standard <-> best60sWpm)
  const previousBestWpm =
    benchmarkCategory === 'best15sWpm' ? (previousBest15sWpm ?? null) : (previousBest60sWpm ?? null);
  const isNewPersonalBest = previousBestWpm === null || netWpm > previousBestWpm;

  return {
    isEligible: true,
    benchmarkCategory,
    previousBestWpm,
    isNewPersonalBest,
  };
}

// ==========================================
// Deterministic XP Preview (Aligned with Backend GamificationService — GAP-09)
// ==========================================

/**
 * Computes deterministic Base Effort XP matching GamificationService.calculateBaseXp:
 *   XP_base = round((correctCharacters / 5.0) * 0.2) + round((durationSeconds / 60.0) * 5.0)
 * Uses Math.round (half-up for non-negative values).
 */
export function calculateBaseXpPreview(correctCharacters: number, durationSeconds: number): number {
  const safeCorrectChars = Math.max(0, correctCharacters);
  const safeDurationSeconds = Math.max(0, durationSeconds);
  const wordsTyped = safeCorrectChars / 5.0;
  const wordComponent = Math.round(wordsTyped * 0.2);
  const activeMinutes = safeDurationSeconds / 60.0;
  const timeComponent = Math.round(activeMinutes * 5.0);
  return wordComponent + timeComponent;
}

/**
 * Returns authoritative D3/D5 accuracy multiplier matching GamificationService.getAccuracyMultiplier.
 */
export function getAccuracyMultiplierPreview(accuracyPercentage: number): number {
  if (accuracyPercentage >= 98.0) {
    return 1.5;
  }
  if (accuracyPercentage >= 95.0) {
    return 1.2;
  }
  if (accuracyPercentage >= 90.0) {
    return 1.0;
  }
  if (accuracyPercentage >= 80.0) {
    return 0.75;
  }
  return 0.5;
}

/**
 * Applies D5 daily diminishing returns schedule matching GamificationService.applyDiminishingReturns:
 * Attempts 1-3 -> 100%, 4-5 -> 50% (rounded half-up), 6+ -> 0 XP.
 */
export function applyDiminishingReturnsPreview(adjustedBaseXp: number, attemptNumberToday: number): number {
  const safeXp = Math.max(0, adjustedBaseXp);
  if (attemptNumberToday <= 3) {
    return safeXp;
  }
  if (attemptNumberToday <= 5) {
    return Math.round(safeXp * 0.5);
  }
  return 0;
}

/**
 * Client-side XP ESTIMATE only (never authoritative awarded XP until confirmed by backend response).
 * Removes unpersisted PB bonuses and aligns strictly to correctCharacters and GamificationService tiers.
 */
export function calculateXpEarned({
  correctCharacters,
  durationSeconds,
  accuracy,
}: {
  correctCharacters: number;
  durationSeconds: number;
  accuracy: number;
}): number {
  const baseXp = calculateBaseXpPreview(correctCharacters, durationSeconds);
  const multiplier = getAccuracyMultiplierPreview(accuracy);
  return Math.round(baseXp * multiplier);
}
