// Level estimates: a one-compartment model with first-order elimination and, when a time to
// peak is known, first-order absorption (the Bateman function). Each dose contributes
// independently and contributions add up (superposition).
//
// This estimates the AMOUNT of drug in the body in the dose's unit, from parameters the user
// chose. It is not a blood concentration, not a measurement, and makes no judgement.

const LN2 = Math.log(2);
const DAY_MS = 86_400_000;

export interface EstimateParams {
  halfLifeDays: number;
  tmaxDays?: number | undefined;
  bioavailability?: number | undefined;
}

export interface DoseEvent {
  /** Epoch milliseconds. */
  at: number;
  amount: number;
}

export interface EstimatePoint {
  t: number;
  value: number;
}

/** Elimination rate constant, per day. */
export function eliminationRate(halfLifeDays: number): number {
  return LN2 / halfLifeDays;
}

/** Time to peak (days) of the Bateman curve for given rates. */
export function timeToPeak(ka: number, ke: number): number {
  return Math.abs(ka - ke) < 1e-12 * ke ? 1 / ke : Math.log(ka / ke) / (ka - ke);
}

/**
 * The absorption rate constant (per day) that gives the requested time to peak.
 * tmax below 1/ke has a solution with ka > ke (the usual case); above it, ka < ke
 * ("flip-flop" kinetics, where absorption sets the decline).
 */
export function absorptionRate(ke: number, tmaxDays: number): number {
  const limit = 1 / ke;
  if (Math.abs(tmaxDays - limit) < 1e-9 * limit) {
    return ke * (1 + 1e-6);
  }
  // timeToPeak decreases as ka increases on both branches, so bisect in log space.
  let [lo, hi] = tmaxDays < limit ? [ke * (1 + 1e-12), ke * 1e9] : [ke * 1e-9, ke * (1 - 1e-12)];
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi);
    if (timeToPeak(mid, ke) > tmaxDays) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.sqrt(lo * hi);
}

export interface ModelRates {
  ke: number;
  ka?: number;
  bioavailability: number;
}

export function modelRates(params: EstimateParams): ModelRates {
  const ke = eliminationRate(params.halfLifeDays);
  return {
    ke,
    ...(params.tmaxDays ? { ka: absorptionRate(ke, params.tmaxDays) } : {}),
    bioavailability: params.bioavailability ?? 1,
  };
}

/** Amount remaining `tDays` after a single dose. */
export function amountAfterDose(dose: number, tDays: number, rates: ModelRates): number {
  if (tDays < 0) {
    return 0;
  }
  const { ke, ka, bioavailability: f } = rates;
  if (ka === undefined) {
    return f * dose * Math.exp(-ke * tDays);
  }
  if (Math.abs(ka - ke) < 1e-12 * ke) {
    return f * dose * ke * tDays * Math.exp(-ke * tDays);
  }
  return ((f * dose * ka) / (ka - ke)) * (Math.exp(-ke * tDays) - Math.exp(-ka * tDays));
}

export function estimateAt(doses: readonly DoseEvent[], rates: ModelRates, at: number): number {
  let total = 0;
  for (const dose of doses) {
    if (dose.at <= at) {
      total += amountAfterDose(dose.amount, (at - dose.at) / DAY_MS, rates);
    }
  }
  return total;
}

/** A time step fine enough to show the shape: a sixth of the half-life, between 15 min and 6 h. */
export function suggestedStepMs(halfLifeDays: number): number {
  const sixth = (halfLifeDays * DAY_MS) / 6;
  return Math.min(6 * 3_600_000, Math.max(15 * 60_000, sixth));
}

export function estimateSeries(
  doses: readonly DoseEvent[],
  params: EstimateParams,
  from: number,
  to: number,
  stepMs = suggestedStepMs(params.halfLifeDays),
): EstimatePoint[] {
  const rates = modelRates(params);
  const sorted = doses.toSorted((a, b) => a.at - b.at);
  const points: EstimatePoint[] = [];
  for (let t = from; t <= to; t += stepMs) {
    points.push({ t, value: estimateAt(sorted, rates, t) });
  }
  return points;
}
