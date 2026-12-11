import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import { toast } from 'sonner';
import { LibraryPicker } from '@/components/LibraryPicker';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  convertAmount,
  estimateSeries,
  findPkReference,
  formatNumber,
  itemSchema,
  logForScheduledDose,
  PK_FLAG_LABELS,
  PK_REFERENCE,
  pkReferenceName,
  scheduleForRange,
  type DoseEvent,
  type Item,
  type PkReferenceEntry,
  type Quantity,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useNow } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { EstimateChart, type EstimateRow } from './EstimateChart';
import { useEffectiveDoseLogs, usePlanContext } from './usePlanContext';

const DAY = 86_400_000;
const PROJECT_DAYS = 28;
const WINDOWS = [4, 8, 12, 26];

const REFERENCE_OPTIONS = PK_REFERENCE.entries.map((e) => ({
  id: e.id,
  name: pkReferenceName(e),
  isCustom: false,
}));

function ReferenceDetails({ entry }: { entry: PkReferenceEntry }): React.JSX.Element {
  return (
    <div className="grid gap-1 text-xs text-muted-foreground">
      <p>
        From {PK_REFERENCE.title} ({PK_REFERENCE.author}).
        {entry.model && ` Their model: ${entry.model}.`}
      </p>
      {entry.flags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {entry.flags.map((f) => (
            <Badge key={f} variant="outline">
              {PK_FLAG_LABELS[f]}
            </Badge>
          ))}
        </div>
      )}
      {entry.notes.length > 0 && <p>{entry.notes.join(' ')}</p>}
      {entry.sources.length > 0 && (
        <ul className="grid gap-0.5">
          {entry.sources.map((s) => (
            <li key={s} className="truncate">
              {/^https?:\/\//i.test(s) ? (
                <a href={s} target="_blank" rel="noreferrer noopener" className="underline">
                  {s}
                </a>
              ) : (
                // The sheet is third-party data: anything that isn't a web address stays text.
                s
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EstimateDialog({
  item,
  trigger,
}: {
  item: Item;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [referenceId, setReferenceId] = useState<string>();
  const [halfLife, setHalfLife] = useState('');
  const [tmax, setTmax] = useState('');
  const [bioavailability, setBioavailability] = useState('');
  const [error, setError] = useState<string>();
  const reference = findPkReference(referenceId);

  function applyReference(id: string): void {
    const entry = findPkReference(id);
    setReferenceId(id);
    setHalfLife(
      entry?.halfLifeDays !== null && entry?.halfLifeDays !== undefined
        ? String(entry.halfLifeDays)
        : '',
    );
    setTmax(entry?.tmaxDays ? String(entry.tmaxDays) : '');
    setBioavailability(
      entry?.bioavailability ? String(Math.round(entry.bioavailability * 1000) / 10) : '',
    );
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsed = itemSchema.safeParse({
      ...item,
      estimate: {
        halfLifeDays: Number(halfLife),
        ...(tmax.trim() ? { tmaxDays: Number(tmax) } : {}),
        ...(bioavailability.trim() ? { bioavailability: Number(bioavailability) / 100 } : {}),
        ...(referenceId ? { referenceId } : {}),
      },
      updatedAt: new Date().toISOString(),
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('items', parsed.data);
      toast.success('Estimate saved');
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
          const e = item.estimate;
          setReferenceId(e?.referenceId);
          setHalfLife(e ? String(e.halfLifeDays) : '');
          setTmax(e?.tmaxDays ? String(e.tmaxDays) : '');
          setBioavailability(
            e?.bioavailability ? String(Math.round(e.bioavailability * 1000) / 10) : '',
          );
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Level estimate for {item.name}</DialogTitle>
            <DialogDescription>
              {REFERENCE_OPTIONS.length > 0
                ? 'Start from the reference list or enter values yourself. Everything stays editable.'
                : 'Enter the values yourself. Everything stays editable.'}
            </DialogDescription>
          </DialogHeader>
          {/* A white-label build may ship without reference data. */}
          {REFERENCE_OPTIONS.length > 0 && (
            <div className="grid gap-2">
              <Label>Reference values (optional)</Label>
              <LibraryPicker
                label="Reference compound"
                placeholder="Choose from the reference list"
                options={REFERENCE_OPTIONS}
                value={referenceId}
                onChange={applyReference}
              />
              {reference && <ReferenceDetails entry={reference} />}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1">
              <Label htmlFor="pk-half-life" className="text-xs">
                Half-life (days)
              </Label>
              <Input
                id="pk-half-life"
                type="number"
                step="any"
                min={0}
                value={halfLife}
                onChange={(e) => setHalfLife(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="pk-tmax" className="text-xs">
                Time to peak (days)
              </Label>
              <Input
                id="pk-tmax"
                type="number"
                step="any"
                min={0}
                value={tmax}
                onChange={(e) => setTmax(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="pk-bio" className="text-xs">
                Bioavailability (%)
              </Label>
              <Input
                id="pk-bio"
                type="number"
                step="any"
                min={0}
                max={100}
                value={bioavailability}
                onChange={(e) => setBioavailability(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Only the half-life is needed. Time to peak adds the absorption phase; bioavailability
            scales each dose. Hours: divide by 24 (e.g. 4 hours = 0.167 days).
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!(Number(halfLife) > 0)}>
              Save estimate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Converts doses to one unit for the model; doses in other units are counted, not guessed. */
function toDoseEvents(
  doses: ReadonlyArray<{ at: number; dose: Quantity }>,
  unit: string,
): { events: DoseEvent[]; skipped: number } {
  const events: DoseEvent[] = [];
  for (const { at, dose } of doses) {
    const amount = convertAmount(dose.value, dose.unit, unit);
    if (amount !== undefined) {
      events.push({ at, amount });
    }
  }
  return { events, skipped: doses.length - events.length };
}

async function removeEstimate(item: Item): Promise<void> {
  const next: Item = { ...item, updatedAt: new Date().toISOString() };
  delete next.estimate;
  try {
    await appStore.getState().save('items', next);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

export function EstimateSection({ item }: { item: Item }): React.JSX.Element {
  const nowDate = useNow();
  const logs = useEffectiveDoseLogs();
  const context = usePlanContext();
  const labs = useCollection('labEvents');
  const [weeks, setWeeks] = useState(8);
  const estimate = item.estimate;
  const reference = findPkReference(estimate?.referenceId);
  const now = nowDate.getTime();

  const unit =
    context.regimens.find((r) => r.itemId === item.id)?.dose.unit ??
    item.strength?.unit ??
    logs.find((l) => l.itemId === item.id)?.dose.unit ??
    'mg';

  const data = useMemo(() => {
    if (!estimate) {
      return undefined;
    }
    const mine = logs.filter((l) => l.itemId === item.id && l.status === 'taken');
    const logged = toDoseEvents(
      mine.map((l) => ({ at: parseISO(l.takenAt).getTime(), dose: l.dose })),
      unit,
    );
    const today = new Date(now).toISOString().slice(0, 10);
    const upcoming = scheduleForRange(
      { ...context, regimens: context.regimens.filter((r) => r.itemId === item.id) },
      today,
      PROJECT_DAYS,
    ).flatMap((d) => {
      const at = parseISO(`${d.date}T${d.time ?? '12:00'}`).getTime();
      return at > now && !logForScheduledDose(d, logs) ? [{ at, dose: d.dose }] : [];
    });
    const planned = toDoseEvents(upcoming, unit);
    const skipped = logged.skipped + planned.skipped;
    const from = now - weeks * 7 * DAY;
    const to = now + PROJECT_DAYS * DAY;
    const past = estimateSeries(logged.events, estimate, from, now);
    const future = estimateSeries([...logged.events, ...planned.events], estimate, now, to);
    const rows: EstimateRow[] = [
      ...past.map((p) => ({ t: p.t, logged: p.value })),
      ...future.map((p) => ({ t: p.t, projected: p.value })),
    ];
    const current = past.at(-1)?.value ?? 0;
    return {
      rows,
      from,
      to,
      skipped,
      current,
      hasDoses: logged.events.length + planned.events.length > 0,
    };
  }, [estimate, logs, item.id, unit, context, now, weeks]);

  return (
    <section aria-labelledby="estimate-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="estimate-heading" className="min-w-40 flex-1 font-medium whitespace-nowrap">
          Level estimate {estimate && <Badge variant="outline">Estimate</Badge>}
        </h2>
        {estimate && (
          <Select value={String(weeks)} onValueChange={(v) => setWeeks(Number(v))}>
            <SelectTrigger size="sm" className="w-32" aria-label="Weeks shown">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WINDOWS.map((w) => (
                <SelectItem key={w} value={String(w)}>
                  Last {w} weeks
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <EstimateDialog
          item={item}
          trigger={
            <Button variant="outline" size="sm">
              {estimate ? 'Edit' : 'Set up'}
            </Button>
          }
        />
        {estimate && (
          <Button variant="ghost" size="sm" onClick={() => void removeEstimate(item)}>
            Remove
          </Button>
        )}
      </div>
      {!estimate || !data ? (
        <p className="text-sm text-muted-foreground">
          Optional. Shows a modelled estimate of how much is in your body over time, from your
          logged doses and schedule. It is an estimate, not a measurement.
        </p>
      ) : (
        <>
          {data.hasDoses ? (
            <>
              <p className="text-sm">
                Estimated now:{' '}
                <span className="font-medium tabular-nums">
                  {formatNumber(data.current, 1)} {unit}
                </span>
              </p>
              <EstimateChart
                rows={data.rows}
                unit={unit}
                now={now}
                labDates={labs
                  .map((l) => parseISO(l.date).getTime())
                  .filter((t) => t >= data.from && t <= data.to)}
                label={`Estimated amount of ${item.name} in the body, ${unit}, over the last ${weeks} weeks and the next 4`}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              No logged or scheduled doses to estimate from yet.
            </p>
          )}
          <div className="grid gap-1 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <p>
              Model: one compartment, first-order elimination
              {estimate.tmaxDays ? ' and absorption' : ''}; each dose adds independently. Half-life{' '}
              {formatNumber(estimate.halfLifeDays, 2)} days
              {estimate.tmaxDays !== undefined &&
                `, time to peak ${formatNumber(estimate.tmaxDays, 2)} days`}
              {estimate.bioavailability !== undefined &&
                `, bioavailability ${formatNumber(estimate.bioavailability * 100, 1)}%`}
              . Shown as an amount in {unit}, not a blood level.
            </p>
            <p>
              Real levels vary from person to person; only a lab test measures them.
              {data.skipped > 0 &&
                ` ${data.skipped} dose${data.skipped === 1 ? ' is' : 's are'} in a unit that can’t be converted to ${unit} and ${data.skipped === 1 ? 'is' : 'are'} left out.`}
            </p>
            {reference && <ReferenceDetails entry={reference} />}
          </div>
        </>
      )}
    </section>
  );
}
