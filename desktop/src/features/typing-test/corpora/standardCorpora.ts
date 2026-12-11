/**
 * Standard Corpora and Configuration Metadata (SCR-201 / Stage 2.5.2)
 *
 * Implements approved standard corpora for Common Words, Literature Quotes,
 * and Programming Code across all difficulty tiers.
 * Integrates directly with `normalizeCorpusText` to ensure single source of truth.
 */

import { normalizeCorpusText, type CorpusNormalizationMode } from '../../typing-engine';
import type {
  CorpusCategory,
  DifficultyTier,
  DurationOptionMeta,
  CorpusOptionMeta,
  DifficultyOptionMeta,
} from '../types';

export const BENCHMARK_MIN_ACCURACY = 95.0;
export const SPRINT_BENCHMARK_DURATION_SECONDS = 15;
export const STANDARD_BENCHMARK_DURATION_SECONDS = 60;
export const STANDARD_BENCHMARK_MAX_PAUSES = 2;
export const STANDARD_BENCHMARK_MAX_CUMULATIVE_PAUSE_SECONDS = 60.0;
export const BENCHMARK_DURATION_TOLERANCE_SECONDS = 1.0;

export type BenchmarkCategory = 'best15sWpm' | 'best60sWpm';

const APPROVED_BENCHMARK_CORPORA = new Set<string>([
  'common',
  'common_words',
  'quotes',
  'sentences',
  'standard',
]);

export const DURATION_OPTIONS: DurationOptionMeta[] = [
  {
    preset: 15,
    label: '15s Sprint',
    sublabel: '15 seconds • Sprint PB',
    seconds: 15,
    isBenchmark: true,
    benchmarkBadge: '⚡ Official 15s Sprint PB',
    trainingPurpose:
      'High-burst speed sprint; eligible for official 15s Sprint Personal Best records (no pause limit).',
  },
  {
    preset: 30,
    label: '30s Short',
    sublabel: '30 seconds',
    seconds: 30,
    isBenchmark: false,
    trainingPurpose: 'Quick skill check; rhythm and cadence drill.',
  },
  {
    preset: 60,
    label: '60s Benchmark',
    sublabel: '60 seconds • Official PB',
    seconds: 60,
    isBenchmark: true,
    benchmarkBadge: '🏆 Official 60s PB Benchmark',
    trainingPurpose:
      'The universal international touch-typing benchmark; eligible for Official 60s Personal Best records (≤2 pauses, ≤60s paused).',
  },
  {
    preset: 120,
    label: '120s Endurance',
    sublabel: '120 seconds',
    seconds: 120,
    isBenchmark: false,
    trainingPurpose: 'Stamina building; finger fatigue resistance and error drift evaluation.',
  },
];

export const CORPUS_OPTIONS: CorpusOptionMeta[] = [
  {
    id: 'common',
    label: 'Common Words',
    description: '1,000 most frequent English lemmas engineered for natural flow and rhythm.',
    normalizationMode: 'standard',
  },
  {
    id: 'quotes',
    label: 'Sentences & Quotes',
    description: 'Passages from classic literature, philosophy, and historical orations.',
    normalizationMode: 'standard',
  },
  {
    id: 'code',
    label: 'Programming Code',
    description: 'Realistic multi-line code blocks in TypeScript, Java, Python, and Rust.',
    normalizationMode: 'developer',
  },
  {
    id: 'custom',
    label: 'Custom Text',
    description: 'User-provided practice literature with zero silent content loss.',
    normalizationMode: 'custom',
  },
];

