import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

const mockStats = {
    adherence: {
        weekly: 92,
        monthly: 88,
        allTime: 85,
    },
    streaks: {
        current: 7,
        longest: 21,
    },
    medications: {
        total: 4,
        active: 3,
        dosesTaken: 156,
    },
    labs: {
        total: 12,
        lastDate: 'Jan 28, 2026',
    },
};

export function StatsScreen() {
    const renderStatCard = (title: string, value: string | number, subtitle?: string, color?: string) => (
        <Card style={styles.statCard}>
            <Text style={styles.statTitle}>{title}</Text>
            <Text style={[styles.statValue, color ? { color } : undefined]}>{value}</Text>
            {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
        </Card>
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <Text style={styles.title}>Statistics</Text>
            </View>

            <Text style={styles.sectionTitle}>Adherence</Text>
            <View style={styles.statRow}>
                {renderStatCard('This Week', `${mockStats.adherence.weekly}%`, undefined, colors.success)}
                {renderStatCard('This Month', `${mockStats.adherence.monthly}%`)}
                {renderStatCard('All Time', `${mockStats.adherence.allTime}%`)}
            </View>

            <Text style={styles.sectionTitle}>Streaks</Text>
            <View style={styles.statRow}>
                {renderStatCard('Current', `${mockStats.streaks.current} days`, '🔥 Keep it up!', colors.warning)}
                {renderStatCard('Longest', `${mockStats.streaks.longest} days`, 'Personal best', colors.info)}
            </View>

            <Text style={styles.sectionTitle}>Medications</Text>
            <Card style={styles.fullCard}>
                <View style={styles.fullCardRow}>
                    <View style={styles.fullCardItem}>
                        <Text style={styles.fullCardValue}>{mockStats.medications.total}</Text>
                        <Text style={styles.fullCardLabel}>Total</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.fullCardItem}>
                        <Text style={[styles.fullCardValue, { color: colors.success }]}>{mockStats.medications.active}</Text>
                        <Text style={styles.fullCardLabel}>Active</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.fullCardItem}>
                        <Text style={styles.fullCardValue}>{mockStats.medications.dosesTaken}</Text>
                        <Text style={styles.fullCardLabel}>Doses Taken</Text>
                    </View>
                </View>
            </Card>

            <Text style={styles.sectionTitle}>Lab Results</Text>
            <Card style={styles.fullCard}>
                <View style={styles.fullCardRow}>
                    <View style={styles.fullCardItem}>
                        <Text style={styles.fullCardValue}>{mockStats.labs.total}</Text>
                        <Text style={styles.fullCardLabel}>Total Labs</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.fullCardItem}>
                        <Text style={[styles.fullCardValue, { fontSize: typography.size.lg }]}>{mockStats.labs.lastDate}</Text>
                        <Text style={styles.fullCardLabel}>Last Result</Text>
                    </View>
                </View>
            </Card>
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: 0 },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
    title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        paddingHorizontal: spacing.lg,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    statRow: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
    },
    statCard: {
        flex: 1,
        alignItems: 'center',
    },
    statTitle: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textSecondary },
    statValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text, marginTop: spacing.xs },
    statSubtitle: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textMuted, marginTop: spacing.xs },
    fullCard: { marginHorizontal: spacing.lg },
    fullCardRow: { flexDirection: 'row', justifyContent: 'space-around' },
    fullCardItem: { alignItems: 'center', flex: 1, paddingVertical: spacing.sm },
    fullCardValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text },
    fullCardLabel: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, marginTop: spacing.xs },
    divider: { width: 1, backgroundColor: colors.border },
});
