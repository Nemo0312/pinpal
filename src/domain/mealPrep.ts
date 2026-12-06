// Weekly meal prep: what to cook in batches, what to buy, and when to cook it.
// Pure arithmetic on the user's plan and food data.
import type { FoodPortion } from './common';
import type { Food, MealTemplate, ScheduleTemplate } from './library';
import { dayTypeFor, templateFor } from './dosing';
import { plannedMeals, type PlannedMeal } from './nutrition';
import type { PlanBlock, PlannedDay } from './plan';
import { daysBetween } from './planBlock';

export const GRAMS_PER_LB = 453.59237;

export interface MealPrepContext {
  planBlocks: readonly PlanBlock[];
  plannedDays: readonly PlannedDay[];
  scheduleTemplates: readonly ScheduleTemplate[];
  meals: ReadonlyMap<string, MealTemplate>;
}

export interface DayMeals {
  date: string;
  meals: PlannedMeal[];
}

export function mealsForDates(dates: readonly string[], context: MealPrepContext): DayMeals[] {
  return dates.map((date) => {
    const dayTypeId = dayTypeFor(date, context.planBlocks, context.plannedDays);
    const template = templateFor(dayTypeId, context.scheduleTemplates);
    const plannedDay = context.plannedDays.find((d) => d.date === date);
    return { date, meals: plannedMeals(template, plannedDay, context.meals) };
  });
}

// --- Batch totals -----------------------------------------------------------------

export interface MealBatch {
  meal: MealTemplate;
  dates: string[];
  /** Each food in the meal times the number of servings, in the food's own basis. */
  totals: FoodPortion[];
}

function addPortion(map: Map<string, number>, portion: FoodPortion, times = 1): void {
  map.set(portion.foodId, (map.get(portion.foodId) ?? 0) + portion.grams * times);
}

/** How many times each meal comes up, and the food totals to cook for all of them. */
export function mealBatches(days: readonly DayMeals[]): MealBatch[] {
  const byMeal = new Map<string, { meal: MealTemplate; dates: string[] }>();
  for (const day of days) {
    for (const { meal } of day.meals) {
      const entry = byMeal.get(meal.id) ?? { meal, dates: [] };
      entry.dates.push(day.date);
      byMeal.set(meal.id, entry);
    }
  }
  return [...byMeal.values()]
    .map(({ meal, dates }) => {
      const totals = new Map<string, number>();
      meal.items.forEach((item) => addPortion(totals, item, dates.length));
      return {
        meal,
        dates,
        totals: [...totals.entries()].map(([foodId, grams]) => ({ foodId, grams })),
      };
    })
    .toSorted((a, b) => b.dates.length - a.dates.length || a.meal.name.localeCompare(b.meal.name));
}

// --- Grocery list -----------------------------------------------------------------

export type PurchaseBasis = 'raw' | 'dry' | 'whole' | 'as listed';

export interface GroceryLine {
  food: Food;
  /** Total grams across the week, in the food's own basis (what the meals list). */
  plannedGrams: number;
  /** Grams to buy, after converting cooked amounts back and adding peel/trim extra. */
  buyGrams: number;
  buyBasis: PurchaseBasis;
}

/**
 * What to buy for a food. Cooked foods with a known yield are converted back to their raw or
 * dry weight (195 g cooked rice at 3x → 65 g dry); edible-weight foods get their buy-extra
 * factor for peel, core and trim.
 */
export function purchaseAmount(
  food: Food,
  plannedGrams: number,
): { grams: number; basis: PurchaseBasis } {
  let grams = plannedGrams;
  let basis: PurchaseBasis = 'as listed';
  if (food.basis === 'cooked' && food.cookedYield) {
    grams = plannedGrams / food.cookedYield;
    basis = food.category === 'Carbs' ? 'dry' : 'raw';
  } else if (food.basis === 'raw') {
    basis = 'raw';
  } else if (food.basis === 'dry') {
    basis = 'dry';
  }
  if (food.buyExtraFactor) {
    grams *= food.buyExtraFactor;
    if (food.basis === 'edible') {
      basis = 'whole';
    }
  }
  return { grams, basis };
}

export function groceryList(
  days: readonly DayMeals[],
  foods: ReadonlyMap<string, Food>,
): GroceryLine[] {
  const totals = new Map<string, number>();
  for (const day of days) {
    for (const { meal } of day.meals) {
      meal.items.forEach((item) => addPortion(totals, item));
    }
  }
  return [...totals.entries()]
    .flatMap(([foodId, plannedGrams]) => {
      const food = foods.get(foodId);
      if (!food) {
        return [];
      }
      const buy = purchaseAmount(food, plannedGrams);
      return [{ food, plannedGrams, buyGrams: buy.grams, buyBasis: buy.basis }];
    })
    .toSorted(
      (a, b) =>
        (a.food.category ?? 'zz').localeCompare(b.food.category ?? 'zz') ||
        a.food.name.localeCompare(b.food.name),
    );
}

// --- Prep sessions ----------------------------------------------------------------

export interface PrepItem {
  food: Food;
  grams: number;
  /** Dates whose portions would be older than the food's fridge life: freeze those. */
  freezeDates: string[];
}

export interface PrepSession {
  prepDate: string;
  covers: string[];
  items: PrepItem[];
}

/**
 * Splits the week's cooking across prep days. Each date is covered by the latest prep day on
 * or before it. Only foods with a fridge life (things you cook ahead) are included; a portion
 * eaten more days after prepping than the food keeps is flagged to freeze.
 */
export function prepSessions(
  days: readonly DayMeals[],
  prepDates: readonly string[],
  foods: ReadonlyMap<string, Food>,
): PrepSession[] {
  const sorted = [...new Set(prepDates)].toSorted();
  const sessions = sorted.map((prepDate) => ({
    prepDate,
    covers: [] as string[],
    byFood: new Map<string, { grams: number; freezeDates: Set<string> }>(),
  }));
  for (const day of days) {
    const session = sessions.findLast((s) => s.prepDate <= day.date);
    if (!session) {
      continue;
    }
    session.covers.push(day.date);
    const age = daysBetween(session.prepDate, day.date);
    for (const { meal } of day.meals) {
      for (const item of meal.items) {
        const food = foods.get(item.foodId);
        if (!food?.fridgeLifeDays) {
          continue;
        }
        const entry = session.byFood.get(food.id) ?? { grams: 0, freezeDates: new Set<string>() };
        entry.grams += item.grams;
        if (age > food.fridgeLifeDays) {
          entry.freezeDates.add(day.date);
        }
        session.byFood.set(food.id, entry);
      }
    }
  }
  return sessions.map((s) => ({
    prepDate: s.prepDate,
    covers: s.covers,
    items: [...s.byFood.entries()]
      .map(([foodId, e]) => ({
        food: foods.get(foodId)!,
        grams: e.grams,
        freezeDates: [...e.freezeDates].toSorted(),
      }))
      .toSorted((a, b) => a.food.name.localeCompare(b.food.name)),
  }));
}

/** Dates in the week not covered by any prep day (they fall before the first one). */
export function uncoveredDates(days: readonly DayMeals[], prepDates: readonly string[]): string[] {
  const first = [...prepDates].toSorted()[0];
  return days.filter((d) => d.meals.length > 0 && (!first || d.date < first)).map((d) => d.date);
}
