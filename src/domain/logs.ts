// What actually happened. "Done vs planned" is derived by comparing these against plans.
import { z } from 'zod';
import {
  createdAtShape,
  customValuesSchema,
  foodPortionSchema,
  idSchema,
  isoDateSchema,
  isoDateTimeSchema,
  massSchema,
  nameSchema,
  notesSchema,
  quantitySchema,
  timestampsShape,
  unitSchema,
} from './common';

/** Links a log to one scheduled dose: the regimen's slot on a given date. */
export const scheduledDoseRefSchema = z.object({
  date: isoDateSchema,
  slot: z.int().min(0),
});

/**
 * Append-only: a mistake is fixed by adding a new entry that points at the
 * original through `correctsLogId` (replacing it, or voiding it), never by editing it.
 */
export const doseLogSchema = z
  .object({
    id: idSchema,
    itemId: idSchema,
    regimenId: idSchema.optional(),
    scheduledFor: scheduledDoseRefSchema.optional(),
    status: z.enum(['taken', 'skipped']),
    takenAt: isoDateTimeSchema,
    dose: quantitySchema,
    /** Injected volume, calculated from dose ÷ strength when the item has one. */
    volumeMl: z.number().finite().positive().optional(),
    site: z.string().trim().max(60).optional(),
    correctsLogId: idSchema.optional(),
    /** A correction that cancels the original entry entirely. */
    voided: z.literal(true).optional(),
    notes: notesSchema,
    ...createdAtShape,
  })
  .refine((log) => !log.voided || log.correctsLogId !== undefined, {
    message: 'Only a correction can void an entry',
    path: ['voided'],
  })
  .refine((log) => log.scheduledFor === undefined || log.regimenId !== undefined, {
    message: 'A scheduled dose must belong to a regimen',
    path: ['scheduledFor'],
  });
export type DoseLog = z.infer<typeof doseLogSchema>;

/** A vial, bottle or tub of an item, used to estimate what's left. */
export const stockSchema = z
  .object({
    id: idSchema,
    itemId: idSchema,
    size: quantitySchema,
    openedOn: isoDateSchema.optional(),
    finishedOn: isoDateSchema.optional(),
    notes: notesSchema,
    ...timestampsShape,
  })
  .refine((s) => !s.openedOn || !s.finishedOn || s.finishedOn >= s.openedOn, {
    message: 'Stock cannot be finished before it was opened',
    path: ['finishedOn'],
  });
export type Stock = z.infer<typeof stockSchema>;

export const setLogSchema = z.object({
  exerciseId: idSchema,
  reps: z.int().min(0).max(1000),
  load: massSchema.optional(),
  rpe: z.number().min(1).max(10).optional(),
  isWarmup: z.boolean().optional(),
});
export type SetLog = z.infer<typeof setLogSchema>;

export const workoutLogSchema = z.object({
  id: idSchema,
  date: isoDateSchema,
  workoutTemplateId: idSchema.optional(),
  sets: z.array(setLogSchema),
  notes: notesSchema,
  ...timestampsShape,
});
export type WorkoutLog = z.infer<typeof workoutLogSchema>;

export const cardioLogSchema = z.object({
  id: idSchema,
  date: isoDateSchema,
  exerciseId: idSchema.optional(),
  durationMin: z.number().finite().positive().max(1440),
  speed: z.number().finite().positive().optional(),
  fasted: z.boolean(),
  notes: notesSchema,
  ...timestampsShape,
});
export type CardioLog = z.infer<typeof cardioLogSchema>;

export const mealLogSchema = z
  .object({
    id: idSchema,
    date: isoDateSchema,
    timeBlockId: idSchema.optional(),
    mealTemplateId: idSchema.optional(),
    status: z.enum(['eaten', 'skipped', 'changed']),
    /** What was actually eaten when it differed from the plan. */
    items: z.array(foodPortionSchema).optional(),
    notes: notesSchema,
    ...timestampsShape,
  })
  .refine(
    (m) => m.status !== 'changed' || (m.items !== undefined && m.items.length > 0) || !!m.notes,
    {
      message: 'A changed meal needs the foods eaten or a note (e.g. "cheat meal")',
      path: ['items'],
    },
  );
