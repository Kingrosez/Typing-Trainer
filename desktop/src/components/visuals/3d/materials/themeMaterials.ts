import * as THREE from 'three';
import type { FingerZone } from '../../fingerPalette';
import type { HandVisibilityMode } from '../types';

export type VisualThemeMode = 'dark' | 'light';

export interface ZoneMaterialColors {
  baseColor: string;
  emissiveRest: string;
  activePrimaryColor: string;
  activeModifierColor: string;
  errorColor: string;
}

/**
 * Canonical D2 5-color material mapping (Midnight Slate & Daylight Studio).
 * Preserves the exact swatch values mandated by PO-253-02-D04:
 * Mint (#A7F3D0), Cream (#FEF08A), Rose (#FECDD3), Lavender (#C4B5FD), Slate (#E2E8F0).
 */
const DARK_THEME_ZONE_HEX: Record<FingerZone, ZoneMaterialColors> = {
  pinky: {
    baseColor: '#8B79C9', // Soft pastel Lavender tuned against Midnight Slate
    emissiveRest: '#C4B5FD',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0EA5E9',
    errorColor: '#EF4444',
  },
  ring: {
    baseColor: '#D48FA0', // Soft pastel Rose tuned against Midnight Slate
    emissiveRest: '#FECDD3',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0EA5E9',
    errorColor: '#EF4444',
  },
  middle: {
    baseColor: '#CFC067', // Soft pastel Cream tuned against Midnight Slate
    emissiveRest: '#FEF08A',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0EA5E9',
    errorColor: '#EF4444',
  },
  index: {
    baseColor: '#6DC6A3', // Soft pastel Mint tuned against Midnight Slate
    emissiveRest: '#A7F3D0',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0EA5E9',
    errorColor: '#EF4444',
  },
  thumb: {
    baseColor: '#9AA8BC', // Muted Slate
    emissiveRest: '#E2E8F0',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0EA5E9',
    errorColor: '#EF4444',
  },
};

const LIGHT_THEME_ZONE_HEX: Record<FingerZone, ZoneMaterialColors> = {
  pinky: {
    baseColor: '#C4B5FD',
    emissiveRest: '#C4B5FD',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0284C7',
    errorColor: '#DC2626',
  },
  ring: {
    baseColor: '#FECDD3',
    emissiveRest: '#FECDD3',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0284C7',
    errorColor: '#DC2626',
  },
  middle: {
    baseColor: '#FEF08A',
    emissiveRest: '#FEF08A',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0284C7',
    errorColor: '#DC2626',
  },
  index: {
    baseColor: '#A7F3D0',
    emissiveRest: '#A7F3D0',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0284C7',
    errorColor: '#DC2626',
  },
  thumb: {
    baseColor: '#E2E8F0',
    emissiveRest: '#E2E8F0',
    activePrimaryColor: '#2563EB',
    activeModifierColor: '#0284C7',
    errorColor: '#DC2626',
  },
};

export const CHASSIS_PALETTE = {
  dark: {
    chassis: '#182238',
    plate: '#0B1120',
    sceneBg: '#0E1525',
    homingRidge: '#60A5FA',
  },
  light: {
    chassis: '#DCE4F0',
    plate: '#CBD5E1',
    sceneBg: '#EEF3F9',
    homingRidge: '#2563EB',
  },
} as const;

export const D2_CANONICAL_SWATCHES: Record<FingerZone, string> = {
  index: '#A7F3D0',
  middle: '#FEF08A',
  ring: '#FECDD3',
  pinky: '#C4B5FD',
  thumb: '#E2E8F0',
};

export function getZoneMaterialColors(theme: VisualThemeMode, zone: FingerZone): ZoneMaterialColors {
  return theme === 'dark' ? DARK_THEME_ZONE_HEX[zone] : LIGHT_THEME_ZONE_HEX[zone];
}

export function createKeycapMaterial(
  theme: VisualThemeMode,
  zone: FingerZone,
  baseTemplate?: THREE.MeshStandardMaterial
): THREE.MeshStandardMaterial {
  const palette = getZoneMaterialColors(theme, zone);
  if (baseTemplate) {
    const cloned = baseTemplate.clone();
    cloned.color.set(palette.baseColor);
    cloned.emissive.set(palette.emissiveRest);
    cloned.emissiveIntensity = theme === 'dark' ? 0.08 : 0.03;
    cloned.roughness = 0.45;
    cloned.metalness = 0.04;
    return cloned;
  }
  return new THREE.MeshStandardMaterial({
    color: palette.baseColor,
    emissive: palette.emissiveRest,
    emissiveIntensity: theme === 'dark' ? 0.08 : 0.03,
    roughness: 0.45,
    metalness: 0.04,
  });
}

