/**
 * Cross-platform haptic feedback hook
 * Provides success, warning, and error haptic patterns
 * 
 * Note: Haptics are currently disabled for web compatibility.
 * On native builds (iOS/Android), you can enable by uncommenting
 * the expo-haptics implementation below.
 */

// Haptic feedback types
export type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection';

// No-op function - haptics disabled for web compatibility
const noop = () => Promise.resolve();

/**
 * Hook providing haptic feedback functions
 * Currently returns no-ops for web compatibility
 * 
 * TODO: Enable native haptics by:
 * 1. Check if running on native platform
 * 2. Dynamically import expo-haptics only on native
 * 3. Use react-native-web's Platform.select for conditional imports
 */
export function useHaptics() {
    return {
        trigger: noop,
        light: noop,
        medium: noop,
        heavy: noop,
        success: noop,
        warning: noop,
        error: noop,
        selection: noop,
    };
}
