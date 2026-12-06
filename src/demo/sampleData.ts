// Made-up data for trying the app: about four weeks of history and four weeks ahead, touching
// every feature. Pure and repeatable for a given "today": the caller saves the records.
// Nothing here is advice; the names and numbers are only there to fill the screens.
import { parseISO, setHours, setMinutes } from 'date-fns';
import type { CollectionData, CollectionName, RecordOf } from '@/db/collections';
import {
  addDaysIso,
  dayTypeFor,
  injectionVolumeMl,
  localIsoDateTime,
  plannedMeals,
  scheduleForDate,
  templateFor,
  weekDates,
  workoutFor,
  type Exercise,
  type Food,
  type MealTemplate,
  type SetLog,
  type WorkoutTemplate,
} from '@/domain';

export const SAMPLE_WEEKS_BACK = 4;

export interface SampleOptions {
  /** Local date, YYYY-MM-DD. */
  today: string;
  /** Local time, HH:MM: logs today stop here. */
  nowTime: string;
  /** ISO datetime for createdAt/updatedAt. */
  now: string;
  weekStartsOn: number;
  newId: () => string;
}

export type SampleRecords = { [C in CollectionName]?: Array<RecordOf<C>> };

export interface SamplePhoto {
  takenOn: string;
  pose: string;
  /** Shade for the placeholder image, so the two dates look different side by side. */
  shade: number;
}

export interface SampleData {
  records: SampleRecords;
  photos: SamplePhoto[];
}

type Library = Pick<
  CollectionData,
  'exercises' | 'foods' | 'biomarkers' | 'dayTypes' | 'blockTypes'
>;

/** Small deterministic generator so the sample looks the same every time. */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function byName<T extends { name: string }>(records: Record<string, T>, name: string): T {
  const found = Object.values(records).find((r) => r.name === name);
  if (!found) throw new Error(`Sample data needs the built-in "${name}"`);
  return found;
}

function at(date: string, time: string): string {
  const [h, m] = time.split(':').map(Number);
  return localIsoDateTime(setMinutes(setHours(parseISO(date), h ?? 0), m ?? 0));
}

