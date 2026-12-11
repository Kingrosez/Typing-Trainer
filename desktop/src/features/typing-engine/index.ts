/**
 * Public API for Typing Trainer Headless Typing Engine (Stage 2.5.0)
 */

export * from './types';
export * from './core/metricCalculator';
export * from './core/keystrokeClassifier';
export * from './core/telemetryCollector';
export * from './core/typingStateMachine';
export * from './core/monotonicClock';
export * from './utils/normalizeCorpusText';
export * from './hooks/useMonotonicTimer';
export * from './hooks/useKeystrokeCapture';
export * from './store/useTypingEngineStore';
