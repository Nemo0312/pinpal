import { useState } from 'react';
import { toast } from 'sonner';
import { LibraryPicker } from '@/components/LibraryPicker';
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
import {
  MAX_DOSES_PER_DAY,
  regimenSchema,
  type BlockType,
  type DayType,
  type DoseSlot,
  type Frequency,
  type Item,
  type Regimen,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { COMMON_DOSE_UNITS, describeDose, orderedWeekdays, WEEKDAY_SHORT } from './format';

type FrequencyType = Frequency['type'];

const FREQUENCY_LABELS: Record<FrequencyType, string> = {
  daily: 'Every day',
  everyOtherDay: 'Every other day',
  everyNDays: 'Every few days',
  weekdays: 'Specific weekdays',
  dayTypes: 'Certain day types',
  asNeeded: 'As needed',
};

interface Draft {
  doseValue: string;
  doseUnit: string;
  frequencyType: FrequencyType;
  anchorDate: string;
  n: string;
  weekdays: number[];
  dayTypeIds: string[];
  slots: DoseSlot[];
  startDate: string;
  endDate: string;
  notes: string;
}

function draftFrom(item: Item, today: string, regimen?: Regimen): Draft {
  const f = regimen?.frequency;
  return {
    doseValue: regimen ? String(regimen.dose.value) : '',
    doseUnit: regimen?.dose.unit ?? item.strength?.unit ?? 'mg',
    frequencyType: f?.type ?? 'daily',
    anchorDate: f && 'anchorDate' in f ? f.anchorDate : (regimen?.startDate ?? today),
    n: f?.type === 'everyNDays' ? String(f.n) : '3',
    weekdays: f?.type === 'weekdays' ? f.days : [],
    dayTypeIds: f?.type === 'dayTypes' ? f.dayTypeIds : [],
    slots: regimen?.slots ?? [{}],
    startDate: regimen?.startDate ?? today,
    endDate: regimen?.endDate ?? '',
    notes: regimen?.notes ?? '',
  };
}

function buildFrequency(draft: Draft): Frequency {
  switch (draft.frequencyType) {
    case 'daily':
      return { type: 'daily' };
    case 'everyOtherDay':
      return { type: 'everyOtherDay', anchorDate: draft.anchorDate };
    case 'everyNDays':
      return { type: 'everyNDays', n: Number(draft.n), anchorDate: draft.anchorDate };
    case 'weekdays':
      return { type: 'weekdays', days: draft.weekdays.toSorted() };
    case 'dayTypes':
      return { type: 'dayTypes', dayTypeIds: draft.dayTypeIds };
    case 'asNeeded':
      return { type: 'asNeeded' };
  }
}

function buildRegimen(draft: Draft, item: Item, existing?: Regimen): unknown {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? crypto.randomUUID(),
    itemId: item.id,
    dose: { value: Number(draft.doseValue), unit: draft.doseUnit.trim() },
    frequency: buildFrequency(draft),
    slots: draft.frequencyType === 'asNeeded' ? [{}] : draft.slots,
    startDate: draft.startDate,
    ...(draft.endDate ? { endDate: draft.endDate } : {}),
    ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

async function createBlockType(name: string): Promise<BlockType> {
  const now = new Date().toISOString();
  return appStore.getState().save('blockTypes', {
    id: crypto.randomUUID(),
    name,
    category: 'other',
    isCustom: true,
    createdAt: now,
    updatedAt: now,
  });
}

function WeeklySplit({ onApply }: { onApply: (perDose: number) => void }): React.JSX.Element {
  const [total, setTotal] = useState('');
  const [count, setCount] = useState('7');
  const perDose = Number(total) / Number(count);
  const valid = Number(total) > 0 && Number.isInteger(Number(count)) && Number(count) > 0;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Split a weekly total:</span>
      <Input
        aria-label="Weekly total"
        type="number"
        step="any"
        min={0}
        className="w-20"
        value={total}
        onChange={(e) => setTotal(e.target.value)}
      />
      <span className="text-muted-foreground">over</span>
      <Input
        aria-label="Doses per week"
        type="number"
        min={1}
        className="w-16"
        value={count}
        onChange={(e) => setCount(e.target.value)}
      />
      <span className="text-muted-foreground">doses</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!valid}
        onClick={() => onApply(Math.round(perDose * 1000) / 1000)}
      >
        Use
      </Button>
    </div>
  );
}

export interface RegimenDialogProps {
  item: Item;
  regimen?: Regimen;
  trigger: React.ReactNode;
}