export const DIFFICULTY_OPTIONS: DifficultyOptionMeta[] = [
  {
    tier: 'beginner',
    label: 'Beginner',
    wordLength: '2 to 5 chars',
    casing: '100% lowercase',
    punctuationDefault: false,
    numbersDefault: false,
    capitalizationDefault: false,
    description: 'Short lemmas without numbers or punctuation. Builds foundational home-row confidence.',
  },
  {
    tier: 'intermediate',
    label: 'Intermediate',
    wordLength: '3 to 8 chars',
    casing: 'Sentence capitalization',
    punctuationDefault: true,
    numbersDefault: false,
    capitalizationDefault: true,
    description: 'Standard English vocabulary with natural capitalization, commas, and periods.',
  },
  {
    tier: 'advanced',
    label: 'Advanced',
    wordLength: '4 to 12 chars',
    casing: 'Proper nouns & capitalization',
    punctuationDefault: true,
    numbersDefault: true,
    capitalizationDefault: true,
    description: 'Rich vocabulary with quotation marks, semicolons, hyphens, and occasional numbers.',
  },
  {
    tier: 'expert',
    label: 'Expert',
    wordLength: '4 to 16 chars',
    casing: 'Mixed casing & symbols',
    punctuationDefault: true,
    numbersDefault: true,
    capitalizationDefault: true,
    description: 'Technical prose, symbols, brackets, and complex mechanical keyboard reaches.',
  },
];

