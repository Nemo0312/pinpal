import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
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
import { dayTypeSchema, formatNumber, portionsMacros, type DayType } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { MacroTable } from './MacroTable';
import { formatMacros, targetTotals, useFoodMap } from './macros';
import { MealDialog } from './MealDialog';
import { SubstitutionCalculator } from './SubstitutionCalculator';
import { useDayNutrition } from './useDayNutrition';

function TargetsDialog({ dayType }: { dayType: DayType }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({
    protein: '',
    carbs: '',
    fat: '',
    kcal: '',
    start: '',
    end: '',
  });
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const hasTargets = values.protein || values.carbs || values.fat;
    const next = {
      ...dayType,
      macroTargets: hasTargets
        ? {
            protein: Number(values.protein || 0),
            carbs: Number(values.carbs || 0),
            fat: Number(values.fat || 0),
            ...(values.kcal ? { kcal: Number(values.kcal) } : {}),
          }
        : undefined,
      eatingWindow:
        values.start && values.end ? { start: values.start, end: values.end } : undefined,
      updatedAt: new Date().toISOString(),
    };
    const parsed = dayTypeSchema.safeParse(next);
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('dayTypes', parsed.data);
      toast.success('Targets saved');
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
          const t = dayType.macroTargets;
          setValues({
            protein: t ? String(t.protein) : '',
            carbs: t ? String(t.carbs) : '',
            fat: t ? String(t.fat) : '',
            kcal: t?.kcal !== undefined ? String(t.kcal) : '',
            start: dayType.eatingWindow?.start ?? '',
            end: dayType.eatingWindow?.end ?? '',
          });
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{dayType.name} targets</DialogTitle>
            <DialogDescription>
              The numbers you are working to. The app only compares.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ['protein', 'Protein (g)'],
                ['carbs', 'Carbs (g)'],
                ['fat', 'Fat (g)'],
                ['kcal', 'kcal'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="grid gap-1">
                <Label htmlFor={`target-${key}`} className="text-xs">
                  {label}
                </Label>
                <Input
                  id={`target-${key}`}
                  type="number"
                  min={0}
                  step="any"
                  value={values[key]}
                  onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Leave kcal empty to calculate it from the macros.
          </p>
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="mb-2 text-sm font-medium">Eating window (optional)</legend>
            <div className="grid gap-1">
              <Label htmlFor="window-start" className="text-xs">
                First meal
              </Label>
              <Input
                id="window-start"
                type="time"
                value={values.start}
                onChange={(e) => setValues((v) => ({ ...v, start: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="window-end" className="text-xs">
                Last meal
              </Label>
              <Input
                id="window-end"
                type="time"
                value={values.end}
                onChange={(e) => setValues((v) => ({ ...v, end: e.target.value }))}
              />
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Save targets</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NutritionScreen(): React.JSX.Element {
  const today = useToday();
  const day = useDayNutrition(today);
  const meals = useCollection('mealTemplates');
  const dayTypes = useCollection('dayTypes');
  const foodMap = useFoodMap();
  const activeMeals = useMemo(
    () => meals.filter((m) => !m.archivedAt).toSorted((a, b) => a.name.localeCompare(b.name)),
    [meals],
  );

  return (
    <>
      <PageHeader
        title="Nutrition"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/nutrition/groceries">Groceries & prep</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/nutrition/foods">Foods</Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-8">
        <section aria-labelledby="today-heading" className="grid gap-2 rounded-xl border p-4">
          <h2 id="today-heading" className="font-medium">
            Today
            {day.dayType && (
              <span className="font-normal text-muted-foreground"> · {day.dayType.name}</span>
            )}
          </h2>
          <MacroTable
            target={targetTotals(day.dayType)}
            planned={day.plannedTotals}
            eaten={day.eatenTotals}
          />
          {day.planned.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No meals planned today. Give your time blocks a meal under More → Day types &
              timeline.
            </p>
          )}
        </section>

        <section aria-labelledby="meals-heading" className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 id="meals-heading" className="font-medium">
              Meals
            </h2>
            <MealDialog
              trigger={
                <Button variant="outline" size="sm">
                  New meal
                </Button>
              }
            />
          </div>
          {activeMeals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No meals yet. Build each meal once, then put it on your timeline.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {activeMeals.map((m) => (
                <li key={m.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {m.name}
                      <CoachNoteBubble
                        className="ml-2 align-middle"
                        targets={[{ type: 'meal', mealId: m.id }]}
                      />
                    </p>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {formatMacros(portionsMacros(m.items, foodMap).totals)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {m.items
                        .map(
                          (i) =>
                            `${formatNumber(i.grams, 0)} g ${foodMap.get(i.foodId)?.name ?? '?'}`,
                        )
                        .join(', ')}
                    </p>
                  </div>
                  <MealDialog
                    meal={m}
                    trigger={
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="targets-heading" className="grid gap-3">
          <h2 id="targets-heading" className="font-medium">
            Daily targets
          </h2>
          <ul className="divide-y rounded-xl border">
            {dayTypes
              .filter((d) => !d.archivedAt)
              .map((d) => {
                const t = targetTotals(d);
                return (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{d.name}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {t ? formatMacros(t) : 'No targets set'}
                        {d.eatingWindow &&
                          ` · eating ${d.eatingWindow.start}–${d.eatingWindow.end}`}
                      </p>
                    </div>
                    <TargetsDialog dayType={d} />
                  </li>
                );
              })}
          </ul>
        </section>

        <SubstitutionCalculator />
      </div>
    </>
  );
}
