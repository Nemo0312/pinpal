import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link, Navigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { LibraryPicker } from '@/components/LibraryPicker';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  convertMass,
  exerciseSessions,
  formatNumber,
  lastSessionBefore,
  personalRecords,
  summarizeSets,
  workoutFor,
  workoutLogSchema,
  type MassUnit,
  type SetLog,
  type WorkoutLog,
  type WorkoutTemplate,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { cn } from '@/lib/utils';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { createCustomExercise } from './exercises';
import { RestTimer } from './RestTimer';
import { useRestTimer, type RestTimerState } from './useRestTimer';

type Slot = WorkoutTemplate['slots'][number];

async function saveLog(log: WorkoutLog): Promise<void> {
  try {
    await appStore.getState().save('workoutLogs', workoutLogSchema.parse(log));
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

/** Inputs keep their own text and commit on blur, so typing doesn't save every keystroke. */
function NumberCell({
  label,
  value,
  onCommit,
  step = 'any',
}: {
  label: string;
  value: number | undefined;
  onCommit: (value: number | undefined) => void;
  step?: string;
}): React.JSX.Element {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const [editing, setEditing] = useState(false);
  const shown = editing ? text : value === undefined ? '' : String(value);
  return (
    <Input
      aria-label={label}
      type="number"
      inputMode="decimal"
      step={step}
      min={0}
      className="h-9 w-20"
      value={shown}
      onFocus={() => {
        setText(value === undefined ? '' : String(value));
        setEditing(true);
      }}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        setEditing(false);
        const next = text.trim() === '' ? undefined : Number(text);
        if (next !== value && (next === undefined || Number.isFinite(next))) {
          onCommit(next);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
    />
  );
}

interface ExerciseBlockProps {
  date: string;
  log: WorkoutLog | undefined;
  allLogs: WorkoutLog[];
  slot: Slot | undefined;
  /** The planned workout this slot belongs to, for coach notes. */
  workoutId?: string;
  exerciseId: string;
  onChooseExercise?: (id: string) => void;
  unit: MassUnit;
  timer: RestTimerState;
  update: (sets: SetLog[]) => Promise<void>;
}

function ExerciseBlock({
  date,
  log,
  allLogs,
  slot,
  workoutId,
  exerciseId,
  onChooseExercise,
  unit,
  timer,
  update,
}: ExerciseBlockProps): React.JSX.Element {
  const exercises = useCollection('exercises');
  const name = (id: string): string => exercises.find((e) => e.id === id)?.name ?? 'Exercise';
  const sets = log?.sets ?? [];
  const mine = sets.flatMap((set, index) =>
    set.exerciseId === exerciseId ? [{ set, index }] : [],
  );
  const last = lastSessionBefore(allLogs, exerciseId, date);
  const best = personalRecords(
    exerciseSessions(
      allLogs.filter((l) => l.date !== date),
      exerciseId,
    ),
    unit,
  ).heaviest;

  const setAt = (index: number, patch: Partial<SetLog>): Promise<void> =>
    update(sets.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  async function addSet(): Promise<void> {
    const previous = mine.at(-1)?.set ?? last?.sets[0];
    const set: SetLog = {
      exerciseId,
      reps: previous?.reps ?? slot?.targetReps?.min ?? 10,
      ...(previous?.load ? { load: { value: convertMass(previous.load, unit), unit } } : {}),
    };
    await update([...sets, set]);
    if (mine.length > 0) {
      timer.start();
    }
  }

  const target = slot
    ? [
        slot.targetSets && `${slot.targetSets} sets`,
        slot.targetReps &&
          (slot.targetReps.min === slot.targetReps.max
            ? `${slot.targetReps.min} reps`
            : `${slot.targetReps.min}–${slot.targetReps.max} reps`),
      ]
        .filter(Boolean)
        .join(' of ')
    : undefined;

  return (
    <section aria-label={name(exerciseId)} className="grid gap-3 rounded-xl border p-4">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="font-medium">
            <Link to={`/training/exercises/${exerciseId}`} className="hover:underline">
              {name(exerciseId)}
            </Link>
          </h2>
          {target && <span className="text-sm text-muted-foreground">Plan: {target}</span>}
          {slot && workoutId && (
            <CoachNoteBubble targets={[{ type: 'workoutSlot', workoutId, slotId: slot.id }]} />
          )}
        </div>
        {slot && slot.exerciseIds.length > 1 && onChooseExercise && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Alternatives">
            {slot.exerciseIds.map((id) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={id === exerciseId ? 'secondary' : 'ghost'}
                aria-pressed={id === exerciseId}
                disabled={mine.length > 0 && id !== exerciseId}
                onClick={() => onChooseExercise(id)}
              >
                {name(id)}
              </Button>
            ))}
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {last
            ? `Last time (${format(parseISO(last.date), 'd MMM')}): ${summarizeSets(last.sets, unit)}`
            : 'No earlier sessions'}
          {best?.load !== undefined &&
            ` · Best: ${best.reps} × ${formatNumber(best.load, 1)} ${unit}`}
        </p>
      </div>
      {mine.length > 0 && (
        <ol className="grid gap-2">
          {mine.map(({ set, index }, n) => (
            <li
              key={index}
              className={cn('flex flex-wrap items-center gap-2', set.isWarmup && 'opacity-70')}
            >
              <span className="w-12 text-sm text-muted-foreground">
                {set.isWarmup
                  ? 'Warm-up'
                  : `Set ${mine.slice(0, n + 1).filter((m) => !m.set.isWarmup).length}`}
              </span>
              <NumberCell
                label={`Reps, set ${n + 1}`}
                value={set.reps}
                step="1"
                onCommit={(v) => void setAt(index, { reps: Math.max(0, Math.round(v ?? 0)) })}
              />
              <span className="text-sm text-muted-foreground">×</span>
              <NumberCell
                label={`Weight, set ${n + 1}`}
                value={set.load ? convertMass(set.load, unit) : undefined}
                onCommit={(v) => {
                  const next: SetLog = { ...set };
                  if (v === undefined || v === 0) {
                    delete next.load;
                  } else {
                    next.load = { value: v, unit };
                  }
                  void update(sets.map((s, i) => (i === index ? next : s)));
                }}
              />
              <span className="text-sm text-muted-foreground">{unit}</span>
              <span className="ml-auto flex items-center gap-1">
                <Checkbox
                  id={`warmup-${exerciseId}-${index}`}
                  checked={set.isWarmup === true}
                  onCheckedChange={(c) => {
                    const next: SetLog = { ...set };
                    if (c === true) {
                      next.isWarmup = true;
                    } else {
                      delete next.isWarmup;
                    }
                    void update(sets.map((s, i) => (i === index ? next : s)));
                  }}
                />
                <Label htmlFor={`warmup-${exerciseId}-${index}`} className="text-xs font-normal">
                  Warm-up
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove set ${n + 1}`}
                  onClick={() => void update(sets.filter((_, i) => i !== index))}
                >
                  Remove
                </Button>
              </span>
            </li>
          ))}
        </ol>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => void addSet()}
      >
        Add set
      </Button>
    </section>
  );
}

export function WorkoutLogScreen(): React.JSX.Element {
  const { date: param } = useParams();
  const today = useToday();
  const date = param === 'today' ? today : param;
  const unit = useAppStore((s) => selectSettings(s).massUnit);
  const logs = useCollection('workoutLogs');
  const templates = useCollection('workoutTemplates');
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const exercises = useCollection('exercises');
  const timer = useRestTimer();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [pickerValue, setPickerValue] = useState<string>();

  const log = useMemo(() => logs.find((l) => l.date === date), [logs, date]);
  const templateId =
    log?.workoutTemplateId ?? (date ? workoutFor(date, planBlocks, plannedDays) : undefined);
  const template = templates.find((t) => t.id === templateId);

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return <Navigate to="/training" replace />;
  }

  async function update(sets: SetLog[]): Promise<void> {
    const now = new Date().toISOString();
    await saveLog(
      log
        ? { ...log, sets, updatedAt: now }
        : {
            id: crypto.randomUUID(),
            date: date!,
            ...(template ? { workoutTemplateId: template.id } : {}),
            sets,
            createdAt: now,
            updatedAt: now,
          },
    );
  }

  const slotExercise = (slot: Slot): string =>
    chosen[slot.id] ??
    slot.exerciseIds.find((id) => log?.sets.some((s) => s.exerciseId === id)) ??
    slot.exerciseIds[0]!;
  const inSlots = new Set(template?.slots.map(slotExercise) ?? []);
  const extraIds = [
    ...new Set([
      ...(log?.sets.map((s) => s.exerciseId).filter((id) => !inSlots.has(id)) ?? []),
      ...extra.filter((id) => !inSlots.has(id)),
    ]),
  ];
  const workingSets = log?.sets.filter((s) => !s.isWarmup).length ?? 0;

  return (
    <>
      <PageHeader
        title={template ? template.name : 'Workout'}
        description={[
          format(parseISO(date), 'EEEE d MMMM'),
          template?.focus,
          workingSets > 0 && `${workingSets} working ${workingSets === 1 ? 'set' : 'sets'}`,
        ]
          .filter(Boolean)
          .join(' · ')}
        backTo="/training"
      />
      <div className="grid gap-4 pb-24">
        {!template && extraIds.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No workout planned for this day. Add exercises below to log one anyway.
          </p>
        )}
        {template?.slots.map((slot) => (
          <ExerciseBlock
            key={slot.id}
            date={date}
            log={log}
            allLogs={logs}
            slot={slot}
            workoutId={template.id}
            exerciseId={slotExercise(slot)}
            onChooseExercise={(id) => setChosen((c) => ({ ...c, [slot.id]: id }))}
            unit={unit}
            timer={timer}
            update={update}
          />
        ))}
        {extraIds.map((id) => (
          <ExerciseBlock
            key={id}
            date={date}
            log={log}
            allLogs={logs}
            slot={undefined}
            exerciseId={id}
            unit={unit}
            timer={timer}
            update={update}
          />
        ))}
        <div className="grid gap-2 sm:max-w-sm">
          <Label>Add an exercise</Label>
          <LibraryPicker
            label="Add exercise"
            placeholder="Choose an exercise"
            options={exercises.filter((e) => e.kind === 'strength')}
            value={pickerValue}
            onChange={(id) => {
              setExtra((e) => [...e, id]);
              setPickerValue(undefined);
            }}
            onCreateCustom={(n) => createCustomExercise(n, 'strength')}
          />
        </div>
        {log && (
          <div className="grid gap-2">
            <Label htmlFor="workout-notes">Notes</Label>
            <Textarea
              id="workout-notes"
              rows={2}
              defaultValue={log.notes ?? ''}
              onBlur={(e) => {
                const notes = e.target.value.trim();
                if (notes !== (log.notes ?? '')) {
                  const next: WorkoutLog = { ...log, updatedAt: new Date().toISOString() };
                  if (notes) {
                    next.notes = notes;
                  } else {
                    delete next.notes;
                  }
                  void saveLog(next);
                }
              }}
            />
          </div>
        )}
        {!timer.endsAt && (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start"
            onClick={() => timer.start()}
          >
            Start rest timer
          </Button>
        )}
      </div>
      <RestTimer timer={timer} />
    </>
  );
}
