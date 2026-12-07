import { useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { itemSchema, type Item } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useDraftDialog } from '@/features/lock/useLockDraft';
import { KIND_LABELS, ROUTE_LABELS } from './format';

type Per = NonNullable<Item['strength']>['per'];
const PER_OPTIONS: Per[] = ['mL', 'capsule', 'tablet', 'scoop', 'serving', 'drop', 'g'];

interface Draft {
  name: string;
  kind: Item['kind'];
  route: Item['route'];
  strengthValue: string;
  strengthUnit: string;
  per: Per;
  notes: string;
}

function draftFrom(item?: Item): Draft {
  return {
    name: item?.name ?? '',
    kind: item?.kind ?? 'compound',
    route: item?.route ?? 'injection',
    strengthValue: item?.strength ? String(item.strength.value) : '',
    strengthUnit: item?.strength?.unit ?? 'mg',
    per: item?.strength?.per ?? 'mL',
    notes: item?.notes ?? '',
  };
}

function buildItem(draft: Draft, existing?: Item): unknown {
  const now = new Date().toISOString();
  const value = Number(draft.strengthValue);
  const hasStrength = draft.strengthValue.trim() !== '' && Number.isFinite(value);
  return {
    id: existing?.id ?? crypto.randomUUID(),
    name: draft.name.trim(),
    isCustom: true,
    kind: draft.kind,
    route: draft.route,
    ...(hasStrength
      ? {
          strength: {
            value,
            unit: draft.strengthUnit.trim(),
            per: draft.route === 'injection' ? 'mL' : draft.per,
          },
        }
      : {}),
    ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
    ...(existing?.archivedAt ? { archivedAt: existing.archivedAt } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export interface ItemDialogProps {
  item?: Item;
  trigger: React.ReactNode;
  onSaved?: (item: Item) => void;
}

export function ItemDialog({ item, trigger, onSaved }: ItemDialogProps): React.JSX.Element {
  const { open, setOpen, draft, setDraft } = useDraftDialog(
    `item:${item?.id ?? 'new'}`,
    item ? `Item: ${item.name}` : 'New item',
    () => draftFrom(item),
  );
  const [error, setError] = useState<string>();
  const update = (patch: Partial<Draft>): void => setDraft((d) => ({ ...d, ...patch }));
  const isInjection = draft.route === 'injection';

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsed = itemSchema.safeParse(buildItem(draft, item));
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      const saved = await appStore.getState().save('items', parsed.data);
      toast.success(item ? 'Saved' : `Added ${saved.name}`);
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
          setDraft(draftFrom(item));
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{item ? `Edit ${item.name}` : 'New item'}</DialogTitle>
            <DialogDescription>
              Record what you use, exactly as labelled. The app does not suggest doses.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="item-name">Name</Label>
            <Input
              id="item-name"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="e.g. Testosterone enanthate, Vitamin D3"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="item-kind">Kind</Label>
              <Select value={draft.kind} onValueChange={(v) => update({ kind: v as Item['kind'] })}>
                <SelectTrigger id="item-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KIND_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="item-route">Route</Label>
              <Select
                value={draft.route}
                onValueChange={(v) => update({ route: v as Item['route'] })}
              >
                <SelectTrigger id="item-route" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ROUTE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">
              {isInjection ? 'Concentration (optional)' : 'Strength (optional)'}
            </legend>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Strength amount"
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                className="w-24"
                value={draft.strengthValue}
                onChange={(e) => update({ strengthValue: e.target.value })}
                placeholder="200"
              />
              <Input
                aria-label="Strength unit"
                className="w-20"
                value={draft.strengthUnit}
                onChange={(e) => update({ strengthUnit: e.target.value })}
              />
              <span className="text-sm text-muted-foreground">per</span>
              {isInjection ? (
                <span className="text-sm">mL</span>
              ) : (
                <Select value={draft.per} onValueChange={(v) => update({ per: v as Per })}>
                  <SelectTrigger aria-label="Per" className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PER_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            {isInjection && (
              <p className="text-xs text-muted-foreground">
                With a concentration, doses also show the volume to draw.
              </p>
            )}
          </fieldset>
          <div className="grid gap-2">
            <Label htmlFor="item-notes">Notes (optional)</Label>
            <Textarea
              id="item-notes"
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
            <Button type="submit" disabled={!draft.name.trim()}>
              {item ? 'Save' : 'Add item'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
