import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Eye, EyeOff, Hand, Layers } from 'lucide-react';
import { useShellStore } from '../../../../store/useShellStore';
import {
  D2_FINGER_ZONE_TOKENS,
  resolveKeyTarget,
  resolveMultiKeyTargets,
  type FingerZone,
} from '../../fingerPalette';
import { PastelMechanicalKeyboard } from '../../PastelMechanicalKeyboard';
import { VisualAssetBoundary, useReducedMotionPreference } from '../../VisualAssetBoundary';
import { useDocumentThemeMode } from '../hooks/useDocumentThemeMode';
import { detectWebGL2Capabilities, shouldUseHardware3D } from '../runtime/capabilities';
import type { CameraPreset, HandVisibilityMode } from '../types';

const LazyThreeCanvasViewport = lazy(() => import('./ThreeCanvasViewport'));

export interface VisualStage3DProps {
  /** Single active expected character (Typing Test Arena / active drill) */
  activeChar?: string;
  /** Previous character used for CUR-02 Alt A L/R-Thumb alternation */
  previousChar?: string;
  /** Explicit Space thumb selection ('lt' | 'rt') for Learning Mode demonstrations */
  preferredThumb?: 'lt' | 'rt';
  /** Multiple target keys highlighted together (Lesson Briefing / All Module Keys) */
  highlightedKeys?: ReadonlyArray<string>;
  /** Keyboard panel collapse toggle (driven by F2 / Hide button) */
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  /** Default hand presentation: Ghost Glass in Typing Arena, Solid Anatomical in Learning Mode */
  defaultHandMode?: HandVisibilityMode;
  /** Initial camera framing preset */
  defaultCameraPreset?: CameraPreset;
  /** Show camera framing selector (e.g., Learning Mode Ergonomic vs Side Posture) */
  showCameraControls?: boolean;
  /** Show 2D posture vignette option when falling back cleanly to 2D SVG */
  showPostureInsetFallback?: boolean;
  /** Hide outer card header controls when hosted inside custom card */
  compactHeader?: boolean;
  /** Pause 3D RAF ticks (e.g., modal pause or countdown inactive) */
  isPaused?: boolean;
  /** Legacy controlled hand toggle callback preserved for test/props compatibility */
  showHandGuide?: boolean;
  onToggleHandGuide?: () => void;
  className?: string;
}

/**
 * Unified 3D Mechanical Keyboard & Rigged Anatomical Hand Stage.
 * Renders real WebGL2 GLB geometry via lazy Three.js when supported and falls back
 * transparently to the verified D2 2D SVG layer without blocking typing input.
 */
