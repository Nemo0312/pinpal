import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Screen } from '../components/Screen';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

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

    const handleSave = () => {
        console.log('Saving medication:', formData);
        // TODO: Save to Zustand store and navigate back
    };

    const renderStepIndicator = () => (
        <View style={styles.stepIndicator}>
            {[1, 2, 3].map((s) => (
                <View key={s} style={styles.stepRow}>
                    <View style={[styles.stepDot, step >= s && styles.stepDotActive]} />
                    {s < 3 && <View style={[styles.stepLine, step > s && styles.stepLineActive]} />}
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
                    style={[styles.optionButton, selectedValue === option && styles.optionButtonActive]}
                    onPress={() => onSelect(option)}
                >
                    <Text style={[styles.optionText, selectedValue === option && styles.optionTextActive]}>
                        {option}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );

    const renderStep1 = () => (
        <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Basic Information</Text>
            <Text style={styles.stepSubtitle}>Enter medication details</Text>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Medication Name *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., Testosterone Cypionate"
                    placeholderTextColor={colors.textMuted}
                    value={formData.name}
                    onChangeText={(v) => updateField('name', v)}
                />
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Dosage *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g., 200mg/mL"
                    placeholderTextColor={colors.textMuted}
                    value={formData.dosage}
                    onChangeText={(v) => updateField('dosage', v)}
                />
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Form *</Text>
                {renderOptionButton(FORM_OPTIONS, formData.form, (v) => updateField('form', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Category</Text>
                {renderOptionButton(CATEGORY_OPTIONS, formData.category, (v) => updateField('category', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Notes</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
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
            <Text style={styles.stepTitle}>Schedule</Text>
            <Text style={styles.stepSubtitle}>How often do you take this medication?</Text>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Frequency *</Text>
                {renderOptionButton(FREQUENCY_OPTIONS, formData.frequency, (v) => updateField('frequency', v))}
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.label}>Reminders</Text>
                <TouchableOpacity
                    style={styles.toggleRow}
                    onPress={() => updateField('reminders', !formData.reminders)}
                >
                    <Text style={styles.toggleLabel}>Enable reminders</Text>
                    <View style={[styles.toggle, formData.reminders && styles.toggleActive]}>
                        <View style={[styles.toggleDot, formData.reminders && styles.toggleDotActive]} />
                    </View>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep3 = () => (
        <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Review</Text>
            <Text style={styles.stepSubtitle}>Confirm your medication details</Text>

            <Card style={styles.reviewCard}>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Name</Text>
                    <Text style={styles.reviewValue}>{formData.name || '—'}</Text>
                </View>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Dosage</Text>
                    <Text style={styles.reviewValue}>{formData.dosage || '—'}</Text>
                </View>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Form</Text>
                    <Text style={styles.reviewValue}>{formData.form || '—'}</Text>
                </View>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Category</Text>
                    <Text style={styles.reviewValue}>{formData.category || '—'}</Text>
                </View>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Frequency</Text>
                    <Text style={styles.reviewValue}>{formData.frequency || '—'}</Text>
                </View>
                <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Reminders</Text>
                    <Text style={styles.reviewValue}>{formData.reminders ? 'Enabled' : 'Disabled'}</Text>
                </View>
                {formData.notes && (
                    <View style={[styles.reviewRow, styles.reviewRowNotes]}>
                        <Text style={styles.reviewLabel}>Notes</Text>
                        <Text style={[styles.reviewValue, styles.reviewNotes]}>{formData.notes}</Text>
                    </View>
                )}
            </Card>
        </View>
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Close')}>
                    <Text style={styles.closeButton}>✕</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Add Medication</Text>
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
        color: colors.textSecondary,
    },
    headerTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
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
        backgroundColor: colors.surface,
    },
    stepDotActive: {
        backgroundColor: colors.primary,
    },
    stepLine: {
        width: 60,
        height: 2,
        backgroundColor: colors.surface,
        marginHorizontal: spacing.xs,
    },
    stepLineActive: {
        backgroundColor: colors.primary,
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
        color: colors.text,
        marginBottom: spacing.xs,
    },
    stepSubtitle: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        marginBottom: spacing.lg,
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        marginBottom: spacing.sm,
    },
    input: {
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        color: colors.text,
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
        backgroundColor: colors.surface,
    },
    optionButtonActive: {
        backgroundColor: colors.primary,
    },
    optionText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    optionTextActive: {
        color: '#fff',
        fontFamily: typography.fontFamily.bold,
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.md,
        padding: spacing.md,
    },
    toggleLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        color: colors.text,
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
    reviewCard: {
        marginTop: spacing.md,
    },
    reviewRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    reviewRowNotes: {
        flexDirection: 'column',
        borderBottomWidth: 0,
    },
    reviewLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    reviewValue: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.text,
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
