// Light, dark or follow the system. The choice lives in localStorage, not the encrypted vault,
// because the lock screen needs it before anything is unlocked. It says nothing about the data.
import { BRAND, brandStorageName } from './brand';

/** Also read by public/theme-init.js, which gets it from index.html. */
export const THEME_STORAGE_KEY = brandStorageName('theme');
export const THEMES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEMES)[number];

/** Browser toolbar colours for each theme (the brand's themeColor). */
export const THEME_COLORS: { light: string; dark: string } = BRAND.themeColor;
