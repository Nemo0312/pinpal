// Whether the tour is running and which step it's on. Finishing or skipping it records that
// in settings, so the invitation on Today stops showing.
import { createStore, useStore } from 'zustand';
import { appStore, selectSettings } from '@/store';
import { TOUR_STEPS } from './tourSteps';

const store = createStore<{ step: number | null }>(() => ({ step: null }));

export function useTourStep(): number | null {
  return useStore(store, (s) => s.step);
}

export function startTour(): void {
  store.setState({ step: 0 });
}

export function moveTour(by: 1 | -1): void {
  const { step } = store.getState();
  if (step === null) return;
  const next = step + by;
  if (next >= TOUR_STEPS.length) {
    void endTour();
  } else {
    store.setState({ step: Math.max(0, next) });
  }
}

/** Closes the tour (finished, skipped or "not now") and remembers it. */
export async function endTour(): Promise<void> {
  store.setState({ step: null });
  const state = appStore.getState();
  if (state.status !== 'unlocked') return;
  const settings = selectSettings(state);
  if (settings.tourDoneAt) return;
  await state.save('settings', {
    ...settings,
    tourDoneAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}
