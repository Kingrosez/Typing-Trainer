/**
 * Canonical D2 Finger-Zone Palette & Compact 60-Key en-US ANSI Matrix
 *
 * Adheres strictly to:
 * - PO-253-02-D04 & D2 COLOR_TOKENS.md#L77-L82 (canonical 5-color bilateral finger palette)
 * - PO-253-02-D05 & M4-PO-03 (opposite-hand Shift chords & non-color finger indicators)
 * - CUR-03 Bundle 1 (60-key compact layout: Esc at Row 1 Col 1, 46 printable keys + Spacebar,
 *   unique physical modifier IDs ShiftLeft/ShiftRight/ControlLeft/ControlRight/AltLeft/AltRight,
 *   firmware Fn excluded from interactive targets)
 */

export type FingerZone = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

export type FingerId =
  | 'lp'
  | 'lr'
  | 'lm'
  | 'li'
  | 'lt'
  | 'rt'
  | 'ri'
  | 'rm'
  | 'rr'
  | 'rp';

export interface FingerMetadata {
  id: FingerId;
  hand: 'left' | 'right';
  zone: FingerZone;
  shortBadge: string;
  fullName: string;
  homeAnchorKey: string;
  homeAnchorCode: string;
}

export interface FingerZoneThemeTokens {
  zone: FingerZone;
  tokenName: string;
  swatchHex: string;
  darkTopFill: string;
  darkSideFill: string;
  darkBorder: string;
  darkText: string;
  darkGlowRgb: string;
  lightTopFill: string;
  lightSideFill: string;
  lightBorder: string;
  lightText: string;
  lightGlowRgb: string;
  badgeClass: string;
  legendLabel: string;
}

export const D2_FINGER_ZONE_TOKENS: Record<FingerZone, FingerZoneThemeTokens> = {
  pinky: {
    zone: 'pinky',
    tokenName: 'Soft Lavender',
    swatchHex: '#C4B5FD',
    darkTopFill: 'linear-gradient(165deg, rgba(196, 181, 253, 0.28) 0%, rgba(139, 92, 246, 0.16) 100%)',
    darkSideFill: '#241E42',
    darkBorder: 'rgba(196, 181, 253, 0.62)',
    darkText: '#EDE9FE',
    darkGlowRgb: '196, 181, 253',
    lightTopFill: 'linear-gradient(165deg, #F5F3FF 0%, #EDE9FE 100%)',
    lightSideFill: '#DDD6FE',
    lightBorder: '#A78BFA',
    lightText: '#4C1D95',
    lightGlowRgb: '124, 58, 237',
    badgeClass:
      'bg-violet-500/15 text-violet-800 dark:text-violet-200 border-violet-400/50',
    legendLabel: 'Pinky (Lavender)',
  },
  ring: {
    zone: 'ring',
    tokenName: 'Soft Rose',
    swatchHex: '#FECDD3',
    darkTopFill: 'linear-gradient(165deg, rgba(254, 205, 211, 0.28) 0%, rgba(244, 63, 94, 0.15) 100%)',
    darkSideFill: '#3B1E2A',
    darkBorder: 'rgba(254, 205, 211, 0.62)',
    darkText: '#FFE4E6',
    darkGlowRgb: '254, 205, 211',
    lightTopFill: 'linear-gradient(165deg, #FFF1F2 0%, #FFE4E6 100%)',
    lightSideFill: '#FECDD3',
    lightBorder: '#FB7185',
    lightText: '#881337',
    lightGlowRgb: '225, 29, 72',
    badgeClass:
      'bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-400/50',
    legendLabel: 'Ring (Rose)',
  },
  middle: {
    zone: 'middle',
    tokenName: 'Soft Cream',
    swatchHex: '#FEF08A',
    darkTopFill: 'linear-gradient(165deg, rgba(254, 240, 138, 0.27) 0%, rgba(234, 179, 8, 0.14) 100%)',
    darkSideFill: '#332B19',
    darkBorder: 'rgba(254, 240, 138, 0.62)',
    darkText: '#FEF9C3',
    darkGlowRgb: '254, 240, 138',
    lightTopFill: 'linear-gradient(165deg, #FEFCE8 0%, #FEF9C3 100%)',
    lightSideFill: '#FDE68A',
    lightBorder: '#EAB308',
    lightText: '#713F12',
    lightGlowRgb: '202, 138, 4',
    badgeClass:
      'bg-amber-400/20 text-amber-900 dark:text-amber-200 border-amber-400/50',
    legendLabel: 'Middle (Cream)',
  },
  index: {
    zone: 'index',
    tokenName: 'Soft Mint',
    swatchHex: '#A7F3D0',
    darkTopFill: 'linear-gradient(165deg, rgba(167, 243, 208, 0.28) 0%, rgba(16, 185, 129, 0.16) 100%)',
    darkSideFill: '#18342E',
    darkBorder: 'rgba(167, 243, 208, 0.64)',
    darkText: '#D1FAE5',
    darkGlowRgb: '167, 243, 208',
    lightTopFill: 'linear-gradient(165deg, #ECFDF5 0%, #D1FAE5 100%)',
    lightSideFill: '#A7F3D0',
    lightBorder: '#34D399',
    lightText: '#064E3B',
    lightGlowRgb: '5, 150, 105',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-400/50',
    legendLabel: 'Index (Mint • F/J)',
  },
  thumb: {
    zone: 'thumb',
    tokenName: 'Muted Slate',
    swatchHex: '#E2E8F0',
    darkTopFill: 'linear-gradient(165deg, rgba(226, 232, 240, 0.22) 0%, rgba(100, 116, 139, 0.16) 100%)',
    darkSideFill: '#1E293B',
    darkBorder: 'rgba(226, 232, 240, 0.50)',
    darkText: '#F1F5F9',
    darkGlowRgb: '226, 232, 240',
    lightTopFill: 'linear-gradient(165deg, #F8FAFC 0%, #E2E8F0 100%)',
    lightSideFill: '#CBD5E1',
    lightBorder: '#94A3B8',
    lightText: '#1E293B',
    lightGlowRgb: '71, 85, 105',
    badgeClass:
      'bg-slate-500/15 text-slate-800 dark:text-slate-200 border-slate-400/50',
    legendLabel: 'Thumbs (Slate)',
  },
};

