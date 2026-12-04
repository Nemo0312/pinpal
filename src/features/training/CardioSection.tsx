import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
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
import { cardioLogSchema, formatNumber } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/useToday';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { createCustomExercise } from './exercises';

const RECENT = 10;

function CardioDialog(): React.JSX.Element {
  const today = useToday();
  const exercises = useCollection('exercises').filter((e) => e.kind === 'cardio');
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [exerciseId, setExerciseId] = useState<string>();
  const [minutes, setMinutes] = useState('');
  const [speed, setSpeed] = useState('');
  const [fasted, setFasted] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const now = new Date().toISOString();
    const parsed = cardioLogSchema.safeParse({
      id: crypto.randomUUID(),
      date,
      ...(exerciseId ? { exerciseId } : {}),
      durationMin: Number(minutes),
      ...(speed.trim() ? { speed: Number(speed) } : {}),
      fasted,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      createdAt: now,
      updatedAt: now,
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('cardioLogs', parsed.data);
      toast.success('Cardio logged');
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
          setDate(today);
          setMinutes('');
          setSpeed('');
          setNotes('');
          setError(undefined);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Log cardio
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Log cardio</DialogTitle>
            <DialogDescription>Walks, runs, rides, anything timed.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label>Activity</Label>
            <LibraryPicker
              label="Activity"
              options={exercises}
              value={exerciseId}
              onChange={setExerciseId}
              onCreateCustom={(n) => createCustomExercise(n, 'cardio')}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="cardio-date">Date</Label>
              <Input
                id="cardio-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cardio-minutes">Minutes</Label>
              <Input
                id="cardio-minutes"
                type="number"
                min={1}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cardio-speed">Speed (optional)</Label>
              <Input
                id="cardio-speed"
                type="number"
                step="any"
                min={0}
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="cardio-fasted"
              checked={fasted}
              onCheckedChange={(c) => setFasted(c === true)}
            />
            <Label htmlFor="cardio-fasted" className="font-normal">
              Fasted
            </Label>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cardio-notes">Notes (optional)</Label>
            <Input id="cardio-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!(Number(minutes) > 0) || !date}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CardioSection(): React.JSX.Element {
  const logs = useCollection('cardioLogs');
  const exercises = useCollection('exercises');
  const recent = useMemo(
    () => logs.toSorted((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT),
    [logs],
  );
  const name = (id?: string): string =>
    (id && exercises.find((e) => e.id === id)?.name) || 'Cardio';

  return (
    <section aria-labelledby="cardio-heading" className="grid gap-3">
      <div className="flex items-center justify-between">
        <h2 id="cardio-heading" className="font-medium">
          Cardio
        </h2>
        <CardioDialog />
      </div>
      {recent.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing logged yet.</p>
      ) : (
        <ul className="divide-y rounded-xl border text-sm">
          {recent.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-20 shrink-0 text-muted-foreground">
                {format(parseISO(c.date), 'd MMM')}
              </span>
              <span className="min-w-0 flex-1">
                {name(c.exerciseId)} · {formatNumber(c.durationMin)} min
                {c.speed !== undefined && ` · speed ${formatNumber(c.speed, 1)}`}
                {c.fasted && ' · fasted'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void appStore
                    .getState()
                    .remove('cardioLogs', c.id)
                    .catch((e: unknown) => toast.error(errorMessage(e)))
                }
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
