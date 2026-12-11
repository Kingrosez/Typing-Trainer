import { describe, it, expect } from 'vitest';
import {
  calculateBaseXpPreview,
  getAccuracyMultiplierPreview,
  applyDiminishingReturnsPreview,
  calculateXpEarned,
  evaluatePersonalBest,
} from '../utils/resultsAnalytics';
import { isOfficialBenchmarkEligible } from '../corpora/standardCorpora';

describe('GAP-09 & GAP-10 Cross-Layer Parity Tests', () => {
  describe('GAP-09: XP Preview Parity with Backend GamificationService', () => {
    it('matches GamificationServiceTest calculateBaseXp worked examples using half-up rounding', () => {
      // Example 1: 60 words (300 correct chars), 180s -> round(60*0.2) + round(3*5) = 12 + 15 = 27
      expect(calculateBaseXpPreview(300, 180.0)).toBe(27);
      // Example 2: 120 words (600 correct chars), 240s -> 24 + 20 = 44
      expect(calculateBaseXpPreview(600, 240.0)).toBe(44);
      // Example 3: 53 words (265 correct chars -> 10.6 -> 11) + 75s (1.25 min * 5 = 6.25 -> 6) = 17
      expect(calculateBaseXpPreview(265, 75.0)).toBe(17);
    });

    it('matches all five D3/D5 accuracy multiplier tiers identically to Java backend', () => {
      expect(getAccuracyMultiplierPreview(100.0)).toBe(1.5);
      expect(getAccuracyMultiplierPreview(98.0)).toBe(1.5);
      expect(getAccuracyMultiplierPreview(97.9)).toBe(1.2);
      expect(getAccuracyMultiplierPreview(95.0)).toBe(1.2);
      expect(getAccuracyMultiplierPreview(94.9)).toBe(1.0);
      expect(getAccuracyMultiplierPreview(90.0)).toBe(1.0);
      expect(getAccuracyMultiplierPreview(89.9)).toBe(0.75);
      expect(getAccuracyMultiplierPreview(80.0)).toBe(0.75);
      expect(getAccuracyMultiplierPreview(79.9)).toBe(0.5);
      expect(getAccuracyMultiplierPreview(50.0)).toBe(0.5);
    });

    it('applies D5 daily diminishing returns (1-3: 100%, 4-5: 50%, 6+: 0%)', () => {
      expect(applyDiminishingReturnsPreview(32, 1)).toBe(32);
      expect(applyDiminishingReturnsPreview(32, 2)).toBe(32);
      expect(applyDiminishingReturnsPreview(32, 3)).toBe(32);
      expect(applyDiminishingReturnsPreview(32, 4)).toBe(16);
      expect(applyDiminishingReturnsPreview(32, 5)).toBe(16);
      expect(applyDiminishingReturnsPreview(32, 6)).toBe(0);
      expect(applyDiminishingReturnsPreview(33, 4)).toBe(17); // 16.5 rounds half-up to 17
    });

    it('computes final estimated XP from correctCharacters without unpersisted +100 PB bonus', () => {
      // 354 correctChars (70.8 words -> 14 base word XP), 60s (5 time XP) -> 19 * 1.50 (98.4%) = 28.5 -> 29
      expect(
        calculateXpEarned({
          correctCharacters: 354,
          durationSeconds: 60.0,
          accuracy: 98.4,
        })
      ).toBe(29);

      // 96.5% tier uses 1.20x: 300 correctChars (12) + 180s (15) = 27 -> round(27 * 1.20 = 32.4) = 32
      expect(
        calculateXpEarned({
          correctCharacters: 300,
          durationSeconds: 180.0,
          accuracy: 96.5,
        })
      ).toBe(32);

      // <80% uses 0.50x floor: 300 correctChars / 60s -> 12 + 5 = 17 -> round(17 * 0.50 = 8.5) = 9
      expect(
        calculateXpEarned({
          correctCharacters: 300,
          durationSeconds: 60.0,
          accuracy: 75.0,
        })
      ).toBe(9);
    });
  });

  describe('GAP-10 / REV-02: PO-253-07 Option B Benchmark Eligibility & Category Parity Matrix', () => {
    it.each([
      // 15s Sprint: no pause count or cumulative pause duration restrictions
      { duration: 15, corpus: 'common', accuracy: 95.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: true, category: 'best15sWpm' },
      { duration: 15, corpus: 'quotes', accuracy: 98.5, pauseCount: 3, pauseSecs: 10.0, mode: 'TYPING_TEST', expected: true, category: 'best15sWpm' },
      { duration: 15, corpus: 'common', accuracy: 96.0, pauseCount: 5, pauseSecs: 75.0, mode: 'TYPING_TEST', expected: true, category: 'best15sWpm' },
      { duration: 15, corpus: 'standard', accuracy: 95.0, pauseCount: 0, pauseSecs: 60.01, mode: 'TYPING_TEST', expected: true, category: 'best15sWpm' },
      { duration: 15, corpus: 'common', accuracy: 94.99, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      // 60s Standard: <= 2 pauses and <= 60.0s cumulative pause duration
      { duration: 60, corpus: 'common', accuracy: 95.0, pauseCount: 2, pauseSecs: 60.0, mode: 'TYPING_TEST', expected: true, category: 'best60sWpm' },
      { duration: 60, corpus: 'quotes', accuracy: 98.5, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: true, category: 'best60sWpm' },
      { duration: 60, corpus: 'common', accuracy: 94.99, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 98.0, pauseCount: 3, pauseSecs: 5.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 98.0, pauseCount: 1, pauseSecs: 60.01, mode: 'TYPING_TEST', expected: false, category: null },
      // Excluded corpora & session modes across BOTH 15s and 60s
      { duration: 15, corpus: 'code', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 15, corpus: 'custom', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 15, corpus: 'random', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: 'code', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: 'custom', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: 'random', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'LEARNING_MODE', expected: false, category: null },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'DEVELOPER_MODE', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'LEARNING_MODE', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'DEVELOPER_MODE', expected: false, category: null },
      // Non-15/60 durations excluded
      { duration: 30, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 120, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 45, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      // OBS-REV02-03: Blank / whitespace-only corpus & sessionMode rejected across 15s and 60s
      { duration: 15, corpus: '', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 15, corpus: '   ', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: '', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 60, corpus: '   ', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', expected: false, category: null },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: '', expected: false, category: null },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: '   ', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: '', expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: '   ', expected: false, category: null },
      // OBS-REV02-03: Actual duration boundary and insufficient duration checks (14.0s / 59.0s threshold)
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 14.0, expected: true, category: 'best15sWpm' },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 13.99, expected: false, category: null },
      { duration: 15, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 5.0, expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 59.0, expected: true, category: 'best60sWpm' },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 58.99, expected: false, category: null },
      { duration: 60, corpus: 'common', accuracy: 99.0, pauseCount: 0, pauseSecs: 0.0, mode: 'TYPING_TEST', actualSecs: 10.0, expected: false, category: null },
    ])(
      'enforces PO-253-07 matrix for duration=$duration, corpus=$corpus, mode=$mode, acc=$accuracy, pauses=$pauseCount ($pauseSecs s), actual=$actualSecs',
      ({ duration, corpus, accuracy, pauseCount, pauseSecs, mode, actualSecs, expected, category }) => {
        const result = evaluatePersonalBest({
          duration,
          corpus,
          accuracy,
          pauseCount,
          cumulativePauseSeconds: pauseSecs,
          durationSeconds: actualSecs,
          netWpm: 75.0,
          sessionMode: mode,
          previousBest15sWpm: 70.0,
          previousBest60sWpm: 70.0,
        });
        expect(result.isEligible).toBe(expected);
        expect(result.benchmarkCategory).toBe(category);
      }
    );

    it('keeps 15s Sprint (best15sWpm) and 60s Standard (best60sWpm) personal best comparisons completely separate', () => {
      // High 60s PB (110 WPM) must NOT prevent a 85 WPM 15s Sprint from beating previousBest15sWpm (80 WPM)
      const sprintBeats15s = evaluatePersonalBest({
        duration: 15,
        corpus: 'common',
        accuracy: 96.0,
        pauseCount: 4,
        cumulativePauseSeconds: 80.0,
        netWpm: 85.0,
        previousBest15sWpm: 80.0,
        previousBest60sWpm: 110.0,
      });
      expect(sprintBeats15s.isEligible).toBe(true);
      expect(sprintBeats15s.benchmarkCategory).toBe('best15sWpm');
      expect(sprintBeats15s.previousBestWpm).toBe(80.0);
      expect(sprintBeats15s.isNewPersonalBest).toBe(true);

      // High 15s PB (120 WPM) must NOT prevent a 75 WPM 60s run from beating previousBest60sWpm (70 WPM)
      const standardBeats60s = evaluatePersonalBest({
        duration: 60,
        corpus: 'quotes',
        accuracy: 95.0,
        pauseCount: 2,
        cumulativePauseSeconds: 60.0,
        netWpm: 75.0,
        previousBest15sWpm: 120.0,
        previousBest60sWpm: 70.0,
      });
      expect(standardBeats60s.isEligible).toBe(true);
      expect(standardBeats60s.benchmarkCategory).toBe('best60sWpm');
      expect(standardBeats60s.previousBestWpm).toBe(70.0);
      expect(standardBeats60s.isNewPersonalBest).toBe(true);
    });

    it('strictly aligns configurator benchmark flag with approved corpora and session modes across durations', () => {
      expect(isOfficialBenchmarkEligible(15, 'common')).toBe(true);
      expect(isOfficialBenchmarkEligible(15, 'quotes')).toBe(true);
      expect(isOfficialBenchmarkEligible(60, 'common')).toBe(true);
      expect(isOfficialBenchmarkEligible(60, 'quotes')).toBe(true);
      expect(isOfficialBenchmarkEligible(60, 'code')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'custom')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'code')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'custom')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'common', 'LEARNING_MODE')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'common', 'DEVELOPER_MODE')).toBe(false);
    });
  });
});
