// The coach's view of a request: each part of the plan with comment boxes, and inline edits
// for sets and reps, grams, and block times. Edits that differ from the file become suggestions.
import { format, parseISO } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  describeBlockTimes,
  describeSlotTargets,
  formatNumber,
  formatQuantity,
  type BlockTimes,
  type SlotTargets,
} from '@/domain';
import { describeFrequency } from '@/features/protocol/format';
import { cn } from '@/lib/utils';
import {
  blockName,
  requestDays,
  slotName,
  workoutName,
  type CoachDraft,
  type Lookup,
} from '@/review/build';
import type { ReviewRequest } from '@/review/file';
import { CommentBox } from './CommentBox';
import { ReviewTable } from './ReviewTable';

function shortDate(date: string): string {
  return format(parseISO(date), 'EEE d MMM');
}

interface SectionProps {
  request: ReviewRequest;
  lookup: Lookup;
  draft: CoachDraft;
  setDraft: React.Dispatch<React.SetStateAction<CoachDraft>>;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const id = `coach-${title.toLowerCase().replaceAll(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="grid gap-3 rounded-xl border p-4">
      <h2 id={id} className="font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Shows an edit like a tracked change: highlighted, with the value it replaces. */
function Changed({
  changed,
  was,
  children,
}: {
  changed: boolean;
  was: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'grid gap-1 rounded-md',
        changed && 'border-l-2 border-primary bg-muted/60 p-2',
      )}
    >
      {children}
      {changed && (
        <p className="text-xs text-muted-foreground">
          Suggested change. Was <span className="line-through">{was}</span>
        </p>
      )}
    </div>
  );
}

function intOrUndefined(value: string): number | undefined {
  const n = Number(value);
  return value.trim() !== '' && Number.isInteger(n) && n > 0 ? n : undefined;
}

function SlotEditor({
  value,
  onChange,
  idPrefix,
}: {
  value: SlotTargets;
  onChange: (next: SlotTargets) => void;
  idPrefix: string;
}): React.JSX.Element {
  const reps = value.targetReps;
  function setReps(min: number | undefined, max: number | undefined): void {
    const { targetReps: _old, ...rest } = value;
    onChange(min !== undefined && max !== undefined ? { ...rest, targetReps: { min, max } } : rest);
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      {(
        [
          [
            'Sets',
            value.targetSets,
            (n?: number) => {
              const { targetSets: _old, ...rest } = value;
              onChange(n === undefined ? rest : { ...rest, targetSets: n });
            },
          ],
          ['Reps from', reps?.min, (n?: number) => setReps(n, reps?.max ?? n)],
          ['Reps to', reps?.max, (n?: number) => setReps(reps?.min ?? n, n)],
        ] as const
      ).map(([label, current, set]) => (
        <div key={label} className="grid gap-1">
          <Label htmlFor={`${idPrefix}-${label}`} className="text-xs">
            {label}
          </Label>
          <Input
            id={`${idPrefix}-${label}`}
            type="number"
            inputMode="numeric"
            min={1}
            className="h-8 w-20"
            value={current ?? ''}
            onChange={(e) => set(intOrUndefined(e.target.value))}
          />
        </div>
      ))}
    </div>
  );
}

export function DaysSection({ request, draft, setDraft }: SectionProps): React.JSX.Element | null {
  const days = requestDays(request);
  if (days.length === 0) return null;
  return (
    <Section title="Days">
      <ul className="grid gap-3">
        {days.map((d) => (
          <li key={d.date} className="grid gap-1 text-sm">
            <span>
              <span className="font-medium">{shortDate(d.date)}</span>
              <span className="text-muted-foreground"> · {d.summary}</span>
            </span>
            <CommentBox
              target={{ type: 'day', date: d.date }}
              label={shortDate(d.date)}
              draft={draft}
              setDraft={setDraft}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function RegimensSection({
  request,
  lookup,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { regimens } = request.records;
  if (regimens.length === 0) return null;
  const dayTypeName = (id: string): string | undefined => lookup.dayTypes[id]?.name;
  return (
    <Section title="Dose schedules">
      <p className="text-sm text-muted-foreground">
        Change an amount or unit to suggest a new dose. The person accepts or rejects it.
      </p>
      <ul className="grid gap-4">
        {regimens.map((r) => {
          const name = lookup.items[r.itemId]?.name ?? 'Item';
          const dose = draft.doses[r.id] ?? r.dose;
          const changed = dose.value !== r.dose.value || dose.unit.trim() !== r.dose.unit;
          const set = (next: { value: number; unit: string }): void =>
            setDraft((d) => ({ ...d, doses: { ...d.doses, [r.id]: next } }));
          return (
            <li key={r.id} className="grid gap-1 text-sm">
              <span>
                <span className="font-medium">{name}</span>
                <span className="text-muted-foreground">
                  {' '}
                  · {describeFrequency(r.frequency, dayTypeName)}
                </span>
              </span>
              <Changed changed={changed} was={formatQuantity(r.dose)}>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="grid gap-1">
                    <Label htmlFor={`dose-${r.id}-value`} className="text-xs">
                      Dose
                    </Label>
                    <Input
                      id={`dose-${r.id}-value`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      className="h-8 w-24"
                      value={dose.value}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (e.target.value.trim() !== '' && Number.isFinite(n) && n > 0) {
                          set({ ...dose, value: n });
                        }
                      }}
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor={`dose-${r.id}-unit`} className="text-xs">
                      Unit
                    </Label>
                    <Input
                      id={`dose-${r.id}-unit`}
                      className="h-8 w-20"
                      maxLength={20}
                      value={dose.unit}
                      onChange={(e) => set({ ...dose, unit: e.target.value })}
                    />
                  </div>
                </div>
              </Changed>
              <CommentBox
                target={{ type: 'regimen', id: r.id }}
                label={name}
                draft={draft}
                setDraft={setDraft}
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function WorkoutsSection({
  request,
  lookup,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { workoutTemplates } = request.records;
  if (workoutTemplates.length === 0) return null;
  return (
    <Section title="Workouts">
      {workoutTemplates.map((w) => (
        <div key={w.id} className="grid gap-3">
          <h3 className="text-sm font-medium">{workoutName(w)}</h3>
          <ul className="grid gap-4">
            {w.slots.map((slot) => {
              const key = `${w.id}:${slot.id}`;
              const original: SlotTargets = {
                ...(slot.targetSets !== undefined ? { targetSets: slot.targetSets } : {}),
                ...(slot.targetReps ? { targetReps: slot.targetReps } : {}),
              };
              const value = draft.slots[key] ?? original;
              const label = slotName(lookup, w.id, slot.id);
              return (
                <li key={slot.id} className="grid gap-1 text-sm">
                  <span>{label.slice(workoutName(w).length + 2)}</span>
                  <Changed
                    changed={describeSlotTargets(value) !== describeSlotTargets(original)}
                    was={describeSlotTargets(original)}
                  >
                    <SlotEditor
                      idPrefix={`slot-${slot.id}`}
                      value={value}
                      onChange={(next) =>
                        setDraft((d) => ({ ...d, slots: { ...d.slots, [key]: next } }))
                      }
                    />
                  </Changed>
                  <CommentBox
                    target={{ type: 'workoutSlot', workoutId: w.id, slotId: slot.id }}
                    label={label}
                    draft={draft}
                    setDraft={setDraft}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Section>
  );
}

export function MealsSection({
  request,
  lookup,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { mealTemplates } = request.records;
  if (mealTemplates.length === 0) return null;
  return (
    <Section title="Meals">
      {mealTemplates.map((m) => (
        <div key={m.id} className="grid gap-2">
          <h3 className="text-sm font-medium">{m.name}</h3>
          <ul className="grid gap-2">
            {m.items.map((p, index) => {
              const key = `${m.id}:${index}`;
              const grams = draft.portions[key] ?? p.grams;
              const food = lookup.foods[p.foodId]?.name ?? 'Food';
              const id = `portion-${m.id}-${index}`;
              return (
                <li key={key}>
                  <Changed changed={grams !== p.grams} was={`${formatNumber(p.grams)} g`}>
                    <div className="flex items-center gap-2 text-sm">
                      <Label htmlFor={id} className="min-w-0 flex-1 font-normal">
                        {food} (g)
                      </Label>
                      <Input
                        id={id}
                        type="number"
                        inputMode="decimal"
                        min={1}
                        className="h-8 w-24"
                        value={grams}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (e.target.value.trim() !== '' && n > 0 && n <= 10_000) {
                            setDraft((d) => ({ ...d, portions: { ...d.portions, [key]: n } }));
                          }
                        }}
                      />
                    </div>
                  </Changed>
                </li>
              );
            })}
          </ul>
          <CommentBox
            target={{ type: 'meal', mealId: m.id }}
            label={`Meal: ${m.name}`}
            draft={draft}
            setDraft={setDraft}
          />
        </div>
      ))}
    </Section>
  );
}

export function TimelinesSection({
  request,
  lookup,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { scheduleTemplates } = request.records;
  if (scheduleTemplates.length === 0) return null;
  return (
    <Section title="Day timelines">
      {scheduleTemplates.map((t) => (
        <div key={t.id} className="grid gap-2">
          <h3 className="text-sm font-medium">{lookup.dayTypes[t.dayTypeId]?.name ?? t.name}</h3>
          <ul className="grid gap-3">
            {t.blocks.map((b) => {
              const key = `${t.id}:${b.id}`;
              const original: BlockTimes = { start: b.start, ...(b.end ? { end: b.end } : {}) };
              const value = draft.blocks[key] ?? original;
              const label = blockName(lookup, t.id, b.id);
              const set = (next: BlockTimes): void =>
                setDraft((d) => ({ ...d, blocks: { ...d.blocks, [key]: next } }));
              return (
                <li key={b.id} className="grid gap-1 text-sm">
                  <span>{label.slice(label.indexOf(': ') + 2)}</span>
                  <Changed
                    changed={describeBlockTimes(value) !== describeBlockTimes(original)}
                    was={describeBlockTimes(original)}
                  >
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="grid gap-1">
                        <Label htmlFor={`block-${b.id}-start`} className="text-xs">
                          Start
                        </Label>
                        <Input
                          id={`block-${b.id}-start`}
                          type="time"
                          className="h-8 w-28"
                          value={value.start}
                          onChange={(e) =>
                            e.target.value && set({ ...value, start: e.target.value })
                          }
                        />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor={`block-${b.id}-end`} className="text-xs">
                          End
                        </Label>
                        <Input
                          id={`block-${b.id}-end`}
                          type="time"
                          className="h-8 w-28"
                          value={value.end ?? ''}
                          onChange={(e) =>
                            set(
                              e.target.value
                                ? { ...value, end: e.target.value }
                                : { start: value.start },
                            )
                          }
                        />
                      </div>
                    </div>
                  </Changed>
                  <CommentBox
                    target={{ type: 'timeBlock', templateId: t.id, blockId: b.id }}
                    label={label}
                    draft={draft}
                    setDraft={setDraft}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Section>
  );
}

export function CheckInsSection({
  request,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { checkIns, trackingFields } = request.records;
  if (checkIns.length === 0) return null;
  return (
    <Section title="Check-ins">
      <ul className="grid gap-3">
        {checkIns.map((c) => {
          const extras = trackingFields
            .filter((f) => c.customValues[f.id] !== undefined)
            .map(
              (f) =>
                `${f.name} ${String(c.customValues[f.id])}${f.valueType === 'number' && f.unit ? ` ${f.unit}` : ''}`,
            );
          return (
            <li key={c.id} className="grid gap-1 text-sm">
              <span>
                <span className="font-medium">{shortDate(c.date)}</span>
                <span className="text-muted-foreground">
                  {[
                    c.weight && `${formatNumber(c.weight.value, 1)} ${c.weight.unit}`,
                    c.bodyFatPct !== undefined && `${formatNumber(c.bodyFatPct, 1)}% body fat`,
                    ...extras,
                    c.notes,
                  ]
                    .filter(Boolean)
                    .map((x) => ` · ${x}`)
                    .join('')}
                </span>
              </span>
              <CommentBox
                target={{ type: 'checkIn', id: c.id }}
                label={`Check-in ${shortDate(c.date)}`}
                draft={draft}
                setDraft={setDraft}
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function PhotosSection({
  request,
  draft,
  setDraft,
}: SectionProps): React.JSX.Element | null {
  const { photos } = request.records;
  if (photos.length === 0) return null;
  const images = new Map(request.images.map((i) => [i.photoId, i]));
  return (
    <Section title="Photos">
      <ul className="grid gap-4 sm:grid-cols-2">
        {photos.map((p) => {
          const image = images.get(p.id);
          const label = `Photo ${shortDate(p.takenOn)}${p.pose ? `, ${p.pose}` : ''}`;
          return (
            <li key={p.id} className="grid content-start gap-1 text-sm">
              {image ? (
                <img
                  src={`data:${image.mimeType};base64,${image.base64}`}
                  alt={label}
                  className="max-h-96 w-full rounded-md object-contain"
                />
              ) : (
                <p className="text-muted-foreground">Image not included.</p>
              )}
              <span>{label.slice(6)}</span>
              <CommentBox
                target={{ type: 'photo', id: p.id }}
                label={label}
                draft={draft}
                setDraft={setDraft}
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Logs and labs as read-only tables; comments go in the overall note or on a day. */
export function RecordsSection({
  request,
}: Pick<SectionProps, 'request'>): React.JSX.Element | null {
  const tables = request.tables.filter((t) => t.section === 'logs' || t.section === 'labs');
  if (tables.length === 0) return null;
  return (
    <Section title="Logs and labs">
      {tables.map((t) => (
        <ReviewTable key={t.title} table={t} />
      ))}
    </Section>
  );
}
