// Writes per-date overrides (day type, workout) on top of the block's weekly patterns.
import { toast } from 'sonner';
import { applyDayOverride, type DayOverrideChange } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';

export async function setDayOverride(
  date: string,
  planBlockId: string,
  change: DayOverrideChange,
): Promise<void> {
  const state = appStore.getState();
  const existing = Object.values(state.data.plannedDays).find((d) => d.date === date);
  const next = applyDayOverride(existing, change, {
    id: crypto.randomUUID(),
    planBlockId,
    date,
    now: new Date().toISOString(),
  });
  try {
    if (next) {
      await state.save('plannedDays', next);
    } else if (existing) {
      await state.remove('plannedDays', existing.id);
    }
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
