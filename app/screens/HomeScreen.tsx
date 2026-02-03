/**
 * HomeScreen - Material Design 3 Dashboard
 * Supports dark mode via ThemeContext
 */
import { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { useMedicationStore } from '../state';
import { spacing, typography, layout, useTheme } from '@app/theme';
import type { AppTabParamList } from '../navigation/AppNavigator';
import type { MedicationsStackParamList } from '../navigation/MedicationsStack';

// Navigation type for HomeScreen - can navigate to tab screens and nested stacks
type HomeScreenNavigationProp = CompositeNavigationProp<
    BottomTabNavigationProp<AppTabParamList, 'Home'>,
    NativeStackNavigationProp<MedicationsStackParamList>
>;

export function HomeScreen() {
    const navigation = useNavigation<HomeScreenNavigationProp>();
    const { colors } = useTheme();
    
    // Get raw state - don't call functions inside selectors
    const allMedications = useMedicationStore(s => s.medications);
    const doseRecords = useMedicationStore(s => s.doseRecords);
    const loadMedications = useMedicationStore(s => s.loadMedications);

    // Compute derived values with useMemo
    const medications = useMemo(
        () => allMedications.filter(med => med.isActive),
        [allMedications]
    );

    const adherenceRate = useMemo(() => {
        if (doseRecords.length === 0) return 0;
        const takenCount = doseRecords.filter(r => r.status === 'taken').length;
        return Math.round((takenCount / doseRecords.length) * 100);
    }, [doseRecords]);

    useEffect(() => {
        loadMedications();
    }, [loadMedications]);

    const greeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    return (
        <Screen scrollable padded>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={[styles.greeting, { color: colors.text }]}>{greeting()}</Text>
                    <Text style={[styles.date, { color: colors.textSecondary }]}>
                        {new Date().toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </Text>
                </View>
                <TouchableOpacity style={[styles.profileButton, { backgroundColor: colors.primaryContainer }]}>
                    <Text style={styles.profileIcon}>👤</Text>
                </TouchableOpacity>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsRow}>
                <Card variant="filled" style={styles.statCard}>
                    <Text style={[styles.statValue, { color: colors.primary }]}>{medications.length}</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Active Meds</Text>
                </Card>
                <Card variant="filled" style={styles.statCard}>
                    <Text style={[styles.statValue, { color: colors.success }]}>{adherenceRate}%</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Adherence</Text>
                </Card>
            </View>

            {/* Today's Medications */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Medications</Text>
            <Card variant="elevated" style={styles.medsCard}>
                {medications.slice(0, 3).map((med, index) => (
                    <View key={med.id} style={[styles.medRow, index < 2 && [styles.medRowBorder, { borderBottomColor: colors.outlineVariant }]]}>
                        <View style={[styles.medIcon, { backgroundColor: colors.primaryContainer }]}>
                            <Text>💊</Text>
                        </View>
                        <View style={styles.medInfo}>
                            <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                            <Text style={[styles.medDosage, { color: colors.textSecondary }]}>{med.dosage}</Text>
                        </View>
                        <TouchableOpacity 
                            style={[styles.checkButton, { backgroundColor: colors.successContainer }]}
                            onPress={async () => {
                                try {
                                    await useMedicationStore.getState().recordDose(med.id, new Date().toISOString());
                                } catch (error) {
                                    console.error('Failed to record dose', error);
                                }
                            }}
                        >
                            <Text style={[styles.checkIcon, { color: colors.success }]}>✓</Text>
                        </TouchableOpacity>
                    </View>
                ))}
                {medications.length === 0 && (
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>No medications for today</Text>
                )}
            </Card>

            {/* Recent Labs */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Labs</Text>
            <Card variant="outlined" style={styles.labsCard}>
                <View style={styles.labRow}>
                    <Text style={styles.labIcon}>🧪</Text>
                    <View style={styles.labInfo}>
                        <Text style={[styles.labName, { color: colors.text }]}>Hormone Panel</Text>
                        <Text style={[styles.labDate, { color: colors.textSecondary }]}>Jan 28, 2026</Text>
                    </View>
                    <View style={[styles.labBadge, { backgroundColor: colors.warningContainer }]}>
                        <Text style={[styles.labBadgeText, { color: colors.warning }]}>2 abnormal</Text>
                    </View>
                </View>
            </Card>

            {/* FAB */}
            <TouchableOpacity 
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => {
                    // Navigate to Meds tab and then to AddMedication
                    navigation.navigate('Meds');
                    // Use a small timeout to ensure tab navigation completes first
                    setTimeout(() => {
                        navigation.navigate('AddMedication');
                    }, 100);
                }}
                accessibilityLabel="Add medication"
                accessibilityRole="button"
            >
                <Text style={[styles.fabIcon, { color: colors.onPrimary }]}>+</Text>
            </TouchableOpacity>
        </Screen>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.xl,
        paddingTop: spacing.md,
    },
    greeting: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.headlineMedium,
        fontWeight: typography.weight.bold,
    },
    date: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyMedium,
        marginTop: spacing.xs,
    },
    profileButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileIcon: { fontSize: 18 },

    statsRow: {
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom: spacing.xl,
    },
    statCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.lg,
    },
    statValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.headlineLarge,
        fontWeight: typography.weight.bold,
    },
    statLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.labelMedium,
        marginTop: spacing.xs,
    },

    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.titleMedium,
        fontWeight: typography.weight.medium,
        marginBottom: spacing.md,
    },
    medsCard: { marginBottom: spacing.xl },
    medRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
    },
    medRowBorder: {
        borderBottomWidth: 1,
    },
    medIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    medInfo: { flex: 1 },
    medName: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.bodyLarge,
        fontWeight: typography.weight.medium,
    },
    medDosage: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodySmall,
    },
    checkButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkIcon: { fontWeight: 'bold' },
    emptyText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyMedium,
        textAlign: 'center',
        paddingVertical: spacing.lg,
    },

    labsCard: { marginBottom: spacing.xxl },
    labRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    labIcon: { fontSize: 24, marginRight: spacing.md },
    labInfo: { flex: 1 },
    labName: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.bodyLarge,
        fontWeight: typography.weight.medium,
    },
    labDate: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodySmall,
    },
    labBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.chip,
    },
    labBadgeText: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.labelSmall,
    },

    fab: {
        position: 'absolute',
        right: spacing.lg,
        bottom: spacing.xl,
        width: 56,
        height: 56,
        borderRadius: layout.borderRadius.fab,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 8,
            },
            android: { elevation: 6 },
            web: { boxShadow: '0px 4px 8px rgba(0,0,0,0.25)' } as any,
        }),
    },
    fabIcon: {
        fontSize: 28,
        fontWeight: 'bold',
    },
});
