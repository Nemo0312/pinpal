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
import {
  biomarkerResultSchema,
  biomarkerSchema,
  labEventSchema,
  type Biomarker,
  type BiomarkerResult,
  type LabEvent,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';

interface Row {
  key: string;
  resultId?: string;
  biomarkerId?: string;
  value: string;
  unit: string;
  min: string;
  max: string;
}

function emptyRow(): Row {
  return { key: crypto.randomUUID(), value: '', unit: '', min: '', max: '' };
}

export function BiomarkerDialog({
  trigger,
  onSaved,
}: {
  trigger: React.ReactNode;
  onSaved?: (b: Biomarker) => void;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    const now = new Date().toISOString();
    const parsed = biomarkerSchema.safeParse({
      id: crypto.randomUUID(),
      name: name.trim(),
      unit: unit.trim(),
      isCustom: true,
      createdAt: now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      const saved = await appStore.getState().save('biomarkers', parsed.data);
      toast.success(`Added ${saved.name}`);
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
          setName('');
          setUnit('');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>New biomarker</DialogTitle>
            <DialogDescription>Anything a lab report lists that isn’t built in.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="biomarker-name">Name</Label>
              <Input id="biomarker-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="biomarker-unit">Unit</Label>
              <Input id="biomarker-unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim() || !unit.trim()}>
              Add biomarker
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function rowsFrom(results: BiomarkerResult[]): Row[] {
  return results.map((r) => ({
    key: r.id,
    resultId: r.id,
    biomarkerId: r.biomarkerId,
    value: String(r.value),
    unit: r.unit,
    min: r.refRangeMin !== undefined ? String(r.refRangeMin) : '',
    max: r.refRangeMax !== undefined ? String(r.refRangeMax) : '',
  }));
}

export function LabDialog({
  lab,
  trigger,
}: {
  lab?: LabEvent;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const today = useToday();
  const biomarkers = useCollection('biomarkers');
  const allResults = useCollection('biomarkerResults');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string>();
  const update = (key: string, patch: Partial<Row>): void =>
    setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function chooseBiomarker(key: string, id: string): void {
    const b = biomarkers.find((x) => x.id === id);
    update(key, {
      biomarkerId: id,
      unit: b?.unit ?? '',
      min: b?.refRangeMin !== undefined ? String(b.refRangeMin) : '',
      max: b?.refRangeMax !== undefined ? String(b.refRangeMax) : '',
    });
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const labRecord = labEventSchema.safeParse({
      id: lab?.id ?? crypto.randomUUID(),
      name: name.trim(),
      date,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      createdAt: lab?.createdAt ?? now,
      updatedAt: now,
    });
    if (!labRecord.success) {
      setError(errorMessage(labRecord.error));
      return;
    }
    const filled = rows.filter((r) => r.biomarkerId && r.value.trim() !== '');
    const results = filled.map((r) =>
      biomarkerResultSchema.safeParse({
        id: r.resultId ?? crypto.randomUUID(),
        labEventId: labRecord.data.id,
        biomarkerId: r.biomarkerId,
        value: Number(r.value),
        unit: r.unit.trim(),
        ...(r.min.trim() ? { refRangeMin: Number(r.min) } : {}),
        ...(r.max.trim() ? { refRangeMax: Number(r.max) } : {}),
        createdAt: now,
      }),
    );
    const invalid = results.find((r) => !r.success);
    if (invalid && !invalid.success) {
      setError(errorMessage(invalid.error));
      return;
    }
    try {
      const state = appStore.getState();
      await state.save('labEvents', labRecord.data);
      const keep = new Set<string>();
      for (const r of results) {
        if (r.success) {
          keep.add(r.data.id);
          await state.save('biomarkerResults', r.data);
        }
      }
      for (const old of allResults.filter(
        (r) => r.labEventId === labRecord.data.id && !keep.has(r.id),
      )) {
        await state.remove('biomarkerResults', old.id);
      }
      toast.success(lab ? 'Lab updated' : 'Lab saved');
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
          setName(lab?.name ?? '');
          setDate(lab?.date ?? today);
          setNotes(lab?.notes ?? '');
          const existing = lab ? allResults.filter((r) => r.labEventId === lab.id) : [];
          setRows(existing.length > 0 ? rowsFrom(existing) : [emptyRow()]);
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{lab ? 'Edit lab results' : 'New lab results'}</DialogTitle>
            <DialogDescription>
              Copy the values, units and reference ranges from the report. The app records them; it
              doesn’t interpret them.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[1fr_10rem] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="lab-name">Name</Label>
              <Input
                id="lab-name"
                placeholder="e.g. Quarterly panel"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lab-date">Date</Label>
              <Input
                id="lab-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-2">
            {rows.map((row, i) => (
              <fieldset key={row.key} className="grid gap-2 rounded-lg border p-2">
                <legend className="sr-only">Result {i + 1}</legend>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <LibraryPicker
                      label={`Biomarker ${i + 1}`}
                      placeholder="Choose a biomarker"
                      options={biomarkers}
                      value={row.biomarkerId}
                      onChange={(id) => chooseBiomarker(row.key, id)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                  >
                    Remove
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Input
                    aria-label={`Value ${i + 1}`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    className="w-24"
                    value={row.value}
                    onChange={(e) => update(row.key, { value: e.target.value })}
                  />
                  <Input
                    aria-label={`Unit ${i + 1}`}
                    className="w-24"
                    value={row.unit}
                    onChange={(e) => update(row.key, { unit: e.target.value })}
                  />
                  <span className="text-muted-foreground">Lab range</span>
                  <Input
                    aria-label={`Range low ${i + 1}`}
                    type="number"
                    step="any"
                    className="w-20"
                    value={row.min}
                    onChange={(e) => update(row.key, { min: e.target.value })}
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    aria-label={`Range high ${i + 1}`}
                    type="number"
                    step="any"
                    className="w-20"
                    value={row.max}
                    onChange={(e) => update(row.key, { max: e.target.value })}
                  />
                </div>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRows((all) => [...all, emptyRow()])}
              >
                Add result
              </Button>
              <BiomarkerDialog
                trigger={
                  <Button type="button" variant="ghost" size="sm">
                    New biomarker
                  </Button>
                }
                onSaved={(b) =>
                  setRows((all) => [...all, { ...emptyRow(), biomarkerId: b.id, unit: b.unit }])
                }
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="lab-notes">Notes (optional)</Label>
            <Input id="lab-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim() || !date}>
              {lab ? 'Save' : 'Save lab'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
