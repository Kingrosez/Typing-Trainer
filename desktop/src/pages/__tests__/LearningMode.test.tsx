import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LearningMode } from '../LearningMode';

describe('LearningMode 3D Lesson Visuals', () => {
  it('renders interactive ergonomic stage with 3D pastel keyboard, anatomical hands, and posture inset', () => {
    render(<LearningMode />);

    expect(screen.getByTestId('learning-visual-stage')).toBeInTheDocument();
    expect(screen.getByTestId('virtual-keyboard')).toBeInTheDocument();
    expect(screen.getByTestId('anatomical-hand-guide')).toBeInTheDocument();
    expect(screen.getByTestId('posture-side-profile-inset')).toBeInTheDocument();

    // Default focal key is 'f' -> Left Index
    expect(screen.getByTestId('keycap-KeyF')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('hand-finger-li')).toHaveAttribute('data-highlighted', 'true');
  });

  it('updates keyboard reach vectors and opposite-hand Shift chords across curriculum modules', () => {
    render(<LearningMode />);

    // Switch to Module 2 (Top Row Extensions -> default E)
    fireEvent.click(screen.getByTestId('preview-module-button-module-2'));
    expect(screen.getByTestId('keycap-KeyE')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('reach-trajectory-arc')).toBeInTheDocument();
    expect(screen.getByTestId('hand-finger-lm')).toHaveAttribute('data-highlighted', 'true');

    // Switch to Module 4 and inspect shifted target 'A' (Right Pinky Shift + Left Pinky A)
    fireEvent.click(screen.getByTestId('preview-module-button-module-4'));
    fireEvent.click(screen.getByTestId('preview-key-A'));
    expect(screen.getByTestId('keycap-KeyA')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('keycap-ShiftRight')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('hand-finger-lp')).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('hand-finger-rp')).toHaveAttribute('data-highlighted', 'true');

    // Switch to All Module Keys mode
    fireEvent.click(screen.getByTestId('preview-all-module-keys'));
    expect(screen.getByTestId('keycap-Digit1')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('keycap-Digit0')).toHaveAttribute('data-active', 'true');

    // Verify independent CUR-02 Alt A L-Thumb and R-Thumb demonstrations
    fireEvent.click(screen.getByTestId('preview-key-lt'));
    expect(screen.getByTestId('hand-finger-lt')).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('hand-finger-rt')).toHaveAttribute('data-highlighted', 'false');

    fireEvent.click(screen.getByTestId('preview-key-rt'));
    expect(screen.getByTestId('hand-finger-rt')).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('hand-finger-lt')).toHaveAttribute('data-highlighted', 'false');
  });
});
