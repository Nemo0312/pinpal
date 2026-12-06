import { useState } from 'react';
import { format, parseISO } from 'date-fns';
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
import { Textarea } from '@/components/ui/textarea';
import { dayTypeFor, templateFor, workoutFor, type PlanBlock, type PlannedDay } from '@/domain';
import { useNameLookup } from '@/features/protocol/usePlanContext';
import { useWorkoutName } from '@/features/training/useWorkoutName';
import { useCollection } from '@/store/hooks';
import { setDayOverride } from './dayOverrides';

const PATTERN = 'pattern';
const USUAL = 'usual';
const NONE = 'none';

/** Changes one date's day type, workout, meals and note, on top of the weekly pattern. */
export function DayDialog({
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
  const [note, setNote] = useState('');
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
      notes: note,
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
          setNote(override?.notes ?? '');
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Change ${format(parseISO(date), 'EEEE d MMMM')}`}
        >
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
        <div className="grid gap-2">
          <Label htmlFor="day-note">Note for this date</Label>
          <Textarea
            id="day-note"
            rows={2}
            maxLength={5000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button onClick={() => void save()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
