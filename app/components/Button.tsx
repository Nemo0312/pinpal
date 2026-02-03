/**
 * Material Design 3 Button
 * Pill-shaped, elevated, with ripple-like press effect and icon support
 * Supports dark mode via ThemeContext
 */
import { useRef, useCallback } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, StyleProp, ViewStyle, TextStyle, Platform, Animated, View } from 'react-native';
import { spacing, layout, typography, useTheme } from '@app/theme';
import { animations, createAnimatedValue } from '../utils/animations';
import { useReducedMotion, useHaptics } from '../hooks';

export interface ButtonProps {
    label: string;
    onPress: () => void;
    variant?: 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';
    size?: 'sm' | 'md' | 'lg';
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
    textStyle?: StyleProp<TextStyle>;
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    accessibilityLabel?: string;
    accessibilityHint?: string;
}

export function Button({
    label,
    onPress,
    variant = 'filled',
    size = 'md',
    loading = false,
    disabled = false,
    style,
    textStyle,
    icon,
    iconPosition = 'left',
    accessibilityLabel,
    accessibilityHint,
}: ButtonProps) {
    const { colors, isDark } = useTheme();
    const reduceMotion = useReducedMotion();
    const haptics = useHaptics();
    const scaleAnim = useRef(createAnimatedValue(1)).current;

    const handlePressIn = useCallback(() => {
        if (reduceMotion) {
            scaleAnim.setValue(0.96);
            return;
        }
        animations.pressIn(scaleAnim, 0.96).start();
    }, [scaleAnim, reduceMotion]);

    const handlePressOut = useCallback(() => {
        if (reduceMotion) {
            scaleAnim.setValue(1);
            return;
        }
        animations.pressOut(scaleAnim).start();
    }, [scaleAnim, reduceMotion]);

    const handlePress = useCallback(() => {
        haptics.light();
        onPress();
    }, [onPress, haptics]);

    const getVariantStyles = (): { container: ViewStyle; textColor: string } => {
        switch (variant) {
            case 'filled':
                return {
                    container: { backgroundColor: colors.primary },
                    textColor: colors.onPrimary,
                };
            case 'tonal':
                return {
                    container: { backgroundColor: colors.primaryContainer },
                    textColor: colors.onPrimaryContainer,
                };
            case 'outlined':
                return {
                    container: { 
                        backgroundColor: 'transparent', 
                        borderWidth: 1, 
                        borderColor: colors.outline 
                    },
                    textColor: colors.primary,
                };
            case 'text':
                return {
                    container: { backgroundColor: 'transparent' },
                    textColor: colors.primary,
                };
            case 'elevated':
                return {
                    container: { 
                        backgroundColor: colors.surface,
                        ...Platform.select({
                            ios: {
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: isDark ? 0.4 : 0.2,
                                shadowRadius: 3,
                            },
                            android: {
                                elevation: 2,
                            },
                            web: {
                                boxShadow: isDark 
                                    ? '0px 1px 3px rgba(0,0,0,0.3), 0px 1px 2px rgba(0,0,0,0.4)'
                                    : '0px 1px 3px rgba(0,0,0,0.12), 0px 1px 2px rgba(0,0,0,0.14)',
                            } as any,
                        }),
                    },
                    textColor: colors.primary,
                };
            default:
                return {
                    container: { backgroundColor: colors.primary },
                    textColor: colors.onPrimary,
                };
        }
    };

    const variantStyles = getVariantStyles();
    const sizeStyle = styles[`size_${size}` as keyof typeof styles];

    const renderContent = () => {
        if (loading) {
            return (
                <ActivityIndicator
                    color={variant === 'filled' ? colors.onPrimary : colors.primary}
                    size="small"
                />
            );
        }

        const textElement = (
            <Text style={[styles.textBase, { color: variantStyles.textColor }, textStyle]}>
                {label}
            </Text>
        );

        if (!icon) {
            return textElement;
        }

        return (
            <View style={styles.contentRow}>
                {iconPosition === 'left' && <View style={styles.iconWrapper}>{icon}</View>}
                {textElement}
                {iconPosition === 'right' && <View style={styles.iconWrapper}>{icon}</View>}
            </View>
        );
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
            activeOpacity={1}
            accessibilityLabel={accessibilityLabel || label}
            accessibilityHint={accessibilityHint}
            accessibilityRole="button"
            accessibilityState={{ disabled: disabled || loading }}
            accessible={true}
        >
            <Animated.View
                style={[
                    styles.base,
                    variantStyles.container,
                    sizeStyle,
                    disabled && styles.disabled,
                    style,
                    { transform: [{ scale: scaleAnim }] },
                ]}
            >
                {renderContent()}
            </Animated.View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: layout.borderRadius.button,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        minHeight: 44, // Accessibility: minimum touch target
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    iconWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabled: {
        opacity: 0.38, // Material disabled opacity
    },

    // Sizes
    size_sm: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        minHeight: 32,
    },
    size_md: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        minHeight: 40,
    },
    size_lg: {
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xxl,
        minHeight: 48,
    },

    // Text
    textBase: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.labelLarge,
        fontWeight: typography.weight.medium,
        letterSpacing: 0.1,
    },
});
