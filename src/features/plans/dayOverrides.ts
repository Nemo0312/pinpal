// Writes per-date overrides (day type, workout, meals, note) on top of the block's weekly patterns.
import { toast } from 'sonner';
import {
  addDaysIso,
  applyDayOverride,
  blockCovering,
  dayTypeFor,
  workoutFor,
  type DayOverrideChange,
} from '@/domain';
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

/**
 * Copies each date's day type, workout and meal swaps to the same weekday next week, storing
 * only what differs from the target's own pattern. Returns how many dates were copied; dates
 * with no plan block next week are left out. Date notes stay with their date.
 */
export async function copyWeekForward(dates: readonly string[]): Promise<number> {
  const { planBlocks: blocks, plannedDays: days } = appStore.getState().data;
  const planBlocks = Object.values(blocks);
  const plannedDays = Object.values(days);
  let copied = 0;
  for (const date of dates) {
    const target = addDaysIso(date, 7);
    const block = blockCovering(target, planBlocks);
    if (!block) {
      continue;
    }
    const dayType = dayTypeFor(date, planBlocks, plannedDays);
    const workout = workoutFor(date, planBlocks, plannedDays);
    const patternDayType = dayTypeFor(target, [block], []);
    const patternWorkout = workoutFor(target, [block], []);
    // Meal swaps refer to the day type's time blocks, so they carry over with it.
    const sourceMeals = plannedDays.find((d) => d.date === date)?.meals ?? [];
    await setDayOverride(target, block.id, {
      dayTypeId: dayType === patternDayType ? null : (dayType ?? null),
      workout: workout === patternWorkout ? null : (workout ?? 'none'),
      meals: sourceMeals,
    });
    copied++;
  }
  return copied;
}
