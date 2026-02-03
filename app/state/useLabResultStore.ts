import { create } from 'zustand';

export interface Biomarker {
    name: string;
    value: string;
    unit: string;
    referenceRange: string;
    status: 'normal' | 'high' | 'low';
}

export interface LabResult {
    id: string;
    labName: string;
    date: string;
    provider: string;
    orderedBy: string;
    biomarkers: Biomarker[];
    createdAt: string;
}

interface LabResultState {
    labResults: LabResult[];
    isLoading: boolean;
    error: string | null;

    // Actions
    loadLabResults: () => Promise<void>;
    addLabResult: (labResult: Omit<LabResult, 'id' | 'createdAt'>) => Promise<void>;
    deleteLabResult: (id: string) => Promise<void>;

    // Selectors
    getLabResultById: (id: string) => LabResult | undefined;
    getAbnormalCount: (labResultId: string) => number;
    getBiomarkerHistory: (biomarkerName: string) => { date: string; value: string }[];
}

const mockLabResults: LabResult[] = [
    {
        id: '1',
        labName: 'Hormone Panel',
        date: 'January 28, 2026',
        provider: 'Quest Diagnostics',
        orderedBy: 'Dr. Smith',
        biomarkers: [
            { name: 'Total Testosterone', value: '850', unit: 'ng/dL', referenceRange: '300-1000', status: 'normal' },
            { name: 'Free Testosterone', value: '25', unit: 'pg/mL', referenceRange: '9-30', status: 'normal' },
            { name: 'Estradiol', value: '45', unit: 'pg/mL', referenceRange: '10-40', status: 'high' },
            { name: 'SHBG', value: '32', unit: 'nmol/L', referenceRange: '20-60', status: 'normal' },
            { name: 'LH', value: '0.5', unit: 'mIU/mL', referenceRange: '1.5-9.3', status: 'low' },
            { name: 'FSH', value: '0.3', unit: 'mIU/mL', referenceRange: '1.4-18.1', status: 'low' },
        ],
        createdAt: '2026-01-28T00:00:00Z',
    },
    {
        id: '2',
        labName: 'Complete Blood Count',
        date: 'January 15, 2026',
        provider: 'LabCorp',
        orderedBy: 'Dr. Smith',
        biomarkers: [
            { name: 'Hemoglobin', value: '16.2', unit: 'g/dL', referenceRange: '13.5-17.5', status: 'normal' },
            { name: 'Hematocrit', value: '48', unit: '%', referenceRange: '38-50', status: 'normal' },
            { name: 'RBC', value: '5.2', unit: 'M/uL', referenceRange: '4.5-5.5', status: 'normal' },
        ],
        createdAt: '2026-01-15T00:00:00Z',
    },
];

export const useLabResultStore = create<LabResultState>((set, get) => ({
    labResults: [],
    isLoading: false,
    error: null,

    loadLabResults: async () => {
        set({ isLoading: true, error: null });
        try {
            await new Promise(resolve => setTimeout(resolve, 500));
            set({ labResults: mockLabResults, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to load lab results', isLoading: false });
        }
    },

    addLabResult: async (labResult) => {
        set({ isLoading: true, error: null });
        try {
            const newLabResult: LabResult = {
                ...labResult,
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
            };
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                labResults: [newLabResult, ...state.labResults],
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to add lab result', isLoading: false });
            throw error;
        }
    },

    deleteLabResult: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await new Promise(resolve => setTimeout(resolve, 300));
            set(state => ({
                labResults: state.labResults.filter(lab => lab.id !== id),
                isLoading: false,
            }));
        } catch (error) {
            set({ error: 'Failed to delete lab result', isLoading: false });
            throw error;
        }
    },

    getLabResultById: (id) => get().labResults.find(lab => lab.id === id),

    getAbnormalCount: (labResultId) => {
        const lab = get().getLabResultById(labResultId);
        if (!lab) return 0;
        return lab.biomarkers.filter(b => b.status !== 'normal').length;
    },

    getBiomarkerHistory: (biomarkerName) => {
        return get().labResults
            .flatMap(lab =>
                lab.biomarkers
                    .filter(b => b.name === biomarkerName)
                    .map(b => ({ date: lab.date, value: b.value }))
            )
            .reverse();
    },
}));
