import { create } from 'zustand';

export interface Medication {
    id: string;
    name: string;
    dosage: string;
    form: string;
    category: string;
    notes: string;
    frequency: string;
    times: string[];
    reminders: boolean;
    isActive: boolean;
    nextDose?: string;
    createdAt: string;
}

export interface DoseRecord {
    id: string;
    medicationId: string;
    takenAt: string;
    scheduledFor: string;
    status: 'taken' | 'missed' | 'skipped';
}

interface MedicationState {
    medications: Medication[];
    doseRecords: DoseRecord[];
    isLoading: boolean;
    error: string | null;

    // Actions
    loadMedications: () => Promise<void>;
    addMedication: (medication: Omit<Medication, 'id' | 'createdAt'>) => Promise<void>;
    updateMedication: (id: string, updates: Partial<Medication>) => Promise<void>;
    deleteMedication: (id: string) => Promise<void>;
    toggleMedicationActive: (id: string) => Promise<void>;
    recordDose: (medicationId: string, scheduledFor: string) => Promise<void>;

    // Selectors
    getActiveMedications: () => Medication[];
    getInactiveMedications: () => Medication[];
    getMedicationById: (id: string) => Medication | undefined;
    getAdherenceRate: (days: number) => number;
}

// Mock data for initial state
const mockMedications: Medication[] = [
    {
        id: '1',
        name: 'Testosterone Cypionate',
        dosage: '200mg/mL',
        form: 'Injection',
        category: 'Hormone',
        notes: 'Inject into thigh or glute. Rotate injection sites.',
        frequency: 'Twice Weekly',
        times: ['20:00'],
        reminders: true,
        isActive: true,
        nextDose: 'Today, 8:00 PM',
        createdAt: '2025-01-01T00:00:00Z',
    },
    {
        id: '2',
        name: 'Anastrozole',
        dosage: '1mg',
        form: 'Tablet',
        category: 'AI',
        notes: '',
        frequency: 'Twice Weekly',
        times: ['09:00'],
        reminders: true,
        isActive: true,
        nextDose: 'Tomorrow, 9:00 AM',
        createdAt: '2025-01-01T00:00:00Z',
    },
    {
        id: '3',
        name: 'HCG',
        dosage: '500 IU',
        form: 'Injection',
        category: 'Hormone',
        notes: '',
        frequency: 'Twice Weekly',
        times: ['20:00'],
        reminders: true,
        isActive: true,
        nextDose: 'Wed, 8:00 PM',
        createdAt: '2025-01-01T00:00:00Z',
    },
    {
        id: '4',
        name: 'Vitamin D3',
        dosage: '5000 IU',
        form: 'Capsule',
        category: 'Supplement',
        notes: '',
        frequency: 'Daily',
        times: ['09:00'],
        reminders: false,
        isActive: false,
        createdAt: '2025-01-01T00:00:00Z',
    },
];

const mockDoseRecords: DoseRecord[] = [
    { id: '1', medicationId: '1', takenAt: '2026-01-28T20:05:00Z', scheduledFor: '2026-01-28T20:00:00Z', status: 'taken' },
    { id: '2', medicationId: '1', takenAt: '2026-01-26T20:10:00Z', scheduledFor: '2026-01-26T20:00:00Z', status: 'taken' },
    { id: '3', medicationId: '1', takenAt: '', scheduledFor: '2026-01-24T20:00:00Z', status: 'missed' },
    { id: '4', medicationId: '2', takenAt: '2026-01-28T09:00:00Z', scheduledFor: '2026-01-28T09:00:00Z', status: 'taken' },
];

export const useMedicationStore = create<MedicationState>((set, get) => ({
    medications: [],
    doseRecords: [],
    isLoading: false,
    error: null,

    loadMedications: async () => {
        set({ isLoading: true, error: null });
        try {
            // TODO: Replace with actual SQLite call
            await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
            set({ medications: mockMedications, doseRecords: mockDoseRecords, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to load medications', isLoading: false });
        }
    },

    addMedication: async (medication) => {
        set({ isLoading: true, error: null });
        try {
            const newMedication: Medication = {
                ...medication,
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
            };
            // TODO: Replace with actual SQLite call
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                medications: [...state.medications, newMedication],
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to add medication', isLoading: false });
            throw error;
        }
    },

    updateMedication: async (id, updates) => {
        set({ isLoading: true, error: null });
        try {
            // TODO: Replace with actual SQLite call
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                medications: state.medications.map(med =>
                    med.id === id ? { ...med, ...updates } : med
                ),
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to update medication', isLoading: false });
            throw error;
        }
    },

    deleteMedication: async (id) => {
        set({ isLoading: true, error: null });
        try {
            // TODO: Replace with actual SQLite call
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                medications: state.medications.filter(med => med.id !== id),
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to delete medication', isLoading: false });
            throw error;
        }
    },

    toggleMedicationActive: async (id) => {
        const medication = get().getMedicationById(id);
        if (medication) {
            await get().updateMedication(id, { isActive: !medication.isActive });
        }
    },

    recordDose: async (medicationId, scheduledFor) => {
        set({ isLoading: true, error: null });
        try {
            const newDose: DoseRecord = {
                id: Date.now().toString(),
                medicationId,
                takenAt: new Date().toISOString(),
                scheduledFor,
                status: 'taken',
            };
            // TODO: Replace with actual SQLite call
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                doseRecords: [...state.doseRecords, newDose],
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to record dose', isLoading: false });
            throw error;
        }
    },

    // Selectors
    getActiveMedications: () => get().medications.filter(med => med.isActive),
    getInactiveMedications: () => get().medications.filter(med => !med.isActive),
    getMedicationById: (id) => get().medications.find(med => med.id === id),
    getAdherenceRate: (_days) => {
        const records = get().doseRecords;
        if (records.length === 0) return 0;
        const takenCount = records.filter(r => r.status === 'taken').length;
        return Math.round((takenCount / records.length) * 100);
    },
}));