export const FINGER_META: Record<FingerId, FingerMetadata> = {
  lp: {
    id: 'lp',
    hand: 'left',
    zone: 'pinky',
    shortBadge: 'L-Pinky',
    fullName: 'Left Pinky Finger',
    homeAnchorKey: 'A',
    homeAnchorCode: 'KeyA',
  },
  lr: {
    id: 'lr',
    hand: 'left',
    zone: 'ring',
    shortBadge: 'L-Ring',
    fullName: 'Left Ring Finger',
    homeAnchorKey: 'S',
    homeAnchorCode: 'KeyS',
  },
  lm: {
    id: 'lm',
    hand: 'left',
    zone: 'middle',
    shortBadge: 'L-Mid',
    fullName: 'Left Middle Finger',
    homeAnchorKey: 'D',
    homeAnchorCode: 'KeyD',
  },
  li: {
    id: 'li',
    hand: 'left',
    zone: 'index',
    shortBadge: 'L-Ind',
    fullName: 'Left Index Finger',
    homeAnchorKey: 'F',
    homeAnchorCode: 'KeyF',
  },
  lt: {
    id: 'lt',
    hand: 'left',
    zone: 'thumb',
    shortBadge: 'L-Thumb',
    fullName: 'Left Thumb',
    homeAnchorKey: 'Space',
    homeAnchorCode: 'Space',
  },
  rt: {
    id: 'rt',
    hand: 'right',
    zone: 'thumb',
    shortBadge: 'R-Thumb',
    fullName: 'Right Thumb',
    homeAnchorKey: 'Space',
    homeAnchorCode: 'Space',
  },
  ri: {
    id: 'ri',
    hand: 'right',
    zone: 'index',
    shortBadge: 'R-Ind',
    fullName: 'Right Index Finger',
    homeAnchorKey: 'J',
    homeAnchorCode: 'KeyJ',
  },
  rm: {
    id: 'rm',
    hand: 'right',
    zone: 'middle',
    shortBadge: 'R-Mid',
    fullName: 'Right Middle Finger',
    homeAnchorKey: 'K',
    homeAnchorCode: 'KeyK',
  },
  rr: {
    id: 'rr',
    hand: 'right',
    zone: 'ring',
    shortBadge: 'R-Ring',
    fullName: 'Right Ring Finger',
    homeAnchorKey: 'L',
    homeAnchorCode: 'KeyL',
  },
  rp: {
    id: 'rp',
    hand: 'right',
    zone: 'pinky',
    shortBadge: 'R-Pinky',
    fullName: 'Right Pinky Finger',
    homeAnchorKey: ';',
    homeAnchorCode: 'Semicolon',
  },
};

