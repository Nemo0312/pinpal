// Turns parsed weeks into app records. Pure: the caller saves the result.
//
// Safe to run again: anything that already exists by name (items, exercises, workouts, block
// types, timelines) or by date (check-ins, photos) is left alone instead of duplicated.
import { getDay, parseISO } from 'date-fns';
import type { CollectionData } from '@/db/collections';
import {
  daysBetween,
  endDate,
  type BlockType,
  type CheckIn,
  type DayType,
  type DoseSlot,
  type Exercise,
  type Item,
  type MassUnit,
  type PlanBlock,
  type PlannedDay,
  type Regimen,
  type ScheduleTemplate,
  type WeekNote,
  type WorkoutTemplate,
} from '@/domain';
import {
  parseClockTime,
  parseDose,
  type ParsedBlock,
  type ParsedCompounds,
  type ParsedSchedule,
  type ParsedStats,
  type ParsedTraining,
  type WeekRange,
} from './parse';

export interface ParsedWeek {
  number: number;
  range: WeekRange;
  stats: ParsedStats;
  compounds: ParsedCompounds;
  training: ParsedTraining;
  schedule: ParsedSchedule;
  /** Page texts kept as notes: notes, nutrition, meal prep. */
  pages: Array<{ title: string; text: string }>;
  /** Picture file paths in this week's folder. */
  photos: string[];
}

export type ImportDetail = 'essentials' | 'full';

export interface ImportOptions {
  detail: ImportDetail;
  massUnit: MassUnit;
  now: string;
  newId: () => string;
}

export interface ImportPlan {
  dayTypes: DayType[];
  blockTypes: BlockType[];
  exercises: Exercise[];
  items: Item[];
  scheduleTemplates: ScheduleTemplate[];
  workoutTemplates: WorkoutTemplate[];
  regimens: Regimen[];
  planBlocks: PlanBlock[];
  plannedDays: PlannedDay[];
  checkIns: CheckIn[];
  weekNotes: WeekNote[];
  photos: Array<{ path: string; takenOn: string; fileName: string }>;
  summary: string[];
  warnings: string[];
}

export type ExistingData = Pick<
  CollectionData,
  | 'items'
  | 'exercises'
  | 'blockTypes'
  | 'dayTypes'
  | 'scheduleTemplates'
  | 'workoutTemplates'
  | 'planBlocks'
  | 'checkIns'
  | 'photos'
  | 'weekNotes'
>;

/** Loose name matching: case, punctuation, brackets and a few spellings don't matter. */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\bflyes?\b/g, 'fly')
    .replace(/\braises\b/g, 'raise')
    .replace(/[^a-z0-9]/g, '');
}

function blockCategory(name: string): BlockType['category'] {
  const n = name.toLowerCase();
  if (/shake/.test(n)) return 'shake';
  if (/inject/.test(n)) return 'injection';
  if (/cardio|walk/.test(n)) return 'cardio';
  if (/\bgym\b|workout|training/.test(n)) return 'gym';
  if (/\bbed\b|sleep/.test(n)) return 'bed';
  if (/\bwake\b/.test(n)) return 'wake';
  if (/breakfast|lunch|dinner|meal/.test(n)) return 'meal';
  if (/supplement/.test(n)) return 'supplements';
  return 'other';
}

function trim80(text: string): string {
  return text.length > 80 ? `${text.slice(0, 79)}…` : text;
}

