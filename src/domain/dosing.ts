// Turns regimens into dated doses and matches them against dose logs.
// Pure functions: callers pass in "now", plans and logs.
import { getDay, parseISO } from 'date-fns';
import type { DoseLog } from './logs';
import type { ScheduleTemplate } from './library';
import type { Frequency, PlanBlock, PlannedDay, Regimen } from './plan';
import { addDaysIso, daysBetween, endDate } from './planBlock';

export const DEFAULT_OVERDUE_AFTER_MINUTES = 60;

// --- Day types ----------------------------------------------------------------

/**
 * The day type for a date: a PlannedDay override wins, otherwise the weekday pattern of the
 * plan block covering the date. Undefined when neither applies.
 */
export function dayTypeFor(
  date: string,
  planBlocks: readonly PlanBlock[],
  plannedDays: readonly PlannedDay[],
): string | undefined {
  const override = plannedDays.find((d) => d.date === date);
  if (override?.dayTypeId) {
    return override.dayTypeId;
  }
  return blockCovering(date, planBlocks)?.weekPattern?.[weekdayKey(date)];
}

/** The workout planned for a date: a per-date override wins, else the block's pattern. */
export function workoutFor(
  date: string,
  planBlocks: readonly PlanBlock[],
  plannedDays: readonly PlannedDay[],
): string | undefined {
  const override = plannedDays.find((d) => d.date === date);
  if (override?.noWorkout) {
    return undefined;
  }
  if (override?.workoutTemplateId) {
    return override.workoutTemplateId;
  }
  return blockCovering(date, planBlocks)?.workoutPattern?.[weekdayKey(date)];
}

export function weekdayKey(date: string): `${0 | 1 | 2 | 3 | 4 | 5 | 6}` {
  return String(getDay(parseISO(date))) as `${0 | 1 | 2 | 3 | 4 | 5 | 6}`;
}

export function blockCovering(
  date: string,
  planBlocks: readonly PlanBlock[],
): PlanBlock | undefined {
  return planBlocks.find((b) => b.startDate <= date && date <= endDate(b));
}

// --- Schedule -----------------------------------------------------------------

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/**
 * How many doses a week a frequency and number of daily slots add up to, for splitting a
 * weekly amount. Undefined where it depends on the plan (day types) or isn't scheduled.
 */
export function dosesPerWeek(frequency: Frequency, slotsPerDay: number): number | undefined {
  switch (frequency.type) {
    case 'daily':
      return 7 * slotsPerDay;
    case 'everyOtherDay':
      return 3.5 * slotsPerDay;
    case 'everyNDays':
      return frequency.n > 0 ? (7 / frequency.n) * slotsPerDay : undefined;
    case 'weekdays':
      return frequency.days.length * slotsPerDay || undefined;
    case 'dayTypes':
    case 'asNeeded':
      return undefined;
  }
}

export function frequencyMatches(
  frequency: Frequency,
  date: string,
  dayTypeId: string | undefined,
): boolean {
  switch (frequency.type) {
    case 'daily':
      return true;
    case 'everyOtherDay':
      return mod(daysBetween(frequency.anchorDate, date), 2) === 0;
    case 'everyNDays':
      return mod(daysBetween(frequency.anchorDate, date), frequency.n) === 0;
    case 'dayTypes':
      return dayTypeId !== undefined && frequency.dayTypeIds.includes(dayTypeId);
    case 'weekdays':
      return frequency.days.includes(getDay(parseISO(date)));
    case 'asNeeded':
      return false;
  }
}

export function regimenActiveOn(regimen: Regimen, date: string): boolean {
  return regimen.startDate <= date && (regimen.endDate === undefined || date <= regimen.endDate);
}

/** One dose the plan expects: a regimen's slot on a date. */
export interface ScheduledDose {
  regimenId: string;
  itemId: string;
  date: string;
  slot: number;
  dose: Regimen['dose'];
  blockTypeId?: string;
  /** Resolved clock time (HH:MM): the slot's own time, else its block's start time. */
  time?: string;
}

