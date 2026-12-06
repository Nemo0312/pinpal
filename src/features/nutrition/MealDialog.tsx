import { useState } from 'react';
import { toast } from 'sonner';
import { LibraryPicker } from '@/components/LibraryPicker';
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
import { mealTemplateSchema, portionMacros, portionsMacros, type MealTemplate } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { FoodDialog } from './FoodDialog';
import { formatMacros, useFoodMap } from './macros';
import { rowsToPortions, toRows, type PortionRow as Row } from './portions';

export function FoodPortionsEditor({
  rows,
  onChange,
}: {
  rows: Row[];
  onChange: (rows: Row[]) => void;
}): React.JSX.Element {
  const foods = useCollection('foods');
  const foodMap = useFoodMap();
  const update = (key: string, patch: Partial<Row>): void =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="grid gap-2">
      {rows.map((row, i) => {
        const food = row.foodId ? foodMap.get(row.foodId) : undefined;
        const grams = Number(row.grams);
        return (
          <div key={row.key} className="grid gap-1 rounded-lg border p-2">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <LibraryPicker
                  label={`Food ${i + 1}`}
                  placeholder="Choose a food"
                  options={foods}
                  value={row.foodId}
                  onChange={(id) => update(row.key, { foodId: id })}
                />
              </div>
              <Input
                aria-label={`Grams of food ${i + 1}`}
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-20"
                value={row.grams}
                onChange={(e) => update(row.key, { grams: e.target.value })}
              />
              <span className="text-sm text-muted-foreground">g</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Remove food ${i + 1}`}
                onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
              >
                Remove
              </Button>
            </div>
            {food && grams > 0 && (
              <p className="pl-1 text-xs text-muted-foreground tabular-nums">
                {formatMacros(portionMacros(food, grams))}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...rows, { key: crypto.randomUUID(), grams: '' }])}
        >
          Add food
        </Button>
        <FoodDialog
          trigger={
            <Button type="button" variant="ghost" size="sm">
              New food
            </Button>
          }
          onSaved={(food) =>
            onChange([...rows, { key: crypto.randomUUID(), foodId: food.id, grams: '100' }])
          }
        />
      </div>
    </div>
  );
}

export function MealDialog({
  meal,
  trigger,
}: {
  meal?: MealTemplate;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const foodMap = useFoodMap();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string>();
  const portions = rowsToPortions(rows);
  const totals = portionsMacros(portions, foodMap).totals;

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const parsed = mealTemplateSchema.safeParse({
      ...meal,
      id: meal?.id ?? crypto.randomUUID(),
      name: name.trim(),
      isCustom: true,
      items: portions,
      notes: notes.trim() || undefined,
      createdAt: meal?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('mealTemplates', parsed.data);
      toast.success(meal ? 'Meal saved' : `Added ${parsed.data.name}`);
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setName(meal?.name ?? '');
          setRows(meal ? toRows(meal.items) : [{ key: crypto.randomUUID(), grams: '' }]);
          setNotes(meal?.notes ?? '');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{meal ? `Edit ${meal.name}` : 'New meal'}</DialogTitle>
            <DialogDescription>
              Foods and grams, measured in the state shown next to each food (raw, cooked, dry).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="meal-name">Name</Label>
            <Input
              id="meal-name"
              placeholder="e.g. Breakfast (fixed), Pre-workout shake"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <FoodPortionsEditor rows={rows} onChange={setRows} />
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm font-medium tabular-nums">
            Total: {formatMacros(totals)}
          </p>
          <div className="grid gap-2">
            <Label htmlFor="meal-notes">Notes (optional)</Label>
            <Input id="meal-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim() || portions.length === 0}>
              {meal ? 'Save meal' : 'Add meal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
