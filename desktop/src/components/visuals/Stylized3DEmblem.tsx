import React, { useId } from 'react';
import { D2_FINGER_ZONE_TOKENS, type FingerZone } from './fingerPalette';

export type EmblemVariant =
  | 'keyboard-hero'
  | 'keycap-3d'
  | 'trophy-bronze'
  | 'trophy-silver'
  | 'trophy-gold'
  | 'trophy-platinum'
  | 'trophy-streak'
  | 'trophy-specialist'
  | 'trophy-locked'
  | 'xp-crystal'
  | 'streak-flame'
  | 'freeze-shield'
  | 'target-radar'
  | 'learning-compass'
  | 'dev-java'
  | 'dev-ts'
  | 'dev-js'
  | 'dev-python'
  | 'dev-sql'
  | 'dev-rust'
  | 'dev-json'
  | 'game-meteor'
  | 'game-ghost'
  | 'game-cascade'
  | 'drill-bigram'
  | 'drill-pinky'
  | 'drill-velocity'
  | 'drill-punctuation'
  | 'analytics-prism';

export interface Stylized3DEmblemProps {
  variant: EmblemVariant;
  size?: number;
  className?: string;
  keycapLegend?: string;
  fingerZone?: FingerZone;
  unlocked?: boolean;
  label?: string;
}

const TROPHY_PALETTE: Record<
  'bronze' | 'silver' | 'gold' | 'platinum' | 'streak' | 'specialist' | 'locked',
  { light: string; mid: string; dark: string; rim: string; gem: string; ped: string }
> = {
  bronze: {
    light: '#FDBA74',
    mid: '#D97706',
    dark: '#78350F',
    rim: '#FED7AA',
    gem: '#F59E0B',
    ped: '#451A03',
  },
  silver: {
    light: '#F8FAFC',
    mid: '#94A3B8',
    dark: '#334155',
    rim: '#FFFFFF',
    gem: '#38BDF8',
    ped: '#1E293B',
  },
  gold: {
    light: '#FEF08A',
    mid: '#F59E0B',
    dark: '#92400E',
    rim: '#FEF9C3',
    gem: '#3B82F6',
    ped: '#451A03',
  },
  platinum: {
    light: '#E0F2FE',
    mid: '#38BDF8',
    dark: '#0C4A6E',
    rim: '#F0F9FF',
    gem: '#A7F3D0',
    ped: '#0F172A',
  },
  streak: {
    light: '#FED7AA',
    mid: '#F97316',
    dark: '#9A3412',
    rim: '#FFEDD5',
    gem: '#FEF08A',
    ped: '#431407',
  },
  specialist: {
    light: '#DDD6FE',
    mid: '#6366F1',
    dark: '#312E81',
    rim: '#EDE9FE',
    gem: '#A7F3D0',
    ped: '#1E1B4B',
  },
  locked: {
    light: '#64748B',
    mid: '#475569',
    dark: '#1E293B',
    rim: '#94A3B8',
    gem: '#334155',
    ped: '#0F172A',
  },
};

const CODE_CUBE_PALETTE: Record<
  'dev-java' | 'dev-ts' | 'dev-js' | 'dev-python' | 'dev-sql' | 'dev-rust' | 'dev-json',
  { top: string; left: string; right: string; badge: string; text: string }
> = {
  'dev-java': { top: '#FECDD3', left: '#FB7185', right: '#BE123C', badge: 'J', text: '#4C0519' },
  'dev-ts': { top: '#BAE6FD', left: '#38BDF8', right: '#1D4ED8', badge: 'TS', text: '#0C4A6E' },
  'dev-js': { top: '#FEF08A', left: '#FACC15', right: '#B45309', badge: 'JS', text: '#422006' },
  'dev-python': { top: '#A7F3D0', left: '#34D399', right: '#047857', badge: 'PY', text: '#064E3B' },
  'dev-sql': { top: '#C4B5FD', left: '#8B5CF6', right: '#4C1D95', badge: 'DB', text: '#2E1065' },
  'dev-rust': { top: '#FED7AA', left: '#F97316', right: '#9A3412', badge: 'RS', text: '#431407' },
  'dev-json': { top: '#E2E8F0', left: '#94A3B8', right: '#334155', badge: '{}', text: '#0F172A' },
};

