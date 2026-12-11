import { useMemo } from 'react';
import { defaultDashboard, type DashboardLayout } from '@/domain';
import { appStore, selectSettings, useAppStore } from '@/store';

/** The saved layout, or the default one until the user first changes it. */
export function useDashboardLayout(): DashboardLayout {
  const saved = useAppStore((s) => selectSettings(s).dashboard);
  // Default widgets get fresh ids each time; they only need to be stable while on screen.
  return useMemo(() => saved ?? defaultDashboard(() => crypto.randomUUID()), [saved]);
}

export async function saveDashboardLayout(layout: DashboardLayout | undefined): Promise<void> {
  const state = appStore.getState();
  const settings = selectSettings(state);
  const { dashboard: _previous, ...rest } = settings;
  await state.save('settings', {
    ...rest,
    ...(layout ? { dashboard: layout } : {}),
    updatedAt: new Date().toISOString(),
  });
}