export function buildImport(
  weeks: readonly ParsedWeek[],
  existing: ExistingData,
  options: ImportOptions,
): ImportPlan {
  const { now, newId } = options;
  const stamp = { createdAt: now, updatedAt: now };
  const plan: ImportPlan = {
    dayTypes: [],
    blockTypes: [],
    exercises: [],
    items: [],
    scheduleTemplates: [],
    workoutTemplates: [],
    regimens: [],
    planBlocks: [],
    plannedDays: [],
    checkIns: [],
    weekNotes: [],
    photos: [],
    summary: [],
    warnings: [],
  };
  const sorted = weeks.toSorted((a, b) => a.range.start.localeCompare(b.range.start));
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) {
    return plan;
  }

  // --- Day types: reuse "Training day" / "Rest day", create them if missing.
  const dayTypes = Object.values(existing.dayTypes);
  function dayType(name: string, color: string): DayType {
    const found = dayTypes.find((d) => nameKey(d.name) === nameKey(name));
    if (found) {
      return found;
    }
    const created: DayType = { id: newId(), name, color, isCustom: true, ...stamp };
    dayTypes.push(created);
    plan.dayTypes.push(created);
    return created;
  }
  const training = dayType('Training day', '#2563eb');
  const rest = dayType('Rest day', '#16a34a');

  // Full detail first: supplement doses can then be tied to the imported timeline's blocks.
  const slotsFor =
    options.detail === 'full'
      ? buildFullDetail(sorted, existing, plan, { training, rest, newId, stamp })
      : (): undefined => undefined;

  // --- Items and schedules from the latest week's protocol.
  const items = Object.values(existing.items);
  const findItem = (name: string): Item | undefined =>
    items.find((i) => nameKey(i.name) === nameKey(name));
  const scheduleText = sorted
    .flatMap((w) => [...w.schedule.training, ...w.schedule.rest].map((b) => b.name))
    .join('\n');

  function addItem(
    name: string,
    kind: Item['kind'],
    route: Item['route'],
    notes?: string,
  ): Item | undefined {
    if (findItem(name)) {
      return undefined;
    }
    const item: Item = {
      id: newId(),
      name,
      kind,
      route,
      isCustom: true,
      ...(notes ? { notes } : {}),
      ...stamp,
    };
    items.push(item);
    plan.items.push(item);
    return item;
  }

  function addRegimen(
    item: Item,
    text: string,
    frequency: Regimen['frequency'],
    slots: Regimen['slots'],
  ): void {
    const dose = parseDose(text);
    if (!dose) {
      plan.warnings.push(`No dose found for ${item.name} (“${text}”); added without a schedule.`);
      return;
    }
    plan.regimens.push({
      id: newId(),
      itemId: item.id,
      dose,
      frequency,
      slots,
      startDate: first!.range.start,
      notes: text.slice(0, 5000),
      ...stamp,
    });
  }

  const byName = new Map<string, { name: string; dates: string[]; text: string }>();
  for (const e of last.compounds.entries) {
    const entry = byName.get(e.name) ?? { name: e.name, dates: [], text: e.text };
    entry.dates.push(e.date);
    byName.set(e.name, entry);
  }
  for (const { name, dates, text } of byName.values()) {
    const injected =
      /inject/i.test(text) ||
      new RegExp(`\\b${name.replace(/[^\w ]/g, '')}\\s+injection`, 'i').test(scheduleText);
    const item = addItem(name, 'compound', injected ? 'injection' : 'other');
    if (!item) {
      continue;
    }
    const time = parseClockTime(text);
    const frequency: Regimen['frequency'] = /as needed/i.test(text)
      ? { type: 'asNeeded' }
      : dates.length >= 7
        ? { type: 'daily' }
        : /training day/i.test(text)
          ? { type: 'dayTypes', dayTypeIds: [training.id] }
          : {
              type: 'weekdays',
              days: [...new Set(dates.map((d) => getDay(parseISO(d))))].toSorted(),
            };
    addRegimen(item, text, frequency, [time ? { time } : {}]);
  }
  for (const supplement of last.compounds.supplements) {
    const item = addItem(supplement.name, 'supplement', 'oral');
    if (!item) {
      continue;
    }
    const frequency: Regimen['frequency'] =
      supplement.frequency === 'everyOtherDay'
        ? { type: 'everyOtherDay', anchorDate: first.range.start }
        : supplement.frequency === 'asNeeded'
          ? { type: 'asNeeded' }
          : { type: 'daily' };
    addRegimen(
      item,
      supplement.text,
      frequency,
      slotsFor(supplement.name, supplement.timesPerDay) ??
        Array.from({ length: supplement.timesPerDay }, () => ({})),
    );
  }
  if (last.compounds.protocol) {
    plan.summary.push(`Protocol line kept with the week notes: “${last.compounds.protocol}”`);
  }

  // --- Check-ins from stats.
  const checkInDates = new Set(Object.values(existing.checkIns).map((c) => c.date));
  let unit: MassUnit = options.massUnit;
  for (const week of sorted) {
    const { stats } = week;
    if (stats.weight?.unit) {
      unit = stats.weight.unit;
    }
    if (!stats.weight && stats.bodyFatPct === undefined && stats.notes.length === 0) {
      continue;
    }
    if (checkInDates.has(week.range.start)) {
      continue;
    }
    plan.checkIns.push({
      id: newId(),
      date: week.range.start,
      ...(stats.weight ? { weight: { value: stats.weight.value, unit } } : {}),
      ...(stats.bodyFatPct !== undefined ? { bodyFatPct: stats.bodyFatPct } : {}),
      customValues: {},
      ...(stats.notes.length > 0 ? { notes: stats.notes.join('; ') } : {}),
      ...stamp,
    });
  }

  // --- Photos, dated to their week.
  const importedPhotos = new Set(Object.values(existing.photos).map((p) => p.notes));
  for (const week of sorted) {
    for (const path of week.photos) {
      const fileName = path.split('/').at(-1) ?? path;
      if (!importedPhotos.has(`Imported: ${fileName}`)) {
        plan.photos.push({ path, takenOn: week.range.start, fileName });
      }
    }
  }

  plan.summary.unshift(
    ...[
      [plan.items.length, 'item'],
      [plan.regimens.length, 'schedule'],
      [plan.checkIns.length, 'check-in'],
      [plan.photos.length, 'photo'],
      [plan.exercises.length, 'custom exercise'],
      [plan.workoutTemplates.length, 'workout'],
      [plan.scheduleTemplates.length, 'day timeline'],
      [plan.plannedDays.length, 'planned day'],
      [plan.weekNotes.length, 'week of notes', 'weeks of notes'],
    ]
      .filter(([n]) => (n as number) > 0)
      .map(([n, one, many]) => `${n} ${n === 1 ? one : (many ?? `${one}s`)}`),
  );
  return plan;
}

