import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { spacing, typography, layout, useTheme } from '@app/theme';
import { Medication } from '../state';

// Mock data for demonstration
const mockMedication: Medication & {
    notes: string;
    frequency: string;
    adherenceHistory: { date: string; taken: boolean }[];
} = {
    id: '1',
    name: 'Testosterone Cypionate',
    dosage: '200mg/mL',
    form: 'Injection',
    category: 'Hormone',
    nextDose: 'Today, 8:00 PM',
    isActive: true,
    notes: 'Inject into thigh or glute. Rotate injection sites.',
    frequency: 'Twice Weekly',
    times: ['09:00'],
    reminders: true,
    createdAt: new Date().toISOString(),
    adherenceHistory: [
        { date: 'Today', taken: false },
        { date: 'Yesterday', taken: true },
        { date: '2 days ago', taken: true },
        { date: '3 days ago', taken: true },
        { date: '4 days ago', taken: false },
    ],
};

export function MedicationDetailScreen() {
    const { colors } = useTheme();
    const [medication] = useState(mockMedication);
    const [isActive, setIsActive] = useState(medication.isActive);

    const handleRecordDose = () => {
        console.log('Recording dose for:', medication.id);
        // TODO: Record dose with Zustand store
    };

    const handleToggleActive = () => {
        setIsActive(!isActive);
        console.log('Toggling medication active state:', !isActive);
        // TODO: Update medication status in Zustand store
    };

    const handleEdit = () => {
        console.log('Navigate to edit medication');
        // TODO: Navigate to AddMedicationScreen in edit mode
    };

    const handleDelete = () => {
        if (Platform.OS === 'web') {
            if (window.confirm('Are you sure you want to delete this medication?')) {
                console.log('Deleting medication:', medication.id);
            }
        } else {
            Alert.alert(
                'Delete Medication',
                'Are you sure you want to delete this medication? This action cannot be undone.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => console.log('Deleting') },
                ]
            );
        }
    };

    const adherenceRate = Math.round(
        (medication.adherenceHistory.filter((h: { taken: boolean }) => h.taken).length / medication.adherenceHistory.length) * 100
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Go back')}>
                    <Text style={[styles.backButton, { color: colors.text }]}>←</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Medication Details</Text>
                <TouchableOpacity onPress={handleEdit}>
                    <Text style={[styles.editButton, { color: colors.primary }]}>Edit</Text>
                </TouchableOpacity>
            </View>

            {/* Hero Section */}
            <View style={styles.heroSection}>
                <View style={[styles.iconLarge, { backgroundColor: colors.primaryContainer }]}>
                    <Text style={styles.iconText}>💊</Text>
                </View>
                <Text style={[styles.medicationName, { color: colors.text }]}>{medication.name}</Text>
                <Text style={[styles.medicationDosage, { color: colors.textSecondary }]}>{medication.dosage} • {medication.form}</Text>
                <View style={[
                    styles.statusBadge, 
                    isActive ? { backgroundColor: colors.successContainer } : { backgroundColor: colors.surfaceContainerHigh }
                ]}>
                    <Text style={[
                        styles.statusText, 
                        isActive ? { color: colors.success } : { color: colors.textMuted }
                    ]}>{isActive ? 'Active' : 'Inactive'}</Text>
                </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActions}>
                <Button
                    label="Record Dose"
                    onPress={handleRecordDose}
                    style={styles.recordButton}
                />
            </View>

            {/* Details Card */}
            <Card style={styles.detailCard}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Details</Text>
                <View style={[styles.detailRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Category</Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>{medication.category}</Text>
                </View>
                <View style={[styles.detailRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Frequency</Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>{medication.frequency}</Text>
                </View>
                <View style={[styles.detailRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Next Dose</Text>
                    <Text style={[styles.detailValue, { color: colors.primary }]}>{medication.nextDose}</Text>
                </View>
                {medication.notes && (
                    <View style={styles.notesSection}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Notes</Text>
                        <Text style={[styles.notesText, { color: colors.text }]}>{medication.notes}</Text>
                    </View>
                )}
            </Card>

            {/* Adherence Card */}
            <Card style={styles.detailCard}>
                <View style={styles.adherenceHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Adherence</Text>
                    <View style={[styles.adherenceRate, { backgroundColor: colors.successContainer }]}>
                        <Text style={[styles.adherenceRateValue, { color: colors.success }]}>{adherenceRate}%</Text>
                    </View>
                </View>
                <View style={styles.adherenceHistory}>
                    {medication.adherenceHistory.map((item: { date: string; taken: boolean }, index: number) => (
                        <View key={index} style={[styles.adherenceRow, { borderBottomColor: colors.outlineVariant }]}>
                            <Text style={[styles.adherenceDate, { color: colors.textSecondary }]}>{item.date}</Text>
                            <View style={[
                                styles.adherenceStatus, 
                                item.taken ? { backgroundColor: colors.successContainer } : { backgroundColor: colors.errorContainer }
                            ]}>
                                <Text style={[
                                    styles.adherenceStatusText,
                                    item.taken ? { color: colors.success } : { color: colors.error }
                                ]}>{item.taken ? '✓' : '✕'}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            </Card>

            {/* Status Toggle */}
            <Card style={styles.detailCard}>
                <TouchableOpacity style={styles.toggleRow} onPress={handleToggleActive}>
                    <View>
                        <Text style={[styles.toggleLabel, { color: colors.text }]}>{isActive ? 'Deactivate' : 'Activate'} Medication</Text>
                        <Text style={[styles.toggleDescription, { color: colors.textSecondary }]}>
                            {isActive
                                ? 'Temporarily pause reminders and tracking'
                                : 'Resume reminders and tracking'
                            }
                        </Text>
                    </View>
                    <View style={[styles.toggle, { backgroundColor: isActive ? colors.primary : colors.surfaceContainerHigh }]}>
                        <View style={[styles.toggleDot, isActive && styles.toggleDotActive]} />
                    </View>
                </TouchableOpacity>
            </Card>

            {/* Danger Zone */}
            <View style={styles.dangerZone}>
                <Button
                    label="Delete Medication"
                    variant="outlined"
                    onPress={handleDelete}
                    style={{ borderColor: colors.error }}
                    textStyle={{ color: colors.error }}
                />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: {
        paddingHorizontal: 0,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    backButton: {
        fontSize: 24,
    },
    headerTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
    },
    editButton: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
    },
    heroSection: {
        alignItems: 'center',
        paddingVertical: spacing.lg,
    },
    iconLarge: {
        width: 80,
        height: 80,
        borderRadius: layout.borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    iconText: {
        fontSize: 40,
    },
    medicationName: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xxl,
        marginBottom: spacing.xs,
    },
    medicationDosage: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        marginBottom: spacing.md,
    },
    statusBadge: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.md,
    },
    statusText: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
    },
    quickActions: {
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.lg,
    },
    recordButton: {
        width: '100%',
    },
    detailCard: {
        marginHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        marginBottom: spacing.md,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
    },
    detailLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    detailValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
    },
    notesSection: {
        paddingTop: spacing.md,
    },
    notesText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        marginTop: spacing.xs,
        lineHeight: 20,
    },
    adherenceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    adherenceRate: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.md,
    },
    adherenceRateValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
    },
    adherenceHistory: {
        marginTop: spacing.md,
    },
    adherenceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
    },
    adherenceDate: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    adherenceStatus: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    adherenceStatusText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    toggleLabel: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
    },
    toggleDescription: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        marginTop: 2,
    },
    toggle: {
        width: 50,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        paddingHorizontal: 2,
    },
    toggleDot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#fff',
    },
    toggleDotActive: {
        alignSelf: 'flex-end',
    },
    dangerZone: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xl,
    },
    deleteButton: {
    },
});
