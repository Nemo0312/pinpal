/**
 * Hook to respect user's accessibility preference for reduced motion
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Returns true if the user has enabled "Reduce Motion" in system settings
 * Use this to disable or simplify animations for accessibility
 */
export function useReducedMotion(): boolean {
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        // Get initial value
        AccessibilityInfo.isReduceMotionEnabled().then(
            (enabled) => setReduceMotion(enabled ?? false)
        );

        // Subscribe to changes
        const subscription = AccessibilityInfo.addEventListener(
            'reduceMotionChanged',
            (enabled) => setReduceMotion(enabled)
        );

        return () => {
            subscription.remove();
        };
    }, []);

    return reduceMotion;
}
