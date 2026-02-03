/**
 * Material Design 3 Card
 * Elevated, Filled, or Outlined variants with proper shadows
 */
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { colors, spacing, layout } from '@app/theme';

interface CardProps {
    children: React.ReactNode;
    variant?: 'elevated' | 'filled' | 'outlined';
    style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = 'elevated', style }: CardProps) {
    const variantStyle =
        variant === 'elevated' ? styles.elevated :
            variant === 'outlined' ? styles.outlined :
                styles.filled;

    return (
        <View style={[styles.base, variantStyle, style]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        borderRadius: layout.borderRadius.card,
        padding: spacing.lg,
    },

    // Elevated Card (default)
    elevated: {
        backgroundColor: colors.surface,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
            },
            android: {
                elevation: 2,
            },
            web: {
                boxShadow: '0px 1px 2px rgba(0,0,0,0.1), 0px 1px 3px rgba(0,0,0,0.08)',
            } as any,
        }),
    },

    // Filled Card
    filled: {
        backgroundColor: colors.surfaceContainerHigh,
    },

    // Outlined Card
    outlined: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
    },
});
