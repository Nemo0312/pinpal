import { describe, expect, it } from 'vitest';
import {
  checkInSchema,
  createDefaultSettings,
  dayTypeSchema,
  doseLogSchema,
  foodSchema,
  frequencySchema,
  isValidTrackingValue,
  itemSchema,
  mealLogSchema,
  planBlockSchema,
  regimenSchema,
  scheduleTemplateSchema,
  settingsSchema,
  trackingFieldSchema,
  type TrackingField,
} from '../index';

const NOW = '2026-12-03T10:00:00.000Z';
const id = (): string => crypto.randomUUID();
const entry = (name: string, isCustom = false) => ({
  id: id(),
  name,
  isCustom,
  createdAt: NOW,
  updatedAt: NOW,
});

describe('library schemas', () => {
  it('accepts a built-in food with yield and buy-extra factors', () => {
    const food = foodSchema.parse({
      ...entry('Chicken breast'),
      basis: 'raw',
      per100g: { protein: 22.5, carbs: 0, fat: 2.6 },
      cookedYield: 0.75,
      fridgeLifeDays: 4,
    });
    expect(food.isCustom).toBe(false);
  });

  it('accepts a custom food entered by the user', () => {
    expect(
      foodSchema.safeParse({
        ...entry('Grandma’s lentil soup', true),
        basis: 'cooked',
        per100g: { protein: 6, carbs: 12, fat: 2, kcal: 90 },
      }).success,
    ).toBe(true);
  });

  it('rejects negative macros', () => {
    expect(
      foodSchema.safeParse({
        ...entry('Bad'),
        basis: 'raw',
        per100g: { protein: -1, carbs: 0, fat: 0 },
      }).success,
    ).toBe(false);
  });

  it('requires injectable strength to be per mL', () => {
    const base = { ...entry('Compound A'), kind: 'compound', route: 'injection' };
    expect(
      itemSchema.safeParse({ ...base, strength: { value: 200, unit: 'mg', per: 'mL' } }).success,
    ).toBe(true);
    expect(
      itemSchema.safeParse({ ...base, strength: { value: 200, unit: 'mg', per: 'capsule' } })
        .success,
    ).toBe(false);
  });

  it('rejects an eating window that ends before it starts', () => {
    const base = entry('Rest day');
    expect(
      dayTypeSchema.safeParse({ ...base, eatingWindow: { start: '12:00', end: '21:30' } }).success,
    ).toBe(true);
    expect(
      dayTypeSchema.safeParse({ ...base, eatingWindow: { start: '21:30', end: '12:00' } }).success,
    ).toBe(false);
  });

  it('validates time blocks in a schedule template', () => {
    const template = {
      ...entry('Training day timeline'),
      dayTypeId: id(),
      blocks: [{ id: id(), blockTypeId: id(), start: '08:00' }],
    };
    expect(scheduleTemplateSchema.safeParse(template).success).toBe(true);
    expect(
      scheduleTemplateSchema.safeParse({
        ...template,
        blocks: [{ id: id(), blockTypeId: id(), start: '25:00' }],
      }).success,
    ).toBe(false);
    expect(
      scheduleTemplateSchema.safeParse({
        ...template,
        blocks: [{ id: id(), blockTypeId: id(), start: '18:00', end: '17:00' }],
      }).success,
    ).toBe(false);
  });
});

describe('custom tracking fields', () => {
  const scale = trackingFieldSchema.parse({
    ...entry('Mood', true),
    scope: 'daily',
    valueType: 'scale',
    min: 1,
    max: 5,
  });
  const waist = trackingFieldSchema.parse({
    ...entry('Waist', true),
    scope: 'checkIn',
    valueType: 'number',
    unit: 'cm',
  });

  it('rejects a scale whose min is not below its max', () => {
    expect(
      trackingFieldSchema.safeParse({
        ...entry('X'),
        scope: 'daily',
        valueType: 'scale',
        min: 5,
        max: 5,
      }).success,
    ).toBe(false);
  });

  it.each<[TrackingField, unknown, boolean]>([
    [scale, 3, true],
    [scale, 6, false],
    [scale, 2.5, false],
    [scale, 'high', false],
    [waist, 81.5, true],
    [waist, true, false],
  ])('checks values against the field type (%#)', (field, value, expected) => {
    expect(isValidTrackingValue(field, value as never)).toBe(expected);
  });

  it('stores custom values on a check-in', () => {
    expect(
      checkInSchema.safeParse({
        id: id(),
        date: '2026-12-01',
        weight: { value: 176.8, unit: 'lb' },
        customValues: { [waist.id]: 81.5 },
        createdAt: NOW,
        updatedAt: NOW,
      }).success,
    ).toBe(true);
  });
});

