/**
 * Material Design 3 Chip
 * Filterable/selectable tags with optional icons
 */
import { useRef, useCallback } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Animated } from 'react-native';
import { colors, spacing, typography, layout } from '@app/theme';
import { animations, createAnimatedValue } from '../utils/animations';
import { useReducedMotion, useHaptics } from '../hooks';

interface ChipProps {
    /** Text label */
    label: string;
    /** Selected state */
    selected?: boolean;
    /** Press handler */
    onPress?: () => void;
    /** Leading icon */
    icon?: React.ReactNode;
    /** Trailing icon (e.g., close button) */
    trailingIcon?: React.ReactNode;
    /** Disabled state */
    disabled?: boolean;
    /** Chip variant */
    variant?: 'filter' | 'input' | 'suggestion';
    accessibilityLabel?: string;
    accessibilityHint?: string;
}

export function Chip({
    label,
    selected = false,
    onPress,
    icon,
    trailingIcon,
    disabled = false,
    variant: _variant = 'filter',
    accessibilityLabel,
    accessibilityHint,
}: ChipProps) {
    const reduceMotion = useReducedMotion();
    const haptics = useHaptics();
    const scaleAnim = useRef(createAnimatedValue(1)).current;

    const handlePressIn = useCallback(() => {
        if (reduceMotion) {
            scaleAnim.setValue(0.95);
            return;
        }
        animations.pressIn(scaleAnim, 0.95).start();
    }, [scaleAnim, reduceMotion]);

    const handlePressOut = useCallback(() => {
        if (reduceMotion) {
            scaleAnim.setValue(1);
            return;
        }
        animations.pressOut(scaleAnim).start();
    }, [scaleAnim, reduceMotion]);

    const handlePress = useCallback(() => {
        if (onPress && !disabled) {
            haptics.selection();
            onPress();
        }
    }, [onPress, disabled, haptics]);

    const containerStyle = [
        styles.base,
        selected && styles.selected,
        disabled && styles.disabled,
    ];

    const textStyle = [
        styles.label,
        selected && styles.labelSelected,
    ];

    return (
        <TouchableOpacity
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled}
            activeOpacity={1}
            accessibilityLabel={accessibilityLabel || label}
            accessibilityHint={accessibilityHint}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            accessible={true}
        >
            <Animated.View
                style={[
                    containerStyle,
                    { transform: [{ scale: scaleAnim }] },
                ]}
            >
                {icon && <View style={styles.iconWrapper}>{icon}</View>}
                <Text style={textStyle}>{label}</Text>
                {trailingIcon && <View style={styles.trailingWrapper}>{trailingIcon}</View>}
            </Animated.View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: layout.borderRadius.chip,
        borderWidth: 1,
        borderColor: colors.outline,
        backgroundColor: colors.surface,
        minHeight: 32,
        gap: spacing.xs,
    },
    selected: {
        backgroundColor: colors.primaryContainer,
        borderColor: colors.primary,
    },
    disabled: {
        opacity: 0.38,
    },
    label: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.sm,
        color: colors.text,
    },
    labelSelected: {
        color: colors.onPrimaryContainer,
    },
    iconWrapper: {
        marginRight: spacing.xs,
    },
    trailingWrapper: {
        marginLeft: spacing.xs,
    },
});
