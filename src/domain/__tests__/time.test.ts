import { describe, expect, it } from 'vitest';
import { localDateOf, localIsoDateTime, localTimeOfDay, toDateTimeLocalValue } from '../time';

describe('local time helpers', () => {
  it('keeps the local calendar date late at night', () => {
    const lateEvening = new Date(2026, 11, 7, 23, 30); // local time
    const iso = localIsoDateTime(lateEvening);
    expect(localDateOf(iso)).toBe('2026-12-07');
    expect(new Date(iso).getTime()).toBe(lateEvening.getTime());
    expect(localTimeOfDay(lateEvening)).toBe('23:30');
    expect(toDateTimeLocalValue(lateEvening)).toBe('2026-12-07T23:30');
  });
});
