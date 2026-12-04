import { useCollection } from '@/store/hooks';

/** Display name for a workout template, including its focus. */
export function useWorkoutName(): (id: string) => string {
  const workouts = useCollection('workoutTemplates');
  return (id) => {
    const w = workouts.find((t) => t.id === id);
    return w ? (w.focus ? `${w.name} (${w.focus})` : w.name) : 'Unknown workout';
  };
}
