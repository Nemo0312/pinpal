// Today's plan, worked out once for all the dashboard widgets: the plan block and day type,
// the workout, and the scheduled doses with their logs. Same rules as the Today screen.
import { useMemo } from 'react';
import {
  blockCovering,
  blockProgress,
  dayTypeFor,
  doseStatus,
  localTimeOfDay,
  logForScheduledDose,
  scheduleForDate,
  templateFor,
  toIsoDate,
  workoutFor,
  type BlockProgress,
  type PlanBlock,
  type PlannedDay,
} from '@/domain';
import { useEffectiveDoseLogs, usePlanContext } from '@/features/protocol/usePlanContext';
import { buildTimeline } from '@/features/today/timeline';
import type { DoseRowData } from '@/features/today/DoseRow';
import { useNow } from '@/lib/useToday';
import { overdueAfterMinutes, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

export interface TodayPlan {
  now: Date;
  today: string;
  block: PlanBlock | undefined;
  progress: BlockProgress | undefined;
  override: PlannedDay | undefined;
  dayTypeId: string | undefined;
  workoutId: string | undefined;
  workoutLogged: boolean;
  /** Scheduled doses in timeline order, then the ones for any time of day. */
  doses: DoseRowData[];
}

export function useTodayPlan(): TodayPlan {
  const now = useNow();
  const today = toIsoDate(now);
  const nowTime = localTimeOfDay(now);
  const context = usePlanContext();
  const items = useCollection('items');
  const logs = useEffectiveDoseLogs();
  const settings = useAppStore(selectSettings);
  const workoutLogs = useCollection('workoutLogs');
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const block = blockCovering(today, context.planBlocks);
  const dayTypeId = dayTypeFor(today, context.planBlocks, context.plannedDays);
  const template = templateFor(dayTypeId, context.scheduleTemplates);
  const statusContext = { today, nowTime, overdueAfterMinutes: overdueAfterMinutes(settings) };
  const rows: DoseRowData[] = scheduleForDate(context.regimens, today, dayTypeId, template).flatMap(
    (dose) => {
      const item = itemById.get(dose.itemId);
      if (!item) return [];
      const log = logForScheduledDose(dose, logs);
      return [{ dose, item, log, status: doseStatus(dose, log, statusContext) }];
    },
  );
  const timeline = buildTimeline(rows, template);

  return {
    now,
    today,
    block,
    progress: block ? blockProgress(block, today) : undefined,
    override: context.plannedDays.find((d) => d.date === today),
    dayTypeId,
    workoutId: workoutFor(today, context.planBlocks, context.plannedDays),
    workoutLogged: workoutLogs.some((l) => l.date === today && l.sets.length > 0),
    doses: [...timeline.entries.flatMap((e) => e.rows), ...timeline.anytime],
  };
}
