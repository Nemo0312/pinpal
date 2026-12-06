// Turns a bulk file into new and updated records. Pure: the caller saves the result.
import type { CollectionData } from '@/db/collections';
import {
  exerciseSchema,
  foodSchema,
  mealTemplateSchema,
  type Exercise,
  type Food,
  type MealTemplate,
} from '@/domain';
import { BULK_VERSION, type BulkFile } from './format';

/** Names match ignoring capitalisation and repeated spaces. */
export function bulkKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface BulkChanges<T> {
  added: T[];
  updated: T[];
  unchanged: number;
  /** Entries left alone because "update existing" was off. */
  skipped: number;
}

export interface BulkPlan {
  foods: BulkChanges<Food>;
  meals: BulkChanges<MealTemplate>;
  exercises: BulkChanges<Exercise>;
  errors: string[];
}

export interface BulkOptions {
  now: string;
  newId: () => string;
  /** Edit entries whose name already exists; when off they are skipped. */
  updateExisting: boolean;
}

type Existing = Pick<CollectionData, 'foods' | 'mealTemplates' | 'exercises'>;

function emptyChanges<T>(): BulkChanges<T> {
  return { added: [], updated: [], unchanged: 0, skipped: 0 };
}

/** Prefers an active entry when an archived one has the same name. */
function indexByName<T extends { name: string; archivedAt?: string }>(
  records: Record<string, T>,
): Map<string, T> {
  const map = new Map<string, T>();
  for (const r of Object.values(records)) {
    const key = bulkKey(r.name);
    const current = map.get(key);
    if (!current || (current.archivedAt && !r.archivedAt)) map.set(key, r);
  }
  return map;
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

/** Key order and undefined fields don't count as differences. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .toSorted(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonical(v)]),
    );
  }
  return value;
}

function same(a: object, b: object): boolean {
  const strip = ({ updatedAt: _u, ...rest }: { updatedAt?: string }): object => rest;
  return JSON.stringify(canonical(strip(a))) === JSON.stringify(canonical(strip(b)));
}

function issue(list: string, index: number, entryName: string, message: string): string {
  return `${list}[${index + 1}] ${entryName}: ${message}`;
}

export function planBulk(file: BulkFile, existing: Existing, options: BulkOptions): BulkPlan {
  const { now, newId, updateExisting } = options;
  const plan: BulkPlan = {
    foods: emptyChanges(),
    meals: emptyChanges(),
    exercises: emptyChanges(),
    errors: [],
  };

  function seenOnce(list: string, entries: ReadonlyArray<{ name: string }> | undefined) {
    const seen = new Set<string>();
    return (entries ?? []).map((e, i) => {
      const key = bulkKey(e.name);
      if (seen.has(key)) {
        plan.errors.push(issue(list, i, e.name, 'appears more than once; only the first is used'));
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Foods first, so meals can use foods added in the same file.
  const foods = indexByName(existing.foods);
  const foodOk = seenOnce('foods', file.foods);
  file.foods?.forEach((entry, i) => {
    if (!foodOk[i]) return;
    const { name, ...fields } = entry;
    const current = foods.get(bulkKey(name));
    if (current) {
      if (!updateExisting) {
        plan.foods.skipped++;
        return;
      }
      const next = foodSchema.safeParse(
        withoutUndefined({ ...current, ...fields, name, updatedAt: now }),
      );
      if (!next.success) {
        plan.errors.push(issue('foods', i, name, next.error.issues[0]?.message ?? 'invalid'));
      } else if (same(current, next.data)) {
        plan.foods.unchanged++;
      } else {
        plan.foods.updated.push(next.data);
        foods.set(bulkKey(name), next.data);
      }
      return;
    }
    if (!fields.per100g) {
      plan.errors.push(issue('foods', i, name, 'a new food needs per100g (protein, carbs, fat)'));
      return;
    }
    const created = foodSchema.safeParse(
      withoutUndefined({
        ...fields,
        id: newId(),
        name,
        isCustom: true,
        basis: fields.basis ?? 'raw',
        createdAt: now,
        updatedAt: now,
      }),
    );
    if (!created.success) {
      plan.errors.push(issue('foods', i, name, created.error.issues[0]?.message ?? 'invalid'));
      return;
    }
    plan.foods.added.push(created.data);
    foods.set(bulkKey(name), created.data);
  });

  const meals = indexByName(existing.mealTemplates);
  const mealOk = seenOnce('meals', file.meals);
  file.meals?.forEach((entry, i) => {
    if (!mealOk[i]) return;
    const { name, items, notes } = entry;
    let resolved: MealTemplate['items'] | undefined;
    if (items) {
      const missing = items.filter((p) => !foods.has(bulkKey(p.food))).map((p) => p.food);
      if (missing.length > 0) {
        plan.errors.push(
          issue(
            'meals',
            i,
            name,
            `no food called ${missing.map((m) => `"${m}"`).join(', ')}. Add it under foods in this file, or check the spelling.`,
          ),
        );
        return;
      }
      resolved = items.map((p) => ({ foodId: foods.get(bulkKey(p.food))!.id, grams: p.grams }));
    }
    const current = meals.get(bulkKey(name));
    if (current) {
      if (!updateExisting) {
        plan.meals.skipped++;
        return;
      }
      const next = mealTemplateSchema.safeParse(
        withoutUndefined({ ...current, name, items: resolved, notes, updatedAt: now }),
      );
      if (!next.success) {
        plan.errors.push(issue('meals', i, name, next.error.issues[0]?.message ?? 'invalid'));
      } else if (same(current, next.data)) {
        plan.meals.unchanged++;
      } else {
        plan.meals.updated.push(next.data);
      }
      return;
    }
    if (!resolved) {
      plan.errors.push(issue('meals', i, name, 'a new meal needs items (food and grams)'));
      return;
    }
    plan.meals.added.push(
      mealTemplateSchema.parse(
        withoutUndefined({
          id: newId(),
          name,
          isCustom: true,
          items: resolved,
          notes,
          createdAt: now,
          updatedAt: now,
        }),
      ),
    );
  });

  const exercises = indexByName(existing.exercises);
  const exerciseOk = seenOnce('exercises', file.exercises);
  file.exercises?.forEach((entry, i) => {
    if (!exerciseOk[i]) return;
    const { name, ...fields } = entry;
    const current = exercises.get(bulkKey(name));
    if (current) {
      if (!updateExisting) {
        plan.exercises.skipped++;
        return;
      }
      const next = exerciseSchema.safeParse(
        withoutUndefined({ ...current, ...fields, name, updatedAt: now }),
      );
      if (!next.success) {
        plan.errors.push(issue('exercises', i, name, next.error.issues[0]?.message ?? 'invalid'));
      } else if (same(current, next.data)) {
        plan.exercises.unchanged++;
      } else {
        plan.exercises.updated.push(next.data);
      }
      return;
    }
    plan.exercises.added.push(
      exerciseSchema.parse(
        withoutUndefined({
          ...fields,
          id: newId(),
          name,
          isCustom: true,
          kind: fields.kind ?? 'strength',
          createdAt: now,
          updatedAt: now,
        }),
      ),
    );
  });

  return plan;
}

/** The user's current library in the bulk format, ready to edit and import again. */
export function libraryToBulk(
  data: Existing,
  options: { onlyCustom: boolean },
): Required<Omit<BulkFile, 'version'>> & { version: typeof BULK_VERSION } {
  const keep = <T extends { isCustom: boolean; archivedAt?: string; name: string }>(
    records: Record<string, T>,
  ): T[] =>
    Object.values(records)
      .filter((r) => !r.archivedAt && (!options.onlyCustom || r.isCustom))
      .toSorted((a, b) => a.name.localeCompare(b.name));
  const foodName = (id: string): string => data.foods[id]?.name ?? 'Unknown food';
  return {
    version: BULK_VERSION,
    foods: keep(data.foods).map((f) =>
      withoutUndefined({
        name: f.name,
        category: f.category,
        basis: f.basis,
        per100g: f.per100g,
        cookedYield: f.cookedYield,
        buyExtraFactor: f.buyExtraFactor,
        fridgeLifeDays: f.fridgeLifeDays,
        pantry: f.pantry,
        isEstimate: f.isEstimate,
        notes: f.notes,
      }),
    ),
    meals: keep(data.mealTemplates).map((m) =>
      withoutUndefined({
        name: m.name,
        items: m.items.map((p) => ({ food: foodName(p.foodId), grams: p.grams })),
        notes: m.notes,
      }),
    ),
    exercises: keep(data.exercises).map((e) =>
      withoutUndefined({
        name: e.name,
        kind: e.kind,
        muscleGroup: e.muscleGroup,
        equipment: e.equipment,
        notes: e.notes,
      }),
    ),
  };
}