export function applyKeycapVisualState(
  material: THREE.MeshStandardMaterial,
  theme: VisualThemeMode,
  zone: FingerZone,
  state: {
    isPrimaryTarget: boolean;
    isModifierTarget: boolean;
    isHomeAnchor: boolean;
    isPressed: boolean;
    isErrorFlash: boolean;
    isFirmwareDisabled: boolean;
  }
): void {
  const palette = getZoneMaterialColors(theme, zone);
  material.opacity = 1.0;
  material.transparent = false;

  if (state.isFirmwareDisabled) {
    material.color.set(theme === 'dark' ? '#6D6499' : '#D5D0EA');
    material.emissive.set(theme === 'dark' ? '#4C1D95' : '#DDD6FE');
    material.emissiveIntensity = 0.02;
    return;
  }

  if (state.isErrorFlash) {
    material.color.set('#F87171');
    material.emissive.set(palette.errorColor);
    material.emissiveIntensity = 0.85;
    return;
  }

  if (state.isPrimaryTarget) {
    material.color.set('#3B82F6');
    material.emissive.set(palette.activePrimaryColor);
    material.emissiveIntensity = state.isPressed ? 0.92 : 0.55;
    return;
  }

  if (state.isModifierTarget) {
    material.color.set('#0EA5E9');
    material.emissive.set(palette.activeModifierColor);
    material.emissiveIntensity = state.isPressed ? 0.8 : 0.45;
    return;
  }

  if (state.isPressed) {
    material.color.set(palette.baseColor);
    material.emissive.set('#38BDF8');
    material.emissiveIntensity = 0.5;
    return;
  }

  if (state.isHomeAnchor) {
    material.color.set(palette.baseColor);
    material.emissive.set('#10B981');
    material.emissiveIntensity = theme === 'dark' ? 0.25 : 0.16;
    return;
  }

  material.color.set(palette.baseColor);
  material.emissive.set(palette.emissiveRest);
  material.emissiveIntensity = theme === 'dark' ? 0.08 : 0.03;
}

export function configureHandVisibilityMaterial(
  material: THREE.MeshStandardMaterial,
  mode: HandVisibilityMode,
  role: 'skin' | 'nail' | 'zone-ring',
  zoneColorHex?: string,
  isHighlighted = false
): void {
  if (mode === 'ghost') {
    material.transparent = true;
    material.depthWrite = false;
    if (role === 'zone-ring' && zoneColorHex) {
      material.color.set(zoneColorHex);
      material.emissive.set(isHighlighted ? '#38BDF8' : zoneColorHex);
      material.emissiveIntensity = isHighlighted ? 0.95 : 0.45;
      material.opacity = isHighlighted ? 0.85 : 0.52;
    } else if (role === 'nail') {
      material.color.set('#E0F2FE');
      material.emissive.set(isHighlighted ? '#38BDF8' : '#7DD3FC');
      material.emissiveIntensity = isHighlighted ? 0.42 : 0.15;
      material.opacity = 0.42;
    } else {
      material.color.set(isHighlighted ? '#BAE6FD' : '#CBD5E1');
      material.emissive.set(isHighlighted ? '#2563EB' : '#64748B');
      material.emissiveIntensity = isHighlighted ? 0.32 : 0.12;
      material.opacity = isHighlighted ? 0.42 : 0.3;
    }
    material.roughness = 0.2;
    material.metalness = 0.08;
    material.needsUpdate = true;
    return;
  }

  // Solid anatomical hand presentation (Learning Mode)
  material.transparent = false;
  material.depthWrite = true;
  material.opacity = 1.0;

  if (role === 'zone-ring' && zoneColorHex) {
    material.color.set(zoneColorHex);
    material.emissive.set(isHighlighted ? '#2563EB' : zoneColorHex);
    material.emissiveIntensity = isHighlighted ? 0.82 : 0.25;
    material.roughness = 0.35;
    material.metalness = 0.06;
  } else if (role === 'nail') {
    material.color.set('#F3EBE4');
    material.emissive.set(isHighlighted ? '#38BDF8' : '#000000');
    material.emissiveIntensity = isHighlighted ? 0.35 : 0;
    material.roughness = 0.26;
    material.metalness = 0.02;
  } else {
    material.color.set(isHighlighted && zoneColorHex ? zoneColorHex : '#D8C2B0');
    material.emissive.set(isHighlighted ? '#1D4ED8' : '#000000');
    material.emissiveIntensity = isHighlighted ? 0.24 : 0;
    material.roughness = 0.56;
    material.metalness = 0.02;
  }
  material.needsUpdate = true;
}
