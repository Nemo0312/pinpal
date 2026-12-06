// Uses a made-up week in the old log's format; no real data lives in the repo.
import { describe, expect, it } from 'vitest';
import { emptyCollectionData, type CollectionData } from '@/db/collections';
import {
  builtInBlockTypes,
  builtInDayTypes,
  builtInExercises,
  dayTypeFor,
  workoutFor,
} from '@/domain';
import { buildImport, type ExistingData, type ImportPlan } from './build';
import { parseWeek } from './load';
import { parseDose, parseSchedule, parseStats, parseTimeRange, parseWeekTitle } from './parse';

const TITLE = '(Mar 2–Mar 8, 2027)';

const PAGES = {
  'notes.md': `# Notes — Week 03 ${TITLE}

## Stats check-in

- Weight: 81.5 kg
- Body fat: about the same
`,
  'compounds.md': `# Compounds — Week 03 ${TITLE}

Protocol: example protocol line.

## Supplements

- Fish oil (EPA/DHA): 2g combined/day
- Vitamin C (Ester-C): 500mg twice daily (1g/day total)
- Vitamin B1 (thiamine): 100mg, every other day
- Mystery blend: a scoop when I remember

## Sun Mar 1 (before the week)

- Compound X: 10mg (daily)

${['Mon Mar 2', 'Tue Mar 3', 'Wed Mar 4', 'Thu Mar 5', 'Fri Mar 6', 'Sat Mar 7', 'Sun Mar 8']
  .map(
    (d, i) => `## ${d}

- Compound X: 10mg (daily injection)
${i % 2 === 0 ? '- Peptide Y: 250mcg, ~9:30pm (training day)\n' : ''}- Pill Z: as needed
`,
  )
  .join('\n')}`,
  'training.md': `# Training — Week 03 ${TITLE}

## Mon Mar 2 — Push (chest focus)

- Leg press or hack squat:
- Cable fly / pec deck:
- Mystery move or squat:
- Calves: 4x12

## Tue Mar 3 — Rest

`,
  'schedule.md': `# Schedule — Week 03 ${TITLE}

## Training day time blocks

| Time | Block |
|---|---|
| 8:00am | Wake |
| 10:30–11:00am | Breakfast (fixed) — + Fish oil, Vitamin C (dose 1/2) |
| 1:00–1:30pm | Mid-morning shake — + Vitamin C (dose 2/2) |
| 9:30pm | Peptide Y injection |

## Rest day time blocks (IF window: 12:00pm–9:30pm)

| Time | Block |
|---|---|
| 12:00–12:30pm | Breakfast (fixed, first meal) |

## This week

- **Mon Mar 2 — Push:** Training day time blocks
- **Tue Mar 3 — Rest (no fasted cardio — weekend) — CHEAT MEAL night:** Rest day time blocks
`,
  'nutrition.md': `# Nutrition — Week 03 ${TITLE}\n\nSome meal plan text.`,
};

const NOW = '2027-03-10T08:00:00.000Z';
const id = (): string => crypto.randomUUID();

function seeded(): CollectionData {
  const data = emptyCollectionData();
  for (const x of builtInDayTypes(NOW, id)) data.dayTypes[x.id] = x;
  for (const x of builtInBlockTypes(NOW, id)) data.blockTypes[x.id] = x;
  for (const x of builtInExercises(NOW, id)) data.exercises[x.id] = x;
  return data;
}

function week() {
  return parseWeek(3, PAGES, ['training/week-03/pictures/IMG_1.jpeg'])!;
}

function apply(data: CollectionData, plan: ImportPlan): void {
  const collections = [
    'dayTypes',
    'blockTypes',
    'exercises',
    'items',
    'scheduleTemplates',
    'workoutTemplates',
    'regimens',
    'planBlocks',
    'plannedDays',
    'checkIns',
    'weekNotes',
  ] as const;
  for (const c of collections) {
    for (const record of plan[c]) {
      (data[c] as Record<string, unknown>)[record.id] = record;
    }
  }
  for (const p of plan.photos) {
    const photoId = id();
    data.photos[photoId] = {
      id: photoId,
      takenOn: p.takenOn,
      blobId: id(),
      mimeType: 'image/jpeg',
      width: 1,
      height: 1,
      notes: `Imported: ${p.fileName}`,
      createdAt: NOW,
    };
  }
}

