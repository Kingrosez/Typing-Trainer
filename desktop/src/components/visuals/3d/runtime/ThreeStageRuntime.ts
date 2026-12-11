import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FINGER_META, resolveKeyTarget, type FingerId } from '../../fingerPalette';
import { FrameScheduler } from '../animation/frameScheduler';
import { HandRigController } from '../hands/HandRigController';
import { KeyboardController } from '../keyboard/KeyboardController';
import { CHASSIS_PALETTE, type VisualThemeMode } from '../materials/themeMaterials';
import type {
  CameraPreset,
  HandVisibilityMode,
  KeystrokeVisualCommand,
  StageLifecycleMetrics,
  StageTargetState,
} from '../types';
import {
  disposeObject3DResources,
  instantiateClonedGLTFScene,
  loadLocalGLB,
} from './glbLoader';

export interface ThreeStageRuntimeOptions {
  container: HTMLElement;
  initialTheme: VisualThemeMode;
  initialHandVisibility: HandVisibilityMode;
  initialCameraPreset: CameraPreset;
  reducedMotion: boolean;
  onContextLost: (reason: string) => void;
  onAssetsLoaded?: () => void;
  onError: (err: Error) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  // Elevated ergonomic 3/4 view showing all 60 keys + floating wrists cleanly
  'arena-ergonomic': {
    position: [0, 0.255, 0.195],
    target: [0, 0.005, 0.015],
    fov: 32,
  },
  // Steeper instructional view maximizing key legend and individual digit visibility
  'learning-overhead': {
    position: [0, 0.29, 0.145],
    target: [0, 0.006, 0.018],
    fov: 30,
  },
  // Lateral 3/4 side profile demonstrating neutral floating wrist posture (PO-253-02-D03)
  'posture-side': {
    position: [0.275, 0.125, 0.155],
    target: [0.01, 0.015, 0.025],
    fov: 31,
  },
};

export class ThreeStageRuntime {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly stageRoot: THREE.Group;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly roomEnv: RoomEnvironment;
  private readonly envRenderTarget: THREE.WebGLRenderTarget;
  private readonly resizeObserver: ResizeObserver | null = null;
  private readonly scheduler: FrameScheduler;

  private keyboardGroup: THREE.Group | null = null;
  private handsGroup: THREE.Group | null = null;
  private keyboardController: KeyboardController | null = null;
  private handController: HandRigController | null = null;

  private theme: VisualThemeMode;
  private handVisibility: HandVisibilityMode;
  private cameraPreset: CameraPreset;
  private currentTargetState: StageTargetState = {};
  private renderFrames = 0;
  private lastFrameTimeMs = 0;
  private disposed = false;

  private readonly camCurrentPos = new THREE.Vector3();
  private readonly camGoalPos = new THREE.Vector3();
  private readonly camCurrentLook = new THREE.Vector3();
  private readonly camGoalLook = new THREE.Vector3();

  private readonly onContextLostCallback: (reason: string) => void;
  private readonly onAssetsLoadedCallback?: () => void;
  private readonly onErrorCallback: (err: Error) => void;

