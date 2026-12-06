// Coach review: comments and suggested edits from a person the user chose, exchanged as files.
// Suggestions are never applied automatically; the user accepts or rejects each one.
import { z } from 'zod';
import {
  idSchema,
  isoDateSchema,
  isoDateTimeSchema,
  quantitySchema,
  timeOfDaySchema,
  timestampsShape,
  type Quantity,
} from './common';
import type { MealTemplate, ScheduleTemplate, WorkoutTemplate } from './library';
import { mealTemplateSchema, scheduleTemplateSchema, workoutTemplateSchema } from './library';
import { regimenSchema, type Regimen } from './plan';

/** What a comment is about. */
export const reviewTargetSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('general') }),
  z.object({ type: z.literal('day'), date: isoDateSchema }),
  z.object({ type: z.literal('regimen'), id: idSchema }),
  z.object({ type: z.literal('workoutSlot'), workoutId: idSchema, slotId: idSchema }),
  z.object({ type: z.literal('meal'), mealId: idSchema }),
  z.object({ type: z.literal('timeBlock'), templateId: idSchema, blockId: idSchema }),
  z.object({ type: z.literal('checkIn'), id: idSchema }),
  z.object({ type: z.literal('photo'), id: idSchema }),
]);
export type ReviewTarget = z.infer<typeof reviewTargetSchema>;

const slotTargetsSchema = z.object({
  targetSets: z.int().positive().max(20).optional(),
  targetReps: z
    .object({ min: z.int().positive(), max: z.int().positive() })
    .refine((r) => r.min <= r.max, { message: 'Rep range minimum must not exceed maximum' })
    .optional(),
});
export type SlotTargets = z.infer<typeof slotTargetsSchema>;

const blockTimesSchema = z.object({
  start: timeOfDaySchema,
  end: timeOfDaySchema.optional(),
});
export type BlockTimes = z.infer<typeof blockTimesSchema>;

/** A proposed edit, with the value it was made against so later plan changes can be seen. */
export const suggestedChangeSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('workoutSlot'),
    workoutId: idSchema,
    slotId: idSchema,
    from: slotTargetsSchema,
    to: slotTargetsSchema,
  }),
  z.object({
    type: z.literal('mealPortion'),
    mealId: idSchema,
    index: z.int().min(0),
    foodId: idSchema,
    fromGrams: z.number().positive().max(10_000),
    toGrams: z.number().positive().max(10_000),
  }),
  z.object({
    type: z.literal('timeBlock'),
    templateId: idSchema,
    blockId: idSchema,
    from: blockTimesSchema,
    to: blockTimesSchema,
  }),
  z.object({
    type: z.literal('regimenDose'),
    regimenId: idSchema,
    from: quantitySchema,
    to: quantitySchema,
  }),
]);
export type SuggestedChange = z.infer<typeof suggestedChangeSchema>;

export const reviewCommentSchema = z.object({
  id: idSchema,
  target: reviewTargetSchema,
  text: z.string().trim().min(1).max(2000),
});
export type ReviewComment = z.infer<typeof reviewCommentSchema>;

export const reviewSuggestionSchema = z.object({
  id: idSchema,
  change: suggestedChangeSchema,
  /** The user's decision; absent until they decide. */
  status: z.enum(['accepted', 'rejected']).optional(),
  decidedAt: isoDateTimeSchema.optional(),
});
export type ReviewSuggestion = z.infer<typeof reviewSuggestionSchema>;

/** A received review response, kept as history. */
export const coachReviewSchema = z.object({
  /** The response's own id, so loading the same file twice doesn't duplicate it. */
  id: idSchema,
  requestId: idSchema,
  reviewer: z.string().trim().max(80).optional(),
  note: z.string().trim().max(5000).optional(),
  range: z.object({ from: isoDateSchema, to: isoDateSchema }),
  respondedAt: isoDateTimeSchema,
  comments: z.array(reviewCommentSchema).max(2000),
  suggestions: z.array(reviewSuggestionSchema).max(2000),
  ...timestampsShape,
});
export type CoachReview = z.infer<typeof coachReviewSchema>;

// --- Checking and applying suggestions -------------------------------------------------

export type SuggestionState =
  /** The plan still has the value the coach saw. */
  | 'ready'
  /** The plan already has the suggested value. */
  | 'applied'
  /** The plan has changed since; accepting replaces the current value. */
  | 'changed'
  /** The workout, meal or timeline is gone. */
  | 'missing';

export interface PlanRecords {
  workoutTemplates: Record<string, WorkoutTemplate>;
  mealTemplates: Record<string, MealTemplate>;
  scheduleTemplates: Record<string, ScheduleTemplate>;
  regimens: Record<string, Regimen>;
}

function sameTargets(a: SlotTargets, b: SlotTargets): boolean {
  return (
    a.targetSets === b.targetSets &&
    a.targetReps?.min === b.targetReps?.min &&
    a.targetReps?.max === b.targetReps?.max
  );
}

function sameTimes(a: BlockTimes, b: BlockTimes): boolean {
  return a.start === b.start && a.end === b.end;
}