describe('parsers', () => {
  it('reads week titles, including weeks that cross into a new year', () => {
    expect(parseWeekTitle(TITLE)).toEqual({ start: '2027-03-02', end: '2027-03-08' });
    expect(parseWeekTitle('(Dec 28–Jan 3, 2027)')).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
    });
  });

  it.each([
    ['8:00am', { start: '08:00' }],
    ['9:00–9:45am', { start: '09:00', end: '09:45' }],
    ['9:45am–12:00pm', { start: '09:45', end: '12:00' }],
    ['1:00–1:30pm', { start: '13:00', end: '13:30' }],
    ['12:00–12:30pm', { start: '12:00', end: '12:30' }],
    ['11:30–12:30pm', { start: '11:30', end: '12:30' }],
    ['10:00pm', { start: '22:00' }],
  ])('reads the time range %s', (text, expected) => {
    expect(parseTimeRange(text)).toEqual(expected);
  });

  it.each([
    ['57.1mg (400mg/wk ÷ 7)', { value: 57.1, unit: 'mg' }],
    ['10,000 IU/day', { value: 10000, unit: 'IU' }],
    ['2 split doses/day (~1 tsp each)', { value: 1, unit: 'tsp' }],
    ['1/day, evening', { value: 1, unit: 'serving' }],
    ['as needed', undefined],
  ])('reads the dose in %s', (text, expected) => {
    expect(parseDose(text)).toEqual(expected);
  });

  it('keeps vague stats as notes', () => {
    expect(parseStats(PAGES['notes.md'])).toEqual({
      weight: { value: 81.5, unit: 'kg' },
      notes: ['Body fat: about the same'],
    });
  });

  it('reads day notes without splitting inside brackets', () => {
    const range = parseWeekTitle(TITLE)!;
    expect(parseSchedule(PAGES['schedule.md'], range).days[1]).toEqual({
      date: '2027-03-03',
      dayType: 'rest',
      note: 'no fasted cardio — weekend — CHEAT MEAL night',
    });
  });
});

