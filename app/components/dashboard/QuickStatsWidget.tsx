import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../Card';
import { colors, spacing, typography } from '@app/theme';

export function QuickStatsWidget() {
    // Placeholder data - connect to store later
    const stats = [
        { label: 'Streak', value: '12 Days', color: colors.success },
        { label: 'Total', value: '45', color: colors.primary },
        { label: 'Next', value: '2 hrs', color: colors.warning },
    ];

    return (
        <Card style={styles.container}>
            <Text style={styles.title}>Quick Stats</Text>
            <View style={styles.statsRow}>
                {stats.map((stat, index) => (
                    <View key={index} style={styles.statItem}>
                        <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                    </View>
                ))}
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.lg,
        backgroundColor: 'red', // DEBUG
    },
    title: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
        color: colors.text,
        marginBottom: spacing.md,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        marginBottom: spacing.xs,
    },
    statLabel: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.xs,
        color: colors.textSecondary,
    },
});
