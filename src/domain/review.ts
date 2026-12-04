// Counts for a weekly review: what the plan expected against what was logged. Plain counts and
// averages of the user's own records; nothing is scored or judged.
import {
  dayTypeFor,
  effectiveDoseLogs,
  logForScheduledDose,
  scheduleForDate,
  templateFor,
  workoutFor,
} from './dosing';
import type { MealTemplate, ScheduleTemplate } from './library';
import type { CardioLog, CheckIn, DailyLog, DoseLog, MealLog, WorkoutLog } from './logs';
import { mealLogFor, plannedMeals } from './nutrition';
import type { PlanBlock, PlannedDay, Regimen } from './plan';
import type { MassUnit } from './common';
import { convertMass } from './units';

export interface WeekReviewInput {
  /** The week's dates in order. */
  dates: readonly string[];
  today: string;
  massUnit: MassUnit;
  regimens: readonly Regimen[];
  planBlocks: readonly PlanBlock[];
  plannedDays: readonly PlannedDay[];
  scheduleTemplates: readonly ScheduleTemplate[];
  mealTemplates: ReadonlyMap<string, MealTemplate>;
  doseLogs: readonly DoseLog[];
  mealLogs: readonly MealLog[];
  workoutLogs: readonly WorkoutLog[];
  cardioLogs: readonly CardioLog[];
  dailyLogs: readonly DailyLog[];
  checkIns: readonly CheckIn[];
}

export interface WeekReview {
  /** Dates up to and including today; later dates aren't counted. */
  reviewedDates: string[];
  doses: { planned: number; taken: number; skipped: number; missed: number; open: number };
  meals: { planned: number; eaten: number; changed: number; skipped: number; notLogged: number };
  workouts: { planned: number; done: number; unplanned: number };
  cardio: { sessions: number; minutes: number; fasted: number };
  averages: { sleepHours?: number; sleepQuality?: number; energy?: number; days: number };
  weight?: { latest: number; change?: number; unit: MassUnit };
}

function mean(values: readonly number[]): number | undefined {
  return values.length === 0 ? undefined : values.reduce((a, b) => a + b, 0) / values.length;
}

export function weekReview(input: WeekReviewInput): WeekReview {
  const { dates, today } = input;
  const reviewedDates = dates.filter((d) => d <= today);
  const inWeek = new Set(dates);
  const reviewed = new Set(reviewedDates);
  const doseLogs = effectiveDoseLogs(input.doseLogs);

  const doses = { planned: 0, taken: 0, skipped: 0, missed: 0, open: 0 };
  const meals = { planned: 0, eaten: 0, changed: 0, skipped: 0, notLogged: 0 };
  const workouts = { planned: 0, done: 0, unplanned: 0 };
  for (const date of reviewedDates) {
    const dayTypeId = dayTypeFor(date, input.planBlocks, input.plannedDays);
    const template = templateFor(dayTypeId, input.scheduleTemplates);

    for (const dose of scheduleForDate(input.regimens, date, dayTypeId, template)) {
      doses.planned++;
      const log = logForScheduledDose(dose, doseLogs);
      if (log) {
        doses[log.status]++;
      } else if (date < today) {
        doses.missed++;
      } else {
        doses.open++;
      }
    }

    const plannedDay = input.plannedDays.find((d) => d.date === date);
    for (const meal of plannedMeals(template, plannedDay, input.mealTemplates)) {
      meals.planned++;
      const log = mealLogFor(input.mealLogs, date, meal.timeBlockId);
      if (log) {
        meals[log.status]++;
      } else {
        meals.notLogged++;
      }
    }

    const logged = input.workoutLogs.some((l) => l.date === date && l.sets.length > 0);
    if (workoutFor(date, input.planBlocks, input.plannedDays)) {
      workouts.planned++;
      if (logged) workouts.done++;
    } else if (logged) {
      workouts.unplanned++;
    }
  }

  const cardioLogs = input.cardioLogs.filter((l) => reviewed.has(l.date));
  const daily = input.dailyLogs.filter((l) => inWeek.has(l.date));
  const pick = (key: 'sleepHours' | 'sleepQuality' | 'energy'): number[] =>
    daily.flatMap((l) => (l[key] === undefined ? [] : [l[key]]));
  const sleepHours = mean(pick('sleepHours'));
  const sleepQuality = mean(pick('sleepQuality'));
  const energy = mean(pick('energy'));

  const weighIns = input.checkIns
    .filter((c) => c.weight)
    .toSorted((a, b) => a.date.localeCompare(b.date));
  const latest = weighIns.findLast((c) => inWeek.has(c.date));
  const before = weighIns.findLast((c) => c.date < dates[0]!);
  const unit = input.massUnit;

  return {
    reviewedDates,
    doses,
    meals,
    workouts,
    cardio: {
      sessions: cardioLogs.length,
      minutes: cardioLogs.reduce((sum, l) => sum + l.durationMin, 0),
      fasted: cardioLogs.filter((l) => l.fasted).length,
    },
    averages: {
      ...(sleepHours !== undefined ? { sleepHours } : {}),
      ...(sleepQuality !== undefined ? { sleepQuality } : {}),
      ...(energy !== undefined ? { energy } : {}),
      days: daily.length,
    },
    ...(latest?.weight
      ? {
          weight: {
            latest: convertMass(latest.weight, unit),
            ...(before?.weight
              ? { change: convertMass(latest.weight, unit) - convertMass(before.weight, unit) }
              : {}),
            unit,
          },
        }
      : {}),
  };
}
