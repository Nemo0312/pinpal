// Every persisted collection and the schema its records must satisfy.
import type { z } from 'zod';
import {
  biomarkerResultSchema,
  biomarkerSchema,
  blockTypeSchema,
  cardioLogSchema,
  checkInSchema,
  coachReviewSchema,
  dailyLogSchema,
  dayTypeSchema,
  draftSchema,
  doseLogSchema,
  exerciseSchema,
  foodSchema,
  itemSchema,
  labEventSchema,
  mealLogSchema,
  mealTemplateSchema,
  photoSchema,
  planBlockSchema,
  plannedDaySchema,
  regimenSchema,
  scheduleTemplateSchema,
  settingsSchema,
  shoppingListSchema,
  stockSchema,
  trackingFieldSchema,
  weekNoteSchema,
  workoutLogSchema,
  workoutTemplateSchema,
} from '@/domain';

export const COLLECTIONS = {
  settings: settingsSchema,
  // Libraries
  exercises: exerciseSchema,
  foods: foodSchema,
  items: itemSchema,
  blockTypes: blockTypeSchema,
  dayTypes: dayTypeSchema,
  biomarkers: biomarkerSchema,
  trackingFields: trackingFieldSchema,
  mealTemplates: mealTemplateSchema,
  workoutTemplates: workoutTemplateSchema,
  scheduleTemplates: scheduleTemplateSchema,
  // Plans
  planBlocks: planBlockSchema,
  plannedDays: plannedDaySchema,
  regimens: regimenSchema,
  // Logs
  doseLogs: doseLogSchema,
  stocks: stockSchema,
  workoutLogs: workoutLogSchema,
  cardioLogs: cardioLogSchema,
  mealLogs: mealLogSchema,
  checkIns: checkInSchema,
  photos: photoSchema,
  labEvents: labEventSchema,
  biomarkerResults: biomarkerResultSchema,
  dailyLogs: dailyLogSchema,
  shoppingLists: shoppingListSchema,
  weekNotes: weekNoteSchema,
  coachReviews: coachReviewSchema,
  drafts: draftSchema,
} as const;

export type CollectionName = keyof typeof COLLECTIONS;
export type RecordOf<C extends CollectionName> = z.infer<(typeof COLLECTIONS)[C]>;

/** Decrypted data, keyed by record id within each collection. */
export type CollectionData = { [C in CollectionName]: Record<string, RecordOf<C>> };

/** Logs that can only be added to: corrections are new records, never edits or deletes. */
export const APPEND_ONLY: ReadonlySet<CollectionName> = new Set<CollectionName>(['doseLogs']);

export const COLLECTION_NAMES = Object.keys(COLLECTIONS) as CollectionName[];

export function isCollectionName(name: string): name is CollectionName {
  return Object.hasOwn(COLLECTIONS, name);
}

export function emptyCollectionData(): CollectionData {
  return Object.fromEntries(COLLECTION_NAMES.map((name) => [name, {}])) as CollectionData;
}
