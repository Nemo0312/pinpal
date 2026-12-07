import { useState } from 'react';
import { toast } from 'sonner';
import { TrackingFieldInput } from '@/components/TrackingFieldInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { dailyLogSchema, isValidTrackingValue, type DailyLog, type TrackingValue } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { peekDraft } from '@/features/lock/drafts';
import { useLockDraft } from '@/features/lock/useLockDraft';

function Scale({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
}): React.JSX.Element {
  return (
    <fieldset className="grid gap-1">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <RadioGroup
        className="flex gap-3"
        value={value === undefined ? '' : String(value)}
        onValueChange={(v) => onChange(Number(v))}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="flex items-center gap-1">
            <RadioGroupItem id={`${id}-${n}`} value={String(n)} />
            <Label htmlFor={`${id}-${n}`} className="font-normal">
              {n}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

interface Draft {
  sleepHours: string;
  sleepQuality?: number;
  energy?: number;
  values: Record<string, TrackingValue | undefined>;
}

function draftFrom(log: DailyLog | undefined): Draft {
  return {
    sleepHours: log?.sleepHours !== undefined ? String(log.sleepHours) : '',
    ...(log?.sleepQuality !== undefined ? { sleepQuality: log.sleepQuality } : {}),
    ...(log?.energy !== undefined ? { energy: log.energy } : {}),
    values: { ...log?.customValues },
  };
}

/** Today's sleep, energy and custom daily fields. Plain records; nothing is scored. */
export function DailyLogCard({ date }: { date: string }): React.JSX.Element {
  const logs = useCollection('dailyLogs');
  const fields = useCollection('trackingFields').filter(
    (f) => f.scope === 'daily' && !f.archivedAt,
  );
  const existing = logs.find((l) => l.date === date);
  const draftKey = `dailyLog:${date}`;
  const [draft, setDraft] = useState<Draft>(
    () => peekDraft<Draft>(draftKey) ?? draftFrom(existing),
  );
  const [loadedFor, setLoadedFor] = useState(existing?.updatedAt ?? date);
  // Pick up changes from another tab or a new day without clobbering typing in progress.
  const stamp = existing?.updatedAt ?? date;
  if (stamp !== loadedFor) {
    setLoadedFor(stamp);
    setDraft(draftFrom(existing));
  }
  // Kept across a lock while it differs from what's saved.
  useLockDraft(
    draftKey,
    'Sleep & energy',
    draft,
    JSON.stringify(draft) !== JSON.stringify(draftFrom(existing)),
  );

  async function save(): Promise<void> {
    const now = new Date().toISOString();
    const customValues = Object.fromEntries(
      Object.entries(draft.values).filter(([id, v]) => {
        const field = fields.find((f) => f.id === id);
        return v !== undefined && field !== undefined && isValidTrackingValue(field, v);
      }),
    );
    const parsed = dailyLogSchema.safeParse({
      id: existing?.id ?? crypto.randomUUID(),
      date,
      ...(draft.sleepHours.trim() ? { sleepHours: Number(draft.sleepHours) } : {}),
      ...(draft.sleepQuality !== undefined ? { sleepQuality: draft.sleepQuality } : {}),
      ...(draft.energy !== undefined ? { energy: draft.energy } : {}),
      customValues,
      ...(existing?.notes ? { notes: existing.notes } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      toast.error(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('dailyLogs', parsed.data);
      toast.success('Daily log saved');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <section aria-labelledby="daily-heading" className="grid gap-4 rounded-xl border p-4">
      <h2 id="daily-heading" className="font-medium">
        Sleep & energy
      </h2>
      <div className="grid gap-2 sm:max-w-40">
        <Label htmlFor="sleep-hours">Hours slept</Label>
        <Input
          id="sleep-hours"
          type="number"
          inputMode="decimal"
          step="0.25"
          min={0}
          max={24}
          value={draft.sleepHours}
          onChange={(e) => setDraft((d) => ({ ...d, sleepHours: e.target.value }))}
        />
      </div>
      <Scale
        id="sleep-quality"
        label="Sleep quality (1–5)"
        value={draft.sleepQuality}
        onChange={(v) => setDraft((d) => ({ ...d, sleepQuality: v }))}
      />
      <Scale
        id="energy"
        label="Energy (1–5)"
        value={draft.energy}
        onChange={(v) => setDraft((d) => ({ ...d, energy: v }))}
      />
      {fields.map((field) => (
        <TrackingFieldInput
          key={field.id}
          field={field}
          value={draft.values[field.id]}
          onChange={(v) => setDraft((d) => ({ ...d, values: { ...d.values, [field.id]: v } }))}
        />
      ))}
      <Button className="justify-self-start" size="sm" onClick={() => void save()}>
        {existing ? 'Update' : 'Save'}
      </Button>
    </section>
  );
}
