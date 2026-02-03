/**
 * Skeleton Loading Placeholder
 * Shimmer animation for content loading states
 */
import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, StyleProp, ViewStyle, DimensionValue } from 'react-native';
import { colors, spacing, layout } from '@app/theme';
import { useReducedMotion } from '../hooks';

type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'rounded';

interface SkeletonProps {
    /** Shape variant */
    variant?: SkeletonVariant;
    /** Width (number for pixels, string for percentage) */
    width?: number | string;
    /** Height (number for pixels, string for percentage) */
    height?: number | string;
    /** Border radius for rounded variant */
    borderRadius?: number;
    /** Additional styles */
    style?: StyleProp<ViewStyle>;
    /** Whether to animate */
    animation?: 'pulse' | 'wave' | 'none';
}

export function Skeleton({
    variant = 'text',
    width,
    height,
    borderRadius,
    style,
    animation = 'pulse',
}: SkeletonProps) {
    const reduceMotion = useReducedMotion();
    const opacityAnim = useRef(new Animated.Value(0.4)).current;

    useEffect(() => {
        if (reduceMotion || animation === 'none') {
            opacityAnim.setValue(0.6);
            return;
        }

        const pulseAnimation = Animated.loop(
            Animated.sequence([
                Animated.timing(opacityAnim, {
                    toValue: 0.8,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0.4,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ])
        );

        pulseAnimation.start();

        return () => {
            pulseAnimation.stop();
        };
    }, [reduceMotion, animation, opacityAnim]);

    const getVariantStyles = (): ViewStyle => {
        switch (variant) {
            case 'text':
                return {
                    width: (width ?? '100%') as DimensionValue,
                    height: (height ?? 16) as DimensionValue,
                    borderRadius: layout.borderRadius.xs,
                };
            case 'circular':
                const size = (typeof width === 'number' ? width : 40);
                return {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                };
            case 'rectangular':
                return {
                    width: (width ?? '100%') as DimensionValue,
                    height: (height ?? 100) as DimensionValue,
                    borderRadius: 0,
                };
            case 'rounded':
                return {
                    width: (width ?? '100%') as DimensionValue,
                    height: (height ?? 100) as DimensionValue,
                    borderRadius: borderRadius ?? layout.borderRadius.md,
                };
            default:
                return {};
        }
    };

    return (
        <Animated.View
            style={[
                styles.base,
                getVariantStyles(),
                { opacity: opacityAnim },
                style,
            ]}
            accessibilityLabel="Loading..."
            accessibilityRole="progressbar"
        />
    );
}

/**
 * Pre-configured skeleton layouts for common use cases
 */
export function SkeletonCard() {
    return (
        <View style={skeletonStyles.card}>
            <Skeleton variant="rounded" height={120} />
            <View style={skeletonStyles.cardContent}>
                <Skeleton variant="text" width="80%" />
                <Skeleton variant="text" width="60%" />
            </View>
        </View>
    );
}

export function SkeletonListItem() {
    return (
        <View style={skeletonStyles.listItem}>
            <Skeleton variant="circular" width={48} height={48} />
            <View style={skeletonStyles.listContent}>
                <Skeleton variant="text" width="70%" />
                <Skeleton variant="text" width="50%" height={12} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        backgroundColor: colors.surfaceVariant,
    },
});

const skeletonStyles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.card,
        overflow: 'hidden',
    },
    cardContent: {
        padding: spacing.md,
        gap: spacing.sm,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        gap: spacing.md,
    },
    listContent: {
        flex: 1,
        gap: spacing.xs,
    },
});
