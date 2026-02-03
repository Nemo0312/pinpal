/**
 * AddLabResultScreen - Add new lab results
 * Modal screen for entering lab test data
 * Supports dark mode via ThemeContext
 */
import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../components/Screen';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useLabResultStore } from '../state';
import { spacing, typography, layout, useTheme } from '@app/theme';

export function AddLabResultScreen() {
    const navigation = useNavigation();
    const { colors } = useTheme();
    const addLabResult = useLabResultStore(state => state.addLabResult);

    const [labName, setLabName] = useState('');
    const [provider, setProvider] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleClose = () => {
        navigation.goBack();
    };

    const handleSubmit = async () => {
        if (!labName.trim()) {
            if (Platform.OS === 'web') {
                window.alert('Please enter a lab name');
            } else {
                Alert.alert('Error', 'Please enter a lab name');
            }
            return;
        }

        setIsSubmitting(true);
        try {
            await addLabResult({
                labName: labName.trim(),
                provider: provider.trim() || 'Unknown Provider',
                date,
                orderedBy: provider.trim() || 'Unknown',
                biomarkers: [], // Will be added later
            });
            navigation.goBack();
        } catch (error) {
            if (Platform.OS === 'web') {
                window.alert('Failed to add lab result. Please try again.');
            } else {
                Alert.alert('Error', 'Failed to add lab result. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Screen scrollable padded>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity 
                    onPress={handleClose} 
                    style={[styles.closeButton, { backgroundColor: colors.surfaceContainerHigh }]}
                >
                    <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.text }]}>Add Lab Result</Text>
                <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
                <Input
                    label="Lab Test Name"
                    placeholder="e.g., Hormone Panel, Lipid Panel"
                    value={labName}
                    onChangeText={setLabName}
                    accessibilityLabel="Lab test name"
                />

                <View style={styles.inputSpacing} />

                <Input
                    label="Provider / Lab"
                    placeholder="e.g., Quest Diagnostics"
                    value={provider}
                    onChangeText={setProvider}
                    accessibilityLabel="Provider name"
                />

                <View style={styles.inputSpacing} />

                <Input
                    label="Date"
                    placeholder="YYYY-MM-DD"
                    value={date}
                    onChangeText={setDate}
                    accessibilityLabel="Lab date"
                />

                <View style={[styles.infoBox, { backgroundColor: colors.primaryContainer }]}>
                    <Text style={[styles.infoText, { color: colors.onPrimaryContainer }]}>
                        💡 You can add biomarkers and results after creating the lab entry.
                    </Text>
                </View>
            </ScrollView>

            {/* Actions */}
            <View style={[styles.actions, { borderTopColor: colors.outlineVariant }]}>
                <Button
                    label="Cancel"
                    variant="outlined"
                    onPress={handleClose}
                    style={styles.cancelButton}
                />
                <Button
                    label="Add Lab Result"
                    variant="filled"
                    onPress={handleSubmit}
                    loading={isSubmitting}
                    style={styles.submitButton}
                />
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    closeButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButtonText: {
        fontSize: 18,
    },
    title: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.titleLarge,
        fontWeight: typography.weight.bold,
    },
    placeholder: {
        width: 44,
    },
    form: {
        flex: 1,
    },
    inputSpacing: {
        height: spacing.lg,
    },
    infoBox: {
        padding: spacing.md,
        borderRadius: layout.borderRadius.md,
        marginTop: spacing.xl,
    },
    infoText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyMedium,
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.md,
        paddingTop: spacing.lg,
        borderTopWidth: 1,
    },
    cancelButton: {
        flex: 1,
    },
    submitButton: {
        flex: 2,
    },
});