export const STANDARD_CORPORA: Record<Exclude<CorpusCategory, 'custom'>, Record<DifficultyTier, string>> = {
  common: {
    beginner:
      'the quick brown fox jumps over the lazy dog they will come to help with some time and more good words for each new day you can see the sun run in the park and play with friends who know how to make life easy and clear for all of us here today let us go now and have fun together with joy as we walk on the path by the blue sea the air is warm and sweet we see big birds fly high in the sky and sing with pride we work with care to get the task done and rest when the sun sets down in the west each small step leads to a great path when you try your best with hope and love every day brings a good chance to learn more and grow strong like a tall green tree in the field keep your head high and your mind sharp as you move along the way with peace and calm',
    intermediate:
      'Practice makes steady progress across every creative discipline. Consistent touch-typing with proper hand posture and natural rhythm develops deep muscle memory, allowing thoughts to flow directly onto the screen without conscious mechanical effort. When you master finger placement on the home row, speed increases effortlessly while accuracy remains dependable and calm under pressure. Over time, the physical interface fades into the background, creating a transparent bridge between thought and expression. Regular practice sessions of fifteen to thirty minutes build lasting fluency and stamina, preventing finger fatigue and repetitive strain while fostering focused attention and mindful work habits across daily computational workflows.',
    advanced:
      'Mastering the architectural discipline of touch-typing demands deliberate patience; precision must always precede velocity. Furthermore, maintaining rhythmic equilibrium across all eight finger reach zones minimizes both cognitive fatigue and mechanical strain. Typists who cultivate consistent cadence across complex alphanumeric sequences routinely outperform those who rely on sporadic bursts of raw speed. Consider the holistic synergy of biomechanics, ergonomics, and motor cortex reinforcement: when each keystroke strikes with balanced velocity, errors decrease exponentially, allowing technical authors and software engineers to translate abstract architectures into robust implementations with unprecedented fluid elegance.',
    expert:
      'Syntactic complexity and technical precision demand rapid finger alternation across upper number rows and peripheral symbol clusters. Consider high-performance systems where latency metrics (e.g., p99 < 2.0ms) and cryptographic algorithms dictate operational thresholds: asynchronous concurrency, immutable state invariants, and deterministic ledger structures require uncompromising mechanical discipline from every keystroke. Complex regular expressions, bitwise shift operators (<<, >>, ^), nested JSON objects, and lambda arrow expressions mandate absolute sensory coordination, ensuring zero syntax disruptions during intense programming and administrative shell sessions.',
  },
  quotes: {
    beginner:
      'It always seems impossible until it is done. Keep moving forward every single day. The secret of getting ahead is getting started. Do what you can with what you have right where you are. Believe you can and you are halfway there. Turn your wounds into wisdom and your doubts into fuel for positive action. The future belongs to those who prepare for it today with dedication, patience, and kindness toward others.',
    intermediate:
      'The only way to do great work is to love what you do. If you have not found it yet, keep looking. Do not settle. As with all matters of the heart, you will know when you find it. In the middle of every difficulty lies a hidden opportunity for growth. Success is not final, failure is not fatal: it is the courage to continue that counts in the grand tapestry of human endeavor.',
    advanced:
      'In the depth of winter, I finally learned that within me there lay an invincible summer; no tempest could extinguish that flame. We are what we repeatedly do; excellence, then, is not an act, but a habit forged through continuous, deliberate endeavor. Liberty means responsibility; that is why most men dread it. To see what is in front of one’s nose needs a constant struggle against comfortable illusion.',
    expert:
      'To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment. He who has a why to live can bear almost any how; truth stands alone, unaffected by the fleeting currents of popular convention or arbitrary consensus. I am no longer afraid of becoming lost, for the direction of my journey is determined by inner values rather than external maps or ephemeral accolades.',
  },
  code: {
    beginner:
      'function add(a: number, b: number): number {\n  const result = a + b;\n  return result;\n}\n\nexport const isPositive = (val: number): boolean => val > 0;\n\nexport function multiply(x: number, y: number): number {\n  return x * y;\n}\n\nexport const clamp = (n: number, min: number, max: number): number => {\n  return Math.max(min, Math.min(max, n));\n};',
    intermediate:
      'export async function fetchSessionHistory(userId: string): Promise<Session[]> {\n  const response = await api.get(`/api/v1/sessions?userId=${userId}`);\n  if (!response.ok) {\n    throw new Error(`Failed to load sessions: ${response.status}`);\n  }\n  const data = await response.json();\n  return data.map((item: RawSession) => transformSession(item));\n}\n\nexport function transformSession(raw: RawSession): Session {\n  return {\n    id: raw.id,\n    netWpm: Math.round(raw.netWpm),\n    accuracy: Number(raw.accuracy.toFixed(1)),\n    createdAt: new Date(raw.timestamp),\n  };\n}',
    advanced:
      'public class TokenBucketRateLimiter {\n    private final long capacity;\n    private final double refillRate;\n    private double tokens;\n    private long lastRefillTimestamp;\n\n    public TokenBucketRateLimiter(long capacity, double refillRate) {\n        this.capacity = capacity;\n        this.refillRate = refillRate;\n        this.tokens = capacity;\n        this.lastRefillTimestamp = System.nanoTime();\n    }\n\n    public synchronized boolean tryAcquire(int permits) {\n        refill();\n        if (tokens >= permits) {\n            tokens -= permits;\n            return true;\n        }\n        return false;\n    }\n\n    private void refill() {\n        long now = System.nanoTime();\n        double elapsed = (now - lastRefillTimestamp) / 1e9;\n        tokens = Math.min(capacity, tokens + elapsed * refillRate);\n        lastRefillTimestamp = now;\n    }\n}',
    expert:
      'interface StateMachine<S extends string, E extends { type: string }> {\n  readonly currentState: S;\n  transition(event: E): S;\n}\n\nexport const createStore = <T extends Record<string, unknown>>(\n  initialState: T\n): { getState: () => T; setState: (partial: Partial<T>) => void } => {\n  let state = { ...initialState };\n  const listeners = new Set<() => void>();\n\n  return {\n    getState: () => state,\n    setState: (partial: Partial<T>) => {\n      state = { ...state, ...partial };\n      listeners.forEach((listener) => listener());\n    },\n  };\n};\n\nexport function parseEvent<T>(raw: string): Result<T, ParseError> {\n  try {\n    const parsed = JSON.parse(raw) as T;\n    return { success: true, data: parsed };\n  } catch (err) {\n    return { success: false, error: new ParseError(String(err)) };\n  }\n}',
  },
};

/**
 * Returns raw unnormalized passage text based on corpus category, difficulty tier, and optional custom text.
 */
export function getRawPassage(
  corpus: CorpusCategory,
  difficulty: DifficultyTier,
  customText?: string
): string {
  if (corpus === 'custom') {
    return customText ?? '';
  }
  return STANDARD_CORPORA[corpus][difficulty];
}

/**
 * Resolves the appropriate normalization mode for a given corpus category.
 */