describe('buildImport', () => {
  it('imports essentials: items, schedules, check-ins and photos', () => {
    const data = seeded();
    const plan = buildImport([week()], data, {
      detail: 'essentials',
      massUnit: 'lb',
      now: NOW,
      newId: id,
    });
    const names = plan.items.map((i) => `${i.name}/${i.kind}/${i.route}`);
    expect(names).toEqual(
      expect.arrayContaining([
        'Compound X/compound/injection',
        'Peptide Y/compound/injection',
        'Pill Z/compound/other',
        'Fish oil (EPA/DHA)/supplement/oral',
      ]),
    );
    const regimen = (name: string) =>
      plan.regimens.find((r) => r.itemId === plan.items.find((i) => i.name === name)!.id);
    expect(regimen('Compound X')).toMatchObject({
      dose: { value: 10, unit: 'mg' },
      frequency: { type: 'daily' },
    });
    expect(regimen('Peptide Y')).toMatchObject({
      frequency: { type: 'dayTypes' },
      slots: [{ time: '21:30' }],
    });
    expect(regimen('Vitamin C (Ester-C)')?.slots).toHaveLength(2);
    expect(regimen('Vitamin B1 (thiamine)')?.frequency).toEqual({
      type: 'everyOtherDay',
      anchorDate: '2027-03-02',
    });
    expect(plan.warnings).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Pill Z'),
        expect.stringContaining('Mystery blend'),
      ]),
    );
    expect(plan.checkIns).toMatchObject([
      {
        date: '2027-03-02',
        weight: { value: 81.5, unit: 'kg' },
        notes: 'Body fat: about the same',
      },
    ]);
    expect(plan.photos).toEqual([
      {
        path: 'training/week-03/pictures/IMG_1.jpeg',
        takenOn: '2027-03-02',
        fileName: 'IMG_1.jpeg',
      },
    ]);
    expect(plan.workoutTemplates).toEqual([]);
    expect(plan.plannedDays).toEqual([]);
  });

  it('imports full detail: workouts, timelines, the calendar and notes', () => {
    const data = seeded();
    const plan = buildImport([week()], data, {
      detail: 'full',
      massUnit: 'lb',
      now: NOW,
      newId: id,
    });
    const push = plan.workoutTemplates.find((t) => t.name === 'Push')!;
    expect(push.focus).toBe('chest focus');
    const exName = (exId: string) =>
      data.exercises[exId]?.name ?? plan.exercises.find((e) => e.id === exId)?.name;
    expect(push.slots.map((s) => s.exerciseIds.map(exName))).toEqual([
      ['Leg press', 'Hack squat'],
      ['Cable fly', 'Pec deck'],
      ['Mystery move or squat'],
      ['Calves'],
    ]);
    expect(push.slots[3]!.notes).toBe('4x12');

    // Supplements follow the blocks their names appear in.
    const blockName = (b?: string) =>
      b ? (data.blockTypes[b]?.name ?? plan.blockTypes.find((x) => x.id === b)?.name) : undefined;
    const vitC = plan.items.find((i) => i.name === 'Vitamin C (Ester-C)')!;
    expect(
      plan.regimens.find((r) => r.itemId === vitC.id)!.slots.map((s) => blockName(s.blockTypeId)),
    ).toEqual(['Breakfast', 'Mid-morning shake']);
    expect(plan.blockTypes.map((b) => `${b.name}:${b.category}`)).toEqual([
      'Mid-morning shake:shake',
      'Peptide Y injection:injection',
    ]);
    expect(plan.dayTypes.find((d) => d.name === 'Rest day')?.eatingWindow).toEqual({
      start: '12:00',
      end: '21:30',
    });

    // Calendar: dates follow schedule.md.
    apply(data, plan);
    const blocks = Object.values(data.planBlocks);
    const days = Object.values(data.plannedDays);
    expect(blocks).toHaveLength(1);
    expect(dayTypeFor('2027-03-02', blocks, days)).toBe(
      Object.values(data.dayTypes).find((d) => d.name === 'Training day')!.id,
    );
    expect(workoutFor('2027-03-02', blocks, days)).toBe(push.id);
    expect(workoutFor('2027-03-03', blocks, days)).toBeUndefined();
    expect(days.find((d) => d.date === '2027-03-03')!.notes).toContain('CHEAT MEAL');
    expect(Object.values(data.weekNotes)[0]!.imported).toContain('Some meal plan text.');
  });

  it('adds nothing new when the same weeks are imported again', () => {
    const data = seeded();
    apply(
      data,
      buildImport([week()], data, { detail: 'full', massUnit: 'lb', now: NOW, newId: id }),
    );
    const again = buildImport([week()], data as ExistingData, {
      detail: 'full',
      massUnit: 'lb',
      now: NOW,
      newId: id,
    });
    expect(again.items).toEqual([]);
    expect(again.regimens).toEqual([]);
    expect(again.exercises).toEqual([]);
    expect(again.workoutTemplates).toEqual([]);
    expect(again.scheduleTemplates).toEqual([]);
    expect(again.planBlocks).toEqual([]);
    expect(again.checkIns).toEqual([]);
    expect(again.photos).toEqual([]);
    expect(again.weekNotes).toEqual([]);
    expect(again.warnings).toEqual(
      expect.arrayContaining([
        expect.stringContaining('already has a timeline'),
        expect.stringContaining('already covers some of these dates'),
      ]),
    );
  });
});
