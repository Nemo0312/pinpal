import { useState } from 'react';
import { parseISO } from 'date-fns';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toDateTimeLocalValue, type DoseLog, type Item, type Quantity } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useDraftDialog } from '@/features/lock/useLockDraft';
import { logDose } from './doseActions';
import { COMMON_DOSE_UNITS, describeDose } from './format';

export interface LogDoseDialogProps {
  item: Item;
  trigger: React.ReactNode;
  /** Pre-filled dose, e.g. the regimen's dose. */
  dose?: Quantity;
  regimenId?: string;
  scheduledFor?: DoseLog['scheduledFor'];
  /** Default time, e.g. the scheduled time today. Defaults to now. */
  at?: Date;
  /** When set, the new entry replaces this one. */
  correcting?: DoseLog;
  title?: string;
}

interface Draft {
  status: DoseLog['status'];
  doseValue: string;
  doseUnit: string;
  when: string;
  site: string;
  notes: string;
}

function draftFrom(props: LogDoseDialogProps): Draft {
  const source = props.correcting;
  const dose = source?.dose ?? props.dose;
  return {
    status: source?.status ?? 'taken',
    doseValue: dose ? String(dose.value) : '',
    doseUnit: dose?.unit ?? props.item.strength?.unit ?? 'mg',
    when: toDateTimeLocalValue(source ? parseISO(source.takenAt) : (props.at ?? new Date())),
    site: source?.site ?? '',
    notes: source?.notes ?? '',
  };
}

export function LogDoseDialog(props: LogDoseDialogProps): React.JSX.Element {
  const { item, trigger, correcting, title } = props;
  const draftKey = correcting
    ? `logDose:correct:${correcting.id}`
    : props.scheduledFor
      ? `logDose:${props.regimenId}:${props.scheduledFor.date}:${props.scheduledFor.slot}`
      : `logDose:extra:${item.id}`;
  const { open, setOpen, draft, setDraft } = useDraftDialog(
    draftKey,
    title ?? `Log ${item.name}`,
    () => draftFrom(props),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const update = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }));

  const value = Number(draft.doseValue);
  const valid = value > 0 && draft.doseUnit.trim() !== '' && draft.when !== '';
  const preview = valid ? describeDose({ value, unit: draft.doseUnit.trim() }, item) : undefined;

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    try {
      await logDose({
        item,
        status: draft.status,
        dose: { value, unit: draft.doseUnit.trim() },
        takenAt: parseISO(draft.when),
        regimenId: correcting?.regimenId ?? props.regimenId,
        scheduledFor: correcting?.scheduledFor ?? props.scheduledFor,
        site: draft.site,
        notes: draft.notes,
        correctsLogId: correcting?.id,
      });
      toast.success(
        correcting ? 'Entry corrected' : draft.status === 'taken' ? 'Logged' : 'Skipped',
      );
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(draftFrom(props));
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>
              {title ?? (correcting ? `Correct entry` : `Log ${item.name}`)}
            </DialogTitle>
            <DialogDescription>
              {correcting
                ? 'The original entry is kept in history and replaced by this one.'
                : 'Record what you actually took.'}
            </DialogDescription>
          </DialogHeader>
          <RadioGroup
            className="flex gap-4"
            value={draft.status}
            onValueChange={(v) => update({ status: v as DoseLog['status'] })}
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem id="status-taken" value="taken" />
              <Label htmlFor="status-taken">Taken</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem id="status-skipped" value="skipped" />
              <Label htmlFor="status-skipped">Skipped</Label>
            </div>
          </RadioGroup>
          <div className="grid gap-2">
            <Label htmlFor="log-dose">Dose</Label>
            <div className="flex items-center gap-2">
              <Input
                id="log-dose"
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-28"
                value={draft.doseValue}
                onChange={(e) => update({ doseValue: e.target.value })}
              />
              <Input
                aria-label="Unit"
                className="w-28"
                list="log-dose-units"
                value={draft.doseUnit}
                onChange={(e) => update({ doseUnit: e.target.value })}
              />
              <datalist id="log-dose-units">
                {COMMON_DOSE_UNITS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
            {preview && <p className="text-sm text-muted-foreground">{preview}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="log-when">When</Label>
            <Input
              id="log-when"
              type="datetime-local"
              value={draft.when}
              onChange={(e) => update({ when: e.target.value })}
            />
          </div>
          {item.route === 'injection' && (
            <div className="grid gap-2">
              <Label htmlFor="log-site">Site (optional)</Label>
              <Input
                id="log-site"
                placeholder="e.g. left glute, right delt"
                value={draft.site}
                onChange={(e) => update({ site: e.target.value })}
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="log-notes">Notes (optional)</Label>
            <Input
              id="log-notes"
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
            <Button type="submit" disabled={!valid || busy}>
              {correcting ? 'Save correction' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
