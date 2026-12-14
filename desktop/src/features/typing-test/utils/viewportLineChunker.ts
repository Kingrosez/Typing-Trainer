/**
 * Viewport Line Chunker Utility for SCR-202 Live Typing Arena (Stage 2.5.2 / D-03)
 *
 * Implements strict Decision D-03 requirements:
 * 1. Exactly 5 visually visible passage lines (fixed height container with overflow hidden).
 * 2. Maximum 20 line elements in the active DOM chunk (chunkLines.length <= 20).
 * 3. Stable caret positioning and vertical centering at Line 3 (index 2) of the 5-line view.
 * 4. Deterministic word wrapping for standard prose and newline preservation for code/custom text.
 */

export interface ViewportLine {
  lineIndex: number;
  startIndex: number;
  endIndex: number; // exclusive character index in targetText
  text: string;
}

export interface ViewportChunkState {
  allLines: ViewportLine[];
  activeLineIndex: number;
  chunkIndex: number;
  chunkLines: ViewportLine[];
  offsetLines: number;
  translateY: number;
}

export const VISIBLE_LINES_COUNT = 5;
export const MAX_LINES_PER_CHUNK = 20;
export const LINE_HEIGHT_PX = 48;

/**
 * Partitions passage text into lines with natural word wrapping.
 * 
 * Invariants (Decision D-03):
 * 1. Reconstruction Invariant: lines.map(l => l.text).join('') === text (Zero Silent Content Loss).
 * 2. Horizontal Bound: Lines wrap naturally at word boundaries so line lengths fit viewport width
 *    without horizontal clipping.
 * 3. Indentation & Newline Preservation: Explicit newlines in code/custom text are preserved.
 *    Long segments between newlines are wrapped into continuation lines.
 */
export function partitionTextIntoLines(
  text: string,
  _isDeveloperMode: boolean = false,
  maxCharsPerLine: number = 52
): ViewportLine[] {
  if (!text || text.length === 0) {
    return [];
  }

  const lines: ViewportLine[] = [];
  let currentOffset = 0;

  const pushLine = (lineContent: string) => {
    const startIndex = currentOffset;
    const endIndex = currentOffset + lineContent.length;
    lines.push({
      lineIndex: lines.length,
      startIndex,
      endIndex,
      text: lineContent,
    });
    currentOffset = endIndex;
  };

  const wrapSegment = (seg: string, trailingNewline: string = '') => {
    if (seg.length === 0) {
      pushLine(trailingNewline);
      return;
    }

    if (seg.length <= maxCharsPerLine) {
      pushLine(seg + trailingNewline);
      return;
    }

    // Wrap at word boundaries
    const words = seg.split(' ');
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i]!;
      const isLast = i === words.length - 1;
      const piece = isLast ? word : word + ' ';

      if (currentLine.length + piece.length > maxCharsPerLine && currentLine.length > 0) {
        pushLine(currentLine);
        currentLine = piece;
      } else {
        currentLine += piece;
      }
    }

    if (currentLine.length > 0) {
      pushLine(currentLine + trailingNewline);
    }
  };

  if (text.includes('\n')) {
    // Explicit newline segments (code or multiline custom text)
    const rawSegments = text.split('\n');
    for (let i = 0; i < rawSegments.length; i++) {
      const seg = rawSegments[i]!;
      const hasTrailingNewline = i < rawSegments.length - 1;
      // If it's a trailing empty segment after the final newline, skip (already represented by trailing \n)
      if (i === rawSegments.length - 1 && seg.length === 0) {
        continue;
      }
      wrapSegment(seg, hasTrailingNewline ? '\n' : '');
    }
  } else {
    // Continuous prose
    wrapSegment(text, '');
  }

  return lines;
}

/**
 * Calculates the active chunk and vertical translation offset to keep the active line centered
 * within the 5-line visible viewport.
 */
export function calculateChunkState(
  allLines: ViewportLine[],
  cursorIndex: number,
  lineHeight: number = LINE_HEIGHT_PX
): ViewportChunkState {
  if (allLines.length === 0) {
    return {
      allLines: [],
      activeLineIndex: 0,
      chunkIndex: 0,
      chunkLines: [],
      offsetLines: 0,
      translateY: 0,
    };
  }

  // Find active line containing cursorIndex
  let activeLineIndex = allLines.findIndex(
    (l) => cursorIndex >= l.startIndex && cursorIndex < l.endIndex
  );

  if (activeLineIndex === -1) {
    // If cursor is at or beyond the last character
    activeLineIndex = allLines.length - 1;
  }

  // Determine active chunk (strictly at most MAX_LINES_PER_CHUNK lines)
  const chunkIndex = Math.floor(activeLineIndex / MAX_LINES_PER_CHUNK);
  const chunkStart = chunkIndex * MAX_LINES_PER_CHUNK;
  const chunkLines = allLines.slice(chunkStart, chunkStart + MAX_LINES_PER_CHUNK);

  // Line index within the active chunk
  const indexInChunk = activeLineIndex - chunkStart;

  // Calculate vertical scroll offset (keeping active line at position 2 (line 3 of 5) when past line 1)
  const maxOffset = Math.max(0, chunkLines.length - VISIBLE_LINES_COUNT);
  const offsetLines = Math.max(0, Math.min(maxOffset, indexInChunk - 2));
  const translateY = offsetLines === 0 ? 0 : -(offsetLines * lineHeight);

  return {
    allLines,
    activeLineIndex,
    chunkIndex,
    chunkLines,
    offsetLines,
    translateY,
  };
}
