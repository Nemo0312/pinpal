// Builds the readable tables every export format starts from. Pure: data in, tables out.
// Names are resolved and amounts carry their units, so a table makes sense on its own.
import type { CollectionData } from '@/db/collections';
import {
  addDaysIso,
  blockCovering,
  dayTypeFor,
  effectiveDoseLogs,
  endDate,
  formatNumber,
  formatQuantity,
  plannedMeals,
  summarizeSets,
  templateFor,
  workoutFor,
  type CheckIn,
  type DailyLog,
  type MassUnit,
  type TrackingField,
  type TrackingValue,
} from '@/domain';
import { describeFrequency, describeSlots } from '@/features/protocol/format';

export const EXPORT_SECTIONS = ['plan', 'logs', 'checkIns', 'labs', 'photos'] as const;
export type ExportSection = (typeof EXPORT_SECTIONS)[number];

export const SECTION_LABELS: Record<ExportSection, string> = {
  plan: 'Plan',
  logs: 'Logs',
  checkIns: 'Check-ins',
  labs: 'Labs',
  photos: 'Photos',
};

export interface ExportTable {
  section: ExportSection;
  title: string;
  columns: string[];
  rows: string[][];
}

export interface ExportOptions {
  sections: ReadonlySet<ExportSection>;
  /** Inclusive local dates, YYYY-MM-DD. */
  from: string;
  to: string;
  massUnit: MassUnit;
}

type Data = Pick<
  CollectionData,
  | 'items'
  | 'regimens'
  | 'doseLogs'
  | 'dayTypes'
  | 'blockTypes'
  | 'planBlocks'
  | 'plannedDays'
  | 'scheduleTemplates'
  | 'workoutTemplates'
  | 'mealTemplates'
  | 'exercises'
  | 'foods'
  | 'workoutLogs'
  | 'cardioLogs'
  | 'mealLogs'
  | 'dailyLogs'
  | 'checkIns'
  | 'trackingFields'
  | 'labEvents'
  | 'biomarkerResults'
  | 'biomarkers'
  | 'photos'
  | 'weekNotes'
>;

function nameOf(records: Record<string, { name: string }>, id: string | undefined): string {
  return id ? (records[id]?.name ?? 'Unknown') : '';
}

function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let d = from; d <= to && dates.length < 3660; d = addDaysIso(d, 1)) dates.push(d);
  return dates;
}

function formatTrackingValue(field: TrackingField, value: TrackingValue | undefined): string {
  if (value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    return field.valueType === 'number' && field.unit
      ? `${formatNumber(value)} ${field.unit}`
      : formatNumber(value);
  }
  return value;
}

