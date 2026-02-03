/**
 * Theme Context and Provider
 * Provides dark mode support throughout the app
 */
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme, Appearance } from 'react-native';
import { lightPalette, darkPalette, ThemeColors } from './colors';

// Theme mode type
export type ThemeMode = 'light' | 'dark' | 'system';

// Theme context value type
interface ThemeContextValue {
    /** Current theme mode setting */
    mode: ThemeMode;
    /** Whether dark mode is currently active */
    isDark: boolean;
    /** Current theme colors */
    colors: ThemeColors;
    /** Set theme mode */
    setMode: (mode: ThemeMode) => void;
    /** Toggle between light and dark */
    toggle: () => void;
}

// Create context with default values
const ThemeContext = createContext<ThemeContextValue>({
    mode: 'system',
    isDark: false,
    colors: lightPalette,
    setMode: () => {},
    toggle: () => {},
});

// Props for ThemeProvider
interface ThemeProviderProps {
    children: ReactNode;
    /** Initial theme mode, defaults to 'system' */
    initialMode?: ThemeMode;
}

/**
 * Theme Provider Component
 * Wrap your app with this to enable theme support
 */
export function ThemeProvider({ children, initialMode = 'system' }: ThemeProviderProps) {
    const [mode, setMode] = useState<ThemeMode>(initialMode);
    const systemColorScheme = useColorScheme();

    // Determine if dark mode is active based on mode setting
    const isDark = mode === 'system' 
        ? systemColorScheme === 'dark'
        : mode === 'dark';

    // Get the appropriate color palette
    const colors = isDark ? darkPalette : lightPalette;

    // Toggle between light and dark (not system)
    const toggle = () => {
        setMode(prev => {
            if (prev === 'system') {
                // If currently on system, toggle based on current appearance
                return isDark ? 'light' : 'dark';
            }
            return prev === 'light' ? 'dark' : 'light';
        });
    };

    // Listen for system theme changes when in 'system' mode
    useEffect(() => {
        if (mode !== 'system') return;

        const subscription = Appearance.addChangeListener(({ colorScheme }) => {
            // The component will re-render because useColorScheme() updates
        });

        return () => subscription.remove();
    }, [mode]);

    const value: ThemeContextValue = {
        mode,
        isDark,
        colors,
        setMode,
        toggle,
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

/**
 * Hook to access theme colors and controls
 * 
 * @example
 * const { colors, isDark, toggle } = useTheme();
 * 
 * <View style={{ backgroundColor: colors.background }}>
 *   <Text style={{ color: colors.text }}>Hello</Text>
 *   <Button onPress={toggle}>Toggle Theme</Button>
 * </View>
 */
export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}

/**
 * Hook to just get theme colors (lighter alternative)
 */
export function useThemeColors(): ThemeColors {
    return useTheme().colors;
}