export interface PhysicalKeySpec {
  id: string;
  label: string;
  shiftLabel?: string;
  unshiftedChar?: string;
  shiftedChar?: string;
  widthU: number;
  finger: FingerId;
  isHomeAnchor?: boolean;
  isHomingBump?: boolean;
  isModifier?: boolean;
  interactive?: boolean;
}

/**
 * 60-key compact en-US ANSI layout (15.0u total per row) per CUR-03 Bundle 1.
 * Every row sums to exactly 15.0u. Firmware Fn key is present visually with interactive: false.
 */
export const COMPACT_60_KEY_ROWS: ReadonlyArray<ReadonlyArray<PhysicalKeySpec>> = [
  [
    { id: 'Escape', label: 'Esc', widthU: 1, finger: 'lp', isModifier: true },
    { id: 'Digit1', label: '1', shiftLabel: '!', unshiftedChar: '1', shiftedChar: '!', widthU: 1, finger: 'lp' },
    { id: 'Digit2', label: '2', shiftLabel: '@', unshiftedChar: '2', shiftedChar: '@', widthU: 1, finger: 'lr' },
    { id: 'Digit3', label: '3', shiftLabel: '#', unshiftedChar: '3', shiftedChar: '#', widthU: 1, finger: 'lm' },
    { id: 'Digit4', label: '4', shiftLabel: '$', unshiftedChar: '4', shiftedChar: '$', widthU: 1, finger: 'li' },
    { id: 'Digit5', label: '5', shiftLabel: '%', unshiftedChar: '5', shiftedChar: '%', widthU: 1, finger: 'li' },
    { id: 'Digit6', label: '6', shiftLabel: '^', unshiftedChar: '6', shiftedChar: '^', widthU: 1, finger: 'ri' },
    { id: 'Digit7', label: '7', shiftLabel: '&', unshiftedChar: '7', shiftedChar: '&', widthU: 1, finger: 'ri' },
    { id: 'Digit8', label: '8', shiftLabel: '*', unshiftedChar: '8', shiftedChar: '*', widthU: 1, finger: 'rm' },
    { id: 'Digit9', label: '9', shiftLabel: '(', unshiftedChar: '9', shiftedChar: '(', widthU: 1, finger: 'rr' },
    { id: 'Digit0', label: '0', shiftLabel: ')', unshiftedChar: '0', shiftedChar: ')', widthU: 1, finger: 'rp' },
    { id: 'Minus', label: '-', shiftLabel: '_', unshiftedChar: '-', shiftedChar: '_', widthU: 1, finger: 'rp' },
    { id: 'Equal', label: '=', shiftLabel: '+', unshiftedChar: '=', shiftedChar: '+', widthU: 1, finger: 'rp' },
    { id: 'Backspace', label: 'Back', widthU: 2, finger: 'rp', isModifier: true },
  ],
  [
    { id: 'Tab', label: 'Tab', widthU: 1.5, finger: 'lp', isModifier: true },
    { id: 'KeyQ', label: 'Q', unshiftedChar: 'q', shiftedChar: 'Q', widthU: 1, finger: 'lp' },
    { id: 'KeyW', label: 'W', unshiftedChar: 'w', shiftedChar: 'W', widthU: 1, finger: 'lr' },
    { id: 'KeyE', label: 'E', unshiftedChar: 'e', shiftedChar: 'E', widthU: 1, finger: 'lm' },
    { id: 'KeyR', label: 'R', unshiftedChar: 'r', shiftedChar: 'R', widthU: 1, finger: 'li' },
    { id: 'KeyT', label: 'T', unshiftedChar: 't', shiftedChar: 'T', widthU: 1, finger: 'li' },
    { id: 'KeyY', label: 'Y', unshiftedChar: 'y', shiftedChar: 'Y', widthU: 1, finger: 'ri' },
    { id: 'KeyU', label: 'U', unshiftedChar: 'u', shiftedChar: 'U', widthU: 1, finger: 'ri' },
    { id: 'KeyI', label: 'I', unshiftedChar: 'i', shiftedChar: 'I', widthU: 1, finger: 'rm' },
    { id: 'KeyO', label: 'O', unshiftedChar: 'o', shiftedChar: 'O', widthU: 1, finger: 'rr' },
    { id: 'KeyP', label: 'P', unshiftedChar: 'p', shiftedChar: 'P', widthU: 1, finger: 'rp' },
    { id: 'BracketLeft', label: '[', shiftLabel: '{', unshiftedChar: '[', shiftedChar: '{', widthU: 1, finger: 'rp' },
    { id: 'BracketRight', label: ']', shiftLabel: '}', unshiftedChar: ']', shiftedChar: '}', widthU: 1, finger: 'rp' },
    { id: 'Backslash', label: '\\', shiftLabel: '|', unshiftedChar: '\\', shiftedChar: '|', widthU: 1.5, finger: 'rp' },
  ],
  [
    { id: 'CapsLock', label: 'Caps', widthU: 1.75, finger: 'lp', isModifier: true },
    { id: 'KeyA', label: 'A', unshiftedChar: 'a', shiftedChar: 'A', widthU: 1, finger: 'lp', isHomeAnchor: true },
    { id: 'KeyS', label: 'S', unshiftedChar: 's', shiftedChar: 'S', widthU: 1, finger: 'lr', isHomeAnchor: true },
    { id: 'KeyD', label: 'D', unshiftedChar: 'd', shiftedChar: 'D', widthU: 1, finger: 'lm', isHomeAnchor: true },
    { id: 'KeyF', label: 'F', unshiftedChar: 'f', shiftedChar: 'F', widthU: 1, finger: 'li', isHomeAnchor: true, isHomingBump: true },
    { id: 'KeyG', label: 'G', unshiftedChar: 'g', shiftedChar: 'G', widthU: 1, finger: 'li' },
    { id: 'KeyH', label: 'H', unshiftedChar: 'h', shiftedChar: 'H', widthU: 1, finger: 'ri' },
    { id: 'KeyJ', label: 'J', unshiftedChar: 'j', shiftedChar: 'J', widthU: 1, finger: 'ri', isHomeAnchor: true, isHomingBump: true },
    { id: 'KeyK', label: 'K', unshiftedChar: 'k', shiftedChar: 'K', widthU: 1, finger: 'rm', isHomeAnchor: true },
    { id: 'KeyL', label: 'L', unshiftedChar: 'l', shiftedChar: 'L', widthU: 1, finger: 'rr', isHomeAnchor: true },
    { id: 'Semicolon', label: ';', shiftLabel: ':', unshiftedChar: ';', shiftedChar: ':', widthU: 1, finger: 'rp', isHomeAnchor: true },
    { id: 'Quote', label: "'", shiftLabel: '"', unshiftedChar: "'", shiftedChar: '"', widthU: 1, finger: 'rp' },
    { id: 'Enter', label: 'Enter', widthU: 2.25, finger: 'rp', isModifier: true },
  ],
  [
    { id: 'ShiftLeft', label: 'Shift', widthU: 2.25, finger: 'lp', isModifier: true },
    { id: 'KeyZ', label: 'Z', unshiftedChar: 'z', shiftedChar: 'Z', widthU: 1, finger: 'lp' },
    { id: 'KeyX', label: 'X', unshiftedChar: 'x', shiftedChar: 'X', widthU: 1, finger: 'lr' },
    { id: 'KeyC', label: 'C', unshiftedChar: 'c', shiftedChar: 'C', widthU: 1, finger: 'lm' },
    { id: 'KeyV', label: 'V', unshiftedChar: 'v', shiftedChar: 'V', widthU: 1, finger: 'li' },
    { id: 'KeyB', label: 'B', unshiftedChar: 'b', shiftedChar: 'B', widthU: 1, finger: 'li' },
    { id: 'KeyN', label: 'N', unshiftedChar: 'n', shiftedChar: 'N', widthU: 1, finger: 'ri' },
    { id: 'KeyM', label: 'M', unshiftedChar: 'm', shiftedChar: 'M', widthU: 1, finger: 'ri' },
    { id: 'Comma', label: ',', shiftLabel: '<', unshiftedChar: ',', shiftedChar: '<', widthU: 1, finger: 'rm' },
    { id: 'Period', label: '.', shiftLabel: '>', unshiftedChar: '.', shiftedChar: '>', widthU: 1, finger: 'rr' },
    { id: 'Slash', label: '/', shiftLabel: '?', unshiftedChar: '/', shiftedChar: '?', widthU: 1, finger: 'rp' },
    { id: 'ShiftRight', label: 'Shift', widthU: 2.75, finger: 'rp', isModifier: true },
  ],
  [
    { id: 'ControlLeft', label: 'Ctrl', widthU: 1.25, finger: 'lp', isModifier: true },
    { id: 'MetaLeft', label: 'Win', widthU: 1.25, finger: 'lp', isModifier: true },
    { id: 'AltLeft', label: 'Alt', widthU: 1.25, finger: 'lt', isModifier: true },
    { id: 'Space', label: 'SPACEBAR', unshiftedChar: ' ', widthU: 6.25, finger: 'rt', isHomeAnchor: true },
    { id: 'AltRight', label: 'Alt', widthU: 1.25, finger: 'rt', isModifier: true },
    { id: 'Fn', label: 'Fn', widthU: 1.25, finger: 'rp', isModifier: true, interactive: false },
    { id: 'ControlRight', label: 'Ctrl', widthU: 2.5, finger: 'rp', isModifier: true },
  ],
];

