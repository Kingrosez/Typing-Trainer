import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { VisualThemeMode } from '../materials/themeMaterials';
import type { StageLifecycleMetrics } from '../types';
import {
  disposeObject3DResources,
  instantiateClonedGLTFScene,
  loadLocalGLB,
} from './glbLoader';

export type TrophyTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'streak' | 'specialist';

export interface TrophyTierPalette {
  label: string;
  metalHex: string;
  accentHex: string;
  plaqueHex: string;
  emissiveHex: string;
  baseHexDark: string;
  baseHexLight: string;
  metalness: number;
  roughness: number;
}

export const TROPHY_TIER_PALETTES: Record<TrophyTier, TrophyTierPalette> = {
  bronze: {
    label: 'Bronze',
    metalHex: '#C97B4B',
    accentHex: '#F3B483',
    plaqueHex: '#D88F5E',
    emissiveHex: '#7C2D12',
    baseHexDark: '#171B26',
    baseHexLight: '#283044',
    metalness: 0.92,
    roughness: 0.22,
  },
  silver: {
    label: 'Silver',
    metalHex: '#CBD5E1',
    accentHex: '#F8FAFC',
    plaqueHex: '#E2E8F0',
    emissiveHex: '#334155',
    baseHexDark: '#141926',
    baseHexLight: '#2A3348',
    metalness: 0.95,
    roughness: 0.14,
  },
  gold: {
    label: 'Gold',
    metalHex: '#F5B935',
    accentHex: '#FDE047',
    plaqueHex: '#F4CB68',
    emissiveHex: '#92400E',
    baseHexDark: '#151A25',
    baseHexLight: '#272F42',
    metalness: 0.95,
    roughness: 0.15,
  },
  platinum: {
    label: 'Platinum',
    metalHex: '#9FD3FF',
    accentHex: '#E0F2FE',
    plaqueHex: '#BAE6FD',
    emissiveHex: '#0369A1',
    baseHexDark: '#0F172A',
    baseHexLight: '#1E293B',
    metalness: 0.96,
    roughness: 0.10,
  },
  streak: {
    label: 'Streak',
    metalHex: '#F97316',
    accentHex: '#FDBA74',
    plaqueHex: '#FB923C',
    emissiveHex: '#9A3412',
    baseHexDark: '#1B1622',
    baseHexLight: '#2E2538',
    metalness: 0.90,
    roughness: 0.19,
  },
  specialist: {
    label: 'Specialist',
    metalHex: '#8B5CF6',
    accentHex: '#DDD6FE',
    plaqueHex: '#A78BFA',
    emissiveHex: '#4C1D95',
    baseHexDark: '#151428',
    baseHexLight: '#252340',
    metalness: 0.92,
    roughness: 0.16,
  },
};

export interface TrophyStageRuntimeOptions {
  container: HTMLElement;
  initialTheme: VisualThemeMode;
  initialTier: TrophyTier;
  celebrateOnLoad?: boolean;
  reducedMotion: boolean;
  onContextLost: (reason: string) => void;
  onAssetsLoaded?: (animationNames: string[]) => void;
  onError: (err: Error) => void;
}

export class TrophyStageRuntime {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly roomEnv: RoomEnvironment;
  private readonly envRenderTarget: THREE.WebGLRenderTarget;
  private readonly resizeObserver: ResizeObserver | null = null;
  private readonly shadowPlane: THREE.Mesh;

  private trophyGroup: THREE.Group | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private idleAction: THREE.AnimationAction | null = null;
  private celebrateAction: THREE.AnimationAction | null = null;
  private animationNames: string[] = [];

