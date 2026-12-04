// Turning check-ins into chart series. Data only: no targets, ranges or judgements.
import type { MassUnit } from './common';
import type { BiomarkerResult, CheckIn, DailyLog, LabEvent } from './logs';
import { convertMass } from './units';

export type CheckInMetric =
  { kind: 'weight'; unit: MassUnit } | { kind: 'bodyFat' } | { kind: 'field'; fieldId: string };

export interface SeriesPoint {
  date: string;
  value: number;
}

function valueOf(checkIn: CheckIn, metric: CheckInMetric): number | undefined {
  switch (metric.kind) {
    case 'weight':
      return checkIn.weight ? convertMass(checkIn.weight, metric.unit) : undefined;
    case 'bodyFat':
      return checkIn.bodyFatPct;
    case 'field': {
      const v = checkIn.customValues[metric.fieldId];
      return typeof v === 'number' ? v : undefined;
    }
  }
}

/** One point per date (the most recently updated check-in wins), oldest first. */
export function checkInSeries(checkIns: readonly CheckIn[], metric: CheckInMetric): SeriesPoint[] {
  const latestByDate = new Map<string, CheckIn>();
  for (const c of checkIns) {
    const current = latestByDate.get(c.date);
    if (!current || c.updatedAt > current.updatedAt) {
      latestByDate.set(c.date, c);
    }
  }
  return [...latestByDate.values()]
    .flatMap((c) => {
      const value = valueOf(c, metric);
      return value === undefined ? [] : [{ date: c.date, value }];
    })
    .toSorted((a, b) => a.date.localeCompare(b.date));
}

/** Mean of each point and the ones before it, once `window` points are available. */
export function trailingAverage(
  points: readonly SeriesPoint[],
  window: number,
): Array<number | undefined> {
  return points.map((_, i) => {
    if (i < window - 1) {
      return undefined;
    }
    const slice = points.slice(i - window + 1, i + 1);
    return slice.reduce((sum, p) => sum + p.value, 0) / window;
  });
}

/** First-to-last change, for a plain "since" summary. */
export function seriesChange(
  points: readonly SeriesPoint[],
): { from: SeriesPoint; to: SeriesPoint; delta: number } | undefined {
  const from = points[0];
  const to = points.at(-1);
  if (!from || !to || points.length < 2) {
    return undefined;
  }
  return { from, to, delta: to.value - from.value };
}

// --- Daily log ------------------------------------------------------------------

export type DailyMetric =
  | { kind: 'sleepHours' }
  | { kind: 'sleepQuality' }
  | { kind: 'energy' }
  | { kind: 'dailyField'; fieldId: string };

export function dailySeries(logs: readonly DailyLog[], metric: DailyMetric): SeriesPoint[] {
  return logs
    .flatMap((log) => {
      let value: unknown;
      switch (metric.kind) {
        case 'sleepHours':
          value = log.sleepHours;
          break;
        case 'sleepQuality':
          value = log.sleepQuality;
          break;
        case 'energy':
          value = log.energy;
          break;
        case 'dailyField':
          value = log.customValues[metric.fieldId];
          break;
      }
      return typeof value === 'number' ? [{ date: log.date, value }] : [];
    })
    .toSorted((a, b) => a.date.localeCompare(b.date));
}

// --- Labs -----------------------------------------------------------------------

export interface BiomarkerPoint extends SeriesPoint {
  result: BiomarkerResult;
  lab: LabEvent;
}

/**
 * A biomarker's results over time, oldest first. Only results in the most recent result's unit
 * are charted together; the rest are counted so the screen can say so.
 */
export function biomarkerSeries(
  results: readonly BiomarkerResult[],
  labs: readonly LabEvent[],
  biomarkerId: string,
): { unit?: string; points: BiomarkerPoint[]; otherUnits: number } {
  const labById = new Map(labs.map((l) => [l.id, l]));
  const all = results
    .flatMap((result) => {
      const lab = labById.get(result.labEventId);
      return result.biomarkerId === biomarkerId && lab
        ? [{ date: lab.date, value: result.value, result, lab }]
        : [];
    })
    .toSorted((a, b) => a.date.localeCompare(b.date));
  const unit = all.at(-1)?.result.unit;
  const points = all.filter((p) => p.result.unit === unit);
  return { ...(unit ? { unit } : {}), points, otherUnits: all.length - points.length };
}
