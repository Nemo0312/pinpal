import { useMemo } from 'react';
import { formatNumber, kcalOf, type DayType, type Food, type MacroTotals } from '@/domain';
import { useCollection } from '@/store/hooks';

export function useFoodMap(): Map<string, Food> {
  const foods = useCollection('foods');
  return useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
}

/** "48 P · 55 C · 6 F · 470 kcal" */
export function formatMacros(m: MacroTotals): string {
  return `${formatNumber(m.protein, 0)} P · ${formatNumber(m.carbs, 0)} C · ${formatNumber(m.fat, 0)} F · ${formatNumber(m.kcal, 0)} kcal`;
}

export const BASIS_LABELS: Record<Food['basis'], string> = {
  raw: 'raw',
  cooked: 'cooked',
  dry: 'dry',
  asPackaged: 'as packaged',
  edible: 'edible weight',
};

/** A day type's targets with calories filled in, if it has targets. */
export function targetTotals(dayType: DayType | undefined): MacroTotals | undefined {
  const t = dayType?.macroTargets;
  return t ? { protein: t.protein, carbs: t.carbs, fat: t.fat, kcal: kcalOf(t) } : undefined;
}