export function scheduleForDate(
  regimens: readonly Regimen[],
  date: string,
  dayTypeId: string | undefined,
  template: ScheduleTemplate | undefined,
): ScheduledDose[] {
  const doses: ScheduledDose[] = [];
  for (const regimen of regimens) {
    if (!regimenActiveOn(regimen, date) || !frequencyMatches(regimen.frequency, date, dayTypeId)) {
      continue;
    }
    regimen.slots.forEach((slot, index) => {
      const blockTime = slot.blockTypeId
        ? template?.blocks.find((b) => b.blockTypeId === slot.blockTypeId)?.start
        : undefined;
      const time = slot.time ?? blockTime;
      doses.push({
        regimenId: regimen.id,
        itemId: regimen.itemId,
        date,
        slot: index,
        dose: regimen.dose,
        ...(slot.blockTypeId ? { blockTypeId: slot.blockTypeId } : {}),
        ...(time ? { time } : {}),
      });
    });
  }
  return doses.toSorted((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
}

export interface PlanContext {
  regimens: readonly Regimen[];
  planBlocks: readonly PlanBlock[];
  plannedDays: readonly PlannedDay[];
  scheduleTemplates: readonly ScheduleTemplate[];
}

export function templateFor(
  dayTypeId: string | undefined,
  templates: readonly ScheduleTemplate[],
): ScheduleTemplate | undefined {
  return dayTypeId ? templates.find((t) => t.dayTypeId === dayTypeId && !t.archivedAt) : undefined;
}

/** Scheduled doses for every day from `from` for `days` days. */
export function scheduleForRange(
  context: PlanContext,
  from: string,
  days: number,
): ScheduledDose[] {
  const doses: ScheduledDose[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDaysIso(from, i);
    const dayTypeId = dayTypeFor(date, context.planBlocks, context.plannedDays);
    doses.push(
      ...scheduleForDate(
        context.regimens,
        date,
        dayTypeId,
        templateFor(dayTypeId, context.scheduleTemplates),
      ),
    );
  }
  return doses;
}

// --- Logs ---------------------------------------------------------------------

/**
 * Applies corrections: an entry that another entry corrects is replaced by it, and voiding
 * corrections remove both. What's left is the current view of what happened.
 */
export function effectiveDoseLogs(logs: readonly DoseLog[]): DoseLog[] {
  const corrected = new Set(logs.flatMap((l) => (l.correctsLogId ? [l.correctsLogId] : [])));
  return logs.filter((l) => !corrected.has(l.id) && !l.voided);
}

export function logForScheduledDose(
  dose: Pick<ScheduledDose, 'regimenId' | 'date' | 'slot'>,
  effectiveLogs: readonly DoseLog[],
): DoseLog | undefined {
  return effectiveLogs.find(
    (l) =>
      l.regimenId === dose.regimenId &&
      l.scheduledFor?.date === dose.date &&
      l.scheduledFor.slot === dose.slot,
  );
}

export type DoseStatus =
  | 'taken'
  | 'skipped'
  /** Later today, or a future date. */
  | 'upcoming'
  /** Its time has passed, within the overdue window. */
  | 'due'
  | 'overdue'
  /** Today with no set time, not yet logged. */
  | 'anytime'
  /** A past date with nothing logged. */
  | 'missed';

export interface DoseStatusContext {
  /** Local date (YYYY-MM-DD) and time (HH:MM) of "now". */
  today: string;
  nowTime: string;
  overdueAfterMinutes: number;
}

function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function doseStatus(
  dose: ScheduledDose,
  log: DoseLog | undefined,
  { today, nowTime, overdueAfterMinutes }: DoseStatusContext,
): DoseStatus {
  if (log) {
    return log.status;
  }
  if (dose.date < today) {
    return 'missed';
  }
  if (dose.date > today) {
    return 'upcoming';
  }
  if (!dose.time) {
    return 'anytime';
  }
  const late = minutesOf(nowTime) - minutesOf(dose.time);
  if (late < 0) {
    return 'upcoming';
  }
  return late <= overdueAfterMinutes ? 'due' : 'overdue';
}
