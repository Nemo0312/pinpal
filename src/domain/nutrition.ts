// Macro arithmetic. Everything here adds up what the user planned or ate; it never sets
// or adjusts targets.
import type { FoodPortion, Macros } from './common';
import type { Food, MealTemplate, ScheduleTemplate } from './library';
import type { MealLog } from './logs';
import type { PlannedDay } from './plan';

/** Calories per gram, used when a food has no kcal value of its own. */
export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

export interface MacroTotals {
  protein: number;
  carbs: number;
  fat: number;
  kcal: number;
}

export const ZERO_MACROS: MacroTotals = { protein: 0, carbs: 0, fat: 0, kcal: 0 };

export function kcalOf(macros: Macros): number {
  return (
    macros.kcal ??
    macros.protein * KCAL_PER_GRAM.protein +
      macros.carbs * KCAL_PER_GRAM.carbs +
      macros.fat * KCAL_PER_GRAM.fat
  );
}

export function portionMacros(food: Pick<Food, 'per100g'>, grams: number): MacroTotals {
  const f = grams / 100;
  return {
    protein: food.per100g.protein * f,
    carbs: food.per100g.carbs * f,
    fat: food.per100g.fat * f,
    kcal: kcalOf(food.per100g) * f,
  };
}

export function addMacros(a: MacroTotals, b: MacroTotals): MacroTotals {
  return {
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    kcal: a.kcal + b.kcal,
  };
}

/** Totals for a list of portions; portions whose food is missing are counted separately. */
export function portionsMacros(
  portions: readonly FoodPortion[],
  foods: ReadonlyMap<string, Pick<Food, 'per100g'>>,
): { totals: MacroTotals; missing: number } {
  let totals = ZERO_MACROS;
  let missing = 0;
  for (const p of portions) {
    const food = foods.get(p.foodId);
    if (food) {
      totals = addMacros(totals, portionMacros(food, p.grams));
    } else {
      missing++;
    }
  }
  return { totals, missing };
}

// --- The day's meals ------------------------------------------------------------

export interface PlannedMeal {
  timeBlockId: string;
  time: string;
  blockTypeId: string;
  meal: MealTemplate;
  /** Set when this date uses a different meal from the block's usual one. */
  swapped: boolean;
}

/** Meals for a date: each block's usual meal, with the planned day's swaps applied. */
export function plannedMeals(
  template: ScheduleTemplate | undefined,
  plannedDay: PlannedDay | undefined,
  meals: ReadonlyMap<string, MealTemplate>,
): PlannedMeal[] {
  if (!template) {
    return [];
  }
  return template.blocks
    .flatMap((block) => {
      const swap = plannedDay?.meals.find((m) => m.timeBlockId === block.id);
      const meal = meals.get(swap?.mealTemplateId ?? block.mealTemplateId ?? '');
      return meal
        ? [
            {
              timeBlockId: block.id,
              time: block.start,
              blockTypeId: block.blockTypeId,
              meal,
              swapped: swap !== undefined,
            },
          ]
        : [];
    })
    .toSorted((a, b) => a.time.localeCompare(b.time));
}

export function plannedDayMacros(
  planned: readonly PlannedMeal[],
  foods: ReadonlyMap<string, Pick<Food, 'per100g'>>,
): MacroTotals {
  return planned.reduce(
    (sum, p) => addMacros(sum, portionsMacros(p.meal.items, foods).totals),
    ZERO_MACROS,
  );
}

export function mealLogFor(
  logs: readonly MealLog[],
  date: string,
  timeBlockId: string,
): MealLog | undefined {
  return logs.find((l) => l.date === date && l.timeBlockId === timeBlockId);
}

/**
 * What was eaten on a date: planned meals marked eaten count as planned, changed meals count
 * their logged foods, skipped meals count nothing, and unplanned logged meals count their foods.
 */
export function eatenMacros(
  date: string,
  planned: readonly PlannedMeal[],
  logs: readonly MealLog[],
  foods: ReadonlyMap<string, Pick<Food, 'per100g'>>,
): MacroTotals {
  const ofDay = logs.filter((l) => l.date === date);
  let totals = ZERO_MACROS;
  for (const log of ofDay) {
    if (log.status === 'skipped') {
      continue;
    }
    if (log.items) {
      totals = addMacros(totals, portionsMacros(log.items, foods).totals);
    } else if (log.status === 'eaten') {
      const meal = planned.find((p) => p.timeBlockId === log.timeBlockId)?.meal;
      if (meal) {
        totals = addMacros(totals, portionsMacros(meal.items, foods).totals);
      }
    }
  }
  return totals;
}

// --- Substitutions ----------------------------------------------------------------

export type MatchOn = 'protein' | 'carbs' | 'fat' | 'kcal';

export interface Substitution {
  grams: number;
  from: MacroTotals;
  to: MacroTotals;
  /** to minus from, per macro. */
  difference: MacroTotals;
}

/**
 * How many grams of `to` give the same amount of one macro as `grams` of `from`:
 * grams needed = (amount wanted ÷ amount per 100 g of the new food) × 100.
 * Undefined when the new food has none of that macro.
 */
export function substitute(
  from: Pick<Food, 'per100g'>,
  grams: number,
  to: Pick<Food, 'per100g'>,
  matchOn: MatchOn,
): Substitution | undefined {
  const fromMacros = portionMacros(from, grams);
  const per100 = matchOn === 'kcal' ? kcalOf(to.per100g) : to.per100g[matchOn];
  if (per100 <= 0) {
    return undefined;
  }
  const toGrams = (fromMacros[matchOn] / per100) * 100;
  const toMacros = portionMacros(to, toGrams);
  return {
    grams: toGrams,
    from: fromMacros,
    to: toMacros,
    difference: {
      protein: toMacros.protein - fromMacros.protein,
      carbs: toMacros.carbs - fromMacros.carbs,
      fat: toMacros.fat - fromMacros.fat,
      kcal: toMacros.kcal - fromMacros.kcal,
    },
  };
}