export const VisualStage3D: React.FC<VisualStage3DProps> = React.memo(
  ({
    activeChar,
    previousChar,
    preferredThumb,
    highlightedKeys,
    isCollapsed = false,
    onToggleCollapse,
    defaultHandMode = 'ghost',
    defaultCameraPreset = 'arena-ergonomic',
    showCameraControls = false,
    showPostureInsetFallback = false,
    compactHeader = false,
    isPaused = false,
    showHandGuide,
    onToggleHandGuide,
    className = '',
  }) => {
    const theme = useDocumentThemeMode();
    const reducedMotion = useReducedMotionPreference();
    const rendererPreference = useShellStore((s) => s.visualRendererMode);

    const [capabilities] = useState(() => detectWebGL2Capabilities());
    const [runtimeErrorReason, setRuntimeErrorReason] = useState<string | null>(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [handMode, setHandMode] = useState<HandVisibilityMode>(
      showHandGuide === false ? 'hidden' : defaultHandMode
    );
    const [cameraPreset, setCameraPreset] = useState<CameraPreset>(defaultCameraPreset);
    const [localRendererOverride, setLocalRendererOverride] = useState<'auto' | '2d'>('auto');

    const prevShowHandPropRef = React.useRef(showHandGuide);
    useEffect(() => {
      if (prevShowHandPropRef.current === showHandGuide) {
        return;
      }
      prevShowHandPropRef.current = showHandGuide;
      if (showHandGuide === false) {
        setHandMode('hidden');
      } else if (showHandGuide === true && handMode === 'hidden') {
        setHandMode(defaultHandMode);
      }
    }, [showHandGuide, defaultHandMode, handMode]);

    const effectivePreference = localRendererOverride === '2d' ? '2d' : rendererPreference;
    const isWebGL3DActive =
      shouldUseHardware3D(capabilities, effectivePreference) && runtimeErrorReason === null;

    const handleContextLost = useCallback((reason: string) => {
      setRuntimeErrorReason(reason);
    }, []);

    const handleRuntimeError = useCallback((err: Error) => {
      setRuntimeErrorReason(err.message);
    }, []);

    const handleAssetsLoaded = useCallback(() => {
      setModelsLoaded(true);
    }, []);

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

    const activePillText = multiTarget
      ? multiTarget.fingerSummaryBadges.join(' • ')
      : singleTarget
        ? singleTarget.shiftBadgeText
          ? `${singleTarget.badgeText} (${singleTarget.primaryLabel}) + ${singleTarget.shiftBadgeText}`
          : `${singleTarget.badgeText}: ${singleTarget.primaryLabel}`
        : 'Resting Position (A S D F • J K L ;)';

    const activeFingersLabel = useMemo(() => {
      if (multiTarget) {
        return Array.from(multiTarget.highlightedFingers).join(',');
      }
      if (!singleTarget) return '';
      return singleTarget.modifierFinger
        ? `${singleTarget.primaryFinger},${singleTarget.modifierFinger}`
        : singleTarget.primaryFinger;
    }, [multiTarget, singleTarget]);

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

    // Automatic 2D SVG Fallback (jsdom / missing WebGL2 / SwiftShader / context loss / 2D preference)
    if (!isWebGL3DActive) {
      return (
        <div className={className} data-testid="visual-stage-fallback-wrapper" data-renderer="svg2d">
          {(runtimeErrorReason ||
            (!capabilities.supported && effectivePreference === 'auto') ||
            localRendererOverride === '2d') && (
            <div className="mb-1.5 flex items-center justify-between px-2.5 py-1 rounded-md text-[11px] bg-slate-200/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
              <span>
                {runtimeErrorReason
                  ? `2D fallback active (${runtimeErrorReason})`
                  : localRendererOverride === '2d'
                    ? '2D schematic mode selected'
                    : `2D fallback active (${capabilities.reason || 'WebGL 2 unavailable'})`}
              </span>
              {runtimeErrorReason && (
                <button
                  type="button"
                  onClick={() => setRuntimeErrorReason(null)}
                  className="underline font-medium ml-2 cursor-pointer"
                >
                  Retry 3D
                </button>
              )}
              {localRendererOverride === '2d' && capabilities.supported && (
                <button
                  type="button"
                  onClick={() => setLocalRendererOverride('auto')}
                  className="underline font-medium ml-2 cursor-pointer text-blue-600 dark:text-sky-400"
                  data-testid="switch-to-3d-button"
                >
                  Switch to 3D
                </button>
              )}
            </div>
          )}
          <PastelMechanicalKeyboard
            activeChar={activeChar}
            previousChar={previousChar}
            preferredThumb={preferredThumb}
            highlightedKeys={highlightedKeys}
            isCollapsed={isCollapsed}
            onToggleCollapse={onToggleCollapse}
            showHandGuide={handMode !== 'hidden'}
            onToggleHandGuide={() => {
              const next = handMode === 'hidden' ? defaultHandMode : 'hidden';
              setHandMode(next);
              onToggleHandGuide?.();
            }}
            showPostureInset={showPostureInsetFallback}
            handDockMode="beside"
            compactHeader={compactHeader}
          />
        </div>
      );
    }

    const cycleHandVisibility = () => {
      const next: HandVisibilityMode =
        handMode === 'ghost' ? 'solid' : handMode === 'solid' ? 'hidden' : 'ghost';
      const crossingHiddenBoundary = (handMode === 'hidden') !== (next === 'hidden');
      setHandMode(next);
      if (crossingHiddenBoundary) {
        onToggleHandGuide?.();
      }
    };

    return (
      <VisualAssetBoundary
        assetName="3D Pastel Mechanical Keyboard & Rigged Hands"
        fallbackLabel={`Next key finger guidance: ${activePillText}`}
        fallbackContent={
          <PastelMechanicalKeyboard
            activeChar={activeChar}
            previousChar={previousChar}
            preferredThumb={preferredThumb}
            highlightedKeys={highlightedKeys}
            isCollapsed={isCollapsed}
            onToggleCollapse={onToggleCollapse}
            showHandGuide={handMode !== 'hidden'}
            onToggleHandGuide={onToggleHandGuide}
            showPostureInset={showPostureInsetFallback}
            handDockMode="beside"
            compactHeader={compactHeader}
          />
        }
      >
        <div
          className={`w-full rounded-2xl border p-2.5 shadow-[0_14px_32px_-12px_rgba(2,6,23,0.45)] transition-colors ${className}`}
          style={{
            background: 'linear-gradient(170deg, var(--kb-chassis-top) 0%, var(--kb-chassis-bottom) 100%)',
            borderColor: 'var(--kb-chassis-border)',
          }}
          data-testid="virtual-keyboard"
          data-renderer="webgl3d"
          data-hand-visibility={handMode}
          data-active-key={singleTarget?.primaryKeyId ?? ''}
          data-active-modifier={singleTarget?.modifierKeyId ?? ''}
          data-active-fingers={activeFingersLabel}
          data-models-loaded={modelsLoaded ? 'true' : 'false'}
          aria-label={
            singleTarget
              ? `Interactive 3D 60-Key Pastel Mechanical Keyboard and Anatomical Hands. ${singleTarget.accessibilityLabel}`
              : 'Interactive 3D 60-Key Pastel Mechanical Keyboard and Anatomical Hands'
          }
        >
          {/* Header Row: Finger Guidance Pill + Hand & Camera Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              {!compactHeader && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <Box className="w-3 h-3 text-blue-500" aria-hidden="true" />
                  <span>3D Compact 60-Key Mechanical (US-QWERTY)</span>
                </span>
              )}
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-blue-500/15 text-blue-700 dark:text-sky-300 border border-blue-500/30"
                data-testid="keyboard-finger-cue"
              >
                {activePillText}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Explicit visible hand show/hide + Ghost Glass selector (never bound to F1/F2) */}
              <button
                type="button"
                onClick={cycleHandVisibility}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  handMode !== 'hidden'
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
                data-testid="toggle-hand-guide-button"
                aria-pressed={handMode !== 'hidden'}
                title="Cycle 3D Hand Display: Ghost Glass / Solid Hands / Hidden"
              >
                <Hand className="w-3 h-3" />
                <span>
                  Hands:{' '}
                  {handMode === 'ghost'
                    ? 'Ghost Glass'
                    : handMode === 'solid'
                      ? 'Anatomical'
                      : 'Hidden'}
                </span>
              </button>

              {showCameraControls && (
                <button
                  type="button"
                  onClick={() =>
                    setCameraPreset((prev) =>
                      prev === 'posture-side' ? 'learning-overhead' : 'posture-side'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  data-testid="toggle-camera-preset-button"
                >
                  <Layers className="w-3 h-3" />
                  <span>{cameraPreset === 'posture-side' ? 'View: Side Posture' : 'View: Overhead'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setLocalRendererOverride('2d')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border bg-slate-200/50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-300/70 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                data-testid="switch-to-2d-button"
                title="Switch temporarily to 2D schematic view"
              >
                <span>2D View</span>
              </button>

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

          {/* 3D WebGL Viewport Container */}
          <div
            className="relative rounded-xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--kb-plate-bg)',
              borderColor: 'var(--kb-chassis-border)',
            }}
          >
            {!modelsLoaded && (
              <div
                className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs text-xs font-mono text-slate-200 pointer-events-none"
                data-testid="visual-3d-loading"
              >
                Loading 3D Mechanical Keyboard &amp; Hands...
              </div>
            )}

            <Suspense
              fallback={
                <div className="w-full h-[290px] sm:h-[320px] xl:h-[340px] flex items-center justify-center text-xs font-mono text-muted-foreground">
                  Initializing WebGL 2 Stage...
                </div>
              }
            >
              <LazyThreeCanvasViewport
                theme={theme}
                handVisibility={handMode}
                cameraPreset={cameraPreset}
                reducedMotion={reducedMotion}
                isPaused={isPaused}
                activeChar={activeChar}
                previousChar={previousChar}
                preferredThumb={preferredThumb}
                highlightedKeys={highlightedKeys}
                onContextLost={handleContextLost}
                onAssetsLoaded={handleAssetsLoaded}
                onError={handleRuntimeError}
              />
            </Suspense>
          </div>

          {/* Canonical D2 Five-Color Finger-Zone Legend + Hardware Attribution */}
          <div
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mt-2 px-1 text-[10px] text-slate-600 dark:text-slate-300"
            data-testid="keyboard-finger-legend"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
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
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              CUR-02 L-Thumb / R-Thumb • WebGL2 Offline GLB
            </span>
          </div>
        </div>
      </VisualAssetBoundary>
    );
  }
);

VisualStage3D.displayName = 'VisualStage3D';
export default VisualStage3D;
