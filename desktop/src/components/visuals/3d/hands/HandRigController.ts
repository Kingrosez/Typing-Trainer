import * as THREE from 'three';
import {
  D2_FINGER_ZONE_TOKENS,
  FINGER_META,
  type FingerId,
} from '../../fingerPalette';
import { configureHandVisibilityMaterial } from '../materials/themeMaterials';
import type { HandVisibilityMode } from '../types';
import type { KeyboardController } from '../keyboard/KeyboardController';

export interface FingerBoneChain {
  id: FingerId;
  hand: 'left' | 'right';
  proximal: THREE.Bone | null; // MCP or Thumb CMC
  middle: THREE.Bone | null;   // PIP or Thumb MCP
  distal: THREE.Bone | null;   // DIP or Thumb IP
  restProximalQuat: THREE.Quaternion;
  restMiddleQuat: THREE.Quaternion;
  restDistalQuat: THREE.Quaternion;
  currentReachWeight: number;
  currentStrikeWeight: number;
  targetDeltaX: number;
  targetDeltaZ: number;
  isTargetActive: boolean;
  isPhysicalStrike: boolean;
  strikeHoldUntilMs: number;
}

const FINGER_BONE_PREFIXES: Record<FingerId, { hand: 'left' | 'right'; names: [string, string, string] }> = {
  lp: { hand: 'left', names: ['Pinky_L_MCP', 'Pinky_L_PIP', 'Pinky_L_DIP'] },
  lr: { hand: 'left', names: ['Ring_L_MCP', 'Ring_L_PIP', 'Ring_L_DIP'] },
  lm: { hand: 'left', names: ['Middle_L_MCP', 'Middle_L_PIP', 'Middle_L_DIP'] },
  li: { hand: 'left', names: ['Index_L_MCP', 'Index_L_PIP', 'Index_L_DIP'] },
  lt: { hand: 'left', names: ['Thumb_L_CMC', 'Thumb_L_MCP', 'Thumb_L_IP'] },
  rt: { hand: 'right', names: ['Thumb_R_CMC', 'Thumb_R_MCP', 'Thumb_R_IP'] },
  ri: { hand: 'right', names: ['Index_R_MCP', 'Index_R_PIP', 'Index_R_DIP'] },
  rm: { hand: 'right', names: ['Middle_R_MCP', 'Middle_R_PIP', 'Middle_R_DIP'] },
  rr: { hand: 'right', names: ['Ring_R_MCP', 'Ring_R_PIP', 'Ring_R_DIP'] },
  rp: { hand: 'right', names: ['Pinky_R_MCP', 'Pinky_R_PIP', 'Pinky_R_DIP'] },
};

const ALL_FINGER_IDS: ReadonlyArray<FingerId> = [
  'lp',
  'lr',
  'lm',
  'li',
  'lt',
  'rt',
  'ri',
  'rm',
  'rr',
  'rp',
];

const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _restVec = new THREE.Vector3();

/**
 * Controls articulated left & right anatomical human hand armatures synchronized with
 * the 60-key keyboard controller. Preserves independent L-Thumb / R-Thumb articulation
 * (CUR-02 Alt A), neutral wrist alignment, and Ghost Glass vs Solid visibility modes.
 */
export class HandRigController {
  private readonly root: THREE.Group;
  private readonly fingerChains = new Map<FingerId, FingerBoneChain>();
  private readonly wristBones: Record<'left' | 'right', THREE.Bone | null> = {
    left: null,
    right: null,
  };
  private readonly wristRestPos: Record<'left' | 'right', THREE.Vector3> = {
    left: new THREE.Vector3(),
    right: new THREE.Vector3(),
  };
  private readonly wristOffset: Record<'left' | 'right', THREE.Vector3> = {
    left: new THREE.Vector3(),
    right: new THREE.Vector3(),
  };

  private readonly skinMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly nailMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly zoneMaterials = new Map<FingerId, THREE.MeshStandardMaterial>();
  private readonly disposableMaterials: THREE.Material[] = [];

  private visibilityMode: HandVisibilityMode = 'ghost';
  private reducedMotion = false;

  constructor(handsScene: THREE.Group, initialMode: HandVisibilityMode = 'ghost') {
    this.root = handsScene;
    this.visibilityMode = initialMode;
    this.indexRigAndMaterials();
    this.setVisibilityMode(initialMode);
  }

