/**
 * Google Material Design 3 inspired color palette
 * Clean, accessible, and modern
 * Supports both light and dark themes
 */

// Material You inspired light palette
export const lightPalette = {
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

    // Tab bar
    tabBar: '#ffffff',
    tabBarBorder: '#dadce0',
    tabActive: '#1a73e8',
    tabInactive: '#5f6368',
};

// Material You inspired dark palette
export const darkPalette = {
    // Primary - Lighter blue for dark mode
    primary: '#8ab4f8',
    primaryLight: '#aecbfa',
    primaryDark: '#669df6',
    primaryContainer: '#004a77',
    onPrimary: '#003258',
    onPrimaryContainer: '#d3e3fd',

    // Secondary - Teal
    secondary: '#4db6ac',
    secondaryContainer: '#004d40',
    onSecondary: '#003830',
    onSecondaryContainer: '#b2dfdb',

    // Tertiary - Orange accent
    tertiary: '#ffb74d',
    tertiaryContainer: '#5d4037',

    // Background & Surface - Dark grays
    background: '#1f1f1f',
    surface: '#2d2d2d',
    surfaceVariant: '#3c4043',
    surfaceContainer: '#252525',
    surfaceContainerHigh: '#333333',

    // Text - Light colors for dark backgrounds
    text: '#e8eaed',
    textSecondary: '#9aa0a6',
    textMuted: '#5f6368',
    onSurface: '#e8eaed',
    onSurfaceVariant: '#9aa0a6',

    // Semantic colors - Adjusted for dark mode visibility
    error: '#f28b82',
    errorContainer: '#5c2b29',
    success: '#81c995',
    successContainer: '#1e4620',
    warning: '#fdd663',
    warningContainer: '#5d4a00',
    info: '#8ab4f8',
    infoContainer: '#174ea6',

    // Border & Outline - Lighter for dark backgrounds
    border: '#5f6368',
    outline: '#9aa0a6',
    outlineVariant: '#5f6368',

    // Special
    scrim: 'rgba(0,0,0,0.6)',
    shadow: 'rgba(0,0,0,0.3)',

    // Tab bar
    tabBar: '#2d2d2d',
    tabBarBorder: '#3c4043',
    tabActive: '#8ab4f8',
    tabInactive: '#9aa0a6',
};

// Type for theme colors
export type ThemeColors = typeof lightPalette;

// Legacy export for backward compatibility (uses light theme)
export const palette = lightPalette;
export const colors = lightPalette;
