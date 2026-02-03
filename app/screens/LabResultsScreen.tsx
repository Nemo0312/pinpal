/**
 * LabResultsScreen - Material Design 3
 * Supports dark mode via ThemeContext
 */
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../components/Screen';
import { LabResultListItem } from '../components/labs';
import { useLabResultStore, LabResult } from '../state';
import { spacing, typography, layout, useTheme } from '@app/theme';
import { LabsStackParamList } from '../navigation/LabsStack';

type SortType = 'date' | 'abnormal';

type NavigationProp = NativeStackNavigationProp<LabsStackParamList>;

export function LabResultsScreen() {
    const navigation = useNavigation<NavigationProp>();
    const { colors } = useTheme();
    const [sortBy, setSortBy] = useState<SortType>('date');

    // Use Zustand store (Rule 2.2)
    const labResults = useLabResultStore(state => state.labResults);
    const isLoading = useLabResultStore(state => state.isLoading);
    const loadLabResults = useLabResultStore(state => state.loadLabResults);
    const getAbnormalCount = useLabResultStore(state => state.getAbnormalCount);

    // Load lab results on mount
    useEffect(() => {
        loadLabResults();
    }, [loadLabResults]);

    const sortedResults = [...labResults].sort((a, b) => {
        if (sortBy === 'abnormal') {
            return getAbnormalCount(b.id) - getAbnormalCount(a.id);
        }
        // Sort by date (newest first) - comparing date strings
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const handleResultPress = (result: LabResult) => {
        console.log('Navigate to lab result detail:', result.id);
        // TODO: Navigate to LabResultDetailScreen with result.id
    };

    // Map LabResult to the format expected by LabResultListItem
    const mapToListItem = (lab: LabResult) => ({
        id: lab.id,
        labName: lab.labName,
        date: lab.date,
        provider: lab.provider,
        biomarkerCount: lab.biomarkers.length,
        abnormalCount: lab.biomarkers.filter(b => b.status !== 'normal').length,
    });

    return (
        <Screen scrollable={false} style={styles.screen}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Lab Results</Text>
                <TouchableOpacity 
                    style={[styles.addButton, { backgroundColor: colors.primary }]}
                    onPress={() => navigation.navigate('AddLabResult')}
                    accessibilityLabel="Add lab result"
                    accessibilityRole="button"
                >
                    <Text style={[styles.addButtonText, { color: colors.onPrimary }]}>+</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.sortContainer}>
                <Text style={[styles.sortLabel, { color: colors.textSecondary }]}>Sort by:</Text>
                <TouchableOpacity
                    style={[
                        styles.sortButton, 
                        { backgroundColor: colors.surface },
                        sortBy === 'date' && { backgroundColor: colors.primary }
                    ]}
                    onPress={() => setSortBy('date')}
                >
                    <Text style={[
                        styles.sortButtonText, 
                        { color: colors.textSecondary },
                        sortBy === 'date' && { color: colors.onPrimary }
                    ]}>Date</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[
                        styles.sortButton, 
                        { backgroundColor: colors.surface },
                        sortBy === 'abnormal' && { backgroundColor: colors.primary }
                    ]}
                    onPress={() => setSortBy('abnormal')}
                >
                    <Text style={[
                        styles.sortButtonText, 
                        { color: colors.textSecondary },
                        sortBy === 'abnormal' && { color: colors.onPrimary }
                    ]}>Abnormal</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={sortedResults}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <LabResultListItem
                        labResult={mapToListItem(item)}
                        onPress={() => handleResultPress(item)}
                    />
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {isLoading ? 'Loading...' : 'No lab results found'}
                        </Text>
                    </View>
                }
            />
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
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
    },
    title: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.xxl,
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: layout.borderRadius.circle,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addButtonText: { fontSize: 24, fontWeight: 'bold', marginTop: -2 },
    sortContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    sortLabel: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    sortButton: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: layout.borderRadius.md,
    },
    sortButtonText: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.sm,
    },
    listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    emptyContainer: { alignItems: 'center', paddingTop: spacing.xxl },
    emptyText: {
        fontFamily: typography.fontFamily.bold,
        fontSize: typography.size.lg,
    },
});
