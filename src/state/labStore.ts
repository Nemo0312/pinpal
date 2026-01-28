import { create } from 'zustand';
import { Biomarker } from '../domain/labs/biomarker.model';
import { Lab } from '../domain/labs/lab.model';
import { CreateBiomarkerInput } from '../domain/labs/biomarker.types';
import { CreateLabInput } from '../domain/labs/lab.types';
import { labService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface LabState {
  labs: Lab[];
  biomarkersByLabId: Record<string, Biomarker[]>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadLabs: () => Promise<void>;
  createLab: (input: CreateLabInput) => Promise<Lab>;
  deleteLab: (id: string) => Promise<void>;
  loadBiomarkers: (labId: string) => Promise<void>;
  addBiomarker: (input: CreateBiomarkerInput) => Promise<Biomarker>;
}

export const selectBiomarkersForLab = (state: LabState, labId: string): Biomarker[] =>
  state.biomarkersByLabId[labId] ?? [];

export const useLabStore = create<LabState>((set) => ({
  labs: [],
  biomarkersByLabId: {},
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadLabs: async () => {
    set({ loading: true, error: null });
    try {
      const labs = await labService.getLabs();
      set({ labs, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load labs'),
      });
      throw error;
    }
  },
  createLab: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await labService.createLab(input);
      set((state) => ({
        labs: [created, ...state.labs].sort((a, b) => b.labDate.localeCompare(a.labDate)),
        loading: false,
      }));
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to create lab'),
      });
      throw error;
    }
  },
  deleteLab: async (id) => {
    set({ loading: true, error: null });
    try {
      await labService.deleteLab(id);
      set((state) => {
        const nextBiomarkers = { ...state.biomarkersByLabId };
        delete nextBiomarkers[id];
        return {
          labs: state.labs.filter((lab) => lab.id !== id),
          biomarkersByLabId: nextBiomarkers,
          loading: false,
        };
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to delete lab'),
      });
      throw error;
    }
  },
  loadBiomarkers: async (labId) => {
    set({ loading: true, error: null });
    try {
      const biomarkers = await labService.getBiomarkersForLab(labId);
      set((state) => ({
        biomarkersByLabId: {
          ...state.biomarkersByLabId,
          [labId]: biomarkers,
        },
        loading: false,
      }));
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load biomarkers'),
      });
      throw error;
    }
  },
  addBiomarker: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await labService.addBiomarker(input);
      set((state) => {
        const current = state.biomarkersByLabId[input.labId] ?? [];
        return {
          biomarkersByLabId: {
            ...state.biomarkersByLabId,
            [input.labId]: [...current, created],
          },
          loading: false,
        };
      });
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to add biomarker'),
      });
      throw error;
    }
  },
}));
