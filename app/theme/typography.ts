/**
 * Google Typography - Based on Google Sans / Roboto
 */

export const typography = {
    fontFamily: {
        regular: 'System', // Will use SF Pro on iOS, Roboto on Android
        medium: 'System',
        bold: 'System',
    },
    // Material Design 3 type scale
    size: {
        // Labels
        labelSmall: 11,
        labelMedium: 12,
        labelLarge: 14,
        // Body
        bodySmall: 12,
        bodyMedium: 14,
        bodyLarge: 16,
        // Titles
        titleSmall: 14,
        titleMedium: 16,
        titleLarge: 22,
        // Headlines
        headlineSmall: 24,
        headlineMedium: 28,
        headlineLarge: 32,
        // Display
        displaySmall: 36,
        displayMedium: 45,
        displayLarge: 57,
        // Legacy sizes for compatibility
        xs: 11,
        sm: 12,
        md: 14,
        lg: 16,
        xl: 20,
        xxl: 24,
        xxxl: 32,
    },
    weight: {
        regular: '400' as const,
        medium: '500' as const,
        bold: '600' as const, // Google uses 500-600, not 700
    },
    letterSpacing: {
        tight: -0.5,
        normal: 0,
        wide: 0.25,
        wider: 0.5,
    },
    lineHeight: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
};
