import React, { useEffect, useRef } from 'react';
import { typingVisualBridge } from '../adapters/typingVisualBridge';
import { ThreeStageRuntime } from '../runtime/ThreeStageRuntime';
import type { VisualThemeMode } from '../materials/themeMaterials';
import type { CameraPreset, HandVisibilityMode } from '../types';

export interface ThreeCanvasViewportProps {
  theme: VisualThemeMode;
  handVisibility: HandVisibilityMode;
  cameraPreset: CameraPreset;
  reducedMotion: boolean;
  isPaused?: boolean;
  activeChar?: string;
  previousChar?: string;
  preferredThumb?: 'lt' | 'rt';
  highlightedKeys?: ReadonlyArray<string>;
  onContextLost: (reason: string) => void;
  onAssetsLoaded?: () => void;
  onError: (err: Error) => void;
}

/**
 * Lazy-loaded imperative Three.js canvas host.
 * Kept isolated from React reconciliation on every keystroke via typingVisualBridge.
 */
export const ThreeCanvasViewport: React.FC<ThreeCanvasViewportProps> = ({
  theme,
  handVisibility,
  cameraPreset,
  reducedMotion,
  isPaused = false,
  activeChar,
  previousChar,
  preferredThumb,
  highlightedKeys,
  onContextLost,
  onAssetsLoaded,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<ThreeStageRuntime | null>(null);

  const onContextLostRef = useRef(onContextLost);
  const onAssetsLoadedRef = useRef(onAssetsLoaded);
  const onErrorRef = useRef(onError);
  onContextLostRef.current = onContextLost;
  onAssetsLoadedRef.current = onAssetsLoaded;
  onErrorRef.current = onError;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const runtime = new ThreeStageRuntime({
      container,
      initialTheme: theme,
      initialHandVisibility: handVisibility,
      initialCameraPreset: cameraPreset,
      reducedMotion,
      onContextLost: (reason) => onContextLostRef.current(reason),
      onAssetsLoaded: () => onAssetsLoadedRef.current?.(),
      onError: (err) => onErrorRef.current(err),
    });
    runtimeRef.current = runtime;

    const unsubscribe = typingVisualBridge.subscribe((cmd) => {
      runtime.handleKeyCommand(cmd);
    });

    return () => {
      unsubscribe();
      runtime.dispose();
      runtimeRef.current = null;
    };
    // Intentionally construct WebGLRenderer once per canvas mount; updates push imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    runtimeRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    runtimeRef.current?.setHandVisibility(handVisibility);
  }, [handVisibility]);

  useEffect(() => {
    runtimeRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    runtimeRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    runtimeRef.current?.setPaused(isPaused);
  }, [isPaused]);

  useEffect(() => {
    runtimeRef.current?.setTargetState({
      activeChar,
      previousChar,
      highlightedKeys,
      preferredThumb,
    });
  }, [activeChar, previousChar, highlightedKeys, preferredThumb]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[290px] sm:h-[320px] xl:h-[340px] rounded-xl overflow-hidden"
      data-testid="three-canvas-host"
    />
  );
};

export default ThreeCanvasViewport;