export interface KeyCenterCoordinate {
  id: string;
  xPercent: number;
  yPercent: number;
  rowIndex: number;
  spec: PhysicalKeySpec;
}

const ROW_TOP_PERCENTS = [10, 30, 50, 70, 90] as const;

export const KEY_COORDINATE_MAP: ReadonlyMap<string, KeyCenterCoordinate> = (() => {
  const map = new Map<string, KeyCenterCoordinate>();
  COMPACT_60_KEY_ROWS.forEach((row, rowIndex) => {
    let cursorU = 0;
    const yPercent = ROW_TOP_PERCENTS[rowIndex] ?? 50;
    for (const key of row) {
      const centerU = cursorU + key.widthU / 2;
      map.set(key.id, {
        id: key.id,
        xPercent: (centerU / 15) * 100,
        yPercent,
        rowIndex,
        spec: key,
      });
      cursorU += key.widthU;
    }
  });
  return map;
})();

export interface KeyTargetResolveOptions {
  preferredThumb?: 'lt' | 'rt';
  previousChar?: string;
}

export interface ResolvedKeyTarget {
  rawInput: string;
  primaryKeyId: string;
  primaryLabel: string;
  primaryFinger: FingerId;
  primaryZone: FingerZone;
  requiresShift: boolean;
  modifierKeyId: 'ShiftLeft' | 'ShiftRight' | null;
  modifierFinger: 'lp' | 'rp' | null;
  homeAnchorKeyId: string;
  badgeText: string;
  shiftBadgeText: string | null;
  accessibilityLabel: string;
  spaceThumbSide?: 'left' | 'right';
}

