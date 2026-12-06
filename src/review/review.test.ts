import { describe, expect, it } from 'vitest';
import { emptyCollectionData, type CollectionData } from '@/db/collections';
import {
  applySuggestion,
  builtInExercises,
  builtInFoods,
  suggestionState,
  type PlanRecords,
} from '@/domain';
import {
  buildReviewRequest,
  buildReviewResponse,
  describeChange,
  describeTarget,
  draftSuggestions,
  EMPTY_DRAFT,
  lookupFromRequest,
} from './build';
import {
  openReviewFile,
  PasswordNeededError,
  ReviewFileError,
  sealReviewFile,
  WrongPasswordError,
} from './file';

const NOW = '2026-12-05T08:00:00.000Z';
const stamp = { createdAt: NOW, updatedAt: NOW };
const id = (): string => crypto.randomUUID();
const FAST = 100_000;

function fixture() {
  const data = emptyCollectionData();
  for (const e of builtInExercises(NOW, id)) data.exercises[e.id] = e;
  for (const f of builtInFoods(NOW, id)) data.foods[f.id] = f;
  const bench = Object.values(data.exercises).find((e) => e.name === 'Barbell bench press')!;
  const oats = Object.values(data.foods).find((f) => f.name === 'Rolled oats')!;
  const workout = {
    id: id(),
    name: 'Push',
    focus: 'chest focus',
    isCustom: true,
    slots: [{ id: id(), exerciseIds: [bench.id], targetSets: 3, targetReps: { min: 8, max: 10 } }],
    ...stamp,
  };
  data.workoutTemplates[workout.id] = workout;
  const meal = {
    id: id(),
    name: 'Breakfast',
    isCustom: true,
    items: [{ foodId: oats.id, grams: 80 }],
    ...stamp,
  };
  data.mealTemplates[meal.id] = meal;
  const dayTypeId = id();
  data.dayTypes[dayTypeId] = { id: dayTypeId, name: 'Training day', isCustom: true, ...stamp };
  const blockTypeId = id();
  data.blockTypes[blockTypeId] = {
    id: blockTypeId,
    name: 'Gym',
    category: 'gym',
    isCustom: true,
    ...stamp,
  } as CollectionData['blockTypes'][string];
  const timeline = {
    id: id(),
    name: 'Training',
    isCustom: true,
    dayTypeId,
    blocks: [
      { id: id(), blockTypeId, start: '07:00' },
      { id: id(), blockTypeId, start: '17:00', end: '18:30' },
    ],
    ...stamp,
  };
  data.scheduleTemplates[timeline.id] = timeline;
  const settings = {
    id: 'settings' as const,
    massUnit: 'lb' as const,
    foodMassUnit: 'g' as const,
    weekStartsOn: 1,
    autoLockMinutes: 5,
    ai: { provider: 'anthropic' as const, apiKey: 'sk-test-not-real', model: 'claude-opus-5-5' },
    ...stamp,
  };
  data.settings.settings = settings;
  return { data, workout, meal, timeline, bench, oats };
}

function request(data: CollectionData) {
  return buildReviewRequest(data, {
    id: id(),
    now: NOW,
    from: '2026-11-30',
    to: '2026-12-06',
    sections: new Set(['plan', 'checkIns']),
    massUnit: 'lb',
    message: ' How does this look? ',
  });
}

describe('review files', () => {
  it('round-trips a plain request and keeps settings out', async () => {
    const { data } = fixture();
    const req = request(data);
    const text = await sealReviewFile(req);
    expect(text).not.toContain('sk-test');
    const opened = await openReviewFile(text);
    expect(opened.payload).toEqual(req);
    expect(opened.password).toBeUndefined();
    expect(req.message).toBe('How does this look?');
    expect(req.records.exercises.map((e) => e.name)).toEqual(['Barbell bench press']);
  });

  it('seals with a share password and refuses the wrong one', async () => {
    const { data } = fixture();
    const text = await sealReviewFile(request(data), 'share-pass-1', FAST);
    expect(text).not.toContain('Push');
    await expect(openReviewFile(text)).rejects.toBeInstanceOf(PasswordNeededError);
    await expect(openReviewFile(text, 'nope-nope')).rejects.toBeInstanceOf(WrongPasswordError);
    const opened = await openReviewFile(text, 'share-pass-1');
    expect(opened.password).toBe('share-pass-1');
    expect(opened.payload.kind).toBe('request');
  });

  it('rejects files that are not review files', async () => {
    await expect(openReviewFile('not json')).rejects.toBeInstanceOf(ReviewFileError);
    await expect(openReviewFile('{"kind":"request"}')).rejects.toBeInstanceOf(ReviewFileError);
    await expect(
      openReviewFile(
        JSON.stringify({ format: 'rowspams-planner-review', version: 2, kind: 'request' }),
      ),
    ).rejects.toThrow(/newer version/);
  });
});

