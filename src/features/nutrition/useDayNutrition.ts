import { useMemo } from 'react';
import {
  dayTypeFor,
  eatenMacros,
  plannedDayMacros,
  plannedMeals,
  templateFor,
  type DayType,
  type MacroTotals,
  type MealLog,
  type PlannedMeal,
} from '@/domain';
import { useCollection } from '@/store/hooks';
import { useFoodMap } from './macros';

export interface DayNutrition {
  dayType?: DayType;
  planned: PlannedMeal[];
  plannedTotals: MacroTotals;
  eatenTotals: MacroTotals;
  logs: MealLog[];
}

/** Planned meals, targets and what's been eaten for one date. */
export function useDayNutrition(date: string): DayNutrition {
  const planBlocks = useCollection('planBlocks');
  const plannedDays = useCollection('plannedDays');
  const templates = useCollection('scheduleTemplates');
  const meals = useCollection('mealTemplates');
  const dayTypes = useCollection('dayTypes');
  const mealLogs = useCollection('mealLogs');
  const foods = useFoodMap();

  return useMemo(() => {
    const dayTypeId = dayTypeFor(date, planBlocks, plannedDays);
    const template = templateFor(dayTypeId, templates);
    const plannedDay = plannedDays.find((d) => d.date === date);
    const planned = plannedMeals(template, plannedDay, new Map(meals.map((m) => [m.id, m])));
    const logs = mealLogs.filter((l) => l.date === date);
    const dayType = dayTypes.find((d) => d.id === dayTypeId);
    return {
      ...(dayType ? { dayType } : {}),
      planned,
      plannedTotals: plannedDayMacros(planned, foods),
      eatenTotals: eatenMacros(date, planned, logs, foods),
      logs,
    };
  }, [date, planBlocks, plannedDays, templates, meals, dayTypes, mealLogs, foods]);
}
