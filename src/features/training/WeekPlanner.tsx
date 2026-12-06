import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { addDaysIso, blockCovering, dayTypeFor, weekDates, workoutFor } from '@/domain';
import { DayDialog } from '@/features/plans/DayDialog';
import { copyWeekForward } from '@/features/plans/dayOverrides';
import { useNameLookup } from '@/features/protocol/usePlanContext';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { useWorkoutName } from './useWorkoutName';
import { selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

export function WeekPlanner(): React.JSX.Element {
  const today = useToday();
  const weekStartsOn = useAppStore((s) => selectSettings(s).weekStartsOn);
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const dayTypeName = useNameLookup('dayTypes');
  const workoutName = useWorkoutName();
  const [anchor, setAnchor] = useState(today);
  const dates = weekDates(anchor, weekStartsOn);

  async function copyToNextWeek(): Promise<void> {
    const copied = await copyWeekForward(dates);
    toast.success(copied === 0 ? 'No plan block covers next week' : 'Copied to next week');
    if (copied > 0) {
      setAnchor(addDaysIso(anchor, 7));
    }
  }

  return (
    <section aria-labelledby="week-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="week-heading" className="flex-1 font-medium">
          Week of {format(parseISO(dates[0]!), 'd MMM')}
        </h2>
        <Button variant="ghost" size="sm" onClick={() => setAnchor(addDaysIso(anchor, -7))}>
          Previous
        </Button>
        {!dates.includes(today) && (
          <Button variant="ghost" size="sm" onClick={() => setAnchor(today)}>
            This week
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setAnchor(addDaysIso(anchor, 7))}>
          Next
        </Button>
      </div>
      <ul className="divide-y rounded-xl border">
        {dates.map((date) => {
          const block = blockCovering(date, planBlocks);
          const dayType = dayTypeFor(date, planBlocks, plannedDays);
          const workout = workoutFor(date, planBlocks, plannedDays);
          const changed = plannedDays.some((d) => d.date === date);
          return (
            <li
              key={date}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 text-sm',
                date === today && 'bg-muted/40',
              )}
              aria-label={format(parseISO(date), 'EEEE d MMMM')}
            >
              <span className="w-20 shrink-0">
                <span className="block font-medium">{format(parseISO(date), 'EEE d')}</span>
                {date === today && <span className="text-xs text-muted-foreground">Today</span>}
              </span>
              <span className="min-w-0 flex-1">
                {block ? (
                  <>
                    <span className="block">
                      {workout ? (
                        <Link to={`/training/log/${date}`} className="hover:underline">
                          {workoutName(workout)}
                        </Link>
                      ) : (
                        'No workout'
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {dayType ? dayTypeName(dayType) : 'No day type'}
                      {changed && ' · changed for this date'}
                    </span>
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
        <Button variant="outline" size="sm" onClick={() => void copyToNextWeek()}>
          Copy this week to next week
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link to="/more/plans">Edit weekly pattern</Link>
        </Button>
      </div>
    </section>
  );
}
