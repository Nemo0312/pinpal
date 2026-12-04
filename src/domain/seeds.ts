// Built-in library entries created with a new vault. Users can add custom ones alongside.
import type { BlockType, DayType } from './library';

type Category = BlockType['category'];

const BUILT_IN_BLOCK_TYPES: ReadonlyArray<[name: string, category: Category]> = [
  ['Wake', 'wake'],
  ['Fasted cardio', 'cardio'],
  ['Breakfast', 'meal'],
  ['Meal', 'meal'],
  ['Lunch', 'meal'],
  ['Dinner', 'meal'],
  ['Shake', 'shake'],
  ['Pre-workout', 'shake'],
  ['Post-workout', 'shake'],
  ['Gym', 'gym'],
  ['Injection', 'injection'],
  ['Supplements', 'supplements'],
  ['Bed', 'bed'],
];

const BUILT_IN_DAY_TYPES: ReadonlyArray<[name: string, color: string]> = [
  ['Training day', '#2563eb'],
  ['Rest day', '#16a34a'],
];

export function builtInBlockTypes(now: string, newId: () => string): BlockType[] {
  return BUILT_IN_BLOCK_TYPES.map(([name, category]) => ({
    id: newId(),
    name,
    category,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}

export function builtInDayTypes(now: string, newId: () => string): DayType[] {
  return BUILT_IN_DAY_TYPES.map(([name, color]) => ({
    id: newId(),
    name,
    color,
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}
