/**
 * AddMedicationScreen - Material Design 3
 * Multi-step form for adding medications
 * Supports dark mode via ThemeContext
 */
import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../components/Screen';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useMedicationStore } from '../state';
import { spacing, typography, layout, useTheme } from '@app/theme';

type Step = 1 | 2 | 3;

interface MedicationFormData {
    name: string;
    dosage: string;
    form: string;
    category: string;
    notes: string;
    frequency: string;
    times: string[];
    reminders: boolean;
}

const FORM_OPTIONS = ['Tablet', 'Capsule', 'Injection', 'Cream', 'Patch', 'Liquid', 'Other'];
const CATEGORY_OPTIONS = ['Hormone', 'AI', 'Supplement', 'Prescription', 'OTC', 'Other'];
const FREQUENCY_OPTIONS = ['Daily', 'Every Other Day', 'Twice Weekly', 'Weekly', 'Bi-Weekly', 'Monthly'];

export function AddMedicationScreen() {
    const navigation = useNavigation();
    const { colors } = useTheme();
    const [step, setStep] = useState<Step>(1);
    const [formData, setFormData] = useState<MedicationFormData>({
        name: '',
        dosage: '',
        form: '',
        category: '',
        notes: '',
        frequency: '',
        times: [],
        reminders: true,
    });

    const updateField = (field: keyof MedicationFormData, value: string | string[] | boolean) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const canProceed = () => {
        if (step === 1) {
            return formData.name.trim() && formData.dosage.trim() && formData.form;
        }
        if (step === 2) {
            return formData.frequency;
        }
        return true;
    };

    const handleNext = () => {
        if (step < 3) {
            setStep((step + 1) as Step);
        }
    };

    const handleBack = () => {
        if (step > 1) {
            setStep((step - 1) as Step);
        }
    };

    const addMedication = useMedicationStore(state => state.addMedication);

    const handleSave = async () => {
        try {
            await addMedication({
                name: formData.name,
                dosage: formData.dosage,
                form: formData.form,
                category: formData.category,
                frequency: formData.frequency,
                times: ['09:00'], // Default time if not specified
                notes: formData.notes,
                reminders: formData.reminders,
                isActive: true, // Default to active
            });
            navigation.goBack();
        } catch (error) {
            console.error('Failed to save medication:', error);
            if (Platform.OS === 'web') {
                window.alert('Failed to save medication');
            } else {
                // Using simple alert for now, could import Alert from react-native
                alert('Failed to save medication');
            }
        }
    };

    const renderStepIndicator = () => (
        <View style={styles.stepIndicator}>
            {[1, 2, 3].map((s) => (
                <View key={s} style={styles.stepRow}>
                    <View style={[
                        styles.stepDot, 
                        { backgroundColor: colors.surfaceContainerHigh },
                        step >= s && { backgroundColor: colors.primary }
                    ]} />
                    {s < 3 && (
                        <View style={[
                            styles.stepLine, 
                            { backgroundColor: colors.surfaceContainerHigh },
                            step > s && { backgroundColor: colors.primary }
                        ]} />
                    )}
                </View>
            ))}
        </View>
    );

    const renderOptionButton = (
        options: string[],
        selectedValue: string,
        onSelect: (value: string) => void
    ) => (
        <View style={styles.optionsGrid}>
            {options.map((option) => (
                <TouchableOpacity
                    key={option}
                    style={[
                        styles.optionButton, 
                        { backgroundColor: colors.surfaceContainerHigh },
                        selectedValue === option && { backgroundColor: colors.primary }
                    ]}
                    onPress={() => onSelect(option)}
                >
                    <Text style={[
                        styles.optionText, 
                        { color: colors.text },
                        selectedValue === option && { color: colors.onPrimary }
                    ]}>
                        {option}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );

    const renderStep1 = () => (
        <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>Basic Information</Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>Enter medication details</Text>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Medication Name *</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.surfaceContainerHigh, color: colors.text }]}
                    placeholder="e.g., Testosterone Cypionate"
                    placeholderTextColor={colors.textMuted}
                    value={formData.name}
                    onChangeText={(v) => updateField('name', v)}
                />
            </View>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Dosage *</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.surfaceContainerHigh, color: colors.text }]}
                    placeholder="e.g., 200mg/mL"
                    placeholderTextColor={colors.textMuted}
                    value={formData.dosage}
                    onChangeText={(v) => updateField('dosage', v)}
                />
            </View>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Form *</Text>
                {renderOptionButton(FORM_OPTIONS, formData.form, (v) => updateField('form', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Category</Text>
                {renderOptionButton(CATEGORY_OPTIONS, formData.category, (v) => updateField('category', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
                <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.surfaceContainerHigh, color: colors.text }]}
                    placeholder="Any additional notes..."
                    placeholderTextColor={colors.textMuted}
                    value={formData.notes}
                    onChangeText={(v) => updateField('notes', v)}
                    multiline
                    numberOfLines={3}
                />
            </View>
        </View>
    );

    const renderStep2 = () => (
        <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>Schedule</Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>How often do you take this medication?</Text>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Frequency *</Text>
                {renderOptionButton(FREQUENCY_OPTIONS, formData.frequency, (v) => updateField('frequency', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Reminders</Text>
                <TouchableOpacity
                    style={[styles.toggleRow, { backgroundColor: colors.surfaceContainerHigh }]}
                    onPress={() => updateField('reminders', !formData.reminders)}
                >
                    <Text style={[styles.toggleLabel, { color: colors.text }]}>Enable reminders</Text>
                    <View style={[
                        styles.toggle, 
                        { backgroundColor: colors.outlineVariant },
                        formData.reminders && { backgroundColor: colors.primary }
                    ]}>
                        <View style={[styles.toggleDot, formData.reminders && styles.toggleDotActive]} />
                    </View>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep3 = () => (
        <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>Review</Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>Confirm your medication details</Text>

            <Card style={styles.reviewCard}>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Name</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.name || '—'}</Text>
                </View>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Dosage</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.dosage || '—'}</Text>
                </View>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Form</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.form || '—'}</Text>
                </View>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Category</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.category || '—'}</Text>
                </View>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Frequency</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.frequency || '—'}</Text>
                </View>
                <View style={[styles.reviewRow, { borderBottomColor: colors.outlineVariant }]}>
                    <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Reminders</Text>
                    <Text style={[styles.reviewValue, { color: colors.text }]}>{formData.reminders ? 'Enabled' : 'Disabled'}</Text>
                </View>
                {formData.notes && (
                    <View style={[styles.reviewRow, styles.reviewRowNotes]}>
                        <Text style={[styles.reviewLabel, { color: colors.textSecondary }]}>Notes</Text>
                        <Text style={[styles.reviewValue, styles.reviewNotes, { color: colors.text }]}>{formData.notes}</Text>
                    </View>
                )}
            </Card>
        </View>
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Close')}>
                    <Text style={[styles.closeButton, { color: colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Add Medication</Text>
                <View style={{ width: 24 }} />
            </View>

            {renderStepIndicator()}

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
            </ScrollView>

            <View style={styles.footer}>
                {step > 1 && (
                    <Button
                        label="Back"
                        variant="outlined"
                        onPress={handleBack}
                        style={styles.footerButton}
                    />
                )}
                {step < 3 ? (
                    <Button
                        label="Next"
                        onPress={handleNext}
                        disabled={!canProceed()}
                        style={[styles.footerButton, step === 1 && styles.footerButtonFull]}
                    />
                ) : (
                    <Button
                        label="Save Medication"
                        onPress={handleSave}
                        style={styles.footerButton}
                    />
                )}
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
    closeButton: {
        fontSize: 24,
    },
    headerTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
    },
    stepIndicator: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.lg,
    },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stepDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    stepLine: {
        width: 60,
        height: 2,
        marginHorizontal: spacing.xs,
    },
    content: {
        flex: 1,
        paddingHorizontal: spacing.lg,
    },
    stepContent: {
        paddingBottom: spacing.xl,
    },
    stepTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xl,
        marginBottom: spacing.xs,
    },
    stepSubtitle: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        marginBottom: spacing.lg,
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.sm,
        marginBottom: spacing.sm,
    },
    input: {
        borderRadius: layout.borderRadius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        ...Platform.select({
            web: {
                outlineStyle: 'none',
            } as any,
        }),
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    optionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    optionButton: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: layout.borderRadius.md,
    },
    optionText: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.sm,
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: layout.borderRadius.md,
        padding: spacing.md,
    },
    toggleLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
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
    reviewCard: {
        marginTop: spacing.md,
    },
    reviewRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
    },
    reviewRowNotes: {
        flexDirection: 'column',
        borderBottomWidth: 0,
    },
    reviewLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    reviewValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
    },
    reviewNotes: {
        marginTop: spacing.xs,
        fontFamily: typography.fontFamily.regular,
    },
    footer: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        gap: spacing.md,
    },
    footerButton: {
        flex: 1,
    },
    footerButtonFull: {
        flex: 1,
    },
});
