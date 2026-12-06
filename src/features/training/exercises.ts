import type { Exercise } from '@/domain';
import { appStore } from '@/store';

export async function createCustomExercise(
  name: string,
  kind: Exercise['kind'],
): Promise<Exercise> {
  const now = new Date().toISOString();
  return appStore.getState().save('exercises', {
    id: crypto.randomUUID(),
    name,
    kind,
    isCustom: true,
    createdAt: now,
    updatedAt: now,
  });
}
