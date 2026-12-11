import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { typingVisualBridge } from '../adapters/typingVisualBridge';
import { detectWebGL2Capabilities, shouldUseHardware3D } from '../runtime/capabilities';
import { disposeObject3DResources } from '../runtime/glbLoader';
import { resolveKeyTarget } from '../../fingerPalette';

describe('3D Runtime Bridge, Capability Guard, GPU Cleanup, and CUR-02 Thumb Resolution', () => {
  it('delivers physical keystroke events synchronously without retaining stale listeners after unsubscribe', () => {
    typingVisualBridge.reset();
    const received: string[] = [];
    const unsubscribe = typingVisualBridge.subscribe((cmd) => {
      received.push(`${cmd.code}:${cmd.phase}:${cmd.outcome}`);
    });

    expect(typingVisualBridge.getListenerCount()).toBeGreaterThan(0);
    typingVisualBridge.emit({
      code: 'KeyF',
      phase: 'down',
      outcome: 'correct',
      timestampMs: 12.5,
    });
    typingVisualBridge.emit({
      code: 'KeyF',
      phase: 'up',
      outcome: 'neutral',
      timestampMs: 42.5,
    });

    expect(received).toEqual(['KeyF:down:correct', 'KeyF:up:neutral']);
    unsubscribe();
    expect(typingVisualBridge.getListenerCount()).toBe(0);
  });

  it('rejects software renderers in auto mode and supports 2D fallback safely in jsdom', () => {
    const jsdomReport = detectWebGL2Capabilities();
    expect(jsdomReport.supported).toBe(false);
    expect(shouldUseHardware3D(jsdomReport, 'auto')).toBe(false);

    const swiftShaderReport = {
      supported: true,
      isSoftwareRenderer: true,
      vendor: 'Google Inc.',
      renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
      maxTextureSize: 8192,
      maxVertexUniformVectors: 1024,
    };
    expect(shouldUseHardware3D(swiftShaderReport, 'auto')).toBe(false);
    expect(shouldUseHardware3D(swiftShaderReport, '3d')).toBe(true);

    const hardwareReport = {
      supported: true,
      isSoftwareRenderer: false,
      vendor: 'Google Inc. (AMD)',
      renderer: 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)',
      maxTextureSize: 16384,
      maxVertexUniformVectors: 4096,
    };
    expect(shouldUseHardware3D(hardwareReport, 'auto')).toBe(true);
    expect(shouldUseHardware3D(hardwareReport, '2d')).toBe(false);
  });

  it('disposes all WebGL geometries, materials, and textures across traversed Object3D trees', () => {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);

    const geoSpy = vi.spyOn(geo, 'dispose');
    const matSpy = vi.spyOn(mat, 'dispose');
    const texSpy = vi.spyOn(tex, 'dispose');

    disposeObject3DResources(group);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(texSpy).toHaveBeenCalledTimes(1);
  });

  it('resolves lateralized L-Thumb and R-Thumb targets cleanly under CUR-02 Alt A', () => {
    const leftThumb = resolveKeyTarget('lt');
    expect(leftThumb?.primaryFinger).toBe('lt');
    expect(leftThumb?.badgeText).toBe('L-Thumb');
    expect(leftThumb?.spaceThumbSide).toBe('left');

    const rightThumb = resolveKeyTarget('rt');
    expect(rightThumb?.primaryFinger).toBe('rt');
    expect(rightThumb?.badgeText).toBe('R-Thumb');
    expect(rightThumb?.spaceThumbSide).toBe('right');

    const afterLeftChar = resolveKeyTarget(' ', { previousChar: 'f' });
    expect(afterLeftChar?.primaryFinger).toBe('rt');

    const afterRightChar = resolveKeyTarget(' ', { previousChar: 'j' });
    expect(afterRightChar?.primaryFinger).toBe('lt');
  });
});