export function RegimenDialog({ item, regimen, trigger }: RegimenDialogProps): React.JSX.Element {
  const today = useToday();
  const weekStartsOn = useAppStore((s) => selectSettings(s).weekStartsOn);
  const dayTypes = useCollection('dayTypes').filter((d: DayType) => !d.archivedAt);
  const blockTypes = useCollection('blockTypes');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(item, today, regimen));
  const [error, setError] = useState<string>();
  const update = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }));

  const doseValue = Number(draft.doseValue);
  const preview =
    doseValue > 0 && draft.doseUnit.trim()
      ? describeDose({ value: doseValue, unit: draft.doseUnit.trim() }, item)
      : undefined;

  function updateSlot(index: number, patch: Partial<DoseSlot>): void {
    setDraft((d) => ({
      ...d,
      slots: d.slots.map((slot, i) => {
        if (i !== index) {
          return slot;
        }
        const next: DoseSlot = { ...slot, ...patch };
        if (!next.blockTypeId) delete next.blockTypeId;
        if (!next.time) delete next.time;
        return next;
      }),
    }));
  }

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsed = regimenSchema.safeParse(buildRegimen(draft, item, regimen));
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('regimens', parsed.data);
      toast.success(regimen ? 'Schedule updated' : 'Schedule added');
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const needsAnchor =
    draft.frequencyType === 'everyOtherDay' || draft.frequencyType === 'everyNDays';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(draftFrom(item, today, regimen));
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form className="grid gap-5" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>
              {regimen ? 'Edit schedule' : 'New schedule'} for {item.name}
            </DialogTitle>
            <DialogDescription>
              Enter the amounts you have been told to use. The app only does the arithmetic.
            </DialogDescription>
          </DialogHeader>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Dose</legend>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Dose amount"
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-28"
                value={draft.doseValue}
                onChange={(e) => update({ doseValue: e.target.value })}
              />
              <Input
                aria-label="Dose unit"
                className="w-28"
                list="dose-units"
                value={draft.doseUnit}
                onChange={(e) => update({ doseUnit: e.target.value })}
              />
              <datalist id="dose-units">
                {COMMON_DOSE_UNITS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
            <WeeklySplit onApply={(perDose) => update({ doseValue: String(perDose) })} />
            {preview && <p className="text-sm text-muted-foreground">Per dose: {preview}</p>}
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Which days</legend>
            <Select
              value={draft.frequencyType}
              onValueChange={(v) => update({ frequencyType: v as FrequencyType })}
            >
              <SelectTrigger aria-label="Frequency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {draft.frequencyType === 'everyNDays' && (
              <div className="flex items-center gap-2 text-sm">
                <span>Every</span>
                <Input
                  aria-label="Number of days"
                  type="number"
                  min={2}
                  max={90}
                  className="w-20"
                  value={draft.n}
                  onChange={(e) => update({ n: e.target.value })}
                />
                <span>days</span>
              </div>
            )}
            {needsAnchor && (
              <div className="flex items-center gap-2 text-sm">
                <Label htmlFor="anchor-date" className="font-normal">
                  Counting from
                </Label>
                <Input
                  id="anchor-date"
                  type="date"
                  className="w-44"
                  value={draft.anchorDate}
                  onChange={(e) => update({ anchorDate: e.target.value })}
                />
              </div>
            )}
            {draft.frequencyType === 'weekdays' && (
              <div className="flex flex-wrap gap-1.5">
                {orderedWeekdays(weekStartsOn).map((d) => {
                  const on = draft.weekdays.includes(d);
                  return (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant={on ? 'default' : 'outline'}
                      aria-pressed={on}
                      onClick={() => update({ weekdays: toggle(draft.weekdays, d) })}
                    >
                      {WEEKDAY_SHORT[d]}
                    </Button>
                  );
                })}
              </div>
            )}
            {draft.frequencyType === 'dayTypes' && (
              <div className="grid gap-2">
                {dayTypes.length === 0 && (
                  <p className="text-sm text-muted-foreground">No day types yet.</p>
                )}
                {dayTypes.map((dt) => (
                  <div key={dt.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`dt-${dt.id}`}
                      checked={draft.dayTypeIds.includes(dt.id)}
                      onCheckedChange={() =>
                        update({ dayTypeIds: toggle(draft.dayTypeIds, dt.id) })
                      }
                    />
                    <Label htmlFor={`dt-${dt.id}`} className="font-normal">
                      {dt.name}
                    </Label>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  Which days are which comes from your plan block’s weekly pattern.
                </p>
              </div>
            )}
          </fieldset>

          {draft.frequencyType !== 'asNeeded' && (
            <fieldset className="grid gap-3">
              <legend className="mb-2 text-sm font-medium">
                When in the day ({draft.slots.length} {draft.slots.length === 1 ? 'dose' : 'doses'})
              </legend>
              {draft.slots.map((slot, index) => (
                <div key={index} className="grid gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Dose {index + 1}</span>
                    {draft.slots.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => update({ slots: draft.slots.filter((_, i) => i !== index) })}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <LibraryPicker
                      label={`Time block for dose ${index + 1}`}
                      placeholder="With a time block (optional)"
                      options={blockTypes}
                      value={slot.blockTypeId}
                      onChange={(id) => updateSlot(index, { blockTypeId: id })}
                      onCreateCustom={createBlockType}
                    />
                    <Input
                      aria-label={`Time for dose ${index + 1}`}
                      type="time"
                      className="sm:w-32"
                      value={slot.time ?? ''}
                      onChange={(e) => updateSlot(index, { time: e.target.value })}
                    />
                  </div>
                  {slot.blockTypeId && (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="justify-self-start px-0"
                      onClick={() => updateSlot(index, { blockTypeId: undefined })}
                    >
                      Clear time block
                    </Button>
                  )}
                </div>
              ))}
              {draft.slots.length < MAX_DOSES_PER_DAY && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-self-start"
                  onClick={() => update({ slots: [...draft.slots, {}] })}
                >
                  Add another dose that day
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                A set time wins over the time block’s time. Leave both empty for “any time”.
              </p>
            </fieldset>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="regimen-start">Starts</Label>
              <Input
                id="regimen-start"
                type="date"
                value={draft.startDate}
                onChange={(e) => update({ startDate: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="regimen-end">Ends (optional)</Label>
              <Input
                id="regimen-end"
                type="date"
                value={draft.endDate}
                onChange={(e) => update({ endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="regimen-notes">Notes (optional)</Label>
            <Input
              id="regimen-notes"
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
            <Button type="submit">{regimen ? 'Save schedule' : 'Add schedule'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
