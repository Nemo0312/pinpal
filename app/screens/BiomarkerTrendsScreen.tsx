import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, spacing, typography, layout } from '@app/theme';

type TimeRange = '3mo' | '6mo' | '1yr' | 'all';

const mockTrendData = {
    name: 'Total Testosterone',
    unit: 'ng/dL',
    referenceRange: { min: 300, max: 1000 },
    data: [
        { date: 'Aug 2025', value: 450 },
        { date: 'Sep 2025', value: 620 },
        { date: 'Oct 2025', value: 750 },
        { date: 'Nov 2025', value: 820 },
        { date: 'Dec 2025', value: 800 },
        { date: 'Jan 2026', value: 850 },
    ],
};

export function BiomarkerTrendsScreen() {
    const [timeRange, setTimeRange] = useState<TimeRange>('6mo');

    const maxValue = Math.max(...mockTrendData.data.map(d => d.value), mockTrendData.referenceRange.max);
    const minValue = Math.min(...mockTrendData.data.map(d => d.value), mockTrendData.referenceRange.min);
    const chartHeight = 200;

    const getYPosition = (value: number) => {
        const range = maxValue - minValue;
        return chartHeight - ((value - minValue) / range) * chartHeight;
    };

    return (
        <Screen scrollable style={styles.screen}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => console.log('Go back')}>
                    <Text style={styles.backButton}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Biomarker Trend</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.heroSection}>
                <Text style={styles.biomarkerName}>{mockTrendData.name}</Text>
                <Text style={styles.currentValue}>
                    {mockTrendData.data[mockTrendData.data.length - 1].value} {mockTrendData.unit}
                </Text>
                <Text style={styles.referenceRange}>
                    Reference: {mockTrendData.referenceRange.min}-{mockTrendData.referenceRange.max} {mockTrendData.unit}
                </Text>
            </View>

            <View style={styles.timeRangeSelector}>
                {(['3mo', '6mo', '1yr', 'all'] as TimeRange[]).map((range) => (
                    <TouchableOpacity
                        key={range}
                        style={[styles.timeRangeButton, timeRange === range && styles.timeRangeButtonActive]}
                        onPress={() => setTimeRange(range)}
                    >
                        <Text style={[styles.timeRangeText, timeRange === range && styles.timeRangeTextActive]}>
                            {range === 'all' ? 'All' : range.toUpperCase()}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            <Card style={styles.chartCard}>
                <View style={[styles.chart, { height: chartHeight }]}>
                    {/* Reference range band */}
                    <View style={[
                        styles.referenceRangeBand,
                        {
                            top: getYPosition(mockTrendData.referenceRange.max),
                            height: getYPosition(mockTrendData.referenceRange.min) - getYPosition(mockTrendData.referenceRange.max),
                        }
                    ]} />

                    {/* Data points */}
                    <View style={styles.dataPoints}>
                        {mockTrendData.data.map((point, index) => (
                            <View key={index} style={styles.dataPointColumn}>
                                <View style={[styles.dataPoint, { bottom: chartHeight - getYPosition(point.value) - 6 }]}>
                                    <View style={styles.dataPointDot} />
                                </View>
                                <Text style={styles.dataPointLabel}>{point.date.split(' ')[0]}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </Card>

            <Text style={styles.sectionTitle}>History</Text>
            {mockTrendData.data.slice().reverse().map((point, index) => (
                <Card key={index} style={styles.historyCard}>
                    <View style={styles.historyRow}>
                        <Text style={styles.historyDate}>{point.date}</Text>
                        <Text style={styles.historyValue}>{point.value} {mockTrendData.unit}</Text>
                    </View>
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
    biomarkerName: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.text },
    currentValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xxxl, color: colors.primary, marginTop: spacing.sm },
    referenceRange: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary, marginTop: spacing.xs },
    timeRangeSelector: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    timeRangeButton: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
        borderRadius: layout.borderRadius.md,
        backgroundColor: colors.surface,
    },
    timeRangeButtonActive: { backgroundColor: colors.primary },
    timeRangeText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
    timeRangeTextActive: { color: '#fff', fontFamily: typography.fontFamily.bold },
    chartCard: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
    chart: { position: 'relative' },
    referenceRangeBand: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: colors.success + '15',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: colors.success + '30',
    },
    dataPoints: { flexDirection: 'row', justifyContent: 'space-between', height: '100%', paddingTop: 10 },
    dataPointColumn: { alignItems: 'center', flex: 1 },
    dataPoint: { position: 'absolute' },
    dataPointDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
    dataPointLabel: { position: 'absolute', bottom: -20, fontFamily: typography.fontFamily.regular, fontSize: 10, color: colors.textMuted },
    sectionTitle: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
        color: colors.text,
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    historyCard: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
    historyRow: { flexDirection: 'row', justifyContent: 'space-between' },
    historyDate: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.md, color: colors.textSecondary },
    historyValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.md, color: colors.text },
});
