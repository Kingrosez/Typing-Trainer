import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Achievements } from '../Achievements';
import { DeveloperMode } from '../DeveloperMode';
import { TypingGames } from '../TypingGames';
import { SkillDrills } from '../SkillDrills';
import { Analytics } from '../Analytics';

describe('Supporting Pages 3D Visual Asset Integration', () => {
  it('renders Achievements with metallic 3D tier trophies', () => {
    render(<Achievements />);
    expect(screen.getByTestId('achievement-card-bronze')).toBeInTheDocument();
    expect(screen.getByTestId('achievement-card-platinum')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Speed Demon \(Gold tier\)/i })).toBeInTheDocument();
  });

  it('renders DeveloperMode with 3D isometric language prisms', () => {
    render(<DeveloperMode />);
    expect(screen.getByTestId('dev-track-java')).toBeInTheDocument();
    expect(screen.getByTestId('dev-track-typescript')).toBeInTheDocument();
    expect(screen.getByTestId('dev-track-rust')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /TypeScript 3D track emblem/i })).toBeInTheDocument();
  });

  it('renders TypingGames and SkillDrills with 3D arcade and drill emblems', () => {
    render(
      <>
        <TypingGames />
        <SkillDrills />
      </>
    );
    expect(screen.getByTestId('game-card-game-meteor')).toBeInTheDocument();
    expect(screen.getByTestId('game-card-game-ghost')).toBeInTheDocument();
    expect(screen.getByTestId('drill-card-drill-pinky')).toBeInTheDocument();
    expect(screen.getByTestId('skill-drills-adaptive-banner')).toBeInTheDocument();
    expect(screen.getByTestId('btn-launch-weak-key-drill')).toBeInTheDocument();
  });

  it('renders Analytics with 3D telemetry prism emblem', () => {
    render(<Analytics />);
    expect(screen.getByRole('img', { name: /Performance Analytics Telemetry Prism/i })).toBeInTheDocument();
  });
});