export function buildSampleData(library: Library, options: SampleOptions): SampleData {
  const { today, nowTime, now, newId } = options;
  const stamp = { createdAt: now, updatedAt: now };
  const rand = random(20261205);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;
  const round = (n: number, step = 0.5): number => Math.round(n / step) * step;
  const out: SampleRecords = {};
  const push = <C extends CollectionName>(c: C, ...records: Array<RecordOf<C>>): void => {
    out[c] ??= [] as never as SampleRecords[C];
    (out[c] as Array<RecordOf<C>>).push(...records);
  };

  const exercise = (name: string): Exercise => byName(library.exercises, name);
  const food = (name: string): Food => byName(library.foods, name);
  const block = (name: string): string => byName(library.blockTypes, name).id;

  // --- Day types with targets -------------------------------------------------------------
  const training = {
    ...byName(library.dayTypes, 'Training day'),
    macroTargets: { protein: 200, carbs: 300, fat: 70 },
    updatedAt: now,
  };
  const rest = {
    ...byName(library.dayTypes, 'Rest day'),
    macroTargets: { protein: 200, carbs: 180, fat: 80 },
    eatingWindow: { start: '11:30', end: '20:30' },
    updatedAt: now,
  };
  push('dayTypes', training, rest);

  // --- Custom tracking fields --------------------------------------------------------------
  const waist = {
    id: newId(),
    name: 'Waist',
    isCustom: true,
    scope: 'checkIn' as const,
    valueType: 'number' as const,
    unit: 'cm',
    ...stamp,
  };
  const restingHr = {
    id: newId(),
    name: 'Resting heart rate',
    isCustom: true,
    scope: 'daily' as const,
    valueType: 'number' as const,
    unit: 'bpm',
    ...stamp,
  };
  push('trackingFields', waist, restingHr);

  // --- Meals --------------------------------------------------------------------------------
  const meal = (name: string, items: Array<[string, number]>, notes?: string): MealTemplate => ({
    id: newId(),
    name,
    isCustom: true,
    items: items.map(([f, grams]) => ({ foodId: food(f).id, grams })),
    ...(notes ? { notes } : {}),
    ...stamp,
  });
  const oats = meal('Oats and whey', [
    ['Rolled oats', 80],
    ['Whey protein isolate', 40],
    ['Blueberries', 100],
  ]);
  const chickenRice = meal('Chicken, rice and broccoli', [
    ['Chicken breast, skinless', 200],
    ['White rice', 250],
    ['Broccoli', 150],
  ]);
  const salmon = meal('Salmon and potatoes', [
    ['Salmon, Atlantic, farmed', 200],
    ['White potato', 300],
    ['Asparagus', 150],
  ]);
  const yogurt = meal('Greek yogurt bowl', [
    ['Plain Greek yogurt, nonfat', 250],
    ['Strawberries', 150],
    ['Almonds', 20],
  ]);
  const beef = meal('Beef and sweet potato', [
    ['Ground beef 93/7', 200],
    ['Sweet potato', 300],
    ['Green beans', 150],
  ]);
  const shake = meal('Banana shake', [
    ['Whey protein isolate', 40],
    ['Banana', 120],
  ]);
  push('mealTemplates', oats, chickenRice, salmon, yogurt, beef, shake);

  // --- Day timelines ------------------------------------------------------------------------
  const tb = (blockType: string, start: string, end?: string, mealId?: string, label?: string) => ({
    id: newId(),
    blockTypeId: block(blockType),
    start,
    ...(end ? { end } : {}),
    ...(mealId ? { mealTemplateId: mealId } : {}),
    ...(label ? { label } : {}),
  });
  const trainingBlocks = {
    wake: tb('Wake', '07:00'),
    breakfast: tb('Breakfast', '07:30', '08:00', oats.id),
    lunch: tb('Lunch', '12:30', '13:00', chickenRice.id),
    gym: tb('Gym', '17:00', '18:15'),
    post: tb('Post-workout', '18:30', undefined, shake.id),
    dinner: tb('Dinner', '19:30', '20:00', salmon.id),
    supplements: tb('Supplements', '21:30'),
    bed: tb('Bed', '22:30'),
  };
  const restBlocks = {
    wake: tb('Wake', '08:00'),
    cardio: tb('Fasted cardio', '08:30', '09:15'),
    lunch: tb('Lunch', '11:30', '12:00', yogurt.id),
    meal: tb('Meal', '15:30', undefined, chickenRice.id),
    dinner: tb('Dinner', '19:30', '20:00', beef.id),
    supplements: tb('Supplements', '21:30'),
    bed: tb('Bed', '23:00'),
  };
  const trainingTimeline = {
    id: newId(),
    name: 'Training day',
    isCustom: true,
    dayTypeId: training.id,
    blocks: Object.values(trainingBlocks),
    ...stamp,
  };
  const restTimeline = {
    id: newId(),
    name: 'Rest day',
    isCustom: true,
    dayTypeId: rest.id,
    blocks: Object.values(restBlocks),
    ...stamp,
  };
  push('scheduleTemplates', trainingTimeline, restTimeline);

  // --- Workouts -----------------------------------------------------------------------------
  type SlotSpec = [names: string[], sets: number, min: number, max: number, notes?: string];
  const workout = (name: string, focus: string, specs: SlotSpec[]): WorkoutTemplate => ({
    id: newId(),
    name,
    focus,
    isCustom: true,
    slots: specs.map(([names, sets, min, max, notes]) => ({
      id: newId(),
      exerciseIds: names.map((n) => exercise(n).id),
      targetSets: sets,
      targetReps: { min, max },
      ...(notes ? { notes } : {}),
    })),
    ...stamp,
  });
  const push1 = workout('Push', 'chest focus', [
    [['Barbell bench press'], 4, 6, 8, 'Pause the first rep'],
    [['Incline dumbbell press', 'Incline barbell press'], 3, 8, 10],
    [['Cable fly', 'Pec deck'], 3, 12, 15],
    [['Side delt raise'], 4, 12, 15],
    [['Tricep pushdown'], 3, 10, 12],
  ]);
  const pull = workout('Pull', 'back width', [
    [['Wide-grip pulldown', 'Pull-up'], 4, 8, 10],
    [['Seated cable row'], 3, 8, 10],
    [['Rear delt fly'], 3, 15, 20],
    [['Hammer curl'], 3, 10, 12],
  ]);
  const legs = workout('Legs', 'quads', [
    [['Squat'], 4, 5, 8],
    [['Romanian deadlift'], 3, 8, 10],
    [['Leg press'], 3, 10, 12],
    [['Seated leg curl'], 3, 10, 12],
    [['Standing calf raise'], 4, 12, 15],
  ]);
  push('workoutTemplates', push1, pull, legs);

  // --- Plan block: four weeks back, four ahead ----------------------------------------------
  const weekStart = weekDates(today, options.weekStartsOn)[0]!;
  const blockStart = addDaysIso(weekStart, -7 * SAMPLE_WEEKS_BACK);
  const planBlock = {
    id: newId(),
    name: 'Sample block',
    startDate: blockStart,
    lengthWeeks: SAMPLE_WEEKS_BACK * 2,
    weekPattern: {
      '0': rest.id,
      '1': training.id,
      '2': training.id,
      '3': rest.id,
      '4': training.id,
      '5': training.id,
      '6': rest.id,
    },
    workoutPattern: { '1': push1.id, '2': pull.id, '4': legs.id, '5': push1.id },
    notes: 'Sample data. Every number in this planner is made up.',
    ...stamp,
  };
  push('planBlocks', planBlock);

  // A swapped dinner and a note on one day last week.
  const lastWeek = weekDates(addDaysIso(weekStart, -7), options.weekStartsOn);
  const plannedDays = [
    {
      id: newId(),
      planBlockId: planBlock.id,
      date: lastWeek[5]!,
      meals: [{ timeBlockId: restBlocks.dinner.id, mealTemplateId: salmon.id }],
      notes: 'Dinner out with friends',
      ...stamp,
    },
  ];
  push('plannedDays', ...plannedDays);

  // --- Items, schedules and stock -----------------------------------------------------------
  const item = (
    name: string,
    kind: 'compound' | 'supplement',
    route: 'injection' | 'oral',
    strength: { value: number; unit: string; per: 'mL' | 'capsule' | 'scoop' },
    extra: object = {},
  ) => ({ id: newId(), name, kind, route, strength, isCustom: true, ...extra, ...stamp });
  const injectable = item(
    'Sample injectable',
    'compound',
    'injection',
    { value: 200, unit: 'mg', per: 'mL' },
    {
      estimate: { halfLifeDays: 4.5, tmaxDays: 1.5 },
      notes: 'Made-up item to show scheduling, volumes and the estimate graph.',
    },
  );
  const creatine = item('Creatine monohydrate', 'supplement', 'oral', {
    value: 5,
    unit: 'g',
    per: 'scoop',
  });
  const vitaminD = item('Vitamin D3', 'supplement', 'oral', {
    value: 5000,
    unit: 'IU',
    per: 'capsule',
  });
  const fishOil = item('Fish oil', 'supplement', 'oral', {
    value: 1000,
    unit: 'mg',
    per: 'capsule',
  });
  const magnesium = item('Magnesium glycinate', 'supplement', 'oral', {
    value: 200,
    unit: 'mg',
    per: 'capsule',
  });
  push('items', injectable, creatine, vitaminD, fishOil, magnesium);

  const regimens = [
    {
      id: newId(),
      itemId: injectable.id,
      dose: { value: 50, unit: 'mg' },
      frequency: { type: 'weekdays' as const, days: [1, 4] },
      slots: [{ time: '08:00' }],
      startDate: blockStart,
      ...stamp,
    },
    {
      id: newId(),
      itemId: creatine.id,
      dose: { value: 5, unit: 'g' },
      frequency: { type: 'daily' as const },
      slots: [{ blockTypeId: block('Breakfast') }],
      startDate: blockStart,
      ...stamp,
    },
    {
      id: newId(),
      itemId: vitaminD.id,
      dose: { value: 5000, unit: 'IU' },
      frequency: { type: 'daily' as const },
      slots: [{ blockTypeId: block('Breakfast') }],
      startDate: blockStart,
      ...stamp,
    },
    {
      id: newId(),
      itemId: fishOil.id,
      dose: { value: 1000, unit: 'mg' },
      frequency: { type: 'daily' as const },
      slots: [{ blockTypeId: block('Breakfast') }, { blockTypeId: block('Dinner') }],
      startDate: blockStart,
      ...stamp,
    },
    {
      id: newId(),
      itemId: magnesium.id,
      dose: { value: 400, unit: 'mg' },
      frequency: { type: 'daily' as const },
      slots: [{ blockTypeId: block('Supplements') }],
      startDate: blockStart,
      ...stamp,
    },
  ];
  push('regimens', ...regimens);
  push(
    'stocks',
    {
      id: newId(),
      itemId: injectable.id,
      size: { value: 10, unit: 'mL' },
      openedOn: blockStart,
      ...stamp,
    },
    {
      id: newId(),
      itemId: creatine.id,
      size: { value: 500, unit: 'g' },
      openedOn: blockStart,
      ...stamp,
    },
  );

  // --- Day-by-day history -------------------------------------------------------------------
  const plan = {
    planBlocks: [planBlock],
    plannedDays,
    templates: [trainingTimeline, restTimeline],
    meals: new Map([oats, chickenRice, salmon, yogurt, beef, shake].map((m) => [m.id, m])),
    workouts: new Map([push1, pull, legs].map((w) => [w.id, w])),
  };
  const startLoads: Record<string, number> = {
    [exercise('Barbell bench press').id]: 185,
    [exercise('Incline dumbbell press').id]: 60,
    [exercise('Cable fly').id]: 40,
    [exercise('Side delt raise').id]: 20,
    [exercise('Tricep pushdown').id]: 55,
    [exercise('Wide-grip pulldown').id]: 140,
    [exercise('Seated cable row').id]: 150,
    [exercise('Rear delt fly').id]: 15,
    [exercise('Hammer curl').id]: 35,
    [exercise('Squat').id]: 245,
    [exercise('Romanian deadlift').id]: 205,
    [exercise('Leg press').id]: 360,
    [exercise('Seated leg curl').id]: 110,
    [exercise('Standing calf raise').id]: 180,
  };
  const incline = exercise('Incline walk');

  let weight = 194.2;
  let waistCm = 88.5;
  for (let date = blockStart; date <= today; date = addDaysIso(date, 1)) {
    const isToday = date === today;
    const week = Math.floor((Date.parse(date) - Date.parse(blockStart)) / (7 * 864e5));
    const dayTypeId = dayTypeFor(date, plan.planBlocks, plan.plannedDays);
    const template = templateFor(dayTypeId, plan.templates);
    const before = (time: string | undefined): boolean => !isToday || (time ?? '23:59') <= nowTime;

    // Doses: nearly all taken, a few skipped, today's only up to now.
    for (const dose of scheduleForDate(regimens, date, dayTypeId, template)) {
      if (!before(dose.time)) continue;
      const skipped = rand() < 0.05;
      const item = [injectable, creatine, vitaminD, fishOil, magnesium].find(
        (i) => i.id === dose.itemId,
      )!;
      const volume = injectionVolumeMl(dose.dose, item);
      push('doseLogs', {
        id: newId(),
        itemId: dose.itemId,
        regimenId: dose.regimenId,
        scheduledFor: { date, slot: dose.slot },
        status: skipped ? 'skipped' : 'taken',
        takenAt: at(date, dose.time ?? '09:00'),
        dose: dose.dose,
        ...(volume !== undefined && !skipped ? { volumeMl: volume } : {}),
        ...(item.route === 'injection' && !skipped
          ? { site: pick(['Left glute', 'Right glute', 'Left delt', 'Right delt']) }
          : {}),
        ...(skipped ? { notes: 'Forgot it at home' } : {}),
        createdAt: now,
      });
    }

    // Meals: mostly as planned, the odd change or skip.
    const plannedDay = plan.plannedDays.find((d) => d.date === date);
    for (const m of plannedMeals(template, plannedDay, plan.meals)) {
      if (!before(m.time)) continue;
      const r = rand();
      const status = r < 0.85 ? 'eaten' : r < 0.95 ? 'changed' : 'skipped';
      push('mealLogs', {
        id: newId(),
        date,
        timeBlockId: m.timeBlockId,
        mealTemplateId: m.meal.id,
        status,
        ...(status === 'changed'
          ? { notes: pick(['Ate out', 'Swapped rice for pasta', 'Smaller portion']) }
          : {}),
        ...stamp,
      });
    }

    // Training: planned workouts, one missed, loads creeping up week to week.
    const workoutId = workoutFor(date, plan.planBlocks, plan.plannedDays);
    const missed = week === 2 && dayTypeId === training.id && rand() < 0.3;
    if (workoutId && before('18:15') && !missed) {
      const w = plan.workouts.get(workoutId)!;
      const sets: SetLog[] = [];
      w.slots.forEach((slot, index) => {
        const exerciseId = slot.exerciseIds[0]!;
        const load = round((startLoads[exerciseId] ?? 50) * (1 + 0.02 * week), 5);
        if (index === 0) {
          sets.push({
            exerciseId,
            reps: 10,
            load: { value: round(load * 0.5, 5), unit: 'lb' },
            isWarmup: true,
          });
        }
        for (let s = 0; s < (slot.targetSets ?? 3); s++) {
          const { min, max } = slot.targetReps ?? { min: 8, max: 10 };
          sets.push({
            exerciseId,
            reps: Math.max(min, max - s - Math.floor(rand() * 2)),
            load: { value: load, unit: 'lb' },
            ...(s === 0 && index === 0 ? { rpe: 8 } : {}),
          });
        }
      });
      push('workoutLogs', {
        id: newId(),
        date,
        workoutTemplateId: w.id,
        sets,
        ...(rand() < 0.2 ? { notes: pick(['Felt strong', 'Short on sleep', 'Gym was busy']) } : {}),
        ...stamp,
      });
    }

    // Rest days: fasted incline walk in the morning.
    if (dayTypeId === rest.id && before('09:15') && rand() < 0.85) {
      push('cardioLogs', {
        id: newId(),
        date,
        exerciseId: incline.id,
        durationMin: pick([30, 35, 40, 45]),
        speed: 3.4,
        fasted: true,
        ...stamp,
      });
    }

    // Sleep and energy for every day so far.
    if (!isToday || nowTime >= '09:00') {
      push('dailyLogs', {
        id: newId(),
        date,
        sleepHours: round(6.5 + rand() * 2, 0.25),
        sleepQuality: 2 + Math.floor(rand() * 4),
        energy: 2 + Math.floor(rand() * 4),
        customValues: { [restingHr.id]: 52 + Math.floor(rand() * 8) },
        ...stamp,
      });
    }

    // Weekly check-in on the first day of each week.
    if (date === weekDates(date, options.weekStartsOn)[0] && before('07:30')) {
      push('checkIns', {
        id: newId(),
        date,
        weight: { value: round(weight, 0.1), unit: 'lb' },
        bodyFatPct: round(16 - week * 0.4, 0.1),
        customValues: { [waist.id]: round(waistCm, 0.5) },
        ...(week === 0 ? { notes: 'Start of the sample block' } : {}),
        ...stamp,
      });
      weight -= 0.7 + rand() * 0.5;
      waistCm -= 0.4 + rand() * 0.3;
    }
  }

  // --- Labs: before the block and recently ------------------------------------------------
  const marker = (name: string) => byName(library.biomarkers, name);
  const panels: Array<[string, string, Array<[string, number, number, number]>]> = [
    [
      'Baseline panel',
      addDaysIso(blockStart, -5),
      [
        ['Total testosterone', 540, 264, 916],
        ['Estradiol (E2)', 24, 8, 35],
        ['Hematocrit', 44.1, 38.5, 50],
        ['HDL', 52, 40, 100],
        ['LDL', 108, 0, 100],
        ['ALT', 24, 0, 44],
        ['Vitamin D (25-OH)', 28, 30, 100],
      ],
    ],
    [
      'Mid-block panel',
      addDaysIso(today, -6),
      [
        ['Total testosterone', 880, 264, 916],
        ['Estradiol (E2)', 33, 8, 35],
        ['Hematocrit', 47.2, 38.5, 50],
        ['HDL', 44, 40, 100],
        ['LDL', 112, 0, 100],
        ['ALT', 31, 0, 44],
        ['Vitamin D (25-OH)', 46, 30, 100],
      ],
    ],
  ];
  for (const [name, date, results] of panels) {
    const lab = { id: newId(), name, date, ...stamp };
    push('labEvents', lab);
    for (const [markerName, value, low, high] of results) {
      const b = marker(markerName);
      push('biomarkerResults', {
        id: newId(),
        labEventId: lab.id,
        biomarkerId: b.id,
        value,
        unit: b.unit,
        refRangeMin: low,
        refRangeMax: high,
        createdAt: now,
      });
    }
  }

  // --- Notes and a coach review -----------------------------------------------------------
  push(
    'weekNotes',
    {
      id: lastWeek[0]!,
      notes: 'Good week overall. Energy dipped mid-week after two short nights.',
      ...stamp,
    },
    {
      id: addDaysIso(lastWeek[0]!, -7),
      notes: 'Squat felt heavy; kept the weight and focused on depth.',
      ...stamp,
    },
  );

  const benchSlot = push1.slots[0]!;
  const riceIndex = 1;
  push('coachReviews', {
    id: newId(),
    requestId: newId(),
    reviewer: 'Sam (sample coach)',
    note: 'Solid month. Weight is moving at a steady pace and training is consistent. A few small changes below; take what works for you.',
    range: { from: blockStart, to: addDaysIso(today, -1) },
    respondedAt: now,
    comments: [
      {
        id: newId(),
        target: { type: 'day', date: lastWeek[5]! },
        text: 'Eating out once a week is fine. Pick the protein first.',
      },
      {
        id: newId(),
        target: { type: 'workoutSlot', workoutId: push1.id, slotId: benchSlot.id },
        text: 'Bench is moving well. Add a set while it keeps going up.',
      },
      {
        id: newId(),
        target: { type: 'meal', mealId: chickenRice.id },
        text: 'More rice on training days would help the afternoon session.',
      },
    ],
    suggestions: [
      {
        id: newId(),
        change: {
          type: 'workoutSlot',
          workoutId: push1.id,
          slotId: benchSlot.id,
          from: { targetSets: 4, targetReps: { min: 6, max: 8 } },
          to: { targetSets: 5, targetReps: { min: 6, max: 8 } },
        },
      },
      {
        id: newId(),
        change: {
          type: 'mealPortion',
          mealId: chickenRice.id,
          index: riceIndex,
          foodId: chickenRice.items[riceIndex]!.foodId,
          fromGrams: 250,
          toGrams: 300,
        },
      },
      {
        id: newId(),
        change: {
          type: 'timeBlock',
          templateId: trainingTimeline.id,
          blockId: trainingBlocks.gym.id,
          from: { start: '17:00', end: '18:15' },
          to: { start: '16:30', end: '17:45' },
        },
      },
    ],
    ...stamp,
  });

  return {
    records: out,
    photos: [
      { takenOn: blockStart, pose: 'Front', shade: 0.35 },
      { takenOn: blockStart, pose: 'Side', shade: 0.4 },
      { takenOn: weekStart, pose: 'Front', shade: 0.55 },
      { takenOn: weekStart, pose: 'Side', shade: 0.6 },
    ],
  };
}
