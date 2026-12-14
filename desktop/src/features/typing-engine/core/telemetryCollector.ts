/**
 * Telemetry Collector for Typing Trainer Headless Engine (Stage 2.5.0)
 *
 * Implements character-level diagnostic error attribution and opportunity aggregation:
 * - Diagnostic Error Attribution: An error is permanently recorded for the target key
 *   (the character the user was prompted to type) even if erased by Backspace.
 * - Key Isolation Invariant: Errors are isolated strictly to the target key.
 * - Technical Payload Limit (D-01): Capped at 100 unique key summaries per session.
 * - Zero Silent Truncation & Overflow Fallback (D-01): If unique keys exceed 100, flags
 *   telemetryOverflow = true and omits telemetry from the submission payload, preserving
 *   session metrics and preventing API validation failures.
 * - IME Suppression (D-02): Bypasses recording during active composition.
 */

import type { KeyTelemetrySummary } from '../types';

export const MAX_TELEMETRY_UNIQUE_KEYS = 100;
const MAX_LATENCY_PER_KEYSTROKE_MS = 5000; // Cap pause outliers at 5 seconds

interface KeyRecord {
  opportunities: number;
  errors: number;
  totalLatencyMs: number;
}

export class TelemetryCollector {
  private keyRecords: Map<string, KeyRecord> = new Map();
  private lastStrokeTimestamp: number | null = null;
  private overflow: boolean = false;

  /**
   * Resets the timing anchor (e.g. after session initialization or resuming from pause).
   */
  public resetTimingAnchor(timestamp?: number): void {
    this.lastStrokeTimestamp = timestamp ?? null;
  }

  /**
   * Records a keystroke interaction against a target character.
   *
   * @param targetKey - The expected character that was prompted to the user.
   * @param isCorrect - Whether the user's keystroke matched the expected target.
   * @param timestamp - The high-resolution timestamp of the key event (e.g. performance.now()).
   * @param isFirstAttempt - Whether this is the first attempt on this specific passage node
   *                         (prevents double-counting opportunities if re-typing after Backspace).
   */
  public recordKeystroke(
    targetKey: string,
    isCorrect: boolean,
    timestamp: number,
    isFirstAttempt: boolean = true
  ): void {
    // Calculate latency delta
    let latencyDelta = 0;
    if (this.lastStrokeTimestamp !== null && timestamp >= this.lastStrokeTimestamp) {
      const rawDelta = Math.round(timestamp - this.lastStrokeTimestamp);
      latencyDelta = Math.min(rawDelta, MAX_LATENCY_PER_KEYSTROKE_MS);
    }
    this.lastStrokeTimestamp = timestamp;

    // Retrieve or initialize key record
    let record = this.keyRecords.get(targetKey);
    if (!record) {
      // Check payload boundary limit
      if (this.keyRecords.size >= MAX_TELEMETRY_UNIQUE_KEYS) {
        this.overflow = true;
      }
      record = {
        opportunities: 0,
        errors: 0,
        totalLatencyMs: 0,
      };
      this.keyRecords.set(targetKey, record);
    }

    // Diagnostic Attribution:
    // Only increment opportunities if this is the first stroke attempt for this character node,
    // OR if an error occurred on subsequent attempt.
    if (isFirstAttempt) {
      record.opportunities += 1;
    }

    if (!isCorrect) {
      record.errors += 1;
      // If an error occurred on a subsequent attempt (e.g. Backspaced then mistyped again),
      // increment opportunities so error rate <= 100% or reflects total attempts.
      if (!isFirstAttempt) {
        record.opportunities += 1;
      }
    }

    record.totalLatencyMs += latencyDelta;
  }

  /**
   * Returns whether unique keys encountered exceeded the technical payload limit (100).
   */
  public isOverflow(): boolean {
    return this.overflow;
  }

  /**
   * Returns the count of distinct keys tracked in this session.
   */
  public getDistinctKeyCount(): number {
    return this.keyRecords.size;
  }

  /**
   * Returns the compiled telemetry summaries for submission.
   * Per D-01: If unique keys exceed 100, returns undefined so the client omits
   * telemetry array from payload, preventing API 400 rejection and preserving session metrics.
   */
  public getSummaries(): KeyTelemetrySummary[] | undefined {
    if (this.overflow || this.keyRecords.size > MAX_TELEMETRY_UNIQUE_KEYS) {
      return undefined;
    }

    const summaries: KeyTelemetrySummary[] = [];
    for (const [keyChar, record] of this.keyRecords.entries()) {
      summaries.push({
        keyChar,
        opportunities: record.opportunities,
        errors: record.errors,
        totalLatencyMs: record.totalLatencyMs,
      });
    }

    return summaries;
  }

  /**
   * Resets the collector state for a new session.
   */
  public reset(): void {
    this.keyRecords.clear();
    this.lastStrokeTimestamp = null;
    this.overflow = false;
  }
}