describe('plan schemas', () => {
  const block = {
    id: id(),
    name: 'Winter block',
    startDate: '2026-12-07',
    lengthWeeks: 12,
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('accepts a user-chosen plan length and rejects out-of-range ones', () => {
    expect(planBlockSchema.safeParse({ ...block, lengthWeeks: 7 }).success).toBe(true);
    expect(planBlockSchema.safeParse({ ...block, lengthWeeks: 0 }).success).toBe(false);
    expect(planBlockSchema.safeParse({ ...block, lengthWeeks: 105 }).success).toBe(false);
  });

  it('rejects ending a block before it starts', () => {
    expect(planBlockSchema.safeParse({ ...block, endedOn: '2026-12-01' }).success).toBe(false);
  });

  it.each([
    { type: 'daily' },
    { type: 'everyOtherDay', anchorDate: '2026-12-07' },
    { type: 'everyNDays', n: 3, anchorDate: '2026-12-07' },
    { type: 'dayTypes', dayTypeIds: [crypto.randomUUID()] },
    { type: 'weekdays', days: [1, 3, 5] },
    { type: 'asNeeded' },
  ])('accepts frequency $type', (frequency) => {
    expect(frequencySchema.safeParse(frequency).success).toBe(true);
  });

  it('rejects invalid frequencies', () => {
    expect(frequencySchema.safeParse({ type: 'dayTypes', dayTypeIds: [] }).success).toBe(false);
    expect(frequencySchema.safeParse({ type: 'weekdays', days: [7] }).success).toBe(false);
    expect(frequencySchema.safeParse({ type: 'hourly' }).success).toBe(false);
    expect(
      frequencySchema.safeParse({ type: 'everyNDays', n: 1, anchorDate: '2026-12-07' }).success,
    ).toBe(false);
  });

  const regimen = {
    id: id(),
    itemId: id(),
    dose: { value: 57.1, unit: 'mg' },
    frequency: { type: 'daily' },
    slots: [{ time: '22:00' }],
    startDate: '2026-12-07',
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('accepts a regimen with one or more dose slots', () => {
    expect(regimenSchema.safeParse(regimen).success).toBe(true);
    expect(
      regimenSchema.safeParse({ ...regimen, slots: [{ blockTypeId: id() }, { time: '19:30' }] })
        .success,
    ).toBe(true);
  });

  it('rejects a regimen with a zero dose or no slots', () => {
    expect(regimenSchema.safeParse({ ...regimen, dose: { value: 0, unit: 'mg' } }).success).toBe(
      false,
    );
    expect(regimenSchema.safeParse({ ...regimen, slots: [] }).success).toBe(false);
  });
});

describe('log schemas', () => {
  it('accepts a correction entry pointing at the original dose log', () => {
    expect(
      doseLogSchema.safeParse({
        id: id(),
        itemId: id(),
        status: 'taken',
        takenAt: '2026-12-03T22:00:00+01:00',
        dose: { value: 57.1, unit: 'mg' },
        volumeMl: 0.29,
        correctsLogId: id(),
        createdAt: NOW,
      }).success,
    ).toBe(true);
  });

  it('only lets corrections void an entry, and ties scheduled doses to a regimen', () => {
    const log = {
      id: id(),
      itemId: id(),
      status: 'taken',
      takenAt: NOW,
      dose: { value: 2, unit: 'IU' },
      createdAt: NOW,
    };
    expect(doseLogSchema.safeParse({ ...log, voided: true }).success).toBe(false);
    expect(doseLogSchema.safeParse({ ...log, voided: true, correctsLogId: id() }).success).toBe(
      true,
    );
    expect(
      doseLogSchema.safeParse({ ...log, scheduledFor: { date: '2026-12-03', slot: 0 } }).success,
    ).toBe(false);
    expect(
      doseLogSchema.safeParse({
        ...log,
        regimenId: id(),
        scheduledFor: { date: '2026-12-03', slot: 0 },
      }).success,
    ).toBe(true);
  });

  it('requires foods or a note when a meal was changed', () => {
    const base = { id: id(), date: '2026-12-05', createdAt: NOW, updatedAt: NOW };
    expect(mealLogSchema.safeParse({ ...base, status: 'changed' }).success).toBe(false);
    expect(
      mealLogSchema.safeParse({ ...base, status: 'changed', notes: 'Cheat meal' }).success,
    ).toBe(true);
    expect(mealLogSchema.safeParse({ ...base, status: 'eaten' }).success).toBe(true);
  });
});

describe('settings', () => {
  it('produces valid defaults', () => {
    expect(settingsSchema.safeParse(createDefaultSettings(NOW)).success).toBe(true);
  });
});
