import * as THREE from 'three';
import {
  COMPACT_60_KEY_ROWS,
  FINGER_META,
  resolveKeyTarget,
  type FingerZone,
  type PhysicalKeySpec,
} from '../../fingerPalette';
import {
  applyKeycapVisualState,
  CHASSIS_PALETTE,
  createKeycapMaterial,
  type VisualThemeMode,
} from '../materials/themeMaterials';

const KEY_TRAVEL_METERS = 0.0028; // 2.8mm tactile mechanical switch travel
const KEY_SPRING_PRESS_SPEED = 42;
const KEY_SPRING_RELEASE_SPEED = 24;
const ERROR_FLASH_DURATION_MS = 165;

interface ManagedKeyNode {
  spec: PhysicalKeySpec;
  zone: FingerZone;
  group: THREE.Object3D;
  bodyMaterial: THREE.MeshStandardMaterial;
  legendMaterial: THREE.MeshStandardMaterial | null;
  restLocalY: number;
  currentPress: number; // 0 (released) -> 1 (fully depressed)
  physicalDown: boolean;
  errorFlashUntilMs: number;
  pressedFeedbackUntilMs: number;
  targetPositionInRoot: THREE.Vector3;
  spaceLeftTargetInRoot?: THREE.Vector3;
  spaceRightTargetInRoot?: THREE.Vector3;
}

