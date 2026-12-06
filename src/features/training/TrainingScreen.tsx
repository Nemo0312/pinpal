import { useMemo } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { workoutFor } from '@/domain';
import { useToday } from '@/lib/useToday';
import { useCollection } from '@/store/hooks';
import { CoachNoteBubble } from '@/features/coach/CoachNoteBubble';
import { CardioSection } from './CardioSection';
import { useWorkoutName } from './useWorkoutName';
import { WeekPlanner } from './WeekPlanner';
import { WorkoutTemplateDialog } from './WorkoutTemplateDialog';

export function TrainingScreen(): React.JSX.Element {
  const today = useToday();
  const templates = useCollection('workoutTemplates');
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const exercises = useCollection('exercises');
  const workoutName = useWorkoutName();
  const todays = workoutFor(today, planBlocks, plannedDays);
  const active = useMemo(
    () => templates.filter((t) => !t.archivedAt).toSorted((a, b) => a.name.localeCompare(b.name)),
    [templates],
  );
  const exerciseName = (id: string): string => exercises.find((e) => e.id === id)?.name ?? '?';

  return (
    <>
      <PageHeader
        title="Training"
        actions={
          <Button asChild variant="outline">
            <Link to="/training/exercises">Exercises</Link>
          </Button>
        }
      />
      <div className="grid gap-8">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Today</p>
            <p className="font-medium">{todays ? workoutName(todays) : 'No workout planned'}</p>
          </div>
          <Button asChild>
            <Link to="/training/log/today">{todays ? 'Log workout' : 'Log a workout anyway'}</Link>
          </Button>
        </div>

        <WeekPlanner />

        <section aria-labelledby="workouts-heading" className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 id="workouts-heading" className="font-medium">
              Workouts
            </h2>
            <WorkoutTemplateDialog
              trigger={
                <Button variant="outline" size="sm">
                  New workout
                </Button>
              }
            />
          </div>
          {active.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No workouts yet. Make one for each day of your split, like Push, Pull and Legs.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {active.map((t) => (
                <li key={t.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {t.name}
                      {t.focus && (
                        <span className="font-normal text-muted-foreground"> · {t.focus}</span>
                      )}
                      <CoachNoteBubble
                        className="ml-2 align-middle"
                        targets={t.slots.map((s) => ({
                          type: 'workoutSlot' as const,
                          workoutId: t.id,
                          slotId: s.id,
                        }))}
                      />
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t.slots.map((s) => s.exerciseIds.map(exerciseName).join(' or ')).join(', ')}
                    </p>
                  </div>
                  <WorkoutTemplateDialog
                    template={t}
                    trigger={
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <CardioSection />
      </div>
    </>
  );
}