  private indexRigAndMaterials(): void {
    const bonesByName = new Map<string, THREE.Bone>();

    this.root.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        bonesByName.set(obj.name, obj as THREE.Bone);
      }

      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) {
        return;
      }

      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const clonedList: THREE.Material[] = matList.map((rawMat) => {
        const cloned =
          rawMat instanceof THREE.MeshStandardMaterial
            ? rawMat.clone()
            : new THREE.MeshStandardMaterial();
        this.disposableMaterials.push(cloned);

        const matName = rawMat?.name || obj.name;
        const fingerMatch = ALL_FINGER_IDS.find(
          (fid) => matName.includes(`_${fid}`) || obj.name.includes(`ZoneTip_${fid}`)
        );
        if (fingerMatch) {
          this.zoneMaterials.set(fingerMatch, cloned);
        } else if (/nail/i.test(matName) || /nail/i.test(obj.name)) {
          this.nailMaterials.push(cloned);
        } else {
          this.skinMaterials.push(cloned);
        }
        return cloned;
      });

      mesh.material = Array.isArray(mesh.material) ? clonedList : clonedList[0]!;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });

    this.wristBones.left = bonesByName.get('Wrist_L') ?? null;
    this.wristBones.right = bonesByName.get('Wrist_R') ?? null;
    if (this.wristBones.left) {
      this.wristRestPos.left.copy(this.wristBones.left.position);
    }
    if (this.wristBones.right) {
      this.wristRestPos.right.copy(this.wristBones.right.position);
    }

    for (const fid of ALL_FINGER_IDS) {
      const cfg = FINGER_BONE_PREFIXES[fid];
      const proximal = bonesByName.get(cfg.names[0]) ?? null;
      const middle = bonesByName.get(cfg.names[1]) ?? null;
      const distal = bonesByName.get(cfg.names[2]) ?? null;

      this.fingerChains.set(fid, {
        id: fid,
        hand: cfg.hand,
        proximal,
        middle,
        distal,
        restProximalQuat: proximal ? proximal.quaternion.clone() : new THREE.Quaternion(),
        restMiddleQuat: middle ? middle.quaternion.clone() : new THREE.Quaternion(),
        restDistalQuat: distal ? distal.quaternion.clone() : new THREE.Quaternion(),
        currentReachWeight: 0,
        currentStrikeWeight: 0,
        targetDeltaX: 0,
        targetDeltaZ: 0,
        isTargetActive: false,
        isPhysicalStrike: false,
        strikeHoldUntilMs: 0,
      });
    }
  }

  public getBoneNames(): string[] {
    const names: string[] = [];
    if (this.wristBones.left) names.push(this.wristBones.left.name);
    if (this.wristBones.right) names.push(this.wristBones.right.name);
    for (const chain of this.fingerChains.values()) {
      if (chain.proximal) names.push(chain.proximal.name);
      if (chain.middle) names.push(chain.middle.name);
      if (chain.distal) names.push(chain.distal.name);
    }
    return names;
  }

  public getVisibilityMode(): HandVisibilityMode {
    return this.visibilityMode;
  }

  public setVisibilityMode(mode: HandVisibilityMode): void {
    this.visibilityMode = mode;
    this.root.visible = mode !== 'hidden';
    if (mode === 'hidden') {
      return;
    }

    for (const mat of this.skinMaterials) {
      configureHandVisibilityMaterial(mat, mode, 'skin');
    }
    for (const mat of this.nailMaterials) {
      configureHandVisibilityMaterial(mat, mode, 'nail');
    }
    for (const [fid, mat] of this.zoneMaterials.entries()) {
      const chain = this.fingerChains.get(fid);
      const tokenHex = D2_FINGER_ZONE_TOKENS[FINGER_META[fid].zone].swatchHex;
      configureHandVisibilityMaterial(
        mat,
        mode,
        'zone-ring',
        tokenHex,
        Boolean(chain?.isTargetActive || chain?.isPhysicalStrike)
      );
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  /**
   * Computes exact anatomical reach vectors for each active finger relative to
   * its home-row anchor key (A S D F / J K L ; / L-Thumb / R-Thumb).
   */
  public setActiveFingerTargets(
    targets: ReadonlyArray<{ finger: FingerId; keyCode: string; thumbSide?: 'left' | 'right' }>,
    keyboard: KeyboardController | null
  ): void {
    const targetsByFinger = new Map<FingerId, { keyCode: string; thumbSide?: 'left' | 'right' }>();
    for (const t of targets) {
      targetsByFinger.set(t.finger, { keyCode: t.keyCode, thumbSide: t.thumbSide });
    }

    for (const [fid, chain] of this.fingerChains.entries()) {
      const target = targetsByFinger.get(fid);
      if (!target) {
        chain.isTargetActive = false;
        chain.targetDeltaX = 0;
        chain.targetDeltaZ = 0;
        continue;
      }

      chain.isTargetActive = true;
      const meta = FINGER_META[fid];
      const homeCode = meta.homeAnchorCode;
      const thumbSide =
        fid === 'lt' ? 'left' : fid === 'rt' ? 'right' : target.thumbSide;
      const targetPos = keyboard?.getKeyTargetPosition(target.keyCode, thumbSide);
      const homePos = keyboard?.getKeyTargetPosition(homeCode, thumbSide);

      if (targetPos && homePos) {
        // Normalize horizontal/forward reach delta in meters (roughly -0.05..+0.05)
        chain.targetDeltaX = THREE.MathUtils.clamp((targetPos.x - homePos.x) / 0.01905, -2.5, 2.5);
        chain.targetDeltaZ = THREE.MathUtils.clamp((targetPos.z - homePos.z) / 0.01905, -2.5, 2.5);
      } else {
        chain.targetDeltaX = 0;
        chain.targetDeltaZ = 0;
      }
    }

    this.refreshZoneHighlights();
  }

  public triggerFingerStrike(
    finger: FingerId,
    phase: 'down' | 'up',
    keyCode: string,
    keyboard: KeyboardController | null,
    nowMs = performance.now()
  ): void {
    const chain = this.fingerChains.get(finger);
    if (!chain) {
      return;
    }

    if (phase === 'down') {
      chain.isPhysicalStrike = true;
      chain.strikeHoldUntilMs = nowMs + 135;
      const meta = FINGER_META[finger];
      const thumbSide = finger === 'lt' ? 'left' : finger === 'rt' ? 'right' : undefined;
      const targetPos = keyboard?.getKeyTargetPosition(keyCode, thumbSide);
      const homePos = keyboard?.getKeyTargetPosition(meta.homeAnchorCode, thumbSide);
      if (targetPos && homePos) {
        chain.targetDeltaX = THREE.MathUtils.clamp((targetPos.x - homePos.x) / 0.01905, -2.5, 2.5);
        chain.targetDeltaZ = THREE.MathUtils.clamp((targetPos.z - homePos.z) / 0.01905, -2.5, 2.5);
      }
    } else {
      chain.isPhysicalStrike = false;
    }

    this.refreshZoneHighlights();
  }

  public resetToNeutralPose(): void {
    for (const chain of this.fingerChains.values()) {
      chain.isTargetActive = false;
      chain.isPhysicalStrike = false;
      chain.strikeHoldUntilMs = 0;
      chain.targetDeltaX = 0;
      chain.targetDeltaZ = 0;
      if (this.reducedMotion) {
        chain.currentReachWeight = 0;
        chain.currentStrikeWeight = 0;
        chain.proximal?.quaternion.copy(chain.restProximalQuat);
        chain.middle?.quaternion.copy(chain.restMiddleQuat);
        chain.distal?.quaternion.copy(chain.restDistalQuat);
      }
    }
    this.refreshZoneHighlights();
  }

  private refreshZoneHighlights(): void {
    if (this.visibilityMode === 'hidden') {
      return;
    }
    for (const [fid, mat] of this.zoneMaterials.entries()) {
      const chain = this.fingerChains.get(fid);
      const tokenHex = D2_FINGER_ZONE_TOKENS[FINGER_META[fid].zone].swatchHex;
      configureHandVisibilityMaterial(
        mat,
        this.visibilityMode,
        'zone-ring',
        tokenHex,
        Boolean(chain?.isTargetActive || chain?.isPhysicalStrike)
      );
    }
  }

  public update(dtSeconds: number, nowMs: number): boolean {
    if (this.visibilityMode === 'hidden') {
      return false;
    }

    let stillAnimating = false;
    const leftTargetOffset = new THREE.Vector3();
    const rightTargetOffset = new THREE.Vector3();

    for (const chain of this.fingerChains.values()) {
      const activeStrike = chain.isPhysicalStrike || nowMs < chain.strikeHoldUntilMs;
      const desiredReach = chain.isTargetActive || activeStrike ? 1.0 : 0.0;
      const desiredStrike = activeStrike ? 1.0 : 0.0;

      if (this.reducedMotion) {
        chain.currentReachWeight = desiredReach;
        chain.currentStrikeWeight = desiredStrike;
      } else {
        const reachDiff = desiredReach - chain.currentReachWeight;
        if (Math.abs(reachDiff) > 0.004) {
          chain.currentReachWeight += reachDiff * (1 - Math.exp(-20 * dtSeconds));
          stillAnimating = true;
        } else {
          chain.currentReachWeight = desiredReach;
        }

        const strikeDiff = desiredStrike - chain.currentStrikeWeight;
        if (Math.abs(strikeDiff) > 0.004) {
          const k = strikeDiff > 0 ? 46 : 24;
          chain.currentStrikeWeight += strikeDiff * (1 - Math.exp(-k * dtSeconds));
          stillAnimating = true;
        } else {
          chain.currentStrikeWeight = desiredStrike;
        }
      }

      if (nowMs < chain.strikeHoldUntilMs) {
        stillAnimating = true;
      }

      const w = chain.currentReachWeight;
      const s = chain.currentStrikeWeight;
      const dx = chain.targetDeltaX * w;
      const dz = chain.targetDeltaZ * w;

      // Subtle wrist translation toward far reaches without tilting ulnarly
      if (w > 0.01) {
        const palmShift = chain.hand === 'left' ? leftTargetOffset : rightTargetOffset;
        palmShift.x += dx * 0.0042;
        palmShift.z += dz * 0.0048;
      }

      this.applyChainPose(chain, dx, dz, w, s);
    }

    // Damp left & right wrists separately
    stillAnimating =
      this.updateWristTranslation('left', leftTargetOffset, dtSeconds) || stillAnimating;
    stillAnimating =
      this.updateWristTranslation('right', rightTargetOffset, dtSeconds) || stillAnimating;

    return stillAnimating;
  }

  private applyChainPose(
    chain: FingerBoneChain,
    dx: number,
    dz: number,
    reachWeight: number,
    strikeWeight: number
  ): void {
    const isThumb = chain.id === 'lt' || chain.id === 'rt';
    if (isThumb) {
      const thumbInwardSign = chain.id === 'lt' ? -1 : 1;
      const cmcPitch = -0.06 * reachWeight - 0.28 * strikeWeight;
      const cmcYaw = thumbInwardSign * (0.04 * reachWeight + dx * 0.03);
      const mcpFlex = -0.08 * reachWeight - 0.32 * strikeWeight;
      const ipFlex = -0.06 * reachWeight - 0.24 * strikeWeight;

      this.blendBoneEuler(chain.proximal, chain.restProximalQuat, cmcPitch, cmcYaw, 0);
      this.blendBoneEuler(chain.middle, chain.restMiddleQuat, mcpFlex, 0, 0);
      this.blendBoneEuler(chain.distal, chain.restDistalQuat, ipFlex, 0, 0);
      return;
    }

    // Top row has dz < 0 (fingers straighten forward), bottom row has dz > 0 (fingers tuck downward)
    const upperReach = Math.max(0, -dz);
    const lowerReach = Math.max(0, dz);
    const abductionYaw = THREE.MathUtils.clamp(-dx * 0.15, -0.35, 0.35);

    const mcpPitch =
      0.16 * upperReach -
      0.22 * lowerReach -
      0.24 * strikeWeight;
    const pipPitch =
      0.18 * upperReach -
      0.28 * lowerReach -
      0.22 * strikeWeight;
    const dipPitch =
      0.08 * upperReach -
      0.14 * lowerReach -
      0.14 * strikeWeight;

    this.blendBoneEuler(chain.proximal, chain.restProximalQuat, mcpPitch, abductionYaw, 0);
    this.blendBoneEuler(chain.middle, chain.restMiddleQuat, pipPitch, 0, 0);
    this.blendBoneEuler(chain.distal, chain.restDistalQuat, dipPitch, 0, 0);
  }

  private blendBoneEuler(
    bone: THREE.Bone | null,
    restQuat: THREE.Quaternion,
    rx: number,
    ry: number,
    rz: number
  ): void {
    if (!bone) return;
    _tmpEuler.set(rx, ry, rz, 'XYZ');
    _tmpQuat.setFromEuler(_tmpEuler);
    bone.quaternion.copy(restQuat).multiply(_tmpQuat);
  }

  private updateWristTranslation(
    hand: 'left' | 'right',
    targetDelta: THREE.Vector3,
    dtSeconds: number
  ): boolean {
    const bone = this.wristBones[hand];
    if (!bone) return false;

    const current = this.wristOffset[hand];
    targetDelta.x = THREE.MathUtils.clamp(targetDelta.x, -0.022, 0.022);
    targetDelta.z = THREE.MathUtils.clamp(targetDelta.z, -0.024, 0.024);

    if (this.reducedMotion) {
      current.copy(targetDelta);
      bone.position.copy(this.wristRestPos[hand]).add(current);
      return false;
    }

    const dist = current.distanceTo(targetDelta);
    if (dist > 0.0002) {
      current.lerp(targetDelta, 1 - Math.exp(-22 * dtSeconds));
      bone.position.copy(this.wristRestPos[hand]).add(current);
      return true;
    }

    current.copy(targetDelta);
    _restVec.copy(this.wristRestPos[hand]).add(current);
    bone.position.copy(_restVec);
    return false;
  }

  public dispose(): void {
    for (const mat of this.disposableMaterials) {
      mat.dispose();
    }
    this.disposableMaterials.length = 0;
    this.zoneMaterials.clear();
    this.fingerChains.clear();
  }
}
