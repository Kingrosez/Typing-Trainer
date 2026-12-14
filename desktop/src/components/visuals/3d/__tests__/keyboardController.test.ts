import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COMPACT_60_KEY_ROWS } from '../../fingerPalette';
import { KeyboardController } from '../keyboard/KeyboardController';

function buildSyntheticKeyboardScene(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Keyboard_Root';

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.015, 0.11),
    new THREE.MeshStandardMaterial({ name: 'Mat_Chassis' })
  );
  chassis.name = 'KB_Chassis';
  root.add(chassis);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.285, 0.002, 0.095),
    new THREE.MeshStandardMaterial({ name: 'Mat_Plate' })
  );
  plate.name = 'KB_Plate';
  root.add(plate);

  const deck = new THREE.Group();
  deck.name = 'KB_Deck';
  root.add(deck);

  COMPACT_60_KEY_ROWS.forEach((row, rIdx) => {
    let cursorX = -7.5 * 0.01905;
    const z = (rIdx - 2) * 0.01905;
    for (const spec of row) {
      const w = spec.widthU * 0.01905;
      const cx = cursorX + w * 0.5;
      cursorX += w;

      const keyNode = new THREE.Group();
      keyNode.name = spec.id;
      keyNode.position.set(cx, 0.008, z);

      const capMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.001, 0.008, 0.017),
        new THREE.MeshStandardMaterial({ name: `Mat_${spec.finger}` })
      );
      capMesh.name = `Body_${spec.id}`;
      keyNode.add(capMesh);

      const legendMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.01, 0.01),
        new THREE.MeshStandardMaterial({ name: 'Mat_KeyLegendAtlas' })
      );
      legendMesh.name = `Legend_${spec.id}`;
      keyNode.add(legendMesh);

      if (spec.id === 'KeyF' || spec.id === 'KeyJ') {
        const ridge = new THREE.Mesh(
          new THREE.BoxGeometry(0.007, 0.001, 0.001),
          new THREE.MeshStandardMaterial({ name: 'Mat_HomingRidge' })
        );
        ridge.name = `HomingBar_${spec.id}`;
        keyNode.add(ridge);
      }

      deck.add(keyNode);

      const target = new THREE.Object3D();
      target.name = `KB_Target_${spec.id}`;
      target.position.set(cx, 0.013, z);
      deck.add(target);

      if (spec.id === 'Space') {
        const leftThumbTarget = new THREE.Object3D();
        leftThumbTarget.name = 'KB_Target_SpaceLeft';
        leftThumbTarget.position.set(cx - 0.028, 0.013, z);
        deck.add(leftThumbTarget);

        const rightThumbTarget = new THREE.Object3D();
        rightThumbTarget.name = 'KB_Target_SpaceRight';
        rightThumbTarget.position.set(cx + 0.028, 0.013, z);
        deck.add(rightThumbTarget);
      }
    }
  });

  return root;
}

describe('KeyboardController (3D 60-Key Bundle 1 Mesh Mapping & Actuation)', () => {
  it('indexes all 60 approved CUR-03 Bundle 1 keys by KeyboardEvent.code and separates Space L/R sockets', () => {
    const scene = buildSyntheticKeyboardScene();
    const controller = new KeyboardController(scene, 'dark');

    expect(controller.getIndexedKeyCount()).toBe(60);
    expect(controller.hasKeyNode('Escape')).toBe(true);
    expect(controller.hasKeyNode('ShiftLeft')).toBe(true);
    expect(controller.hasKeyNode('ShiftRight')).toBe(true);
    expect(controller.hasKeyNode('Space')).toBe(true);
    expect(controller.hasKeyNode('ControlRight')).toBe(true);

    const spaceLeft = controller.getKeyTargetPosition('Space', 'left');
    const spaceRight = controller.getKeyTargetPosition('Space', 'right');
    expect(spaceLeft).not.toBeNull();
    expect(spaceRight).not.toBeNull();
    expect(spaceLeft!.x).toBeLessThan(spaceRight!.x);

    controller.dispose();
  });

  it('animates key depression/release along vertical switch travel and flashes coral red on error', () => {
    const scene = buildSyntheticKeyboardScene();
    const controller = new KeyboardController(scene, 'dark');
    const keyENode = controller.getKeyNode('KeyE')!;
    const restY = keyENode.position.y;

    controller.setTargetHighlight('E');
    controller.triggerPhysicalKey('KeyE', 'down', 'incorrect', 100);
    controller.update(0.05, 130);

    expect(keyENode.position.y).toBeLessThan(restY - 0.001);

    const capMesh = keyENode.getObjectByName('Body_KeyE') as THREE.Mesh;
    const bodyMat = capMesh.material as THREE.MeshStandardMaterial;
    expect(bodyMat.emissive.getHexString()).toBe('ef4444');

    controller.triggerPhysicalKey('KeyE', 'up', 'neutral', 350);
    for (let i = 0; i < 20; i++) {
      controller.update(0.03, 350 + (i + 1) * 30);
    }
    expect(keyENode.position.y).toBeCloseTo(restY, 4);

    // Theme switches cleanly between Dark (Midnight Slate) and Light (Daylight Studio) legends
    const legendMesh = keyENode.getObjectByName('Legend_KeyE') as THREE.Mesh;
    const legendMat = legendMesh.material as THREE.MeshStandardMaterial;
    controller.setTargetHighlight('f'); // unhighlight KeyE
    controller.applyTheme('light');
    expect(legendMat.color.getHexString()).toBe('0f172a');
    controller.applyTheme('dark');
    expect(legendMat.color.getHexString()).toBe('f1f5f9');

    // Firmware Fn remains non-interactive
    const fnNode = controller.getKeyNode('Fn')!;
    const fnRestY = fnNode.position.y;
    controller.triggerPhysicalKey('Fn', 'down', 'neutral', 1000);
    controller.update(0.05, 1020);
    expect(fnNode.position.y).toBe(fnRestY);

    controller.dispose();
  });
});
