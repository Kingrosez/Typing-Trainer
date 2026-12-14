import React, { useId, useMemo } from 'react';
import { Eye, EyeOff, Hand } from 'lucide-react';
import {
  COMPACT_60_KEY_ROWS,
  D2_FINGER_ZONE_TOKENS,
  KEY_COORDINATE_MAP,
  resolveKeyTarget,
  resolveMultiKeyTargets,
  type FingerZone,
  type PhysicalKeySpec,
} from './fingerPalette';
import { AnatomicalHandGuide } from './AnatomicalHandGuide';
import { VisualAssetBoundary, useReducedMotionPreference } from './VisualAssetBoundary';

export interface PastelMechanicalKeyboardProps {
  /** Single expected character (SCR-202 Typing Test Arena or active drill) */
  activeChar?: string;
  /** Optional previous character for lateralized CUR-02 Alt A Spacebar thumb alternation */
  previousChar?: string;
  /** Optional explicit thumb preference ('lt' or 'rt') under CUR-02 Alt A */
  preferredThumb?: 'lt' | 'rt';
  /** Optional multiple highlighted keys for Lesson Briefing previews (SCR-302) */
  highlightedKeys?: ReadonlyArray<string>;
  /** Whether the keyboard chassis is collapsed */
  isCollapsed?: boolean;
  /** Toggle handler for F2 collapse/expand */
  onToggleCollapse?: () => void;
  /** Whether the synchronized AnatomicalHandGuide panel is open below the keyboard */
  showHandGuide?: boolean;
  /** Toggle handler for the AnatomicalHandGuide drawer */
  onToggleHandGuide?: () => void;
  /** Display the compact wrist posture vignette inside the Hand Guide */
  showPostureInset?: boolean;
  /** Display SVG trajectory reach arc from home anchor to target key */
  showReachArc?: boolean;
  /** Hide header chrome when embedded inside a custom briefing stage */
  compactHeader?: boolean;
  /** Render the optional AnatomicalHandGuide side-by-side (desktop xl+) or docked underneath */
  handDockMode?: 'below' | 'beside';
  className?: string;
}

const ZONE_CSS_VAR: Record<FingerZone, { top: string; side: string; border: string }> = {
  pinky: {
    top: 'var(--kb-pinky-top)',
    side: 'var(--kb-pinky-side)',
    border: 'var(--kb-pinky-border)',
  },
  ring: {
    top: 'var(--kb-ring-top)',
    side: 'var(--kb-ring-side)',
    border: 'var(--kb-ring-border)',
  },
  middle: {
    top: 'var(--kb-middle-top)',
    side: 'var(--kb-middle-side)',
    border: 'var(--kb-middle-border)',
  },
  index: {
    top: 'var(--kb-index-top)',
    side: 'var(--kb-index-side)',
    border: 'var(--kb-index-border)',
  },
  thumb: {
    top: 'var(--kb-thumb-top)',
    side: 'var(--kb-thumb-side)',
    border: 'var(--kb-thumb-border)',
  },
};

const FINGER_TO_ZONE: Record<PhysicalKeySpec['finger'], FingerZone> = {
  lp: 'pinky',
  lr: 'ring',
  lm: 'middle',
  li: 'index',
  lt: 'thumb',
  rt: 'thumb',
  ri: 'index',
  rm: 'middle',
  rr: 'ring',
  rp: 'pinky',
};

interface KeycapButtonProps {
  spec: PhysicalKeySpec;
  isActivePrimary: boolean;
  isActiveModifier: boolean;
  isHomeHighlight: boolean;
  reducedMotion: boolean;
  keyHeightPx: number;
}

