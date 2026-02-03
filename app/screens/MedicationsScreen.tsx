/**
 * MedicationsScreen - Material Design 3
 * Supports dark mode via ThemeContext
 */
import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../components/Screen';
import { MedicationListItem } from '../components/medications';
import { useMedicationStore, Medication } from '../state';
import { spacing, typography, layout, useTheme } from '@app/theme';
import { MedicationsStackParamList } from '../navigation/MedicationsStack';

type FilterType = 'all' | 'active' | 'inactive';

type NavigationProp = NativeStackNavigationProp<MedicationsStackParamList>;

export function MedicationsScreen() {
    const navigation = useNavigation<NavigationProp>();
    const { colors } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState<FilterType>('all');

    const medications = useMedicationStore(state => state.medications);
    const isLoading = useMedicationStore(state => state.isLoading);
    const loadMedications = useMedicationStore(state => state.loadMedications);
    const recordDose = useMedicationStore(state => state.recordDose);

    useEffect(() => {
        loadMedications();
    }, [loadMedications]);

    const filteredMedications = medications.filter(med => {
        const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter =
            filter === 'all' ? true :
                filter === 'active' ? med.isActive :
                    !med.isActive;
        return matchesSearch && matchesFilter;
    });

    const handleQuickDose = useCallback(async (medication: Medication) => {
        try {
            await recordDose(medication.id, new Date().toISOString());
        } catch (error) {
            if (Platform.OS === 'web') {
                window.alert('Failed to record dose. Please try again.');
            } else {
                Alert.alert('Error', 'Failed to record dose. Please try again.');
            }
        }
    }, [recordDose]);

    const handleMedicationPress = (medication: Medication) => {
        navigation.navigate('MedicationDetail', { medicationId: medication.id });
    };

    const renderFilterChip = (filterType: FilterType, label: string) => (
        <TouchableOpacity
            style={[
                styles.filterChip, 
                { backgroundColor: colors.surfaceContainerHigh },
                filter === filterType && { backgroundColor: colors.primaryContainer, borderColor: colors.primary }
            ]}
            onPress={() => setFilter(filterType)}
        >
            <Text style={[
                styles.filterChipText, 
                { color: colors.textSecondary },
                filter === filterType && { color: colors.primary }
            ]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <Screen scrollable={false} padded={false}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Medications</Text>
                <TouchableOpacity 
                    style={[styles.addButton, { backgroundColor: colors.primaryContainer }]}
                    onPress={() => navigation.navigate('AddMedication')}
                    accessibilityLabel="Add medication"
                    accessibilityRole="button"
                >
                    <Text style={[styles.addButtonText, { color: colors.primary }]}>+</Text>
                </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={[styles.searchBar, { backgroundColor: colors.surfaceContainerHigh }]}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput
                        style={[styles.searchInput, { color: colors.text }]}
                        placeholder="Search medications"
                        placeholderTextColor={colors.textMuted}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
            </View>

            {/* Filter Chips */}
            <View style={styles.filterContainer}>
                {renderFilterChip('all', 'All')}
                {renderFilterChip('active', 'Active')}
                {renderFilterChip('inactive', 'Inactive')}
            </View>

            {/* Medications List */}
            <FlatList
                data={filteredMedications}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <MedicationListItem
                        medication={item}
                        onPress={() => handleMedicationPress(item)}
                        onQuickDose={() => handleQuickDose(item)}
                    />
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyIcon}>💊</Text>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {isLoading ? 'Loading...' : 'No medications found'}
                        </Text>
                        {!isLoading && (
                            <Text style={[styles.emptySubtext, { color: colors.textMuted }]}>Try adjusting your search or filter</Text>
                        )}
                    </View>
                }
            />
        </Screen>
    );
}

const styles = StyleSheet.create({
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
        fontSize: typography.size.headlineSmall,
        fontWeight: typography.weight.bold,
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addButtonText: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    searchContainer: {
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: layout.borderRadius.full,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    searchIcon: {
        fontSize: 16,
        marginRight: spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyLarge,
        ...Platform.select({
            web: { outlineStyle: 'none' } as any,
        }),
    },
    filterContainer: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    filterChip: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: layout.borderRadius.chip,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    filterChipText: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.labelLarge,
    },
    listContent: {
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.xxl,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingTop: spacing.xxxl,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: spacing.lg,
    },
    emptyText: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.titleMedium,
        marginBottom: spacing.xs,
    },
    emptySubtext: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyMedium,
    },
});
