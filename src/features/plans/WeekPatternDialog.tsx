import { useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PlanBlock } from '@/domain';
import { orderedWeekdays, WEEKDAY_LONG } from '@/features/protocol/format';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';

type Pattern = NonNullable<PlanBlock['weekPattern']>;
type WeekdayKey = keyof Pattern;
const NONE = 'none';

export function WeekPatternDialog({ block }: { block: PlanBlock }): React.JSX.Element {
  const weekStartsOn = useAppStore((s) => selectSettings(s).weekStartsOn);
  const dayTypes = useCollection('dayTypes').filter((d) => !d.archivedAt);
  const workouts = useCollection('workoutTemplates').filter((w) => !w.archivedAt);
  const [open, setOpen] = useState(false);
  const [pattern, setPattern] = useState<Pattern>(block.weekPattern ?? {});
  const [workoutPattern, setWorkoutPattern] = useState<Pattern>(block.workoutPattern ?? {});

  async function save(): Promise<void> {
    try {
      await appStore.getState().save('planBlocks', {
        ...block,
        weekPattern: pattern,
        workoutPattern,
        updatedAt: new Date().toISOString(),
      });
      toast.success('Weekly pattern saved');
      setOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setPattern(block.weekPattern ?? {});
          setWorkoutPattern(block.workoutPattern ?? {});
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Weekly pattern
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Weekly pattern for “{block.name}”</DialogTitle>
          <DialogDescription>
            The usual day type and workout for each weekday. Single dates can still be changed from
            Today or the Training week view.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {orderedWeekdays(weekStartsOn).map((day) => {
            const key = String(day) as WeekdayKey;
            const set =
              (setter: typeof setPattern) =>
              (v: string): void =>
                setter((p) => {
                  const next = { ...p };
                  if (v === NONE) {
                    delete next[key];
                  } else {
                    next[key] = v;
                  }
                  return next;
                });
            return (
              <fieldset
                key={day}
                className="grid gap-2 sm:grid-cols-[6rem_1fr_1fr] sm:items-center"
              >
                <legend className="sr-only">{WEEKDAY_LONG[day]}</legend>
                <span className="text-sm font-medium" aria-hidden>
                  {WEEKDAY_LONG[day]}
                </span>
                <Select value={pattern[key] ?? NONE} onValueChange={set(setPattern)}>
                  <SelectTrigger aria-label={`${WEEKDAY_LONG[day]} day type`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No day type</SelectItem>
                    {dayTypes.map((dt) => (
                      <SelectItem key={dt.id} value={dt.id}>
                        {dt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={workoutPattern[key] ?? NONE} onValueChange={set(setWorkoutPattern)}>
                  <SelectTrigger aria-label={`${WEEKDAY_LONG[day]} workout`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No workout</SelectItem>
                    {workouts.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </fieldset>
            );
          })}
        </div>
        <DialogFooter>
          <Button onClick={() => void save()}>Save pattern</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
