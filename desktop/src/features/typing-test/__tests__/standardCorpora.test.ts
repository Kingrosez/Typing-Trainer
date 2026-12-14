import { describe, it, expect } from 'vitest';
import {
  DURATION_OPTIONS,
  CORPUS_OPTIONS,
  DIFFICULTY_OPTIONS,
  STANDARD_CORPORA,
  getCorpusNormalizationMode,
  getNormalizedPassage,
  hasCompletedBenchmarkDuration,
  isOfficialBenchmarkEligible,
} from '../corpora/standardCorpora';

describe('SCR-201 Standard Corpora & Configuration Metadata', () => {
  describe('Duration Presets', () => {
    it('provides exactly the 4 approved standardized durations: 15s, 30s, 60s, 120s', () => {
      const presets = DURATION_OPTIONS.map((d) => d.preset);
      expect(presets).toEqual([15, 30, 60, 120]);
    });

    it('marks 15s Sprint and 60s Standard as official PB benchmarks while leaving 30s and 120s unofficial (PO-253-07 Option B)', () => {
      const fifteen = DURATION_OPTIONS.find((d) => d.preset === 15);
      const thirty = DURATION_OPTIONS.find((d) => d.preset === 30);
      const sixty = DURATION_OPTIONS.find((d) => d.preset === 60);
      const oneTwenty = DURATION_OPTIONS.find((d) => d.preset === 120);

      expect(fifteen?.isBenchmark).toBe(true);
      expect(fifteen?.benchmarkBadge).toContain('15s Sprint PB');
      expect(thirty?.isBenchmark).toBe(false);
      expect(sixty?.isBenchmark).toBe(true);
      expect(sixty?.benchmarkBadge).toContain('Official 60s PB');
      expect(oneTwenty?.isBenchmark).toBe(false);
    });

    it('identifies official benchmark eligibility strictly for 15s Sprint and 60s Standard on approved corpora and Typing Test mode', () => {
      expect(isOfficialBenchmarkEligible(60, 'common')).toBe(true);
      expect(isOfficialBenchmarkEligible(60, 'quotes')).toBe(true);
      expect(isOfficialBenchmarkEligible(15, 'common')).toBe(true);
      expect(isOfficialBenchmarkEligible(15, 'quotes')).toBe(true);
      expect(isOfficialBenchmarkEligible(30, 'common')).toBe(false);
      expect(isOfficialBenchmarkEligible(120, 'common')).toBe(false);
      expect(isOfficialBenchmarkEligible(45, 'common')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'code')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'custom')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'code')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'custom')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'random')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'common', 'LEARNING_MODE')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'common', 'DEVELOPER_MODE')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'common', 'LEARNING_MODE')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'common', 'DEVELOPER_MODE')).toBe(false);
      // OBS-REV02-03: Blank/whitespace corpusType and sessionMode values are rejected, while omitted sessionMode preserves compatibility
      expect(isOfficialBenchmarkEligible(15, '')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, '   ')).toBe(false);
      expect(isOfficialBenchmarkEligible(15, 'common', '')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'common', '   ')).toBe(false);
      expect(isOfficialBenchmarkEligible(60, 'common', undefined)).toBe(true);
      // Actual elapsed duration threshold parity (REV-13: target - 1.0s)
      expect(hasCompletedBenchmarkDuration(15, 14.0)).toBe(true);
      expect(hasCompletedBenchmarkDuration(15, 13.99)).toBe(false);
      expect(hasCompletedBenchmarkDuration(60, 59.0)).toBe(true);
      expect(hasCompletedBenchmarkDuration(60, 58.99)).toBe(false);
    });
  });

  describe('Corpus Categories and Normalization Modes', () => {
    it('defines all approved corpus categories', () => {
      const ids = CORPUS_OPTIONS.map((c) => c.id);
      expect(ids).toEqual(['common', 'quotes', 'code', 'custom']);
    });

    it('routes each corpus to its correct normalization mode per D-07', () => {
      expect(getCorpusNormalizationMode('code')).toBe('developer');
      expect(getCorpusNormalizationMode('custom')).toBe('custom');
      expect(getCorpusNormalizationMode('common')).toBe('standard');
      expect(getCorpusNormalizationMode('quotes')).toBe('standard');
    });
  });

  describe('Difficulty Options', () => {
    it('defines all 4 difficulty tiers with increasing linguistic complexity', () => {
      const tiers = DIFFICULTY_OPTIONS.map((d) => d.tier);
      expect(tiers).toEqual(['beginner', 'intermediate', 'advanced', 'expert']);

      const beginner = DIFFICULTY_OPTIONS.find((d) => d.tier === 'beginner');
      expect(beginner?.punctuationDefault).toBe(false);
      expect(beginner?.numbersDefault).toBe(false);
      expect(beginner?.capitalizationDefault).toBe(false);

      const intermediate = DIFFICULTY_OPTIONS.find((d) => d.tier === 'intermediate');
      expect(intermediate?.punctuationDefault).toBe(true);
      expect(intermediate?.numbersDefault).toBe(false);
      expect(intermediate?.capitalizationDefault).toBe(true);
    });
  });

  describe('Passage Retrieval and Normalization', () => {
    it('retrieves distinct passages for each tier in built-in corpora', () => {
      expect(STANDARD_CORPORA.common.beginner).toBeDefined();
      expect(STANDARD_CORPORA.common.intermediate).toBeDefined();
      expect(STANDARD_CORPORA.common.advanced).toBeDefined();
      expect(STANDARD_CORPORA.common.expert).toBeDefined();

      expect(STANDARD_CORPORA.quotes.intermediate).toContain('The only way to do great work');
      expect(STANDARD_CORPORA.code.beginner).toContain('function add');
    });

    it('normalizes standard corpora collapsing multiple whitespace and trimming edges', () => {
      const passage = getNormalizedPassage('common', 'intermediate');
      expect(passage).not.toMatch(/\s{2,}/);
      expect(passage).toBe(passage.trim());
    });

    it('normalizes developer code preserving indentation and line breaks while stripping line-trailing spaces', () => {
      const passage = getNormalizedPassage('code', 'intermediate');
      expect(passage).toContain('\n');
      expect(passage).toContain('  const response =');
      expect(passage).not.toMatch(/[ \t]+$/m);
    });

    it('normalizes custom text preserving exact structure and trailing newlines by default', () => {
      const customRaw = '  Line 1   \n\tLine 2\n\n';
      const normalized = getNormalizedPassage('custom', 'intermediate', customRaw);
      expect(normalized).toBe('  Line 1   \n\tLine 2\n\n');
    });
  });
});
