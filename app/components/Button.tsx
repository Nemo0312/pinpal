import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, layout, typography } from '@app/theme';

interface ButtonProps {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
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
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    style,
    textStyle,
}: ButtonProps) {
    const baseStyle = styles.base;
    const variantStyle = styles[variant];
    const sizeStyle = styles[`size_${size}` as keyof typeof styles];

    const textVariantStyle = styles[`text_${variant}` as keyof typeof styles];
    const textSizeStyle = styles[`textSize_${size}` as keyof typeof styles];

    return (
        <TouchableOpacity
            style={[
                baseStyle,
                variantStyle,
                sizeStyle,
                disabled && styles.disabled,
                style
            ]}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.7}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? colors.primary : '#fff'} />
            ) : (
                <Text style={[styles.textBase, textVariantStyle, textSizeStyle, textStyle]}>
                    {label}
                </Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: layout.borderRadius.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabled: {
        opacity: 0.5,
    },
    // Variants
    primary: {
        backgroundColor: colors.primary,
    },
    secondary: {
        backgroundColor: colors.secondary,
    },
    outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.primary,
    },
    ghost: {
        backgroundColor: 'transparent',
    },
    destructive: {
        backgroundColor: colors.error,
    },
    // Sizes
    size_sm: {
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
    },
    size_md: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
    },
    size_lg: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
    },
    // Text Styles
    textBase: {
        fontFamily: typography.fontFamily.medium,
        textAlign: 'center',
    },
    text_primary: { color: '#ffffff' },
    text_secondary: { color: '#ffffff' },
    text_outline: { color: colors.primary },
    text_ghost: { color: colors.primary },
    text_destructive: { color: '#ffffff' },

    textSize_sm: { fontSize: typography.size.sm },
    textSize_md: { fontSize: typography.size.md },
    textSize_lg: { fontSize: typography.size.lg },
});
