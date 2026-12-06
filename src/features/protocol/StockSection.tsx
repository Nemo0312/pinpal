import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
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
  daysLeft,
  formatNumber,
  plannedDailyUse,
  scheduleForRange,
  stockInUse,
  stockLevel,
  stockSchema,
  type Item,
  type Stock,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { useEffectiveDoseLogs, usePlanContext } from './usePlanContext';

const PROJECTION_DAYS = 28;

function defaultStockUnit(item: Item): string {
  if (item.route === 'injection') {
    return 'mL';
  }
  const per = item.strength?.per;
  return per && per !== 'g' && per !== 'mL' ? per : (item.strength?.unit ?? 'g');
}

async function saveStock(stock: Stock, message: string): Promise<void> {
  try {
    await appStore.getState().save('stocks', stock);
    toast.success(message);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function AddStockDialog({ item }: { item: Item }): React.JSX.Element {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState('');
  const [unit, setUnit] = useState(defaultStockUnit(item));
  const [opened, setOpened] = useState(true);
  const [count, setCount] = useState('1');
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const n = Math.max(1, Math.min(20, Math.floor(Number(count)) || 1));
    try {
      for (let i = 0; i < n; i++) {
        const stock = stockSchema.parse({
          id: crypto.randomUUID(),
          itemId: item.id,
          size: { value: Number(size), unit: unit.trim() },
          // Only the first one is opened; the rest are spares.
          ...(opened && i === 0 ? { openedOn: today } : {}),
          createdAt: now,
          updatedAt: now,
        });
        await appStore.getState().save('stocks', stock);
      }
      toast.success(n === 1 ? 'Container added' : `${n} containers added`);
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
          setSize('');
          setUnit(defaultStockUnit(item));
          setOpened(true);
          setCount('1');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Add stock
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Add stock</DialogTitle>
            <DialogDescription>
              A vial, bottle or tub, so the app can track what’s left.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="stock-size">Size of each</Label>
            <div className="flex items-center gap-2">
              <Input
                id="stock-size"
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-28"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              />
              <Input
                aria-label="Stock unit"
                className="w-28"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="stock-count">How many</Label>
            <Input
              id="stock-count"
              type="number"
              min={1}
              max={20}
              className="w-20"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="stock-opened"
              checked={opened}
              onCheckedChange={(c) => setOpened(c === true)}
            />
            <Label htmlFor="stock-opened" className="font-normal">
              Start using one today
            </Label>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!(Number(size) > 0) || !unit.trim()}>
              Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function StockSection({ item }: { item: Item }): React.JSX.Element {
  const today = useToday();
  const stocks = useCollection('stocks');
  const logs = useEffectiveDoseLogs();
  const context = usePlanContext();
  const mine = useMemo(() => stocks.filter((s) => s.itemId === item.id), [stocks, item.id]);
  const { current, unopened } = stockInUse(mine);

  const level = current ? stockLevel(current, item, logs) : undefined;
  const perDay = current
    ? plannedDailyUse(
        scheduleForRange(context, today, PROJECTION_DAYS),
        item,
        current.size.unit,
        PROJECTION_DAYS,
      )
    : undefined;
  const left = level ? daysLeft(level.remaining, perDay) : undefined;
  const spare = mine.find((s) => !s.openedOn && !s.finishedOn);
  const now = (): string => new Date().toISOString();

  return (
    <section aria-labelledby="stock-heading" className="grid gap-3">
      <div className="flex items-center justify-between">
        <h2 id="stock-heading" className="font-medium">
          Stock
        </h2>
        <AddStockDialog item={item} />
      </div>
      {!current && unopened === 0 ? (
        <p className="text-sm text-muted-foreground">No stock recorded.</p>
      ) : (
        <div className="rounded-xl border p-4 text-sm">
          {current && level ? (
            <>
              <p className="font-medium">
                {formatNumber(level.remaining)} of {formatNumber(current.size.value)}{' '}
                {current.size.unit} left
                {left !== undefined && ` · about ${left} ${left === 1 ? 'day' : 'days'}`}
              </p>
              <p className="mt-1 text-muted-foreground">
                In use since {format(parseISO(current.openedOn!), 'd MMM')}
                {unopened > 0 && ` · ${unopened} unopened`}
                {left === undefined &&
                  perDay === undefined &&
                  ' · days left need a schedule in matching units'}
              </p>
              {level.uncounted > 0 && (
                <p className="mt-1 text-muted-foreground">
                  {level.uncounted} logged {level.uncounted === 1 ? 'dose' : 'doses'} couldn’t be
                  counted because the units don’t match the container.
                </p>
              )}
            </>
          ) : (
            <p>{unopened} unopened, none in use</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {current && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void saveStock(
                    { ...current, finishedOn: today, updatedAt: now() },
                    'Marked finished',
                  )
                }
              >
                Finished this one
              </Button>
            )}
            {spare && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void saveStock(
                    { ...spare, openedOn: today, updatedAt: now() },
                    'Opened a new one',
                  )
                }
              >
                Open a new one
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
