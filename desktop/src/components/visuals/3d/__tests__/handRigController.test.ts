import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COMPACT_60_KEY_ROWS } from '../../fingerPalette';
import { HandRigController } from '../hands/HandRigController';
import { KeyboardController } from '../keyboard/KeyboardController';

function buildSyntheticHandsScene(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Hands_Root';

  for (const side of ['L', 'R'] as const) {
    const prefix = side === 'L' ? 'l' : 'r';
    const wrist = new THREE.Bone();
    wrist.name = `Wrist_${side}`;
    root.add(wrist);

    const fingerConfigs: Array<[string, [string, string, string]]> = [
      [`${prefix}p`, [`Pinky_${side}_MCP`, `Pinky_${side}_PIP`, `Pinky_${side}_DIP`]],
      [`${prefix}r`, [`Ring_${side}_MCP`, `Ring_${side}_PIP`, `Ring_${side}_DIP`]],
      [`${prefix}m`, [`Middle_${side}_MCP`, `Middle_${side}_PIP`, `Middle_${side}_DIP`]],
      [`${prefix}i`, [`Index_${side}_MCP`, `Index_${side}_PIP`, `Index_${side}_DIP`]],
      [`${prefix}t`, [`Thumb_${side}_CMC`, `Thumb_${side}_MCP`, `Thumb_${side}_IP`]],
    ];

    const materials: THREE.MeshStandardMaterial[] = [
      new THREE.MeshStandardMaterial({ name: 'Mat_Hand_Skin' }),
      new THREE.MeshStandardMaterial({ name: 'Mat_Hand_Nail' }),
    ];

    for (const [fid, [b1Name, b2Name, b3Name]] of fingerConfigs) {
      const b1 = new THREE.Bone();
      b1.name = b1Name;
      const b2 = new THREE.Bone();
      b2.name = b2Name;
      const b3 = new THREE.Bone();
      b3.name = b3Name;
      wrist.add(b1);
      b1.add(b2);
      b2.add(b3);

      materials.push(new THREE.MeshStandardMaterial({ name: `Mat_ZoneRing_${fid}` }));
    }

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), materials);
    mesh.name = `Mesh_Hand_${side}`;
    root.add(mesh);
  }

  return root;
}

function buildMinimalKeyboard(): THREE.Group {
  const root = new THREE.Group();
  for (const row of COMPACT_60_KEY_ROWS) {
    let x = -7.5 * 0.01905;
    for (const spec of row) {
      const cx = x + (spec.widthU * 0.01905) / 2;
      x += spec.widthU * 0.01905;
      const node = new THREE.Group();
      node.name = spec.id;
      node.position.set(cx, 0.008, 0);
      node.add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.005, 0.01), new THREE.MeshStandardMaterial()));
      root.add(node);
    }
  }
  return root;
}

describe('HandRigController (Anatomical Articulation & CUR-02 L/R Thumb Separation)', () => {
  it('indexes all 32 anatomical left/right bones and separates Ghost Glass vs Solid vs Hidden visibility', () => {
    const hands = buildSyntheticHandsScene();
    const controller = new HandRigController(hands, 'ghost');

    const boneNames = controller.getBoneNames();
    expect(boneNames).toHaveLength(32);
    expect(boneNames).toContain('Wrist_L');
    expect(boneNames).toContain('Wrist_R');
    expect(boneNames).toContain('Thumb_L_CMC');
    expect(boneNames).toContain('Thumb_R_CMC');

    const handLMesh = hands.getObjectByName('Mesh_Hand_L') as THREE.Mesh;
    const skinMat = (handLMesh.material as THREE.MeshStandardMaterial[])[0]!;
    expect(skinMat.transparent).toBe(true);
    expect(skinMat.depthWrite).toBe(false);

    controller.setVisibilityMode('solid');
    expect(skinMat.transparent).toBe(false);
    expect(skinMat.depthWrite).toBe(true);
    expect(hands.visible).toBe(true);

    controller.setVisibilityMode('hidden');
    expect(hands.visible).toBe(false);

    controller.dispose();
  });

  it('articulates Left Thumb and Right Thumb independently under CUR-02 Alt A and coordinates Shift chords', () => {
    const hands = buildSyntheticHandsScene();
    const kbScene = buildMinimalKeyboard();
    const keyboard = new KeyboardController(kbScene, 'dark');
    const handRig = new HandRigController(hands, 'solid');

    const thumbL = hands.getObjectByName('Thumb_L_CMC') as THREE.Bone;
    const thumbR = hands.getObjectByName('Thumb_R_CMC') as THREE.Bone;
    const restQuatL = thumbL.quaternion.clone();
    const restQuatR = thumbR.quaternion.clone();

    // Activate strictly Left Thumb (lt)
    handRig.setActiveFingerTargets([{ finger: 'lt', keyCode: 'Space', thumbSide: 'left' }], keyboard);
    handRig.triggerFingerStrike('lt', 'down', 'Space', keyboard, 100);
    for (let i = 0; i < 6; i++) {
      handRig.update(0.03, 100 + i * 30);
    }

    expect(thumbL.quaternion.angleTo(restQuatL)).toBeGreaterThan(0.05);
    expect(thumbR.quaternion.angleTo(restQuatR)).toBeLessThan(0.001);

    // Now test bilateral opposite-hand Shift chord (ShiftRight rp + KeyE lm)
    const leftMid = hands.getObjectByName('Middle_L_MCP') as THREE.Bone;
    const rightPinky = hands.getObjectByName('Pinky_R_MCP') as THREE.Bone;
    const midRest = leftMid.quaternion.clone();
    const pinkyRest = rightPinky.quaternion.clone();

    handRig.setActiveFingerTargets(
      [
        { finger: 'lm', keyCode: 'KeyE' },
        { finger: 'rp', keyCode: 'ShiftRight' },
      ],
      keyboard
    );
    for (let i = 0; i < 6; i++) {
      handRig.update(0.03, 400 + i * 30);
    }

    expect(leftMid.quaternion.angleTo(midRest)).toBeGreaterThan(0.02);
    expect(rightPinky.quaternion.angleTo(pinkyRest)).toBeGreaterThan(0.02);

    handRig.dispose();
    keyboard.dispose();
  });
});
