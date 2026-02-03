/**
 * Material Design 3 Badge
 * Status indicators and notification counts
 */
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '@app/theme';

type BadgeVariant = 'dot' | 'count';
type BadgeColor = 'primary' | 'error' | 'success' | 'warning';

interface BadgeProps {
    /** Badge variant: dot (small indicator) or count (number) */
    variant?: BadgeVariant;
    /** Number to display (for count variant) */
    count?: number;
    /** Maximum count before showing "99+" */
    maxCount?: number;
    /** Badge color */
    color?: BadgeColor;
    /** Show the badge */
    visible?: boolean;
    /** Children to wrap (optional) */
    children?: React.ReactNode;
    /** Position when wrapping children */
    position?: 'topRight' | 'topLeft';
    accessibilityLabel?: string;
}

export function Badge({
    variant = 'dot',
    count = 0,
    maxCount = 99,
    color = 'error',
    visible = true,
    children,
    position = 'topRight',
    accessibilityLabel,
}: BadgeProps) {
    if (!visible) {
        return <>{children}</>;
    }

    const colorStyle = colorStyles[color];
    const displayCount = count > maxCount ? `${maxCount}+` : count.toString();
    const a11yLabel = accessibilityLabel || (variant === 'count' ? `${count} notifications` : 'New notification');

    const badge = variant === 'dot' ? (
        <View
            style={[styles.dot, colorStyle]}
            accessibilityLabel={a11yLabel}
            accessibilityRole="text"
        />
    ) : (
        <View
            style={[styles.count, colorStyle, count > 9 && styles.countWide]}
            accessibilityLabel={a11yLabel}
            accessibilityRole="text"
        >
            <Text style={styles.countText}>{displayCount}</Text>
        </View>
    );

    if (!children) {
        return badge;
    }

    return (
        <View style={styles.wrapper}>
            {children}
            <View style={[styles.badgePosition, position === 'topLeft' && styles.topLeft]}>
                {badge}
            </View>
        </View>
    );
}

const colorStyles = StyleSheet.create({
    primary: {
        backgroundColor: colors.primary,
    },
    error: {
        backgroundColor: colors.error,
    },
    success: {
        backgroundColor: colors.success,
    },
    warning: {
        backgroundColor: colors.warning,
    },
});

const styles = StyleSheet.create({
    wrapper: {
        position: 'relative',
    },
    badgePosition: {
        position: 'absolute',
        top: -4,
        right: -4,
    },
    topLeft: {
        right: undefined,
        left: -4,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: colors.surface,
    },
    count: {
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xs,
        borderWidth: 1.5,
        borderColor: colors.surface,
    },
    countWide: {
        minWidth: 24,
        paddingHorizontal: spacing.xs,
    },
    countText: {
        color: colors.onPrimary,
        fontSize: typography.size.xs,
        fontFamily: typography.fontFamily.medium,
        fontWeight: typography.weight.bold,
    },
});