  private readonly metalMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly accentMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly plaqueMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly baseMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];

  private theme: VisualThemeMode;
  private tier: TrophyTier;
  private celebrateOnLoad: boolean;
  private reducedMotion: boolean;
  private rafId: number | null = null;
  private lastRafMs = 0;
  private renderFrames = 0;
  private lastFrameTimeMs = 0;
  private disposed = false;

  private readonly onContextLostCallback: (reason: string) => void;
  private readonly onAssetsLoadedCallback?: (animationNames: string[]) => void;
  private readonly onErrorCallback: (err: Error) => void;

  constructor(options: TrophyStageRuntimeOptions) {
    this.container = options.container;
    this.theme = options.initialTheme;
    this.tier = options.initialTier;
    this.celebrateOnLoad = Boolean(options.celebrateOnLoad);
    this.reducedMotion = options.reducedMotion;
    this.onContextLostCallback = options.onContextLost;
    this.onAssetsLoadedCallback = options.onAssetsLoaded;
    this.onErrorCallback = options.onError;

    const width = Math.max(this.container.clientWidth || 220, 120);
    const height = Math.max(this.container.clientHeight || 220, 120);

    const canvas = document.createElement('canvas');
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'w-full h-full block pointer-events-none select-none';
    canvas.dataset.testid = 'trophy-stage-3d-canvas';
    this.container.appendChild(canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 4.0);
    this.camera.position.set(0.0, 0.195, 0.54);
    this.camera.lookAt(0.0, 0.128, 0.0);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.roomEnv = new RoomEnvironment();
    this.envRenderTarget = this.pmremGenerator.fromScene(this.roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;

    this.setupLights();

    const floorGeo = new THREE.CircleGeometry(0.18, 40);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.28 });
    this.shadowPlane = new THREE.Mesh(floorGeo, floorMat);
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.0;
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    canvas.addEventListener('webglcontextlost', this.handleWebGLContextLost, false);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    void this.loadModel();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight('#FFFBEB', '#1E293B', 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.9);
    keyLight.position.set(0.32, 0.55, 0.40);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.1;
    keyLight.shadow.camera.far = 1.6;
    keyLight.shadow.camera.left = -0.22;
    keyLight.shadow.camera.right = 0.22;
    keyLight.shadow.camera.top = 0.28;
    keyLight.shadow.camera.bottom = -0.15;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.9);
    rimLight.position.set(-0.35, 0.28, -0.35);
    this.scene.add(rimLight);
  }

  private async loadModel(): Promise<void> {
    try {
      const gltf = await loadLocalGLB('trophy_mastery.glb');
      if (this.disposed) {
        return;
      }

      this.trophyGroup = instantiateClonedGLTFScene(gltf);
      this.trophyGroup.name = 'TrophyStageInstance';

      this.trophyGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (!(origMat instanceof THREE.MeshStandardMaterial)) {
          return;
        }
        const cloned = origMat.clone();
        this.disposableMaterials.push(cloned);
        mesh.material = cloned;

        if (origMat.name === 'Mat_Trophy_Metal') {
          this.metalMaterials.push(cloned);
        } else if (origMat.name === 'Mat_Trophy_Accent') {
          this.accentMaterials.push(cloned);
        } else if (origMat.name === 'Mat_Trophy_Plaque') {
          this.plaqueMaterials.push(cloned);
        } else if (origMat.name === 'Mat_Trophy_Base') {
          this.baseMaterials.push(cloned);
        }
      });

      this.scene.add(this.trophyGroup);
      this.applyTierAndTheme();

      this.animationNames = gltf.animations.map((a) => a.name);
      this.mixer = new THREE.AnimationMixer(this.trophyGroup);
      this.mixer.addEventListener('finished', this.handleMixerFinished);

      const idleClip = gltf.animations.find((a) => a.name === 'IdleRotate');
      const celebrateClip = gltf.animations.find((a) => a.name === 'CelebrateBounce');

      if (idleClip) {
        this.idleAction = this.mixer.clipAction(idleClip);
        this.idleAction.setLoop(THREE.LoopRepeat, Infinity);
      }
      if (celebrateClip) {
        this.celebrateAction = this.mixer.clipAction(celebrateClip);
        this.celebrateAction.setLoop(THREE.LoopOnce, 1);
        this.celebrateAction.clampWhenFinished = false;
      }

      if (this.reducedMotion) {
        // Crisp hero angle without continuous RAF animation loop
        this.trophyGroup.rotation.y = 0.32;
        this.renderSingleFrame();
      } else {
        if (this.celebrateOnLoad && this.celebrateAction) {
          this.celebrateAction.reset().play();
        } else if (this.idleAction) {
          this.idleAction.reset().play();
        }
        this.startLoop();
      }

      this.onAssetsLoadedCallback?.(this.animationNames);
    } catch (err) {
      if (this.disposed) {
        return;
      }
      this.onErrorCallback(err instanceof Error ? err : new Error(String(err)));
    }
  }

  private readonly handleMixerFinished = (e: { action: THREE.AnimationAction }): void => {
    if (this.disposed || this.reducedMotion) {
      return;
    }
    if (this.celebrateAction && e.action === this.celebrateAction && this.idleAction) {
      this.idleAction.reset().fadeIn(0.3).play();
    }
  };

  private applyTierAndTheme(): void {
    const palette = TROPHY_TIER_PALETTES[this.tier];
    for (const mat of this.metalMaterials) {
      mat.color.set(palette.metalHex);
      mat.metalness = palette.metalness;
      mat.roughness = palette.roughness;
      mat.emissive.set(palette.emissiveHex);
      mat.emissiveIntensity = this.theme === 'dark' ? 0.14 : 0.06;
      mat.needsUpdate = true;
    }
    for (const mat of this.accentMaterials) {
      mat.color.set(palette.accentHex);
      mat.metalness = Math.max(0.82, palette.metalness - 0.04);
      mat.roughness = Math.max(0.08, palette.roughness - 0.04);
      mat.emissive.set(palette.accentHex);
      mat.emissiveIntensity = this.theme === 'dark' ? 0.18 : 0.08;
      mat.needsUpdate = true;
    }
    for (const mat of this.plaqueMaterials) {
      mat.color.set(palette.plaqueHex);
      mat.metalness = 0.90;
      mat.roughness = 0.22;
      mat.needsUpdate = true;
    }
    const baseHex = this.theme === 'dark' ? palette.baseHexDark : palette.baseHexLight;
    for (const mat of this.baseMaterials) {
      mat.color.set(baseHex);
      mat.metalness = 0.35;
      mat.roughness = 0.28;
      mat.needsUpdate = true;
    }

    const floorMat = this.shadowPlane.material as THREE.ShadowMaterial;
    floorMat.opacity = this.theme === 'dark' ? 0.35 : 0.18;
  }

  public setTier(tier: TrophyTier): void {
    if (this.tier === tier) return;
    this.tier = tier;
    this.applyTierAndTheme();
    if (this.reducedMotion) {
      this.renderSingleFrame();
    }
  }

  public setTheme(theme: VisualThemeMode): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.applyTierAndTheme();
    if (this.reducedMotion) {
      this.renderSingleFrame();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.stopLoop();
      if (this.mixer) {
        this.mixer.stopAllAction();
      }
      if (this.trophyGroup) {
        this.trophyGroup.rotation.set(0, 0.32, 0);
        this.trophyGroup.position.set(0, 0, 0);
        this.trophyGroup.scale.set(1, 1, 1);
      }
      this.renderSingleFrame();
    } else if (this.mixer && !document.hidden) {
      if (this.idleAction && !this.celebrateAction?.isRunning()) {
        this.idleAction.reset().play();
      }
      this.startLoop();
    }
  }

  public triggerCelebration(): void {
    if (this.disposed || this.reducedMotion || !this.mixer || !this.celebrateAction) {
      return;
    }
    this.idleAction?.fadeOut(0.15);
    this.celebrateAction.reset().fadeIn(0.1).play();
    this.startLoop();
  }

  public getAnimationNames(): string[] {
    return [...this.animationNames];
  }

  public getMetrics(): StageLifecycleMetrics {
    return {
      activeGeometries: this.renderer.info.memory.geometries,
      activeTextures: this.renderer.info.memory.textures,
      renderFrames: this.renderFrames,
      lastFrameTimeMs: this.lastFrameTimeMs,
    };
  }

  private renderSingleFrame(): void {
    if (this.disposed) return;
    const t0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.renderFrames += 1;
    this.lastFrameTimeMs = performance.now() - t0;
  }

  private startLoop(): void {
    if (this.disposed || this.rafId !== null || this.reducedMotion) {
      return;
    }
    this.lastRafMs = performance.now();
    const tick = (nowMs: number) => {
      if (this.disposed || this.reducedMotion || document.hidden) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(Math.max((nowMs - this.lastRafMs) / 1000, 0.001), 0.05);
      this.lastRafMs = nowMs;
      this.mixer?.update(dt);
      this.renderSingleFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth || 0, 120);
    const height = Math.max(this.container.clientHeight || 0, 120);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.reducedMotion) {
      this.renderSingleFrame();
    }
  }

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stopLoop();
    } else if (!this.reducedMotion && this.mixer) {
      this.startLoop();
    }
  };

  private readonly handleWebGLContextLost = (event: Event): void => {
    event.preventDefault();
    this.stopLoop();
    this.onContextLostCallback('WebGL2 context lost in 3D trophy stage');
  };

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleWebGLContextLost, false);

    if (this.mixer) {
      this.mixer.removeEventListener('finished', this.handleMixerFinished);
      this.mixer.stopAllAction();
      if (this.trophyGroup) {
        this.mixer.uncacheRoot(this.trophyGroup);
      }
      this.mixer = null;
    }

    for (const mat of this.disposableMaterials) {
      mat.dispose();
    }
    this.disposableMaterials.length = 0;

    if (this.trophyGroup) {
      disposeObject3DResources(this.trophyGroup);
      this.trophyGroup = null;
    }

    this.shadowPlane.geometry.dispose();
    (this.shadowPlane.material as THREE.Material).dispose();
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