function buildFullDetail(
  weeks: readonly ParsedWeek[],
  existing: ExistingData,
  plan: ImportPlan,
  ctx: {
    training: DayType;
    rest: DayType;
    newId: () => string;
    stamp: { createdAt: string; updatedAt: string };
  },
): (name: string, count: number) => DoseSlot[] | undefined {
  const { training, rest, newId, stamp } = ctx;
  const first = weeks[0]!;
  const last = weeks.at(-1)!;

  // Exercises and workouts: the latest definition of each workout wins.
  const exercises = Object.values(existing.exercises);
  function exercise(label: string): Exercise {
    const key = nameKey(label);
    const found = exercises.find((e) => nameKey(e.name) === key);
    if (found) {
      return found;
    }
    const created: Exercise = {
      id: newId(),
      name: label,
      kind: 'strength',
      isCustom: true,
      ...stamp,
    };
    exercises.push(created);
    plan.exercises.push(created);
    return created;
  }
  /** "Leg press or hack squat" → both, if every part is a known exercise; else one custom. */
  function exerciseIdsFor(label: string): string[] {
    const parts = label
      .split(/\s+or\s+|\s*\/\s*/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 1) {
      const known = parts.map((p) => exercises.find((e) => nameKey(e.name) === nameKey(p)));
      if (known.every(Boolean)) {
        return [...new Set(known.map((e) => e!.id))];
      }
    }
    return [exercise(label).id];
  }
  const latestWorkouts = new Map<string, ParsedTraining['workouts'][number]>();
  for (const week of weeks) {
    for (const w of week.training.workouts) {
      latestWorkouts.set(nameKey(w.name), w);
    }
  }
  const templates = Object.values(existing.workoutTemplates);
  for (const w of latestWorkouts.values()) {
    if (templates.some((t) => nameKey(t.name) === nameKey(w.name))) {
      continue;
    }
    const template: WorkoutTemplate = {
      id: newId(),
      name: w.name,
      isCustom: true,
      ...(w.focus ? { focus: w.focus.slice(0, 60) } : {}),
      slots: w.slots.map((s) => ({
        id: newId(),
        exerciseIds: exerciseIdsFor(s.label),
        ...(s.value ? { notes: s.value } : {}),
      })),
      ...stamp,
    };
    templates.push(template);
    plan.workoutTemplates.push(template);
  }

  // Day timelines from the latest week's schedule.
  const blockTypes = Object.values(existing.blockTypes);
  function blockType(name: string): BlockType {
    const clean = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const found = blockTypes.find((b) => nameKey(b.name) === nameKey(clean));
    if (found) {
      return found;
    }
    const created: BlockType = {
      id: newId(),
      name: clean.slice(0, 120),
      category: blockCategory(clean),
      isCustom: true,
      ...stamp,
    };
    blockTypes.push(created);
    plan.blockTypes.push(created);
    return created;
  }
  function timeline(dayType: DayType, blocks: ParsedBlock[]): ScheduleTemplate | undefined {
    if (blocks.length === 0) {
      return undefined;
    }
    const has = Object.values(existing.scheduleTemplates).some(
      (t) => t.dayTypeId === dayType.id && !t.archivedAt,
    );
    if (has) {
      plan.warnings.push(`${dayType.name} already has a timeline; the imported one was skipped.`);
      return undefined;
    }
    const template: ScheduleTemplate = {
      id: newId(),
      name: `${dayType.name} schedule`,
      isCustom: true,
      dayTypeId: dayType.id,
      blocks: blocks.map((b) => {
        const paren = /\(([^)]*)\)/.exec(b.name)?.[1];
        const label = [paren, b.label].filter(Boolean).join(' · ');
        return {
          id: newId(),
          blockTypeId: blockType(b.name).id,
          start: b.start,
          ...(b.end && b.end > b.start ? { end: b.end } : {}),
          ...(label ? { label: trim80(label) } : {}),
        };
      }),
      ...stamp,
    };
    plan.scheduleTemplates.push(template);
    return template;
  }
  const trainingTimeline = timeline(training, last.schedule.training);
  timeline(rest, last.schedule.rest);

  // "+ Vitamin D3, Creatine, …" in a block's label says which supplements go with that block.
  const mentions: Array<{ key: string; blockTypeId: string }> = [];
  if (trainingTimeline) {
    last.schedule.training.forEach((parsed, i) => {
      const blockTypeId = trainingTimeline.blocks[i]?.blockTypeId;
      for (const part of (parsed.label ?? '').split(',')) {
        if (blockTypeId && part.trim()) {
          mentions.push({ key: nameKey(part), blockTypeId });
        }
      }
    });
  }
  const sameSupplement = (a: string, b: string): boolean => {
    if (!a || !b) return false;
    if (a.startsWith(b) || b.startsWith(a)) return true;
    let common = 0;
    while (common < a.length && a[common] === b[common]) common++;
    return common >= 12;
  };
  const window = weeks.map((w) => w.schedule.restWindow).findLast(Boolean);
  if (window && !rest.eatingWindow && window.start < window.end) {
    const updated: DayType = { ...rest, eatingWindow: window, updatedAt: stamp.updatedAt };
    const index = plan.dayTypes.findIndex((d) => d.id === rest.id);
    if (index >= 0) {
      plan.dayTypes[index] = updated;
    } else {
      plan.dayTypes.push(updated);
    }
  }

  // A plan block for the imported weeks, and which day was which.
  const start = first.range.start;
  const end = last.range.end;
  const overlapping = Object.values(existing.planBlocks).find(
    (b) => b.startDate <= end && start <= endDate(b),
  );
  if (overlapping) {
    plan.warnings.push(
      `“${overlapping.name}” already covers some of these dates, so day types and workouts per date were not imported.`,
    );
  } else {
    const block: PlanBlock = {
      id: newId(),
      name: `Imported weeks ${first.number}–${last.number}`,
      startDate: start,
      lengthWeeks: Math.max(1, Math.ceil((daysBetween(start, end) + 1) / 7)),
      ...stamp,
    };
    plan.planBlocks.push(block);
    for (const week of weeks) {
      for (const day of week.schedule.days) {
        const workout = day.workoutName
          ? templates.find((t) => nameKey(t.name) === nameKey(day.workoutName!))
          : undefined;
        if (day.workoutName && !workout) {
          plan.warnings.push(`No workout called “${day.workoutName}” for ${day.date}.`);
        }
        plan.plannedDays.push({
          id: newId(),
          planBlockId: block.id,
          date: day.date,
          dayTypeId: day.dayType === 'training' ? training.id : rest.id,
          ...(workout ? { workoutTemplateId: workout.id } : { noWorkout: true }),
          meals: [],
          ...(day.note ? { notes: day.note.slice(0, 5000) } : {}),
          ...stamp,
        });
      }
    }
  }

  // Everything else from each week is kept as text.
  const noted = new Set(Object.keys(existing.weekNotes));
  for (const week of weeks) {
    if (noted.has(week.range.start)) {
      continue;
    }
    const text = week.pages
      .filter((p) => p.text.trim())
      .map((p) => `## ${p.title}\n\n${p.text.trim()}`)
      .join('\n\n')
      .slice(0, 200_000);
    if (text) {
      plan.weekNotes.push({ id: week.range.start, imported: text, ...stamp });
    }
  }

  return (name, count) => {
    const key = nameKey(name);
    const blocks = [
      ...new Set(mentions.filter((m) => sameSupplement(key, m.key)).map((m) => m.blockTypeId)),
    ];
    if (blocks.length === 0) {
      return undefined;
    }
    return Array.from({ length: count }, (_, i) => (blocks[i] ? { blockTypeId: blocks[i] } : {}));
  };
}

export type SavableCollection = Exclude<keyof ImportPlan, 'photos' | 'summary' | 'warnings'>;
