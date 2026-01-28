import { create } from 'zustand';
import { InjectionLog } from '../domain/injections/injection.model';
import { CreateInjectionLogInput } from '../domain/injections/injection.types';
import { injectionService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface InjectionState {
  injections: InjectionLog[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadInjectionsForInjectable: (injectableId: string, from?: string, to?: string) => Promise<void>;
  loadAllInjections: (from?: string, to?: string) => Promise<void>;
  logInjection: (input: CreateInjectionLogInput) => Promise<InjectionLog>;
}

export const selectInjectionsForInjectable = (
  state: InjectionState,
  injectableId: string,
): InjectionLog[] => state.injections.filter((log) => log.injectableId === injectableId);

export const useInjectionStore = create<InjectionState>((set) => ({
  injections: [],
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadInjectionsForInjectable: async (injectableId, from, to) => {
    set({ loading: true, error: null });
    try {
      const injections = await injectionService.listInjectionsForInjectable(injectableId, from, to);
      set({ injections, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load injections'),
      });
      throw error;
    }
  },
  loadAllInjections: async (from, to) => {
    set({ loading: true, error: null });
    try {
      const injections = await injectionService.listAllInjections(from, to);
      set({ injections, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load injections'),
      });
      throw error;
    }
  },
  logInjection: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await injectionService.logInjection(input);
      set((state) => ({
        injections: [created, ...state.injections],
        loading: false,
      }));
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to log injection'),
      });
      throw error;
    }
  },
}));
