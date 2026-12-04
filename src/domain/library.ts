// Reusable catalogues the user picks from when building plans. All support custom entries.
import { z } from 'zod';
import {
  foodPortionSchema,
  idSchema,
  libraryEntryShape,
  macrosSchema,
  notesSchema,
  timeOfDaySchema,
  unitSchema,
  type TrackingValue,
} from './common';

// --- Exercises -------------------------------------------------------------

export const exerciseSchema = z.object({
  ...libraryEntryShape,
  kind: z.enum(['strength', 'cardio']),
  muscleGroup: z.string().trim().max(60).optional(),
  equipment: z.string().trim().max(60).optional(),
  notes: notesSchema,
});
export type Exercise = z.infer<typeof exerciseSchema>;

// --- Foods -----------------------------------------------------------------

/** What state the per-100g macros describe. */
export const foodBasisSchema = z.enum(['raw', 'cooked', 'dry', 'asPackaged', 'edible']);

export const foodSchema = z.object({
  ...libraryEntryShape,
  /** Grouping in the food list, e.g. "Proteins" or "Fruit". */
  category: z.string().trim().max(40).optional(),
  basis: foodBasisSchema,
  /** Macros per 100 g of the food in its basis state. kcal falls back to 4/4/9 when absent. */
  per100g: macrosSchema,
  /** The source values were thin or conflicting; show them as estimates. */
  isEstimate: z.boolean().optional(),
  /** Cooked weight ÷ raw (or dry) weight, e.g. 0.75 for chicken, ~3 for dry rice. */
  cookedYield: z.number().finite().positive().max(10).optional(),
  /** Multiplier on the buy amount for peel, core or shrinkage, e.g. 1.25 for oranges. */
  buyExtraFactor: z.number().finite().min(1).max(10).optional(),
  /** How many days a cooked portion keeps in the fridge, for prep-session planning. */
  fridgeLifeDays: z.int().min(0).max(30).optional(),
  /** Kept in stock (powders, oils, oats): listed as "check stock" rather than "buy". */
  pantry: z.boolean().optional(),
  notes: notesSchema,
});
export type Food = z.infer<typeof foodSchema>;

// --- Compounds, medications, supplements ----------------------------------

export const itemKindSchema = z.enum(['compound', 'medication', 'supplement']);
export const itemRouteSchema = z.enum(['injection', 'oral', 'topical', 'other']);

/** Strength of one unit of the item, e.g. 200 mg per mL, or 500 mg per capsule. */
export const itemStrengthSchema = z.object({
  value: z.number().finite().positive(),
  unit: unitSchema,
  per: z.enum(['mL', 'capsule', 'tablet', 'scoop', 'serving', 'drop', 'g']),
});

export const itemSchema = z
  .object({
    ...libraryEntryShape,
    kind: itemKindSchema,
    route: itemRouteSchema,
    strength: itemStrengthSchema.optional(),
    /** Opt-in level estimate parameters, entered by hand or copied from the reference list. */
    estimate: z
      .object({
        halfLifeDays: z.number().finite().positive().max(365),
        /** Time to peak after a dose; enables the absorption phase. */
        tmaxDays: z.number().finite().positive().max(120).optional(),
        /** Fraction of a dose that reaches circulation, 0–1. */
        bioavailability: z.number().finite().positive().max(1).optional(),
        /** The reference entry the values were copied from, if any. */
        referenceId: z.string().max(120).optional(),
      })
      .optional(),
    notes: notesSchema,
  })
  .refine((item) => item.route !== 'injection' || !item.strength || item.strength.per === 'mL', {
    message: 'Injectable strength must be expressed per mL',
    path: ['strength', 'per'],
  });
export type Item = z.infer<typeof itemSchema>;

// --- Time blocks and day types --------------------------------------------

export const blockCategorySchema = z.enum([
  'wake',
  'cardio',
  'meal',
  'shake',
  'gym',
  'injection',
  'supplements',
  'bed',
  'other',
]);

export const blockTypeSchema = z.object({
  ...libraryEntryShape,
  category: blockCategorySchema,
});
export type BlockType = z.infer<typeof blockTypeSchema>;

export const eatingWindowSchema = z
  .object({ start: timeOfDaySchema, end: timeOfDaySchema })
  .refine((w) => w.start < w.end, { message: 'Eating window must end after it starts' });