const CHAR_LOOKUP: Map<string, { spec: PhysicalKeySpec; requiresShift: boolean }> = (() => {
  const map = new Map<string, { spec: PhysicalKeySpec; requiresShift: boolean }>();
  for (const row of COMPACT_60_KEY_ROWS) {
    for (const key of row) {
      if (key.interactive === false) continue;
      if (key.unshiftedChar !== undefined) {
        map.set(key.unshiftedChar, { spec: key, requiresShift: false });
      }
      if (key.shiftedChar !== undefined) {
        map.set(key.shiftedChar, { spec: key, requiresShift: true });
      }
    }
  }
  return map;
})();

const CODE_LOOKUP: Map<string, PhysicalKeySpec> = (() => {
  const map = new Map<string, PhysicalKeySpec>();
  for (const row of COMPACT_60_KEY_ROWS) {
    for (const key of row) {
      map.set(key.id, key);
    }
  }
  return map;
})();

/**
 * Resolves Spacebar thumb assignment under CUR-02 Alt A (lateralized left/right thumb identity).
 * Alternates to Left Thumb after a right-hand character and defaults to Right Thumb otherwise.
 */
export function resolveSpaceThumbForContext(
  previousChar?: string,
  preferredThumb?: 'lt' | 'rt'
): 'lt' | 'rt' {
  if (preferredThumb === 'lt' || preferredThumb === 'rt') {
    return preferredThumb;
  }
  if (previousChar && previousChar !== ' ') {
    const prev = CHAR_LOOKUP.get(previousChar);
    if (prev) {
      const prevHand = FINGER_META[prev.spec.finger].hand;
      return prevHand === 'right' ? 'lt' : 'rt';
    }
  }
  return 'rt';
}

