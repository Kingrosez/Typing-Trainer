import React, { Suspense, lazy, useCallback, useState } from 'react';
import { useShellStore } from '../../../../store/useShellStore';
import { Stylized3DEmblem, type EmblemVariant } from '../../Stylized3DEmblem';
import { VisualAssetBoundary, useReducedMotionPreference } from '../../VisualAssetBoundary';
import { useDocumentThemeMode } from '../hooks/useDocumentThemeMode';
import { detectWebGL2Capabilities, shouldUseHardware3D } from '../runtime/capabilities';
import type { TrophyTier } from '../runtime/TrophyStageRuntime';

const LazyTrophyCanvasViewport = lazy(() => import('./TrophyCanvasViewport'));

const TIER_TO_EMBLEM: Record<TrophyTier, EmblemVariant> = {
  bronze: 'trophy-bronze',
  silver: 'trophy-silver',
  gold: 'trophy-gold',
  platinum: 'trophy-platinum',
  streak: 'trophy-streak',
  specialist: 'trophy-specialist',
};

export interface TrophyStage3DProps {
  tier?: TrophyTier;
  /** Increment to trigger the CelebrateBounce animation clip imperatively */
  celebrateKey?: number;
  celebrateOnLoad?: boolean;
  unlocked?: boolean;
  sizeClassName?: string;
  fallbackSize?: number;
  label?: string;
  className?: string;
}

/**
 * Real WebGL2 Blender GLB 3D Mastery Trophy stage with metallic PBR shading,
 * IdleRotate/CelebrateBounce glTF animation clips, and automatic SVG emblem fallback.
 */
export const TrophyStage3D: React.FC<TrophyStage3DProps> = React.memo(
  ({
    tier = 'gold',
    celebrateKey = 0,
    celebrateOnLoad = false,
    unlocked = true,
    sizeClassName = 'w-44 h-44',
    fallbackSize = 96,
    label,
    className = '',
  }) => {
    const theme = useDocumentThemeMode();
    const reducedMotion = useReducedMotionPreference();
    const rendererPreference = useShellStore((s) => s.visualRendererMode);

    const [capabilities] = useState(() => detectWebGL2Capabilities());
    const [runtimeErrorReason, setRuntimeErrorReason] = useState<string | null>(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);

    const isWebGL3DActive =
      shouldUseHardware3D(capabilities, rendererPreference) && runtimeErrorReason === null;

    const handleContextLost = useCallback((reason: string) => {
      setRuntimeErrorReason(reason);
    }, []);

    const handleAssetsLoaded = useCallback(() => {
      setModelsLoaded(true);
    }, []);

    const handleRuntimeError = useCallback((err: Error) => {
      setRuntimeErrorReason(err.message);
    }, []);

    const accessibleLabel = label ?? `${tier} 3D Mastery Trophy`;

    if (!isWebGL3DActive) {
      return (
        <div
          className={`flex items-center justify-center ${sizeClassName} ${className}`}
          data-testid="trophy-stage-3d"
          data-renderer="svg2d"
          data-tier={tier}
          data-models-loaded="false"
          role="img"
          aria-label={accessibleLabel}
        >
          <Stylized3DEmblem
            variant={TIER_TO_EMBLEM[tier]}
            size={fallbackSize}
            unlocked={unlocked}
            label={accessibleLabel}
          />
        </div>
      );
    }

    return (
      <VisualAssetBoundary
        assetName="3D Mastery Trophy"
        fallbackLabel={accessibleLabel}
        fallbackContent={
          <div className={`flex items-center justify-center ${sizeClassName} ${className}`}>
            <Stylized3DEmblem
              variant={TIER_TO_EMBLEM[tier]}
              size={fallbackSize}
              unlocked={unlocked}
              label={accessibleLabel}
            />
          </div>
        }
      >
        <div
          className={`relative flex items-center justify-center ${sizeClassName} ${className}`}
          data-testid="trophy-stage-3d"
          data-renderer="webgl3d"
          data-tier={tier}
          data-models-loaded={modelsLoaded ? 'true' : 'false'}
          role="img"
          aria-label={accessibleLabel}
        >
          {!modelsLoaded && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Stylized3DEmblem
                variant={TIER_TO_EMBLEM[tier]}
                size={Math.round(fallbackSize * 0.72)}
                unlocked={unlocked}
                label={accessibleLabel}
              />
            </div>
          )}
          <Suspense fallback={null}>
            <LazyTrophyCanvasViewport
              theme={theme}
              tier={tier}
              celebrateKey={celebrateKey}
              celebrateOnLoad={celebrateOnLoad}
              reducedMotion={reducedMotion}
              onContextLost={handleContextLost}
              onAssetsLoaded={handleAssetsLoaded}
              onError={handleRuntimeError}
            />
          </Suspense>
        </div>
      </VisualAssetBoundary>
    );
  }
);

TrophyStage3D.displayName = 'TrophyStage3D';
export default TrophyStage3D;