const KeycapTile: React.FC<KeycapButtonProps> = React.memo(
  ({ spec, isActivePrimary, isActiveModifier, isHomeHighlight, reducedMotion, keyHeightPx }) => {
    const zone = FINGER_TO_ZONE[spec.finger];
    const vars = ZONE_CSS_VAR[zone];
    const isActuated = isActivePrimary || isActiveModifier;
    const isFirmwareDisabled = spec.interactive === false;
    const flexGrow = spec.widthU;

    return (
      <div
        className={`relative select-none ${
          reducedMotion ? '' : 'transition-transform duration-100 ease-out'
        } ${isActuated ? 'translate-y-[2px] z-10' : ''}`}
        style={{
          flexGrow,
          flexBasis: 0,
          minWidth: 0,
          height: `${keyHeightPx}px`,
          opacity: isFirmwareDisabled ? 0.52 : 1,
        }}
        data-testid={`keycap-${spec.id}`}
        data-finger-zone={zone}
        data-active={isActuated ? 'true' : 'false'}
        aria-hidden="true"
      >
        {/* 3D Extruded PBT Keycap Skirt */}
        <div
          className="w-full h-full rounded-[7px] pb-[4px] border transition-all"
          style={{
            backgroundColor: isActivePrimary
              ? '#1D4ED8'
              : isActiveModifier
                ? '#0284C7'
                : vars.side,
            borderColor: isActivePrimary
              ? '#60A5FA'
              : isActiveModifier
                ? '#38BDF8'
                : isHomeHighlight
                  ? '#10B981'
                  : vars.border,
            boxShadow: isActivePrimary
              ? '0 0 16px rgba(59, 130, 246, 0.55), inset 0 1px 0 rgba(255,255,255,0.35)'
              : isActiveModifier
                ? '0 0 12px rgba(56, 189, 248, 0.45)'
                : isHomeHighlight
                  ? '0 0 10px rgba(16, 185, 129, 0.38)'
                  : '0 2px 4px rgba(2, 6, 23, 0.28)',
          }}
        >
          {/* Concave DSA PBT Keycap Top Dish */}
          <div
            className="relative w-full h-full rounded-[5px] flex flex-col items-center justify-center border-t px-1 overflow-hidden"
            style={{
              background: isActivePrimary
                ? 'linear-gradient(160deg, #3B82F6 0%, #2563EB 100%)'
                : isActiveModifier
                  ? 'linear-gradient(160deg, #0EA5E9 0%, #0284C7 100%)'
                  : vars.top,
              borderTopColor: 'var(--kb-key-highlight)',
              color: isActuated ? '#FFFFFF' : 'var(--kb-key-text)',
            }}
          >
            {/* Shifted secondary legend for dual-legend keys */}
            {spec.shiftLabel && (
              <span
                className="text-[8.5px] leading-none font-mono opacity-75 self-start pl-0.5"
                style={{ color: isActuated ? '#DBEAFE' : 'var(--kb-key-subtext)' }}
              >
                {spec.shiftLabel}
              </span>
            )}

            {/* Primary dye-sublimated legend */}
            <span
              className={`font-mono font-bold leading-none ${
                spec.isModifier || spec.id === 'Space'
                  ? 'text-[9.5px] tracking-tight'
                  : 'text-[11.5px]'
              }`}
            >
              {spec.id === 'Space' ? 'SPACE' : spec.label}
            </span>

            {/* Tactile physical F and J homing bars (D2 #3B82F6 raised ridge) */}
            {spec.isHomingBump && (
              <span
                className="w-3.5 h-[2.5px] rounded-full mt-0.5"
                style={{ backgroundColor: isActuated ? '#FFFFFF' : '#3B82F6' }}
                data-testid={`homing-bump-${spec.id}`}
              />
            )}

            {/* Subtle left/right thumb alignment notches on Spacebar */}
            {spec.id === 'Space' && (
              <div className="w-2/3 flex items-center justify-between mt-1 opacity-60">
                <span className="text-[8px] font-mono">L-Thumb</span>
                <span className="h-1 w-[1px] bg-current opacity-50" />
                <span className="text-[8px] font-mono">R-Thumb</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

KeycapTile.displayName = 'KeycapTile';

/**
 * Stylized 3D Pastel Mechanical Keyboard (60-key compact en-US ANSI per CUR-03 Bundle 1).
 * Features matte beveled aluminum chassis, DSA PBT sculpted keycaps, canonical D2 5-color zones,
 * F/J tactile homing ridges, opposite-hand Shift chord highlighting, SVG reach vectors,
 * and optional synchronized Realistic Human Hand Guide.
 */
export const PastelMechanicalKeyboard: React.FC<PastelMechanicalKeyboardProps> = React.memo(
  ({
    activeChar,
    previousChar,
    preferredThumb,
    highlightedKeys,
    isCollapsed = false,
    onToggleCollapse,
    showHandGuide = false,
    onToggleHandGuide,
    showPostureInset = false,
    showReachArc = true,
    compactHeader = false,
    handDockMode = 'below',
    className = '',
  }) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, '');
    const reducedMotion = useReducedMotionPreference();

    const singleTarget = useMemo(
      () => resolveKeyTarget(activeChar, { previousChar, preferredThumb }),
      [activeChar, previousChar, preferredThumb]
    );
    const multiTarget = useMemo(
      () =>
        highlightedKeys && highlightedKeys.length > 0
          ? resolveMultiKeyTargets(highlightedKeys)
          : null,
      [highlightedKeys]
    );

    const activePrimaryIds = useMemo(() => {
      if (multiTarget) {
        return multiTarget.highlightedKeyIds;
      }
      return singleTarget ? new Set([singleTarget.primaryKeyId]) : new Set<string>();
    }, [multiTarget, singleTarget]);

    const activeModifierId = multiTarget ? null : (singleTarget?.modifierKeyId ?? null);

    const homeAnchorHighlightId = useMemo(() => {
      if (!singleTarget || multiTarget) return null;
      if (singleTarget.homeAnchorKeyId === singleTarget.primaryKeyId) return null;
      return singleTarget.homeAnchorKeyId;
    }, [singleTarget, multiTarget]);

    // Compute SVG reach trajectory arc stopping cleanly near the active key edge so legends stay sharp
    const reachArc = useMemo(() => {
      if (!showReachArc || !singleTarget || !homeAnchorHighlightId) {
        return null;
      }
      const fromCoord = KEY_COORDINATE_MAP.get(homeAnchorHighlightId);
      const toCoord = KEY_COORDINATE_MAP.get(singleTarget.primaryKeyId);
      if (!fromCoord || !toCoord) {
        return null;
      }
      const x1 = (fromCoord.xPercent / 100) * 600;
      const y1 = (fromCoord.yPercent / 100) * 200;
      const rawX2 = (toCoord.xPercent / 100) * 600;
      const rawY2 = (toCoord.yPercent / 100) * 200;
      const dx = rawX2 - x1;
      const dy = rawY2 - y1;
      const dist = Math.hypot(dx, dy) || 1;
      const pullback = Math.min(13, dist * 0.35);
      const x2 = rawX2 - (dx / dist) * pullback;
      const y2 = rawY2 - (dy / dist) * pullback;
      const cx = (x1 + x2) / 2;
      const cy = Math.min(y1, y2) - 20;
      return { x1, y1, x2, y2, cx, cy };
    }, [showReachArc, singleTarget, homeAnchorHighlightId]);

    const keyHeightPx = handDockMode === 'beside' ? 35 : 42;

    if (isCollapsed) {
      return (
        <div className={`flex justify-center mt-2 ${className}`}>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            data-testid="expand-keyboard-button"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Show 3D Pastel Keyboard (F2)</span>
          </button>
        </div>
      );
    }

    const activePillText = multiTarget
      ? multiTarget.fingerSummaryBadges.join(' • ')
      : singleTarget
        ? singleTarget.shiftBadgeText
          ? `${singleTarget.badgeText} (${singleTarget.primaryLabel}) + ${singleTarget.shiftBadgeText}`
          : `${singleTarget.badgeText}: ${singleTarget.primaryLabel}`
        : 'Resting Position (A S D F • J K L ;)';

    return (
      <VisualAssetBoundary
        assetName="3D Pastel Mechanical Keyboard"
        fallbackLabel={`Next key finger guidance: ${activePillText}`}
      >
        <div
          className={`w-full rounded-2xl border p-2.5 shadow-[0_14px_32px_-12px_rgba(2,6,23,0.45)] transition-colors ${className}`}
          style={{
            background: 'linear-gradient(170deg, var(--kb-chassis-top) 0%, var(--kb-chassis-bottom) 100%)',
            borderColor: 'var(--kb-chassis-border)',
          }}
          data-testid="virtual-keyboard"
          aria-label={
            singleTarget
              ? `65% Pastel Mechanical Keyboard Visualizer. ${singleTarget.accessibilityLabel}`
              : '65% Pastel Mechanical Keyboard Visualizer'
          }
        >
          {/* Header Row: Finger Guidance Cue + Dock Controls */}
          {!compactHeader && (
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Compact 60-Key Pastel Mechanical (US-QWERTY)
                </span>
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-blue-500/15 text-blue-700 dark:text-sky-300 border border-blue-500/30"
                  data-testid="keyboard-finger-cue"
                >
                  {activePillText}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {onToggleHandGuide && (
                  <button
                    type="button"
                    onClick={onToggleHandGuide}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      showHandGuide
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                    data-testid="toggle-hand-guide-button"
                    aria-pressed={showHandGuide}
                  >
                    <Hand className="w-3 h-3" />
                    <span>{showHandGuide ? 'Hide Hands' : 'Hand Guide'}</span>
                  </button>
                )}

                {onToggleCollapse && (
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                    title="Collapse Virtual Keyboard (F2)"
                    data-testid="collapse-keyboard-button"
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Hide (F2)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Keyboard Plate + Optional Side-by-Side or Docked Anatomical Hand Guide */}
          <div
            className={
              showHandGuide && handDockMode === 'beside'
                ? 'grid grid-cols-1 xl:grid-cols-12 gap-3 items-center'
                : 'space-y-3'
            }
          >
            {/* Inner Recessed Switch Plate + Static Memoized Keycap Grid + Trajectory Overlay */}
            <div
              className={`relative rounded-xl p-2 border overflow-hidden ${
                showHandGuide && handDockMode === 'beside' ? 'xl:col-span-7' : ''
              }`}
              style={{
                backgroundColor: 'var(--kb-plate-bg)',
                borderColor: 'var(--kb-chassis-border)',
                boxShadow: 'inset 0 2px 8px rgba(2, 6, 23, 0.35)',
              }}
            >
              <div className="flex flex-col gap-1.5 relative z-10">
                {COMPACT_60_KEY_ROWS.map((row, rowIndex) => (
                  <div key={rowIndex} className="flex items-center gap-1 w-full">
                    {row.map((keySpec) => {
                      const isPrimary = activePrimaryIds.has(keySpec.id);
                      const isMod = activeModifierId === keySpec.id;
                      const isHomeHl = homeAnchorHighlightId === keySpec.id;
                      return (
                        <KeycapTile
                          key={keySpec.id}
                          spec={keySpec}
                          isActivePrimary={isPrimary}
                          isActiveModifier={isMod}
                          isHomeHighlight={isHomeHl}
                          reducedMotion={reducedMotion}
                          keyHeightPx={keyHeightPx}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Synchronized SVG Trajectory Arc Overlay (Home Anchor -> Off-Home Target) */}
              {reachArc && (
                <svg
                  viewBox="0 0 600 200"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] z-20"
                  data-testid="reach-trajectory-arc"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id={`${uid}-arrow`}
                      markerWidth="7"
                      markerHeight="7"
                      refX="5"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0.5, 7 3.5, 0 6.5" fill="#38BDF8" />
                    </marker>
                  </defs>
                  <circle
                    cx={reachArc.x1}
                    cy={reachArc.y1}
                    r="6"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.1"
                    strokeOpacity="0.85"
                  />
                  <path
                    d={`M ${reachArc.x1} ${reachArc.y1} Q ${reachArc.cx} ${reachArc.cy} ${reachArc.x2} ${reachArc.y2}`}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.3"
                    strokeDasharray="5 4"
                    markerEnd={`url(#${uid}-arrow)`}
                    opacity="0.82"
                  />
                </svg>
              )}
            </div>

            {showHandGuide && (
              <div className={handDockMode === 'beside' ? 'xl:col-span-5' : ''}>
                <VisualAssetBoundary
                  assetName="Anatomical Hand Guide"
                  fallbackLabel={singleTarget?.accessibilityLabel}
                >
                  <AnatomicalHandGuide
                    activeChar={activeChar}
                    previousChar={previousChar}
                    preferredThumb={preferredThumb}
                    targetKeys={highlightedKeys}
                    showPostureInset={showPostureInset}
                    compact
                  />
                </VisualAssetBoundary>
              </div>
            )}
          </div>

          {/* Canonical D2 Five-Color Finger-Zone Legend */}
          <div
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-2 text-[10px] text-slate-600 dark:text-slate-300"
            data-testid="keyboard-finger-legend"
          >
            {(['pinky', 'ring', 'middle', 'index', 'thumb'] as FingerZone[]).map((z) => {
              const token = D2_FINGER_ZONE_TOKENS[z];
              return (
                <span key={z} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs border border-slate-500/40"
                    style={{ backgroundColor: token.swatchHex }}
                  />
                  <span>{token.legendLabel}</span>
                </span>
              );
            })}
          </div>
        </div>
      </VisualAssetBoundary>
    );
  }
);

PastelMechanicalKeyboard.displayName = 'PastelMechanicalKeyboard';
