import { describe, expect, it } from 'vitest';
import {
  buildReminderCalendar,
  convertAmount,
  dayTypeFor,
  daysLeft,
  dosesPerWeek,
  doseStatus,
  doseUsage,
  effectiveDoseLogs,
  formatVolumeMl,
  frequencyMatches,
  injectionVolumeMl,
  logForScheduledDose,
  normalizeUnit,
  plannedDailyUse,
  REMINDER_TITLE,
  scheduleForDate,
  scheduleForRange,
  stockInUse,
  stockLevel,
  u100Units,
  type DoseLog,
  type Frequency,
  type Item,
  type PlanBlock,
  type PlannedDay,
  type Regimen,
  type ScheduleTemplate,
  type Stock,
} from '../index';

const NOW = '2026-12-07T08:00:00.000Z';
const TRAINING = crypto.randomUUID();
const REST = crypto.randomUUID();
const INJECTION_BLOCK = crypto.randomUUID();
const BREAKFAST_BLOCK = crypto.randomUUID();

const injectable: Item = {
  id: crypto.randomUUID(),
  name: 'Compound A',
  isCustom: true,
  kind: 'compound',
  route: 'injection',
  strength: { value: 200, unit: 'mg', per: 'mL' },
  createdAt: NOW,
  updatedAt: NOW,
};

const capsules: Item = {
  id: crypto.randomUUID(),
  name: 'Supplement B',
  isCustom: true,
  kind: 'supplement',
  route: 'oral',
  strength: { value: 500, unit: 'mg', per: 'capsule' },
  createdAt: NOW,
  updatedAt: NOW,
};

