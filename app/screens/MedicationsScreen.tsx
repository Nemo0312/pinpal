/**
 * MedicationsScreen - Material Design 3
 */
import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../components/Screen';
import { MedicationListItem } from '../components/medications';
import { useMedicationStore, Medication } from '../state';
import { colors, spacing, typography, layout } from '@app/theme';
import { MedicationsStackParamList } from '../navigation/MedicationsStack';

type FilterType = 'all' | 'active' | 'inactive';

type NavigationProp = NativeStackNavigationProp<MedicationsStackParamList>;

export function MedicationsScreen() {
    const navigation = useNavigation<NavigationProp>();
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
        console.log('Navigate to medication detail:', medication.id);
    };

    const renderFilterChip = (filterType: FilterType, label: string) => (
        <TouchableOpacity
            style={[styles.filterChip, filter === filterType && styles.filterChipActive]}
            onPress={() => setFilter(filterType)}
        >
            <Text style={[styles.filterChipText, filter === filterType && styles.filterChipTextActive]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <Screen scrollable={false} padded={false}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Medications</Text>
                <TouchableOpacity 
                    style={styles.addButton}
                    onPress={() => navigation.navigate('AddMedication')}
                    accessibilityLabel="Add medication"
                    accessibilityRole="button"
                >
                    <Text style={styles.addButtonText}>+</Text>
                </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput
                        style={styles.searchInput}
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
                        <Text style={styles.emptyText}>
                            {isLoading ? 'Loading...' : 'No medications found'}
                        </Text>
                        {!isLoading && (
                            <Text style={styles.emptySubtext}>Try adjusting your search or filter</Text>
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
        color: colors.text,
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.primaryContainer,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addButtonText: {
        color: colors.primary,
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
        backgroundColor: colors.surfaceContainerHigh,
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
        color: colors.text,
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
        backgroundColor: colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    filterChipActive: {
        backgroundColor: colors.primaryContainer,
        borderColor: colors.primary,
    },
    filterChipText: {
        fontFamily: typography.fontFamily.medium,
        fontSize: typography.size.labelLarge,
        color: colors.textSecondary,
    },
    filterChipTextActive: {
        color: colors.primary,
        fontWeight: typography.weight.medium,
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
        color: colors.textSecondary,
        marginBottom: spacing.xs,
    },
    emptySubtext: {
        fontFamily: typography.fontFamily.regular,
        fontSize: typography.size.bodyMedium,
        color: colors.textMuted,
    },
});
