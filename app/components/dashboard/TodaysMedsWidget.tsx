import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '../Card';
import { Button } from '../Button';
import { colors, spacing, typography } from '@app/theme';

// Placeholder store hook (will use real one later)
const useMeds = () => [
    { id: '1', name: 'Testosterone Cypionate', dosage: '100mg', due: 'Today' },
    { id: '2', name: 'HCG', dosage: '500iu', due: 'Tomorrow' },
];

export function TodaysMedsWidget() {
    const meds = useMeds();

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>Upcoming Doses</Text>
            {meds.map((med) => (
                <Card key={med.id} style={styles.medCard}>
                    <View style={styles.medInfo}>
                        <Text style={styles.medName}>{med.name}</Text>
                        <Text style={styles.medDetails}>{med.dosage} • {med.due}</Text>
                    </View>
                    <Button
                        label="Log"
                        size="sm"
                        onPress={() => console.log('Log dose', med.id)}
                    />
                </Card>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.lg,
    },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
        marginBottom: spacing.md,
    },
    medCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    medInfo: {
        flex: 1,
    },
    medName: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.md,
        color: colors.text,
        marginBottom: spacing.xs,
    },
    medDetails: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
});
