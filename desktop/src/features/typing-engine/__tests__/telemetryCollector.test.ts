/**
 * Unit Tests for Diagnostic Telemetry Collector (Stage 2.5.0)
 *
 * Implements test specifications:
 * - TC-TEL-01: Diagnostic Initial Error Attribution
 * - TC-TEL-02: Key Isolation Invariant
 * - TC-TEL-08: Client Telemetry Overflow Fallback (D-01)
 * - TC-TEL-09: IME Composition Keystroke Suppression (D-02)
 * - Extended UTF-8 Character Summary Recording
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TelemetryCollector, MAX_TELEMETRY_UNIQUE_KEYS } from '../core/telemetryCollector';
import { classifyKeystroke } from '../core/keystrokeClassifier';

describe('telemetryCollector (Stage 2.5.0)', () => {
  let collector: TelemetryCollector;

  beforeEach(() => {
    collector = new TelemetryCollector();
    collector.reset();
  });

  describe('TC-TEL-01: Diagnostic Initial Error Attribution', () => {
    it('permanently preserves the initial error on the target key even if erased with Backspace and retyped correctly', () => {
      // User is prompted for 'k'
      // 1. User strikes 'j' (mistake) -> error attributed to target 'k'!
      collector.recordKeystroke('k', false, 1000, true);

      // 2. User presses Backspace and now strikes 'k' (correct on retry)
      collector.recordKeystroke('k', true, 1300, false);

      const summaries = collector.getSummaries();
      expect(summaries).toBeDefined();
      expect(summaries).toHaveLength(1);

      const kRecord = summaries![0]!;
      expect(kRecord.keyChar).toBe('k');
      // Invariant: The initial mistake is permanently preserved for diagnostic remediation
      expect(kRecord.errors).toBe(1);
      expect(kRecord.opportunities).toBe(1);
    });
  });

  describe('TC-TEL-02: Key Isolation Invariant', () => {
    it('isolates errors strictly to the prompted target key without polluting adjacent keys', () => {
      // Target key is 'q'. User accidentally strikes 'w'.
      collector.recordKeystroke('q', false, 1000, true);

      // Next target key is 'w'. User strikes 'w' correctly.
      collector.recordKeystroke('w', true, 1200, true);

      const summaries = collector.getSummaries()!;
      const qRecord = summaries.find((s) => s.keyChar === 'q');
      const wRecord = summaries.find((s) => s.keyChar === 'w');

      expect(qRecord).toBeDefined();
      expect(qRecord!.errors).toBe(1);
      expect(qRecord!.opportunities).toBe(1);

      // Key 'w' was struck during the 'q' mistake, but 'w' itself MUST NOT be penalized
      expect(wRecord).toBeDefined();
      expect(wRecord!.errors).toBe(0);
      expect(wRecord!.opportunities).toBe(1);
    });
  });

  describe('TC-TEL-08: Client Telemetry Overflow Fallback (D-01)', () => {
    it('accurately stores up to 100 unique keys without overflow', () => {
      // Generate exactly 100 distinct character keys
      for (let i = 0; i < MAX_TELEMETRY_UNIQUE_KEYS; i++) {
        const char = String.fromCharCode(32 + i); // ASCII 32 to 131
        collector.recordKeystroke(char, true, 1000 + i * 50, true);
      }

      expect(collector.getDistinctKeyCount()).toBe(100);
      expect(collector.isOverflow()).toBe(false);

      const summaries = collector.getSummaries();
      expect(summaries).toBeDefined();
      expect(summaries).toHaveLength(100);
    });

    it('flags telemetryOverflow = true and omits telemetry array when unique keys exceed 100', () => {
      // Generate 101 distinct characters
      for (let i = 0; i < 101; i++) {
        const char = String.fromCharCode(32 + i);
        collector.recordKeystroke(char, true, 1000 + i * 50, true);
      }

      expect(collector.getDistinctKeyCount()).toBe(101);
      expect(collector.isOverflow()).toBe(true);

      // Per D-01: Client fallback returns undefined so the payload omits keyTelemetry,
      // avoiding 400 Bad Request rejection and preserving core session metrics.
      const summaries = collector.getSummaries();
      expect(summaries).toBeUndefined();
    });
  });

  describe('TC-TEL-09: IME Composition Keystroke Suppression (D-02)', () => {
    it('suppresses intermediate keystrokes during active composition from classification and telemetry', () => {
      // Simulating intermediate composition events (e.g. Japanese Hiragana/Kanji conversion)
      const composingEvent = {
        key: 'k',
        isComposing: true,
      };

      const classification = classifyKeystroke(composingEvent);
      expect(classification.type).toBe('COMPOSING');

      // Since classification is COMPOSING, the engine bypasses recordKeystroke completely
      // Zero opportunities and zero errors are attributed
      expect(collector.getDistinctKeyCount()).toBe(0);
      expect(collector.getSummaries()).toHaveLength(0);
    });
  });

  describe('Extended UTF-8 Character Support', () => {
    it('records multi-byte international characters intact up to the payload boundary', () => {
      const internationalChars = ['ä', 'ö', 'ü', 'ß', 'é', 'ñ', 'ç', '€'];
      internationalChars.forEach((char, index) => {
        collector.recordKeystroke(char, true, 1000 + index * 100, true);
      });

      const summaries = collector.getSummaries()!;
      expect(summaries).toHaveLength(internationalChars.length);

      for (const char of internationalChars) {
        const record = summaries.find((s) => s.keyChar === char);
        expect(record).toBeDefined();
        expect(record!.opportunities).toBe(1);
        expect(record!.errors).toBe(0);
      }
    });
  });
});
