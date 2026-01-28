import { create } from 'zustand';
import { Injectable } from '../domain/injectables/injectable.model';
import { CreateInjectableInput } from '../domain/injectables/injectable.types';
import { injectableService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface InjectableState {
  injectables: Injectable[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadInjectables: () => Promise<void>;
  createInjectable: (input: CreateInjectableInput) => Promise<Injectable>;
  updateInjectable: (id: string, updates: Partial<CreateInjectableInput>) => Promise<Injectable>;
  deleteInjectable: (id: string) => Promise<void>;
}

export const selectInjectableById = (
  state: InjectableState,
  injectableId: string,
): Injectable | undefined => state.injectables.find((injectable) => injectable.id === injectableId);

export const useInjectableStore = create<InjectableState>((set) => ({
  injectables: [],
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadInjectables: async () => {
    set({ loading: true, error: null });
    try {
      const injectables = await injectableService.listInjectables();
      set({ injectables, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load injectables'),
      });
      throw error;
    }
  },
  createInjectable: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await injectableService.createInjectable(input);
      set((state) => ({
        injectables: [...state.injectables, created].sort((a, b) => a.name.localeCompare(b.name)),
        loading: false,
      }));
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to create injectable'),
      });
      throw error;
    }
  },
  updateInjectable: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const updated = await injectableService.updateInjectable(id, updates);
      set((state) => ({
        injectables: state.injectables
          .map((injectable) => (injectable.id === id ? updated : injectable))
          .sort((a, b) => a.name.localeCompare(b.name)),
        loading: false,
      }));
      return updated;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update injectable'),
      });
      throw error;
    }
  },
  deleteInjectable: async (id) => {
    set({ loading: true, error: null });
    try {
      await injectableService.deleteInjectable(id);
      set((state) => ({
        injectables: state.injectables.filter((injectable) => injectable.id !== id),
        loading: false,
      }));
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to delete injectable'),
      });
      throw error;
    }
  },
}));
