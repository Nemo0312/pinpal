import { describe, expect, it } from 'vitest';
import {
  builtInFoods,
  eatenMacros,
  kcalOf,
  plannedDayMacros,
  plannedMeals,
  portionMacros,
  portionsMacros,
  substitute,
  type Food,
  type MealLog,
  type MealTemplate,
  type PlannedDay,
  type ScheduleTemplate,
} from '../index';

const NOW = '2026-12-07T08:00:00.000Z';
const foods = builtInFoods(NOW, () => crypto.randomUUID());
const byName = (name: string): Food => foods.find((f) => f.name === name)!;
const chicken = byName('Chicken breast, skinless');
const salmon = byName('Salmon, Atlantic, farmed');
const rice = byName('White rice');
const foodMap = new Map(foods.map((f) => [f.id, f]));

function meal(name: string, items: MealTemplate['items']): MealTemplate {
  return { id: crypto.randomUUID(), name, isCustom: true, items, createdAt: NOW, updatedAt: NOW };
}

describe('built-in foods', () => {
  it('match the substitutions reference', () => {
    expect(foods.length).toBeGreaterThan(80);
    expect(chicken.per100g).toEqual({ protein: 22.5, carbs: 0, fat: 2.6 });
    expect(byName('Whey protein isolate').isEstimate).toBe(true);
    expect(rice.basis).toBe('cooked');
    expect(new Set(foods.map((f) => f.name)).size).toBe(foods.length);
  });
});

describe('macro arithmetic', () => {
  it('derives calories from 4/4/9 when none are given', () => {
    expect(kcalOf({ protein: 10, carbs: 10, fat: 10 })).toBe(170);
    expect(kcalOf({ protein: 10, carbs: 10, fat: 10, kcal: 150 })).toBe(150);
  });

  it('scales per-100 g values to a portion', () => {
    const m = portionMacros(chicken, 215);
    expect(m.protein).toBeCloseTo(48.375, 3);
    expect(m.fat).toBeCloseTo(5.59, 2);
  });

  it('sums portions and counts missing foods', () => {
    const { totals, missing } = portionsMacros(
      [
        { foodId: chicken.id, grams: 200 },
        { foodId: rice.id, grams: 195 },
        { foodId: crypto.randomUUID(), grams: 50 },
      ],
      foodMap,
    );
    expect(totals.protein).toBeCloseTo(45 + 5.265, 3);
    expect(totals.carbs).toBeCloseTo(54.99, 2);
    expect(missing).toBe(1);
  });
});

describe('substitute', () => {
  it('matches protein like the reference example (chicken to salmon)', () => {
    const s = substitute(chicken, 215, salmon, 'protein')!;
    expect(s.grams).toBeCloseTo(237.1, 1);
    expect(s.to.protein).toBeCloseTo(s.from.protein, 6);
    expect(s.to.fat).toBeCloseTo(31.8, 1);
    expect(s.difference.fat).toBeCloseTo(26.2, 1);
  });

  it('matches carbs or calories, and refuses foods without the macro', () => {
    expect(substitute(rice, 195, byName('Pasta'), 'carbs')!.grams).toBeCloseTo(178, 0);
    expect(substitute(rice, 100, chicken, 'carbs')).toBeUndefined();
    const kcal = substitute(rice, 100, byName('White potato'), 'kcal')!;
    expect(kcal.to.kcal).toBeCloseTo(kcal.from.kcal, 6);
  });
});

describe('the day’s meals', () => {
  const breakfast = meal('Breakfast', [{ foodId: byName('Whole eggs').id, grams: 150 }]);
  const lunchRice = meal('Lunch with rice', [
    { foodId: chicken.id, grams: 215 },
    { foodId: rice.id, grams: 195 },
  ]);
  const lunchPasta = meal('Lunch with pasta', [
    { foodId: chicken.id, grams: 215 },
    { foodId: byName('Pasta').id, grams: 178 },
  ]);
  const meals = new Map([breakfast, lunchRice, lunchPasta].map((m) => [m.id, m]));
  const template: ScheduleTemplate = {
    id: crypto.randomUUID(),
    name: 'Training schedule',
    isCustom: true,
    dayTypeId: crypto.randomUUID(),
    blocks: [
      {
        id: 'lunch',
        blockTypeId: crypto.randomUUID(),
        start: '15:00',
        mealTemplateId: lunchRice.id,
      },
      {
        id: 'bfast',
        blockTypeId: crypto.randomUUID(),
        start: '10:30',
        mealTemplateId: breakfast.id,
      },
      { id: 'gym', blockTypeId: crypto.randomUUID(), start: '17:30' },
    ],
    createdAt: NOW,
    updatedAt: NOW,
  };
  const swapDay: PlannedDay = {
    id: crypto.randomUUID(),
    planBlockId: crypto.randomUUID(),
    date: '2026-12-09',
    meals: [{ timeBlockId: 'lunch', mealTemplateId: lunchPasta.id }],
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('lists block meals in time order, applying date swaps', () => {
    expect(plannedMeals(template, undefined, meals).map((p) => p.meal.name)).toEqual([
      'Breakfast',
      'Lunch with rice',
    ]);
    const swapped = plannedMeals(template, swapDay, meals);
    expect(swapped[1]).toMatchObject({ swapped: true, meal: { name: 'Lunch with pasta' } });
  });

  it('counts eaten, changed and skipped meals', () => {
    const planned = plannedMeals(template, undefined, meals);
    const log = (o: Partial<MealLog>): MealLog => ({
      id: crypto.randomUUID(),
      date: '2026-12-07',
      status: 'eaten',
      createdAt: NOW,
      updatedAt: NOW,
      ...o,
    });
    const day = plannedDayMacros(planned, foodMap);
    expect(eatenMacros('2026-12-07', planned, [], foodMap).kcal).toBe(0);
    const ateBoth = eatenMacros(
      '2026-12-07',
      planned,
      [log({ timeBlockId: 'bfast' }), log({ timeBlockId: 'lunch' })],
      foodMap,
    );
    expect(ateBoth.kcal).toBeCloseTo(day.kcal, 6);
    const changed = eatenMacros(
      '2026-12-07',
      planned,
      [
        log({ timeBlockId: 'bfast', status: 'skipped' }),
        log({
          timeBlockId: 'lunch',
          status: 'changed',
          items: [{ foodId: salmon.id, grams: 100 }],
        }),
        log({ status: 'changed', notes: 'Cheat meal' }),
      ],
      foodMap,
    );
    expect(changed.protein).toBeCloseTo(20.4, 6);
  });
});
