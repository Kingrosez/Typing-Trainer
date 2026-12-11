/**
 * Corpus Normalization Pipeline (Stage 2.5.2 - D-07 / REV-08)
 *
 * Implements mode-aware text normalization providing a single source of truth
 * for both typing engine target characters and UI reading stage display.
 *
 * Adheres strictly to the Zero Silent Content Loss principle for custom literature.
 */

export type CorpusNormalizationMode = 'standard' | 'developer' | 'custom';

export interface NormalizeCorpusOptions {
  mode?: CorpusNormalizationMode;
  /**
   * Explicit opt-in for clipboard artifact removal.
   * Strip an unwanted trailing newline if and only if the caller (e.g., paste handler
   * or file importer) explicitly determines from external event metadata that an
   * extraneous newline was appended by clipboard software.
   * Default: false (preserves trailing newlines).
   */
  stripClipboardTrailingNewline?: boolean;
}

// Approved zero-width / invisible control characters that create unresolvable cursor traps
// Using alternation to avoid misleading character class ESLint rule for zero-width joiners
const ZERO_WIDTH_REGEX = /\u200B|\u200C|\u200D|\uFEFF/g;

// Approved non-breaking and fixed-width Unicode spaces that map to standard ASCII space (0x20)
// \u00A0: No-Break Space
// \u202F: Narrow No-Break Space
// \u2007: Figure Space
// \u205F: Medium Mathematical Space
const NON_BREAKING_SPACES_REGEX = /[\u00A0\u202F\u2007\u205F]/g;

/**
 * Normalizes corpus text according to the selected mode and options.
 *
 * @param text The raw input text string.
 * @param options Mode string or options object. Defaults to 'standard' mode.
 * @returns Normalized text string.
 */
export function normalizeCorpusText(
  text: string,
  options?: CorpusNormalizationMode | NormalizeCorpusOptions
): string {
  if (!text) {
    return '';
  }

  const mode: CorpusNormalizationMode =
    typeof options === 'string' ? options : options?.mode ?? 'standard';

  const stripClipboardTrailingNewline: boolean =
    typeof options === 'object' && options !== null
      ? options.stripClipboardTrailingNewline ?? false
      : false;

  // 1. Line ending canonicalization (all modes): CRLF (\r\n) and legacy CR (\r) -> LF (\n)
  let normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 2. Remove approved zero-width characters (all modes)
  normalized = normalized.replace(ZERO_WIDTH_REGEX, '');

  // 3. Convert approved non-breaking / fixed-width spaces to ASCII 0x20 space (all modes)
  normalized = normalized.replace(NON_BREAKING_SPACES_REGEX, ' ');

  // 4. Mode-specific transformations
  switch (mode) {
    case 'standard': {
      // Flowing prose drills: collapse all consecutive whitespace to single space, trim edges
      normalized = normalized.replace(/\s+/g, ' ').trim();
      break;
    }

    case 'developer': {
      // Developer Mode (D-07):
      // - Preserve leading indentation (spaces and tabs)
      // - Preserve tabs and meaningful internal whitespace/multi-space alignment
      // - Preserve line breaks and blank lines
      // - Strip trailing spaces and tabs from each line
      normalized = normalized.replace(/[ \t]+$/gm, '');
      break;
    }

    case 'custom': {
      // Zero Silent Content Loss:
      // - Preserve intentional line breaks, paragraphs, indentation, multi-space alignment
      // - Preserve trailing newlines by default (including multiple trailing newlines)
      // - Strip trailing newline ONLY if caller explicitly opted in with verified paste metadata
      if (stripClipboardTrailingNewline) {
        normalized = normalized.replace(/\n$/, '');
      }
      break;
    }
  }

  return normalized;
}