export function resolveKeyTarget(
  charOrKey: string | undefined | null,
  options?: KeyTargetResolveOptions
): ResolvedKeyTarget | null {
  if (charOrKey === undefined || charOrKey === null || charOrKey === '') {
    return null;
  }

  if (charOrKey === '\n' || charOrKey === '\r' || charOrKey === 'Enter') {
    const meta = FINGER_META.rp;
    return {
      rawInput: charOrKey,
      primaryKeyId: 'Enter',
      primaryLabel: 'Enter',
      primaryFinger: 'rp',
      primaryZone: 'pinky',
      requiresShift: false,
      modifierKeyId: null,
      modifierFinger: null,
      homeAnchorKeyId: meta.homeAnchorCode,
      badgeText: meta.shortBadge,
      shiftBadgeText: null,
      accessibilityLabel: `${meta.fullName} presses Enter`,
    };
  }

  if (charOrKey === 'Shift') {
    const meta = FINGER_META.lp;
    return {
      rawInput: charOrKey,
      primaryKeyId: 'ShiftLeft',
      primaryLabel: 'Shift',
      primaryFinger: 'lp',
      primaryZone: 'pinky',
      requiresShift: true,
      modifierKeyId: 'ShiftRight',
      modifierFinger: 'rp',
      homeAnchorKeyId: meta.homeAnchorCode,
      badgeText: 'L/R-Pinky',
      shiftBadgeText: 'Opposite-hand Shift',
      accessibilityLabel: 'Use opposite-hand pinky for Shift key',
    };
  }

  if (charOrKey === 'Tab' || charOrKey === '\t') {
    const meta = FINGER_META.lp;
    return {
      rawInput: charOrKey,
      primaryKeyId: 'Tab',
      primaryLabel: 'Tab',
      primaryFinger: 'lp',
      primaryZone: 'pinky',
      requiresShift: false,
      modifierKeyId: null,
      modifierFinger: null,
      homeAnchorKeyId: meta.homeAnchorCode,
      badgeText: meta.shortBadge,
      shiftBadgeText: null,
      accessibilityLabel: `${meta.fullName} reaches Tab from home anchor A`,
    };
  }

  if (charOrKey === 'lt' || charOrKey === 'LeftThumb' || charOrKey === 'L-Thumb') {
    const meta = FINGER_META.lt;
    return {
      rawInput: charOrKey,
      primaryKeyId: 'Space',
      primaryLabel: 'Space (L)',
      primaryFinger: 'lt',
      primaryZone: 'thumb',
      requiresShift: false,
      modifierKeyId: null,
      modifierFinger: null,
      homeAnchorKeyId: 'Space',
      badgeText: meta.shortBadge,
      shiftBadgeText: null,
      accessibilityLabel: `${meta.fullName} presses left Spacebar zone from neutral posture`,
      spaceThumbSide: 'left',
    };
  }

  if (charOrKey === 'rt' || charOrKey === 'RightThumb' || charOrKey === 'R-Thumb') {
    const meta = FINGER_META.rt;
    return {
      rawInput: charOrKey,
      primaryKeyId: 'Space',
      primaryLabel: 'Space (R)',
      primaryFinger: 'rt',
      primaryZone: 'thumb',
      requiresShift: false,
      modifierKeyId: null,
      modifierFinger: null,
      homeAnchorKeyId: 'Space',
      badgeText: meta.shortBadge,
      shiftBadgeText: null,
      accessibilityLabel: `${meta.fullName} presses right Spacebar zone from neutral posture`,
      spaceThumbSide: 'right',
    };
  }

  if (charOrKey === ' ' || charOrKey === 'Space') {
    const thumbFinger = resolveSpaceThumbForContext(options?.previousChar, options?.preferredThumb);
    const meta = FINGER_META[thumbFinger];
    const side = thumbFinger === 'lt' ? 'left' : 'right';
    return {
      rawInput: charOrKey,
      primaryKeyId: 'Space',
      primaryLabel: 'Space',
      primaryFinger: thumbFinger,
      primaryZone: 'thumb',
      requiresShift: false,
      modifierKeyId: null,
      modifierFinger: null,
      homeAnchorKeyId: 'Space',
      badgeText: meta.shortBadge,
      shiftBadgeText: null,
      accessibilityLabel: `${meta.fullName} presses ${side} Spacebar from neutral rest position`,
      spaceThumbSide: side,
    };
  }

  // Direct physical key ID lookup (e.g. Escape, AltLeft, AltRight, ControlLeft)
  if (charOrKey.length > 1) {
    const physicalSpec = CODE_LOOKUP.get(charOrKey);
    if (physicalSpec && physicalSpec.interactive !== false) {
      const meta = FINGER_META[physicalSpec.finger];
      return {
        rawInput: charOrKey,
        primaryKeyId: physicalSpec.id,
        primaryLabel: physicalSpec.label,
        primaryFinger: physicalSpec.finger,
        primaryZone: meta.zone,
        requiresShift: false,
        modifierKeyId: null,
        modifierFinger: null,
        homeAnchorKeyId: meta.homeAnchorCode,
        badgeText: meta.shortBadge,
        shiftBadgeText: null,
        accessibilityLabel: `${meta.fullName} presses ${physicalSpec.label}`,
      };
    }
  }

  const hit = CHAR_LOOKUP.get(charOrKey);
  if (!hit) {
    return null;
  }

  const { spec, requiresShift } = hit;
  const meta = FINGER_META[spec.finger];
  const primaryHand = meta.hand;
  const modifierKeyId = requiresShift ? (primaryHand === 'left' ? 'ShiftRight' : 'ShiftLeft') : null;
  const modifierFinger = requiresShift ? (primaryHand === 'left' ? 'rp' : 'lp') : null;
  const shiftMeta = modifierFinger ? FINGER_META[modifierFinger] : null;
  const displayChar = requiresShift ? (spec.shiftedChar ?? spec.label) : spec.label;

  return {
    rawInput: charOrKey,
    primaryKeyId: spec.id,
    primaryLabel: displayChar,
    primaryFinger: spec.finger,
    primaryZone: meta.zone,
    requiresShift,
    modifierKeyId,
    modifierFinger,
    homeAnchorKeyId: meta.homeAnchorCode,
    badgeText: meta.shortBadge,
    shiftBadgeText: shiftMeta ? `${shiftMeta.shortBadge} (Shift)` : null,
    accessibilityLabel: shiftMeta
      ? `${meta.fullName} presses ${displayChar} while ${shiftMeta.fullName} holds ${modifierKeyId === 'ShiftLeft' ? 'Left Shift' : 'Right Shift'}`
      : `${meta.fullName} presses ${displayChar} from home anchor ${meta.homeAnchorKey}`,
  };
}

