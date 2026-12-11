/**
 * Scoped Keystroke Capture Hook for Typing Trainer (Stage 2.5.0)
 *
 * Attaches to an active practice canvas ref or container:
 * - Scopes key listening strictly to the focused typing surface (tabIndex={0}).
 * - Prevents default browser scroll on Space, Backspace, and Tab.
 * - Handles Escape for instant session pause/resume.
 * - Tracks IME composition events to enforce Decision D-02 (intermediate keystroke suppression).
 */

import { useRef, useEffect, useCallback } from 'react';
import { classifyKeystroke } from '../core/keystrokeClassifier';
import type { RawKeyboardEventLike } from '../core/keystrokeClassifier';
import type { KeystrokeClassification } from '../types';

export interface PhysicalKeyActivityEvent {
  code: string;
  key: string;
  phase: 'down' | 'up';
  classification?: KeystrokeClassification;
}

export interface UseKeystrokeCaptureOptions {
  isActive: boolean;
  onClassifiedKey: (classification: KeystrokeClassification) => void;
  onPhysicalKeyActivity?: (event: PhysicalKeyActivityEvent) => void;
  onEscape?: () => void;
  allowPause?: boolean;
}

export function useKeystrokeCapture({
  isActive,
  onClassifiedKey,
  onPhysicalKeyActivity,
  onEscape,
  allowPause = true,
}: UseKeystrokeCaptureOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isComposingRef = useRef<boolean>(false);

  const handleCompositionStart = useCallback(() => {
    isComposingRef.current = true;
  }, []);

  const handleCompositionEnd = useCallback(() => {
    isComposingRef.current = false;
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isActive) {
        return;
      }

      // Check for Escape pause toggle
      if (e.key === 'Escape') {
        if (allowPause && onEscape) {
          e.preventDefault();
          onEscape();
          return;
        }
      }

      // Prevent default browser scrolling and focus loss for typing keys
      if (
        e.key === 'Backspace' ||
        e.key === ' ' ||
        e.key === 'Tab' ||
        (e.key === 'Enter' && !e.shiftKey)
      ) {
        e.preventDefault();
      }

      const eventPayload: RawKeyboardEventLike = {
        key: e.key,
        isComposing: isComposingRef.current || e.isComposing,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
      };

      const classification = classifyKeystroke(eventPayload);
      onClassifiedKey(classification);
      onPhysicalKeyActivity?.({
        code: e.code,
        key: e.key,
        phase: 'down',
        classification,
      });
    },
    [isActive, allowPause, onEscape, onClassifiedKey, onPhysicalKeyActivity]
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (!isActive || !onPhysicalKeyActivity) {
        return;
      }
      onPhysicalKeyActivity({
        code: e.code,
        key: e.key,
        phase: 'up',
      });
    },
    [isActive, onPhysicalKeyActivity]
  );

  const handleSurfaceBlur = useCallback(() => {
    onPhysicalKeyActivity?.({
      code: '__ALL__',
      key: '',
      phase: 'up',
    });
  }, [onPhysicalKeyActivity]);

  // Attach scoped event listeners to container element
  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    element.addEventListener('keydown', handleKeyDown);
    element.addEventListener('keyup', handleKeyUp);
    element.addEventListener('blur', handleSurfaceBlur);
    element.addEventListener('compositionstart', handleCompositionStart);
    element.addEventListener('compositionend', handleCompositionEnd);

    return () => {
      element.removeEventListener('keydown', handleKeyDown);
      element.removeEventListener('keyup', handleKeyUp);
      element.removeEventListener('blur', handleSurfaceBlur);
      element.removeEventListener('compositionstart', handleCompositionStart);
      element.removeEventListener('compositionend', handleCompositionEnd);
    };
  }, [handleKeyDown, handleKeyUp, handleSurfaceBlur, handleCompositionStart, handleCompositionEnd]);

  const focusSurface = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.focus();
    }
  }, []);

  return {
    containerRef,
    focusSurface,
    isComposing: isComposingRef.current,
  };
}
