import { useEffect, useState } from 'react';
import type { VisualThemeMode } from '../materials/themeMaterials';

function readThemeFromDocument(): VisualThemeMode {
  if (typeof document === 'undefined') {
    return 'dark';
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/**
 * Observes `html.dark` safely without requiring a React context wrapper so unit
 * tests rendering components in isolation never fail on missing ThemeProvider.
 */
export function useDocumentThemeMode(): VisualThemeMode {
  const [theme, setTheme] = useState<VisualThemeMode>(() => readThemeFromDocument());

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }

    const sync = () => {
      setTheme(readThemeFromDocument());
    };
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  return theme;
}