function sameQuantity(a: Quantity, b: Quantity): boolean {
  return a.value === b.value && a.unit === b.unit;
}

/** The current value a suggestion would replace, or undefined when its target is gone. */
export function currentValue(
  change: SuggestedChange,
  plan: PlanRecords,
): SlotTargets | BlockTimes | Quantity | number | undefined {
  switch (change.type) {
    case 'workoutSlot': {
      const slot = plan.workoutTemplates[change.workoutId]?.slots.find(
        (s) => s.id === change.slotId,
      );
      return slot
        ? {
            ...(slot.targetSets !== undefined ? { targetSets: slot.targetSets } : {}),
            ...(slot.targetReps ? { targetReps: slot.targetReps } : {}),
          }
        : undefined;
    }
    case 'mealPortion': {
      const portion = plan.mealTemplates[change.mealId]?.items[change.index];
      return portion?.foodId === change.foodId ? portion.grams : undefined;
    }
    case 'timeBlock': {
      const block = plan.scheduleTemplates[change.templateId]?.blocks.find(
        (b) => b.id === change.blockId,
      );
      return block ? { start: block.start, ...(block.end ? { end: block.end } : {}) } : undefined;
    }
    case 'regimenDose':
      return plan.regimens[change.regimenId]?.dose;
  }
}

export function suggestionState(change: SuggestedChange, plan: PlanRecords): SuggestionState {
  const now = currentValue(change, plan);
  if (now === undefined) return 'missing';
  switch (change.type) {
    case 'workoutSlot':
      return sameTargets(now as SlotTargets, change.to)
        ? 'applied'
        : sameTargets(now as SlotTargets, change.from)
          ? 'ready'
          : 'changed';
    case 'mealPortion':
      return now === change.toGrams ? 'applied' : now === change.fromGrams ? 'ready' : 'changed';
    case 'timeBlock':
      return sameTimes(now as BlockTimes, change.to)
        ? 'applied'
        : sameTimes(now as BlockTimes, change.from)
          ? 'ready'
          : 'changed';
    case 'regimenDose':
      return sameQuantity(now as Quantity, change.to)
        ? 'applied'
        : sameQuantity(now as Quantity, change.from)
          ? 'ready'
          : 'changed';
  }
}

export type AppliedSuggestion =
  | { collection: 'workoutTemplates'; record: WorkoutTemplate }
  | { collection: 'mealTemplates'; record: MealTemplate }
  | { collection: 'scheduleTemplates'; record: ScheduleTemplate }
  | { collection: 'regimens'; record: Regimen };

/**
 * The record with the suggestion applied, validated by its normal schema. Throws when the target
 * is gone or the result is invalid.
 */
export function applySuggestion(
  change: SuggestedChange,
  plan: PlanRecords,
  now: string,
): AppliedSuggestion {
  if (suggestionState(change, plan) === 'missing') {
    throw new Error('What this suggestion changes no longer exists');
  }
  switch (change.type) {
    case 'workoutSlot': {
      const workout = plan.workoutTemplates[change.workoutId]!;
      const slots = workout.slots.map((slot) => {
        if (slot.id !== change.slotId) return slot;
        const { targetSets: _sets, targetReps: _reps, ...rest } = slot;
        return { ...rest, ...change.to };
      });
      return {
        collection: 'workoutTemplates',
        record: workoutTemplateSchema.parse({ ...workout, slots, updatedAt: now }),
      };
    }
    case 'mealPortion': {
      const meal = plan.mealTemplates[change.mealId]!;
      const items = meal.items.map((p, i) =>
        i === change.index ? { ...p, grams: change.toGrams } : p,
      );
      return {
        collection: 'mealTemplates',
        record: mealTemplateSchema.parse({ ...meal, items, updatedAt: now }),
      };
    }
    case 'timeBlock': {
      const template = plan.scheduleTemplates[change.templateId]!;
      const blocks = template.blocks
        .map((block) => {
          if (block.id !== change.blockId) return block;
          const { end: _end, ...rest } = block;
          return { ...rest, ...change.to };
        })
        .toSorted((a, b) => a.start.localeCompare(b.start));
      return {
        collection: 'scheduleTemplates',
        record: scheduleTemplateSchema.parse({ ...template, blocks, updatedAt: now }),
      };
    }
    case 'regimenDose': {
      const regimen = plan.regimens[change.regimenId]!;
      return {
        collection: 'regimens',
        record: regimenSchema.parse({ ...regimen, dose: change.to, updatedAt: now }),
      };
    }
  }
}

/** "3 sets of 8–10 reps"; "No target" when neither is set. */
export function describeSlotTargets(t: SlotTargets): string {
  const reps = t.targetReps
    ? t.targetReps.min === t.targetReps.max
      ? `${t.targetReps.min} reps`
      : `${t.targetReps.min}–${t.targetReps.max} reps`
    : undefined;
  if (t.targetSets !== undefined && reps) return `${t.targetSets} sets of ${reps}`;
  if (t.targetSets !== undefined) return `${t.targetSets} sets`;
  return reps ?? 'No target';
}

export function describeBlockTimes(t: BlockTimes): string {
  return t.end ? `${t.start}–${t.end}` : t.start;
}
