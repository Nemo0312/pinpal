import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { emptyCollectionData } from '@/db/collections';
import { builtInExercises, builtInFoods } from '@/domain';
import {
  EXAMPLE_YAML,
  EXERCISE_FIELDS,
  exampleJson,
  FOOD_FIELDS,
  ITEM_FIELDS,
  MEAL_FIELDS,
  WORKOUT_FIELDS,
  parseBulkText,
  toBulkText,
  type BulkFile,
} from './format';
import { libraryToBulk, planBulk } from './plan';

const NOW = '2026-12-05T08:00:00.000Z';
const id = (): string => crypto.randomUUID();
const options = { now: NOW, newId: id, updateExisting: true };

function library() {
  const data = emptyCollectionData();
  for (const f of builtInFoods(NOW, id)) data.foods[f.id] = f;
  for (const e of builtInExercises(NOW, id)) data.exercises[e.id] = e;
  return data;
}

function parsed(text: string): BulkFile {
  const result = parseBulkText(text);
  if (!result.ok) throw new Error(result.errors.join('\n'));
  return result.file;
}

describe('bulk format', () => {
  it('reads the example in YAML and JSON the same way', () => {
    const yaml = parsed(EXAMPLE_YAML);
    expect(parsed(exampleJson())).toEqual(yaml);
    const plan = planBulk(yaml, library(), options);
    expect(plan.errors).toEqual([]);
    expect(plan.foods.added.map((f) => f.name)).toEqual([
      'Chicken thigh, skinless',
      'Basmati rice',
    ]);
    expect(plan.foods.added[1]).toMatchObject({
      basis: 'dry',
      per100g: { protein: 8.1, carbs: 77.5, fat: 0.9, kcal: 350 },
      pantry: true,
      isCustom: true,
    });
    expect(plan.meals.added).toHaveLength(1);
    expect(plan.meals.added[0]!.items.map((p) => p.grams)).toEqual([200, 75]);
    expect(plan.exercises.added[0]).toMatchObject({ name: 'Landmine press', kind: 'strength' });
    expect(plan.items.added.map((i) => [i.name, i.kind, i.route, i.strength?.per])).toEqual([
      ['Vitamin D3', 'supplement', 'oral', 'capsule'],
      ['Compound A', 'compound', 'injection', 'mL'],
    ]);
    const push = plan.workouts.added[0]!;
    expect(push.focus).toBe('chest focus');
    expect(push.slots[0]).toMatchObject({ targetSets: 4, targetReps: { min: 6, max: 8 } });
    expect(push.slots[1]).toMatchObject({
      exerciseIds: [plan.exercises.added[0]!.id],
      targetReps: { min: 10, max: 10 },
      notes: 'Slow on the way down.',
    });
    expect(push.slots[0]!.exerciseIds).toHaveLength(2);
  });

  it('checks items and workouts like the rest', () => {
    const data = library();
    const plan = planBulk(
      parsed(`
items:
  - name: Mystery pill
  - name: Bad strength
    kind: compound
    route: injection
    strength: { value: 10, unit: mg, per: capsule }
workouts:
  - name: Legs
    exercises:
      - exercise: Moon squat
  - name: Backwards
    exercises:
      - exercise: Hack squat
        reps: 10-6
`),
      data,
      options,
    );
    expect(plan.errors).toEqual([
      'items[1] Mystery pill: a new item needs kind and route',
      'items[2] Bad strength: Injectable strength must be expressed per mL',
      'workouts[1] Legs: no exercise called "Moon squat". Add it under exercises in this file, or check the spelling.',
      'workouts[2] Backwards: reps "10-6" go from high to low',
    ]);
    const typo = parseBulkText(
      'workouts:\n  - name: X\n    exercises:\n      - exercise: Y\n        reps: lots\n',
    );
    expect(!typo.ok && typo.errors[0]).toMatch(/workouts\[1\]\.exercises\[1\]\.reps/);
  });

  it('keeps slot ids by position when a workout is edited', () => {
    const data = library();
    const first = planBulk(parsed(EXAMPLE_YAML), data, options);
    for (const e of first.exercises.added) data.exercises[e.id] = e;
    const push = first.workouts.added[0]!;
    data.workoutTemplates[push.id] = push;
    const edit = planBulk(
      parsed(
        'workouts:\n  - name: push\n    exercises:\n      - exercise: Barbell bench press\n        sets: 5\n',
      ),
      data,
      options,
    );
    expect(edit.workouts.updated[0]!.slots).toEqual([
      { id: push.slots[0]!.id, exerciseIds: [push.slots[0]!.exerciseIds[0]], targetSets: 5 },
    ]);
    expect(edit.workouts.updated[0]!.focus).toBe('chest focus');
  });

  it('points at the line or the field that is wrong', () => {
    const syntax = parseBulkText('foods:\n  - name: Oats\n   per100g: {');
    expect(syntax.ok).toBe(false);
    expect(!syntax.ok && syntax.errors[0]).toMatch(/line \d+/);

    const typo = parseBulkText(
      'foods:\n  - name: Oats\n    per100g: { protien: 13, carbs: 60, fat: 7 }\n',
    );
    expect(typo.ok).toBe(false);
    expect(!typo.ok && typo.errors.join('\n')).toMatch(
      /foods\[1\]\.per100g: unknown field protien \(check the spelling\)/,
    );

    const wrongType = parseBulkText(
      '{"meals":[{"name":"X","items":[{"food":"Oats","grams":"a lot"}]}]}',
    );
    expect(!wrongType.ok && wrongType.errors[0]).toMatch(/^meals\[1\]\.items\[1\]\.grams:/);
    expect(parseBulkText('   ')).toEqual({ ok: false, errors: ['The file is empty.'] });
    // A file that expands itself through aliases is refused instead of eating memory.
    const bomb = [
      'a: &a [x, x, x, x, x, x, x, x, x, x]',
      'b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]',
      'c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]',
      'foods: [*c, *c, *c, *c, *c, *c, *c, *c, *c, *c]',
    ].join('\n');
    expect(parseBulkText(bomb).ok).toBe(false);
  });

  it('reports missing foods, missing values and duplicates without stopping the rest', () => {
    const plan = planBulk(
      parsed(`
foods:
  - name: Mystery bar
  - name: Rice cakes
    per100g: { protein: 8, carbs: 80, fat: 3 }
  - name: rice  CAKES
    per100g: { protein: 1, carbs: 1, fat: 1 }
meals:
  - name: Snack
    items:
      - food: Rice cakes
        grams: 20
      - food: Unicorn
        grams: 5
  - name: Snack two
    items:
      - food: RICE CAKES
        grams: 30
`),
      library(),
      options,
    );
    expect(plan.errors).toEqual([
      'foods[3] rice  CAKES: appears more than once; only the first is used',
      'foods[1] Mystery bar: a new food needs per100g (protein, carbs, fat)',
      'meals[1] Snack: no food called "Unicorn". Add it under foods in this file, or check the spelling.',
    ]);
    expect(plan.foods.added.map((f) => f.name)).toEqual(['Rice cakes']);
    expect(plan.meals.added.map((m) => m.name)).toEqual(['Snack two']);
  });

  it('edits only the fields given, and can skip existing entries instead', () => {
    const data = library();
    const file = parsed('foods:\n  - name: white RICE\n    fridgeLifeDays: 2\n');
    const plan = planBulk(file, data, options);
    const rice = Object.values(data.foods).find((f) => f.name === 'White rice')!;
    expect(plan.foods.updated).toEqual([
      { ...rice, name: 'white RICE', fridgeLifeDays: 2, updatedAt: NOW },
    ]);
    expect(planBulk(file, data, { ...options, updateExisting: false }).foods).toMatchObject({
      skipped: 1,
      updated: [],
    });
  });

  it('round-trips the library: exporting and importing again changes nothing', () => {
    const data = library();
    const added = planBulk(parsed(EXAMPLE_YAML), data, options);
    for (const f of [...added.foods.added, ...added.foods.updated]) data.foods[f.id] = f;
    for (const m of added.meals.added) data.mealTemplates[m.id] = m;
    for (const e of added.exercises.added) data.exercises[e.id] = e;
    for (const item of added.items.added) data.items[item.id] = item;
    for (const w of added.workouts.added) data.workoutTemplates[w.id] = w;

    for (const format of ['yaml', 'json'] as const) {
      const text = toBulkText(libraryToBulk(data, { onlyCustom: false }), format);
      const again = planBulk(parsed(text), data, options);
      expect(again.errors).toEqual([]);
      expect(again.foods.added).toEqual([]);
      expect(again.foods.updated).toEqual([]);
      expect(again.meals.updated).toEqual([]);
      expect(again.items.updated).toEqual([]);
      expect(again.workouts.updated).toEqual([]);
      expect(again.workouts.unchanged).toBe(1);
      expect(again.foods.unchanged).toBe(Object.keys(data.foods).length);
    }
    const custom = libraryToBulk(data, { onlyCustom: true });
    expect(custom.foods.map((f) => f.name)).toEqual(['Basmati rice', 'Chicken thigh, skinless']);
    expect(custom.meals[0]!.items![0]).toEqual({ food: 'Chicken thigh, skinless', grams: 200 });
  });
});

describe('format guide', () => {
  it('docs/bulk-format.md lists every field the app accepts', () => {
    const doc = readFileSync('docs/bulk-format.md', 'utf8');
    for (const f of [
      ...FOOD_FIELDS,
      ...MEAL_FIELDS,
      ...EXERCISE_FIELDS,
      ...ITEM_FIELDS,
      ...WORKOUT_FIELDS,
    ]) {
      expect(doc).toContain(`\`${f.field}\``);
    }
    expect(doc).toContain('name: Chicken thigh, skinless');
  });
});
