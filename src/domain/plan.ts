// What the user intends to do: plan blocks, planned days and dosing regimens.
import { z } from 'zod';
import {
  foodPortionSchema,
  idSchema,
  isoDateSchema,
  nameSchema,
  notesSchema,
  quantitySchema,
  timeOfDaySchema,
  timestampsShape,
} from './common';

export const MAX_PLAN_WEEKS = 104;

/** Weekday as a string key, "0" = Sunday ... "6" = Saturday. */
export const weekdayKeySchema = z.enum(['0', '1', '2', '3', '4', '5', '6']);

/** A planning period whose length the user chooses (e.g. 4, 8, 12 weeks or custom). */
export const planBlockSchema = z
  .object({
    id: idSchema,
    name: nameSchema,
    startDate: isoDateSchema,
    lengthWeeks: z.int().min(1).max(MAX_PLAN_WEEKS),
    /** Default day type for each weekday; individual dates can be overridden by a PlannedDay. */
    weekPattern: z.partialRecord(weekdayKeySchema, idSchema).optional(),
    /** Default workout template for each weekday; overridable per date. */
    workoutPattern: z.partialRecord(weekdayKeySchema, idSchema).optional(),
    /** Set when the block is ended before its planned length. */
    endedOn: isoDateSchema.optional(),
    notes: notesSchema,
    ...timestampsShape,
  })
  .refine((b) => b.endedOn === undefined || b.endedOn >= b.startDate, {
    message: 'A block cannot end before it starts',
    path: ['endedOn'],
  });
export type PlanBlock = z.infer<typeof planBlockSchema>;

export const plannedMealSchema = z.object({
  /** Time block (from the day type's schedule template) the meal belongs to. */
  timeBlockId: idSchema,
  /** The meal for this date instead of the block's usual one. */
  mealTemplateId: idSchema,
  /** Replaces the template's foods for this day only, e.g. a different fruit. */
  overrides: z.array(foodPortionSchema).min(1).optional(),
});

/**
 * Per-date overrides of the plan block's weekly patterns. Each field left out falls back to
 * the pattern; `noWorkout` forces a day without a workout even if the pattern has one.
 */
export const plannedDaySchema = z.object({
  id: idSchema,
  planBlockId: idSchema,
  date: isoDateSchema,
  dayTypeId: idSchema.optional(),
  workoutTemplateId: idSchema.optional(),
  noWorkout: z.literal(true).optional(),
  meals: z.array(plannedMealSchema),
  notes: notesSchema,
  ...timestampsShape,
});
export type PlannedDay = z.infer<typeof plannedDaySchema>;

// --- Regimens ---------------------------------------------------------------

export const frequencySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily') }),
  /** Alternate days counted from the anchor date. */
  z.object({ type: z.literal('everyOtherDay'), anchorDate: isoDateSchema }),
  /** Every n days counted from the anchor date, e.g. every 3 days. */
  z.object({
    type: z.literal('everyNDays'),
    n: z.int().min(2).max(90),
    anchorDate: isoDateSchema,
  }),
  /** Only on days of these types, e.g. training days only. */
  z.object({ type: z.literal('dayTypes'), dayTypeIds: z.array(idSchema).min(1) }),
  /** Fixed weekdays, 0 = Sunday ... 6 = Saturday. */
  z.object({
    type: z.literal('weekdays'),
    days: z.array(z.int().min(0).max(6)).min(1),
  }),
  /** Logged ad hoc; never scheduled. */
  z.object({ type: z.literal('asNeeded') }),
]);
export type Frequency = z.infer<typeof frequencySchema>;

/**
 * When in the day one dose is taken: with a time block (e.g. "Breakfast"), at a clock time,
 * or both (the time wins). Neither means "any time that day".
 */
export const doseSlotSchema = z.object({
  blockTypeId: idSchema.optional(),
  time: timeOfDaySchema.optional(),
});
export type DoseSlot = z.infer<typeof doseSlotSchema>;

export const MAX_DOSES_PER_DAY = 12;

/**
 * A dose of an item on a frequency, as entered by the user.
 * The app never suggests or changes doses; it only schedules and logs them.
 */
export const regimenSchema = z
  .object({
    id: idSchema,
    itemId: idSchema,
    /** Amount per dose. */
    dose: quantitySchema,
    /** Which days. */
    frequency: frequencySchema,
    /** When on those days; one entry per dose, so two entries means twice a day. */
    slots: z.array(doseSlotSchema).min(1).max(MAX_DOSES_PER_DAY),
    startDate: isoDateSchema,
    endDate: isoDateSchema.optional(),
    notes: notesSchema,
    ...timestampsShape,
  })
  .refine((r) => r.endDate === undefined || r.endDate >= r.startDate, {
    message: 'A regimen cannot end before it starts',
    path: ['endDate'],
  });
export type Regimen = z.infer<typeof regimenSchema>;
