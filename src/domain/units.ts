// Unit arithmetic for doses. Only conversions that are pure arithmetic are done here:
// mass units convert into each other; anything else (IU, mL, capsules) must match exactly.
import type { Mass, MassUnit, Quantity } from './common';
import type { Item } from './library';

/** Mass units as powers of ten of a gram, so conversions stay exact (1 mg = 1000 mcg). */
const MASS_EXPONENT: Record<string, number> = {
  g: 0,
  mg: -3,
  mcg: -6,
};

const ALIASES: Record<string, string> = {
  µg: 'mcg',
  ug: 'mcg',
  iu: 'IU',
  ml: 'mL',
};

/** Canonical spelling of a unit, e.g. "ML" → "mL", "µg" → "mcg". */
export function normalizeUnit(unit: string): string {
  const trimmed = unit.trim();
  const lower = trimmed.toLowerCase();
  return ALIASES[lower] ?? (lower in MASS_EXPONENT ? lower : trimmed);
}

export function sameUnit(a: string, b: string): boolean {
  return normalizeUnit(a) === normalizeUnit(b);
}

/** Converts an amount between units, or returns undefined when they aren't convertible. */
export function convertAmount(value: number, from: string, to: string): number | undefined {
  const f = normalizeUnit(from);
  const t = normalizeUnit(to);
  if (f === t) {
    return value;
  }
  const fromExp = MASS_EXPONENT[f];
  const toExp = MASS_EXPONENT[t];
  if (fromExp === undefined || toExp === undefined) {
    return undefined;
  }
  const shift = fromExp - toExp;
  return shift >= 0 ? value * 10 ** shift : value / 10 ** -shift;
}

/** Volume to draw for an injectable dose: dose ÷ concentration. */
export function injectionVolumeMl(
  dose: Quantity,
  item: Pick<Item, 'route' | 'strength'>,
): number | undefined {
  const strength = item.strength;
  if (item.route !== 'injection' || !strength || strength.per !== 'mL') {
    return undefined;
  }
  const amount = convertAmount(dose.value, dose.unit, strength.unit);
  return amount === undefined ? undefined : amount / strength.value;
}

/** Units on a U-100 insulin syringe (100 units = 1 mL). */
export function u100Units(volumeMl: number): number {
  return volumeMl * 100;
}

/** How many capsules/tablets/scoops one dose is, when the item's strength is per unit. */
export function unitsPerDose(dose: Quantity, item: Pick<Item, 'strength'>): number | undefined {
  const strength = item.strength;
  if (!strength || strength.per === 'mL' || strength.per === 'g') {
    return undefined;
  }
  const amount = convertAmount(dose.value, dose.unit, strength.unit);
  return amount === undefined ? undefined : amount / strength.value;
}

/** Rounds for display without trailing zeros: 57.142857 → "57.14", 2 → "2". */
export function formatNumber(value: number, maxDecimals = 2): string {
  const factor = 10 ** maxDecimals;
  return String(Math.round(value * factor) / factor);
}

/** Volumes need more precision when small: 0.29 mL, 0.075 mL. */
export function formatVolumeMl(volumeMl: number): string {
  return `${formatNumber(volumeMl, volumeMl < 0.1 ? 3 : 2)} mL`;
}

export function formatQuantity(q: Quantity): string {
  return `${formatNumber(q.value)} ${q.unit}`;
}

/** Exact by definition: 1 lb = 0.45359237 kg. */
export const KG_PER_LB = 0.45359237;

export function convertMass(mass: Mass, to: MassUnit): number {
  if (mass.unit === to) {
    return mass.value;
  }
  return to === 'kg' ? mass.value * KG_PER_LB : mass.value / KG_PER_LB;
}
