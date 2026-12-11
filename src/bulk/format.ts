// The bulk file format for adding or editing foods, meals and exercises in one go, written as
// YAML or JSON. The field lists below also drive the in-app reference, so they stay in step.
import { parseDocument, stringify } from 'yaml';
import { z } from 'zod';
import { BRAND } from '@/lib/brand';

export const BULK_VERSION = 1;

const name = z.string().trim().min(1).max(120);
const notes = z.string().trim().max(5000);
const grams = z.number().finite().nonnegative();

export const bulkFoodSchema = z
  .object({
    name,
    category: z.string().trim().max(40).optional(),
    basis: z.enum(['raw', 'cooked', 'dry', 'asPackaged', 'edible']).optional(),
    per100g: z
      .object({ protein: grams, carbs: grams, fat: grams, kcal: grams.optional() })
      .strict()
      .optional(),
    isEstimate: z.boolean().optional(),
    cookedYield: z.number().finite().positive().max(10).optional(),
    buyExtraFactor: z.number().finite().min(1).max(10).optional(),
    fridgeLifeDays: z.int().min(0).max(30).optional(),
    pantry: z.boolean().optional(),
    notes: notes.optional(),
  })
  .strict();
export type BulkFood = z.infer<typeof bulkFoodSchema>;

export const bulkMealSchema = z
  .object({
    name,
    items: z
      .array(z.object({ food: name, grams: z.number().finite().positive().max(10_000) }).strict())
      .min(1)
      .optional(),
    notes: notes.optional(),
  })
  .strict();
export type BulkMeal = z.infer<typeof bulkMealSchema>;

export const bulkExerciseSchema = z
  .object({
    name,
    kind: z.enum(['strength', 'cardio']).optional(),
    muscleGroup: z.string().trim().max(60).optional(),
    equipment: z.string().trim().max(60).optional(),
    notes: notes.optional(),
  })
  .strict();
export type BulkExercise = z.infer<typeof bulkExerciseSchema>;

export const bulkItemSchema = z
  .object({
    name,
    kind: z.enum(['compound', 'medication', 'supplement']).optional(),
    route: z.enum(['injection', 'oral', 'topical', 'other']).optional(),
    strength: z
      .object({
        value: z.number().finite().positive(),
        unit: z.string().trim().min(1).max(20),
        per: z.enum(['mL', 'capsule', 'tablet', 'scoop', 'serving', 'drop', 'g']),
      })
      .strict()
      .optional(),
    notes: notes.optional(),
  })
  .strict();
export type BulkItem = z.infer<typeof bulkItemSchema>;

/** 8, or a range written "6-8". */
const repsSchema = z.union([
  z.int().positive().max(1000),
  z
    .string()
    .trim()
    .regex(/^\d+\s*[-–]\s*\d+$/, 'Write reps as a number (8) or a range ("6-8")'),
]);

export const bulkWorkoutSchema = z
  .object({
    name,
    focus: z.string().trim().max(60).optional(),
    exercises: z
      .array(
        z
          .object({
            /** One exercise name, or a list where the rest are accepted alternatives. */
            exercise: z.union([name, z.array(name).min(1).max(6)]),
            sets: z.int().positive().max(20).optional(),
            reps: repsSchema.optional(),
            notes: notes.optional(),
          })
          .strict(),
      )
      .min(1)
      .max(40)
      .optional(),
  })
  .strict();
export type BulkWorkout = z.infer<typeof bulkWorkoutSchema>;

/** "6-8" → { min: 6, max: 8 }; 8 → { min: 8, max: 8 }. Undefined when min is above max. */
export function parseReps(reps: number | string): { min: number; max: number } | undefined {
  if (typeof reps === 'number') return { min: reps, max: reps };
  const [min, max] = reps.split(/[-–]/).map((n) => Number(n.trim()));
  return min && max && min <= max ? { min, max } : undefined;
}

export const bulkFileSchema = z
  .object({
    version: z.literal(BULK_VERSION).optional(),
    foods: z.array(bulkFoodSchema).max(5000).optional(),
    meals: z.array(bulkMealSchema).max(5000).optional(),
    exercises: z.array(bulkExerciseSchema).max(5000).optional(),
    items: z.array(bulkItemSchema).max(5000).optional(),
    workouts: z.array(bulkWorkoutSchema).max(1000).optional(),
  })
  .strict();
export type BulkFile = z.infer<typeof bulkFileSchema>;

// --- Reference ----------------------------------------------------------------------------

export interface FieldDoc {
  field: string;
  type: string;
  /** "Yes", "For new foods", or "No". */
  required: string;
  description: string;
}

