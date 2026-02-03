import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Platform, Alert } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { useTheme, ThemeMode } from '@app/theme';
import { spacing, typography, layout } from '@app/theme';

interface SettingsState {
    notifications: boolean;
    biometricLock: boolean;
    reminderSound: boolean;
}

export function SettingsScreen() {
    const { colors, mode, setMode, isDark } = useTheme();
    
    const [settings, setSettings] = useState<SettingsState>({
        notifications: true,
        biometricLock: false,
        reminderSound: true,
    });

    const updateSetting = (key: keyof SettingsState) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleThemeModeChange = (newMode: ThemeMode) => {
        setMode(newMode);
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
        <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
            <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>{description}</Text>
            </View>
            <Switch
                value={settings[key]}
                onValueChange={() => updateSetting(key)}
                trackColor={{ false: colors.surface, true: colors.primary }}
                thumbColor="#fff"
            />
        </View>
    );

    const renderThemePicker = () => (
        <View style={styles.themePickerContainer}>
            <Text style={[styles.settingLabel, { color: colors.text, marginBottom: spacing.md }]}>
                Theme Mode
            </Text>
            <View style={styles.themeOptions}>
                {(['light', 'dark', 'system'] as ThemeMode[]).map((themeMode) => (
                    <TouchableOpacity
                        key={themeMode}
                        style={[
                            styles.themeOption,
                            { 
                                backgroundColor: mode === themeMode ? colors.primaryContainer : colors.surface,
                                borderColor: mode === themeMode ? colors.primary : colors.border,
                            }
                        ]}
                        onPress={() => handleThemeModeChange(themeMode)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: mode === themeMode }}
                    >
                        <Text style={styles.themeIcon}>
                            {themeMode === 'light' ? '☀️' : themeMode === 'dark' ? '🌙' : '🔄'}
                        </Text>
                        <Text style={[
                            styles.themeLabel,
                            { color: mode === themeMode ? colors.primary : colors.text }
                        ]}>
                            {themeMode.charAt(0).toUpperCase() + themeMode.slice(1)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <Text style={[styles.themeHint, { color: colors.textMuted }]}>
                {mode === 'system' 
                    ? `Currently: ${isDark ? 'Dark' : 'Light'} (based on system preference)`
                    : `Theme is set to ${mode} mode`
                }
            </Text>
        </View>
    );

    const renderButton = (label: string, onPress: () => void, destructive = false) => (
        <TouchableOpacity style={[styles.settingButton, { borderBottomColor: colors.border }]} onPress={onPress}>
            <Text style={[styles.settingButtonText, { color: destructive ? colors.error : colors.text }]}>{label}</Text>
            <Text style={[styles.chevron, { color: colors.textSecondary }]}>→</Text>
        </TouchableOpacity>
    );

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
            <Card style={styles.section}>
                {renderThemePicker()}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Notifications</Text>
            <Card style={styles.section}>
                {renderToggle('Push Notifications', 'Receive medication reminders', 'notifications')}
                {renderToggle('Reminder Sounds', 'Play sound with notifications', 'reminderSound')}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Privacy & Security</Text>
            <Card style={styles.section}>
                {renderToggle('Biometric Lock', 'Require Face ID or fingerprint', 'biometricLock')}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data</Text>
            <Card style={styles.section}>
                {renderButton('Export Data', handleExportData)}
                {renderButton('Import Data', handleImportData)}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Danger Zone</Text>
            <Card style={[styles.section, { borderColor: colors.error, borderWidth: 1 }]}>
                {renderButton('Delete All Data', handleDeleteAllData, true)}
            </Card>

            <View style={styles.footer}>
                <Text style={[styles.version, { color: colors.textMuted }]}>PinPal v1.0.0</Text>
                <Text style={[styles.copyright, { color: colors.textMuted }]}>Made with ❤️ for your health</Text>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: 0 },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
    title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.sm,
        paddingHorizontal: spacing.lg,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    section: { marginHorizontal: spacing.lg },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
    },
    settingInfo: { flex: 1, marginRight: spacing.md },
    settingLabel: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.md },
    settingDescription: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, marginTop: 2 },
    themePickerContainer: {
        paddingVertical: spacing.sm,
    },
    themeOptions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    themeOption: {
        flex: 1,
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: layout.borderRadius.md,
        borderWidth: 2,
    },
    themeIcon: {
        fontSize: 24,
        marginBottom: spacing.xs,
    },
    themeLabel: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.sm,
    },
    themeHint: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.xs,
        marginTop: spacing.md,
        textAlign: 'center',
    },
    settingButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
    },
    settingButtonText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.md },
    chevron: { fontSize: 16 },
    footer: { alignItems: 'center', paddingVertical: spacing.xxl },
    version: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm },
    copyright: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, marginTop: spacing.xs },
});
