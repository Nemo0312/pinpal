// Pure date logic for plan blocks. Dates are local calendar dates as YYYY-MM-DD.
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { MAX_PLAN_WEEKS, type PlanBlock } from './plan';

export const PLAN_LENGTH_PRESETS = [4, 8, 12, 16] as const;

export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function addDaysIso(isoDate: string, days: number): string {
  return toIsoDate(addDays(parseISO(isoDate), days));
}

export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from));
}

/** Last day of the block as planned (inclusive). */
export function plannedEndDate(block: Pick<PlanBlock, 'startDate' | 'lengthWeeks'>): string {
  return addDaysIso(block.startDate, block.lengthWeeks * 7 - 1);
}

/** Last day of the block, taking an early end into account (inclusive). */
export function endDate(block: Pick<PlanBlock, 'startDate' | 'lengthWeeks' | 'endedOn'>): string {
  return block.endedOn ?? plannedEndDate(block);
}

export type BlockProgress =
  | { status: 'upcoming'; startsInDays: number }
  | { status: 'active'; week: number; totalWeeks: number; dayOfBlock: number }
  | { status: 'finished'; endedEarly: boolean };

export function blockProgress(block: PlanBlock, today: string): BlockProgress {
  if (today < block.startDate) {
    return { status: 'upcoming', startsInDays: daysBetween(today, block.startDate) };
  }
  if (today > endDate(block)) {
    return { status: 'finished', endedEarly: block.endedOn !== undefined };
  }
  const dayIndex = daysBetween(block.startDate, today);
  return {
    status: 'active',
    week: Math.floor(dayIndex / 7) + 1,
    totalWeeks: block.lengthWeeks,
    dayOfBlock: dayIndex + 1,
  };
}

export class PlanBlockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlanBlockError';
  }
}

export function extendBlock(block: PlanBlock, weeks: number, now: string): PlanBlock {
  if (block.endedOn !== undefined) {
    throw new PlanBlockError('This block has ended and can’t be extended');
  }
  if (!Number.isInteger(weeks) || weeks < 1) {
    throw new PlanBlockError('Extend by at least one whole week');
  }
  if (block.lengthWeeks + weeks > MAX_PLAN_WEEKS) {
    throw new PlanBlockError(`A block can be at most ${MAX_PLAN_WEEKS} weeks`);
  }
  return { ...block, lengthWeeks: block.lengthWeeks + weeks, updatedAt: now };
}

export function endBlockEarly(block: PlanBlock, on: string, now: string): PlanBlock {
  if (block.endedOn !== undefined) {
    throw new PlanBlockError('This block has already ended');
  }
  if (on < block.startDate || on > plannedEndDate(block)) {
    throw new PlanBlockError('The end date must fall within the block');
  }
  return { ...block, endedOn: on, updatedAt: now };
}

/** Blocks that share at least one day with the candidate (ignoring the candidate itself). */
export function overlappingBlocks(
  blocks: readonly PlanBlock[],
  candidate: Pick<PlanBlock, 'id' | 'startDate' | 'lengthWeeks' | 'endedOn'>,
): PlanBlock[] {
  const start = candidate.startDate;
  const end = endDate(candidate);
  return blocks.filter((b) => b.id !== candidate.id && b.startDate <= end && start <= endDate(b));
}