export const FOOD_FIELDS: FieldDoc[] = [
  {
    field: 'name',
    type: 'text',
    required: 'Yes',
    description:
      'Matches an existing food by name (any capitalisation) to edit it; otherwise adds a new one.',
  },
  {
    field: 'per100g.protein',
    type: 'number (g)',
    required: 'For new foods',
    description: 'Protein per 100 g, in the state given by basis.',
  },
  {
    field: 'per100g.carbs',
    type: 'number (g)',
    required: 'For new foods',
    description: 'Carbohydrate per 100 g.',
  },
  {
    field: 'per100g.fat',
    type: 'number (g)',
    required: 'For new foods',
    description: 'Fat per 100 g.',
  },
  {
    field: 'per100g.kcal',
    type: 'number',
    required: 'No',
    description: 'Calories per 100 g. Left out, it is worked out as 4/4/9.',
  },
  {
    field: 'basis',
    type: 'raw, cooked, dry, asPackaged or edible',
    required: 'No',
    description: 'What state the values describe. New foods default to raw.',
  },
  {
    field: 'category',
    type: 'text',
    required: 'No',
    description: 'Grouping in the food list and grocery list, e.g. Proteins.',
  },
  {
    field: 'cookedYield',
    type: 'number',
    required: 'No',
    description: 'Cooked weight divided by raw or dry weight, e.g. 0.75 for chicken.',
  },
  {
    field: 'buyExtraFactor',
    type: 'number, 1 or more',
    required: 'No',
    description: 'Extra to buy for peel or trimming, e.g. 1.25.',
  },
  {
    field: 'fridgeLifeDays',
    type: 'whole number',
    required: 'No',
    description: 'Days a cooked portion keeps in the fridge.',
  },
  {
    field: 'pantry',
    type: 'true or false',
    required: 'No',
    description: 'Kept in stock; shown as "check stock" on the grocery list.',
  },
  {
    field: 'isEstimate',
    type: 'true or false',
    required: 'No',
    description: 'Marks the values as estimates.',
  },
  { field: 'notes', type: 'text', required: 'No', description: 'Anything else.' },
];

export const MEAL_FIELDS: FieldDoc[] = [
  {
    field: 'name',
    type: 'text',
    required: 'Yes',
    description: 'Matches an existing meal by name to edit it; otherwise adds a new one.',
  },
  {
    field: 'items',
    type: 'list',
    required: 'For new meals',
    description:
      'The foods in the meal. When given for an existing meal, it replaces the whole list.',
  },
  {
    field: 'items[].food',
    type: 'text',
    required: 'Yes',
    description: 'A food name: one already in the app, or one in this file’s foods.',
  },
  {
    field: 'items[].grams',
    type: 'number',
    required: 'Yes',
    description: 'Grams of the food in its basis state (raw, cooked, dry…).',
  },
  {
    field: 'notes',
    type: 'text',
    required: 'No',
    description: 'Anything else, e.g. how to prepare it.',
  },
];

export const EXERCISE_FIELDS: FieldDoc[] = [
  {
    field: 'name',
    type: 'text',
    required: 'Yes',
    description: 'Matches an existing exercise by name to edit it; otherwise adds a new one.',
  },
  {
    field: 'kind',
    type: 'strength or cardio',
    required: 'No',
    description: 'New exercises default to strength.',
  },
  { field: 'muscleGroup', type: 'text', required: 'No', description: 'e.g. Chest, Back, Legs.' },
  {
    field: 'equipment',
    type: 'text',
    required: 'No',
    description: 'e.g. Barbell, Cable, Machine.',
  },
  { field: 'notes', type: 'text', required: 'No', description: 'Cues or setup notes.' },
];

export const ITEM_FIELDS: FieldDoc[] = [
  {
    field: 'name',
    type: 'text',
    required: 'Yes',
    description:
      'Matches an existing compound, medication or supplement by name to edit it; otherwise adds a new one.',
  },
  {
    field: 'kind',
    type: 'compound, medication or supplement',
    required: 'For new items',
    description: 'Which list it belongs to.',
  },
  {
    field: 'route',
    type: 'injection, oral, topical or other',
    required: 'For new items',
    description: 'How it is taken.',
  },
  {
    field: 'strength.value',
    type: 'number',
    required: 'No',
    description:
      'Amount in one unit, e.g. 200 for 200 mg per mL. Give value, unit and per together.',
  },
  {
    field: 'strength.unit',
    type: 'text',
    required: 'With strength',
    description: 'e.g. mg, mcg, IU, g.',
  },
  {
    field: 'strength.per',
    type: 'mL, capsule, tablet, scoop, serving, drop or g',
    required: 'With strength',
    description: 'What one unit is. Injectables use mL.',
  },
  { field: 'notes', type: 'text', required: 'No', description: 'Anything else.' },
];

