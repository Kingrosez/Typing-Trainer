import React from 'react';
import {
  VisualStage3D,
  type CameraPreset,
  type HandVisibilityMode,
} from '../../../components/visuals/3d';

export interface VirtualKeyboardProps {
  activeChar?: string;
  previousChar?: string;
  preferredThumb?: 'lt' | 'rt';
  highlightedKeys?: ReadonlyArray<string>;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  showHandGuide?: boolean;
  onToggleHandGuide?: () => void;
  showPostureInset?: boolean;
  handDockMode?: 'below' | 'beside';
  defaultHandMode?: HandVisibilityMode;
  defaultCameraPreset?: CameraPreset;
  showCameraControls?: boolean;
  isPaused?: boolean;
  className?: string;
}

/**
 * VirtualKeyboard adapter delegating to the Three.js 3D Mechanical Keyboard +
 * Rigged Anatomical Hand stage with automatic D2 2D SVG/CSS fallback while preserving
 * existing SCR-202 props and test contracts.
 */
export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  activeChar,
  previousChar,
  preferredThumb,
  highlightedKeys,
  isCollapsed = false,
  onToggleCollapse,
  showHandGuide,
  onToggleHandGuide,
  showPostureInset = false,
  defaultHandMode = 'ghost',
  defaultCameraPreset = 'arena-ergonomic',
  showCameraControls = false,
  isPaused = false,
  className = '',
}) => {
  return (
    <VisualStage3D
      activeChar={activeChar}
      previousChar={previousChar}
      preferredThumb={preferredThumb}
      highlightedKeys={highlightedKeys}
      isCollapsed={isCollapsed}
      onToggleCollapse={onToggleCollapse}
      showHandGuide={showHandGuide}
      onToggleHandGuide={onToggleHandGuide}
      showPostureInsetFallback={showPostureInset}
      defaultHandMode={defaultHandMode}
      defaultCameraPreset={defaultCameraPreset}
      showCameraControls={showCameraControls}
      isPaused={isPaused}
      className={className}
    />
  );
};

export default VirtualKeyboard;
