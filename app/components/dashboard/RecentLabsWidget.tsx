import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../Card';
import { colors, spacing, typography } from '@app/theme';

export function RecentLabsWidget() {
    const recentLabs = [
        { id: '1', test: 'Total Testosterone', value: '850 ng/dL', date: '2 days ago', status: 'normal' },
        { id: '2', test: 'Estradiol', value: '45 pg/mL', date: '2 days ago', status: 'high' },
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>Recent Labs</Text>
            {recentLabs.map((lab) => (
                <Card key={lab.id} style={styles.labCard} padding="sm">
                    <View>
                        <Text style={styles.labTest}>{lab.test}</Text>
                        <Text style={styles.labDate}>{lab.date}</Text>
                    </View>
                    <View style={styles.labValueContainer}>
                        <Text style={[
                            styles.labValue,
                            lab.status === 'high' ? { color: colors.warning } : { color: colors.success }
                        ]}>
                            {lab.value}
                        </Text>
                    </View>
                </Card>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.xl, // Last item, more padding
    },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
        marginBottom: spacing.md,
    },
    labCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    labTest: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.md,
        color: colors.text,
    },
    labDate: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.xs,
        color: colors.textSecondary,
        marginTop: 2,
    },
    labValueContainer: {
        alignItems: 'flex-end',
    },
    labValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
    },
});