export const WORKOUT_FIELDS: FieldDoc[] = [
  {
    field: 'name',
    type: 'text',
    required: 'Yes',
    description: 'Matches an existing workout by name to edit it; otherwise adds a new one.',
  },
  {
    field: 'focus',
    type: 'text',
    required: 'No',
    description: 'The day’s emphasis, e.g. chest focus.',
  },
  {
    field: 'exercises',
    type: 'list',
    required: 'For new workouts',
    description:
      'The exercises in order. When given for an existing workout, it replaces the whole list.',
  },
  {
    field: 'exercises[].exercise',
    type: 'text, or a list of text',
    required: 'Yes',
    description:
      'An exercise name: one in the app, or one in this file’s exercises. A list means the first is planned and the rest are accepted alternatives.',
  },
  { field: 'exercises[].sets', type: 'whole number', required: 'No', description: 'Target sets.' },
  {
    field: 'exercises[].reps',
    type: 'number, or a range like "6-8"',
    required: 'No',
    description: 'Target reps.',
  },
  { field: 'exercises[].notes', type: 'text', required: 'No', description: 'Cues, tempo, rest.' },
];

/** A complete example, used for the downloads and the reference. */
export const EXAMPLE_YAML = `# ${BRAND.name} bulk file. Lines starting with # are comments.
version: 1

foods:
  # A new food: per100g is required.
  - name: Chicken thigh, skinless
    category: Proteins
    basis: raw
    per100g:
      protein: 19.7
      carbs: 0
      fat: 6.3
    cookedYield: 0.72
    fridgeLifeDays: 4

  - name: Basmati rice
    category: Carbs
    basis: dry
    per100g: { protein: 8.1, carbs: 77.5, fat: 0.9, kcal: 350 }
    cookedYield: 2.9
    pantry: true

  # Editing a food you already have: only the fields you list change.
  - name: Rolled oats
    pantry: true

meals:
  - name: Chicken and rice bowl
    items:
      - food: Chicken thigh, skinless
        grams: 200
      - food: Basmati rice
        grams: 75
    notes: Cook the rice with stock.

exercises:
  - name: Landmine press
    kind: strength
    muscleGroup: Shoulders
    equipment: Barbell

items:
  - name: Vitamin D3
    kind: supplement
    route: oral
    strength: { value: 5000, unit: IU, per: capsule }

  - name: Compound A
    kind: compound
    route: injection
    strength: { value: 200, unit: mg, per: mL }
    notes: Stored in the fridge.

workouts:
  - name: Push
    focus: chest focus
    exercises:
      # A list means the first is planned and the rest are alternatives.
      - exercise: [Barbell bench press, Dumbbell bench press]
        sets: 4
        reps: 6-8
      - exercise: Landmine press
        sets: 3
        reps: 10
        notes: Slow on the way down.
`;

export function exampleJson(): string {
  return `${JSON.stringify(parseDocument(EXAMPLE_YAML).toJS(), null, 2)}\n`;
}

// --- Reading -------------------------------------------------------------------------------

export type BulkParseResult = { ok: true; file: BulkFile } | { ok: false; errors: string[] };

function pathText(path: readonly PropertyKey[]): string {
  return path
    .map((p, i) => (typeof p === 'number' ? `[${p + 1}]` : `${i === 0 ? '' : '.'}${String(p)}`))
    .join('');
}

/**
 * Reads YAML or JSON (JSON is valid YAML, so one parser handles both) and checks it against the
 * format. Errors name the line, or the entry and field, e.g. "foods[2].per100g.protein".
 */
export function parseBulkText(text: string): BulkParseResult {
  if (!text.trim()) {
    return { ok: false, errors: ['The file is empty.'] };
  }
  if (text.length > 5 * 1024 * 1024) {
    return { ok: false, errors: ['The file is too large (the limit is 5 MB).'] };
  }
  const doc = parseDocument(text, { prettyErrors: true, uniqueKeys: true });
  if (doc.errors.length > 0) {
    return {
      ok: false,
      errors: doc.errors.slice(0, 20).map((e) => e.message.split('\n')[0] ?? 'Unreadable file'),
    };
  }
  // A low alias budget stops a small file from expanding into a huge one ("billion laughs").
  let data: unknown;
  try {
    data = doc.toJS({ maxAliasCount: 20 });
  } catch (e) {
    return { ok: false, errors: [e instanceof Error ? e.message : 'Unreadable file'] };
  }
  const result = bulkFileSchema.safeParse(data);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.slice(0, 50).map((issue) => {
        const where = pathText(issue.path);
        const message =
          issue.code === 'unrecognized_keys'
            ? `unknown field${issue.keys.length > 1 ? 's' : ''} ${issue.keys.join(', ')} (check the spelling)`
            : issue.message;
        return where ? `${where}: ${message}` : message;
      }),
    };
  }
  return { ok: true, file: result.data };
}

export function toBulkText(file: BulkFile, format: 'yaml' | 'json'): string {
  return format === 'json'
    ? `${JSON.stringify(file, null, 2)}\n`
    : stringify(file, { lineWidth: 0 });
}
