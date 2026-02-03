/**
 * Enhanced Material Design 3 Input
 * With focus states, helper text, and character counter
 * Supports dark mode via ThemeContext
 */
import { useState, useRef, useCallback } from 'react';
import { TextInput, View, Text, StyleSheet, TextInputProps, StyleProp, ViewStyle, Animated } from 'react-native';
import { spacing, typography, layout, useTheme } from '@app/theme';
import { createAnimatedValue } from '../utils/animations';
import { useReducedMotion } from '../hooks';

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    helperText?: string;
    showCharacterCount?: boolean;
    containerStyle?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
    accessibilityHint?: string;
}

export function Input({
    label,
    error,
    helperText,
    showCharacterCount = false,
    maxLength,
    containerStyle,
    style,
    accessibilityLabel,
    accessibilityHint,
    onFocus,
    onBlur,
    value,
    ...props
}: InputProps) {
    const { colors } = useTheme();
    const [isFocused, setIsFocused] = useState(false);
    const reduceMotion = useReducedMotion();
    const borderColorAnim = useRef(createAnimatedValue(0)).current;

    const animateFocus = useCallback((focused: boolean) => {
        if (reduceMotion) {
            borderColorAnim.setValue(focused ? 1 : 0);
            return;
        }
        Animated.timing(borderColorAnim, {
            toValue: focused ? 1 : 0,
            duration: 150,
            useNativeDriver: false,
        }).start();
    }, [borderColorAnim, reduceMotion]);

    const handleFocus = useCallback((e: any) => {
        setIsFocused(true);
        animateFocus(true);
        onFocus?.(e);
    }, [animateFocus, onFocus]);

    const handleBlur = useCallback((e: any) => {
        setIsFocused(false);
        animateFocus(false);
        onBlur?.(e);
    }, [animateFocus, onBlur]);

    const borderColor = error
        ? colors.error
        : borderColorAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [colors.border, colors.primary],
        });

    const characterCount = value?.length ?? 0;
    const showCounter = showCharacterCount && maxLength;

    return (
        <View style={[styles.container, containerStyle]}>
            {label && (
                <Text style={[
                    styles.label, 
                    { color: colors.text },
                    isFocused && { color: colors.primary }
                ]}>
                    {label}
                </Text>
            )}
            <Animated.View style={[
                styles.inputWrapper, 
                { borderColor, backgroundColor: colors.surface }
            ]}>
                <TextInput
                    style={[styles.input, { color: colors.text }, style]}
                    placeholderTextColor={colors.textMuted}
                    maxLength={maxLength}
                    value={value}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    accessibilityLabel={accessibilityLabel || label}
                    accessibilityHint={accessibilityHint}
                    accessible={true}
                    {...props}
                />
            </Animated.View>
            <View style={styles.bottomRow}>
                {(error || helperText) && (
                    <Text style={[
                        styles.helperText, 
                        { color: colors.textSecondary },
                        error && { color: colors.error }
                    ]}>
                        {error || helperText}
                    </Text>
                )}
                {showCounter && (
                    <Text style={[
                        styles.characterCount,
                        { color: colors.textSecondary },
                        characterCount === maxLength && { color: colors.warning },
                    ]}>
                        {characterCount}/{maxLength}
                    </Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.md,
    },
    label: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.sm,
        marginBottom: spacing.xs,
    },
    inputWrapper: {
        borderWidth: 2,
        borderRadius: layout.borderRadius.md,
    },
    input: {
        padding: spacing.md,
        fontSize: typography.size.md,
        fontFamily: typography.fontFamily.regular,
        minHeight: 44, // Accessibility: minimum touch target
    },
    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing.xs,
        minHeight: 16,
    },
    helperText: {
        flex: 1,
        fontSize: typography.size.xs,
    },
    characterCount: {
        fontSize: typography.size.xs,
        marginLeft: spacing.sm,
    },
});
