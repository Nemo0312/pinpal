import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Platform, Alert } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

interface SettingsState {
    darkMode: boolean;
    notifications: boolean;
    biometricLock: boolean;
    reminderSound: boolean;
}

export function SettingsScreen() {
    const [settings, setSettings] = useState<SettingsState>({
        darkMode: true,
        notifications: true,
        biometricLock: false,
        reminderSound: true,
    });

    const updateSetting = (key: keyof SettingsState) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleExportData = () => {
        console.log('Export data');
        // TODO: Implement export
    };

    const handleImportData = () => {
        console.log('Import data');
        // TODO: Implement import
    };

    const handleDeleteAllData = () => {
        if (Platform.OS === 'web') {
            if (window.confirm('Are you ABSOLUTELY sure? This will delete all your data permanently.')) {
                console.log('Deleting all data');
            }
        } else {
            Alert.alert(
                'Delete All Data',
                'This action cannot be undone. All medications, lab results, and history will be permanently deleted.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete Everything', style: 'destructive', onPress: () => console.log('Deleting') },
                ]
            );
        }
    };

    const renderToggle = (label: string, description: string, key: keyof SettingsState) => (
        <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>{label}</Text>
                <Text style={styles.settingDescription}>{description}</Text>
            </View>
            <Switch
                value={settings[key]}
                onValueChange={() => updateSetting(key)}
                trackColor={{ false: colors.surface, true: colors.primary }}
                thumbColor="#fff"
            />
        </View>
    );

    const renderButton = (label: string, onPress: () => void, destructive = false) => (
        <TouchableOpacity style={styles.settingButton} onPress={onPress}>
            <Text style={[styles.settingButtonText, destructive && styles.settingButtonDestructive]}>{label}</Text>
            <Text style={styles.chevron}>→</Text>
        </TouchableOpacity>
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <Text style={styles.title}>Settings</Text>
            </View>

            <Text style={styles.sectionTitle}>Appearance</Text>
            <Card style={styles.section}>
                {renderToggle('Dark Mode', 'Use dark theme throughout the app', 'darkMode')}
            </Card>

            <Text style={styles.sectionTitle}>Notifications</Text>
            <Card style={styles.section}>
                {renderToggle('Push Notifications', 'Receive medication reminders', 'notifications')}
                {renderToggle('Reminder Sounds', 'Play sound with notifications', 'reminderSound')}
            </Card>

            <Text style={styles.sectionTitle}>Privacy & Security</Text>
            <Card style={styles.section}>
                {renderToggle('Biometric Lock', 'Require Face ID or fingerprint', 'biometricLock')}
            </Card>

            <Text style={styles.sectionTitle}>Data</Text>
            <Card style={styles.section}>
                {renderButton('Export Data', handleExportData)}
                {renderButton('Import Data', handleImportData)}
            </Card>

            <Text style={styles.sectionTitle}>Danger Zone</Text>
            <Card style={[styles.section, styles.dangerSection]}>
                {renderButton('Delete All Data', handleDeleteAllData, true)}
            </Card>

            <View style={styles.footer}>
                <Text style={styles.version}>PinPal v1.0.0</Text>
                <Text style={styles.copyright}>Made with ❤️ for your health</Text>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: 0 },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
    title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
        paddingHorizontal: spacing.lg,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    section: { marginHorizontal: spacing.lg },
    dangerSection: { borderColor: colors.error, borderWidth: 1 },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    settingInfo: { flex: 1, marginRight: spacing.md },
    settingLabel: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.md, color: colors.text },
    settingDescription: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, marginTop: 2 },
    settingButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    settingButtonText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.md, color: colors.text },
    settingButtonDestructive: { color: colors.error },
    chevron: { fontSize: 16, color: colors.textSecondary },
    footer: { alignItems: 'center', paddingVertical: spacing.xxl },
    version: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textMuted },
    copyright: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textMuted, marginTop: spacing.xs },
});