export class KeyboardController {
  private readonly root: THREE.Group;
  private readonly keysByCode = new Map<string, ManagedKeyNode>();
  private readonly chassisMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly plateMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly homingRidgeMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];

  private theme: VisualThemeMode;
  private activePrimaryIds = new Set<string>();
  private activeModifierId: string | null = null;
  private activeHomeAnchorId: string | null = null;
  private reducedMotion = false;

  constructor(keyboardScene: THREE.Group, initialTheme: VisualThemeMode = 'dark') {
    this.root = keyboardScene;
    this.theme = initialTheme;
    this.indexMeshesAndMaterials();
    this.applyTheme(initialTheme);
    this.syncVisualMaterials(performance.now());
  }

  private indexMeshesAndMaterials(): void {
    const specByCode = new Map<string, PhysicalKeySpec>();
    for (const row of COMPACT_60_KEY_ROWS) {
      for (const key of row) {
        specByCode.set(key.id, key);
      }
    }

    // Collect named sockets and environment surfaces first
    const socketPositionsInRoot = new Map<string, THREE.Vector3>();
    this.root.updateMatrixWorld(true);
    const rootInverse = new THREE.Matrix4().copy(this.root.matrixWorld).invert();

    this.root.traverse((obj) => {
      if (obj.name.startsWith('KB_Target_')) {
        const keyCode = obj.name.replace('KB_Target_', '');
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        worldPos.applyMatrix4(rootInverse);
        socketPositionsInRoot.set(keyCode, worldPos);
      }

      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) {
        return;
      }

      if (obj.name.includes('Chassis') || obj.name === 'KB_Chassis') {
        const mat = this.ensureUniqueStandardMaterial(mesh);
        if (mat) this.chassisMaterials.push(mat);
      } else if (obj.name.includes('Plate') || obj.name === 'KB_Plate') {
        const mat = this.ensureUniqueStandardMaterial(mesh);
        if (mat) this.plateMaterials.push(mat);
      } else if (obj.name.includes('HomingBar')) {
        const mat = this.ensureUniqueStandardMaterial(mesh);
        if (mat) this.homingRidgeMaterials.push(mat);
      }
    });

    // Map every approved 60-key bundle node by physical KeyboardEvent.code
    for (const [code, spec] of specByCode.entries()) {
      const node = this.root.getObjectByName(code);
      if (!node) {
        continue;
      }

      const zone = FINGER_META[spec.finger].zone;
      let bodyMaterial: THREE.MeshStandardMaterial | null = null;
      let legendMaterial: THREE.MeshStandardMaterial | null = null;

      node.traverse((child) => {
        if (child.name.includes('HomingBar')) {
          return;
        }
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) {
          return;
        }
        if (child.name.includes('Legend')) {
          if (!legendMaterial) {
            const existingMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
            if (existingMat instanceof THREE.MeshStandardMaterial) {
              legendMaterial = existingMat.clone();
              this.disposableMaterials.push(legendMaterial);
              mesh.material = legendMaterial;
            }
          }
          return;
        }
        if (bodyMaterial !== null) {
          return;
        }
        const existingMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const stdTemplate =
          existingMat instanceof THREE.MeshStandardMaterial ? existingMat : undefined;
        bodyMaterial = createKeycapMaterial(this.theme, zone, stdTemplate);
        this.disposableMaterials.push(bodyMaterial);
        mesh.material = bodyMaterial;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      });

      if (!bodyMaterial) {
        bodyMaterial = createKeycapMaterial(this.theme, zone);
        this.disposableMaterials.push(bodyMaterial);
      }

      let targetPos = socketPositionsInRoot.get(code);
      if (!targetPos) {
        const fallbackWorld = new THREE.Vector3();
        node.getWorldPosition(fallbackWorld);
        fallbackWorld.applyMatrix4(rootInverse);
        fallbackWorld.y += 0.005;
        targetPos = fallbackWorld;
      }

      const managed: ManagedKeyNode = {
        spec,
        zone,
        group: node,
        bodyMaterial,
        legendMaterial,
        restLocalY: node.position.y,
        currentPress: 0,
        physicalDown: false,
        errorFlashUntilMs: 0,
        pressedFeedbackUntilMs: 0,
        targetPositionInRoot: targetPos,
      };

      if (code === 'Space') {
        managed.spaceLeftTargetInRoot =
          socketPositionsInRoot.get('SpaceLeft') ??
          new THREE.Vector3(targetPos.x - 0.026, targetPos.y, targetPos.z);
        managed.spaceRightTargetInRoot =
          socketPositionsInRoot.get('SpaceRight') ??
          new THREE.Vector3(targetPos.x + 0.026, targetPos.y, targetPos.z);
      }

      this.keysByCode.set(code, managed);
    }
  }

  private ensureUniqueStandardMaterial(mesh: THREE.Mesh): THREE.MeshStandardMaterial | null {
    const raw = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mat =
      raw instanceof THREE.MeshStandardMaterial
        ? raw.clone()
        : new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.35 });
    mesh.material = mat;
    this.disposableMaterials.push(mat);
    return mat;
  }

  public getIndexedKeyCount(): number {
    return this.keysByCode.size;
  }

  public hasKeyNode(code: string): boolean {
    return this.keysByCode.has(code);
  }

  public getKeyNode(code: string): THREE.Object3D | undefined {
    return this.keysByCode.get(code)?.group;
  }

  public getKeyTargetPosition(
    code: string,
    thumbSide?: 'left' | 'right'
  ): THREE.Vector3 | null {
    const entry = this.keysByCode.get(code);
    if (!entry) {
      return null;
    }
    if (code === 'Space') {
      if (thumbSide === 'left' && entry.spaceLeftTargetInRoot) {
        return entry.spaceLeftTargetInRoot.clone();
      }
      if (thumbSide === 'right' && entry.spaceRightTargetInRoot) {
        return entry.spaceRightTargetInRoot.clone();
      }
    }
    return entry.targetPositionInRoot.clone();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public applyTheme(theme: VisualThemeMode): void {
    this.theme = theme;
    const chassisColors = CHASSIS_PALETTE[theme];
    for (const mat of this.chassisMaterials) {
      mat.color.set(chassisColors.chassis);
      mat.roughness = 0.38;
      mat.metalness = 0.65;
    }
    for (const mat of this.plateMaterials) {
      mat.color.set(chassisColors.plate);
      mat.roughness = 0.55;
      mat.metalness = 0.35;
    }
    for (const mat of this.homingRidgeMaterials) {
      mat.color.set(chassisColors.homingRidge);
      mat.emissive.set(chassisColors.homingRidge);
      mat.emissiveIntensity = theme === 'dark' ? 0.55 : 0.25;
    }
    this.syncVisualMaterials(performance.now());
  }

  public setTargetHighlight(
    activeChar?: string,
    highlightedKeys?: ReadonlyArray<string>,
    previousChar?: string,
    preferredThumb?: 'lt' | 'rt'
  ): void {
    const nextPrimary = new Set<string>();
    let nextMod: string | null = null;
    let nextHome: string | null = null;

    if (highlightedKeys && highlightedKeys.length > 0) {
      for (const k of highlightedKeys) {
        if (k === 'Shift') {
          nextPrimary.add('ShiftLeft');
          nextPrimary.add('ShiftRight');
          continue;
        }
        const resolved = resolveKeyTarget(k, { previousChar, preferredThumb });
        if (!resolved) continue;
        nextPrimary.add(resolved.primaryKeyId);
        if (resolved.modifierKeyId) {
          nextPrimary.add(resolved.modifierKeyId);
        }
      }
    } else if (activeChar) {
      const resolved = resolveKeyTarget(activeChar, { previousChar, preferredThumb });
      if (resolved) {
        nextPrimary.add(resolved.primaryKeyId);
        nextMod = resolved.modifierKeyId;
        if (resolved.homeAnchorKeyId !== resolved.primaryKeyId) {
          nextHome = resolved.homeAnchorKeyId;
        }
      }
    }

    this.activePrimaryIds = nextPrimary;
    this.activeModifierId = nextMod;
    this.activeHomeAnchorId = nextHome;
    this.syncVisualMaterials(performance.now());
  }

  public triggerPhysicalKey(
    code: string,
    phase: 'down' | 'up',
    outcome: 'correct' | 'incorrect' | 'modifier' | 'neutral' = 'neutral',
    nowMs = performance.now()
  ): void {
    const entry = this.keysByCode.get(code);
    if (!entry || entry.spec.interactive === false) {
      return;
    }

    if (phase === 'down') {
      entry.physicalDown = true;
      entry.pressedFeedbackUntilMs = nowMs + 140;
      if (outcome === 'incorrect') {
        entry.errorFlashUntilMs = nowMs + ERROR_FLASH_DURATION_MS;
      }
    } else {
      entry.physicalDown = false;
    }

    this.syncKeyMaterial(entry, nowMs);
  }

  public releaseAllPhysicalKeys(nowMs = performance.now()): void {
    for (const entry of this.keysByCode.values()) {
      entry.physicalDown = false;
      entry.errorFlashUntilMs = 0;
      entry.pressedFeedbackUntilMs = 0;
      if (this.reducedMotion) {
        entry.currentPress = 0;
        entry.group.position.y = entry.restLocalY;
      }
    }
    this.syncVisualMaterials(nowMs);
  }

  /**
   * Advances spring depression and error flash decay. Returns true while any key
   * still needs frame updates so the scheduler can sleep cleanly at idle.
   */
  public update(dtSeconds: number, nowMs: number): boolean {
    let stillAnimating = false;

    for (const entry of this.keysByCode.values()) {
      const targetPress =
        entry.physicalDown || nowMs < entry.pressedFeedbackUntilMs ? 1.0 : 0.0;
      const diff = targetPress - entry.currentPress;

      if (this.reducedMotion) {
        entry.currentPress = targetPress;
        entry.group.position.y = entry.restLocalY - targetPress * KEY_TRAVEL_METERS;
      } else if (Math.abs(diff) > 0.002) {
        const speed = diff > 0 ? KEY_SPRING_PRESS_SPEED : KEY_SPRING_RELEASE_SPEED;
        entry.currentPress += diff * (1 - Math.exp(-speed * dtSeconds));
        entry.group.position.y = entry.restLocalY - entry.currentPress * KEY_TRAVEL_METERS;
        stillAnimating = true;
      } else if (entry.currentPress !== targetPress) {
        entry.currentPress = targetPress;
        entry.group.position.y = entry.restLocalY - targetPress * KEY_TRAVEL_METERS;
      }

      if (nowMs < entry.errorFlashUntilMs || nowMs < entry.pressedFeedbackUntilMs) {
        stillAnimating = true;
      }
      this.syncKeyMaterial(entry, nowMs);
    }

    return stillAnimating;
  }

  private syncVisualMaterials(nowMs: number): void {
    for (const entry of this.keysByCode.values()) {
      this.syncKeyMaterial(entry, nowMs);
    }
  }

  private syncKeyMaterial(entry: ManagedKeyNode, nowMs: number): void {
    const code = entry.spec.id;
    const isPrimaryTarget = this.activePrimaryIds.has(code);
    const isModifierTarget = this.activeModifierId === code;
    const isHomeAnchor = this.activeHomeAnchorId === code;
    const isPressed = entry.physicalDown || entry.currentPress > 0.25;
    const isErrorFlash = nowMs < entry.errorFlashUntilMs;
    const isFirmwareDisabled = entry.spec.interactive === false;

    applyKeycapVisualState(entry.bodyMaterial, this.theme, entry.zone, {
      isPrimaryTarget,
      isModifierTarget,
      isHomeAnchor,
      isPressed,
      isErrorFlash,
      isFirmwareDisabled,
    });

    if (entry.legendMaterial) {
      if (isPrimaryTarget || isModifierTarget || isErrorFlash) {
        entry.legendMaterial.color.set('#FFFFFF');
        entry.legendMaterial.emissive.set('#FFFFFF');
        entry.legendMaterial.emissiveIntensity = 0.28;
      } else {
        entry.legendMaterial.color.set(this.theme === 'dark' ? '#F1F5F9' : '#0F172A');
        entry.legendMaterial.emissive.set('#000000');
        entry.legendMaterial.emissiveIntensity = 0;
      }
      entry.legendMaterial.opacity = isFirmwareDisabled ? 0.65 : 1.0;
    }
  }

  public dispose(): void {
    for (const mat of this.disposableMaterials) {
      mat.dispose();
    }
    this.disposableMaterials.length = 0;
    this.keysByCode.clear();
  }
}