function fieldsFor(
  data: Data,
  scope: TrackingField['scope'],
  used: readonly (CheckIn | DailyLog)[],
) {
  const usedIds = new Set(used.flatMap((r) => Object.keys(r.customValues)));
  return Object.values(data.trackingFields)
    .filter((f) => f.scope === scope && (!f.archivedAt || usedIds.has(f.id)))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

function byDate<T extends { date: string }>(
  records: Record<string, T>,
  from: string,
  to: string,
): T[] {
  return Object.values(records)
    .filter((r) => r.date >= from && r.date <= to)
    .toSorted((a, b) => a.date.localeCompare(b.date));
}

function workoutLabel(data: Data, id: string | undefined): string {
  const w = id ? data.workoutTemplates[id] : undefined;
  if (!id) return '';
  if (!w) return 'Unknown workout';
  return w.focus ? `${w.name} (${w.focus})` : w.name;
}

function planTables(data: Data, { from, to }: ExportOptions): ExportTable[] {
  const blocks = Object.values(data.planBlocks)
    .filter((b) => b.startDate <= to && endDate(b) >= from)
    .toSorted((a, b) => a.startDate.localeCompare(b.startDate));
  const planBlocks = Object.values(data.planBlocks);
  const plannedDays = Object.values(data.plannedDays);
  const templates = Object.values(data.scheduleTemplates);
  const meals = new Map(Object.values(data.mealTemplates).map((m) => [m.id, m]));
  const dayTypeName = (id: string): string | undefined => data.dayTypes[id]?.name;
  const blockTypeName = (id: string): string | undefined => data.blockTypes[id]?.name;

  const days = datesBetween(from, to).flatMap((date) => {
    if (!blockCovering(date, planBlocks)) return [];
    const dayType = dayTypeFor(date, planBlocks, plannedDays);
    const plannedDay = plannedDays.find((d) => d.date === date);
    const dayMeals = plannedMeals(templateFor(dayType, templates), plannedDay, meals);
    return [
      [
        date,
        nameOf(data.dayTypes, dayType),
        workoutLabel(data, workoutFor(date, planBlocks, plannedDays)) || 'No workout',
        dayMeals.map((m) => `${m.time} ${m.meal.name}${m.swapped ? ' (swapped)' : ''}`).join('; '),
        plannedDay?.notes ?? '',
      ],
    ];
  });

  const regimens = Object.values(data.regimens)
    .filter((r) => r.startDate <= to && (r.endDate ?? '9999-12-31') >= from)
    .toSorted((a, b) => nameOf(data.items, a.itemId).localeCompare(nameOf(data.items, b.itemId)));

  const usedWorkouts = new Set(
    days.map((d) => d[2]).filter((name): name is string => name !== undefined),
  );
  const workouts = Object.values(data.workoutTemplates)
    .filter((w) => usedWorkouts.has(workoutLabel(data, w.id)))
    .toSorted((a, b) => a.name.localeCompare(b.name));

  const weekNotes = Object.values(data.weekNotes)
    .filter((n) => n.notes && n.id >= addDaysIso(from, -6) && n.id <= to)
    .toSorted((a, b) => a.id.localeCompare(b.id));

  return [
    {
      section: 'plan',
      title: 'Plan blocks',
      columns: ['Name', 'Start', 'End', 'Weeks', 'Notes'],
      rows: blocks.map((b) => [
        b.name,
        b.startDate,
        endDate(b),
        String(b.lengthWeeks),
        b.notes ?? '',
      ]),
    },
    {
      section: 'plan',
      title: 'Days',
      columns: ['Date', 'Day type', 'Workout', 'Meals', 'Note'],
      rows: days,
    },
    {
      section: 'plan',
      title: 'Dose schedules',
      columns: ['Item', 'Dose', 'Frequency', 'When', 'From', 'Until', 'Notes'],
      rows: regimens.map((r) => [
        nameOf(data.items, r.itemId),
        formatQuantity(r.dose),
        describeFrequency(r.frequency, dayTypeName),
        describeSlots(r, blockTypeName) ?? '',
        r.startDate,
        r.endDate ?? '',
        r.notes ?? '',
      ]),
    },
    {
      section: 'plan',
      title: 'Workouts',
      columns: ['Workout', 'Exercise', 'Target', 'Notes'],
      rows: workouts.flatMap((w) =>
        w.slots.map((slot) => [
          workoutLabel(data, w.id),
          slot.exerciseIds.map((id) => nameOf(data.exercises, id)).join(' or '),
          [
            slot.targetSets ? `${slot.targetSets} sets` : '',
            slot.targetReps
              ? slot.targetReps.min === slot.targetReps.max
                ? `${slot.targetReps.min} reps`
                : `${slot.targetReps.min}–${slot.targetReps.max} reps`
              : '',
          ]
            .filter(Boolean)
            .join(' of '),
          slot.notes ?? '',
        ]),
      ),
    },
    {
      section: 'plan',
      title: 'Week notes',
      columns: ['Week of', 'Notes'],
      rows: weekNotes.map((n) => [n.id, n.notes ?? '']),
    },
  ];
}

function logTables(data: Data, options: ExportOptions): ExportTable[] {
  const { from, to, massUnit } = options;
  const doses = effectiveDoseLogs(Object.values(data.doseLogs))
    .filter((l) => l.takenAt.slice(0, 10) >= from && l.takenAt.slice(0, 10) <= to)
    .toSorted((a, b) => a.takenAt.localeCompare(b.takenAt));
  const daily = byDate(data.dailyLogs, from, to);
  const dailyFields = fieldsFor(data, 'daily', daily);
  const foodName = (id: string): string => nameOf(data.foods, id);

  return [
    {
      section: 'logs',
      title: 'Doses',
      columns: ['Date', 'Time', 'Item', 'Dose', 'Status', 'Volume', 'Site', 'Notes'],
      rows: doses.map((l) => [
        l.takenAt.slice(0, 10),
        l.takenAt.slice(11, 16),
        nameOf(data.items, l.itemId),
        formatQuantity(l.dose),
        l.status === 'taken' ? 'Taken' : 'Skipped',
        l.volumeMl !== undefined ? `${formatNumber(l.volumeMl, 3)} mL` : '',
        l.site ?? '',
        l.notes ?? '',
      ]),
    },
    {
      section: 'logs',
      title: 'Workouts',
      columns: ['Date', 'Workout', 'Exercise', 'Sets', 'Notes'],
      rows: byDate(data.workoutLogs, from, to).flatMap((log) => {
        const order = [...new Set(log.sets.map((s) => s.exerciseId))];
        const workout = workoutLabel(data, log.workoutTemplateId) || 'Unplanned';
        if (order.length === 0) return [[log.date, workout, '', '', log.notes ?? '']];
        return order.map((exerciseId, i) => [
          log.date,
          workout,
          nameOf(data.exercises, exerciseId),
          summarizeSets(
            log.sets.filter((s) => s.exerciseId === exerciseId && !s.isWarmup),
            massUnit,
          ),
          i === 0 ? (log.notes ?? '') : '',
        ]);
      }),
    },
    {
      section: 'logs',
      title: 'Cardio',
      columns: ['Date', 'Activity', 'Minutes', 'Speed', 'Fasted', 'Notes'],
      rows: byDate(data.cardioLogs, from, to).map((l) => [
        l.date,
        nameOf(data.exercises, l.exerciseId) || 'Cardio',
        formatNumber(l.durationMin),
        l.speed !== undefined ? formatNumber(l.speed) : '',
        l.fasted ? 'Yes' : 'No',
        l.notes ?? '',
      ]),
    },
    {
      section: 'logs',
      title: 'Meals',
      columns: ['Date', 'Meal', 'Status', 'Foods eaten', 'Notes'],
      rows: byDate(data.mealLogs, from, to).map((l) => [
        l.date,
        nameOf(data.mealTemplates, l.mealTemplateId) || 'Unplanned meal',
        l.status === 'eaten' ? 'Eaten' : l.status === 'skipped' ? 'Skipped' : 'Changed',
        (l.items ?? []).map((p) => `${foodName(p.foodId)} ${formatNumber(p.grams)} g`).join('; '),
        l.notes ?? '',
      ]),
    },
    {
      section: 'logs',
      title: 'Sleep & energy',
      columns: [
        'Date',
        'Hours slept',
        'Sleep quality (1–5)',
        'Energy (1–5)',
        ...dailyFields.map((f) => f.name),
        'Notes',
      ],
      rows: daily.map((l) => [
        l.date,
        l.sleepHours !== undefined ? formatNumber(l.sleepHours) : '',
        l.sleepQuality !== undefined ? String(l.sleepQuality) : '',
        l.energy !== undefined ? String(l.energy) : '',
        ...dailyFields.map((f) => formatTrackingValue(f, l.customValues[f.id])),
        l.notes ?? '',
      ]),
    },
  ];
}

function checkInTables(data: Data, { from, to }: ExportOptions): ExportTable[] {
  const checkIns = byDate(data.checkIns, from, to);
  const fields = fieldsFor(data, 'checkIn', checkIns);
  return [
    {
      section: 'checkIns',
      title: 'Check-ins',
      columns: ['Date', 'Weight', 'Body fat', ...fields.map((f) => f.name), 'Notes'],
      rows: checkIns.map((c) => [
        c.date,
        c.weight ? `${formatNumber(c.weight.value, 1)} ${c.weight.unit}` : '',
        c.bodyFatPct !== undefined ? `${formatNumber(c.bodyFatPct, 1)}%` : '',
        ...fields.map((f) => formatTrackingValue(f, c.customValues[f.id])),
        c.notes ?? '',
      ]),
    },
  ];
}

function labTables(data: Data, { from, to }: ExportOptions): ExportTable[] {
  const labs = byDate(data.labEvents, from, to);
  const results = Object.values(data.biomarkerResults);
  return [
    {
      section: 'labs',
      title: 'Lab results',
      columns: ['Date', 'Lab', 'Biomarker', 'Value', 'Unit', 'Lab range low', 'Lab range high'],
      rows: labs.flatMap((lab) =>
        results
          .filter((r) => r.labEventId === lab.id)
          .map((r) => ({ r, name: nameOf(data.biomarkers, r.biomarkerId) }))
          .toSorted((a, b) => a.name.localeCompare(b.name))
          .map(({ r, name }) => [
            lab.date,
            lab.name,
            name,
            formatNumber(r.value, 3),
            r.unit,
            r.refRangeMin !== undefined ? formatNumber(r.refRangeMin, 3) : '',
            r.refRangeMax !== undefined ? formatNumber(r.refRangeMax, 3) : '',
          ]),
      ),
    },
  ];
}

/** Photos in range, oldest first. Their images are added by the format that embeds them. */
export function photosInRange(data: Pick<CollectionData, 'photos'>, from: string, to: string) {
  return Object.values(data.photos)
    .filter((p) => p.takenOn >= from && p.takenOn <= to)
    .toSorted(
      (a, b) => a.takenOn.localeCompare(b.takenOn) || a.createdAt.localeCompare(b.createdAt),
    );
}

/** All tables for the chosen sections. Empty tables are kept so formats can say "none". */
export function buildExportTables(data: Data, options: ExportOptions): ExportTable[] {
  const { sections } = options;
  return [
    ...(sections.has('plan') ? planTables(data, options) : []),
    ...(sections.has('logs') ? logTables(data, options) : []),
    ...(sections.has('checkIns') ? checkInTables(data, options) : []),
    ...(sections.has('labs') ? labTables(data, options) : []),
    ...(sections.has('photos')
      ? [
          {
            section: 'photos' as const,
            title: 'Photos',
            columns: ['Date', 'Pose', 'Notes'],
            rows: photosInRange(data, options.from, options.to).map((p) => [
              p.takenOn,
              p.pose ?? '',
              p.notes ?? '',
            ]),
          },
        ]
      : []),
  ];
}
