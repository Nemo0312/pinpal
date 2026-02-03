/**
 * LabResultListItem - Material Design 3
 * Supports dark mode via ThemeContext
 */
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { spacing, typography, layout, useTheme } from '@app/theme';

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
    const { colors, isDark } = useTheme();
    const hasAbnormal = labResult.abnormalCount > 0;

    return (
        <TouchableOpacity
            style={[
                styles.container, 
                { backgroundColor: colors.surface },
                isDark && styles.containerDark
            ]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <View style={[
                    styles.icon, 
                    { backgroundColor: colors.info + '20' },
                    hasAbnormal && { backgroundColor: colors.warning + '20' }
                ]}>
                    <Text style={styles.iconText}>🧪</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={[styles.labName, { color: colors.text }]} numberOfLines={1}>{labResult.labName}</Text>
                <Text style={[styles.provider, { color: colors.textSecondary }]}>{labResult.provider}</Text>
                <Text style={[styles.date, { color: colors.textMuted }]}>{labResult.date}</Text>
            </View>

            <View style={styles.stats}>
                <Text style={[styles.biomarkerCount, { color: colors.textSecondary }]}>{labResult.biomarkerCount} markers</Text>
                {hasAbnormal && (
                    <View style={[styles.abnormalBadge, { backgroundColor: colors.warning + '20' }]}>
                        <Text style={[styles.abnormalText, { color: colors.warning }]}>{labResult.abnormalCount} abnormal</Text>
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
    containerDark: {
        ...Platform.select({
            web: {
                boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.3)',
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
        justifyContent: 'center',
        alignItems: 'center',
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
        marginBottom: 2,
    },
    provider: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    date: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.xs,
        marginTop: 2,
    },
    stats: {
        alignItems: 'flex-end',
    },
    biomarkerCount: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    abnormalBadge: {
        marginTop: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: layout.borderRadius.sm,
    },
    abnormalText: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xs,
    },
});
