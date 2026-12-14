import type { FingerId } from '../fingerPalette';

export type VisualRendererMode = 'auto' | '3d' | '2d';

export type HandVisibilityMode = 'hidden' | 'ghost' | 'solid';

export type CameraPreset = 'arena-ergonomic' | 'learning-overhead' | 'posture-side';

export interface WebGL2CapabilityReport {
  supported: boolean;
  isSoftwareRenderer: boolean;
  vendor: string;
  renderer: string;
  maxTextureSize: number;
  maxVertexUniformVectors: number;
  reason?: string;
}

export interface KeystrokeVisualCommand {
  code: string;
  phase: 'down' | 'up';
  outcome: 'correct' | 'incorrect' | 'modifier' | 'neutral';
  timestampMs: number;
}

export interface StageTargetState {
  activeChar?: string;
  previousChar?: string;
  highlightedKeys?: ReadonlyArray<string>;
  preferredThumb?: 'lt' | 'rt';
}

export interface AssetManifestEntry {
  id: string;
  path: string;
  sourceFile: string;
  license: string;
  author: string;
  format: 'gltf-binary';
  embeddedTexturesOnly: boolean;
  meshCount?: number;
  boneCount?: number;
  triangleCount?: number;
}

export interface ResolvedThumbSpaceTarget {
  finger: 'lt' | 'rt';
  side: 'left' | 'right';
}

export interface StageLifecycleMetrics {
  activeGeometries: number;
  activeTextures: number;
  renderFrames: number;
  lastFrameTimeMs: number;
}

export interface VisualBridgeSnapshot {
  target: StageTargetState;
  lastCommand: KeystrokeVisualCommand | null;
  pressedCodes: ReadonlySet<string>;
}

export interface HandPoseTarget {
  finger: FingerId;
  keyCode: string;
  pressAmount: number;
  isError: boolean;
}
