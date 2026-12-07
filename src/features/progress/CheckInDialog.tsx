import { useState } from 'react';
import { toast } from 'sonner';
import { TrackingFieldInput } from '@/components/TrackingFieldInput';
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
import { Textarea } from '@/components/ui/textarea';
import {
  checkInSchema,
  isValidTrackingValue,
  type CheckIn,
  type MassUnit,
  type TrackingValue,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { useDraftDialog } from '@/features/lock/useLockDraft';

interface Draft {
  date: string;
  weight: string;
  unit: MassUnit;
  bodyFat: string;
  values: Record<string, TrackingValue | undefined>;
  notes: string;
}

function draftFrom(today: string, unit: MassUnit, checkIn?: CheckIn): Draft {
  return {
    date: checkIn?.date ?? today,
    weight: checkIn?.weight ? String(checkIn.weight.value) : '',
    unit: checkIn?.weight?.unit ?? unit,
    bodyFat: checkIn?.bodyFatPct !== undefined ? String(checkIn.bodyFatPct) : '',
    values: { ...checkIn?.customValues },
    notes: checkIn?.notes ?? '',
  };
}

export interface CheckInDialogProps {
  checkIn?: CheckIn;
  trigger: React.ReactNode;
}

export function CheckInDialog({ checkIn, trigger }: CheckInDialogProps): React.JSX.Element {
  const today = useToday();
  const massUnit = useAppStore((s) => selectSettings(s).massUnit);
  const fields = useCollection('trackingFields').filter(
    (f) => f.scope === 'checkIn' && (!f.archivedAt || checkIn?.customValues[f.id] !== undefined),
  );
  const { open, setOpen, draft, setDraft } = useDraftDialog(
    `checkIn:${checkIn?.id ?? 'new'}`,
    checkIn ? 'Check-in' : 'New check-in',
    () => draftFrom(today, massUnit, checkIn),
  );
  const [error, setError] = useState<string>();
  const update = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }));

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const customValues = Object.fromEntries(
      Object.entries(draft.values).filter(([id, v]) => {
        const field = fields.find((f) => f.id === id);
        return v !== undefined && field !== undefined && isValidTrackingValue(field, v);
      }),
    );
    const parsed = checkInSchema.safeParse({
      id: checkIn?.id ?? crypto.randomUUID(),
      date: draft.date,
      ...(draft.weight.trim() ? { weight: { value: Number(draft.weight), unit: draft.unit } } : {}),
      ...(draft.bodyFat.trim() ? { bodyFatPct: Number(draft.bodyFat) } : {}),
      customValues,
      ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
      createdAt: checkIn?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('checkIns', parsed.data);
      toast.success(checkIn ? 'Check-in updated' : 'Check-in saved');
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
          setDraft(draftFrom(today, massUnit, checkIn));
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{checkIn ? 'Edit check-in' : 'New check-in'}</DialogTitle>
            <DialogDescription>Fill in what you measured; leave the rest blank.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="checkin-date">Date</Label>
            <Input
              id="checkin-date"
              type="date"
              value={draft.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="checkin-weight">Weight</Label>
            <div className="flex items-center gap-2">
              <Input
                id="checkin-weight"
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-28"
                value={draft.weight}
                onChange={(e) => update({ weight: e.target.value })}
              />
              <Select value={draft.unit} onValueChange={(v) => update({ unit: v as MassUnit })}>
                <SelectTrigger aria-label="Weight unit" className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lb">lb</SelectItem>
                  <SelectItem value="kg">kg</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="checkin-bodyfat">Body fat (%)</Label>
            <Input
              id="checkin-bodyfat"
              type="number"
              inputMode="decimal"
              step="any"
              min={0}
              max={100}
              className="w-28"
              value={draft.bodyFat}
              onChange={(e) => update({ bodyFat: e.target.value })}
            />
          </div>
          {fields.map((field) => (
            <TrackingFieldInput
              key={field.id}
              field={field}
              value={draft.values[field.id]}
              onChange={(v) => update({ values: { ...draft.values, [field.id]: v } })}
            />
          ))}
          <div className="grid gap-2">
            <Label htmlFor="checkin-notes">Notes (optional)</Label>
            <Textarea
              id="checkin-notes"
              rows={2}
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
            <Button type="submit" disabled={!draft.date}>
              {checkIn ? 'Save' : 'Save check-in'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
