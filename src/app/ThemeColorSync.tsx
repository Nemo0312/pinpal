import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { THEME_COLORS } from '@/lib/theme';

/** Keeps the browser toolbar colour in step when the theme is set by hand. */
export function ThemeColorSync(): null {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') return;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute('content', THEME_COLORS[resolvedTheme]);
    }
  }, [resolvedTheme]);
  return null;
}
