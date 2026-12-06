import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { mealLogSchema, portionsMacros, type MealLog, type PlannedMeal } from '@/domain';
import { formatMacros, useFoodMap } from '@/features/nutrition/macros';
import { FoodPortionsEditor } from '@/features/nutrition/MealDialog';
import { rowsToPortions, toRows, type PortionRow } from '@/features/nutrition/portions';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { appStore } from '@/store';

const STATUS_LABEL: Record<MealLog['status'], string> = {
  eaten: 'Eaten',
  skipped: 'Skipped',
  changed: 'Changed',
};

async function logMeal(
  date: string,
  planned: PlannedMeal,
  status: MealLog['status'],
  extra: Pick<MealLog, 'items' | 'notes'> = {},
): Promise<boolean> {
  const now = new Date().toISOString();
  const parsed = mealLogSchema.safeParse({
    id: crypto.randomUUID(),
    date,
    timeBlockId: planned.timeBlockId,
    mealTemplateId: planned.meal.id,
    status,
    ...extra,
    createdAt: now,
    updatedAt: now,
  });
  if (!parsed.success) {
    toast.error(errorMessage(parsed.error));
    return false;
  }
  try {
    await appStore.getState().save('mealLogs', parsed.data);
    return true;
  } catch (e) {
    toast.error(errorMessage(e));
    return false;
  }
}

function ChangedMealDialog({
  date,
  planned,
}: {
  date: string;
  planned: PlannedMeal;
}): React.JSX.Element {
  const foodMap = useFoodMap();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<PortionRow[]>([]);
  const [notes, setNotes] = useState('');
  const portions = rowsToPortions(rows);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const saved = await logMeal(date, planned, 'changed', {
      ...(portions.length > 0 ? { items: portions } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    if (saved) {
      toast.success('Meal recorded');
      setOpen(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRows(toRows(planned.meal.items));
          setNotes('');
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Changed
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>What did you have instead of {planned.meal.name}?</DialogTitle>
            <DialogDescription>
              Adjust the foods, or clear them and just leave a note (e.g. eating out).
            </DialogDescription>
          </DialogHeader>
          <FoodPortionsEditor rows={rows} onChange={setRows} />
          <p className="text-sm tabular-nums">
            {formatMacros(portionsMacros(portions, foodMap).totals)}
          </p>
          <div className="grid gap-2">
            <Label htmlFor="changed-notes">Note</Label>
            <Input
              id="changed-notes"
              placeholder="e.g. Cheat meal, eating out"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={portions.length === 0 && !notes.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MealRow({
  date,
  planned,
  log,
}: {
  date: string;
  planned: PlannedMeal;
  log: MealLog | undefined;
}): React.JSX.Element {
  const foodMap = useFoodMap();
  const shown = log?.items ?? planned.meal.items;
  const macros = portionsMacros(shown, foodMap).totals;

  return (
    <li
      aria-label={`${planned.meal.name}, ${log ? STATUS_LABEL[log.status] : 'not logged'}`}
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3', log && 'bg-muted/40')}
    >
      <div className="min-w-0 flex-1">
        <p className={cn('font-medium', log?.status === 'skipped' && 'line-through')}>
          {planned.meal.name}
          {planned.swapped && (
            <span className="font-normal text-muted-foreground"> (swapped today)</span>
          )}
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {log?.status === 'skipped' ? 'Skipped' : formatMacros(macros)}
          {log?.notes && ` · ${log.notes}`}
        </p>
      </div>
      {log ? (
        <>
          <Badge variant="secondary">{STATUS_LABEL[log.status]}</Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              void appStore
                .getState()
                .remove('mealLogs', log.id)
                .catch((e: unknown) => toast.error(errorMessage(e)))
            }
          >
            Undo
          </Button>
        </>
      ) : (
        <div className="flex gap-1">
          <Button size="sm" onClick={() => void logMeal(date, planned, 'eaten')}>
            Eaten
          </Button>
          <ChangedMealDialog date={date} planned={planned} />
          <Button variant="ghost" size="sm" onClick={() => void logMeal(date, planned, 'skipped')}>
            Skip
          </Button>
        </div>
      )}
    </li>
  );
}
