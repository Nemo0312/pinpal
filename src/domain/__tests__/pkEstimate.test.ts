import { describe, expect, it } from 'vitest';
import {
  absorptionRate,
  amountAfterDose,
  eliminationRate,
  estimateAt,
  estimateSeries,
  findPkReference,
  modelRates,
  PK_REFERENCE,
  suggestedStepMs,
  timeToPeak,
} from '../index';

const DAY = 86_400_000;

describe('rates', () => {
  it('derives elimination from half-life', () => {
    expect(eliminationRate(7)).toBeCloseTo(Math.LN2 / 7, 12);
  });

  it('solves the absorption rate for a time to peak, on both branches', () => {
    const ke = eliminationRate(7.19); // 1/ke ≈ 10.4 days
    const fast = absorptionRate(ke, 1.3875);
    expect(fast).toBeGreaterThan(ke);
    expect(timeToPeak(fast, ke)).toBeCloseTo(1.3875, 6);
    const slow = absorptionRate(ke, 14);
    expect(slow).toBeLessThan(ke);
    expect(timeToPeak(slow, ke)).toBeCloseTo(14, 6);
  });
});

describe('single dose', () => {
  it('halves every half-life without an absorption phase', () => {
    const rates = modelRates({ halfLifeDays: 7, bioavailability: 0.5 });
    expect(amountAfterDose(100, 0, rates)).toBeCloseTo(50, 9);
    expect(amountAfterDose(100, 7, rates)).toBeCloseTo(25, 9);
    expect(amountAfterDose(100, 14, rates)).toBeCloseTo(12.5, 9);
    expect(amountAfterDose(100, -1, rates)).toBe(0);
  });

  it('peaks at the time to peak with an absorption phase', () => {
    const rates = modelRates({ halfLifeDays: 7.19, tmaxDays: 1.3875 });
    const peak = amountAfterDose(100, 1.3875, rates);
    expect(amountAfterDose(100, 0, rates)).toBe(0);
    expect(peak).toBeGreaterThan(amountAfterDose(100, 1.3, rates));
    expect(peak).toBeGreaterThan(amountAfterDose(100, 1.5, rates));
    // Hand check of the Bateman value at the peak.
    const { ke, ka } = rates;
    const expected =
      ((100 * ka!) / (ka! - ke)) * (Math.exp(-ke * 1.3875) - Math.exp(-ka! * 1.3875));
    expect(peak).toBeCloseTo(expected, 9);
  });
});

describe('repeated doses', () => {
  it('approach the textbook steady-state trough', () => {
    const halfLife = 7;
    const dose = 57.14;
    const doses = Array.from({ length: 200 }, (_, i) => ({ at: i * DAY, amount: dose }));
    const rates = modelRates({ halfLifeDays: halfLife });
    // Just before dose 200 (after 199 days of daily doses).
    const trough = estimateAt(doses.slice(0, 199), rates, 199 * DAY - 1);
    const r = Math.exp(-eliminationRate(halfLife));
    expect(trough).toBeCloseTo((dose * r) / (1 - r), 1);
  });

  it('builds a series on a regular step and ignores future doses', () => {
    const series = estimateSeries(
      [{ at: 2 * DAY, amount: 10 }],
      { halfLifeDays: 1 },
      0,
      4 * DAY,
      DAY,
    );
    expect(series.map((p) => p.value)).toEqual([0, 0, 10, 5, 2.5]);
  });

  it('picks a step that suits the half-life', () => {
    expect(suggestedStepMs(0.17)).toBeCloseTo((0.17 * DAY) / 6, 6); // about 41 minutes
    expect(suggestedStepMs(0.01)).toBe(15 * 60_000);
    expect(suggestedStepMs(30)).toBe(6 * 3_600_000);
  });
});

describe('reference data', () => {
  it('is loaded and validated, with missing values left empty', () => {
    expect(PK_REFERENCE.entries).toHaveLength(65);
    expect(PK_REFERENCE.author).toContain('SteroidPlotter');
    expect(findPkReference('testosterone-enanthate')).toMatchObject({
      halfLifeDays: 7.19,
      tmaxDays: 1.3875,
      bioavailability: 0.72,
    });
    expect(findPkReference('testosterone-test-base-sublingual')?.cmax).toBe(1132);
    expect(findPkReference('boldenone-cypionate')).toMatchObject({
      halfLifeDays: null,
      flags: ['copiedFromAnother', 'noHalfLife'],
    });
    expect(findPkReference('testosterone-suspension')?.flags).toContain('animalStudy');
  });
});
