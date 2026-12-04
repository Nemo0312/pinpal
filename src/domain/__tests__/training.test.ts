import { describe, expect, it } from 'vitest';
import {
  applyDayOverride,
  dayTypeFor,
  exerciseSessions,
  lastSessionBefore,
  personalRecords,
  summarizeSets,
  topSetSeries,
  weekDates,
  workoutFor,
  type PlanBlock,
  type PlannedDay,
  type WorkoutLog,
} from '../index';

const NOW = '2026-12-07T08:00:00.000Z';
const BENCH = crypto.randomUUID();
const CURL = crypto.randomUUID();
const PUSH = crypto.randomUUID();
const PULL = crypto.randomUUID();
const TRAINING = crypto.randomUUID();

function log(date: string, sets: WorkoutLog['sets']): WorkoutLog {
  return { id: crypto.randomUUID(), date, sets, createdAt: NOW, updatedAt: NOW };
}
const kg = (value: number) => ({ value, unit: 'kg' as const });

describe('weekDates', () => {
  it('starts on the chosen weekday', () => {
    expect(weekDates('2026-12-09', 1)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(weekDates('2026-12-09', 0)[0]).toBe('2026-12-06');
  });
});

describe('day overrides', () => {
  const block: PlanBlock = {
    id: crypto.randomUUID(),
    name: 'Block',
    startDate: '2026-12-07',
    lengthWeeks: 4,
    weekPattern: { '1': TRAINING },
    workoutPattern: { '1': PUSH },
    createdAt: NOW,
    updatedAt: NOW,
  };
  const base = { id: crypto.randomUUID(), planBlockId: block.id, date: '2026-12-07', now: NOW };

  it('falls back to the patterns field by field', () => {
    const swap = applyDayOverride(undefined, { workout: PULL }, base)!;
    expect(workoutFor('2026-12-07', [block], [swap])).toBe(PULL);
    expect(dayTypeFor('2026-12-07', [block], [swap])).toBe(TRAINING);
    expect(workoutFor('2026-12-07', [block], [])).toBe(PUSH);
  });

  it('can force a day without a workout and clear back to the pattern', () => {
    const off = applyDayOverride(undefined, { workout: 'none' }, base)!;
    expect(workoutFor('2026-12-07', [block], [off])).toBeUndefined();
    expect(applyDayOverride(off, { workout: null }, base)).toBeNull();
  });

  it('keeps other overrides when one is cleared', () => {
    const both: PlannedDay = applyDayOverride(
      undefined,
      { workout: PULL, dayTypeId: TRAINING },
      base,
    )!;
    const next = applyDayOverride(both, { dayTypeId: null }, base)!;
    expect(next.workoutTemplateId).toBe(PULL);
    expect(next.dayTypeId).toBeUndefined();
  });

  it('keeps a note on its own and drops it when cleared', () => {
    const noted = applyDayOverride(undefined, { notes: '  Cheat meal night ' }, base)!;
    expect(noted.notes).toBe('Cheat meal night');
    expect(applyDayOverride(noted, { notes: ' ' }, base)).toBeNull();
    const withWorkout = applyDayOverride(noted, { workout: PULL }, base)!;
    expect(applyDayOverride(withWorkout, { notes: null }, base)?.notes).toBeUndefined();
  });
});

describe('exercise history', () => {
  const logs = [
    log('2026-12-01', [
      { exerciseId: BENCH, reps: 10, load: kg(40), isWarmup: true },
      { exerciseId: BENCH, reps: 10, load: kg(60) },
      { exerciseId: BENCH, reps: 10, load: kg(60) },
      { exerciseId: BENCH, reps: 8, load: kg(65) },
      { exerciseId: CURL, reps: 12 },
    ]),
    log('2026-12-04', [
      { exerciseId: BENCH, reps: 6, load: kg(70) },
      { exerciseId: BENCH, reps: 12, load: kg(55) },
    ]),
    log('2026-12-06', [{ exerciseId: CURL, reps: 15 }]),
  ];

  it('lists working sets per session, newest first', () => {
    const sessions = exerciseSessions(logs, BENCH);
    expect(sessions.map((s) => s.date)).toEqual(['2026-12-04', '2026-12-01']);
    expect(sessions[1]!.sets).toHaveLength(3);
    expect(lastSessionBefore(logs, BENCH, '2026-12-04')?.date).toBe('2026-12-01');
    expect(lastSessionBefore(logs, BENCH, '2026-12-01')).toBeUndefined();
  });

  it('summarizes sets, grouping identical ones and converting units', () => {
    const [, first] = exerciseSessions(logs, BENCH);
    expect(summarizeSets(first!.sets, 'kg')).toBe('2 × 10 @ 60 kg, 1 × 8 @ 65 kg');
    expect(summarizeSets([{ exerciseId: BENCH, reps: 5, load: kg(100) }], 'lb')).toBe(
      '1 × 5 @ 220.5 lb',
    );
    expect(
      summarizeSets(
        [
          { exerciseId: CURL, reps: 12 },
          { exerciseId: CURL, reps: 12 },
        ],
        'kg',
      ),
    ).toBe('2 × 12');
  });

  it('finds the records', () => {
    const records = personalRecords(exerciseSessions(logs, BENCH), 'kg');
    expect(records.heaviest).toEqual({ date: '2026-12-04', reps: 6, load: 70 });
    expect(records.mostReps).toEqual({ date: '2026-12-04', reps: 12, load: 55 });
    expect(records.bestSetVolume).toMatchObject({ date: '2026-12-04', volume: 660 });
    expect(personalRecords(exerciseSessions(logs, CURL), 'kg').heaviest).toBeUndefined();
  });

  it('charts the heaviest set per session', () => {
    expect(topSetSeries(exerciseSessions(logs, BENCH), 'kg')).toEqual([
      { date: '2026-12-01', value: 65 },
      { date: '2026-12-04', value: 70 },
    ]);
  });
});
