import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { colors, spacing, layout } from '@app/theme';

interface CardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    variant?: 'elevated' | 'outlined' | 'flat';
    padding?: keyof typeof spacing;
}

export function Card({
    children,
    style,
    variant = 'elevated',
    padding = 'md'
}: CardProps) {
    return (
        <View style={[
            styles.base,
            styles[variant],
            { padding: spacing[padding] },
            style
        ]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.lg,
    },
    elevated: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
            },
            android: {
                elevation: 3,
            },
            web: {
                boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.1)',
            } as any,
        }),
    },
    outlined: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: 'transparent',
    },
    flat: {
        backgroundColor: colors.surface,
    },
});