  constructor(options: ThreeStageRuntimeOptions) {
    this.container = options.container;
    this.theme = options.initialTheme;
    this.handVisibility = options.initialHandVisibility;
    this.cameraPreset = options.initialCameraPreset;
    this.onContextLostCallback = options.onContextLost;
    this.onAssetsLoadedCallback = options.onAssetsLoaded;
    this.onErrorCallback = options.onError;

    const width = Math.max(this.container.clientWidth || 720, 320);
    const height = Math.max(this.container.clientHeight || 280, 180);

    const canvas = document.createElement('canvas');
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'w-full h-full block pointer-events-none select-none';
    canvas.dataset.testid = 'visual-stage-3d-canvas';
    this.container.appendChild(canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.stageRoot = new THREE.Group();
    this.stageRoot.name = 'TypingStageRoot';
    this.scene.add(this.stageRoot);

    const preset = CAMERA_PRESETS[this.cameraPreset];
    this.camera = new THREE.PerspectiveCamera(preset.fov, width / height, 0.02, 4.0);
    this.camCurrentPos.set(...preset.position);
    this.camGoalPos.copy(this.camCurrentPos);
    this.camCurrentLook.set(...preset.target);
    this.camGoalLook.copy(this.camCurrentLook);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.roomEnv = new RoomEnvironment();
    this.envRenderTarget = this.pmremGenerator.fromScene(this.roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;

    this.setupLights();
    this.applySceneLightingTheme(this.theme);

    canvas.addEventListener('webglcontextlost', this.handleWebGLContextLost, false);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.scheduler = new FrameScheduler((dt, nowMs) => this.stepAnimation(dt, nowMs));
    this.setReducedMotion(options.reducedMotion);

    void this.loadModels();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight('#F8FAFC', '#1E293B', 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.45);
    keyLight.position.set(0.22, 0.48, 0.25);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.05;
    keyLight.shadow.camera.far = 1.5;
    keyLight.shadow.camera.left = -0.25;
    keyLight.shadow.camera.right = 0.25;
    keyLight.shadow.camera.top = 0.2;
    keyLight.shadow.camera.bottom = -0.2;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.55);
    rimLight.position.set(-0.28, 0.25, -0.28);
    this.scene.add(rimLight);
  }

  private async loadModels(): Promise<void> {
    try {
      const [keyboardGltf, handsGltf] = await Promise.all([
        loadLocalGLB('keyboard_60_ansi.glb'),
        loadLocalGLB('hands_ergonomic_rig.glb'),
      ]);

      if (this.disposed) {
        return;
      }

      this.keyboardGroup = instantiateClonedGLTFScene(keyboardGltf);
      this.keyboardGroup.name = 'KeyboardStageInstance';
      this.stageRoot.add(this.keyboardGroup);
      this.keyboardController = new KeyboardController(this.keyboardGroup, this.theme);

      this.handsGroup = instantiateClonedGLTFScene(handsGltf);
      this.handsGroup.name = 'HandsStageInstance';
      this.stageRoot.add(this.handsGroup);
      this.handController = new HandRigController(this.handsGroup, this.handVisibility);

      this.applyTargetState(this.currentTargetState);
      this.scheduler.wake(1000);
      this.onAssetsLoadedCallback?.();
    } catch (err) {
      if (!this.disposed) {
        this.onErrorCallback(
          err instanceof Error ? err : new Error('Failed to initialize 3D GLB assets')
        );
      }
    }
  }

  public setTheme(theme: VisualThemeMode): void {
    this.theme = theme;
    this.applySceneLightingTheme(theme);
    this.keyboardController?.applyTheme(theme);
    this.scheduler.wake(400);
  }

  private applySceneLightingTheme(theme: VisualThemeMode): void {
    this.scene.environmentIntensity = theme === 'dark' ? 0.52 : 0.72;
    this.scene.background = null; // Keep card surface CSS theme seamless behind canvas
    this.renderer.setClearColor(new THREE.Color(CHASSIS_PALETTE[theme].sceneBg), 0);
  }

  public setHandVisibility(mode: HandVisibilityMode): void {
    this.handVisibility = mode;
    this.handController?.setVisibilityMode(mode);
    this.scheduler.wake(400);
  }

  public setCameraPreset(presetName: CameraPreset): void {
    this.cameraPreset = presetName;
    const preset = CAMERA_PRESETS[presetName];
    this.camera.fov = preset.fov;
    this.camera.updateProjectionMatrix();
    this.camGoalPos.set(...preset.position);
    this.camGoalLook.set(...preset.target);
    this.scheduler.wake(900);
  }

  public setReducedMotion(reduced: boolean): void {
    this.keyboardController?.setReducedMotion(reduced);
    this.handController?.setReducedMotion(reduced);
    if (reduced) {
      this.camCurrentPos.copy(this.camGoalPos);
      this.camCurrentLook.copy(this.camGoalLook);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }
    this.scheduler.wake(200);
  }

  public setPaused(paused: boolean): void {
    this.scheduler.setPaused(paused || (typeof document !== 'undefined' && document.hidden));
  }

  public setTargetState(state: StageTargetState): void {
    this.currentTargetState = state;
    this.applyTargetState(state);
    this.scheduler.wake(900);
  }

  private applyTargetState(state: StageTargetState): void {
    if (!this.keyboardController || !this.handController) {
      return;
    }

    this.keyboardController.setTargetHighlight(
      state.activeChar,
      state.highlightedKeys,
      state.previousChar,
      state.preferredThumb
    );

    const fingerTargets: Array<{
      finger: FingerId;
      keyCode: string;
      thumbSide?: 'left' | 'right';
    }> = [];

    if (state.highlightedKeys && state.highlightedKeys.length > 0) {
      for (const k of state.highlightedKeys) {
        if (k === 'Shift') {
          fingerTargets.push({ finger: 'lp', keyCode: 'ShiftLeft' });
          fingerTargets.push({ finger: 'rp', keyCode: 'ShiftRight' });
          continue;
        }
        const resolved = resolveKeyTarget(k, {
          previousChar: state.previousChar,
          preferredThumb: state.preferredThumb,
        });
        if (!resolved) continue;
        fingerTargets.push({
          finger: resolved.primaryFinger,
          keyCode: resolved.primaryKeyId,
          thumbSide: resolved.spaceThumbSide,
        });
        if (resolved.modifierKeyId && resolved.modifierFinger) {
          fingerTargets.push({
            finger: resolved.modifierFinger,
            keyCode: resolved.modifierKeyId,
          });
        }
      }
    } else if (state.activeChar) {
      const resolved = resolveKeyTarget(state.activeChar, {
        previousChar: state.previousChar,
        preferredThumb: state.preferredThumb,
      });
      if (resolved) {
        fingerTargets.push({
          finger: resolved.primaryFinger,
          keyCode: resolved.primaryKeyId,
          thumbSide: resolved.spaceThumbSide,
        });
        if (resolved.modifierKeyId && resolved.modifierFinger) {
          fingerTargets.push({
            finger: resolved.modifierFinger,
            keyCode: resolved.modifierKeyId,
          });
        }
      }
    }

    this.handController.setActiveFingerTargets(fingerTargets, this.keyboardController);
  }

  public handleKeyCommand(command: KeystrokeVisualCommand): void {
    if (!this.keyboardController || !this.handController) {
      return;
    }

    if (command.code === '__ALL__' && command.phase === 'up') {
      this.keyboardController.releaseAllPhysicalKeys(command.timestampMs);
      this.handController.resetToNeutralPose();
      this.scheduler.wake(400);
      return;
    }

    this.keyboardController.triggerPhysicalKey(
      command.code,
      command.phase,
      command.outcome,
      command.timestampMs
    );

    const resolvedFinger = resolveFingerForPhysicalCode(
      command.code,
      this.currentTargetState.previousChar,
      this.currentTargetState.preferredThumb
    );
    if (resolvedFinger) {
      this.handController.triggerFingerStrike(
        resolvedFinger,
        command.phase,
        command.code,
        this.keyboardController,
        command.timestampMs
      );
    }

    this.scheduler.wake(800);
  }

  private stepAnimation(dtSeconds: number, nowMs: number): boolean {
    if (this.disposed) {
      return false;
    }

    const startTick = performance.now();
    let keepRunning = false;

    const camPosDist = this.camCurrentPos.distanceTo(this.camGoalPos);
    const camLookDist = this.camCurrentLook.distanceTo(this.camGoalLook);
    if (camPosDist > 0.0005 || camLookDist > 0.0005) {
      const factor = 1 - Math.exp(-8 * dtSeconds);
      this.camCurrentPos.lerp(this.camGoalPos, factor);
      this.camCurrentLook.lerp(this.camGoalLook, factor);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      keepRunning = true;
    }

    if (this.keyboardController) {
      keepRunning = this.keyboardController.update(dtSeconds, nowMs) || keepRunning;
    }
    if (this.handController) {
      keepRunning = this.handController.update(dtSeconds, nowMs) || keepRunning;
    }

    this.renderer.render(this.scene, this.camera);
    this.renderFrames += 1;
    this.lastFrameTimeMs = performance.now() - startTick;
    return keepRunning;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth || 0, 320);
    const height = Math.max(this.container.clientHeight || 0, 180);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.scheduler.wake(250);
  }

