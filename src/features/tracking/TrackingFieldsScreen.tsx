import { useMemo, useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { TrackingFieldInput } from '@/components/TrackingFieldInput';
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
import { trackingFieldSchema, type TrackingField, type TrackingValue } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore, useAppStore } from '@/store';

type Scope = TrackingField['scope'];
type ValueType = TrackingField['valueType'];

const SCOPES: Record<Scope, { label: string; description: string }> = {
  checkIn: { label: 'Check-ins', description: 'Asked at each body check-in, e.g. waist size' },
  daily: { label: 'Daily log', description: 'Asked every day, e.g. mood or resting heart rate' },
};

const VALUE_TYPES: Record<ValueType, string> = {
  number: 'Number',
  scale: 'Scale',
  boolean: 'Yes / no',
  text: 'Text',
};

function describeField(field: TrackingField): string {
  switch (field.valueType) {
    case 'number':
      return field.unit ? `Number (${field.unit})` : 'Number';
    case 'scale':
      return `Scale ${field.min}–${field.max}`;
    default:
      return VALUE_TYPES[field.valueType];
  }
}

interface Draft {
  name: string;
  scope: Scope;
  valueType: ValueType;
  unit: string;
  min: number;
  max: number;
}

function draftFrom(field?: TrackingField): Draft {
  return {
    name: field?.name ?? '',
    scope: field?.scope ?? 'daily',
    valueType: field?.valueType ?? 'number',
    unit: field?.valueType === 'number' ? (field.unit ?? '') : '',
    min: field?.valueType === 'scale' ? field.min : 1,
    max: field?.valueType === 'scale' ? field.max : 5,
  };
}

function buildField(draft: Draft, existing: TrackingField | undefined): unknown {
  const now = new Date().toISOString();
  const base = {
    id: existing?.id ?? crypto.randomUUID(),
    name: draft.name.trim(),
    isCustom: true,
    archivedAt: existing?.archivedAt,
    scope: draft.scope,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  switch (draft.valueType) {
    case 'number':
      return { ...base, valueType: 'number', unit: draft.unit.trim() || undefined };
    case 'scale':
      return { ...base, valueType: 'scale', min: draft.min, max: draft.max };
    default:
      return { ...base, valueType: draft.valueType };
  }
}

function FieldDialog({
  field,
  trigger,
}: {
  field?: TrackingField;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(field));
  const [preview, setPreview] = useState<TrackingValue>();
  const [error, setError] = useState<string>();

  const candidate = trackingFieldSchema.safeParse(buildField(draft, field));
  const update = (patch: Partial<Draft>): void => {
    setDraft((d) => ({ ...d, ...patch }));
    setPreview(undefined);
  };

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    try {
      await appStore
        .getState()
        .save('trackingFields', trackingFieldSchema.parse(buildField(draft, field)));
      toast.success(field ? 'Field updated' : 'Field added');
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setDraft(draftFrom(field));
          setPreview(undefined);
          setError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{field ? 'Edit field' : 'New tracking field'}</DialogTitle>
            <DialogDescription>
              Your own measurement, recorded alongside the built-in ones.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="field-name">Name</Label>
            <Input
              id="field-name"
              placeholder="e.g. Waist, Mood, Resting heart rate"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="field-scope">Where</Label>
              <Select value={draft.scope} onValueChange={(v) => update({ scope: v as Scope })}>
                <SelectTrigger id="field-scope" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SCOPES).map(([value, { label }]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="field-type">Type</Label>
              <Select
                value={draft.valueType}
                onValueChange={(v) => update({ valueType: v as ValueType })}
                disabled={field !== undefined}
              >
                <SelectTrigger id="field-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(VALUE_TYPES).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {field && (
            <p className="-mt-2 text-xs text-muted-foreground">
              The type can’t change once values may have been recorded.
            </p>
          )}
          {draft.valueType === 'number' && (
            <div className="grid gap-2">
              <Label htmlFor="field-unit">Unit (optional)</Label>
              <Input
                id="field-unit"
                placeholder="e.g. cm, bpm"
                value={draft.unit}
                onChange={(e) => update({ unit: e.target.value })}
              />
            </div>
          )}
          {draft.valueType === 'scale' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="field-min">Lowest</Label>
                <Input
                  id="field-min"
                  type="number"
                  step={1}
                  value={Number.isNaN(draft.min) ? '' : draft.min}
                  onChange={(e) => update({ min: e.target.valueAsNumber })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="field-max">Highest</Label>
                <Input
                  id="field-max"
                  type="number"
                  step={1}
                  value={Number.isNaN(draft.max) ? '' : draft.max}
                  onChange={(e) => update({ max: e.target.valueAsNumber })}
                />
              </div>
            </div>
          )}
          {candidate.success && (
            <div className="rounded-lg border border-dashed p-3">
              <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Preview
              </p>
              <TrackingFieldInput field={candidate.data} value={preview} onChange={setPreview} />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!candidate.success}>
              {field ? 'Save' : 'Add field'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

async function setArchived(field: TrackingField, archived: boolean): Promise<void> {
  const now = new Date().toISOString();
  try {
    await appStore
      .getState()
      .save('trackingFields', { ...field, archivedAt: archived ? now : undefined, updatedAt: now });
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

export function TrackingFieldsScreen(): React.JSX.Element {
  const fieldMap = useAppStore((s) => s.data.trackingFields);
  const fields = useMemo(
    () => Object.values(fieldMap).toSorted((a, b) => a.name.localeCompare(b.name)),
    [fieldMap],
  );

  return (
    <>
      <PageHeader
        title="Tracking fields"
        description="Add anything you want to record that isn't built in."
        backTo="/more"
        actions={
          <FieldDialog
            trigger={
              <Button>
                <PlusIcon />
                New field
              </Button>
            }
          />
        }
      />
      <div className="grid gap-6">
        {(Object.keys(SCOPES) as Scope[]).map((scope) => {
          const inScope = fields.filter((f) => f.scope === scope);
          return (
            <section key={scope} aria-labelledby={`scope-${scope}`}>
              <h2 id={`scope-${scope}`} className="font-medium">
                {SCOPES[scope].label}
              </h2>
              <p className="mb-2 text-sm text-muted-foreground">{SCOPES[scope].description}</p>
              {inScope.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No fields yet.</p>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {inScope.map((field) => (
                    <li key={field.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {field.name}{' '}
                          {field.archivedAt && <Badge variant="secondary">Archived</Badge>}
                        </p>
                        <p className="text-sm text-muted-foreground">{describeField(field)}</p>
                      </div>
                      <FieldDialog
                        field={field}
                        trigger={
                          <Button variant="ghost" size="sm">
                            Edit
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void setArchived(field, !field.archivedAt)}
                      >
                        {field.archivedAt ? 'Restore' : 'Archive'}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
