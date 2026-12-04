import { describe, expect, it } from 'vitest';
import {
  builtInFoods,
  groceryList,
  mealBatches,
  mealsForDates,
  prepSessions,
  purchaseAmount,
  uncoveredDates,
  weekDates,
  type Food,
  type MealTemplate,
  type PlanBlock,
  type ScheduleTemplate,
} from '../index';

const NOW = '2026-12-07T08:00:00.000Z';
const foods = builtInFoods(NOW, () => crypto.randomUUID());
const foodMap = new Map(foods.map((f) => [f.id, f]));
const byName = (name: string): Food => foods.find((f) => f.name === name)!;
const chicken = byName('Chicken breast, skinless');
const rice = byName('White rice');
const orange = byName('Orange');
const whey = byName('Whey protein isolate');

const TRAINING = crypto.randomUUID();
const REST = crypto.randomUUID();

function meal(name: string, items: MealTemplate['items']): MealTemplate {
  return { id: crypto.randomUUID(), name, isCustom: true, items, createdAt: NOW, updatedAt: NOW };
}
const lunch = meal('Lunch', [
  { foodId: chicken.id, grams: 215 },
  { foodId: rice.id, grams: 195 },
  { foodId: orange.id, grams: 115 },
]);
const shake = meal('Shake', [{ foodId: whey.id, grams: 45 }]);

function schedule(dayTypeId: string, blocks: ScheduleTemplate['blocks']): ScheduleTemplate {
  return {
    id: crypto.randomUUID(),
    name: 's',
    isCustom: true,
    dayTypeId,
    blocks,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

const context = {
  planBlocks: [
    {
      id: crypto.randomUUID(),
      name: 'Block',
      startDate: '2026-12-07',
      lengthWeeks: 4,
      // Mon, Tue, Wed, Fri, Sun training; Thu, Sat rest.
      weekPattern: {
        '1': TRAINING,
        '2': TRAINING,
        '3': TRAINING,
        '4': REST,
        '5': TRAINING,
        '6': REST,
        '0': TRAINING,
      },
      createdAt: NOW,
      updatedAt: NOW,
    } satisfies PlanBlock,
  ],
  plannedDays: [],
  scheduleTemplates: [
    schedule(TRAINING, [
      {
        id: crypto.randomUUID(),
        blockTypeId: crypto.randomUUID(),
        start: '13:00',
        mealTemplateId: shake.id,
      },
      {
        id: crypto.randomUUID(),
        blockTypeId: crypto.randomUUID(),
        start: '15:00',
        mealTemplateId: lunch.id,
      },
    ]),
    schedule(REST, [
      {
        id: crypto.randomUUID(),
        blockTypeId: crypto.randomUUID(),
        start: '15:00',
        mealTemplateId: lunch.id,
      },
    ]),
  ],
  meals: new Map([lunch, shake].map((m) => [m.id, m])),
};
const week = mealsForDates(weekDates('2026-12-07', 1), context);

describe('purchaseAmount', () => {
  it('converts cooked to dry, keeps raw, and adds peel', () => {
    expect(purchaseAmount(rice, 195)).toEqual({ grams: 65, basis: 'dry' });
    expect(purchaseAmount(chicken, 215)).toEqual({ grams: 215, basis: 'raw' });
    expect(purchaseAmount(orange, 100)).toEqual({ grams: 125, basis: 'whole' });
    expect(purchaseAmount(whey, 45)).toEqual({ grams: 45, basis: 'dry' });
  });
});

describe('week totals', () => {
  it('counts servings per meal', () => {
    const batches = mealBatches(week);
    expect(batches.map((b) => [b.meal.name, b.dates.length])).toEqual([
      ['Lunch', 7],
      ['Shake', 5],
    ]);
    expect(batches[0]!.totals).toContainEqual({ foodId: chicken.id, grams: 1505 });
  });

  it('builds the grocery list in purchase weight', () => {
    const list = groceryList(week, foodMap);
    const line = (f: Food) => list.find((l) => l.food.id === f.id)!;
    expect(line(chicken)).toMatchObject({ plannedGrams: 1505, buyGrams: 1505, buyBasis: 'raw' });
    expect(line(rice)).toMatchObject({ plannedGrams: 1365, buyGrams: 455, buyBasis: 'dry' });
    expect(line(orange).buyGrams).toBeCloseTo(805 * 1.25, 6);
    expect(line(whey).plannedGrams).toBe(225);
    expect(list.map((l) => l.food.category)).toEqual(
      [...list.map((l) => l.food.category)].toSorted(),
    );
  });
});

describe('prepSessions', () => {
  it('splits the week across prep days and flags portions to freeze', () => {
    // Sunday before the week, and Wednesday.
    const sessions = prepSessions(week, ['2026-12-06', '2026-12-09'], foodMap);
    expect(sessions[0]!.covers).toEqual(['2026-12-07', '2026-12-08']);
    expect(sessions[1]!.covers).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    const chickenLater = sessions[1]!.items.find((i) => i.food.id === chicken.id)!;
    expect(chickenLater.grams).toBe(215 * 5);
    // Chicken keeps 4 days: Sunday's portion (4 days after Wednesday) is fine, none beyond.
    expect(chickenLater.freezeDates).toEqual([]);
    // Whey and oranges have no fridge life, so they are not prep items.
    expect(sessions[1]!.items.map((i) => i.food.name)).toEqual([
      'Chicken breast, skinless',
      'White rice',
    ]);
  });

  it('flags dates beyond fridge life and reports dates before the first prep day', () => {
    const one = prepSessions(week, ['2026-12-07'], foodMap)[0]!;
    expect(one.items.find((i) => i.food.id === chicken.id)!.freezeDates).toEqual([
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(uncoveredDates(week, ['2026-12-09'])).toEqual(['2026-12-07', '2026-12-08']);
  });
});
