import { describe, expect, it } from 'vitest';
import {
  biomarkerSeries,
  checkInSeries,
  convertMass,
  dailySeries,
  seriesChange,
  trailingAverage,
  type BiomarkerResult,
  type CheckIn,
  type DailyLog,
  type LabEvent,
} from '../index';

const WAIST = crypto.randomUUID();

function checkIn(date: string, overrides: Partial<CheckIn> = {}): CheckIn {
  return {
    id: crypto.randomUUID(),
    date,
    customValues: {},
    createdAt: `${date}T08:00:00.000Z`,
    updatedAt: `${date}T08:00:00.000Z`,
    ...overrides,
  };
}

describe('convertMass', () => {
  it('converts exactly between kg and lb', () => {
    expect(convertMass({ value: 100, unit: 'kg' }, 'kg')).toBe(100);
    expect(convertMass({ value: 1, unit: 'lb' }, 'kg')).toBe(0.45359237);
    expect(convertMass({ value: 80, unit: 'kg' }, 'lb')).toBeCloseTo(176.37, 2);
  });
});

describe('checkInSeries', () => {
  const data = [
    checkIn('2026-12-14', { weight: { value: 80, unit: 'kg' }, customValues: { [WAIST]: 81 } }),
    checkIn('2026-12-07', { weight: { value: 176.8, unit: 'lb' }, bodyFatPct: 14 }),
    checkIn('2026-12-21', { notes: 'no weight' }),
  ];

  it('sorts by date, converts units and skips missing values', () => {
    const lb = checkInSeries(data, { kind: 'weight', unit: 'lb' });
    expect(lb.map((p) => p.date)).toEqual(['2026-12-07', '2026-12-14']);
    expect(lb[0]!.value).toBe(176.8);
    expect(lb[1]!.value).toBeCloseTo(176.37, 2);
    expect(checkInSeries(data, { kind: 'bodyFat' })).toEqual([{ date: '2026-12-07', value: 14 }]);
    expect(checkInSeries(data, { kind: 'field', fieldId: WAIST })).toEqual([
      { date: '2026-12-14', value: 81 },
    ]);
  });

  it('keeps the latest check-in when a date has several', () => {
    const older = checkIn('2026-12-07', { weight: { value: 80, unit: 'kg' } });
    const newer = checkIn('2026-12-07', {
      weight: { value: 79.5, unit: 'kg' },
      updatedAt: '2026-12-07T20:00:00.000Z',
    });
    expect(checkInSeries([newer, older], { kind: 'weight', unit: 'kg' })).toEqual([
      { date: '2026-12-07', value: 79.5 },
    ]);
  });
});

describe('trailingAverage and seriesChange', () => {
  const points = [80, 81, 82, 80].map((value, i) => ({ date: `2026-12-0${i + 1}`, value }));

  it('averages over a window once enough points exist', () => {
    expect(trailingAverage(points, 3)).toEqual([undefined, undefined, 81, 81]);
  });

  it('reports first-to-last change', () => {
    expect(seriesChange(points)).toMatchObject({ delta: 0 });
    expect(seriesChange(points.slice(0, 1))).toBeUndefined();
  });
});

describe('daily and lab series', () => {
  const NOW = '2026-12-08T08:00:00.000Z';
  const MOOD = crypto.randomUUID();
  const log = (date: string, o: Partial<DailyLog> = {}): DailyLog => ({
    id: crypto.randomUUID(),
    date,
    customValues: {},
    createdAt: NOW,
    updatedAt: NOW,
    ...o,
  });

  it('charts sleep, energy and custom daily fields', () => {
    const logs = [
      log('2026-12-08', { sleepHours: 7.5, energy: 4, customValues: { [MOOD]: 3 } }),
      log('2026-12-07', { sleepHours: 6 }),
    ];
    expect(dailySeries(logs, { kind: 'sleepHours' }).map((p) => p.value)).toEqual([6, 7.5]);
    expect(dailySeries(logs, { kind: 'energy' })).toEqual([{ date: '2026-12-08', value: 4 }]);
    expect(dailySeries(logs, { kind: 'dailyField', fieldId: MOOD })).toHaveLength(1);
  });

  it('charts a biomarker in its latest unit and counts the rest', () => {
    const marker = crypto.randomUUID();
    const lab = (date: string): LabEvent => ({
      id: crypto.randomUUID(),
      name: 'Panel',
      date,
      createdAt: NOW,
      updatedAt: NOW,
    });
    const [a, b, c] = [lab('2026-10-01'), lab('2026-11-01'), lab('2026-12-01')];
    const result = (labId: string, value: number, unit: string): BiomarkerResult => ({
      id: crypto.randomUUID(),
      labEventId: labId,
      biomarkerId: marker,
      value,
      unit,
      createdAt: NOW,
    });
    const series = biomarkerSeries(
      [result(c.id, 900, 'ng/dL'), result(a.id, 25, 'nmol/L'), result(b.id, 850, 'ng/dL')],
      [a, b, c],
      marker,
    );
    expect(series.unit).toBe('ng/dL');
    expect(series.points.map((p) => [p.date, p.value])).toEqual([
      ['2026-11-01', 850],
      ['2026-12-01', 900],
    ]);
    expect(series.otherUnits).toBe(1);
  });
});
