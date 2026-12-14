export * from './types';
export { detectWebGL2Capabilities, shouldUseHardware3D } from './runtime/capabilities';
export {
  createConfiguredGLTFLoader,
  loadLocalGLB,
  instantiateClonedGLTFScene,
  resolveLocalModelUrl,
  disposeObject3DResources,
  clearLocalModelCache,
} from './runtime/glbLoader';
export {
  CHASSIS_PALETTE,
  D2_CANONICAL_SWATCHES,
  getZoneMaterialColors,
  createKeycapMaterial,
  applyKeycapVisualState,
  configureHandVisibilityMaterial,
  type VisualThemeMode,
} from './materials/themeMaterials';
export { KeyboardController } from './keyboard/KeyboardController';
export { HandRigController } from './hands/HandRigController';
export { FrameScheduler } from './animation/frameScheduler';
export { typingVisualBridge } from './adapters/typingVisualBridge';
export { VisualStage3D, type VisualStage3DProps } from './components/VisualStage3D';
export { TrophyStage3D, type TrophyStage3DProps } from './components/TrophyStage3D';
export {
  TrophyStageRuntime,
  TROPHY_TIER_PALETTES,
  type TrophyTier,
  type TrophyTierPalette,
} from './runtime/TrophyStageRuntime';
