import React, { useId, useMemo } from 'react';
import {
  D2_FINGER_ZONE_TOKENS,
  FINGER_META,
  resolveKeyTarget,
  resolveMultiKeyTargets,
  type FingerId,
} from './fingerPalette';
import { useReducedMotionPreference } from './VisualAssetBoundary';

export interface AnatomicalHandGuideProps {
  /** Single active character/key in Typing Test Arena (SCR-202) or active drill (SCR-303) */
  activeChar?: string;
  /** Optional previous character for lateralized CUR-02 Alt A Spacebar thumb alternation */
  previousChar?: string;
  /** Optional explicit thumb preference ('lt' or 'rt') under CUR-02 Alt A */
  preferredThumb?: 'lt' | 'rt';
  /** Multiple target keys (e.g., Lesson Briefing SCR-302 from lessons-v1.json targetKeys) */
  targetKeys?: ReadonlyArray<string>;
  /** Render the optional compact side-profile neutral floating-wrist posture reference (PO-253-02-D03) */
  showPostureInset?: boolean;
  /** Compact height mode for Typing Test Arena docking */
  compact?: boolean;
  className?: string;
}

interface FingerGeometry {
  id: FingerId;
  /** MCP knuckle joint center */
  mcpX: number;
  mcpY: number;
  /** PIP middle knuckle joint */
  pipX: number;
  pipY: number;
  /** DIP distal joint */
  dipX: number;
  dipY: number;
  /** Fingertip center */
  tipX: number;
  tipY: number;
  width: number;
  homeKeyLabel: string;
}

const LEFT_FINGERS: ReadonlyArray<FingerGeometry> = [
  // Left Pinky (A)
  { id: 'lp', mcpX: 74, mcpY: 108, pipX: 70, pipY: 82, dipX: 67, dipY: 62, tipX: 65, tipY: 46, width: 14, homeKeyLabel: 'A' },
  // Left Ring (S)
  { id: 'lr', mcpX: 103, mcpY: 96, pipX: 101, pipY: 66, dipX: 99, dipY: 44, tipX: 98, tipY: 26, width: 15, homeKeyLabel: 'S' },
  // Left Middle (D)
  { id: 'lm', mcpX: 134, mcpY: 92, pipX: 134, pipY: 59, dipX: 134, dipY: 36, tipX: 134, tipY: 18, width: 16, homeKeyLabel: 'D' },
  // Left Index (F)
  { id: 'li', mcpX: 165, mcpY: 97, pipX: 168, pipY: 67, dipX: 170, dipY: 46, tipX: 171, tipY: 29, width: 16, homeKeyLabel: 'F' },
];

const RIGHT_FINGERS: ReadonlyArray<FingerGeometry> = [
  // Right Index (J)
  { id: 'ri', mcpX: 435, mcpY: 97, pipX: 432, pipY: 67, dipX: 430, dipY: 46, tipX: 429, tipY: 29, width: 16, homeKeyLabel: 'J' },
  // Right Middle (K)
  { id: 'rm', mcpX: 466, mcpY: 92, pipX: 466, pipY: 59, dipX: 466, dipY: 36, tipX: 466, tipY: 18, width: 16, homeKeyLabel: 'K' },
  // Right Ring (L)
  { id: 'rr', mcpX: 497, mcpY: 96, pipX: 499, pipY: 66, dipX: 501, dipY: 44, tipX: 502, tipY: 26, width: 15, homeKeyLabel: 'L' },
  // Right Pinky (;)
  { id: 'rp', mcpX: 526, mcpY: 108, pipX: 530, pipY: 82, dipX: 533, dipY: 62, tipX: 535, tipY: 46, width: 14, homeKeyLabel: ';' },
];

function buildFingerPath(f: FingerGeometry): string {
  const half = f.width / 2;
  const tipHalf = half * 0.78;
  return [
    `M ${f.mcpX - half} ${f.mcpY}`,
    `C ${f.pipX - half * 0.96} ${f.pipY}, ${f.dipX - half * 0.88} ${f.dipY}, ${f.tipX - tipHalf} ${f.tipY + 3}`,
    `A ${tipHalf} ${tipHalf * 0.85} 0 0 1 ${f.tipX + tipHalf} ${f.tipY + 3}`,
    `C ${f.dipX + half * 0.88} ${f.dipY}, ${f.pipX + half * 0.96} ${f.pipY}, ${f.mcpX + half} ${f.mcpY}`,
    'Z',
  ].join(' ');
}

function buildCreasePaths(f: FingerGeometry): { pip: string; dip: string } {
  const half = f.width * 0.34;
  return {
    pip: `M ${f.pipX - half} ${f.pipY} Q ${f.pipX} ${f.pipY + 2} ${f.pipX + half} ${f.pipY}`,
    dip: `M ${f.dipX - half * 0.85} ${f.dipY} Q ${f.dipX} ${f.dipY + 1.5} ${f.dipX + half * 0.85} ${f.dipY}`,
  };
}

