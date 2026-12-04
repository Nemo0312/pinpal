// What the user intends to do: plan blocks, planned days and dosing regimens.
import { z } from 'zod';
import {
  foodPortionSchema,
  idSchema,
  isoDateSchema,
  nameSchema,
  notesSchema,
  quantitySchema,
  timestampsShape,
} from './common';

export const MAX_PLAN_WEEKS = 104;

/** A planning period whose length the user chooses (e.g. 4, 8, 12 weeks or custom). */
export const planBlockSchema = z
  .object({
    id: idSchema,
    name: nameSchema,
    startDate: isoDateSchema,
    lengthWeeks: z.int().min(1).max(MAX_PLAN_WEEKS),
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
  mealTemplateId: idSchema,
  /** Replaces the template's foods for this day only, e.g. a different fruit. */
  overrides: z.array(foodPortionSchema).min(1).optional(),
});

export const plannedDaySchema = z.object({
  id: idSchema,
  planBlockId: idSchema,
  date: isoDateSchema,
  dayTypeId: idSchema,
  workoutTemplateId: idSchema.optional(),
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
  /** Only on days of these types, e.g. training days only. */
  z.object({ type: z.literal('dayTypes'), dayTypeIds: z.array(idSchema).min(1) }),
  /** Fixed weekdays, 0 = Sunday ... 6 = Saturday. */
  z.object({
    type: z.literal('weekdays'),
    days: z.array(z.int().min(0).max(6)).min(1),
  }),
  /** Split doses through the day, e.g. vitamin C twice daily. */
  z.object({ type: z.literal('timesPerDay'), count: z.int().min(2).max(12) }),
  z.object({ type: z.literal('asNeeded') }),
  /** RFC 5545 recurrence rule for anything the presets can't express. */
  z.object({ type: z.literal('custom'), rrule: z.string().trim().min(1).max(500) }),
]);
export type Frequency = z.infer<typeof frequencySchema>;

/**
 * A dose of an item on a frequency, as entered by the user.
 * The app never suggests or changes doses; it only schedules and logs them.
 */
export const regimenSchema = z
  .object({
    id: idSchema,
    itemId: idSchema,
    dose: quantitySchema,
    frequency: frequencySchema,
    /** Block type the dose is shown with on Today, e.g. "Breakfast" or "Injection". */
    anchorBlockTypeId: idSchema.optional(),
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
