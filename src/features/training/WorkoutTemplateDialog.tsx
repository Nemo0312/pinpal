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
import { workoutTemplateSchema, type WorkoutTemplate } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { createCustomExercise } from './exercises';

interface SlotDraft {
  id: string;
  exerciseIds: string[];
  sets: string;
  repsMin: string;
  repsMax: string;
  notes: string;
}

function slotFrom(slot?: WorkoutTemplate['slots'][number]): SlotDraft {
  return {
    id: slot?.id ?? crypto.randomUUID(),
    exerciseIds: slot?.exerciseIds ?? [],
    sets: slot?.targetSets ? String(slot.targetSets) : '3',
    repsMin: slot?.targetReps ? String(slot.targetReps.min) : '8',
    repsMax: slot?.targetReps ? String(slot.targetReps.max) : '12',
    notes: slot?.notes ?? '',
  };
}

function buildTemplate(
  name: string,
  focus: string,
  slots: SlotDraft[],
  existing?: WorkoutTemplate,
): unknown {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? crypto.randomUUID(),
    name: name.trim(),
    isCustom: true,
    ...(focus.trim() ? { focus: focus.trim() } : {}),
    slots: slots.map((s) => ({
      id: s.id,
      exerciseIds: s.exerciseIds,
      ...(s.sets ? { targetSets: Number(s.sets) } : {}),
      ...(s.repsMin && s.repsMax
        ? { targetReps: { min: Number(s.repsMin), max: Number(s.repsMax) } }
        : {}),
      ...(s.notes.trim() ? { notes: s.notes.trim() } : {}),
    })),
    ...(existing?.archivedAt ? { archivedAt: existing.archivedAt } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function WorkoutTemplateDialog({
  template,
  trigger,
}: {
  template?: WorkoutTemplate;
  trigger: React.ReactNode;
}): React.JSX.Element {
  const exercises = useCollection('exercises').filter((e) => e.kind === 'strength');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [focus, setFocus] = useState('');
  const [slots, setSlots] = useState<SlotDraft[]>([]);
  const [error, setError] = useState<string>();

  function reset(): void {
    setName(template?.name ?? '');
    setFocus(template?.focus ?? '');
    setSlots(template ? template.slots.map(slotFrom) : [slotFrom()]);
    setError(undefined);
  }

  const updateSlot = (index: number, patch: Partial<SlotDraft>): void =>
    setSlots((all) => all.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  function move(index: number, by: -1 | 1): void {
    setSlots((all) => {
      const next = [...all];
      const [slot] = next.splice(index, 1);
      next.splice(index + by, 0, slot!);
      return next;
    });
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const usable = slots.filter((s) => s.exerciseIds.length > 0);
    const parsed = workoutTemplateSchema.safeParse(buildTemplate(name, focus, usable, template));
    if (!parsed.success) {
      setError(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('workoutTemplates', parsed.data);
      toast.success(template ? 'Workout saved' : `Added ${parsed.data.name}`);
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
          reset();
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>{template ? `Edit ${template.name}` : 'New workout'}</DialogTitle>
            <DialogDescription>
              A list of exercise slots. Each slot can have alternatives, like “flat or incline
              press”.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="workout-name">Name</Label>
              <Input
                id="workout-name"
                placeholder="e.g. Push"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="workout-focus">Focus (optional)</Label>
              <Input
                id="workout-focus"
                placeholder="e.g. chest focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
              />
            </div>
          </div>
          <ol className="grid gap-3">
            {slots.map((slot, index) => (
              <li key={slot.id} className="grid gap-2 rounded-lg border p-3">
                <div className="flex items-center gap-1">
                  <span className="flex-1 text-sm font-medium">
                    Exercise {index + 1}
                    {template && (
                      <CoachNoteBubble
                        readOnly
                        className="ml-2"
                        targets={[{ type: 'workoutSlot', workoutId: template.id, slotId: slot.id }]}
                      />
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    Up
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={index === slots.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    Down
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSlots((all) => all.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </div>
                {[...slot.exerciseIds, undefined].map((exerciseId, alt) => (
                  <div key={exerciseId ?? 'new'} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <LibraryPicker
                        label={
                          alt === 0
                            ? `Exercise ${index + 1}`
                            : `Alternative ${alt} for exercise ${index + 1}`
                        }
                        placeholder={
                          alt === 0 ? 'Choose exercise' : 'Add an alternative (optional)'
                        }
                        options={exercises}
                        value={exerciseId}
                        onChange={(id) => {
                          const ids = [...slot.exerciseIds];
                          if (exerciseId === undefined) {
                            ids.push(id);
                          } else {
                            ids[alt] = id;
                          }
                          updateSlot(index, { exerciseIds: [...new Set(ids)] });
                        }}
                        onCreateCustom={(n) => createCustomExercise(n, 'strength')}
                      />
                    </div>
                    {exerciseId !== undefined && alt > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateSlot(index, {
                            exerciseIds: slot.exerciseIds.filter((id) => id !== exerciseId),
                          })
                        }
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Input
                    aria-label={`Target sets for exercise ${index + 1}`}
                    type="number"
                    min={1}
                    max={20}
                    className="w-16"
                    value={slot.sets}
                    onChange={(e) => updateSlot(index, { sets: e.target.value })}
                  />
                  <span className="text-muted-foreground">sets of</span>
                  <Input
                    aria-label={`Minimum reps for exercise ${index + 1}`}
                    type="number"
                    min={1}
                    className="w-16"
                    value={slot.repsMin}
                    onChange={(e) => updateSlot(index, { repsMin: e.target.value })}
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    aria-label={`Maximum reps for exercise ${index + 1}`}
                    type="number"
                    min={1}
                    className="w-16"
                    value={slot.repsMax}
                    onChange={(e) => updateSlot(index, { repsMax: e.target.value })}
                  />
                  <span className="text-muted-foreground">reps</span>
                </div>
              </li>
            ))}
          </ol>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-self-start"
            onClick={() => setSlots((all) => [...all, slotFrom()])}
          >
            Add exercise
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!name.trim()}>
              {template ? 'Save workout' : 'Add workout'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