function regimen(overrides: Partial<Regimen> = {}): Regimen {
  return {
    id: crypto.randomUUID(),
    itemId: injectable.id,
    dose: { value: 400 / 7, unit: 'mg' },
    frequency: { type: 'daily' },
    slots: [{}],
    startDate: '2026-12-01',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function log(overrides: Partial<DoseLog> = {}): DoseLog {
  return {
    id: crypto.randomUUID(),
    itemId: injectable.id,
    status: 'taken',
    takenAt: '2026-12-07T22:00:00+00:00',
    dose: { value: 400 / 7, unit: 'mg' },
    createdAt: NOW,
    ...overrides,
  };
}

describe('units', () => {
  it('normalizes spellings', () => {
    expect(normalizeUnit(' ML ')).toBe('mL');
    expect(normalizeUnit('µg')).toBe('mcg');
    expect(normalizeUnit('iu')).toBe('IU');
    expect(normalizeUnit('Capsule')).toBe('Capsule');
  });

  it('converts between mass units exactly and refuses anything else', () => {
    expect(convertAmount(1, 'mg', 'mcg')).toBe(1000);
    expect(convertAmount(250, 'mcg', 'mg')).toBe(0.25);
    expect(convertAmount(2, 'g', 'mg')).toBe(2000);
    expect(convertAmount(2, 'IU', 'mg')).toBeUndefined();
    expect(convertAmount(2, 'IU', 'iu')).toBe(2);
  });

  it('calculates injection volume from concentration', () => {
    const ml = injectionVolumeMl({ value: 400 / 7, unit: 'mg' }, injectable)!;
    expect(ml).toBeCloseTo(0.2857, 4);
    expect(formatVolumeMl(ml)).toBe('0.29 mL');
    expect(u100Units(ml)).toBeCloseTo(28.57, 2);
    expect(injectionVolumeMl({ value: 2, unit: 'IU' }, injectable)).toBeUndefined();
    expect(injectionVolumeMl({ value: 500, unit: 'mg' }, capsules)).toBeUndefined();
    expect(formatVolumeMl(0.075)).toBe('0.075 mL');
  });
});

describe('frequencies', () => {
  it.each<[string, Frequency, string, string | undefined, boolean]>([
    ['daily', { type: 'daily' }, '2026-12-08', undefined, true],
    [
      'every other day on',
      { type: 'everyOtherDay', anchorDate: '2026-12-07' },
      '2026-12-09',
      undefined,
      true,
    ],
    [
      'every other day off',
      { type: 'everyOtherDay', anchorDate: '2026-12-07' },
      '2026-12-08',
      undefined,
      false,
    ],
    [
      'every other day before anchor',
      { type: 'everyOtherDay', anchorDate: '2026-12-07' },
      '2026-12-05',
      undefined,
      true,
    ],
    [
      'every 3 days',
      { type: 'everyNDays', n: 3, anchorDate: '2026-12-07' },
      '2026-12-10',
      undefined,
      true,
    ],
    [
      'every 3 days off',
      { type: 'everyNDays', n: 3, anchorDate: '2026-12-07' },
      '2026-12-09',
      undefined,
      false,
    ],
    ['training days', { type: 'dayTypes', dayTypeIds: [TRAINING] }, '2026-12-08', TRAINING, true],
    [
      'training days on rest',
      { type: 'dayTypes', dayTypeIds: [TRAINING] },
      '2026-12-08',
      REST,
      false,
    ],
    [
      'training days, no type',
      { type: 'dayTypes', dayTypeIds: [TRAINING] },
      '2026-12-08',
      undefined,
      false,
    ],
    ['Mon/Thu on Monday', { type: 'weekdays', days: [1, 4] }, '2026-12-07', undefined, true],
    ['Mon/Thu on Tuesday', { type: 'weekdays', days: [1, 4] }, '2026-12-08', undefined, false],
    ['as needed', { type: 'asNeeded' }, '2026-12-08', undefined, false],
  ])('%s', (_, frequency, date, dayType, expected) => {
    expect(frequencyMatches(frequency, date, dayType)).toBe(expected);
  });
});

describe('dayTypeFor', () => {
  const block: PlanBlock = {
    id: crypto.randomUUID(),
    name: 'Block',
    startDate: '2026-12-07', // a Monday
    lengthWeeks: 4,
    weekPattern: { '1': REST, '2': TRAINING },
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('uses the weekly pattern of the covering block', () => {
    expect(dayTypeFor('2026-12-07', [block], [])).toBe(REST);
    expect(dayTypeFor('2026-12-08', [block], [])).toBe(TRAINING);
    expect(dayTypeFor('2026-12-09', [block], [])).toBeUndefined();
    expect(dayTypeFor('2027-02-02', [block], [])).toBeUndefined();
  });

  it('lets a planned day override the pattern', () => {
    const override: PlannedDay = {
      id: crypto.randomUUID(),
      planBlockId: block.id,
      date: '2026-12-08',
      dayTypeId: REST,
      meals: [],
      createdAt: NOW,
      updatedAt: NOW,
    };
    expect(dayTypeFor('2026-12-08', [block], [override])).toBe(REST);
  });
});

describe('scheduleForDate', () => {
  const template: ScheduleTemplate = {
    id: crypto.randomUUID(),
    name: 'Training timeline',
    isCustom: true,
    dayTypeId: TRAINING,
    blocks: [
      { id: crypto.randomUUID(), blockTypeId: BREAKFAST_BLOCK, start: '10:30' },
      { id: crypto.randomUUID(), blockTypeId: INJECTION_BLOCK, start: '22:00' },
    ],
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('resolves times from slots and blocks, and sorts untimed doses last', () => {
    const split = regimen({
      itemId: capsules.id,
      slots: [{ blockTypeId: BREAKFAST_BLOCK }, { time: '19:30' }],
    });
    const untimed = regimen();
    const atInjection = regimen({ slots: [{ blockTypeId: INJECTION_BLOCK }] });
    const doses = scheduleForDate([untimed, split, atInjection], '2026-12-08', TRAINING, template);
    expect(doses.map((d) => [d.regimenId, d.slot, d.time])).toEqual([
      [split.id, 0, '10:30'],
      [split.id, 1, '19:30'],
      [atInjection.id, 0, '22:00'],
      [untimed.id, 0, undefined],
    ]);
  });

  it('respects start and end dates', () => {
    const ended = regimen({ startDate: '2026-12-01', endDate: '2026-12-05' });
    const future = regimen({ startDate: '2026-12-20' });
    expect(scheduleForDate([ended, future], '2026-12-08', undefined, undefined)).toEqual([]);
  });

  it('builds ranges using each day’s type', () => {
    const block: PlanBlock = {
      id: crypto.randomUUID(),
      name: 'Block',
      startDate: '2026-12-07',
      lengthWeeks: 1,
      weekPattern: { '2': TRAINING, '3': TRAINING },
      createdAt: NOW,
      updatedAt: NOW,
    };
    const gh = regimen({ frequency: { type: 'dayTypes', dayTypeIds: [TRAINING] } });
    const doses = scheduleForRange(
      { regimens: [gh], planBlocks: [block], plannedDays: [], scheduleTemplates: [template] },
      '2026-12-07',
      7,
    );
    expect(doses.map((d) => d.date)).toEqual(['2026-12-08', '2026-12-09']);
  });
});

describe('dose logs and status', () => {
  const r = regimen({ slots: [{ time: '22:00' }] });
  const scheduled = scheduleForDate([r], '2026-12-07', undefined, undefined)[0]!;
  const ctx = (nowTime: string, today = '2026-12-07') => ({
    today,
    nowTime,
    overdueAfterMinutes: 60,
  });

  it('applies replacing and voiding corrections', () => {
    const original = log();
    const replacement = log({ correctsLogId: original.id, dose: { value: 60, unit: 'mg' } });
    expect(effectiveDoseLogs([original, replacement])).toEqual([replacement]);
    const voiding = log({ correctsLogId: replacement.id, voided: true });
    expect(effectiveDoseLogs([original, replacement, voiding])).toEqual([]);
  });

  it('matches logs to scheduled doses by regimen, date and slot', () => {
    const taken = log({ regimenId: r.id, scheduledFor: { date: '2026-12-07', slot: 0 } });
    const otherDay = log({ regimenId: r.id, scheduledFor: { date: '2026-12-06', slot: 0 } });
    expect(logForScheduledDose(scheduled, [otherDay, taken])).toBe(taken);
    expect(logForScheduledDose(scheduled, [otherDay])).toBeUndefined();
  });

  it('derives status from the log and the time of day', () => {
    expect(doseStatus(scheduled, undefined, ctx('21:00'))).toBe('upcoming');
    expect(doseStatus(scheduled, undefined, ctx('22:30'))).toBe('due');
    expect(doseStatus(scheduled, undefined, ctx('23:01'))).toBe('overdue');
    expect(doseStatus(scheduled, undefined, ctx('09:00', '2026-12-08'))).toBe('missed');
    expect(doseStatus(scheduled, undefined, ctx('09:00', '2026-12-06'))).toBe('upcoming');
    expect(doseStatus(scheduled, log({ status: 'skipped' }), ctx('23:30'))).toBe('skipped');
    const anytime = { ...scheduled, time: undefined };
    expect(doseStatus(anytime, undefined, ctx('23:30'))).toBe('anytime');
  });
});

describe('stock', () => {
  const vial: Stock = {
    id: crypto.randomUUID(),
    itemId: injectable.id,
    size: { value: 10, unit: 'mL' },
    openedOn: '2026-12-01',
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('converts doses into the stock’s unit', () => {
    expect(doseUsage({ value: 200, unit: 'mg' }, injectable, 'mL')).toBe(1);
    expect(doseUsage({ value: 1, unit: 'g' }, capsules, 'capsule')).toBe(2);
    expect(doseUsage({ value: 1, unit: 'g' }, capsules, 'mg')).toBe(1000);
    expect(doseUsage({ value: 2, unit: 'IU' }, injectable, 'mL')).toBeUndefined();
  });

  it('subtracts taken doses since opening and counts unconvertible ones', () => {
    const logs = [
      log({ dose: { value: 200, unit: 'mg' }, takenAt: '2026-12-02T22:00:00Z' }),
      log({ dose: { value: 100, unit: 'mg' }, takenAt: '2026-12-03T22:00:00Z', volumeMl: 0.5 }),
      log({ dose: { value: 200, unit: 'mg' }, takenAt: '2026-11-30T22:00:00Z' }), // before opening
      log({ dose: { value: 200, unit: 'mg' }, status: 'skipped' }),
      log({ dose: { value: 2, unit: 'IU' } }),
    ];
    expect(stockLevel(vial, injectable, logs)).toMatchObject({
      used: 1.5,
      remaining: 8.5,
      uncounted: 1,
    });
  });

  it('picks the oldest open container and counts spares', () => {
    const newer = { ...vial, id: crypto.randomUUID(), openedOn: '2026-12-05' };
    const spare = { ...vial, id: crypto.randomUUID(), openedOn: undefined };
    const done = { ...vial, id: crypto.randomUUID(), finishedOn: '2026-12-02' };
    expect(stockInUse([newer, vial, spare, done])).toEqual({ current: vial, unopened: 1 });
  });

  it('projects days left from the planned schedule', () => {
    const r = regimen({ dose: { value: 400 / 7, unit: 'mg' } });
    const doses = scheduleForRange(
      { regimens: [r], planBlocks: [], plannedDays: [], scheduleTemplates: [] },
      '2026-12-07',
      28,
    );
    const perDay = plannedDailyUse(doses, injectable, 'mL', 28)!;
    expect(perDay).toBeCloseTo(0.2857, 4);
    expect(daysLeft(8.5, perDay)).toBe(29);
    expect(daysLeft(8.5, undefined)).toBeUndefined();
  });
});

describe('calendar export', () => {
  it('creates one neutral event per timed moment', () => {
    const r1 = regimen({ slots: [{ time: '22:00' }] });
    const r2 = regimen({ itemId: capsules.id, slots: [{ time: '22:00' }, {}] });
    const doses = scheduleForRange(
      { regimens: [r1, r2], planBlocks: [], plannedDays: [], scheduleTemplates: [] },
      '2026-12-07',
      2,
    );
    const ics = buildReminderCalendar(doses, NOW);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART:20261207T220000');
    expect(ics).toContain('DTSTART:20261208T220000');
    expect(ics).toContain(`SUMMARY:${REMINDER_TITLE}`);
    expect(ics).not.toMatch(/Compound|Supplement|mg/);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((line) => line.length <= 75)).toBe(true);
  });
});

describe('dosesPerWeek', () => {
  it.each<[string, Frequency, number, number | undefined]>([
    ['daily', { type: 'daily' }, 1, 7],
    ['twice daily', { type: 'daily' }, 2, 14],
    ['every other day', { type: 'everyOtherDay', anchorDate: '2026-12-07' }, 1, 3.5],
    ['every 3 days', { type: 'everyNDays', n: 3, anchorDate: '2026-12-07' }, 1, 7 / 3],
    ['Mon and Thu', { type: 'weekdays', days: [1, 4] }, 1, 2],
    ['day types', { type: 'dayTypes', dayTypeIds: [crypto.randomUUID()] }, 1, undefined],
    ['as needed', { type: 'asNeeded' }, 1, undefined],
  ])('%s', (_label, frequency, slots, expected) => {
    expect(dosesPerWeek(frequency, slots)).toBe(expected);
  });
});