  private readonly handleVisibilityChange = (): void => {
    this.scheduler.setPaused(document.hidden);
  };

  private readonly handleWebGLContextLost = (event: Event): void => {
    event.preventDefault();
    this.scheduler.setPaused(true);
    this.onContextLostCallback('WebGL2 context lost in active rendering viewport');
  };

  public getMetrics(): StageLifecycleMetrics {
    return {
      activeGeometries: this.renderer.info.memory.geometries,
      activeTextures: this.renderer.info.memory.textures,
      renderFrames: this.renderFrames,
      lastFrameTimeMs: this.lastFrameTimeMs,
    };
  }

  public getKeyboardController(): KeyboardController | null {
    return this.keyboardController;
  }

  public getHandController(): HandRigController | null {
    return this.handController;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.scheduler.dispose();
    this.resizeObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleWebGLContextLost, false);

    this.keyboardController?.dispose();
    this.handController?.dispose();

    if (this.keyboardGroup) {
      disposeObject3DResources(this.keyboardGroup);
      this.keyboardGroup = null;
    }
    if (this.handsGroup) {
      disposeObject3DResources(this.handsGroup);
      this.handsGroup = null;
    }

    disposeObject3DResources(this.scene);
    this.scene.clear();

    this.envRenderTarget.dispose();
    this.roomEnv.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

function resolveFingerForPhysicalCode(
  code: string,
  previousChar?: string,
  preferredThumb?: 'lt' | 'rt'
): FingerId | null {
  if (code === 'Space') {
    const spaceTarget = resolveKeyTarget(' ', { previousChar, preferredThumb });
    return spaceTarget?.primaryFinger ?? 'rt';
  }
  const direct = resolveKeyTarget(code, { previousChar, preferredThumb });
  if (direct) {
    return direct.primaryFinger;
  }
  // Map keyCode strings back via FINGER_META/direct code lookup
  for (const fid of Object.keys(FINGER_META) as FingerId[]) {
    if (FINGER_META[fid].homeAnchorCode === code) {
      return fid;
    }
  }
  return null;
}
