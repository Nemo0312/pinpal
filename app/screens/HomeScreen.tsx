import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Screen } from '../components/Screen'; // Relative import
import { QuickStatsWidget } from '../components/dashboard/QuickStatsWidget'; // Direct relative import
import { TodaysMedsWidget } from '../components/dashboard/TodaysMedsWidget';
import { RecentLabsWidget } from '../components/dashboard/RecentLabsWidget';
import { colors, spacing, typography, layout } from '@app/theme';

export function HomeScreen() {
    useEffect(() => {
        console.log('HomeScreen Mounted (Widgets Restored)');
    }, []);

    return (
        <Screen scrollable style={styles.container}>
            <View style={{ height: 50, backgroundColor: 'green', width: '100%', marginBottom: 20 }}>
                <Text style={{ color: 'white', padding: 10 }}>DEBUG BOX - IF YOU SEE THIS, NAVIGATION IS WORKING</Text>
            </View>

            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Good Morning,</Text>
                    <Text style={styles.username}>Jaxson</Text>
                </View>
                <TouchableOpacity style={styles.profileButton}>
                    <View style={styles.profileIcon} />
                </TouchableOpacity>
            </View>

            <QuickStatsWidget />
            <TodaysMedsWidget />
            <RecentLabsWidget />

            <TouchableOpacity style={styles.fab} activeOpacity={0.8} onPress={() => console.log('Quick Add')}>
                <Text style={styles.fabIcon}>+</Text>
            </TouchableOpacity>
        </Screen>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingBottom: 80, // Space for FAB
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
        marginTop: spacing.sm,
    },
    greeting: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.md,
        color: colors.textSecondary,
    },
    username: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xl,
        color: colors.text,
    },
    profileButton: {
        padding: 4,
    },
    profileIcon: {
        width: 40,
        height: 40,
        borderRadius: layout.borderRadius.circle,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    fab: {
        position: 'absolute',
        bottom: spacing.lg,
        right: spacing.lg,
        width: 56,
        height: 56,
        borderRadius: layout.borderRadius.circle,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
        ...Platform.select({
            ios: {
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
            },
            android: {
                elevation: 6,
            },
            web: {
                boxShadow: `0px 4px 8px ${colors.primary}4D`,
            } as any,
        }),
    },
    fabIcon: {
        color: '#ffffff',
        fontSize: 32,
        lineHeight: 32,
        marginTop: -2,
    },
});
