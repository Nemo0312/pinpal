import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { emptyCollectionData } from '@/db/collections';
import { builtInExercises, builtInFoods } from '@/domain';
import {
  EXAMPLE_YAML,
  EXERCISE_FIELDS,
  exampleJson,
  FOOD_FIELDS,
  MEAL_FIELDS,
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

    for (const format of ['yaml', 'json'] as const) {
      const text = toBulkText(libraryToBulk(data, { onlyCustom: false }), format);
      const again = planBulk(parsed(text), data, options);
      expect(again.errors).toEqual([]);
      expect(again.foods.added).toEqual([]);
      expect(again.foods.updated).toEqual([]);
      expect(again.meals.updated).toEqual([]);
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
    for (const f of [...FOOD_FIELDS, ...MEAL_FIELDS, ...EXERCISE_FIELDS]) {
      expect(doc).toContain(`\`${f.field}\``);
    }
    expect(doc).toContain('name: Chicken thigh, skinless');
  });
});
