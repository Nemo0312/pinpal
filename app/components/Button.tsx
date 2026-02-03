/**
 * Material Design 3 Button
 * Pill-shaped, elevated, with ripple-like press effect
 */
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, StyleProp, ViewStyle, TextStyle, Platform } from 'react-native';
import { colors, spacing, layout, typography } from '@app/theme';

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
}: ButtonProps) {
    const getVariantStyles = () => {
        switch (variant) {
            case 'filled':
                return {
                    container: styles.filled,
                    text: styles.filledText,
                };
            case 'tonal':
                return {
                    container: styles.tonal,
                    text: styles.tonalText,
                };
            case 'outlined':
                return {
                    container: styles.outlined,
                    text: styles.outlinedText,
                };
            case 'text':
                return {
                    container: styles.textVariant,
                    text: styles.textVariantText,
                };
            case 'elevated':
                return {
                    container: styles.elevated,
                    text: styles.elevatedText,
                };
            default:
                return {
                    container: styles.filled,
                    text: styles.filledText,
                };
        }
    };

    const variantStyles = getVariantStyles();
    const sizeStyle = styles[`size_${size}` as keyof typeof styles];

    return (
        <TouchableOpacity
            style={[
                styles.base,
                variantStyles.container,
                sizeStyle,
                disabled && styles.disabled,
                style,
            ]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.8}
        >
            {loading ? (
                <ActivityIndicator
                    color={variant === 'filled' ? colors.onPrimary : colors.primary}
                    size="small"
                />
            ) : (
                <Text style={[styles.textBase, variantStyles.text, textStyle]}>
                    {label}
                </Text>
            )}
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
    },
    disabled: {
        opacity: 0.38, // Material disabled opacity
    },

    // Filled (Primary)
    filled: {
        backgroundColor: colors.primary,
    },
    filledText: {
        color: colors.onPrimary,
    },

    // Tonal (Filled Tonal)
    tonal: {
        backgroundColor: colors.primaryContainer,
    },
    tonalText: {
        color: colors.onPrimaryContainer,
    },

    // Outlined
    outlined: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.outline,
    },
    outlinedText: {
        color: colors.primary,
    },

    // Text
    textVariant: {
        backgroundColor: 'transparent',
    },
    textVariantText: {
        color: colors.primary,
    },

    // Elevated
    elevated: {
        backgroundColor: colors.surface,
        ...Platform.select({
            ios: {
                shadowColor: colors.shadow,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 3,
            },
            android: {
                elevation: 2,
            },
            web: {
                boxShadow: '0px 1px 3px rgba(0,0,0,0.12), 0px 1px 2px rgba(0,0,0,0.14)',
            } as any,
        }),
    },
    elevatedText: {
        color: colors.primary,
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
