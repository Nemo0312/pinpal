// What's left in a vial or bottle, worked out from logged doses.
import type { Item } from './library';
import type { DoseLog, Stock } from './logs';
import type { ScheduledDose } from './dosing';
import { convertAmount, injectionVolumeMl, normalizeUnit, unitsPerDose } from './units';

/** How much of the stock's unit one dose uses, or undefined if the units don't line up. */
export function doseUsage(
  dose: DoseLog['dose'],
  item: Pick<Item, 'route' | 'strength'>,
  stockUnit: string,
  loggedVolumeMl?: number,
): number | undefined {
  const unit = normalizeUnit(stockUnit);
  if (unit === 'mL') {
    return loggedVolumeMl ?? injectionVolumeMl(dose, item);
  }
  const direct = convertAmount(dose.value, dose.unit, unit);
  if (direct !== undefined) {
    return direct;
  }
  // e.g. stock counted in capsules, dose in mg, strength 500 mg per capsule.
  if (item.strength && normalizeUnit(item.strength.per) === unit) {
    return unitsPerDose(dose, item);
  }
  return undefined;
}

export interface StockLevel {
  stock: Stock;
  used: number;
  remaining: number;
  /** Logged doses whose amount couldn't be converted into the stock's unit. */
  uncounted: number;
}

/** Usage counts taken doses logged on or after the opening date (and up to finishing). */
export function stockLevel(
  stock: Stock,
  item: Pick<Item, 'id' | 'route' | 'strength'>,
  effectiveLogs: readonly DoseLog[],
): StockLevel {
  let used = 0;
  let uncounted = 0;
  if (stock.openedOn) {
    for (const log of effectiveLogs) {
      const day = log.takenAt.slice(0, 10);
      if (
        log.itemId !== item.id ||
        log.status !== 'taken' ||
        day < stock.openedOn ||
        (stock.finishedOn !== undefined && day > stock.finishedOn)
      ) {
        continue;
      }
      const usage = doseUsage(log.dose, item, stock.size.unit, log.volumeMl);
      if (usage === undefined) {
        uncounted++;
      } else {
        used += usage;
      }
    }
  }
  return { stock, used, remaining: Math.max(0, stock.size.value - used), uncounted };
}

/** The container in use (opened, not finished), oldest first, plus how many are unopened. */
export function stockInUse(stocks: readonly Stock[]): { current?: Stock; unopened: number } {
  const open = stocks
    .filter((s) => s.openedOn && !s.finishedOn)
    .toSorted((a, b) => (a.openedOn ?? '').localeCompare(b.openedOn ?? ''));
  const current = open[0];
  return {
    ...(current ? { current } : {}),
    unopened: stocks.filter((s) => !s.openedOn && !s.finishedOn).length,
  };
}

/** Average planned use per day, in the stock's unit, over the scheduled doses given. */
export function plannedDailyUse(
  scheduled: readonly ScheduledDose[],
  item: Pick<Item, 'id' | 'route' | 'strength'>,
  stockUnit: string,
  days: number,
): number | undefined {
  let total = 0;
  for (const dose of scheduled) {
    if (dose.itemId !== item.id) {
      continue;
    }
    const usage = doseUsage(dose.dose, item, stockUnit);
    if (usage === undefined) {
      return undefined;
    }
    total += usage;
  }
  return days > 0 ? total / days : undefined;
}

export function daysLeft(remaining: number, dailyUse: number | undefined): number | undefined {
  if (!dailyUse || dailyUse <= 0) {
    return undefined;
  }
  return Math.floor(remaining / dailyUse);
}
