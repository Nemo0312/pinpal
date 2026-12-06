import type { FoodPortion } from '@/domain';

/** An editable food row: text input for grams, food may not be chosen yet. */
export interface PortionRow {
  key: string;
  foodId?: string;
  grams: string;
}

export function toRows(items: readonly FoodPortion[]): PortionRow[] {
  return items.map((i) => ({ key: crypto.randomUUID(), foodId: i.foodId, grams: String(i.grams) }));
}

export function rowsToPortions(rows: readonly PortionRow[]): FoodPortion[] {
  return rows.flatMap((r) =>
    r.foodId && Number(r.grams) > 0 ? [{ foodId: r.foodId, grams: Number(r.grams) }] : [],
  );
}
