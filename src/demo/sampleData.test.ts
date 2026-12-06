import { describe, expect, it } from 'vitest';
import { COLLECTIONS, emptyCollectionData, type CollectionName } from '@/db/collections';
import {
  builtInBiomarkers,
  builtInBlockTypes,
  builtInDayTypes,
  builtInExercises,
  builtInFoods,
  weekReview,
  weekDates,
} from '@/domain';
import { buildSampleData } from './sampleData';

const NOW = '2026-12-05T14:00:00.000Z';

function build(today = '2026-12-05', nowTime = '14:00') {
  let n = 0;
  // Readable, repeatable ids that are still valid UUIDs.
  const newId = (): string => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
  const library = emptyCollectionData();
  for (const x of builtInDayTypes(NOW, newId)) library.dayTypes[x.id] = x;
  for (const x of builtInBlockTypes(NOW, newId)) library.blockTypes[x.id] = x;
  for (const x of builtInExercises(NOW, newId)) library.exercises[x.id] = x;
  for (const x of builtInFoods(NOW, newId)) library.foods[x.id] = x;
  for (const x of builtInBiomarkers(NOW, newId)) library.biomarkers[x.id] = x;
  const sample = buildSampleData(library, { today, nowTime, now: NOW, weekStartsOn: 1, newId });
  return { library, sample };
}

describe('sample data', () => {
  it('passes every collection schema', () => {
    const { sample } = build();
    for (const [collection, records] of Object.entries(sample.records)) {
      for (const record of records) {
        const result = COLLECTIONS[collection as CollectionName].safeParse(record);
        expect(result.success, `${collection}: ${JSON.stringify(result.error?.issues)}`).toBe(true);
      }
    }
  });

  it('fills about a month of history and nothing after now', () => {
    const { sample } = build('2026-12-05', '14:00');
    const r = sample.records;
    expect(r.doseLogs!.length).toBeGreaterThan(100);
    expect(r.workoutLogs!.length).toBeGreaterThanOrEqual(14);
    expect(r.checkIns).toHaveLength(5);
    expect(r.labEvents).toHaveLength(2);
    expect(r.coachReviews![0]!.suggestions).toHaveLength(3);
    expect(r.doseLogs!.every((l) => l.takenAt.slice(0, 10) <= '2026-12-05')).toBe(true);
    expect(
      r
        .doseLogs!.filter((l) => l.takenAt.startsWith('2026-12-05'))
        .every((l) => l.takenAt.slice(11, 16) <= '14:00'),
    ).toBe(true);
    // Weight goes down over the block.
    const weights = r.checkIns!.map((c) => c.weight!.value);
    expect(weights[0]).toBeGreaterThan(weights.at(-1)!);
  });

  it('is the same every time and agrees with the weekly review', () => {
    const a = build();
    const b = build();
    expect(JSON.stringify(a.sample)).toBe(JSON.stringify(b.sample));

    const r = a.sample.records;
    const dates = weekDates('2026-11-23', 1);
    const review = weekReview({
      dates,
      today: '2026-12-05',
      massUnit: 'lb',
      regimens: r.regimens!,
      planBlocks: r.planBlocks!,
      plannedDays: r.plannedDays!,
      scheduleTemplates: r.scheduleTemplates!,
      mealTemplates: new Map(r.mealTemplates!.map((m) => [m.id, m])),
      doseLogs: r.doseLogs!,
      mealLogs: r.mealLogs!,
      workoutLogs: r.workoutLogs!,
      cardioLogs: r.cardioLogs!,
      dailyLogs: r.dailyLogs!,
      checkIns: r.checkIns!,
    });
    expect(review.doses.planned).toBeGreaterThan(30);
    expect(review.doses.taken + review.doses.skipped).toBe(review.doses.planned);
    expect(review.meals.notLogged).toBe(0);
    expect(review.averages.days).toBe(7);
  });
});
