// Turning check-ins into chart series. Data only: no targets, ranges or judgements.
import type { MassUnit } from './common';
import type { CheckIn } from './logs';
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
