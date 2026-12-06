import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import {
  addDaysIso,
  blockCovering,
  dayTypeFor,
  effectiveDoseLogs,
  isoDateSchema,
  logForScheduledDose,
  plannedMeals,
  scheduleForDate,
  templateFor,
  weekDates,
  workoutFor,
} from '@/domain';
import { ExportDialog } from '@/features/export/ExportDialog';
import { DayDialog } from '@/features/plans/DayDialog';
import { copyWeekForward } from '@/features/plans/dayOverrides';
import { useNameLookup } from '@/features/protocol/usePlanContext';
import { useWorkoutName } from '@/features/training/useWorkoutName';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { WeekNotes } from './WeekNotes';
import { WeekReviewSection } from './WeekReviewSection';

function shortDate(date: string): string {
  return format(parseISO(date), 'EEE d MMM');
}

/** One week at a glance: each day's plan, how it went, and the week's notes. */
export function WeekScreen(): React.JSX.Element {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const anchor = requested && isoDateSchema.safeParse(requested).success ? requested : today;
  const weekStartsOn = useAppStore((s) => selectSettings(s).weekStartsOn);
  const dates = weekDates(anchor, weekStartsOn);

  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const regimens = useCollection('regimens');
  const scheduleTemplates = useCollection('scheduleTemplates');
  const mealTemplates = useCollection('mealTemplates');
  const doseLogs = useCollection('doseLogs');
  const coachReviews = useCollection('coachReviews');
  const dayTypeName = useNameLookup('dayTypes');
  const workoutName = useWorkoutName();
  const [copying, setCopying] = useState(false);

  const meals = new Map(mealTemplates.map((m) => [m.id, m]));
  const logs = effectiveDoseLogs(doseLogs);
  const coachNotes = (date: string): Array<{ id: string; who: string; text: string }> =>
    coachReviews.flatMap((r) =>
      r.comments
        .filter((c) => c.target.type === 'day' && c.target.date === date)
        .map((c) => ({ id: c.id, who: r.reviewer ?? 'Coach', text: c.text })),
    );

  function goTo(date: string): void {
    setParams(date === today ? {} : { date }, { replace: true });
  }

  async function copyToNextWeek(): Promise<void> {
    setCopying(true);
    try {
      const copied = await copyWeekForward(dates);
      if (copied === 0) {
        toast.error('No plan block covers next week');
      } else {
        toast.success('Copied to next week');
        goTo(addDaysIso(anchor, 7));
      }
    } finally {
      setCopying(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Week"
        description={`${shortDate(dates[0]!)} – ${format(parseISO(dates[6]!), 'EEE d MMM yyyy')}`}
        actions={<ExportDialog key={dates[0]} from={dates[0]!} to={dates[6]!} />}
      />
      <div className="grid gap-6">
        <section aria-label="Days" className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => goTo(addDaysIso(anchor, -7))}>
              Previous
            </Button>
            {!dates.includes(today) && (
              <Button variant="ghost" size="sm" onClick={() => goTo(today)}>
                This week
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => goTo(addDaysIso(anchor, 7))}>
              Next
            </Button>
          </div>
          <ul className="divide-y rounded-xl border">
            {dates.map((date) => {
              const block = blockCovering(date, planBlocks);
              const dayType = dayTypeFor(date, planBlocks, plannedDays);
              const workout = workoutFor(date, planBlocks, plannedDays);
              const plannedDay = plannedDays.find((d) => d.date === date);
              const template = templateFor(dayType, scheduleTemplates);
              const dayMeals = plannedMeals(template, plannedDay, meals);
              const doses = scheduleForDate(regimens, date, dayType, template);
              const taken = doses.filter(
                (d) => logForScheduledDose(d, logs)?.status === 'taken',
              ).length;
              return (
                <li
                  key={date}
                  aria-label={format(parseISO(date), 'EEEE d MMMM')}
                  className={cn(
                    'flex items-start gap-3 px-4 py-3 text-sm',
                    date === today && 'bg-muted/40',
                  )}
                >
                  <span className="w-20 shrink-0">
                    <span className="block font-medium">{format(parseISO(date), 'EEE d')}</span>
                    {date === today && <span className="text-xs text-muted-foreground">Today</span>}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    {block ? (
                      <>
                        <span>
                          {workout ? (
                            <Link to={`/training/log/${date}`} className="hover:underline">
                              {workoutName(workout)}
                            </Link>
                          ) : (
                            'No workout'
                          )}
                          <span className="text-muted-foreground">
                            {' · '}
                            {dayType ? dayTypeName(dayType) : 'No day type'}
                          </span>
                        </span>
                        {dayMeals.length > 0 && (
                          <span className="text-muted-foreground">
                            Meals:{' '}
                            {dayMeals
                              .map((m) => `${m.meal.name}${m.swapped ? ' (swapped)' : ''}`)
                              .join(', ')}
                          </span>
                        )}
                        {doses.length > 0 && (
                          <span className="text-muted-foreground">
                            {date <= today
                              ? `Doses: ${taken} of ${doses.length} taken`
                              : `Doses: ${doses.length} planned`}
                          </span>
                        )}
                        {plannedDay?.notes && <span>{plannedDay.notes}</span>}
                        {coachNotes(date).map((c) => (
                          <span key={c.id} className="text-muted-foreground">
                            <Link to="/more/reviews" className="font-medium hover:underline">
                              {c.who}
                            </Link>
                            : {c.text}
                          </span>
                        ))}
                      </>
                    ) : (
                      <span className="text-muted-foreground">No plan block</span>
                    )}
                  </span>
                  {block && <DayDialog date={date} block={block} plannedDays={plannedDays} />}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={copying}
              onClick={() => void copyToNextWeek()}
            >
              Copy this week to next week
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/more/plans">Edit weekly pattern</Link>
            </Button>
          </div>
        </section>

        <WeekReviewSection dates={dates} today={today} />
        <WeekNotes key={dates[0]} dates={dates} />
      </div>
    </>
  );
}
