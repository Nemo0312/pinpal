// Light, dark or follow the system. The choice lives in localStorage, not the encrypted vault,
// because the lock screen needs it before anything is unlocked. It says nothing about the data.
export const THEME_STORAGE_KEY = 'rowspams-planner-theme';
export const THEMES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEMES)[number];

/** Browser toolbar colours, matching --background in each theme. */
export const THEME_COLORS = { light: '#ffffff', dark: '#0a0a0a' } as const;
