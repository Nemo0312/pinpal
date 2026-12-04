// Training logic: weeks, per-date overrides, and reading history out of workout logs.
// Records only: "best" means the largest logged number, nothing more.
import { format, parseISO, startOfWeek } from 'date-fns';
import type { MassUnit } from './common';
import type { WorkoutLog, SetLog } from './logs';
import type { PlannedDay } from './plan';
import type { SeriesPoint } from './progress';
import { addDaysIso } from './planBlock';
import { convertMass, formatNumber } from './units';

/** The seven dates of the week containing `date`. */
export function weekDates(date: string, weekStartsOn: number): string[] {
  const start = startOfWeek(parseISO(date), {
    weekStartsOn: weekStartsOn as 0 | 1 | 2 | 3 | 4 | 5 | 6,
  });
  const first = format(start, 'yyyy-MM-dd');
  return Array.from({ length: 7 }, (_, i) => addDaysIso(first, i));
}

// --- Per-date overrides ---------------------------------------------------------

/**
 * A change to one date. For each field: undefined leaves it alone, null goes back to the
 * weekly pattern. `workout: 'none'` means a day off even if the pattern has a workout.
 */
export interface DayOverrideChange {
  dayTypeId?: string | null;
  workout?: string | 'none' | null;
  /** Replaces this date's meal swaps (an empty list means every block has its usual meal). */
  meals?: PlannedDay['meals'];
  /** A note for this date; null or blank removes it. */
  notes?: string | null;
}

/** The planned-day record after a change, or null when nothing is overridden any more. */
export function applyDayOverride(
  existing: PlannedDay | undefined,
  change: DayOverrideChange,
  base: { id: string; planBlockId: string; date: string; now: string },
): PlannedDay | null {
  const next: PlannedDay = existing
    ? { ...existing, updatedAt: base.now }
    : {
        id: base.id,
        planBlockId: base.planBlockId,
        date: base.date,
        meals: [],
        createdAt: base.now,
        updatedAt: base.now,
      };
  if (change.dayTypeId !== undefined) {
    if (change.dayTypeId === null) {
      delete next.dayTypeId;
    } else {
      next.dayTypeId = change.dayTypeId;
    }
  }
  if (change.workout !== undefined) {
    delete next.workoutTemplateId;
    delete next.noWorkout;
    if (change.workout === 'none') {
      next.noWorkout = true;
    } else if (change.workout !== null) {
      next.workoutTemplateId = change.workout;
    }
  }
  if (change.meals !== undefined) {
    next.meals = change.meals;
  }
  if (change.notes !== undefined) {
    const note = change.notes?.trim();
    if (note) {
      next.notes = note;
    } else {
      delete next.notes;
    }
  }
  const empty =
    !next.dayTypeId &&
    !next.workoutTemplateId &&
    !next.noWorkout &&
    next.meals.length === 0 &&
    !next.notes;
  return empty ? null : next;
}

// --- History --------------------------------------------------------------------

export interface ExerciseSession {
  logId: string;
  date: string;
  /** Working sets only; warm-ups are left out of history and records. */
  sets: SetLog[];
}

/** Every session that has working sets of the exercise, newest first. */
export function exerciseSessions(
  logs: readonly WorkoutLog[],
  exerciseId: string,
): ExerciseSession[] {
  return logs
    .map((log) => ({
      logId: log.id,
      date: log.date,
      sets: log.sets.filter((s) => s.exerciseId === exerciseId && !s.isWarmup),
    }))
    .filter((s) => s.sets.length > 0)
    .toSorted((a, b) => b.date.localeCompare(a.date));
}

/** The most recent session strictly before `date`. */
export function lastSessionBefore(
  logs: readonly WorkoutLog[],
  exerciseId: string,
  date: string,
): ExerciseSession | undefined {
  return exerciseSessions(logs, exerciseId).find((s) => s.date < date);
}

function loadIn(set: SetLog, unit: MassUnit): number | undefined {
  return set.load ? convertMass(set.load, unit) : undefined;
}

/** "3 × 10 @ 60 kg, 1 × 8 @ 65 kg" — runs of identical sets are grouped. */
export function summarizeSets(sets: readonly SetLog[], unit: MassUnit): string {
  const groups: Array<{ count: number; reps: number; load: number | undefined }> = [];
  for (const set of sets) {
    const load = loadIn(set, unit);
    const last = groups.at(-1);
    if (last && last.reps === set.reps && last.load === load) {
      last.count++;
    } else {
      groups.push({ count: 1, reps: set.reps, load });
    }
  }
  return groups
    .map((g) => {
      const reps = `${g.count} × ${g.reps}`;
      return g.load === undefined || g.load === 0
        ? reps
        : `${reps} @ ${formatNumber(g.load, 1)} ${unit}`;
    })
    .join(', ');
}

export interface SetRecord {
  date: string;
  reps: number;
  load?: number;
}

export interface PersonalRecords {
  /** Heaviest load lifted for at least one rep (most reps breaks ties). */
  heaviest?: SetRecord;
  /** Most reps in one set (heaviest load breaks ties). */
  mostReps?: SetRecord;
  /** Largest reps × load in one set. */
  bestSetVolume?: SetRecord & { volume: number };
}

export function personalRecords(
  sessions: readonly ExerciseSession[],
  unit: MassUnit,
): PersonalRecords {
  const records: PersonalRecords = {};
  for (const session of sessions) {
    for (const set of session.sets) {
      if (set.reps < 1) {
        continue;
      }
      const load = loadIn(set, unit);
      const record: SetRecord = {
        date: session.date,
        reps: set.reps,
        ...(load !== undefined ? { load } : {}),
      };
      if (
        load !== undefined &&
        (!records.heaviest ||
          load > (records.heaviest.load ?? 0) ||
          (load === records.heaviest.load && set.reps > records.heaviest.reps))
      ) {
        records.heaviest = record;
      }
      if (
        !records.mostReps ||
        set.reps > records.mostReps.reps ||
        (set.reps === records.mostReps.reps && (load ?? 0) > (records.mostReps.load ?? 0))
      ) {
        records.mostReps = record;
      }
      const volume = (load ?? 0) * set.reps;
      if (volume > 0 && (!records.bestSetVolume || volume > records.bestSetVolume.volume)) {
        records.bestSetVolume = { ...record, volume };
      }
    }
  }
  return records;
}

/** Heaviest working set per session, oldest first, for a chart. */
export function topSetSeries(sessions: readonly ExerciseSession[], unit: MassUnit): SeriesPoint[] {
  const byDate = new Map<string, number>();
  for (const session of sessions) {
    for (const set of session.sets) {
      const load = loadIn(set, unit);
      if (load !== undefined && load > 0 && load > (byDate.get(session.date) ?? 0)) {
        byDate.set(session.date, load);
      }
    }
  }
  return [...byDate.entries()]
    .map(([date, value]) => ({ date, value }))
    .toSorted((a, b) => a.date.localeCompare(b.date));
}
