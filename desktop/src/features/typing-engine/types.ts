/**
 * Shared Type Definitions for Typing Trainer Headless Typing Engine (Stage 2.5.0)
 *
 * Implements strict type safety for engine states, character nodes, metric summaries,
 * keystroke classifications, and telemetry collection payloads.
 */

export type EngineState =
  | 'IDLE'
  | 'COUNTDOWN'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'ABORTED';

export type CharacterStatus = 'pending' | 'correct' | 'incorrect' | 'corrected';

export interface CharacterNode {
  char: string;
  status: CharacterStatus;
  attempts: number;
  hasDiagnosticError: boolean;
}

export interface KeyTelemetrySummary {
  keyChar: string;
  opportunities: number;
  errors: number;
  totalLatencyMs: number;
}

export interface TypingMetrics {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  consistency: number | null;
  totalStrokes: number;       // N_total: character stroke attempts (strictly excludes Backspace)
  correctStrokes: number;     // N_correct
  incorrectStrokes: number;   // N_incorrect
  uncorrectedErrors: number;  // E_uncorrected: uncorrected errors remaining in submitted text
  correctedErrors: number;    // Corrected mistakes (fixed via Backspace)
  elapsedSeconds: number;     // t_active in seconds
}

export type KeystrokeClassification =
  | { type: 'PRINTABLE'; char: string }
  | { type: 'BACKSPACE' }
  | { type: 'ENTER' }
  | { type: 'TAB' }
  | { type: 'MODIFIER'; key: string }
  | { type: 'COMPOSING' }
  | { type: 'IGNORED'; key: string };

export type SessionMode = 'typing-test' | 'learning-mode' | 'developer-mode';

export interface SessionConfig {
  mode: SessionMode;
  targetDurationSeconds?: number; // e.g. 15, 30, 60, 120
  smartAutoAdvance?: boolean;     // for Developer Mode indentation
  allowPause?: boolean;           // default true (Esc key)
  countdownSeconds?: number;      // default 0 (or 3 for official sprints)
}

export interface SessionCompletionPayload {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  totalErrors: number;
  rawCharacters: number;
  correctCharacters: number;
  durationSeconds: number;
  passage: string;
  sessionMode: SessionMode;
  isOfficialBenchmark: boolean;
  testDurationTarget?: number;
  keyTelemetry?: KeyTelemetrySummary[];
  telemetryOverflow: boolean;
}
