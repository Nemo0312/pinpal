import { describe, expect, it } from 'vitest';
import { builtInFoods, groceryList, type MealTemplate } from '@/domain';
import { buildShoppingRequest } from './shoppingAssistant';

const NOW = '2026-12-07T08:00:00.000Z';

describe('buildShoppingRequest', () => {
  it('contains only food names, categories, grams and form', () => {
    const foods = builtInFoods(NOW, () => crypto.randomUUID());
    const byName = (n: string) => foods.find((f) => f.name === n)!;
    const meal: MealTemplate = {
      id: crypto.randomUUID(),
      name: 'My secret lunch',
      isCustom: true,
      notes: 'private note',
      items: [
        { foodId: byName('White rice').id, grams: 195 },
        { foodId: byName('Whey protein isolate').id, grams: 45 },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };
    const lines = groceryList(
      [
        {
          date: '2026-12-07',
          meals: [{ timeBlockId: 'b', time: '12:00', blockTypeId: 'x', meal, swapped: false }],
        },
      ],
      new Map(foods.map((f) => [f.id, f])),
    );
    const request = buildShoppingRequest(lines, true);
    expect(request).toEqual({
      preferredUnits: 'pounds and grams',
      items: [
        { food: 'White rice', category: 'Carbs', grams: 65, form: 'dry', checkStockOnly: false },
        {
          food: 'Whey protein isolate',
          category: 'Proteins',
          grams: 45,
          form: 'dry',
          checkStockOnly: true,
        },
      ],
    });
    const text = JSON.stringify(request);
    expect(text).not.toContain('secret');
    expect(text).not.toContain('private');
  });
});