export type MealLog = z.infer<typeof mealLogSchema>;

export const checkInSchema = z.object({
  id: idSchema,
  date: isoDateSchema,
  weight: massSchema.optional(),
  bodyFatPct: z.number().min(0).max(100).optional(),
  customValues: customValuesSchema,
  notes: notesSchema,
  ...timestampsShape,
});
export type CheckIn = z.infer<typeof checkInSchema>;

/** Photo metadata; the encrypted image bytes are stored separately under `blobId`. */
export const photoSchema = z.object({
  id: idSchema,
  takenOn: isoDateSchema,
  pose: z.string().trim().max(40).optional(),
  blobId: idSchema,
  /** Small preview for galleries, so browsing doesn't decrypt full-size images. */
  thumbBlobId: idSchema.optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  width: z.int().positive(),
  height: z.int().positive(),
  notes: notesSchema,
  ...createdAtShape,
});
export type Photo = z.infer<typeof photoSchema>;

export const labEventSchema = z.object({
  id: idSchema,
  name: nameSchema,
  date: isoDateSchema,
  notes: notesSchema,
  ...timestampsShape,
});
export type LabEvent = z.infer<typeof labEventSchema>;

/** One biomarker value from a lab. The range is copied from the report, not interpreted. */
export const biomarkerResultSchema = z
  .object({
    id: idSchema,
    labEventId: idSchema,
    biomarkerId: idSchema,
    value: z.number().finite(),
    unit: unitSchema,
    refRangeMin: z.number().finite().optional(),
    refRangeMax: z.number().finite().optional(),
    ...createdAtShape,
  })
  .refine(
    (r) =>
      r.refRangeMin === undefined || r.refRangeMax === undefined || r.refRangeMin <= r.refRangeMax,
    { message: 'Reference range minimum must not exceed maximum', path: ['refRangeMin'] },
  );
export type BiomarkerResult = z.infer<typeof biomarkerResultSchema>;

/** Daily sleep, energy and any custom daily fields. */
export const dailyLogSchema = z.object({
  id: idSchema,
  date: isoDateSchema,
  sleepHours: z.number().min(0).max(24).optional(),
  sleepQuality: z.int().min(1).max(5).optional(),
  energy: z.int().min(1).max(5).optional(),
  customValues: customValuesSchema,
  notes: notesSchema,
  ...timestampsShape,
});
export type DailyLog = z.infer<typeof dailyLogSchema>;

/** A week's shopping list state: what's been ticked off, and any AI-made list kept with it. */
export const shoppingListSchema = z.object({
  /** The week's first date (YYYY-MM-DD) doubles as the id, one list per week. */
  id: isoDateSchema,
  checkedFoodIds: z.array(idSchema),
  aiList: z
    .object({
      model: z.string(),
      createdAt: isoDateTimeSchema,
      sections: z.array(
        z.object({
          title: z.string(),
          items: z.array(
            z.object({ name: z.string(), quantity: z.string(), note: z.string().optional() }),
          ),
        }),
      ),
      notes: z.array(z.string()),
    })
    .optional(),
  ...timestampsShape,
});
export type ShoppingList = z.infer<typeof shoppingListSchema>;

/** Notes for one week: the user's own, plus text kept from an import (old plans, recipes). */
export const weekNoteSchema = z.object({
  /** The week's first date doubles as the id. */
  id: isoDateSchema,
  notes: z.string().max(5000).optional(),
  imported: z.string().max(200_000).optional(),
  ...timestampsShape,
});
export type WeekNote = z.infer<typeof weekNoteSchema>;

/**
 * What was being typed in a form when the app locked or went to the background, so it can be
 * brought back after unlocking. Encrypted like every record; removed once the form is saved
 * or closed.
 */
export const draftSchema = z.object({
  /** The form, e.g. "checkIn:new" or "regimen:<id>". */
  id: z.string().min(1).max(200),
  /** Where the form lives, to offer a way back to it. */
  route: z.string().max(500),
  /** A short name for the form, for the "you have unsaved changes" note. */
  label: z.string().max(120),
  value: z.unknown(),
  savedAt: isoDateTimeSchema,
});
export type Draft = z.infer<typeof draftSchema>;
