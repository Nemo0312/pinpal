import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { BackupReminderBanner } from '@/components/BackupReminderBanner';
import { PageHeader } from '@/components/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  blockCovering,
  blockProgress,
  dayTypeFor,
  doseStatus,
  localDateOf,
  localTimeOfDay,
  logForScheduledDose,
  regimenActiveOn,
  scheduleForDate,
  templateFor,
  toIsoDate,
  workoutFor,
} from '@/domain';
import { describeDose } from '@/features/protocol/format';
import { LogDoseDialog } from '@/features/protocol/LogDoseDialog';
import { setDayOverride } from '@/features/plans/dayOverrides';
import { useWorkoutName } from '@/features/training/useWorkoutName';
import {
  useEffectiveDoseLogs,
  useNameLookup,
  usePlanContext,
} from '@/features/protocol/usePlanContext';
import { useNow } from '@/lib/useToday';
import { overdueAfterMinutes, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { MacroTable } from '@/features/nutrition/MacroTable';
import { targetTotals } from '@/features/nutrition/macros';
import { useDayNutrition } from '@/features/nutrition/useDayNutrition';
import { SampleDataBanner } from '@/features/demo/SampleDataBanner';
import { TourInvite } from '@/features/tour/TourInvite';
import { DailyLogCard } from './DailyLogCard';
import { DoseRow, type DoseRowData } from './DoseRow';
import { MealRow } from './MealRow';
import { buildTimeline } from './timeline';

function LoadIssuesAlert(): React.JSX.Element | null {
  const count = useAppStore((s) => s.loadIssues.length);
  if (count === 0) {
    return null;
  }
  return (
    <Alert variant="destructive" className="mb-6">
      <AlertTitle>
        {count} saved {count === 1 ? 'record' : 'records'} couldn’t be read
      </AlertTitle>
      <AlertDescription>
        They are still stored but are hidden. This can happen after an update. Keep your backups.
      </AlertDescription>
    </Alert>
  );
}

export function TodayScreen(): React.JSX.Element {
  const now = useNow();
  const today = toIsoDate(now);
  const nowTime = localTimeOfDay(now);
  const context = usePlanContext();
  const items = useCollection('items');
  const dayTypes = useCollection('dayTypes');
  const logs = useEffectiveDoseLogs();
  const settings = useAppStore(selectSettings);
  const blockTypeName = useNameLookup('blockTypes');
  const workoutName = useWorkoutName();
  const workoutLogs = useCollection('workoutLogs');
  const nutrition = useDayNutrition(today);

  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const block = blockCovering(today, context.planBlocks);
  const progress = block ? blockProgress(block, today) : undefined;
  const override = context.plannedDays.find((d) => d.date === today);
  const dayTypeId = dayTypeFor(today, context.planBlocks, context.plannedDays);
  const template = templateFor(dayTypeId, context.scheduleTemplates);
  const workoutId = workoutFor(today, context.planBlocks, context.plannedDays);
  const workoutLogged = workoutLogs.some((l) => l.date === today && l.sets.length > 0);

  const statusContext = {
    today,
    nowTime,
    overdueAfterMinutes: overdueAfterMinutes(settings),
  };
  const rows: DoseRowData[] = scheduleForDate(context.regimens, today, dayTypeId, template).flatMap(
    (dose) => {
      const item = itemById.get(dose.itemId);
      if (!item) {
        return [];
      }
      const log = logForScheduledDose(dose, logs);
      return [{ dose, item, log, status: doseStatus(dose, log, statusContext) }];
    },
  );

  const timeline = buildTimeline(rows, template);
  const doneCount = rows.filter((r) => r.log).length;

  const asNeeded = context.regimens.filter(
    (r) => r.frequency.type === 'asNeeded' && regimenActiveOn(r, today) && itemById.has(r.itemId),
  );
  const unscheduledToday = logs.filter(
    (l) => !l.scheduledFor && localDateOf(l.takenAt) === today && itemById.has(l.itemId),
  );
  const nothingSetUp = context.regimens.length === 0 && nutrition.planned.length === 0;
  const mealFor = (timeBlockId: string) =>
    nutrition.planned.find((p) => p.timeBlockId === timeBlockId);
  const targets = targetTotals(nutrition.dayType);

  return (
    <>
      <PageHeader title="Today" description={format(now, 'EEEE d MMMM')} />
      <LoadIssuesAlert />
      <SampleDataBanner />
      <TourInvite />
      <BackupReminderBanner />

      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {block && progress?.status === 'active' ? (
          <span className="text-muted-foreground">
            {block.name} · Week {progress.week} of {progress.totalWeeks}
          </span>
        ) : (
          <Link to="/more/plans" className="text-muted-foreground underline underline-offset-4">
            No plan block today
          </Link>
        )}
        {block && (
          <span className="flex items-center gap-2">
            <Select
              value={dayTypeId ?? ''}
              onValueChange={(v) => void setDayOverride(today, block.id, { dayTypeId: v })}
            >
              <SelectTrigger aria-label="Today’s day type" size="sm" className="w-40">
                <SelectValue placeholder="No day type" />
              </SelectTrigger>
              <SelectContent>
                {dayTypes
                  .filter((d) => !d.archivedAt)
                  .map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {override?.dayTypeId && (
              <Button
                variant="link"
                size="sm"
                className="px-0"
                onClick={() => void setDayOverride(today, block.id, { dayTypeId: null })}
              >
                Use weekly pattern
              </Button>
            )}
          </span>
        )}
        {rows.length > 0 && (
          <span className="ml-auto font-medium">
            {doneCount} of {rows.length} done
          </span>
        )}
      </div>

      {workoutId && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Workout</p>
            <p className="font-medium">{workoutName(workoutId)}</p>
          </div>
          <Button asChild size="sm" variant={workoutLogged ? 'outline' : 'default'}>
            <Link to="/training/log/today">
              {workoutLogged ? 'Continue logging' : 'Log workout'}
            </Link>
          </Button>
        </div>
      )}

      {(nutrition.planned.length > 0 || targets) && (
        <section aria-label="Nutrition today" className="mb-6 rounded-xl border px-4 py-3">
          <MacroTable
            target={targets}
            planned={nutrition.plannedTotals}
            eaten={nutrition.eatenTotals}
          />
        </section>
      )}

      {nothingSetUp ? (
        <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Nothing scheduled yet</p>
          <p className="mt-1">
            Add compounds, medications or supplements with a schedule, or give your time blocks a
            meal. They show up here to tick off.
          </p>
          <Button asChild size="sm" className="mt-3">
            <Link to="/protocol">Go to Protocol</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-6">
          {timeline.entries.length === 0 && timeline.anytime.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing scheduled today.</p>
          )}
          {timeline.entries.length > 0 && (
            <ol className="grid gap-3" aria-label="Timeline">
              {timeline.entries.map((entry) => (
                <li key={entry.key} className="grid grid-cols-[3.5rem_1fr] gap-3">
                  <span className="pt-3 text-sm text-muted-foreground tabular-nums">
                    {entry.time}
                  </span>
                  {entry.kind === 'block' && entry.rows.length === 0 && !mealFor(entry.key) ? (
                    <p className="border-l-2 py-3 pl-3 text-sm text-muted-foreground">
                      {blockTypeName(entry.blockTypeId) ?? 'Block'}
                      {entry.end && ` until ${entry.end}`}
                      {entry.label && ` · ${entry.label}`}
                    </p>
                  ) : (
                    <div className="grid gap-1">
                      {entry.kind === 'block' && (
                        <p className="pt-2.5 text-sm font-medium">
                          {blockTypeName(entry.blockTypeId) ?? 'Block'}
                          {entry.label && (
                            <span className="font-normal text-muted-foreground">
                              {' '}
                              · {entry.label}
                            </span>
                          )}
                        </p>
                      )}
                      <ul className="divide-y rounded-xl border">
                        {entry.kind === 'block' &&
                          (() => {
                            const planned = mealFor(entry.key);
                            return planned ? (
                              <MealRow
                                date={today}
                                planned={planned}
                                log={nutrition.logs.find((l) => l.timeBlockId === entry.key)}
                              />
                            ) : null;
                          })()}
                        {entry.rows.map((row) => (
                          <DoseRow key={`${row.dose.regimenId}-${row.dose.slot}`} row={row} />
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}

          {timeline.anytime.length > 0 && (
            <section aria-labelledby="anytime-heading" className="grid gap-2">
              <h2 id="anytime-heading" className="font-medium">
                Any time today
              </h2>
              <ul className="divide-y rounded-xl border">
                {timeline.anytime.map((row) => (
                  <DoseRow key={`${row.dose.regimenId}-${row.dose.slot}`} row={row} />
                ))}
              </ul>
            </section>
          )}

          {asNeeded.length > 0 && (
            <section aria-labelledby="as-needed-heading" className="grid gap-2">
              <h2 id="as-needed-heading" className="font-medium">
                As needed
              </h2>
              <ul className="divide-y rounded-xl border">
                {asNeeded.map((regimen) => {
                  const item = itemById.get(regimen.itemId)!;
                  return (
                    <li key={regimen.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <Link to={`/protocol/${item.id}`} className="font-medium hover:underline">
                          {item.name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {describeDose(regimen.dose, item)}
                        </p>
                      </div>
                      <LogDoseDialog
                        item={item}
                        dose={regimen.dose}
                        regimenId={regimen.id}
                        trigger={
                          <Button variant="outline" size="sm">
                            Log
                          </Button>
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {unscheduledToday.length > 0 && (
            <section aria-labelledby="other-heading" className="grid gap-2">
              <h2 id="other-heading" className="font-medium">
                Also logged today
              </h2>
              <ul className="divide-y rounded-xl border text-sm">
                {unscheduledToday.map((log) => {
                  const item = itemById.get(log.itemId)!;
                  return (
                    <li key={log.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="w-12 text-muted-foreground tabular-nums">
                        {format(parseISO(log.takenAt), 'HH:mm')}
                      </span>
                      <span className="min-w-0 flex-1">
                        {item.name} · {describeDose(log.dose, item).split(' · ')[0]}
                        {log.status === 'skipped' && ' (skipped)'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      <div className="mt-8">
        <DailyLogCard date={today} />
      </div>
    </>
  );
}