/**
 * Resolves multiple keys (e.g., lesson targetKeys from lessons-v1.json) into aggregated finger highlights.
 * Preserves Shift-chord expansion so Module 4 uppercase letters activate the opposite-hand Shift pinky.
 */
export function resolveMultiKeyTargets(keys: ReadonlyArray<string>): {
  resolvedList: ResolvedKeyTarget[];
  highlightedKeyIds: Set<string>;
  highlightedFingers: Set<FingerId>;
  fingerSummaryBadges: string[];
} {
  const resolvedList: ResolvedKeyTarget[] = [];
  const highlightedKeyIds = new Set<string>();
  const highlightedFingers = new Set<FingerId>();
  const badgeSet = new Set<string>();

  for (const k of keys) {
    const resolved = resolveKeyTarget(k);
    if (!resolved) continue;
    resolvedList.push(resolved);

    if (k === 'Shift') {
      highlightedKeyIds.add('ShiftLeft');
      highlightedKeyIds.add('ShiftRight');
      highlightedFingers.add('lp');
      highlightedFingers.add('rp');
      badgeSet.add('L-Pinky (Shift)');
      badgeSet.add('R-Pinky (Shift)');
      continue;
    }

    highlightedKeyIds.add(resolved.primaryKeyId);
    highlightedFingers.add(resolved.primaryFinger);
    badgeSet.add(`${resolved.badgeText}: ${resolved.primaryLabel}`);
    if (resolved.modifierKeyId && resolved.modifierFinger) {
      highlightedKeyIds.add(resolved.modifierKeyId);
      highlightedFingers.add(resolved.modifierFinger);
      if (resolved.shiftBadgeText) {
        badgeSet.add(resolved.shiftBadgeText);
      }
    }
  }

  return {
    resolvedList,
    highlightedKeyIds,
    highlightedFingers,
    fingerSummaryBadges: Array.from(badgeSet),
  };
}
