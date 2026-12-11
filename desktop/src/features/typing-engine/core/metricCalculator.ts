/**
 * Metric Calculator for Typing Trainer Headless Engine (Stage 2.5.0)
 *
 * Implements canonical typing speed, accuracy, and consistency calculation formulas:
 * - Standard 5-character word convention (Gross WPM = (N_total / 5) / t_minutes)
 * - 5-stroke word penalty for uncorrected errors (Net WPM = ((N_total / 5) - E_uncorrected) / t_minutes)
 * - Keystroke Accuracy (Accuracy% = (N_correct / N_total) * 100)
 * - Cadence Consistency based on standard deviation of 1-second Net WPM intervals
 *
 * All functions are pure, deterministic, and free of side effects.
 */

export interface MetricInput {
  totalStrokes: number;       // N_total: total character inputs (strictly excludes Backspace)
  correctStrokes: number;     // N_correct
  incorrectStrokes: number;   // N_incorrect
  uncorrectedErrors: number;  // E_uncorrected
  elapsedSeconds: number;     // Active elapsed time in seconds
}

export interface MetricOutput {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
}

/**
 * Rounds a number to a single decimal place.
 */
export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Calculates Gross Words Per Minute.
 * Formula: ((N_total / 5) / (t_seconds / 60))
 * Returns 0.0 if elapsed time <= 0 or total strokes == 0.
 */
export function calculateGrossWpm(totalStrokes: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || totalStrokes <= 0) {
    return 0.0;
  }
  const minutes = elapsedSeconds / 60.0;
  const wordsTyped = totalStrokes / 5.0;
  const wpm = wordsTyped / minutes;
  return roundToOneDecimal(wpm);
}

/**
 * Calculates Net Words Per Minute with the standard 5-stroke word penalty.
 * Formula: max(0.0, ((N_total / 5) - E_uncorrected) / (t_seconds / 60))
 * Returns 0.0 if elapsed time <= 0. Floored at 0.0 WPM.
 */
export function calculateNetWpm(
  totalStrokes: number,
  uncorrectedErrors: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0) {
    return 0.0;
  }
  const minutes = elapsedSeconds / 60.0;
  const grossWords = totalStrokes / 5.0;
  const penalizedWords = grossWords - uncorrectedErrors;
  const netWpm = Math.max(0.0, penalizedWords / minutes);
  return roundToOneDecimal(netWpm);
}

/**
 * Calculates Keystroke Accuracy Percentage.
 * Formula: (N_correct / N_total) * 100
 * Returns 100.0 if N_total == 0 (clean initial state, zero divide-by-zero).
 * Clamped between 0.0% and 100.0%.
 */
export function calculateAccuracy(correctStrokes: number, totalStrokes: number): number {
  if (totalStrokes <= 0) {
    return 100.0;
  }
  const ratio = (correctStrokes / totalStrokes) * 100.0;
  const clamped = Math.max(0.0, Math.min(100.0, ratio));
  return roundToOneDecimal(clamped);
}

export interface ConsistencyEvaluation {
  consistency: number | null;
  insufficientSamples: boolean;
  sampleCount: number;
}

/**
 * Calculates Cadence Consistency Percentage from inter-keystroke intervals (IKIs in ms)
 * in strict accordance with TYPING_CALCULATION_SPECIFICATION.md Section 3.5.
 *
 * Mathematical specification:
 * - Consistency% = max(0, min(100, round(100 - (CV * 100))))
 *   where CV = sigma_filtered / mu_filtered (Coefficient of Variation)
 *   evaluated using Population Standard Deviation (divisor N, per REV-15A Product Owner Decision)
 *
 * Operational rules:
 * 1. Minimum Sample Size (N_filtered >= 10):
 *    At least 10 valid inter-keystroke intervals are required.
 *    Returns null with insufficientSamples = true if fewer than 10 valid intervals exist.
 * 2. Valid IKI Lower Bound (>= 20ms inclusive):
 *    Hardware switch debounce, key chatter, and intervals < 20ms are excluded as invalid.
 * 3. Outlier Rejection (<= 3 * median inclusive and <= 2000ms):
 *    Any individual interval where IKI > 2000ms or IKI > 3 * median(IKI) is rejected as an anomaly.
 *    The 3 * median boundary is inclusive (intervals exactly equal to 3 * median are retained).
 * 4. Output Clamping & Rounding:
 *    Clamped within [0, 100] and rounded to integer.
 *    If CV >= 1.0, evaluates to 0 (0.0%).
 */
export function calculateConsistencyFromIkis(ikis: number[]): ConsistencyEvaluation {
  if (!ikis || ikis.length < 10) {
    return {
      consistency: null,
      insufficientSamples: true,
      sampleCount: ikis ? ikis.length : 0,
    };
  }

  // 1. Valid IKI lower bound: 20ms inclusive (hardware debounce / key chatter rejection)
  const validIkis = ikis.filter((val) => typeof val === 'number' && Number.isFinite(val) && val >= 20);
  if (validIkis.length < 10) {
    return {
      consistency: null,
      insufficientSamples: true,
      sampleCount: validIkis.length,
    };
  }

  // 2. Calculate median of valid intervals
  const sorted = [...validIkis].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 !== 0 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  const outlierThreshold = Math.min(2000, 3 * median);

  // 3. Reject outliers (> 2000ms or > 3 * median). The 3 * median bound is inclusive.
  const filtered = validIkis.filter((val) => val <= outlierThreshold);

  if (filtered.length < 10) {
    return {
      consistency: null,
      insufficientSamples: true,
      sampleCount: filtered.length,
    };
  }

  // 4. Sample mean
  const sum = filtered.reduce((acc, val) => acc + val, 0);
  const mean = sum / filtered.length;
  if (mean <= 0) {
    return {
      consistency: null,
      insufficientSamples: true,
      sampleCount: filtered.length,
    };
  }

  // 5. Population variance (divisor N, per REV-15A Product Owner Decision)
  const sumSquaredDiffs = filtered.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0);
  const populationVariance = sumSquaredDiffs / filtered.length;
  const stdDev = Math.sqrt(populationVariance);

  // 6. CV and Consistency% clamped to [0, 100]
  const cv = stdDev / mean;
  const rawConsistency = 100.0 - cv * 100.0;
  const clampedConsistency = Math.max(0, Math.min(100, Math.round(rawConsistency)));

  return {
    consistency: clampedConsistency,
    insufficientSamples: false,
    sampleCount: filtered.length,
  };
}

/**
 * Calculates Cadence Consistency Percentage.
 * Accepts an array of intervals (IKIs in ms or pacing intervals).
 * Returns null if fewer than 10 valid intervals exist (insufficient samples).
 */
export function calculateConsistency(intervals: number[]): number | null {
  const result = calculateConsistencyFromIkis(intervals);
  return result.consistency;
}

/**
 * Convenience composite calculator evaluating Gross WPM, Net WPM, and Accuracy.
 */
export function calculateMetrics(input: MetricInput): MetricOutput {
  return {
    grossWpm: calculateGrossWpm(input.totalStrokes, input.elapsedSeconds),
    netWpm: calculateNetWpm(input.totalStrokes, input.uncorrectedErrors, input.elapsedSeconds),
    accuracy: calculateAccuracy(input.correctStrokes, input.totalStrokes),
  };
}
