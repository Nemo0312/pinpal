/**
 * Animation utilities for consistent motion throughout the app
 * Based on Material Design 3 motion principles
 */
import { Animated, Easing } from 'react-native';

// Spring animation presets
export const springPresets = {
    // Default spring for most UI interactions
    default: {
        tension: 180,
        friction: 12,
        useNativeDriver: true,
    },
    // Gentle spring for subtle movements
    gentle: {
        tension: 120,
        friction: 14,
        useNativeDriver: true,
    },
    // Bouncy spring for playful animations
    bouncy: {
        tension: 200,
        friction: 8,
        useNativeDriver: true,
    },
    // Stiff spring for quick, snappy responses
    stiff: {
        tension: 300,
        friction: 20,
        useNativeDriver: true,
    },
} as const;

// Timing animation presets
export const timingPresets = {
    // Fast for micro-interactions (press states)
    fast: {
        duration: 150,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
    },
    // Medium for transitions
    medium: {
        duration: 250,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
    },
    // Slow for emphasis
    slow: {
        duration: 400,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
    },
} as const;

// Animation value creators
export const createAnimatedValue = (initial: number = 0) => new Animated.Value(initial);

// Common animation patterns
export const animations = {
    /**
     * Scale down animation for press states
     */
    pressIn: (animatedValue: Animated.Value, toValue: number = 0.96) => {
        return Animated.spring(animatedValue, {
            toValue,
            ...springPresets.stiff,
        });
    },

    /**
     * Scale up animation for release states
     */
    pressOut: (animatedValue: Animated.Value) => {
        return Animated.spring(animatedValue, {
            toValue: 1,
            ...springPresets.default,
        });
    },

    /**
     * Fade in animation
     */
    fadeIn: (animatedValue: Animated.Value, duration: number = 250) => {
        return Animated.timing(animatedValue, {
            toValue: 1,
            duration,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
        });
    },

    /**
     * Fade out animation
     */
    fadeOut: (animatedValue: Animated.Value, duration: number = 200) => {
        return Animated.timing(animatedValue, {
            toValue: 0,
            duration,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
        });
    },

    /**
     * Slide up animation (for modals, bottom sheets)
     */
    slideUp: (animatedValue: Animated.Value) => {
        return Animated.spring(animatedValue, {
            toValue: 0,
            ...springPresets.default,
        });
    },

    /**
     * Slide down animation
     */
    slideDown: (animatedValue: Animated.Value, toValue: number) => {
        return Animated.timing(animatedValue, {
            toValue,
            ...timingPresets.medium,
        });
    },

    /**
     * Progress animation (for progress rings, bars)
     */
    progress: (animatedValue: Animated.Value, toValue: number) => {
        return Animated.timing(animatedValue, {
            toValue,
            duration: 800,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: false, // Required for non-transform/opacity animations
        });
    },

    /**
     * Pulse animation (for attention)
     */
    pulse: (animatedValue: Animated.Value) => {
        return Animated.sequence([
            Animated.timing(animatedValue, {
                toValue: 1.05,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.spring(animatedValue, {
                toValue: 1,
                ...springPresets.bouncy,
            }),
        ]);
    },

    /**
     * Shimmer animation for skeleton loading
     */
    shimmer: (animatedValue: Animated.Value) => {
        return Animated.loop(
            Animated.sequence([
                Animated.timing(animatedValue, {
                    toValue: 1,
                    duration: 1000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
                Animated.timing(animatedValue, {
                    toValue: 0,
                    duration: 0,
                    useNativeDriver: true,
                }),
            ])
        );
    },
};
