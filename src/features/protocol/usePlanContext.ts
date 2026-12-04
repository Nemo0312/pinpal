import { useMemo } from 'react';
import { effectiveDoseLogs, type DoseLog, type PlanContext } from '@/domain';
import { useCollection } from '@/store/hooks';

/** Everything the dose engine needs, from the store. */
export function usePlanContext(): PlanContext {
  const regimens = useCollection('regimens');
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const scheduleTemplates = useCollection('scheduleTemplates');
  return useMemo(
    () => ({ regimens, planBlocks, plannedDays, scheduleTemplates }),
    [regimens, planBlocks, plannedDays, scheduleTemplates],
  );
}

/** Dose logs after applying corrections, newest first. */
export function useEffectiveDoseLogs(): DoseLog[] {
  const logs = useCollection('doseLogs');
  return useMemo(
    () => effectiveDoseLogs(logs).toSorted((a, b) => b.takenAt.localeCompare(a.takenAt)),
    [logs],
  );
}

/** Lookup by id for names in lists. */
export function useNameLookup(
  collection: 'dayTypes' | 'blockTypes' | 'items',
): (id: string) => string | undefined {
  const records = useCollection(collection);
  return useMemo(() => {
    const map = new Map(records.map((r) => [r.id, r.name]));
    return (id: string) => map.get(id);
  }, [records]);
}