export function getCorpusNormalizationMode(corpus: CorpusCategory): CorpusNormalizationMode {
  switch (corpus) {
    case 'code':
      return 'developer';
    case 'custom':
      return 'custom';
    case 'common':
    case 'quotes':
    default:
      return 'standard';
  }
}

export interface PassageModifierOptions {
  punctuation?: boolean;
  numbers?: boolean;
  capitalization?: boolean;
}

/**
 * Normalizes passage text using `normalizeCorpusText` with the mode appropriate for the corpus category,
 * applying GAP-01 configurator modifiers (punctuation, numbers, capitalization) when provided.
 */
export function getNormalizedPassage(
  corpus: CorpusCategory,
  difficulty: DifficultyTier,
  customText?: string,
  modifiers?: PassageModifierOptions
): string {
  let raw = getRawPassage(corpus, difficulty, customText);
  const mode = getCorpusNormalizationMode(corpus);

  if (corpus !== 'custom' && modifiers) {
    if (modifiers.punctuation === false) {
      raw = raw.replace(/[.,;:'"?!\-–—()[\]{}&%/=+*#<>]/g, ' ');
    }
    if (modifiers.numbers === false) {
      raw = raw.replace(/\d+/g, ' ');
    }
    if (modifiers.capitalization === false) {
      raw = raw.toLowerCase();
    }
  }

  return normalizeCorpusText(raw, { mode });
}

/**
 * Maps an approved benchmark duration (15s Sprint or 60s Standard) to its disjoint Personal Best category.
 * Returns null for non-benchmark durations (e.g., 30s, 120s, custom).
 */
export function getBenchmarkCategory(duration: number): BenchmarkCategory | null {
  if (duration === SPRINT_BENCHMARK_DURATION_SECONDS) {
    return 'best15sWpm';
  }
  if (duration === STANDARD_BENCHMARK_DURATION_SECONDS) {
    return 'best60sWpm';
  }
  return null;
}

/**
 * Checks whether the given corpus identifier is an approved standard benchmark corpus.
 * Explicitly excludes 'code', 'custom', blank, and unknown corpora per PO-253-07.
 */
export function isApprovedBenchmarkCorpus(corpus: string): boolean {
  const normalized = corpus.trim().toLowerCase();
  return APPROVED_BENCHMARK_CORPORA.has(normalized);
}

/**
 * Checks whether the session mode represents standard Typing Test execution.
 * Explicitly excludes LEARNING_MODE, DEVELOPER_MODE, and non-TYPING_TEST modes per PO-253-07.
 */
export function isApprovedBenchmarkMode(sessionMode?: string): boolean {
  if (sessionMode === undefined) {
    return true;
  }
  const normalized = sessionMode.trim().toUpperCase();
  return normalized === 'TYPING_TEST' || normalized === 'TYPING-TEST';
}

/**
 * Checks whether active session elapsed duration meets the configured benchmark target window
 * (REV-13: elapsed duration >= targetDuration - 1.0s tolerance for timer scheduling rounding).
 */
export function hasCompletedBenchmarkDuration(
  targetDuration: number,
  actualDurationSeconds?: number
): boolean {
  if (actualDurationSeconds === undefined) {
    return true;
  }
  return (
    Number.isFinite(actualDurationSeconds) &&
    actualDurationSeconds >= targetDuration - BENCHMARK_DURATION_TOLERANCE_SECONDS
  );
}

/**
 * Determines whether the active test configuration meets configuration-level requirements
 * for Official Personal Best eligibility under approved PO-253-07 Option B:
 * - Typing Test mode only (never LEARNING_MODE or DEVELOPER_MODE)
 * - 15s Sprint (best15sWpm) or 60s Standard (best60sWpm)
 * - Approved standard corpus (common / quotes / standard; never code or custom)
 */
export function isOfficialBenchmarkEligible(
  duration: number,
  corpus: CorpusCategory | string,
  sessionMode?: string
): boolean {
  return (
    isApprovedBenchmarkMode(sessionMode) &&
    getBenchmarkCategory(duration) !== null &&
    isApprovedBenchmarkCorpus(corpus)
  );
}
