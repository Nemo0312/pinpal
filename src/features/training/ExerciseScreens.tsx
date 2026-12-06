import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link, Navigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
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
  exerciseSchema,
  exerciseSessions,
  formatNumber,
  personalRecords,
  summarizeSets,
  topSetSeries,
  type Exercise,
  type SetRecord,
} from '@/domain';
import { TrendChart } from '@/features/progress/TrendChart';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';
import { useCollection, useRecord } from '@/store/hooks';

function ExerciseDialog({
  exercise,
  trigger,
}: {
  exercise?: Exercise;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Exercise['kind']>('strength');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [equipment, setEquipment] = useState('');
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const parsed = exerciseSchema.safeParse({
      id: exercise?.id ?? crypto.randomUUID(),
      name: name.trim(),
      kind,
      isCustom: exercise?.isCustom ?? true,
      ...(muscleGroup.trim() ? { muscleGroup: muscleGroup.trim() } : {}),
      ...(equipment.trim() ? { equipment: equipment.trim() } : {}),
      ...(exercise?.archivedAt ? { archivedAt: exercise.archivedAt } : {}),
      createdAt: exercise?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('exercises', parsed.data);
      toast.success(exercise ? 'Saved' : `Added ${parsed.data.name}`);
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
          setName(exercise?.name ?? '');
          setKind(exercise?.kind ?? 'strength');
          setMuscleGroup(exercise?.muscleGroup ?? '');
          setEquipment(exercise?.equipment ?? '');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{exercise ? `Edit ${exercise.name}` : 'New exercise'}</DialogTitle>
            <DialogDescription>Custom exercises work like the built-in ones.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="exercise-name">Name</Label>
            <Input id="exercise-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="exercise-kind">Kind</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as Exercise['kind'])}>
              <SelectTrigger id="exercise-kind" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="strength">Strength</SelectItem>
                <SelectItem value="cardio">Cardio</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="exercise-muscle">Muscle group</Label>
              <Input
                id="exercise-muscle"
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="exercise-equipment">Equipment</Label>
              <Input
                id="exercise-equipment"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim()}>
              {exercise ? 'Save' : 'Add exercise'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExerciseLibraryScreen(): React.JSX.Element {
  const exercises = useCollection('exercises');
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, Exercise[]>();
    for (const e of exercises
      .filter((e) => !e.archivedAt && e.name.toLowerCase().includes(q))
      .toSorted((a, b) => a.name.localeCompare(b.name))) {
      const key = e.muscleGroup ?? 'Other';
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return [...map.entries()].toSorted(([a], [b]) => a.localeCompare(b));
  }, [exercises, query]);

  return (
    <>
      <PageHeader
        title="Exercises"
        backTo="/training"
        actions={<ExerciseDialog trigger={<Button>New exercise</Button>} />}
      />
      <Input
        aria-label="Search exercises"
        placeholder="Search"
        className="mb-4"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="grid gap-5">
        {groups.map(([group, list]) => (
          <section key={group} aria-label={group} className="grid gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{group}</h2>
            <ul className="divide-y rounded-xl border">
              {list.map((e) => (
                <li key={e.id}>
                  <Link
                    to={`/training/exercises/${e.id}`}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-accent"
                  >
                    <span className="flex-1">{e.name}</span>
                    {e.equipment && <span className="text-muted-foreground">{e.equipment}</span>}
                    {e.isCustom && <Badge variant="secondary">Custom</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {groups.length === 0 && <p className="text-sm text-muted-foreground">No matches.</p>}
      </div>
    </>
  );
}

function RecordTile({
  label,
  record,
  unit,
}: {
  label: string;
  record: (SetRecord & { volume?: number }) | undefined;
  unit: string;
}): React.JSX.Element {
  return (
    <div className="rounded-xl border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {record ? (
        <>
          <p className="font-semibold tabular-nums">
            {record.volume !== undefined
              ? `${formatNumber(record.volume, 0)} ${unit}`
              : record.load !== undefined
                ? `${record.reps} × ${formatNumber(record.load, 1)} ${unit}`
                : `${record.reps} reps`}
          </p>
          <p className="text-xs text-muted-foreground">
            {format(parseISO(record.date), 'd MMM yyyy')}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">None yet</p>
      )}
    </div>
  );
}

export function ExerciseScreen(): React.JSX.Element {
  const { exerciseId } = useParams();
  const exercise = useRecord('exercises', exerciseId);
  const logs = useCollection('workoutLogs');
  const unit = useAppStore((s) => selectSettings(s).massUnit);
  const sessions = useMemo(
    () => (exerciseId ? exerciseSessions(logs, exerciseId) : []),
    [logs, exerciseId],
  );

  if (!exercise) {
    return <Navigate to="/training/exercises" replace />;
  }
  const records = personalRecords(sessions, unit);
  const series = topSetSeries(sessions, unit);

  async function setArchived(archived: boolean): Promise<void> {
    const now = new Date().toISOString();
    const next: Exercise = { ...exercise!, updatedAt: now };
    if (archived) {
      next.archivedAt = now;
    } else {
      delete next.archivedAt;
    }
    try {
      await appStore.getState().save('exercises', next);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title={exercise.name}
        description={[exercise.muscleGroup, exercise.equipment].filter(Boolean).join(' · ')}
        backTo="/training/exercises"
        actions={
          exercise.isCustom ? (
            <ExerciseDialog
              exercise={exercise}
              trigger={
                <Button variant="outline" size="sm">
                  Edit
                </Button>
              }
            />
          ) : undefined
        }
      />
      <div className="grid gap-8">
        {exercise.kind === 'strength' && (
          <section aria-labelledby="records-heading" className="grid gap-3">
            <h2 id="records-heading" className="font-medium">
              Best sets
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <RecordTile label="Heaviest" record={records.heaviest} unit={unit} />
              <RecordTile label="Most reps" record={records.mostReps} unit={unit} />
              <RecordTile label="Most volume in a set" record={records.bestSetVolume} unit={unit} />
            </div>
            {series.length >= 2 && (
              <TrendChart
                label={`Heaviest set of ${exercise.name}`}
                unit={unit}
                points={series}
                pointLabel="Sessions"
              />
            )}
          </section>
        )}
        <section aria-labelledby="sessions-heading" className="grid gap-3">
          <h2 id="sessions-heading" className="font-medium">
            History
          </h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not logged yet.</p>
          ) : (
            <ul className="divide-y rounded-xl border text-sm">
              {sessions.map((s) => (
                <li key={s.logId}>
                  <Link
                    to={`/training/log/${s.date}`}
                    className="flex gap-3 px-4 py-2.5 hover:bg-accent"
                  >
                    <span className="w-28 shrink-0 text-muted-foreground">
                      {format(parseISO(s.date), 'd MMM yyyy')}
                    </span>
                    <span>{summarizeSets(s.sets, unit)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {exercise.isCustom && (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start"
            onClick={() => void setArchived(!exercise.archivedAt)}
          >
            {exercise.archivedAt ? 'Restore exercise' : 'Archive exercise'}
          </Button>
        )}
      </div>
    </>
  );
}
