import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

type TabType = 'pending' | 'history' | 'missed';

interface Notification {
    id: string;
    medicationName: string;
    dosage: string;
    time: string;
    date: string;
    status: 'pending' | 'taken' | 'missed' | 'snoozed';
}

const mockNotifications: Record<TabType, Notification[]> = {
    pending: [
        { id: '1', medicationName: 'Testosterone Cypionate', dosage: '200mg', time: '8:00 PM', date: 'Today', status: 'pending' },
        { id: '2', medicationName: 'Anastrozole', dosage: '1mg', time: '9:00 AM', date: 'Tomorrow', status: 'pending' },
    ],
    history: [
        { id: '3', medicationName: 'Testosterone Cypionate', dosage: '200mg', time: '8:00 PM', date: 'Yesterday', status: 'taken' },
        { id: '4', medicationName: 'HCG', dosage: '500 IU', time: '8:00 PM', date: '2 days ago', status: 'taken' },
    ],
    missed: [
        { id: '5', medicationName: 'Anastrozole', dosage: '1mg', time: '9:00 AM', date: '3 days ago', status: 'missed' },
    ],
};

export function NotificationsScreen() {
    const [activeTab, setActiveTab] = useState<TabType>('pending');

    const getStatusColor = (status: Notification['status']) => {
        switch (status) {
            case 'taken': return colors.success;
            case 'missed': return colors.error;
            case 'snoozed': return colors.warning;
            default: return colors.primary;
        }
    };

    const renderTab = (tab: TabType, label: string) => (
        <TouchableOpacity
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
        >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{label}</Text>
        </TouchableOpacity>
    );

    const renderNotificationItem = ({ item }: { item: Notification }) => (
        <Card style={styles.notificationCard}>
            <View style={styles.notificationHeader}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                <Text style={styles.medicationName}>{item.medicationName}</Text>
            </View>
            <Text style={styles.dosage}>{item.dosage}</Text>
            <View style={styles.timeRow}>
                <Text style={styles.time}>{item.time}</Text>
                <Text style={styles.date}>{item.date}</Text>
            </View>
            {item.status === 'pending' && (
                <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionButton}>
                        <Text style={styles.actionText}>Take Now</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionButton, styles.actionButtonSecondary]}>
                        <Text style={[styles.actionText, styles.actionTextSecondary]}>Snooze</Text>
                    </TouchableOpacity>
                </View>
            )}
        </Card>
    );

    return (
        <Screen scrollable={false} style={styles.screen}>
            <View style={styles.header}>
                <Text style={styles.title}>Notifications</Text>
            </View>

            <View style={styles.tabBar}>
                {renderTab('pending', 'Pending')}
                {renderTab('history', 'History')}
                {renderTab('missed', 'Missed')}
            </View>

            <FlatList
                data={mockNotifications[activeTab]}
                keyExtractor={(item) => item.id}
                renderItem={renderNotificationItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No notifications</Text>
                    </View>
                }
            />
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: 0 },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
    title: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    tab: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
        borderRadius: layout.borderRadius.md,
        backgroundColor: colors.surface,
    },
    tabActive: { backgroundColor: colors.primary },
    tabText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
    tabTextActive: { color: '#fff', fontFamily: typography.fontFamily.bold },
    listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    notificationCard: { marginBottom: spacing.sm },
    notificationHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
    statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
    medicationName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.md, color: colors.text },
    dosage: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, marginBottom: spacing.xs },
    timeRow: { flexDirection: 'row', gap: spacing.md },
    time: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.sm, color: colors.primary },
    date: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textMuted },
    actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    actionButton: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
        borderRadius: layout.borderRadius.md,
        backgroundColor: colors.primary,
    },
    actionButtonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    actionText: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.sm, color: '#fff' },
    actionTextSecondary: { color: colors.textSecondary },
    emptyContainer: { alignItems: 'center', paddingTop: spacing.xxl },
    emptyText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.md, color: colors.textSecondary },
});