/**
 * Bilateral Anatomically Proportioned Left & Right Human Hands SVG Rig (`PO-253-02 Option A`).
 * Depicts neutral elevated forearms/wrists, articulated 3-phalanx fingers with C-curve contours,
 * knuckle creases, fingernail plates, F/J homing indicators, non-color finger badges,
 * and an optional compact side-profile posture vignette (`showPostureInset`).
 */
export const AnatomicalHandGuide: React.FC<AnatomicalHandGuideProps> = React.memo(
  ({
    activeChar,
    previousChar,
    preferredThumb,
    targetKeys,
    showPostureInset = false,
    compact = false,
    className = '',
  }) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, '');
    const prefersReducedMotion = useReducedMotionPreference();

    const { highlightedFingers, fingerBadges, accessibilityLabel } = useMemo(() => {
      if (targetKeys && targetKeys.length > 0) {
        const multi = resolveMultiKeyTargets(targetKeys);
        return {
          highlightedFingers: multi.highlightedFingers,
          fingerBadges: multi.fingerSummaryBadges,
          accessibilityLabel: `Anatomical hand guide highlighting target keys ${targetKeys.join(', ')}: ${multi.fingerSummaryBadges.join('; ')}. Neutral wrists hovering above home row.`,
        };
      }

      const single = resolveKeyTarget(activeChar, { previousChar, preferredThumb });
      if (!single) {
        return {
          highlightedFingers: new Set<FingerId>(),
          fingerBadges: ['F & J Home Row Anchors'],
          accessibilityLabel:
            'Anatomical diagram of left and right hands resting in neutral floating posture on home row keys A S D F and J K L semicolon with left and right thumbs over spacebar.',
        };
      }

      const fingers = new Set<FingerId>([single.primaryFinger]);
      const badges = [`${single.badgeText}: ${single.primaryLabel}`];
      if (single.modifierFinger && single.shiftBadgeText) {
        fingers.add(single.modifierFinger);
        badges.push(single.shiftBadgeText);
      }
      return {
        highlightedFingers: fingers,
        fingerBadges: badges,
        accessibilityLabel: single.accessibilityLabel,
      };
    }, [activeChar, previousChar, preferredThumb, targetKeys]);

    const renderDigit = (f: FingerGeometry) => {
      const meta = FINGER_META[f.id];
      const zone = D2_FINGER_ZONE_TOKENS[meta.zone];
      const isHighlighted = highlightedFingers.has(f.id);
      const isIndexAnchor = f.id === 'li' || f.id === 'ri';
      const creases = buildCreasePaths(f);
      const pathD = buildFingerPath(f);

      return (
        <g key={f.id} data-testid={`hand-finger-${f.id}`} data-highlighted={isHighlighted ? 'true' : 'false'}>
          {/* Subtle reach trajectory chevron above active finger */}
          {isHighlighted && (
            <g>
              <circle
                cx={f.tipX}
                cy={f.tipY + 3}
                r={f.width * 0.72}
                fill={zone.swatchHex}
                fillOpacity="0.34"
                className={prefersReducedMotion ? '' : 'animate-pulse'}
              />
              <path
                d={`M ${f.tipX - 5} ${f.tipY - 7} L ${f.tipX} ${f.tipY - 13} L ${f.tipX + 5} ${f.tipY - 7}`}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Sculpted 3-phalanx finger silhouette */}
          <path
            d={pathD}
            fill={isHighlighted ? zone.swatchHex : `url(#${uid}-skin)`}
            fillOpacity={isHighlighted ? 0.92 : 1}
            stroke={isHighlighted ? '#2563EB' : `url(#${uid}-rim)`}
            strokeWidth={isHighlighted ? 2.1 : 1.15}
            className={prefersReducedMotion ? '' : 'transition-colors duration-100'}
          />

          {/* Distal nailbed contour & 3D specular ridge */}
          <rect
            x={f.tipX - f.width * 0.24}
            y={f.tipY + 2}
            width={f.width * 0.48}
            height={f.width * 0.42}
            rx={f.width * 0.18}
            fill="#FFFFFF"
            fillOpacity={isHighlighted ? 0.48 : 0.26}
            stroke="#94A3B8"
            strokeOpacity="0.35"
            strokeWidth="0.7"
          />

          {/* Anatomical PIP and DIP knuckle creases */}
          <path d={creases.pip} stroke="#64748B" strokeOpacity="0.48" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d={creases.dip} stroke="#64748B" strokeOpacity="0.42" strokeWidth="0.9" fill="none" strokeLinecap="round" />

          {/* D2 finger zone color dot & home-row anchor letter */}
          <circle
            cx={f.tipX}
            cy={f.mcpY - 8}
            r="6.5"
            fill={zone.swatchHex}
            stroke={isHighlighted ? '#2563EB' : '#475569'}
            strokeWidth={isHighlighted ? 1.5 : 0.8}
          />
          <text
            x={f.tipX}
            y={f.mcpY - 5.2}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="var(--font-mono), monospace"
            fill="#0F172A"
          >
            {f.homeKeyLabel}
          </text>

          {/* Tactile homing ridge underline cue under F and J */}
          {isIndexAnchor && (
            <rect
              x={f.tipX - 5}
              y={f.tipY + f.width * 0.48}
              width="10"
              height="2"
              rx="1"
              fill="#2563EB"
            />
          )}
        </g>
      );
    };

    return (
      <div
        className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 ${
          compact ? 'px-3 py-2' : 'p-4'
        } ${className}`}
        role="img"
        aria-label={accessibilityLabel}
        data-testid="anatomical-hand-guide"
      >
        {/* Non-color accessible finger assignment strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Anatomical Posture
            </span>
            {fingerBadges.map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-blue-500/15 text-blue-700 dark:text-sky-300 border border-blue-500/30"
                data-testid="active-finger-badge"
              >
                [ {badge} ]
              </span>
            ))}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            Neutral Floating Wrists • C-Curve Arch
          </span>
        </div>

        {/* Bilateral Anatomical Human Hands SVG */}
        <svg
          viewBox="0 0 600 205"
          className={`w-full ${compact ? 'h-32 sm:h-36' : 'h-44'} select-none`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-skin`} x1="0.15" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="55%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id={`${uid}-palm`} x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="65%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.7" />
            </linearGradient>
            <radialGradient id={`${uid}-hover-shadow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#020617" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle home-row hover shadow planes indicating elevated neutral wrists */}
          <ellipse cx="128" cy="182" rx="76" ry="18" fill={`url(#${uid}-hover-shadow)`} />
          <ellipse cx="472" cy="182" rx="76" ry="18" fill={`url(#${uid}-hover-shadow)`} />

          {/* LEFT HAND */}
          <g data-testid="left-anatomical-hand">
            {/* Neutral forearm + wrist + sculpted metacarpal palm */}
            <path
              d="M 88 184 L 85 154 C 66 144, 62 126, 66 108 C 72 95, 165 89, 178 106 C 189 121, 186 144, 173 156 L 165 184 Z"
              fill={`url(#${uid}-palm)`}
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.2"
            />
            {/* Metacarpal tendon highlights & thenar contour */}
            <path
              d="M 80 118 Q 124 106 168 118 M 96 122 L 100 152 M 126 118 L 128 154 M 154 122 L 152 152"
              stroke="#64748B"
              strokeOpacity="0.35"
              strokeWidth="1.1"
              fill="none"
              strokeLinecap="round"
            />

            {/* Left Thumb resting diagonally over Left Spacebar */}
            <g data-testid="hand-finger-lt" data-highlighted={highlightedFingers.has('lt') ? 'true' : 'false'}>
              <path
                d="M 176 128 C 194 128, 212 138, 224 150 C 231 157, 224 169, 213 164 C 199 158, 185 153, 170 154 Z"
                fill={highlightedFingers.has('lt') ? D2_FINGER_ZONE_TOKENS.thumb.swatchHex : `url(#${uid}-skin)`}
                stroke={highlightedFingers.has('lt') ? '#2563EB' : `url(#${uid}-rim)`}
                strokeWidth={highlightedFingers.has('lt') ? 2.1 : 1.15}
              />
              <ellipse
                cx="219"
                cy="155"
                rx="4.2"
                ry="3"
                transform="rotate(30 219 155)"
                fill="#FFFFFF"
                fillOpacity="0.45"
              />
            </g>

            {/* Left 4 fingers */}
            {LEFT_FINGERS.map(renderDigit)}

            <rect x="64" y="185" width="124" height="17" rx="5" fill="#0F172A" fillOpacity="0.78" />
            <text
              x="126"
              y="196.5"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="var(--font-mono), monospace"
              fill="#F8FAFC"
            >
              LEFT HAND (ASDF)
            </text>
          </g>

          {/* CENTER NEUTRAL POSTURE ALIGNMENT GUIDE */}
          <g>
            <line
              x1="236"
              y1="158"
              x2="364"
              y2="158"
              stroke="#64748B"
              strokeOpacity="0.4"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <rect
              x="252"
              y="146"
              width="96"
              height="22"
              rx="6"
              fill={
                highlightedFingers.has('lt') || highlightedFingers.has('rt')
                  ? '#3B82F6'
                  : D2_FINGER_ZONE_TOKENS.thumb.swatchHex
              }
              fillOpacity={highlightedFingers.has('lt') || highlightedFingers.has('rt') ? 0.9 : 0.3}
              stroke="#64748B"
              strokeOpacity="0.5"
            />
            <text
              x="300"
              y="160.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fontFamily="var(--font-mono), monospace"
              fill={highlightedFingers.has('lt') || highlightedFingers.has('rt') ? '#FFFFFF' : '#475569'}
            >
              SPACEBAR (L-THUMB / R-THUMB)
            </text>
          </g>

          {/* RIGHT HAND */}
          <g data-testid="right-anatomical-hand">
            {/* Neutral forearm + wrist + sculpted metacarpal palm */}
            <path
              d="M 512 184 L 515 154 C 534 144, 538 126, 534 108 C 528 95, 435 89, 422 106 C 411 121, 414 144, 427 156 L 435 184 Z"
              fill={`url(#${uid}-palm)`}
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.2"
            />
            <path
              d="M 520 118 Q 476 106 432 118 M 504 122 L 500 152 M 474 118 L 472 154 M 446 122 L 448 152"
              stroke="#64748B"
              strokeOpacity="0.35"
              strokeWidth="1.1"
              fill="none"
              strokeLinecap="round"
            />

            {/* Right Thumb resting diagonally over Right Spacebar */}
            <g data-testid="hand-finger-rt" data-highlighted={highlightedFingers.has('rt') ? 'true' : 'false'}>
              <path
                d="M 424 128 C 406 128, 388 138, 376 150 C 369 157, 376 169, 387 164 C 401 158, 415 153, 430 154 Z"
                fill={highlightedFingers.has('rt') ? D2_FINGER_ZONE_TOKENS.thumb.swatchHex : `url(#${uid}-skin)`}
                stroke={highlightedFingers.has('rt') ? '#2563EB' : `url(#${uid}-rim)`}
                strokeWidth={highlightedFingers.has('rt') ? 2.1 : 1.15}
              />
              <ellipse
                cx="381"
                cy="155"
                rx="4.2"
                ry="3"
                transform="rotate(-30 381 155)"
                fill="#FFFFFF"
                fillOpacity="0.45"
              />
            </g>

            {/* Right 4 fingers */}
            {RIGHT_FINGERS.map(renderDigit)}

            <rect x="412" y="185" width="124" height="17" rx="5" fill="#0F172A" fillOpacity="0.78" />
            <text
              x="474"
              y="196.5"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="var(--font-mono), monospace"
              fill="#F8FAFC"
            >
              RIGHT HAND (JKL;)
            </text>
          </g>
        </svg>

        {/* Optional compact side-profile posture vignette (PO-253-02-D03) */}
        {showPostureInset && (
          <div
            className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center gap-3"
            data-testid="posture-side-profile-inset"
          >
            <svg
              viewBox="0 0 240 68"
              className="w-56 h-16 shrink-0"
              aria-hidden="true"
            >
              {/* Desk surface plane */}
              <line x1="8" y1="58" x2="232" y2="58" stroke="#64748B" strokeOpacity="0.55" strokeWidth="2" />
              {/* Keyboard chassis cross-section + sculpted PBT keycaps */}
              <rect x="128" y="47" width="96" height="10" rx="2.5" fill="#1E293B" stroke="#334155" />
              <rect x="136" y="41" width="16" height="6" rx="1.5" fill="#C4B5FD" />
              <rect x="155" y="41" width="16" height="6" rx="1.5" fill="#FEF08A" />
              <rect x="174" y="41" width="16" height="6" rx="1.5" fill="#A7F3D0" />
              <rect x="193" y="41" width="16" height="6" rx="1.5" fill="#FECDD3" />
              {/* Elevated neutral forearm + straight wrist + C-curved hand striking keycap */}
              <path
                d="M 12 34 L 96 31 C 118 30, 140 22, 160 25 C 172 27, 179 34, 182 41 L 173 41 C 169 35, 161 32, 146 34 C 126 36, 108 42, 92 43 L 12 45 Z"
                fill={`url(#${uid}-skin)`}
                stroke="#475569"
                strokeWidth="1.1"
              />
              {/* Neutral clearance indicator */}
              <path d="M 96 44 V 57" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="2 2" />
              <circle cx="180" cy="40.5" r="2.2" fill="#2563EB" />
            </svg>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              <strong className="font-semibold text-foreground block">
                Neutral Wrist &amp; Floating Posture Reference
              </strong>
              Keep wrists straight and hovering comfortably above the desk edge with relaxed fingers arched softly over F and J.
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomicalHandGuide.displayName = 'AnatomicalHandGuide';
