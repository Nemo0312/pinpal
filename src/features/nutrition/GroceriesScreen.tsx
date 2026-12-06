import { useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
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
import { Label } from '@/components/ui/label';
import {
  addDaysIso,
  formatNumber,
  GRAMS_PER_LB,
  groceryList,
  mealBatches,
  mealsForDates,
  prepSessions,
  uncoveredDates,
  weekDates,
  type Food,
  type GroceryLine,
  type ShoppingList,
} from '@/domain';
import {
  AiRequestError,
  buildShoppingRequest,
  requestShoppingList,
} from '@/lib/ai/shoppingAssistant';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { BASIS_LABELS, useFoodMap } from './macros';

const BUY_LABEL: Record<GroceryLine['buyBasis'], string> = {
  raw: 'raw',
  dry: 'dry',
  whole: 'whole, with peel',
  'as listed': '',
};

function amount(grams: number, pounds: boolean): string {
  const g = `${formatNumber(grams, 0)} g`;
  return pounds ? `${g} (${formatNumber(grams / GRAMS_PER_LB, 2)} lb)` : g;
}

async function saveList(list: ShoppingList): Promise<void> {
  try {
    await appStore.getState().save('shoppingLists', list);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function emptyList(weekStart: string): ShoppingList {
  const now = new Date().toISOString();
  return { id: weekStart, checkedFoodIds: [], createdAt: now, updatedAt: now };
}

function AiListDialog({
  lines,
  pounds,
  list,
}: {
  lines: GroceryLine[];
  pounds: boolean;
  list: ShoppingList;
}): React.JSX.Element {
  const ai = useAppStore((s) => selectSettings(s).ai);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const abort = useRef<AbortController | null>(null);
  const request = buildShoppingRequest(lines, pounds);

  async function send(): Promise<void> {
    if (!ai) {
      return;
    }
    setBusy(true);
    setError(undefined);
    abort.current = new AbortController();
    try {
      const result = await requestShoppingList(ai, request, abort.current.signal);
      await saveList({
        ...list,
        aiList: {
          model: result.model,
          createdAt: new Date().toISOString(),
          sections: result.sections.map((s) => ({
            title: s.title,
            items: s.items.map((i) => ({
              name: i.name,
              quantity: i.quantity,
              ...(i.note.trim() ? { note: i.note.trim() } : {}),
            })),
          })),
          notes: result.notes,
        },
        updatedAt: new Date().toISOString(),
      });
      toast.success('Store list ready');
      setOpen(false);
    } catch (e) {
      setError(e instanceof AiRequestError ? e.message : errorMessage(e));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          abort.current?.abort();
        }
        setError(undefined);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" disabled={lines.length === 0}>
          {list.aiList ? 'Remake store list with Claude' : 'Make a store list with Claude'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Send this to Claude?</DialogTitle>
          <DialogDescription>
            This is exactly what will be sent to Anthropic with your API key: food names and
            amounts, nothing else. Claude rounds them into store-sized amounts.
          </DialogDescription>
        </DialogHeader>
        <pre
          aria-label="Data to be sent"
          className="max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs"
        >
          {JSON.stringify(request, null, 2)}
        </pre>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button onClick={() => void send()} disabled={busy}>
            {busy ? 'Waiting for Claude…' : 'Send'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AiListCard({ list }: { list: ShoppingList }): React.JSX.Element | null {
  const ai = list.aiList;
  if (!ai) {
    return null;
  }
  return (
    <section aria-labelledby="ai-list-heading" className="grid gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-list-heading" className="font-medium">
          Store list
        </h2>
        <span className="text-xs text-muted-foreground">
          Made by {ai.model}, {format(parseISO(ai.createdAt), 'd MMM HH:mm')}. Check amounts against
          the exact list.
        </span>
      </div>
      {ai.sections.map((section) => (
        <div key={section.title} className="grid gap-1">
          <h3 className="text-sm font-medium text-muted-foreground">{section.title}</h3>
          <ul className="grid gap-1 text-sm">
            {section.items.map((item, i) => (
              <li key={`${item.name}-${i}`}>
                <span className="font-medium">{item.name}</span>: {item.quantity}
                {item.note && <span className="text-muted-foreground"> · {item.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {ai.notes.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          {ai.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="justify-self-start"
        onClick={() => {
          const next: ShoppingList = { ...list, updatedAt: new Date().toISOString() };
          delete next.aiList;
          void saveList(next);
        }}
      >
        Remove store list
      </Button>
    </section>
  );
}

function PrepSection({
  days,
  dates,
  foods,
  pounds,
}: {
  days: ReturnType<typeof mealsForDates>;
  dates: string[];
  foods: Map<string, Food>;
  pounds: boolean;
}): React.JSX.Element {
  const candidates = [addDaysIso(dates[0]!, -1), ...dates];
  const [prepDates, setPrepDates] = useState<string[]>(() => [candidates[0]!, dates[2]!]);
  const sessions = prepSessions(days, prepDates, foods);
  const missed = uncoveredDates(days, prepDates);

  return (
    <section aria-labelledby="prep-heading" className="grid gap-3">
      <h2 id="prep-heading" className="font-medium">
        Prep sessions
      </h2>
      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="mb-2 text-sm text-muted-foreground">Cook on</legend>
        {candidates.map((d) => (
          <div key={d} className="flex items-center gap-1.5">
            <Checkbox
              id={`prep-${d}`}
              checked={prepDates.includes(d)}
              onCheckedChange={(c) =>
                setPrepDates((all) => (c === true ? [...all, d] : all.filter((x) => x !== d)))
              }
            />
            <Label htmlFor={`prep-${d}`} className="font-normal">
              {format(parseISO(d), 'EEE d')}
            </Label>
          </div>
        ))}
      </fieldset>
      {missed.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Not covered by a prep day: {missed.map((d) => format(parseISO(d), 'EEE d')).join(', ')}.
        </p>
      )}
      {sessions.map((s) => (
        <div key={s.prepDate} className="grid gap-2 rounded-xl border p-4">
          <p className="font-medium">
            {format(parseISO(s.prepDate), 'EEEE d MMM')}
            {s.covers.length > 0 && (
              <span className="font-normal text-muted-foreground">
                {' '}
                · covers {format(parseISO(s.covers[0]!), 'EEE')}
                {s.covers.length > 1 && `–${format(parseISO(s.covers.at(-1)!), 'EEE')}`}
              </span>
            )}
          </p>
          {s.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing to cook ahead.</p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {s.items.map((item) => (
                <li key={item.food.id}>
                  {item.food.name}: {amount(item.grams, pounds)} {BASIS_LABELS[item.food.basis]}
                  {item.food.basis === 'cooked' && item.food.cookedYield && (
                    <span className="text-muted-foreground">
                      {' '}
                      (cook {amount(item.grams / item.food.cookedYield, pounds)} dry)
                    </span>
                  )}
                  {item.food.basis === 'raw' && item.food.cookedYield && (
                    <span className="text-muted-foreground">
                      {' '}
                      (about {amount(item.grams * item.food.cookedYield, false)} cooked)
                    </span>
                  )}
                  {item.freezeDates.length > 0 && (
                    <span className="block text-xs">
                      Freeze the portions for{' '}
                      {item.freezeDates.map((d) => format(parseISO(d), 'EEE')).join(', ')} (past its{' '}
                      {item.food.fridgeLifeDays}-day fridge life)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}

export function GroceriesScreen(): React.JSX.Element {
  const today = useToday();
  const settings = useAppStore(selectSettings);
  const pounds = settings.massUnit === 'lb';
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const scheduleTemplates = useCollection('scheduleTemplates');
  const mealTemplates = useCollection('mealTemplates');
  const lists = useCollection('shoppingLists');
  const foods = useFoodMap();
  const [anchor, setAnchor] = useState(today);
  const dates = weekDates(anchor, settings.weekStartsOn);
  const weekStart = dates[0]!;

  const days = mealsForDates(weekDates(weekStart, settings.weekStartsOn), {
    planBlocks,
    plannedDays,
    scheduleTemplates,
    meals: new Map(mealTemplates.map((m) => [m.id, m])),
  });
  const lines = groceryList(days, foods);
  const batches = mealBatches(days);
  const list = lists.find((l) => l.id === weekStart) ?? emptyList(weekStart);
  const toBuy = lines.filter((l) => !l.food.pantry);
  const pantry = lines.filter((l) => l.food.pantry);
  const categories = [...new Set(toBuy.map((l) => l.food.category ?? 'Other'))];
  const mealCount = days.reduce((n, d) => n + d.meals.length, 0);

  function toggle(foodId: string, checked: boolean): void {
    const ids = new Set(list.checkedFoodIds);
    if (checked) {
      ids.add(foodId);
    } else {
      ids.delete(foodId);
    }
    void saveList({ ...list, checkedFoodIds: [...ids], updatedAt: new Date().toISOString() });
  }

  return (
    <>
      <PageHeader
        title="Groceries & prep"
        description="Worked out from the meals on your timeline for the week."
        backTo="/nutrition"
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <h2 className="flex-1 font-medium">
          Week of {format(parseISO(weekStart), 'd MMM')}
          <span className="font-normal text-muted-foreground">
            {' '}
            · {mealCount} {mealCount === 1 ? 'meal' : 'meals'} planned
          </span>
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

      {mealCount === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          No meals planned this week. Give your time blocks a meal under More → Day types &
          timeline, and make sure a plan block’s weekly pattern covers these days.
        </p>
      ) : (
        <div className="grid gap-8">
          <section aria-labelledby="buy-heading" className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="buy-heading" className="font-medium">
                Shopping list
              </h2>
              {settings.ai ? (
                <AiListDialog lines={lines} pounds={pounds} list={list} />
              ) : (
                <Link
                  to="/more/settings"
                  className="text-sm text-muted-foreground underline underline-offset-4"
                >
                  Optional: connect an AI helper
                </Link>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Purchase weights: cooked foods are converted back to dry or raw, and peeled fruit
              includes the peel.
            </p>
            {categories.map((category) => (
              <div key={category} className="grid gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">{category}</h3>
                <ul className="divide-y rounded-xl border text-sm">
                  {toBuy
                    .filter((l) => (l.food.category ?? 'Other') === category)
                    .map((l) => {
                      const checked = list.checkedFoodIds.includes(l.food.id);
                      return (
                        <li key={l.food.id} className="flex items-center gap-3 px-4 py-2.5">
                          <Checkbox
                            id={`buy-${l.food.id}`}
                            checked={checked}
                            onCheckedChange={(c) => toggle(l.food.id, c === true)}
                          />
                          <Label
                            htmlFor={`buy-${l.food.id}`}
                            className={`min-w-0 flex-1 font-normal ${checked ? 'text-muted-foreground line-through' : ''}`}
                          >
                            <span className="block">{l.food.name}</span>
                            {l.buyBasis === 'dry' && l.food.basis === 'cooked' && (
                              <span className="block text-xs text-muted-foreground">
                                for {amount(l.plannedGrams, false)} cooked
                              </span>
                            )}
                          </Label>
                          <span className="text-right tabular-nums">
                            {amount(l.buyGrams, pounds)}
                            {BUY_LABEL[l.buyBasis] && (
                              <span className="block text-xs text-muted-foreground">
                                {BUY_LABEL[l.buyBasis]}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
            {pantry.length > 0 && (
              <div className="grid gap-1">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Check at home (pantry)
                </h3>
                <ul className="divide-y rounded-xl border text-sm">
                  {pantry.map((l) => (
                    <li key={l.food.id} className="flex items-center gap-3 px-4 py-2.5">
                      <Checkbox
                        id={`buy-${l.food.id}`}
                        checked={list.checkedFoodIds.includes(l.food.id)}
                        onCheckedChange={(c) => toggle(l.food.id, c === true)}
                      />
                      <Label htmlFor={`buy-${l.food.id}`} className="min-w-0 flex-1 font-normal">
                        {l.food.name}
                      </Label>
                      <span className="tabular-nums">{amount(l.buyGrams, pounds)} this week</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <AiListCard list={list} />

          <section aria-labelledby="batch-heading" className="grid gap-3">
            <h2 id="batch-heading" className="font-medium">
              Batch totals
            </h2>
            <ul className="divide-y rounded-xl border text-sm">
              {batches.map((b) => (
                <li key={b.meal.id} className="px-4 py-3">
                  <p className="font-medium">
                    {b.meal.name}{' '}
                    <span className="font-normal text-muted-foreground">× {b.dates.length}</span>
                  </p>
                  <p className="text-muted-foreground">
                    {b.totals
                      .map((t) => {
                        const food = foods.get(t.foodId);
                        return `${formatNumber(t.grams, 0)} g ${food?.name ?? '?'}${food ? ` (${BASIS_LABELS[food.basis]})` : ''}`;
                      })
                      .join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <PrepSection key={weekStart} days={days} dates={dates} foods={foods} pounds={pounds} />
        </div>
      )}
    </>
  );
}
