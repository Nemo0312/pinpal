// Arranges today's doses into a timeline: the day type's time blocks, standalone clock
// times, and an "any time" group. Pure, so it can be unit tested.
import type { ScheduleTemplate } from '@/domain';
import type { DoseRowData } from './DoseRow';

export type TimelineEntry =
  | {
      kind: 'block';
      key: string;
      time: string;
      end?: string;
      blockTypeId: string;
      label?: string;
      rows: DoseRowData[];
    }
  | { kind: 'time'; key: string; time: string; rows: DoseRowData[] };

export interface Timeline {
  entries: TimelineEntry[];
  anytime: DoseRowData[];
}

export function buildTimeline(
  rows: readonly DoseRowData[],
  template: ScheduleTemplate | undefined,
): Timeline {
  const placed = new Set<DoseRowData>();
  const entries: TimelineEntry[] = [];

  for (const block of template?.blocks ?? []) {
    // A dose sits in a block when it's linked to that block and has no time of its own.
    const inBlock = rows.filter(
      (r) =>
        !placed.has(r) && r.dose.blockTypeId === block.blockTypeId && r.dose.time === block.start,
    );
    inBlock.forEach((r) => placed.add(r));
    entries.push({
      kind: 'block',
      key: block.id,
      time: block.start,
      ...(block.end ? { end: block.end } : {}),
      blockTypeId: block.blockTypeId,
      ...(block.label ? { label: block.label } : {}),
      rows: inBlock,
    });
  }

  const byTime = new Map<string, DoseRowData[]>();
  for (const row of rows) {
    if (placed.has(row) || !row.dose.time) {
      continue;
    }
    byTime.set(row.dose.time, [...(byTime.get(row.dose.time) ?? []), row]);
    placed.add(row);
  }
  for (const [time, timed] of byTime) {
    entries.push({ kind: 'time', key: `time-${time}`, time, rows: timed });
  }

  return {
    entries: entries.toSorted((a, b) => a.time.localeCompare(b.time)),
    anytime: rows.filter((r) => !placed.has(r)),
  };
}
