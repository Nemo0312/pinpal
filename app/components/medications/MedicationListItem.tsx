/**
 * MedicationListItem - Material Design 3
 * Supports dark mode via ThemeContext
 */
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { spacing, typography, layout, useTheme } from '@app/theme';
import type { Medication } from '@app/state';

interface MedicationListItemProps {
    medication: Medication;
    onPress?: () => void;
    onQuickDose?: () => void;
}

export function MedicationListItem({ medication, onPress, onQuickDose }: MedicationListItemProps) {
    const { colors, isDark } = useTheme();
    
    return (
        <TouchableOpacity
            style={[
                styles.container, 
                { backgroundColor: colors.surface },
                isDark && styles.containerDark
            ]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <View style={[
                    styles.icon, 
                    { backgroundColor: colors.primaryContainer },
                    !medication.isActive && { backgroundColor: colors.surfaceVariant }
                ]}>
                    <Text style={styles.iconText}>💊</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{medication.name}</Text>
                <Text style={[styles.dosage, { color: colors.textSecondary }]}>{medication.dosage} • {medication.form}</Text>
                {medication.nextDose && (
                    <Text style={[styles.nextDose, { color: colors.primary }]}>{medication.nextDose}</Text>
                )}
            </View>

            <TouchableOpacity
                style={[styles.checkButton, { backgroundColor: colors.successContainer }]}
                onPress={onQuickDose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
                <Text style={[styles.checkIcon, { color: colors.success }]}>✓</Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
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
    containerDark: {
        ...Platform.select({
            web: {
                boxShadow: '0px 1px 3px rgba(0,0,0,0.3)',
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
        justifyContent: 'center',
        alignItems: 'center',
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
        marginBottom: 2,
    },
    dosage: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodySmall,
    },
    nextDose: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.labelSmall,
        marginTop: spacing.xs,
    },
    checkButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: spacing.sm,
    },
    checkIcon: {
        fontSize: 18,
        fontWeight: 'bold',
    },
});
