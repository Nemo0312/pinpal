import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

interface Biomarker {
    name: string;
    value: string;
    unit: string;
    referenceRange: string;
    status: 'normal' | 'high' | 'low';
}

const mockLabDetail = {
    id: '1',
    labName: 'Hormone Panel',
    date: 'January 28, 2026',
    provider: 'Quest Diagnostics',
    orderedBy: 'Dr. Smith',
    biomarkers: [
        { name: 'Total Testosterone', value: '850', unit: 'ng/dL', referenceRange: '300-1000', status: 'normal' as const },
        { name: 'Free Testosterone', value: '25', unit: 'pg/mL', referenceRange: '9-30', status: 'normal' as const },
        { name: 'Estradiol', value: '45', unit: 'pg/mL', referenceRange: '10-40', status: 'high' as const },
        { name: 'SHBG', value: '32', unit: 'nmol/L', referenceRange: '20-60', status: 'normal' as const },
        { name: 'LH', value: '0.5', unit: 'mIU/mL', referenceRange: '1.5-9.3', status: 'low' as const },
        { name: 'FSH', value: '0.3', unit: 'mIU/mL', referenceRange: '1.4-18.1', status: 'low' as const },
    ],
};

export function LabResultDetailScreen() {
    const getStatusColor = (status: Biomarker['status']) => {
        switch (status) {
            case 'high': return colors.error;
            case 'low': return colors.warning;
            default: return colors.success;
        }
    };

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Go back')}>
                    <Text style={styles.backButton}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Lab Result</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.heroSection}>
                <Text style={styles.labName}>{mockLabDetail.labName}</Text>
                <Text style={styles.labDate}>{mockLabDetail.date}</Text>
                <Text style={styles.labProvider}>{mockLabDetail.provider}</Text>
            </View>

            <Card style={styles.infoCard}>
                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Ordered By</Text>
                    <Text style={styles.infoValue}>{mockLabDetail.orderedBy}</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total Biomarkers</Text>
                    <Text style={styles.infoValue}>{mockLabDetail.biomarkers.length}</Text>
                </View>
                <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.infoLabel}>Abnormal</Text>
                    <Text style={[styles.infoValue, { color: colors.warning }]}>
                        {mockLabDetail.biomarkers.filter(b => b.status !== 'normal').length}
                    </Text>
                </View>
            </Card>

            <Text style={styles.sectionTitle}>Biomarkers</Text>

            {mockLabDetail.biomarkers.map((biomarker, index) => (
                <Card key={index} style={styles.biomarkerCard}>
                    <View style={styles.biomarkerHeader}>
                        <Text style={styles.biomarkerName}>{biomarker.name}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(biomarker.status) + '20' }]}>
                            <Text style={[styles.statusText, { color: getStatusColor(biomarker.status) }]}>
                                {biomarker.status.toUpperCase()}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.biomarkerValues}>
                        <Text style={styles.biomarkerValue}>{biomarker.value} {biomarker.unit}</Text>
                        <Text style={styles.biomarkerRange}>Ref: {biomarker.referenceRange}</Text>
                    </View>
                    <TouchableOpacity style={styles.trendButton}>
                        <Text style={styles.trendButtonText}>View Trend →</Text>
                    </TouchableOpacity>
                </Card>
            ))}
        </Screen>
    );
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: 0 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    backButton: { fontSize: 24, color: colors.text },
    headerTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.lg, color: colors.text },
    heroSection: { alignItems: 'center', paddingVertical: spacing.lg },
    labName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxl, color: colors.text },
    labDate: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.md, color: colors.textSecondary, marginTop: spacing.xs },
    labProvider: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textMuted, marginTop: spacing.xs },
    infoCard: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    infoLabel: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
    infoValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.sm, color: colors.text },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    biomarkerCard: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
    biomarkerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
    biomarkerName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.md, color: colors.text },
    statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: layout.borderRadius.sm },
    statusText: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xs },
    biomarkerValues: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
    biomarkerValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.lg, color: colors.text },
    biomarkerRange: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
    trendButton: { alignSelf: 'flex-start' },
    trendButtonText: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.sm, color: colors.primary },
});
