import React, { Component, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Keyboard } from 'lucide-react';

interface VisualAssetBoundaryProps {
  assetName: string;
  fallbackLabel?: string;
  fallbackContent?: ReactNode;
  children: ReactNode;
}

interface VisualAssetBoundaryState {
  hasError: boolean;
}

/**
 * Resilient Error Boundary protecting 3D visual layers so a rendering failure
 * never degrades core typing input, curriculum flow, or Dashboard operations.
 */
export class VisualAssetBoundary extends Component<
  VisualAssetBoundaryProps,
  VisualAssetBoundaryState
> {
  constructor(props: VisualAssetBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): VisualAssetBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.warn(`Visual asset fallback engaged for "${this.props.assetName}":`, error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallbackContent) {
        return this.props.fallbackContent;
      }

      return (
        <div
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-secondary/40 text-xs text-muted-foreground"
          role="img"
          aria-label={this.props.fallbackLabel || `${this.props.assetName} unavailable`}
          data-testid="visual-asset-fallback"
        >
          <Keyboard className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{this.props.fallbackLabel || `${this.props.assetName} fallback view`}</span>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Tracks OS / user preference for reduced motion so 3D depth animations,
 * spring actuations, and glow transitions respect Windows animation settings.
 */
export function useReducedMotionPreference(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
}
