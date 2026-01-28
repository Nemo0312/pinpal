import { create } from 'zustand';
import { Settings } from '../domain/settings/settings.model';
import { UpdateSettingsInput } from '../domain/settings/settings.types';
import { settingsService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface SettingsState {
  settings: Settings | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadSettings: () => Promise<void>;
  updateSettings: (updates: UpdateSettingsInput) => Promise<Settings>;
  initializeSettings: () => Promise<Settings>;
}

export const selectSettings = (state: SettingsState): Settings | null => state.settings;

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: null,
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadSettings: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await settingsService.getSettings();
      set({ settings, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load settings'),
      });
      throw error;
    }
  },
  updateSettings: async (updates) => {
    set({ loading: true, error: null });
    try {
      const settings = await settingsService.updateSettings(updates);
      set({ settings, loading: false });
      return settings;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update settings'),
      });
      throw error;
    }
  },
  initializeSettings: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await settingsService.initializeSettings();
      set({ settings, loading: false });
      return settings;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to initialize settings'),
      });
      throw error;
    }
  },
}));
