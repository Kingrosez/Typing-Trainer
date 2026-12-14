import React, { useEffect, useRef } from 'react';
import type { VisualThemeMode } from '../materials/themeMaterials';
import { TrophyStageRuntime, type TrophyTier } from '../runtime/TrophyStageRuntime';

export interface TrophyCanvasViewportProps {
  theme: VisualThemeMode;
  tier: TrophyTier;
  celebrateKey?: number;
  celebrateOnLoad?: boolean;
  reducedMotion: boolean;
  onContextLost: (reason: string) => void;
  onAssetsLoaded?: (animationNames: string[]) => void;
  onError: (err: Error) => void;
}

export const TrophyCanvasViewport: React.FC<TrophyCanvasViewportProps> = ({
  theme,
  tier,
  celebrateKey = 0,
  celebrateOnLoad = false,
  reducedMotion,
  onContextLost,
  onAssetsLoaded,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<TrophyStageRuntime | null>(null);
  const prevCelebrateKeyRef = useRef(celebrateKey);

  const onContextLostRef = useRef(onContextLost);
  const onAssetsLoadedRef = useRef(onAssetsLoaded);
  const onErrorRef = useRef(onError);
  onContextLostRef.current = onContextLost;
  onAssetsLoadedRef.current = onAssetsLoaded;
  onErrorRef.current = onError;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const runtime = new TrophyStageRuntime({
      container,
      initialTheme: theme,
      initialTier: tier,
      celebrateOnLoad,
      reducedMotion,
      onContextLost: (reason) => onContextLostRef.current(reason),
      onAssetsLoaded: (anims) => onAssetsLoadedRef.current?.(anims),
      onError: (err) => onErrorRef.current(err),
    });
    runtimeRef.current = runtime;

    return () => {
      runtime.dispose();
      runtimeRef.current = null;
    };
    // Construct renderer once per mount; subsequent updates run imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    runtimeRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    runtimeRef.current?.setTier(tier);
  }, [tier]);

  useEffect(() => {
    runtimeRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (celebrateKey > prevCelebrateKeyRef.current) {
      prevCelebrateKeyRef.current = celebrateKey;
      runtimeRef.current?.triggerCelebration();
    }
  }, [celebrateKey]);

  return <div ref={containerRef} className="w-full h-full relative" />;
};

export default TrophyCanvasViewport;
