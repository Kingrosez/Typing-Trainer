/**
 * Unit Tests for Typing Engine Metric Calculator (Stage 2.5.0)
 *
 * Implements test specifications TC-ENG-01 through TC-ENG-04:
 * - TC-ENG-01: Zero Duration
 * - TC-ENG-02: Zero Input
 * - TC-ENG-03: 100% Error Rate
 * - TC-ENG-04: High WPM Precision
 * - Consistency Calculation with standard deviation and bounds clamping
 */

import { describe, it, expect } from 'vitest';
import {
  calculateGrossWpm,
  calculateNetWpm,
  calculateAccuracy,
  calculateConsistency,
  calculateConsistencyFromIkis,
  calculateMetrics,
} from '../core/metricCalculator';

describe('metricCalculator (Stage 2.5.0)', () => {
  describe('TC-ENG-01: Zero Duration', () => {
    it('returns 0.0 Gross WPM, 0.0 Net WPM, and 100.0% Accuracy when elapsed time is 0.0s', () => {
      const grossWpm = calculateGrossWpm(10, 0.0);
      const netWpm = calculateNetWpm(10, 0, 0.0);
      const accuracy = calculateAccuracy(10, 10);

      expect(grossWpm).toBe(0.0);
      expect(netWpm).toBe(0.0);
      expect(accuracy).toBe(100.0);
      expect(Number.isNaN(grossWpm)).toBe(false);
      expect(Number.isNaN(netWpm)).toBe(false);
    });

    it('returns 0.0 WPM when elapsed time is negative', () => {
      expect(calculateGrossWpm(25, -1.0)).toBe(0.0);
      expect(calculateNetWpm(25, 0, -1.0)).toBe(0.0);
    });
  });

  describe('TC-ENG-02: Zero Input', () => {
    it('returns 0.0 Gross WPM, 0.0 Net WPM, and 100.0% Accuracy when 0 characters are typed', () => {
      const metrics = calculateMetrics({
        totalStrokes: 0,
        correctStrokes: 0,
        incorrectStrokes: 0,
        uncorrectedErrors: 0,
        elapsedSeconds: 60.0,
      });

      expect(metrics.grossWpm).toBe(0.0);
      expect(metrics.netWpm).toBe(0.0);
      expect(metrics.accuracy).toBe(100.0);
    });
  });

  describe('TC-ENG-03: 100% Error Rate', () => {
    it('returns Accuracy = 0.0% and Net WPM floored at 0.0 WPM when all strokes are incorrect', () => {
      // 50 incorrect strokes typed in 60 seconds (10 gross words, but 10 uncorrected word errors)
      const totalStrokes = 50;
      const correctStrokes = 0;
      const uncorrectedErrors = 10; // 10 full words with errors
      const elapsedSeconds = 60.0;

      const grossWpm = calculateGrossWpm(totalStrokes, elapsedSeconds);
      const netWpm = calculateNetWpm(totalStrokes, uncorrectedErrors, elapsedSeconds);
      const accuracy = calculateAccuracy(correctStrokes, totalStrokes);

      expect(grossWpm).toBe(10.0); // (50 / 5) / 1 min = 10.0
      expect(netWpm).toBe(0.0); // max(0, 10 - 10) = 0.0
      expect(accuracy).toBe(0.0);
    });

    it('floors Net WPM at 0.0 when error penalties exceed gross words typed', () => {
      // 10 strokes typed (2 gross words), but 5 uncorrected errors assessed
      const netWpm = calculateNetWpm(10, 5, 60.0);
      expect(netWpm).toBe(0.0);
    });
  });

  describe('TC-ENG-04: High WPM Precision', () => {
    it('evaluates exactly 200.0 Gross WPM for 1,000 strokes in 60.0 seconds', () => {
      // Standard 5-character word convention: 1,000 strokes = 200 words. 200 words / 1.0 minute = 200.0 WPM
      const grossWpm = calculateGrossWpm(1000, 60.0);
      expect(grossWpm).toBe(200.0);
    });

    it('evaluates exactly 150.0 Gross WPM for 750 strokes in 60.0 seconds (12.5 strokes/sec)', () => {
      // Standard 150 WPM simulation (Correction A): 750 strokes in 60s
      const grossWpm = calculateGrossWpm(750, 60.0);
      expect(grossWpm).toBe(150.0);
    });

    it('evaluates sub-minute durations with precision', () => {
      // 100 strokes (20 words) in 15 seconds (0.25 minutes) = 80.0 WPM
      const grossWpm = calculateGrossWpm(100, 15.0);
      expect(grossWpm).toBe(80.0);
    });
  });

  describe('Cadence Consistency Percentage (REV-15 / D4 Section 3.5)', () => {
    it('returns null and insufficientSamples = true when fewer than 10 IKI samples exist', () => {
      expect(calculateConsistency([])).toBeNull();
      expect(calculateConsistency([150])).toBeNull();
      expect(calculateConsistency([150, 160, 155, 145, 150, 160, 155, 150, 145])).toBeNull(); // 9 samples

      const evalResult = calculateConsistencyFromIkis([150, 160, 155]);
      expect(evalResult.consistency).toBeNull();
      expect(evalResult.insufficientSamples).toBe(true);
      expect(evalResult.sampleCount).toBe(3);
    });

    it('enforces sample size boundary: N = 9 returns null while N = 10 computes consistency', () => {
      const nineSamples = Array(9).fill(100);
      const evalNine = calculateConsistencyFromIkis(nineSamples);
      expect(evalNine.consistency).toBeNull();
      expect(evalNine.insufficientSamples).toBe(true);
      expect(evalNine.sampleCount).toBe(9);
      expect(calculateConsistency(nineSamples)).toBeNull();

      const tenSamples = Array(10).fill(100);
      const evalTen = calculateConsistencyFromIkis(tenSamples);
      expect(evalTen.consistency).toBe(100);
      expect(evalTen.insufficientSamples).toBe(false);
      expect(evalTen.sampleCount).toBe(10);
      expect(calculateConsistency(tenSamples)).toBe(100);
    });

    it('rejects IKIs below 20ms as invalid intervals (hardware chatter rejection)', () => {
      // 10 samples provided, but one is 19ms (< 20ms lower bound)
      const ikisWithOneBelow = [19, 100, 100, 100, 100, 100, 100, 100, 100, 100];
      const evalBelow = calculateConsistencyFromIkis(ikisWithOneBelow);
      // Valid count is 9 (< 10), so returns insufficient samples
      expect(evalBelow.consistency).toBeNull();
      expect(evalBelow.insufficientSamples).toBe(true);
      expect(evalBelow.sampleCount).toBe(9);
      expect(calculateConsistency(ikisWithOneBelow)).toBeNull();

      // 11 samples provided with one 19ms sample: 19ms is excluded, leaving 10 valid samples
      const elevenWithOneBelow = [19, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100];
      const evalEleven = calculateConsistencyFromIkis(elevenWithOneBelow);
      expect(evalEleven.consistency).toBe(100);
      expect(evalEleven.insufficientSamples).toBe(false);
      expect(evalEleven.sampleCount).toBe(10);
      expect(calculateConsistency(elevenWithOneBelow)).toBe(100);
    });

    it('retains IKIs of exactly 20ms as valid intervals (inclusive lower bound)', () => {
      // 10 samples with one exactly at 20ms (valid bound: >= 20ms)
      const ikisWithExact20 = [20, 100, 100, 100, 100, 100, 100, 100, 100, 100];
      const evalExact20 = calculateConsistencyFromIkis(ikisWithExact20);
      // Median is 100, outlier threshold is min(2000, 3*100) = 300ms. 20ms is retained (20 <= 300).
      expect(evalExact20.insufficientSamples).toBe(false);
      expect(evalExact20.sampleCount).toBe(10);
      expect(evalExact20.consistency).not.toBeNull();
      expect(evalExact20.consistency).toBeGreaterThan(0);
    });

    it('retains IKIs of exactly 3 * median as valid intervals (inclusive upper bound)', () => {
      // 10 samples where median = 100ms. One sample is exactly 300ms (3 * median).
      const ikisWithExact3xMedian = [100, 100, 100, 100, 100, 100, 100, 100, 100, 300];
      const evalExact3x = calculateConsistencyFromIkis(ikisWithExact3xMedian);
      // Upper bound is inclusive (<= 3 * median), so 300ms is kept
      expect(evalExact3x.insufficientSamples).toBe(false);
      expect(evalExact3x.sampleCount).toBe(10);
      expect(evalExact3x.consistency).not.toBeNull();
    });

    it('rejects IKIs strictly above 3 * median as outlier hesitations', () => {
      // 10 samples where median = 100ms. One sample is 301ms (strictly > 3 * median = 300ms).
      const ikisWithAbove3xMedian = [100, 100, 100, 100, 100, 100, 100, 100, 100, 301];
      const evalAbove3x = calculateConsistencyFromIkis(ikisWithAbove3xMedian);
      // 301ms is rejected, leaving 9 filtered samples (< 10)
      expect(evalAbove3x.consistency).toBeNull();
      expect(evalAbove3x.insufficientSamples).toBe(true);
      expect(evalAbove3x.sampleCount).toBe(9);
      expect(calculateConsistency(ikisWithAbove3xMedian)).toBeNull();
    });

    it('returns 100.0% for perfectly uniform keystroke cadence (CV = 0)', () => {
      // 12 keystrokes spaced exactly at 150ms
      const steadyIkis = Array(12).fill(150);
      const evalResult = calculateConsistencyFromIkis(steadyIkis);
      expect(evalResult.consistency).toBe(100);
      expect(evalResult.insufficientSamples).toBe(false);
      expect(calculateConsistency(steadyIkis)).toBe(100);
    });

    it('evaluates realistic consistent typing cadence with minor variation', () => {
      // 15 keystrokes with slight cadence fluctuation around 150ms (stdDev ~ 7ms, CV ~ 0.047)
      const realisticIkis = [150, 155, 145, 152, 148, 150, 153, 147, 151, 149, 150, 152];
      const evalResult = calculateConsistencyFromIkis(realisticIkis);
      expect(evalResult.consistency).toBeGreaterThanOrEqual(95);
      expect(evalResult.consistency).toBeLessThanOrEqual(100);
    });

    it('penalizes consistency proportionally for erratic, inconsistent typing cadence', () => {
      // High fluctuation between 80ms and 350ms
      const erraticIkis = [80, 350, 90, 320, 85, 340, 95, 310, 80, 360, 90, 330];
      const evalResult = calculateConsistencyFromIkis(erraticIkis);
      expect(evalResult.consistency).toBeLessThan(60);
      expect(evalResult.consistency).toBeGreaterThanOrEqual(0);
    });

    it('filters outlier hesitations (> 2000ms or > 3 * median) before evaluating consistency', () => {
      // Median ~ 150ms. One severe hesitation of 2500ms and one of 800ms (> 3*150 = 450ms)
      const ikisWithOutliers = [
        150, 155, 148, 152, 150, 151, 2500, 149, 153, 147, 800, 150, 152, 148,
      ];
      const evalResult = calculateConsistencyFromIkis(ikisWithOutliers);
      // Outliers rejected; remaining 12 samples evaluate high consistency
      expect(evalResult.sampleCount).toBe(12);
      expect(evalResult.consistency).toBeGreaterThanOrEqual(95);
    });

    it('uses population standard deviation (divisor N) per REV-15A PO decision and differs from sample SD', () => {
      // Deterministic dataset of N = 10 intervals: five 100ms, five 200ms
      // All intervals >= 20ms (lower bound satisfied)
      // Median = (100 + 200) / 2 = 150ms, upper bound = 3 * 150 = 450ms (all intervals <= 450ms)
      //
      // Independently hand-calculated values:
      // Mean (mu) = (5 * 100 + 5 * 200) / 10 = 150.0ms
      // Sum of squared diffs = 5 * (100 - 150)^2 + 5 * (200 - 150)^2 = 5 * 2500 + 5 * 2500 = 25000
      //
      // Population Variance (divisor N = 10):
      // sigma^2 = 25000 / 10 = 2500.0
      // sigma = sqrt(2500.0) = 50.0ms
      // CV_pop = 50.0 / 150.0 = 1/3 ~ 0.3333333333
      // Raw consistency = 100 - (100 / 3) = 66.66666667%
      // Rounded consistency = round(66.66666667) = 67%
      //
      // Sample Variance (divisor N - 1 = 9, previously used):
      // s^2 = 25000 / 9 ~ 2777.777778
      // s = sqrt(25000 / 9) ~ 52.70462767ms
      // CV_sample = 52.70462767 / 150.0 ~ 0.3513641845
      // Sample raw consistency = 100 - 35.13641845 = 64.86358155%
      // Sample rounded consistency = round(64.86358155) = 65%
      const deterministicIkis = [100, 100, 100, 100, 100, 200, 200, 200, 200, 200];
      const evalResult = calculateConsistencyFromIkis(deterministicIkis);

      expect(evalResult.insufficientSamples).toBe(false);
      expect(evalResult.sampleCount).toBe(10);
      // Proves population standard deviation (divisor N) produces exactly 67%, differing from sample SD (65%)
      expect(evalResult.consistency).toBe(67);
      expect(calculateConsistency(deterministicIkis)).toBe(67);
    });

    it('evaluates exactly 0.0% consistency when high cadence variance causes CV >= 1.0 with valid IKIs (REV-15A)', () => {
      // 10 valid intervals where population CV exceeds 1.0
      // All intervals >= 20ms (lower bound satisfied)
      // Median is (20 + 1312) / 2 = 666ms, threshold is min(2000, 3 * 666 = 1998ms) = 1998ms (upper bound satisfied)
      // Mean = 940.4, Population StdDev = 940.6295, CV_pop = 1.000244 >= 1.0 -> 0.0%
      const highVarianceIkis = [20, 20, 20, 20, 20, 1312, 1998, 1998, 1998, 1998];
      const evalResult = calculateConsistencyFromIkis(highVarianceIkis);
      expect(evalResult.insufficientSamples).toBe(false);
      expect(evalResult.sampleCount).toBe(10);
      expect(evalResult.consistency).toBe(0);
      expect(calculateConsistency(highVarianceIkis)).toBe(0);
    });

    it('clamps consistency strictly between 0 and 100', () => {
      // Valid intervals >= 20ms with wide variation
      const wildIkis = [20, 1500, 20, 1400, 25, 1600, 25, 1500, 30, 1450, 20, 1550];
      const evalResult = calculateConsistencyFromIkis(wildIkis);
      expect(evalResult.consistency).toBeGreaterThanOrEqual(0);
      expect(evalResult.consistency).toBeLessThanOrEqual(100);
    });
  });
});
