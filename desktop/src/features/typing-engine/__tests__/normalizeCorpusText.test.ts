/**
 * Unit Tests for Corpus Normalization Pipeline (Stage 2.5.2 - D-07 / REV-08)
 *
 * Covers:
 * - Standard mode: whitespace collapsing, edge trimming, line endings
 * - Developer mode: indentation preservation, tabs, trailing space stripping per line
 * - Custom mode: Zero Silent Content Loss, trailing newlines preserved by default,
 *   opt-in clipboard trailing newline cleanup, intentional multi-space preservation
 * - Individual zero-width character sanitization (\u200B, \u200C, \u200D, \uFEFF)
 * - Individual non-breaking/fixed-width space conversions (\u00A0, \u202F, \u2007, \u205F)
 * - Engine target text & display consistency
 */

import { describe, it, expect } from 'vitest';
import { normalizeCorpusText } from '../utils/normalizeCorpusText';
import { useTypingEngineStore } from '../store/useTypingEngineStore';

describe('normalizeCorpusText (Stage 2.5.2 - D-07 / REV-08)', () => {
  describe('Mode A: Standard Built-in Corpora', () => {
    it('collapses consecutive whitespace characters into a single space and trims edges', () => {
      const input = '   The   quick \t brown \r\n\r\n fox   jumps   ';
      const output = normalizeCorpusText(input, 'standard');
      expect(output).toBe('The quick brown fox jumps');
    });

    it('defaults to standard mode when mode option is omitted', () => {
      const input = '  Hello   World  ';
      expect(normalizeCorpusText(input)).toBe('Hello World');
    });

    it('handles empty and whitespace-only strings gracefully', () => {
      expect(normalizeCorpusText('')).toBe('');
      expect(normalizeCorpusText('    \t\r\n  ')).toBe('');
    });
  });

  describe('Mode B: Developer Mode (D-07)', () => {
    it('preserves leading indentation with spaces, tabs, and mixed whitespace', () => {
      const code = '    const a = 1;\n\t\tconst b = 2;\n\t  const c = 3;';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('    const a = 1;\n\t\tconst b = 2;\n\t  const c = 3;');
    });

    it('preserves internal multiple spaces and column alignment', () => {
      const code = 'const id        = 101;\nconst username  = "admin";\nconst role      = "super";';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('const id        = 101;\nconst username  = "admin";\nconst role      = "super";');
    });

    it('preserves internal tabs within code lines', () => {
      const code = 'SELECT\tid,\tname,\temail\tFROM\tusers;';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('SELECT\tid,\tname,\temail\tFROM\tusers;');
    });

    it('strips trailing spaces from each line while preserving indentation and line breaks', () => {
      const code = '    def calculate(x, y):   \n        result = x + y      \n    return result  ';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('    def calculate(x, y):\n        result = x + y\n    return result');
    });

    it('strips trailing tabs from each line', () => {
      const code = '\t\tlet total = 0;\t\t\n\t\ttotal += 1;\t';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('\t\tlet total = 0;\n\t\ttotal += 1;');
    });

    it('strips mixed trailing spaces and tabs from each line', () => {
      const code = 'class Service: \t \t\n    pass\t \t ';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('class Service:\n    pass');
    });

    it('preserves blank lines within code blocks', () => {
      const code = 'function a() {\n\n  return true;\n}';
      expect(normalizeCorpusText(code, 'developer')).toBe('function a() {\n\n  return true;\n}');
    });

    it('converts lines containing only spaces and tabs into empty lines', () => {
      const code = 'line1\n   \t   \nline2';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('line1\n\nline2');
    });

    it('canonicalizes CRLF and legacy CR line breaks to LF while stripping trailing whitespace', () => {
      const code = '    line1   \r\n\tline2\t\r    line3  \n';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('    line1\n\tline2\n    line3\n');
    });

    it('removes approved zero-width characters in developer mode', () => {
      const code = 'const\u200B val\uFEFF = 10;   ';
      const output = normalizeCorpusText(code, 'developer');
      expect(output).toBe('const val = 10;');
    });
  });

  describe('Mode C: Custom Text (Zero Silent Content Loss)', () => {
    it('preserves trailing spaces per line by default', () => {
      const text = 'Line 1   \nLine 2   ';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('Line 1   \nLine 2   ');
    });

    it('preserves trailing tabs per line by default', () => {
      const text = 'Line 1\t\t\nLine 2\t';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('Line 1\t\t\nLine 2\t');
    });
    it('preserves single trailing newline by default', () => {
      const text = 'Line 1\nLine 2\n';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('Line 1\nLine 2\n');
    });

    it('preserves multiple trailing newlines by default', () => {
      const text = 'Poem stanza line 1\nPoem stanza line 2\n\n\n';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('Poem stanza line 1\nPoem stanza line 2\n\n\n');
    });

    it('removes trailing newline ONLY when stripClipboardTrailingNewline is explicitly true', () => {
      const text = 'Line 1\nLine 2\n';
      const output = normalizeCorpusText(text, {
        mode: 'custom',
        stripClipboardTrailingNewline: true,
      });
      expect(output).toBe('Line 1\nLine 2');
    });

    it('preserves leading indentation and intentional consecutive spaces verbatim', () => {
      const text = '  Indented line.  Two spaces after period.    Four spaces.';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('  Indented line.  Two spaces after period.    Four spaces.');
    });

    it('preserves multiple paragraph breaks verbatim', () => {
      const text = 'Paragraph 1\n\nParagraph 2\n\n\nParagraph 3';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('Paragraph 1\n\nParagraph 2\n\n\nParagraph 3');
    });

    it('preserves foreign characters, punctuation, and Unicode symbols', () => {
      const text = '“Café naïve—über £100 & 42°C!”\n';
      const output = normalizeCorpusText(text, 'custom');
      expect(output).toBe('“Café naïve—über £100 & 42°C!”\n');
    });
  });

  describe('Line Ending Canonicalization (All Modes)', () => {
    it('canonicalizes Windows CRLF to LF', () => {
      const input = 'Alpha\r\nBeta\r\nGamma';
      expect(normalizeCorpusText(input, 'custom')).toBe('Alpha\nBeta\nGamma');
    });

    it('canonicalizes legacy Mac CR to LF', () => {
      const input = 'Alpha\rBeta\rGamma';
      expect(normalizeCorpusText(input, 'custom')).toBe('Alpha\nBeta\nGamma');
    });

    it('canonicalizes mixed line endings to LF consistently', () => {
      const input = 'Alpha\r\nBeta\rGamma\nDelta';
      expect(normalizeCorpusText(input, 'custom')).toBe('Alpha\nBeta\nGamma\nDelta');
    });
  });

  describe('Approved Zero-Width Character Sanitization', () => {
    it('strips \\u200B (Zero-Width Space)', () => {
      const input = 'Hello\u200BWorld';
      expect(normalizeCorpusText(input, 'custom')).toBe('HelloWorld');
    });

    it('strips \\u200C (Zero-Width Non-Joiner)', () => {
      const input = 'Hello\u200CWorld';
      expect(normalizeCorpusText(input, 'custom')).toBe('HelloWorld');
    });

    it('strips \\u200D (Zero-Width Joiner)', () => {
      const input = 'Hello\u200DWorld';
      expect(normalizeCorpusText(input, 'custom')).toBe('HelloWorld');
    });

    it('strips \\uFEFF (Byte Order Mark / Zero-Width No-Break Space)', () => {
      const input = '\uFEFFHello World\uFEFF';
      expect(normalizeCorpusText(input, 'custom')).toBe('Hello World');
    });

    it('strips combinations of zero-width characters across multiple words', () => {
      const input = '\uFEFFAlpha\u200B \u200CBeta\u200D\n';
      expect(normalizeCorpusText(input, 'custom')).toBe('Alpha Beta\n');
    });
  });

  describe('Approved Non-Breaking Space Conversion', () => {
    it('converts \\u00A0 (No-Break Space) to ASCII 0x20', () => {
      const input = 'A\u00A0B';
      const output = normalizeCorpusText(input, 'custom');
      expect(output).toBe('A B');
      expect(output.charCodeAt(1)).toBe(0x20);
    });

    it('converts \\u202F (Narrow No-Break Space) to ASCII 0x20', () => {
      const input = '100\u202Fkm';
      const output = normalizeCorpusText(input, 'custom');
      expect(output).toBe('100 km');
      expect(output.charCodeAt(3)).toBe(0x20);
    });

    it('converts \\u2007 (Figure Space) to ASCII 0x20', () => {
      const input = 'No.\u200742';
      const output = normalizeCorpusText(input, 'custom');
      expect(output).toBe('No. 42');
      expect(output.charCodeAt(3)).toBe(0x20);
    });

    it('converts \\u205F (Medium Mathematical Space) to ASCII 0x20', () => {
      const input = 'x\u205F+\u205Fy';
      const output = normalizeCorpusText(input, 'custom');
      expect(output).toBe('x + y');
      expect(output.charCodeAt(1)).toBe(0x20);
      expect(output.charCodeAt(3)).toBe(0x20);
    });
  });

  describe('Single Source of Truth: Engine & Display Equivalence', () => {
    it('guarantees typing engine characters match normalized text character-for-character', () => {
      const rawCustom = '  Line 1\u00A0with special\u200B chars.\r\nLine 2\n';
      const normalized = normalizeCorpusText(rawCustom, 'custom');

      const store = useTypingEngineStore.getState();
      if (store.engineState !== 'IDLE') {
        store.resetSession();
      }
      store.initializeSession(normalized);

      const state = useTypingEngineStore.getState();
      const reconstructed = state.characters.map((c) => c.char).join('');

      expect(reconstructed).toBe(normalized);
      expect(reconstructed).toBe('  Line 1 with special chars.\nLine 2\n');
      expect(state.characters.length).toBe(normalized.length);
    });
  });
});
