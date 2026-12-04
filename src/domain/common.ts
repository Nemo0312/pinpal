// Shared building blocks for every domain schema.
import { z } from 'zod';

export const idSchema = z.uuid();
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
export const isoDateSchema = z.iso.date();
export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected a 24h time as HH:MM');

export const nameSchema = z.string().trim().min(1).max(120);
export const notesSchema = z.string().trim().max(5000).optional();

export const createdAtShape = { createdAt: isoDateTimeSchema };
export const timestampsShape = { createdAt: isoDateTimeSchema, updatedAt: isoDateTimeSchema };

/**
 * Every built-in list (exercises, foods, items, block types, ...) can be extended by the user.
 * Custom entries share this shape so they behave exactly like built-in ones.
 */
export const libraryEntryShape = {
  id: idSchema,
  name: nameSchema,
  isCustom: z.boolean(),
  archivedAt: isoDateTimeSchema.optional(),
  ...timestampsShape,
};

export const massUnitSchema = z.enum(['kg', 'lb']);
export type MassUnit = z.infer<typeof massUnitSchema>;

export const unitSchema = z.string().trim().min(1).max(20);

/** A positive amount with an explicit unit, e.g. 57.1 mg or 2 IU. */
export const quantitySchema = z.object({
  value: z.number().finite().positive(),
  unit: unitSchema,
});
export type Quantity = z.infer<typeof quantitySchema>;

export const massSchema = z.object({
  value: z.number().finite().nonnegative(),
  unit: massUnitSchema,
});
export type Mass = z.infer<typeof massSchema>;

const gramsSchema = z.number().finite().nonnegative();

export const macrosSchema = z.object({
  protein: gramsSchema,
  carbs: gramsSchema,
  fat: gramsSchema,
  kcal: z.number().finite().nonnegative().optional(),
});
export type Macros = z.infer<typeof macrosSchema>;

/** A food amount inside a meal, in grams of the food's stated basis (raw, cooked, dry...). */
export const foodPortionSchema = z.object({
  foodId: idSchema,
  grams: z.number().finite().positive(),
});
export type FoodPortion = z.infer<typeof foodPortionSchema>;

/** Value stored for a user-defined tracking field. */
export const trackingValueSchema = z.union([
  z.number().finite(),
  z.boolean(),
  z.string().max(1000),
]);
export type TrackingValue = z.infer<typeof trackingValueSchema>;

/** Values for custom tracking fields, keyed by TrackingField id. */
export const customValuesSchema = z.record(idSchema, trackingValueSchema);
