/**
 * Material Design 3 Card
 * Elevated, Filled, or Outlined variants with optional press handling
 * Supports dark mode via ThemeContext
 */
import { useRef, useCallback } from 'react';
import { StyleSheet, StyleProp, ViewStyle, Platform, TouchableOpacity, Animated } from 'react-native';
import { spacing, layout, useTheme } from '@app/theme';
import { animations, createAnimatedValue } from '../utils/animations';
import { useReducedMotion, useHaptics } from '../hooks';

interface CardProps {
    children: React.ReactNode;
    variant?: 'elevated' | 'filled' | 'outlined';
    style?: StyleProp<ViewStyle>;
    onPress?: () => void;
    disabled?: boolean;
    accessibilityLabel?: string;
    accessibilityHint?: string;
}

export function Card({
    children,
    variant = 'elevated',
    style,
    onPress,
    disabled = false,
    accessibilityLabel,
    accessibilityHint,
}: CardProps) {
    const { colors, isDark } = useTheme();
    const reduceMotion = useReducedMotion();
    const haptics = useHaptics();
    const scaleAnim = useRef(createAnimatedValue(1)).current;

    // Compute variant styles with theme colors
    const getVariantStyle = (): ViewStyle => {
        switch (variant) {
            case 'elevated':
                return {
                    backgroundColor: colors.surface,
                    ...Platform.select({
                        ios: {
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: isDark ? 0.3 : 0.08,
                            shadowRadius: 4,
                        },
                        android: {
                            elevation: 2,
                        },
                        web: {
                            boxShadow: isDark 
                                ? '0px 1px 3px rgba(0,0,0,0.4), 0px 2px 6px rgba(0,0,0,0.3)'
                                : '0px 1px 2px rgba(0,0,0,0.1), 0px 1px 3px rgba(0,0,0,0.08)',
                        } as any,
                    }),
                };
            case 'filled':
                return {
                    backgroundColor: colors.surfaceContainerHigh,
                };
            case 'outlined':
                return {
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.outlineVariant,
                };
            default:
                return {};
        }
    };

    const handlePressIn = useCallback(() => {
        if (reduceMotion) {
            scaleAnim.setValue(0.98);
            return;
        }
        animations.pressIn(scaleAnim, 0.98).start();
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
            haptics.light();
            onPress();
        }
    }, [onPress, disabled, haptics]);

    const content = (
        <Animated.View
            style={[
                styles.base,
                getVariantStyle(),
                disabled && styles.disabled,
                style,
                onPress && { transform: [{ scale: scaleAnim }] },
            ]}
        >
            {children}
        </Animated.View>
    );

    if (onPress) {
        return (
            <TouchableOpacity
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled}
                activeOpacity={1}
                accessibilityLabel={accessibilityLabel}
                accessibilityHint={accessibilityHint}
                accessibilityRole="button"
                accessible={true}
                style={styles.touchable}
            >
                {content}
            </TouchableOpacity>
        );
    }

    return content;
}

const styles = StyleSheet.create({
    touchable: {
        minHeight: 44, // Accessibility: minimum touch target
    },
    base: {
        borderRadius: layout.borderRadius.card,
        padding: spacing.lg,
    },
    disabled: {
        opacity: 0.38,
    },
});
