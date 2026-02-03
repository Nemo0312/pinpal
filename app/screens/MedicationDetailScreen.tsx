import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { colors, spacing, typography, layout } from '@app/theme';
import { Medication } from '../components/medications';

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
    adherenceHistory: [
        { date: 'Today', taken: false },
        { date: 'Yesterday', taken: true },
        { date: '2 days ago', taken: true },
        { date: '3 days ago', taken: true },
        { date: '4 days ago', taken: false },
    ],
};

export function MedicationDetailScreen() {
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
        (medication.adherenceHistory.filter(h => h.taken).length / medication.adherenceHistory.length) * 100
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Go back')}>
                    <Text style={styles.backButton}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Medication Details</Text>
                <TouchableOpacity onPress={handleEdit}>
                    <Text style={styles.editButton}>Edit</Text>
                </TouchableOpacity>
            </View>

            {/* Hero Section */}
            <View style={styles.heroSection}>
                <View style={styles.iconLarge}>
                    <Text style={styles.iconText}>💊</Text>
                </View>
                <Text style={styles.medicationName}>{medication.name}</Text>
                <Text style={styles.medicationDosage}>{medication.dosage} • {medication.form}</Text>
                <View style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusInactive]}>
                    <Text style={styles.statusText}>{isActive ? 'Active' : 'Inactive'}</Text>
                </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActions}>
                <Button
                    title="Record Dose"
                    onPress={handleRecordDose}
                    style={styles.recordButton}
                />
            </View>

            {/* Details Card */}
            <Card style={styles.detailCard}>
                <Text style={styles.sectionTitle}>Details</Text>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Category</Text>
                    <Text style={styles.detailValue}>{medication.category}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Frequency</Text>
                    <Text style={styles.detailValue}>{medication.frequency}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Next Dose</Text>
                    <Text style={[styles.detailValue, styles.detailValuePrimary]}>{medication.nextDose}</Text>
                </View>
                {medication.notes && (
                    <View style={styles.notesSection}>
                        <Text style={styles.detailLabel}>Notes</Text>
                        <Text style={styles.notesText}>{medication.notes}</Text>
                    </View>
                )}
            </Card>

            {/* Adherence Card */}
            <Card style={styles.detailCard}>
                <View style={styles.adherenceHeader}>
                    <Text style={styles.sectionTitle}>Adherence</Text>
                    <View style={styles.adherenceRate}>
                        <Text style={styles.adherenceRateValue}>{adherenceRate}%</Text>
                    </View>
                </View>
                <View style={styles.adherenceHistory}>
                    {medication.adherenceHistory.map((item, index) => (
                        <View key={index} style={styles.adherenceRow}>
                            <Text style={styles.adherenceDate}>{item.date}</Text>
                            <View style={[styles.adherenceStatus, item.taken && styles.adherenceStatusTaken]}>
                                <Text style={styles.adherenceStatusText}>{item.taken ? '✓' : '✕'}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            </Card>

            {/* Status Toggle */}
            <Card style={styles.detailCard}>
                <TouchableOpacity style={styles.toggleRow} onPress={handleToggleActive}>
                    <View>
                        <Text style={styles.toggleLabel}>{isActive ? 'Deactivate' : 'Activate'} Medication</Text>
                        <Text style={styles.toggleDescription}>
                            {isActive
                                ? 'Temporarily pause reminders and tracking'
                                : 'Resume reminders and tracking'
                            }
                        </Text>
                    </View>
                    <View style={[styles.toggle, isActive && styles.toggleActive]}>
                        <View style={[styles.toggleDot, isActive && styles.toggleDotActive]} />
                    </View>
                </TouchableOpacity>
            </Card>

            {/* Danger Zone */}
            <View style={styles.dangerZone}>
                <Button
                    title="Delete Medication"
                    variant="outline"
                    onPress={handleDelete}
                    style={styles.deleteButton}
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
        color: colors.text,
    },
    headerTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
    },
    editButton: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
        color: colors.primary,
    },
    heroSection: {
        alignItems: 'center',
        paddingVertical: spacing.lg,
    },
    iconLarge: {
        width: 80,
        height: 80,
        borderRadius: layout.borderRadius.lg,
        backgroundColor: colors.primary + '20',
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
        color: colors.text,
        marginBottom: spacing.xs,
    },
    medicationDosage: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        color: colors.textSecondary,
        marginBottom: spacing.md,
    },
    statusBadge: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.md,
    },
    statusActive: {
        backgroundColor: colors.success + '20',
    },
    statusInactive: {
        backgroundColor: colors.textMuted + '20',
    },
    statusText: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.text,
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
        color: colors.text,
        marginBottom: spacing.md,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    detailLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    detailValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.text,
    },
    detailValuePrimary: {
        color: colors.primary,
    },
    notesSection: {
        paddingTop: spacing.md,
    },
    notesText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.text,
        marginTop: spacing.xs,
        lineHeight: 20,
    },
    adherenceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    adherenceRate: {
        backgroundColor: colors.success + '20',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.md,
    },
    adherenceRateValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
        color: colors.success,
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
        borderBottomColor: colors.border,
    },
    adherenceDate: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    adherenceStatus: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.error + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    adherenceStatusTaken: {
        backgroundColor: colors.success + '20',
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
        color: colors.text,
    },
    toggleDescription: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        marginTop: 2,
    },
    toggle: {
        width: 50,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.textMuted,
        justifyContent: 'center',
        paddingHorizontal: 2,
    },
    toggleActive: {
        backgroundColor: colors.primary,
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
        borderColor: colors.error,
    },
});
