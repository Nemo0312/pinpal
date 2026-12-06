import { useStore } from 'zustand';
import { AppDatabase } from '@/db/database';
import { createAppStore, type AppState } from './appStore';

export { overdueAfterMinutes, selectSettings, type AppState, type AppStatus } from './appStore';

/** The app-wide store, backed by the real IndexedDB database. */
export const appStore = createAppStore(new AppDatabase());

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