/**
 * Reusable stylized 3D SVG visual assets (trophies, sculpted keycaps, mechanical chassis hero,
 * code prisms, arcade badges, and learning emblems) aligned with the D2 design system.
 */
export const Stylized3DEmblem: React.FC<Stylized3DEmblemProps> = React.memo(
  ({
    variant,
    size = 44,
    className = '',
    keycapLegend = 'F',
    fingerZone = 'index',
    unlocked = true,
    label,
  }) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, '');

    if (variant === 'keycap-3d') {
      const zoneToken = D2_FINGER_ZONE_TOKENS[fingerZone];
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-skirt`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={zoneToken.swatchHex} stopOpacity="0.95" />
              <stop offset="100%" stopColor="#1E293B" stopOpacity="0.88" />
            </linearGradient>
            <radialGradient id={`${uid}-dish`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
              <stop offset="55%" stopColor={zoneToken.swatchHex} stopOpacity="0.95" />
              <stop offset="100%" stopColor={zoneToken.swatchHex} stopOpacity="0.72" />
            </radialGradient>
            <filter id={`${uid}-shadow`} x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#020617" floodOpacity="0.35" />
            </filter>
          </defs>
          {/* Extruded keycap skirt */}
          <rect
            x="6"
            y="8"
            width="52"
            height="50"
            rx="11"
            fill={`url(#${uid}-skirt)`}
            stroke={zoneToken.swatchHex}
            strokeOpacity="0.65"
            strokeWidth="1.5"
            filter={`url(#${uid}-shadow)`}
          />
          {/* Top concave DSA PBT keycap face */}
          <rect
            x="11"
            y="10"
            width="42"
            height="38"
            rx="8"
            fill={`url(#${uid}-dish)`}
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          {/* Rim sheen */}
          <path
            d="M 15 12 H 49"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <text
            x="32"
            y="34"
            textAnchor="middle"
            fill="#0F172A"
            fontSize="16"
            fontWeight="800"
            fontFamily="var(--font-mono), monospace"
          >
            {keycapLegend}
          </text>
          {(keycapLegend.toUpperCase() === 'F' || keycapLegend.toUpperCase() === 'J') && (
            <rect x="24" y="40" width="16" height="2.6" rx="1.3" fill="#2563EB" />
          )}
        </svg>
      );
    }

    if (variant === 'keyboard-hero') {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 96 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-deck`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#090D16" />
            </linearGradient>
            <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#A7F3D0" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          {/* Isometric extruded aluminum chassis */}
          <polygon points="8,44 82,56 90,46 88,36 14,22 6,32" fill="#090D16" opacity="0.55" />
          <polygon
            points="8,36 82,48 92,26 20,14"
            fill={`url(#${uid}-deck)`}
            stroke={`url(#${uid}-rim)`}
            strokeWidth="1.5"
          />
          <polygon points="8,36 82,48 82,54 8,42" fill="#0F172A" />
          <polygon points="82,48 92,26 92,32 82,54" fill="#1E293B" />
          {/* Sculpted D2 pastel rows */}
          <polygon points="21,18 29,19.3 27,23.5 19,22.2" fill="#C4B5FD" />
          <polygon points="31,19.7 39,21 37,25.2 29,23.9" fill="#FECDD3" />
          <polygon points="41,21.3 49,22.7 47,26.8 39,25.5" fill="#FEF08A" />
          <polygon points="51,23 59,24.3 57,28.5 49,27.2" fill="#A7F3D0" />
          <polygon points="61,24.7 69,26 67,30.2 59,28.8" fill="#A7F3D0" />
          <polygon points="71,26.3 83,28.3 81,32.5 69,30.5" fill="#C4B5FD" />
          {/* Home row */}
          <polygon points="18,24.5 26,25.8 24,30 16,28.7" fill="#C4B5FD" />
          <polygon points="28,26.2 36,27.5 34,31.7 26,30.3" fill="#FECDD3" />
          <polygon points="38,27.8 46,29.2 44,33.3 36,32" fill="#FEF08A" />
          <polygon points="48,29.5 56,30.8 54,35 46,33.7" fill="#3B82F6" />
          <polygon points="58,31.2 66,32.5 64,36.7 56,35.3" fill="#A7F3D0" />
          <polygon points="68,32.8 79,34.7 77,38.8 66,37" fill="#FECDD3" />
          {/* Spacebar thumb zone */}
          <polygon points="27,34 62,39.8 60,43.8 25,38" fill="#E2E8F0" />
        </svg>
      );
    }

    if (variant.startsWith('trophy-')) {
      const tier = (variant.replace('trophy-', '') as keyof typeof TROPHY_PALETTE) || 'bronze';
      const p = unlocked ? TROPHY_PALETTE[tier] : TROPHY_PALETTE.locked;
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={p.light} />
              <stop offset="48%" stopColor={p.mid} />
              <stop offset="100%" stopColor={p.dark} />
            </linearGradient>
            <linearGradient id={`${uid}-ped`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={p.mid} stopOpacity="0.9" />
              <stop offset="100%" stopColor={p.ped} />
            </linearGradient>
          </defs>
          {/* Ambient glow halo when unlocked */}
          {unlocked && (
            <ellipse cx="32" cy="28" rx="22" ry="18" fill={p.light} fillOpacity="0.14" />
          )}
          {/* Trophy handles */}
          <path
            d="M17 16 C 9 16, 9 30, 19 30 M47 16 C 55 16, 55 30, 45 30"
            fill="none"
            stroke={p.mid}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Sculpted 3D cup bowl */}
          <path
            d="M17 12 H47 L43 31 C 41.5 37.5, 36.5 40, 32 40 C 27.5 40, 22.5 37.5, 21 31 Z"
            fill={`url(#${uid}-metal)`}
            stroke={p.rim}
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          {/* Specular highlight band */}
          <path
            d="M22 15 H27 L25 32 C 24 34, 22.5 32, 22 30 Z"
            fill="#FFFFFF"
            fillOpacity={unlocked ? 0.35 : 0.12}
          />
          {/* Stem & hexagonal pedestal */}
          <rect x="29" y="39.5" width="6" height="8.5" rx="1.5" fill={p.dark} />
          <polygon points="20,48 44,48 48,55 16,55" fill={`url(#${uid}-ped)`} stroke={p.rim} strokeOpacity="0.4" strokeWidth="1" />
          {/* Center gem / lock core */}
          <polygon points="32,20 37,25 32,30 27,25" fill={p.gem} stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="0.9" />
        </svg>
      );
    }

    if (variant === 'xp-crystal') {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-cry`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <polygon points="32,6 54,20 48,48 32,58 16,48 10,20" fill={`url(#${uid}-cry)`} stroke="#E0F2FE" strokeWidth="1.4" />
          <polygon points="32,6 54,20 32,29 10,20" fill="#FFFFFF" fillOpacity="0.25" />
          <polygon points="32,29 54,20 48,48 32,58" fill="#0F172A" fillOpacity="0.22" />
        </svg>
      );
    }

    if (variant === 'streak-flame') {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-flame`} x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </defs>
          <path
            d="M34 6 C35 16, 48 21, 48 36 C48 48, 40 56, 31 56 C21 56, 15 48, 15 37 C15 27, 22 21, 25 14 C27 19, 30 22, 30 22 C29 16, 31 11, 34 6 Z"
            fill={`url(#${uid}-flame)`}
            stroke="#FED7AA"
            strokeWidth="1.2"
          />
          <path
            d="M32 28 C37 33, 39 39, 36 46 C34 49, 29 50, 27 46 C24 41, 27 34, 32 28 Z"
            fill="#FEF9C3"
            fillOpacity="0.85"
          />
        </svg>
      );
    }

    if (variant === 'freeze-shield') {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-shd`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <path
            d="M32 7 L52 15 V31 C52 44, 42 52, 32 57 C22 52, 12 44, 12 31 V15 Z"
            fill={`url(#${uid}-shd)`}
            stroke="#F0F9FF"
            strokeWidth="1.5"
          />
          <path d="M32 7 V57 C42 52, 52 44, 52 31 V15 Z" fill="#0F172A" fillOpacity="0.18" />
          <path d="M32 19 V43 M22 25 L42 37 M42 25 L22 37" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    }

    if (variant.startsWith('dev-')) {
      const cube = CODE_CUBE_PALETTE[variant as keyof typeof CODE_CUBE_PALETTE] ?? CODE_CUBE_PALETTE['dev-json'];
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          {/* Isometric extruded 3D language prism */}
          <polygon points="32,7 55,19 32,31 9,19" fill={cube.top} stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1" />
          <polygon points="9,19 32,31 32,57 9,45" fill={cube.left} />
          <polygon points="55,19 32,31 32,57 55,45" fill={cube.right} />
          <text
            x="32"
            y="22.5"
            textAnchor="middle"
            fill={cube.text}
            fontSize="11.5"
            fontWeight="800"
            fontFamily="var(--font-mono), monospace"
          >
            {cube.badge}
          </text>
        </svg>
      );
    }

    if (variant.startsWith('game-')) {
      const accent =
        variant === 'game-meteor'
          ? { top: '#FDA4AF', mid: '#F43F5E', base: '#881337', glyph: 'M' }
          : variant === 'game-ghost'
            ? { top: '#BAE6FD', mid: '#38BDF8', base: '#0369A1', glyph: 'G' }
            : { top: '#C4B5FD', mid: '#8B5CF6', base: '#4C1D95', glyph: 'W' };
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-gm`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accent.top} />
              <stop offset="55%" stopColor={accent.mid} />
              <stop offset="100%" stopColor={accent.base} />
            </linearGradient>
          </defs>
          <polygon points="32,6 54,18 54,44 32,58 10,44 10,18" fill={`url(#${uid}-gm)`} stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
          <polygon points="32,6 54,18 32,30 10,18" fill="#FFFFFF" fillOpacity="0.22" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="800"
            fontFamily="var(--font-mono), monospace"
          >
            {accent.glyph}
          </text>
        </svg>
      );
    }

    if (variant.startsWith('drill-') || variant === 'target-radar' || variant === 'learning-compass' || variant === 'analytics-prism') {
      const accent =
        variant === 'drill-bigram' || variant === 'learning-compass'
          ? { a: '#A7F3D0', b: '#10B981', c: '#065F46' }
          : variant === 'drill-pinky'
            ? { a: '#C4B5FD', b: '#8B5CF6', c: '#4C1D95' }
            : variant === 'drill-velocity' || variant === 'target-radar'
              ? { a: '#93C5FD', b: '#2563EB', c: '#1E3A8A' }
              : variant === 'analytics-prism'
                ? { a: '#BAE6FD', b: '#0EA5E9', c: '#0C4A6E' }
                : { a: '#FEF08A', b: '#F59E0B', c: '#78350F' };

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          className={`shrink-0 ${className}`}
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={`${uid}-dr`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accent.a} />
              <stop offset="55%" stopColor={accent.b} />
              <stop offset="100%" stopColor={accent.c} />
            </linearGradient>
          </defs>
          <circle cx="32" cy="34" r="22" fill={accent.c} opacity="0.45" />
          <circle cx="32" cy="30" r="22" fill={`url(#${uid}-dr)`} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.4" />
          <circle cx="32" cy="30" r="13" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="32" cy="30" r="5" fill="#FFFFFF" fillOpacity="0.9" />
        </svg>
      );
    }

    return null;
  }
);

Stylized3DEmblem.displayName = 'Stylized3DEmblem';
