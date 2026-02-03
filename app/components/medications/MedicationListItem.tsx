/**
 * MedicationListItem - Material Design 3
 */
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { colors, spacing, typography, layout } from '@app/theme';
import type { Medication } from '@app/state';

interface MedicationListItemProps {
    medication: Medication;
    onPress?: () => void;
    onQuickDose?: () => void;
}

export function MedicationListItem({ medication, onPress, onQuickDose }: MedicationListItemProps) {
    return (
        <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <View style={[styles.icon, !medication.isActive && styles.iconInactive]}>
                    <Text style={styles.iconText}>💊</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.name} numberOfLines={1}>{medication.name}</Text>
                <Text style={styles.dosage}>{medication.dosage} • {medication.form}</Text>
                {medication.nextDose && (
                    <Text style={styles.nextDose}>{medication.nextDose}</Text>
                )}
            </View>

            <TouchableOpacity
                style={styles.checkButton}
                onPress={onQuickDose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
                <Text style={styles.checkIcon}>✓</Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.card,
        padding: spacing.lg,
        marginBottom: spacing.sm,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 3,
            },
            android: {
                elevation: 1,
            },
            web: {
                boxShadow: '0px 1px 3px rgba(0,0,0,0.08)',
            } as any,
        }),
    },
    iconContainer: {
        marginRight: spacing.md,
    },
    icon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.primaryContainer,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconInactive: {
        backgroundColor: colors.surfaceVariant,
    },
    iconText: {
        fontSize: 22,
    },
    content: {
        flex: 1,
    },
    name: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.bodyLarge,
        fontWeight: typography.weight.medium,
        color: colors.text,
        marginBottom: 2,
    },
    dosage: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodySmall,
        color: colors.textSecondary,
    },
    nextDose: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.labelSmall,
        color: colors.primary,
        marginTop: spacing.xs,
    },
    checkButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.successContainer,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: spacing.sm,
    },
    checkIcon: {
        fontSize: 18,
        color: colors.success,
        fontWeight: 'bold',
    },
});
