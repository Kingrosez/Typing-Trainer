import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { typingVisualBridge } from '../adapters/typingVisualBridge';
import * as capabilitiesModule from '../runtime/capabilities';
import { VisualStage3D } from '../components/VisualStage3D';

describe('VisualStage3D Integration & Fallback Contracts', () => {
  it('engages automatic 2D SVG fallback in non-WebGL environments while preserving CUR-02 and F2 controls', () => {
    const onCollapse = vi.fn();
    render(
      <VisualStage3D
        activeChar="E"
        defaultHandMode="ghost"
        onToggleCollapse={onCollapse}
      />
    );

    expect(screen.getByTestId('visual-stage-fallback-wrapper')).toHaveAttribute('data-renderer', 'svg2d');
    expect(screen.getByTestId('virtual-keyboard')).toBeInTheDocument();
    expect(screen.getByTestId('keycap-KeyE')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('keycap-ShiftRight')).toHaveAttribute('data-active', 'true');

    fireEvent.click(screen.getByTestId('collapse-keyboard-button'));
    expect(onCollapse).toHaveBeenCalledTimes(1);
  });

  it('cycles Ghost Glass -> Solid Anatomical -> Hidden hand visibility on explicit visible control when WebGL2 active', () => {
    const capSpy = vi.spyOn(capabilitiesModule, 'detectWebGL2Capabilities').mockReturnValue({
      supported: true,
      isSoftwareRenderer: false,
      vendor: 'AMD',
      renderer: 'ANGLE (AMD Radeon)',
      maxTextureSize: 16384,
      maxVertexUniformVectors: 4096,
    });

    try {
      render(
        <VisualStage3D
          activeChar=" "
          preferredThumb="lt"
          defaultHandMode="ghost"
          showCameraControls
        />
      );

      const stage = screen.getByTestId('virtual-keyboard');
      expect(stage).toHaveAttribute('data-renderer', 'webgl3d');
      expect(stage).toHaveAttribute('data-hand-visibility', 'ghost');
      expect(stage).toHaveAttribute('data-active-key', 'Space');
      expect(stage).toHaveAttribute('data-active-fingers', 'lt');
      expect(screen.getByTestId('keyboard-finger-cue')).toHaveTextContent('L-Thumb: Space');

      const handBtn = screen.getByTestId('toggle-hand-guide-button');
      fireEvent.click(handBtn);
      expect(stage).toHaveAttribute('data-hand-visibility', 'solid');

      fireEvent.click(handBtn);
      expect(stage).toHaveAttribute('data-hand-visibility', 'hidden');

      fireEvent.click(handBtn);
      expect(stage).toHaveAttribute('data-hand-visibility', 'ghost');

      // Explicit switch to 2D view cleanly falls back and restores 3D cleanly
      fireEvent.click(screen.getByTestId('switch-to-2d-button'));
      expect(screen.getByTestId('visual-stage-fallback-wrapper')).toHaveAttribute('data-renderer', 'svg2d');
      fireEvent.click(screen.getByTestId('switch-to-3d-button'));
      expect(screen.getByTestId('virtual-keyboard')).toHaveAttribute('data-renderer', 'webgl3d');

      typingVisualBridge.reset();
    } finally {
      capSpy.mockRestore();
    }
  });
});
