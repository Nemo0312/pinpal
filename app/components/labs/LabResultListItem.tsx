import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { colors, spacing, typography, layout } from '@app/theme';

export interface LabResult {
    id: string;
    labName: string;
    date: string;
    provider: string;
    biomarkerCount: number;
    abnormalCount: number;
}

interface LabResultListItemProps {
    labResult: LabResult;
    onPress?: () => void;
}

export function LabResultListItem({ labResult, onPress }: LabResultListItemProps) {
    const hasAbnormal = labResult.abnormalCount > 0;

    return (
        <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <View style={[styles.icon, hasAbnormal && styles.iconWarning]}>
                    <Text style={styles.iconText}>🧪</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.labName} numberOfLines={1}>{labResult.labName}</Text>
                <Text style={styles.provider}>{labResult.provider}</Text>
                <Text style={styles.date}>{labResult.date}</Text>
            </View>

            <View style={styles.stats}>
                <Text style={styles.biomarkerCount}>{labResult.biomarkerCount} markers</Text>
                {hasAbnormal && (
                    <View style={styles.abnormalBadge}>
                        <Text style={styles.abnormalText}>{labResult.abnormalCount} abnormal</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: layout.borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.sm,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 4,
            },
            android: {
                elevation: 1,
            },
            web: {
                boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.05)',
            } as any,
        }),
    },
    iconContainer: {
        marginRight: spacing.md,
    },
    icon: {
        width: 44,
        height: 44,
        borderRadius: layout.borderRadius.md,
        backgroundColor: colors.info + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconWarning: {
        backgroundColor: colors.warning + '20',
    },
    iconText: {
        fontSize: 20,
    },
    content: {
        flex: 1,
    },
    labName: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.md,
        color: colors.text,
        marginBottom: 2,
    },
    provider: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    date: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.xs,
        color: colors.textMuted,
        marginTop: 2,
    },
    stats: {
        alignItems: 'flex-end',
    },
    biomarkerCount: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
        color: colors.textSecondary,
    },
    abnormalBadge: {
        marginTop: spacing.xs,
        backgroundColor: colors.warning + '20',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: layout.borderRadius.sm,
    },
    abnormalText: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xs,
        color: colors.warning,
    },
});
