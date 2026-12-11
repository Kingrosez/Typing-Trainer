/**
 * Keystroke Classifier for Typing Trainer Headless Engine (Stage 2.5.0)
 *
 * Segregates user keyboard events into:
 * - Printable characters (including space and international characters)
 * - Backspace (for character correction and caret retreat)
 * - Enter (line advance / auto-indentation)
 * - Tab (indentation control without focus loss)
 * - Modifier keys (Shift, Ctrl, Alt, Meta, CapsLock - 0 character increment, 0 errors)
 * - Composing events (IME composition event suppression per Decision D-02)
 * - Ignored navigation and shortcut keys
 */

import type { KeystrokeClassification } from '../types';

const MODIFIER_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Fn',
  'FnLock',
  'AltGraph',
  'Symbol',
  'SymbolLock',
  'Hyper',
  'Super',
]);

const NAVIGATION_AND_FUNCTION_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Insert',
  'Delete',
  'Escape',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
  'NumLock',
  'ScrollLock',
  'Pause',
  'ContextMenu',
  'PrintScreen',
]);

export interface RawKeyboardEventLike {
  key: string;
  isComposing?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

/**
 * Classifies an incoming keyboard event into its deterministic engine classification.
 */
export function classifyKeystroke(e: RawKeyboardEventLike): KeystrokeClassification {
  // Decision D-02: Suppress all intermediate IME composition events
  if (e.isComposing) {
    return { type: 'COMPOSING' };
  }

  // Keyboard shortcut combinations (e.g., Ctrl+C, Ctrl+V, Cmd+R, Alt+Tab)
  // Note: On Windows international layouts, AltGr can present as Ctrl+Alt with key.length === 1.
  // Standard Ctrl or Meta shortcuts (without Alt) or multi-character Alt combinations are ignored.
  if ((e.ctrlKey && !e.altKey) || e.metaKey || (e.altKey && e.key.length > 1)) {
    return { type: 'IGNORED', key: e.key };
  }

  // Specialized controls
  if (e.key === 'Backspace') {
    return { type: 'BACKSPACE' };
  }

  if (e.key === 'Enter') {
    return { type: 'ENTER' };
  }

  if (e.key === 'Tab') {
    return { type: 'TAB' };
  }

  // Modifier keys (strictly 0 characters and 0 errors)
  if (MODIFIER_KEYS.has(e.key)) {
    return { type: 'MODIFIER', key: e.key };
  }

  // Navigation and non-typing function keys
  if (NAVIGATION_AND_FUNCTION_KEYS.has(e.key)) {
    return { type: 'IGNORED', key: e.key };
  }

  // Single-character printable inputs (95 printable ASCII, space, extended Unicode)
  if (e.key.length === 1) {
    return { type: 'PRINTABLE', char: e.key };
  }

  // Dead keys or unrecognized composite inputs
  return { type: 'IGNORED', key: e.key };
}
