/**
 * Animated Circular Progress Ring
 * Material Design 3 inspired with smooth spring animation
 */
import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Text } from 'react-native';
import { colors, typography } from '@app/theme';
import { useReducedMotion } from '../hooks';

interface ProgressRingProps {
    /** Progress value from 0 to 100 */
    progress: number;
    /** Diameter of the ring */
    size?: number;
    /** Thickness of the stroke */
    strokeWidth?: number;
    /** Ring color (defaults to primary) */
    color?: string;
    /** Background ring color */
    backgroundColor?: string;
    /** Show percentage text in center */
    showLabel?: boolean;
    /** Custom label instead of percentage */
    label?: string;
    /** Animation duration in ms */
    duration?: number;
    accessibilityLabel?: string;
}

export function ProgressRing({
    progress,
    size = 80,
    strokeWidth = 8,
    color = colors.primary,
    backgroundColor = colors.surfaceVariant,
    showLabel = true,
    label,
    duration = 800,
    accessibilityLabel,
}: ProgressRingProps) {
    const reduceMotion = useReducedMotion();
    const animatedProgress = useRef(new Animated.Value(0)).current;

    // Calculate circle properties
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    useEffect(() => {
        const clampedProgress = Math.max(0, Math.min(100, progress));

        if (reduceMotion) {
            animatedProgress.setValue(clampedProgress);
            return;
        }

        Animated.timing(animatedProgress, {
            toValue: clampedProgress,
            duration,
            useNativeDriver: false, // Required for strokeDashoffset
        }).start();
    }, [progress, reduceMotion, animatedProgress, duration]);


    const displayLabel = label ?? `${Math.round(progress)}%`;

    return (
        <View
            style={[styles.container, { width: size, height: size }]}
            accessibilityLabel={accessibilityLabel || `Progress: ${Math.round(progress)} percent`}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: progress }}
        >
            {/* SVG-like circles using Views with border-radius */}
            <View style={[styles.svgContainer, { width: size, height: size }]}>
                {/* Background circle */}
                <View
                    style={[
                        styles.circleBackground,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            borderWidth: strokeWidth,
                            borderColor: backgroundColor,
                        },
                    ]}
                />
                {/* Progress arc - using a technique with rotating segments */}
                <AnimatedArc
                    progress={animatedProgress}
                    size={size}
                    strokeWidth={strokeWidth}
                    color={color}
                    circumference={circumference}
                />
            </View>

            {/* Center label */}
            {showLabel && (
                <View style={styles.labelContainer}>
                    <Text style={[styles.label, { fontSize: size * 0.22 }]}>
                        {displayLabel}
                    </Text>
                </View>
            )}
        </View>
    );
}

// Animated arc component using conic gradient simulation
function AnimatedArc({
    progress,
    size,
    strokeWidth,
    color,
    circumference: _circumference,
}: {
    progress: Animated.Value;
    size: number;
    strokeWidth: number;
    color: string;
    circumference: number;
}) {
    const radius = (size - strokeWidth) / 2;
    const center = size / 2;

    // Create multiple segments for smooth arc
    const segments = 36; // 10-degree segments
    const segmentAngle = 360 / segments;

    return (
        <View style={[styles.arcContainer, { width: size, height: size }]}>
            {Array.from({ length: segments }).map((_, index) => {
                const startAngle = index * segmentAngle;
                const opacity = progress.interpolate({
                    inputRange: [
                        (index * 100) / segments - 2,
                        (index * 100) / segments,
                        ((index + 1) * 100) / segments,
                    ],
                    outputRange: [0, 1, 1],
                    extrapolate: 'clamp',
                });

                return (
                    <Animated.View
                        key={index}
                        style={[
                            styles.segment,
                            {
                                width: strokeWidth,
                                height: strokeWidth,
                                borderRadius: strokeWidth / 2,
                                backgroundColor: color,
                                opacity,
                                transform: [
                                    { translateX: center - strokeWidth / 2 },
                                    { translateY: -strokeWidth / 2 + strokeWidth },
                                    { rotate: `${startAngle - 90}deg` },
                                    { translateY: -radius },
                                ],
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    svgContainer: {
        position: 'absolute',
    },
    circleBackground: {
        position: 'absolute',
    },
    arcContainer: {
        position: 'absolute',
    },
    segment: {
        position: 'absolute',
    },
    labelContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
    },
    label: {
        fontFamily: typography.fontFamily.medium,
        fontWeight: typography.weight.bold,
        color: colors.text,
    },
});
