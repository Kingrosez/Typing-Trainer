/**
 * Type Definitions for SCR-201: Typing Test Configurator (Stage 2.5.2)
 *
 * Defines configuration parameters, presets, difficulty matrices,
 * and session handoff structures conforming to TEST_CONFIGURATION_SPECIFICATION.md.
 */

export type TestDurationPreset = 15 | 30 | 60 | 120;

export type CorpusCategory = 'common' | 'quotes' | 'code' | 'custom';

export type DifficultyTier = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface DurationOptionMeta {
  preset: TestDurationPreset;
  label: string;
  sublabel: string;
  seconds: number;
  isBenchmark: boolean;
  benchmarkBadge?: string;
  trainingPurpose: string;
}

export interface CorpusOptionMeta {
  id: CorpusCategory;
  label: string;
  description: string;
  normalizationMode: 'standard' | 'developer' | 'custom';
}

export interface DifficultyOptionMeta {
  tier: DifficultyTier;
  label: string;
  wordLength: string;
  casing: string;
  punctuationDefault: boolean;
  numbersDefault: boolean;
  capitalizationDefault: boolean;
  description: string;
}

export interface ActiveTestConfig {
  duration: number;
  durationPreset: TestDurationPreset | 'custom';
  corpus: CorpusCategory;
  difficulty: DifficultyTier;
  punctuation: boolean;
  numbers: boolean;
  capitalization: boolean;
  paceCar: boolean;
  passage: string;
  isOfficialBenchmark: boolean;
}

import type { SessionCompletionPayload } from '../typing-engine';

export interface TypingTestConfiguratorProps {
  initialDuration?: number;
  initialCorpus?: CorpusCategory;
  initialDifficulty?: DifficultyTier;
  initialCustomText?: string;
  onStart?: (config: ActiveTestConfig) => void;
  onCancel?: () => void;
  className?: string;
}

export interface TypingTestArenaProps {
  config: ActiveTestConfig;
  onComplete?: (payload: SessionCompletionPayload) => void;
  onRestart?: () => void;
  onExit?: () => void;
  className?: string;
}
