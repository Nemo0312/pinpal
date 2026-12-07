import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { foodSchema, kcalOf, formatNumber, type Food } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useDraftDialog } from '@/features/lock/useLockDraft';
import { BASIS_LABELS } from './macros';

interface Draft {
  name: string;
  category: string;
  basis: Food['basis'];
  protein: string;
  carbs: string;
  fat: string;
  kcal: string;
  isEstimate: boolean;
  pantry: boolean;
  notes: string;
}

function draftFrom(food?: Food, name = ''): Draft {
  return {
    name: food?.name ?? name,
    category: food?.category ?? '',
    basis: food?.basis ?? 'raw',
    protein: food ? String(food.per100g.protein) : '',
    carbs: food ? String(food.per100g.carbs) : '',
    fat: food ? String(food.per100g.fat) : '',
    kcal: food?.per100g.kcal !== undefined ? String(food.per100g.kcal) : '',
    isEstimate: food?.isEstimate ?? false,
    pantry: food?.pantry ?? false,
    notes: food?.notes ?? '',
  };
}

export interface FoodDialogProps {
  food?: Food;
  trigger: React.ReactNode;
  onSaved?: (food: Food) => void;
}

export function FoodDialog({ food, trigger, onSaved }: FoodDialogProps): React.JSX.Element {
  const { open, setOpen, draft, setDraft } = useDraftDialog(
    `food:${food?.id ?? 'new'}`,
    food ? `Food: ${food.name}` : 'New food',
    () => draftFrom(food),
  );
  const [error, setError] = useState<string>();
  const update = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }));
  const numbers = {
    protein: Number(draft.protein || 0),
    carbs: Number(draft.carbs || 0),
    fat: Number(draft.fat || 0),
  };

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const parsed = foodSchema.safeParse({
      ...food,
      id: food?.id ?? crypto.randomUUID(),
      name: draft.name.trim(),
      isCustom: food?.isCustom ?? true,
      ...(draft.category.trim() ? { category: draft.category.trim() } : { category: undefined }),
      basis: draft.basis,
      per100g: {
        ...numbers,
        ...(draft.kcal.trim() ? { kcal: Number(draft.kcal) } : {}),
      },
      isEstimate: draft.isEstimate || undefined,
      pantry: draft.pantry || undefined,
      notes: draft.notes.trim() || undefined,
      createdAt: food?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      const saved = await appStore.getState().save('foods', parsed.data);
      toast.success(food ? 'Food saved' : `Added ${saved.name}`);
      setOpen(false);
      onSaved?.(saved);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(draftFrom(food));
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{food ? `Edit ${food.name}` : 'New food'}</DialogTitle>
            <DialogDescription>Values per 100 g, from the label or a reference.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="food-name">Name</Label>
            <Input
              id="food-name"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="food-category">Category (optional)</Label>
              <Input
                id="food-category"
                list="food-categories"
                value={draft.category}
                onChange={(e) => update({ category: e.target.value })}
              />
              <datalist id="food-categories">
                {[
                  'Proteins',
                  'Fruit',
                  'Carbs',
                  'Vegetables',
                  'Dairy & shake liquids',
                  'Fats, nuts & seeds',
                  'Fast sugars',
                ].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="food-basis">Measured</Label>
              <Select
                value={draft.basis}
                onValueChange={(v) => update({ basis: v as Food['basis'] })}
              >
                <SelectTrigger id="food-basis" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(BASIS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <fieldset className="grid grid-cols-4 gap-2">
            <legend className="mb-2 text-sm font-medium">Per 100 g</legend>
            {(
              [
                ['protein', 'Protein (g)'],
                ['carbs', 'Carbs (g)'],
                ['fat', 'Fat (g)'],
                ['kcal', 'kcal'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="grid gap-1">
                <Label htmlFor={`food-${key}`} className="text-xs">
                  {label}
                </Label>
                <Input
                  id={`food-${key}`}
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min={0}
                  placeholder={key === 'kcal' ? formatNumber(kcalOf(numbers), 0) : undefined}
                  value={draft[key]}
                  onChange={(e) => update({ [key]: e.target.value })}
                />
              </div>
            ))}
          </fieldset>
          <p className="-mt-2 text-xs text-muted-foreground">
            Leave kcal empty to use protein and carbs at 4 kcal/g and fat at 9 kcal/g.
          </p>
          <div className="flex items-center gap-2">
            <Checkbox
              id="food-estimate"
              checked={draft.isEstimate}
              onCheckedChange={(c) => update({ isEstimate: c === true })}
            />
            <Label htmlFor="food-estimate" className="font-normal">
              These values are an estimate
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="food-pantry"
              checked={draft.pantry}
              onCheckedChange={(c) => update({ pantry: c === true })}
            />
            <Label htmlFor="food-pantry" className="font-normal">
              Pantry item: check stock at home instead of buying weekly
            </Label>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="food-notes">Notes (optional)</Label>
            <Input
              id="food-notes"
              value={draft.notes}
              onChange={(e) => update({ notes: e.target.value })}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!draft.name.trim()}>
              {food ? 'Save food' : 'Add food'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
