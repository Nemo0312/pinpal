import { describe, expect, it } from 'vitest';
import type { PlanBlock } from '../plan';
import {
  blockProgress,
  endBlockEarly,
  endDate,
  extendBlock,
  overlappingBlocks,
  PlanBlockError,
  plannedEndDate,
} from '../planBlock';

const NOW = '2026-12-04T09:00:00.000Z';

function block(overrides: Partial<PlanBlock> = {}): PlanBlock {
  return {
    id: crypto.randomUUID(),
    name: 'Block',
    startDate: '2026-12-07',
    lengthWeeks: 12,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('plan block dates', () => {
  it('computes the inclusive planned end date', () => {
    expect(plannedEndDate(block({ lengthWeeks: 1 }))).toBe('2026-12-13');
    expect(plannedEndDate(block({ lengthWeeks: 12 }))).toBe('2027-02-28');
  });

  it('crosses daylight-saving changes without drifting', () => {
    expect(plannedEndDate(block({ startDate: '2026-03-02', lengthWeeks: 4 }))).toBe('2026-03-29');
  });

  it('uses the early end date when set', () => {
    expect(endDate(block({ endedOn: '2026-12-20' }))).toBe('2026-12-20');
  });
});

describe('blockProgress', () => {
  const b = block();

  it('reports upcoming blocks', () => {
    expect(blockProgress(b, '2026-12-04')).toEqual({ status: 'upcoming', startsInDays: 3 });
  });

  it('reports the current week and day', () => {
    expect(blockProgress(b, '2026-12-07')).toEqual({
      status: 'active',
      week: 1,
      totalWeeks: 12,
      dayOfBlock: 1,
    });
    expect(blockProgress(b, '2026-12-14')).toMatchObject({ week: 2, dayOfBlock: 8 });
    expect(blockProgress(b, '2027-02-28')).toMatchObject({ week: 12, dayOfBlock: 84 });
  });

  it('reports finished blocks, including early ends', () => {
    expect(blockProgress(b, '2027-03-01')).toEqual({ status: 'finished', endedEarly: false });
    expect(blockProgress(block({ endedOn: '2026-12-20' }), '2026-12-21')).toEqual({
      status: 'finished',
      endedEarly: true,
    });
  });
});

describe('extend and end early', () => {
  it('extends by whole weeks up to the maximum', () => {
    expect(extendBlock(block(), 4, NOW).lengthWeeks).toBe(16);
    expect(() => extendBlock(block(), 0, NOW)).toThrow(PlanBlockError);
    expect(() => extendBlock(block({ lengthWeeks: 100 }), 5, NOW)).toThrow(PlanBlockError);
    expect(() => extendBlock(block({ endedOn: '2026-12-20' }), 1, NOW)).toThrow(PlanBlockError);
  });

  it('ends early only within the block', () => {
    expect(endBlockEarly(block(), '2026-12-20', NOW).endedOn).toBe('2026-12-20');
    expect(() => endBlockEarly(block(), '2026-12-01', NOW)).toThrow(PlanBlockError);
    expect(() => endBlockEarly(block(), '2027-03-01', NOW)).toThrow(PlanBlockError);
  });
});

describe('overlappingBlocks', () => {
  const existing = block({ startDate: '2026-12-07', lengthWeeks: 4 }); // ends 2027-01-03

  it('finds overlaps and ignores adjacent blocks', () => {
    expect(
      overlappingBlocks([existing], block({ startDate: '2027-01-03', lengthWeeks: 2 })),
    ).toEqual([existing]);
    expect(
      overlappingBlocks([existing], block({ startDate: '2027-01-04', lengthWeeks: 2 })),
    ).toEqual([]);
  });

  it('respects early ends and ignores the block itself', () => {
    const ended = { ...existing, endedOn: '2026-12-13' };
    expect(overlappingBlocks([ended], block({ startDate: '2026-12-14' }))).toEqual([]);
    expect(overlappingBlocks([existing], existing)).toEqual([]);
  });
});
