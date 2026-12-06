// Coach mode: reviewing someone else's file without a vault. Nothing is stored; closing it (or
// the tab) discards the file and the draft.
import { createStore, useStore } from 'zustand';

const store = createStore<{ open: boolean }>(() => ({ open: false }));

export function openCoachMode(): void {
  store.setState({ open: true });
}

export function closeCoachMode(): void {
  store.setState({ open: false });
}

export function useCoachMode(): boolean {
  return useStore(store, (s) => s.open);
}
