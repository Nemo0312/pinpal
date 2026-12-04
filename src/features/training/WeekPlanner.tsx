import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  addDaysIso,
  blockCovering,
  dayTypeFor,
  templateFor,
  weekDates,
  workoutFor,
  type PlanBlock,
  type PlannedDay,
} from '@/domain';
import { setDayOverride } from '@/features/plans/dayOverrides';
import { useNameLookup } from '@/features/protocol/usePlanContext';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { useWorkoutName } from './useWorkoutName';
import { selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

const PATTERN = 'pattern';
const USUAL = 'usual';
const NONE = 'none';

function DayDialog({
  date,
  block,
  plannedDays,
}: {
  date: string;
  block: PlanBlock;
  plannedDays: PlannedDay[];
}): React.JSX.Element {
  const dayTypes = useCollection('dayTypes').filter((d) => !d.archivedAt);
  const workouts = useCollection('workoutTemplates').filter((w) => !w.archivedAt);
  const dayTypeName = useNameLookup('dayTypes');
  const workoutName = useWorkoutName();
  const override = plannedDays.find((d) => d.date === date);
  const patternDayType = dayTypeFor(date, [block], []);
  const patternWorkout = workoutFor(date, [block], []);
  const [open, setOpen] = useState(false);
  const [dayType, setDayType] = useState(PATTERN);
  const [workout, setWorkout] = useState(PATTERN);
  const [mealSwaps, setMealSwaps] = useState<Record<string, string>>({});
  const scheduleTemplates = useCollection('scheduleTemplates');
  const meals = useCollection('mealTemplates').filter((m) => !m.archivedAt);
  const mealName = (id: string): string => meals.find((m) => m.id === id)?.name ?? 'Unknown meal';
  const effectiveDayType = dayType === PATTERN ? patternDayType : dayType;
  const mealBlocks = (templateFor(effectiveDayType, scheduleTemplates)?.blocks ?? []).filter(
    (b) => b.mealTemplateId,
  );

  async function save(): Promise<void> {
    await setDayOverride(date, block.id, {
      dayTypeId: dayType === PATTERN ? null : dayType,
      workout: workout === PATTERN ? null : workout,
      meals: mealBlocks.flatMap((b) => {
        const swap = mealSwaps[b.id];
        return swap && swap !== USUAL && swap !== b.mealTemplateId
          ? [{ timeBlockId: b.id, mealTemplateId: swap }]
          : [];
      }),
    });
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDayType(override?.dayTypeId ?? PATTERN);
          setWorkout(override?.noWorkout ? NONE : (override?.workoutTemplateId ?? PATTERN));
          setMealSwaps(
            Object.fromEntries(override?.meals.map((m) => [m.timeBlockId, m.mealTemplateId]) ?? []),
          );
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Change
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{format(parseISO(date), 'EEEE d MMMM')}</DialogTitle>
          <DialogDescription>
            Changes this date only. Other weeks keep the pattern.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="day-type">Day type</Label>
            <Select value={dayType} onValueChange={setDayType}>
              <SelectTrigger id="day-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={PATTERN}>
                  Weekly pattern ({patternDayType ? dayTypeName(patternDayType) : 'none'})
                </SelectItem>
                {dayTypes.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="day-workout">Workout</Label>
            <Select value={workout} onValueChange={setWorkout}>
              <SelectTrigger id="day-workout" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={PATTERN}>
                  Weekly pattern ({patternWorkout ? workoutName(patternWorkout) : 'no workout'})
                </SelectItem>
                <SelectItem value={NONE}>No workout</SelectItem>
                {workouts.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {mealBlocks.length > 0 && (
          <fieldset className="grid gap-3">
            <legend className="mb-1 text-sm font-medium">Meals</legend>
            {mealBlocks.map((b) => (
              <div key={b.id} className="grid gap-1">
                <Label htmlFor={`meal-${b.id}`} className="text-xs text-muted-foreground">
                  {b.start}
                  {b.label && ` · ${b.label}`}
                </Label>
                <Select
                  value={mealSwaps[b.id] ?? USUAL}
                  onValueChange={(v) => setMealSwaps((m) => ({ ...m, [b.id]: v }))}
                >
                  <SelectTrigger id={`meal-${b.id}`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={USUAL}>Usual ({mealName(b.mealTemplateId!)})</SelectItem>
                    {meals
                      .filter((m) => m.id !== b.mealTemplateId)
                      .map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </fieldset>
        )}
        <DialogFooter>
          <Button onClick={() => void save()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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
    let copied = 0;
    for (const date of dates) {
      const target = addDaysIso(date, 7);
      const block = blockCovering(target, planBlocks);
      if (!block) {
        continue;
      }
      const dayType = dayTypeFor(date, planBlocks, plannedDays);
      const workout = workoutFor(date, planBlocks, plannedDays);
      // Only store what differs from the target date's own pattern.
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