/** e.g. "Training day" or "Rest day", each with its own macro targets. */
export const dayTypeSchema = z.object({
  ...libraryEntryShape,
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  macroTargets: macrosSchema.optional(),
  eatingWindow: eatingWindowSchema.optional(),
});
export type DayType = z.infer<typeof dayTypeSchema>;

// --- Labs ------------------------------------------------------------------

export const biomarkerSchema = z
  .object({
    ...libraryEntryShape,
    unit: unitSchema,
    refRangeMin: z.number().finite().optional(),
    refRangeMax: z.number().finite().optional(),
  })
  .refine(
    (b) =>
      b.refRangeMin === undefined || b.refRangeMax === undefined || b.refRangeMin <= b.refRangeMax,
    { message: 'Reference range minimum must not exceed maximum', path: ['refRangeMin'] },
  );
export type Biomarker = z.infer<typeof biomarkerSchema>;

// --- User-defined tracking fields -----------------------------------------

const trackingFieldBase = {
  ...libraryEntryShape,
  /** Where the field appears: weekly check-ins or the daily log. */
  scope: z.enum(['checkIn', 'daily']),
};

export const trackingFieldSchema = z.discriminatedUnion('valueType', [
  z.object({
    ...trackingFieldBase,
    valueType: z.literal('number'),
    unit: unitSchema.optional(),
  }),
  z
    .object({
      ...trackingFieldBase,
      valueType: z.literal('scale'),
      min: z.int(),
      max: z.int(),
    })
    .refine((f) => f.min < f.max, {
      message: 'Scale minimum must be below maximum',
      path: ['min'],
    }),
  z.object({ ...trackingFieldBase, valueType: z.literal('boolean') }),
  z.object({ ...trackingFieldBase, valueType: z.literal('text') }),
]);
export type TrackingField = z.infer<typeof trackingFieldSchema>;

/** Checks a stored value against its field definition. */
export function isValidTrackingValue(field: TrackingField, value: TrackingValue): boolean {
  switch (field.valueType) {
    case 'number':
      return typeof value === 'number';
    case 'scale':
      return (
        Number.isInteger(value) && (value as number) >= field.min && (value as number) <= field.max
      );
    case 'boolean':
      return typeof value === 'boolean';
    case 'text':
      return typeof value === 'string';
  }
}

// --- Templates built by the user from the libraries -----------------------

export const mealTemplateSchema = z.object({
  ...libraryEntryShape,
  items: z.array(foodPortionSchema).min(1),
  notes: notesSchema,
});
export type MealTemplate = z.infer<typeof mealTemplateSchema>;

const repRangeSchema = z
  .object({ min: z.int().positive(), max: z.int().positive() })
  .refine((r) => r.min <= r.max, { message: 'Rep range minimum must not exceed maximum' });

export const workoutSlotSchema = z.object({
  id: idSchema,
  /** First is the default; the rest are accepted alternatives ("flat or incline press"). */
  exerciseIds: z.array(idSchema).min(1),
  targetSets: z.int().positive().max(20).optional(),
  targetReps: repRangeSchema.optional(),
  notes: notesSchema,
});

export const workoutTemplateSchema = z.object({
  ...libraryEntryShape,
  /** Short label for the day's emphasis, e.g. "chest focus". */
  focus: z.string().trim().max(60).optional(),
  slots: z.array(workoutSlotSchema).min(1),
});
export type WorkoutTemplate = z.infer<typeof workoutTemplateSchema>;

export const timeBlockSchema = z
  .object({
    id: idSchema,
    blockTypeId: idSchema,
    start: timeOfDaySchema,
    end: timeOfDaySchema.optional(),
    label: z.string().trim().max(80).optional(),
    /** The meal usually eaten in this block; a date can swap it via its planned day. */
    mealTemplateId: idSchema.optional(),
  })
  .refine((b) => b.end === undefined || b.start < b.end, {
    message: 'Block must end after it starts',
    path: ['end'],
  });

/** The day's time blocks for one day type, e.g. the training-day timeline. */
export const scheduleTemplateSchema = z.object({
  ...libraryEntryShape,
  dayTypeId: idSchema,
  blocks: z.array(timeBlockSchema).min(1),
});
export type ScheduleTemplate = z.infer<typeof scheduleTemplateSchema>;
