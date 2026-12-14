import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  COMPACT_60_KEY_ROWS,
  D2_FINGER_ZONE_TOKENS,
  resolveKeyTarget,
  resolveMultiKeyTargets,
  PastelMechanicalKeyboard,
  AnatomicalHandGuide,
  Stylized3DEmblem,
  VisualAssetBoundary,
} from '../index';

describe('3D Visual Asset Primitives (Finger Palette, Keyboard, Anatomical Hands, Emblems)', () => {
  it('enforces CUR-03 Bundle 1 60-key compact geometry and unique physical modifier IDs', () => {
    const allKeys = COMPACT_60_KEY_ROWS.flat();
    expect(allKeys).toHaveLength(60);

    // Every row sums cleanly to 15.0u
    for (const row of COMPACT_60_KEY_ROWS) {
      const totalWidth = row.reduce((acc, k) => acc + k.widthU, 0);
      expect(totalWidth).toBeCloseTo(15.0, 5);
    }

    // Row 1 Col 1 is Escape
    expect(COMPACT_60_KEY_ROWS[0]?.[0]?.id).toBe('Escape');

    // Unique physical modifier IDs and firmware Fn non-interactive
    const ids = new Set(allKeys.map((k) => k.id));
    expect(ids.size).toBe(60);
    for (const modId of [
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'ControlRight',
      'AltLeft',
      'AltRight',
    ]) {
      expect(ids.has(modId)).toBe(true);
    }

    const fnKey = allKeys.find((k) => k.id === 'Fn');
    expect(fnKey?.interactive).toBe(false);
  });

  it('uses canonical D2 five-color finger palette tokens', () => {
    expect(D2_FINGER_ZONE_TOKENS.index.swatchHex).toBe('#A7F3D0');
    expect(D2_FINGER_ZONE_TOKENS.middle.swatchHex).toBe('#FEF08A');
    expect(D2_FINGER_ZONE_TOKENS.ring.swatchHex).toBe('#FECDD3');
    expect(D2_FINGER_ZONE_TOKENS.pinky.swatchHex).toBe('#C4B5FD');
    expect(D2_FINGER_ZONE_TOKENS.thumb.swatchHex).toBe('#E2E8F0');
  });

  it('resolves shifted uppercase letters and symbols with opposite-hand Shift chords', () => {
    const upperE = resolveKeyTarget('E');
    expect(upperE?.primaryKeyId).toBe('KeyE');
    expect(upperE?.primaryFinger).toBe('lm');
    expect(upperE?.modifierKeyId).toBe('ShiftRight');
    expect(upperE?.modifierFinger).toBe('rp');

    const upperI = resolveKeyTarget('I');
    expect(upperI?.primaryKeyId).toBe('KeyI');
    expect(upperI?.primaryFinger).toBe('rm');
    expect(upperI?.modifierKeyId).toBe('ShiftLeft');
    expect(upperI?.modifierFinger).toBe('lp');

    const question = resolveKeyTarget('?');
    expect(question?.primaryKeyId).toBe('Slash');
    expect(question?.modifierKeyId).toBe('ShiftLeft');

    const bang = resolveKeyTarget('!');
    expect(bang?.primaryKeyId).toBe('Digit1');
    expect(bang?.modifierKeyId).toBe('ShiftRight');
  });

  it('renders PastelMechanicalKeyboard with homing bumps, reach arc, and non-color cue', () => {
    const onToggleHandGuide = vi.fn();
    render(
      <PastelMechanicalKeyboard
        activeChar="E"
        showHandGuide={false}
        onToggleHandGuide={onToggleHandGuide}
      />
    );

    expect(screen.getByTestId('virtual-keyboard')).toBeInTheDocument();
    expect(screen.getByTestId('homing-bump-KeyF')).toBeInTheDocument();
    expect(screen.getByTestId('homing-bump-KeyJ')).toBeInTheDocument();
    expect(screen.getByTestId('keycap-KeyE')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('keycap-ShiftRight')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('reach-trajectory-arc')).toBeInTheDocument();
    expect(screen.getByTestId('keyboard-finger-cue')).toHaveTextContent(/L-Mid \(E\) \+ R-Pinky \(Shift\)/i);
    expect(screen.getByTestId('keyboard-finger-legend')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('toggle-hand-guide-button'));
    expect(onToggleHandGuide).toHaveBeenCalledTimes(1);
  });

  it('renders AnatomicalHandGuide with realistic left/right hands, active digits, and posture inset', () => {
    const multi = resolveMultiKeyTargets(['Shift', 'A', 'J']);
    expect(multi.highlightedKeyIds.has('ShiftLeft')).toBe(true);
    expect(multi.highlightedKeyIds.has('ShiftRight')).toBe(true);
    expect(multi.highlightedKeyIds.has('KeyA')).toBe(true);
    expect(multi.highlightedKeyIds.has('KeyJ')).toBe(true);

    render(<AnatomicalHandGuide targetKeys={['f', 'j']} showPostureInset />);

    expect(screen.getByTestId('anatomical-hand-guide')).toBeInTheDocument();
    expect(screen.getByTestId('left-anatomical-hand')).toBeInTheDocument();
    expect(screen.getByTestId('right-anatomical-hand')).toBeInTheDocument();
    expect(screen.getByTestId('hand-finger-li')).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('hand-finger-ri')).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('hand-finger-lp')).toHaveAttribute('data-highlighted', 'false');
    expect(screen.getByTestId('posture-side-profile-inset')).toBeInTheDocument();
  });

  it('renders stylized 3D emblems across variants and recovers cleanly on VisualAssetBoundary error', () => {
    const { container } = render(
      <div>
        <Stylized3DEmblem variant="keyboard-hero" size={56} label="3D Keyboard Hero" />
        <Stylized3DEmblem variant="keycap-3d" keycapLegend="F" fingerZone="index" label="Index Anchor F" />
        <Stylized3DEmblem variant="trophy-gold" unlocked label="Gold Trophy" />
        <Stylized3DEmblem variant="dev-ts" label="TypeScript Cube" />
      </div>
    );

    expect(screen.getByRole('img', { name: '3D Keyboard Hero' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Gold Trophy' })).toBeInTheDocument();
    expect(container.querySelectorAll('svg').length).toBe(4);

    // Verify graceful fallback when a child component throws
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const BrokenVisual: React.FC = () => {
      throw new Error('Synthetic WebGL/SVG failure');
    };

    render(
      <VisualAssetBoundary assetName="3D Trophy" fallbackLabel="Trophy badge unavailable">
        <BrokenVisual />
      </VisualAssetBoundary>
    );

    expect(screen.getByTestId('visual-asset-fallback')).toHaveTextContent('Trophy badge unavailable');
    consoleSpy.mockRestore();
  });
});
