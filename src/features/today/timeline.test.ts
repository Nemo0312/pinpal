import { describe, expect, it } from 'vitest';
import type { Item, ScheduledDose, ScheduleTemplate } from '@/domain';
import type { DoseRowData } from './DoseRow';
import { buildTimeline } from './timeline';

const NOW = '2026-12-07T08:00:00.000Z';
const BREAKFAST = crypto.randomUUID();
const GYM = crypto.randomUUID();
const item: Item = {
  id: crypto.randomUUID(),
  name: 'X',
  isCustom: true,
  kind: 'supplement',
  route: 'oral',
  createdAt: NOW,
  updatedAt: NOW,
};

function row(dose: Partial<ScheduledDose>): DoseRowData {
  return {
    dose: {
      regimenId: crypto.randomUUID(),
      itemId: item.id,
      date: '2026-12-07',
      slot: 0,
      dose: { value: 1, unit: 'g' },
      ...dose,
    },
    item,
    log: undefined,
    status: 'upcoming',
  };
}

const template: ScheduleTemplate = {
  id: crypto.randomUUID(),
  name: 'Training day schedule',
  isCustom: true,
  dayTypeId: crypto.randomUUID(),
  blocks: [
    { id: 'gym', blockTypeId: GYM, start: '17:30', end: '19:30' },
    { id: 'breakfast', blockTypeId: BREAKFAST, start: '10:30' },
  ],
  createdAt: NOW,
  updatedAt: NOW,
};

describe('buildTimeline', () => {
  it('places block-linked doses in their block, timed doses at their time, the rest last', () => {
    const withBreakfast = row({ blockTypeId: BREAKFAST, time: '10:30' });
    const ownTime = row({ blockTypeId: BREAKFAST, time: '09:00' }); // its own time wins
    const atTen = row({ time: '22:00' });
    const alsoAtTen = row({ time: '22:00' });
    const anytime = row({});
    const timeline = buildTimeline([withBreakfast, ownTime, atTen, alsoAtTen, anytime], template);

    expect(timeline.entries.map((e) => [e.kind, e.time, e.rows.length])).toEqual([
      ['time', '09:00', 1],
      ['block', '10:30', 1],
      ['block', '17:30', 0],
      ['time', '22:00', 2],
    ]);
    expect(timeline.entries[1]!.rows[0]).toBe(withBreakfast);
    expect(timeline.anytime).toEqual([anytime]);
  });

  it('works without a template', () => {
    const timeline = buildTimeline([row({ time: '08:00' }), row({})], undefined);
    expect(timeline.entries).toHaveLength(1);
    expect(timeline.anytime).toHaveLength(1);
  });
});
