/**
 * Google Material Design 3 inspired color palette
 * Clean, accessible, and modern
 */

// Material You inspired palette
export const palette = {
    // Primary - Google Blue
    primary: '#1a73e8',
    primaryLight: '#4285f4',
    primaryDark: '#1557b0',
    primaryContainer: '#d3e3fd',
    onPrimary: '#ffffff',
    onPrimaryContainer: '#001d35',

    // Secondary - Teal
    secondary: '#00897b',
    secondaryContainer: '#b2dfdb',
    onSecondary: '#ffffff',
    onSecondaryContainer: '#002020',

    // Tertiary - Orange accent
    tertiary: '#f57c00',
    tertiaryContainer: '#ffe0b2',

    // Background & Surface
    background: '#ffffff',
    surface: '#f8f9fa',
    surfaceVariant: '#e8eaed',
    surfaceContainer: '#ffffff',
    surfaceContainerHigh: '#f1f3f4',

    // Text
    text: '#202124',
    textSecondary: '#5f6368',
    textMuted: '#9aa0a6',
    onSurface: '#202124',
    onSurfaceVariant: '#5f6368',

    // Semantic colors
    error: '#d93025',
    errorContainer: '#fce8e6',
    success: '#1e8e3e',
    successContainer: '#e6f4ea',
    warning: '#f9ab00',
    warningContainer: '#fef7e0',
    info: '#1a73e8',
    infoContainer: '#e8f0fe',

    // Border & Outline
    border: '#dadce0',
    outline: '#80868b',
    outlineVariant: '#c4c7c5',

    // Special
    scrim: 'rgba(0,0,0,0.32)',
    shadow: 'rgba(0,0,0,0.1)',
};

// Semantic colors for easy access
export const colors = {
    ...palette,
    // Tab bar
    tabBar: '#ffffff',
    tabBarBorder: '#dadce0',
    tabActive: palette.primary,
    tabInactive: palette.textSecondary,
};