describe('coach drafts', () => {
  it('turns edits into suggestions and skips unchanged values', () => {
    const { data, workout, meal, timeline } = fixture();
    const req = request(data);
    const slot = workout.slots[0]!;
    const [first, second] = timeline.blocks;
    const draft = {
      ...EMPTY_DRAFT,
      reviewer: ' Coach ',
      note: 'Good week.',
      comments: {
        [`meal:${meal.id}`]: { target: { type: 'meal' as const, mealId: meal.id }, text: 'Fine' },
        general: { target: { type: 'general' as const }, text: '   ' },
      },
      slots: { [`${workout.id}:${slot.id}`]: { targetSets: 4, targetReps: { min: 6, max: 8 } } },
      portions: { [`${meal.id}:0`]: 80 },
      blocks: {
        [`${timeline.id}:${first!.id}`]: { start: '07:00' },
        [`${timeline.id}:${second!.id}`]: { start: '16:30', end: '18:00' },
      },
    };
    const changes = draftSuggestions(req, draft);
    expect(changes.map((c) => c.type)).toEqual(['workoutSlot', 'timeBlock']);
    const response = buildReviewResponse(req, draft, { id: id(), now: NOW });
    expect(response.reviewer).toBe('Coach');
    expect(response.comments).toHaveLength(1);
    const lookup = lookupFromRequest(req);
    expect(describeChange(changes[0]!, lookup)).toEqual({
      what: 'Push (chest focus): Barbell bench press',
      from: '3 sets of 8–10 reps',
      to: '4 sets of 6–8 reps',
    });
    expect(describeChange(changes[1]!, lookup)).toEqual({
      what: 'Training day: Gym',
      from: '17:00–18:30',
      to: '16:30–18:00',
    });
    expect(describeTarget({ type: 'meal', mealId: meal.id }, lookup)).toBe('Meal: Breakfast');
  });
});

describe('applying suggestions', () => {
  function plan(data: CollectionData): PlanRecords {
    return {
      workoutTemplates: data.workoutTemplates,
      mealTemplates: data.mealTemplates,
      scheduleTemplates: data.scheduleTemplates,
      regimens: data.regimens,
    };
  }

  it('suggests and applies a dose change', () => {
    const { data } = fixture();
    const itemId = id();
    data.items[itemId] = {
      id: itemId,
      name: 'Compound A',
      kind: 'compound',
      route: 'injection',
      isCustom: true,
      ...stamp,
    };
    const regimenId = id();
    data.regimens[regimenId] = {
      id: regimenId,
      itemId,
      dose: { value: 10, unit: 'mg' },
      frequency: { type: 'daily' },
      slots: [{}],
      startDate: '2026-11-01',
      ...stamp,
    };
    const req = request(data);
    const draft = { ...EMPTY_DRAFT, doses: { [regimenId]: { value: 12.5, unit: 'mg' } } };
    const [change] = draftSuggestions(req, draft);
    expect(describeChange(change!, lookupFromRequest(req))).toEqual({
      what: 'Dose: Compound A',
      from: '10 mg',
      to: '12.5 mg',
    });
    expect(suggestionState(change!, plan(data))).toBe('ready');
    const applied = applySuggestion(change!, plan(data), NOW);
    expect(applied.collection).toBe('regimens');
    expect(applied.record).toMatchObject({ id: regimenId, dose: { value: 12.5, unit: 'mg' } });
    expect(
      draftSuggestions(req, { ...EMPTY_DRAFT, doses: { [regimenId]: { value: 10, unit: 'mg' } } }),
    ).toEqual([]);
  });

  it('applies through the normal schema and reports later plan changes', () => {
    const { data, workout, meal, timeline, oats } = fixture();
    const slot = workout.slots[0]!;
    const setsChange = {
      type: 'workoutSlot' as const,
      workoutId: workout.id,
      slotId: slot.id,
      from: { targetSets: 3, targetReps: { min: 8, max: 10 } },
      to: { targetSets: 4 },
    };
    expect(suggestionState(setsChange, plan(data))).toBe('ready');
    const applied = applySuggestion(setsChange, plan(data), NOW);
    expect(applied.collection).toBe('workoutTemplates');
    const updated = applied.record as typeof workout;
    expect(updated.slots[0]).toEqual({ id: slot.id, exerciseIds: slot.exerciseIds, targetSets: 4 });
    data.workoutTemplates[workout.id] = updated;
    expect(suggestionState(setsChange, plan(data))).toBe('applied');

    const grams = {
      type: 'mealPortion' as const,
      mealId: meal.id,
      index: 0,
      foodId: oats.id,
      fromGrams: 60,
      toGrams: 100,
    };
    expect(suggestionState(grams, plan(data))).toBe('changed');
    expect((applySuggestion(grams, plan(data), NOW).record as typeof meal).items[0]!.grams).toBe(
      100,
    );

    // A block moved before another is re-sorted; an invalid range is refused.
    const second = timeline.blocks[1]!;
    const move = {
      type: 'timeBlock' as const,
      templateId: timeline.id,
      blockId: second.id,
      from: { start: '17:00', end: '18:30' },
      to: { start: '06:00' },
    };
    const moved = applySuggestion(move, plan(data), NOW).record as typeof timeline;
    expect(moved.blocks.map((b) => b.start)).toEqual(['06:00', '07:00']);
    expect(moved.blocks[0]).not.toHaveProperty('end');
    expect(() =>
      applySuggestion({ ...move, to: { start: '19:00', end: '18:00' } }, plan(data), NOW),
    ).toThrow();

    delete data.mealTemplates[meal.id];
    expect(suggestionState(grams, plan(data))).toBe('missing');
    expect(() => applySuggestion(grams, plan(data), NOW)).toThrow(/no longer exists/);
  });
});
