import { describe, it, expect } from 'vitest';
import {
  partitionTextIntoLines,
  calculateChunkState,
  MAX_LINES_PER_CHUNK,
  LINE_HEIGHT_PX,
} from '../utils/viewportLineChunker';

describe('SCR-202: Viewport Line Chunker (Decision D-03)', () => {
  describe('partitionTextIntoLines', () => {
    it('returns empty array for empty string', () => {
      expect(partitionTextIntoLines('')).toEqual([]);
    });

    it('partitions continuous standard prose into lines without splitting words', () => {
      const prose = 'The quick brown fox jumps over the lazy dog and runs through the peaceful forest.';
      const lines = partitionTextIntoLines(prose, false, 30);

      expect(lines.length).toBeGreaterThan(1);
      // All characters accounted for
      const reconstructed = lines.map((l) => l.text).join('');
      expect(reconstructed).toBe(prose);

      // Each line respects bounds
      for (const line of lines) {
        expect(line.startIndex).toBeLessThan(line.endIndex);
        expect(line.text.length).toBe(line.endIndex - line.startIndex);
      }
    });

    it('partitions code and custom text strictly on newline boundaries preserving indentation', () => {
      const code = 'function add(a: number, b: number): number {\n  const sum = a + b;\n  return sum;\n}';
      const lines = partitionTextIntoLines(code, true);

      expect(lines.length).toBe(4);
      expect(lines[0]?.text).toBe('function add(a: number, b: number): number {\n');
      expect(lines[1]?.text).toBe('  const sum = a + b;\n');
      expect(lines[1]?.startIndex).toBe('function add(a: number, b: number): number {\n'.length);
      expect(lines[2]?.text).toBe('  return sum;\n');
      expect(lines[3]?.text).toBe('}');
    });

    it('naturally wraps long lines exceeding maxCharsPerLine without silent content loss (REV-14 / REV-19)', () => {
      // 77-character line with newline
      const longCustomLine = 'Consistent touch-typing with proper hand posture develops deep muscle memory.\n';
      const lines = partitionTextIntoLines(longCustomLine, false, 52);

      // Must be wrapped into 2 lines
      expect(lines.length).toBe(2);
      expect(lines[0]!.text.length).toBeLessThanOrEqual(52);
      // Trailing newline preserved on final segment
      expect(lines[1]!.text.endsWith('\n')).toBe(true);

      // Zero content loss invariant
      const reconstructed = lines.map((l) => l.text).join('');
      expect(reconstructed).toBe(longCustomLine);
    });
  });

  describe('calculateChunkState (D-03 5-line viewport & <=20 DOM line elements)', () => {
    it('strictly limits chunk size to at most 20 line elements', () => {
      // Generate 50 lines of text
      const multiLineText = Array.from({ length: 50 }, (_, i) => `Line ${i + 1} of long passage text.`).join('\n');
      const allLines = partitionTextIntoLines(multiLineText, true);

      expect(allLines.length).toBe(50);

      // On line 0 (cursor at 0)
      const chunk0 = calculateChunkState(allLines, 0);
      expect(chunk0.chunkIndex).toBe(0);
      expect(chunk0.chunkLines.length).toBe(MAX_LINES_PER_CHUNK); // Exactly 20
      expect(chunk0.chunkLines.length).toBeLessThanOrEqual(20);
      expect(chunk0.activeLineIndex).toBe(0);
      expect(chunk0.offsetLines).toBe(0);
      expect(chunk0.translateY).toBe(0);

      // Move to line 25 (in chunk 1)
      const line25Start = allLines[25]!.startIndex;
      const chunk1 = calculateChunkState(allLines, line25Start);
      expect(chunk1.chunkIndex).toBe(1);
      expect(chunk1.chunkLines.length).toBe(MAX_LINES_PER_CHUNK); // Exactly 20
      expect(chunk1.chunkLines.length).toBeLessThanOrEqual(20);
      expect(chunk1.activeLineIndex).toBe(25);
    });

    it('maintains 5-line visible window and centers active line at position 3 (offset index 2)', () => {
      const lines = Array.from({ length: 15 }, (_, i) => `Line ${i + 1} of passage text.`).join('\n');
      const allLines = partitionTextIntoLines(lines, true);

      // Line 0: offsetLines = 0 (top of 5-line view)
      expect(calculateChunkState(allLines, allLines[0]!.startIndex).offsetLines).toBe(0);

      // Line 1: offsetLines = 0
      expect(calculateChunkState(allLines, allLines[1]!.startIndex).offsetLines).toBe(0);

      // Line 2: offsetLines = 0
      expect(calculateChunkState(allLines, allLines[2]!.startIndex).offsetLines).toBe(0);

      // Line 3: offsetLines = 1 (smooth scroll up by 1 line)
      const state3 = calculateChunkState(allLines, allLines[3]!.startIndex);
      expect(state3.offsetLines).toBe(1);
      expect(state3.translateY).toBe(-1 * LINE_HEIGHT_PX);

      // Line 4: offsetLines = 2
      const state4 = calculateChunkState(allLines, allLines[4]!.startIndex);
      expect(state4.offsetLines).toBe(2);
      expect(state4.translateY).toBe(-2 * LINE_HEIGHT_PX);
    });

    it('handles edge case when cursor is at the end of the text', () => {
      const singleLine = partitionTextIntoLines('Single line passage.', false);
      const state = calculateChunkState(singleLine, 20);

      expect(state.activeLineIndex).toBe(0);
      expect(state.chunkLines.length).toBe(1);
      expect(state.offsetLines).toBe(0);
      expect(state.translateY).toBe(0);
    });
  });
});
