import { describe, expect, it } from 'vitest';
import {
  weekDates,
  weekReview,
  type DoseLog,
  type MealTemplate,
  type PlanBlock,
  type PlannedDay,
  type Regimen,
  type ScheduleTemplate,
  type WeekReviewInput,
} from '../index';

const NOW = '2026-12-07T08:00:00.000Z';
const id = (): string => crypto.randomUUID();
const TRAINING = id();
const REST = id();
const stamp = { createdAt: NOW, updatedAt: NOW };

// Week of Mon 7 Dec 2026; "today" is Wednesday the 9th.
const dates = weekDates('2026-12-07', 1);
const today = '2026-12-09';
const push = id();

const block: PlanBlock = {
  id: id(),
  name: 'Block',
  startDate: '2026-11-30',
  lengthWeeks: 8,
  // Mon/Wed/Fri training with a workout, the rest are rest days.
  weekPattern: { 0: REST, 1: TRAINING, 2: REST, 3: TRAINING, 4: REST, 5: TRAINING, 6: REST },
  workoutPattern: { 1: push, 3: push, 5: push },
  ...stamp,
};

const breakfast: MealTemplate = { id: id(), name: 'Oats', isCustom: true, items: [], ...stamp };
const swapMeal: MealTemplate = { id: id(), name: 'Eggs', isCustom: true, items: [], ...stamp };
const breakfastBlock = id();
const timeline: ScheduleTemplate = {
  id: id(),
  name: 'Training',
  isCustom: true,
  dayTypeId: TRAINING,
  blocks: [{ id: breakfastBlock, blockTypeId: id(), start: '08:00', mealTemplateId: breakfast.id }],
  ...stamp,
};

const daily: Regimen = {
  id: id(),
  itemId: id(),
  dose: { value: 10, unit: 'mg' },
  frequency: { type: 'daily' },
  slots: [{ time: '09:00' }],
  startDate: '2026-12-01',
  ...stamp,
};

function doseLog(date: string, status: DoseLog['status'], extra: Partial<DoseLog> = {}): DoseLog {
  return {
    id: id(),
    itemId: daily.itemId,
    regimenId: daily.id,
    scheduledFor: { date, slot: 0 },
    status,
    takenAt: `${date}T09:00:00+00:00`,
    dose: daily.dose,
    createdAt: NOW,
    ...extra,
  };
}

function input(overrides: Partial<WeekReviewInput> = {}): WeekReviewInput {
  return {
    dates,
    today,
    massUnit: 'lb',
    regimens: [daily],
    planBlocks: [block],
    plannedDays: [],
    scheduleTemplates: [timeline],
    mealTemplates: new Map([breakfast, swapMeal].map((m) => [m.id, m])),
    doseLogs: [],
    mealLogs: [],
    workoutLogs: [],
    cardioLogs: [],
    dailyLogs: [],
    checkIns: [],
    ...overrides,
  };
}

describe('weekReview', () => {
  it('counts doses up to today: logged, missed before today, still open today', () => {
    const taken = doseLog('2026-12-07', 'taken');
    // Corrected to skipped; only the correction counts.
    const wrong = doseLog('2026-12-08', 'taken');
    const fixed = doseLog('2026-12-08', 'skipped', { correctsLogId: wrong.id });
    const review = weekReview(input({ doseLogs: [taken, wrong, fixed] }));
    expect(review.reviewedDates).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
    expect(review.doses).toEqual({ planned: 3, taken: 1, skipped: 1, missed: 0, open: 1 });

    const later = weekReview(input({ today: '2026-12-20' }));
    expect(later.doses).toEqual({ planned: 7, taken: 0, skipped: 0, missed: 7, open: 0 });
  });

  it('counts planned meals, swaps included, by what was logged', () => {
    const swapped: PlannedDay = {
      id: id(),
      planBlockId: block.id,
      date: '2026-12-09',
      meals: [{ timeBlockId: breakfastBlock, mealTemplateId: swapMeal.id }],
      ...stamp,
    };
    const review = weekReview(
      input({
        plannedDays: [swapped],
        mealLogs: [
          {
            id: id(),
            date: '2026-12-07',
            timeBlockId: breakfastBlock,
            status: 'changed',
            notes: 'cheat meal',
            ...stamp,
          },
        ],
      }),
    );
    // Training days Mon and Wed have breakfast so far.
    expect(review.meals).toEqual({ planned: 2, eaten: 0, changed: 1, skipped: 0, notLogged: 1 });
  });

  it('separates planned workouts from unplanned ones and sums cardio', () => {
    const set = { exerciseId: id(), reps: 8 };
    const review = weekReview(
      input({
        workoutLogs: [
          { id: id(), date: '2026-12-07', sets: [set], ...stamp },
          { id: id(), date: '2026-12-08', sets: [set], ...stamp },
          // Opened but nothing logged.
          { id: id(), date: '2026-12-09', sets: [], ...stamp },
        ],
        cardioLogs: [
          { id: id(), date: '2026-12-08', durationMin: 30, fasted: true, ...stamp },
          { id: id(), date: '2026-12-09', durationMin: 20, fasted: false, ...stamp },
          { id: id(), date: '2026-12-11', durationMin: 45, fasted: false, ...stamp },
        ],
      }),
    );
    expect(review.workouts).toEqual({ planned: 2, done: 1, unplanned: 1 });
    expect(review.cardio).toEqual({ sessions: 2, minutes: 50, fasted: 1 });
  });

  it('averages the daily log and reports weight against the last earlier weigh-in', () => {
    const review = weekReview(
      input({
        dailyLogs: [
          { id: id(), date: '2026-12-07', sleepHours: 7, energy: 3, customValues: {}, ...stamp },
          { id: id(), date: '2026-12-08', sleepHours: 8, customValues: {}, ...stamp },
        ],
        checkIns: [
          {
            id: id(),
            date: '2026-11-30',
            weight: { value: 82, unit: 'kg' },
            customValues: {},
            ...stamp,
          },
          {
            id: id(),
            date: '2026-12-07',
            weight: { value: 180, unit: 'lb' },
            customValues: {},
            ...stamp,
          },
        ],
      }),
    );
    expect(review.averages).toEqual({ sleepHours: 7.5, energy: 3, days: 2 });
    expect(review.weight?.latest).toBe(180);
    expect(review.weight?.change).toBeCloseTo(180 - 82 / 0.45359237, 3);
  });

  it('counts nothing for a week that has not started', () => {
    const review = weekReview(input({ today: '2026-12-01' }));
    expect(review.reviewedDates).toEqual([]);
    expect(review.doses.planned).toBe(0);
    expect(review.weight).toBeUndefined();
  });
});
