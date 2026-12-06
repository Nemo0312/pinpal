// Pure builders for review files, and plain-language labels for what comments point at.
import { format, parseISO } from 'date-fns';
import type { CollectionData } from '@/db/collections';
import {
  describeBlockTimes,
  describeSlotTargets,
  formatQuantity,
  type BlockTimes,
  type MassUnit,
  type Quantity,
  type ReviewComment,
  type ReviewTarget,
  type SlotTargets,
  type SuggestedChange,
} from '@/domain';
import { buildExportTables, photosInRange, type ExportSection } from '@/export/tables';
import { REVIEW_FORMAT, type ReviewRequest, type ReviewResponse } from './file';

export interface RequestOptions {
  id: string;
  now: string;
  from: string;
  to: string;
  sections: ReadonlySet<ExportSection>;
  massUnit: MassUnit;
  message?: string;
}

type Records = ReviewRequest['records'];

/** The request's records: what a coach may comment on or edit, and the names those refer to. */
export function buildReviewRequest(
  data: CollectionData,
  options: RequestOptions,
  images: ReviewRequest['images'] = [],
): ReviewRequest {
  const { from, to, sections } = options;
  const live = <T extends { archivedAt?: string }>(r: Record<string, T>): T[] =>
    Object.values(r).filter((x) => !x.archivedAt);
  const records: Records = {
    regimens: [],
    items: [],
    workoutTemplates: [],
    mealTemplates: [],
    scheduleTemplates: [],
    dayTypes: [],
    blockTypes: [],
    exercises: [],
    foods: [],
    checkIns: [],
    trackingFields: [],
    photos: [],
  };
  if (sections.has('plan')) {
    records.regimens = Object.values(data.regimens).filter(
      (r) => r.startDate <= to && (r.endDate ?? '9999-12-31') >= from,
    );
    const itemIds = new Set(records.regimens.map((r) => r.itemId));
    records.items = Object.values(data.items).filter((i) => itemIds.has(i.id));
    records.workoutTemplates = live(data.workoutTemplates);
    records.mealTemplates = live(data.mealTemplates);
    records.scheduleTemplates = live(data.scheduleTemplates);
    records.dayTypes = Object.values(data.dayTypes);
    records.blockTypes = Object.values(data.blockTypes);
    const exerciseIds = new Set(
      records.workoutTemplates.flatMap((w) => w.slots.flatMap((s) => s.exerciseIds)),
    );
    records.exercises = Object.values(data.exercises).filter((e) => exerciseIds.has(e.id));
    const foodIds = new Set(records.mealTemplates.flatMap((m) => m.items.map((p) => p.foodId)));
    records.foods = Object.values(data.foods).filter((f) => foodIds.has(f.id));
  }
  if (sections.has('checkIns')) {
    records.checkIns = Object.values(data.checkIns)
      .filter((c) => c.date >= from && c.date <= to)
      .toSorted((a, b) => a.date.localeCompare(b.date));
    records.trackingFields = Object.values(data.trackingFields).filter(
      (f) => f.scope === 'checkIn',
    );
  }
  if (sections.has('photos')) {
    records.photos = photosInRange(data, from, to);
  }
  return {
    format: REVIEW_FORMAT,
    version: 1,
    kind: 'request',
    id: options.id,
    createdAt: options.now,
    range: { from, to },
    sections: [...sections],
    ...(options.message?.trim() ? { message: options.message.trim() } : {}),
    tables: buildExportTables(data, { sections, from, to, massUnit: options.massUnit }),
    records,
    images,
  };
}

/** Planned days in the request, with a short summary, for day comments. */
export function requestDays(request: ReviewRequest): Array<{ date: string; summary: string }> {
  const days = request.tables.find((t) => t.section === 'plan' && t.title === 'Days');
  return (days?.rows ?? []).map((r) => ({
    date: r[0]!,
    summary: [r[1], r[2], r[4]].filter(Boolean).join(' · '),
  }));
}

// --- Coach drafts -------------------------------------------------------------------------

export function targetKey(target: ReviewTarget): string {
  switch (target.type) {
    case 'general':
      return 'general';
    case 'day':
      return `day:${target.date}`;
    case 'workoutSlot':
      return `workoutSlot:${target.workoutId}:${target.slotId}`;
    case 'meal':
      return `meal:${target.mealId}`;
    case 'timeBlock':
      return `timeBlock:${target.templateId}:${target.blockId}`;
    default:
      return `${target.type}:${target.id}`;
  }
}

export interface CoachDraft {
  reviewer: string;
  note: string;
  /** Comment text by target key. */
  comments: Record<string, { target: ReviewTarget; text: string }>;
  /** Edited slot targets by `workoutId:slotId`. */
  slots: Record<string, SlotTargets>;
  /** Edited grams by `mealId:index`. */
  portions: Record<string, number>;
  /** Edited block times by `templateId:blockId`. */
  blocks: Record<string, BlockTimes>;
  /** Edited doses by regimen id. */
  doses: Record<string, Quantity>;
}

export const EMPTY_DRAFT: CoachDraft = {
  reviewer: '',
  note: '',
  comments: {},
  slots: {},
  portions: {},
  blocks: {},
  doses: {},
};

/** Suggestions are the draft's edits that differ from the request's values. */
export function draftSuggestions(request: ReviewRequest, draft: CoachDraft): SuggestedChange[] {
  const changes: SuggestedChange[] = [];
  for (const w of request.records.workoutTemplates) {
    for (const slot of w.slots) {
      const edited = draft.slots[`${w.id}:${slot.id}`];
      if (!edited) continue;
      const from: SlotTargets = {
        ...(slot.targetSets !== undefined ? { targetSets: slot.targetSets } : {}),
        ...(slot.targetReps ? { targetReps: slot.targetReps } : {}),
      };
      if (describeSlotTargets(from) !== describeSlotTargets(edited)) {
        changes.push({ type: 'workoutSlot', workoutId: w.id, slotId: slot.id, from, to: edited });
      }
    }
  }
  for (const m of request.records.mealTemplates) {
    m.items.forEach((p, index) => {
      const grams = draft.portions[`${m.id}:${index}`];
      if (grams !== undefined && grams !== p.grams) {
        changes.push({
          type: 'mealPortion',
          mealId: m.id,
          index,
          foodId: p.foodId,
          fromGrams: p.grams,
          toGrams: grams,
        });
      }
    });
  }
  for (const t of request.records.scheduleTemplates) {
    for (const b of t.blocks) {
      const edited = draft.blocks[`${t.id}:${b.id}`];
      const from: BlockTimes = { start: b.start, ...(b.end ? { end: b.end } : {}) };
      if (edited && describeBlockTimes(edited) !== describeBlockTimes(from)) {
        changes.push({ type: 'timeBlock', templateId: t.id, blockId: b.id, from, to: edited });
      }
    }
  }
  for (const r of request.records.regimens) {
    const edited = draft.doses[r.id];
    const unit = edited?.unit.trim();
    // A unit being retyped (empty for a moment) isn't a suggestion yet.
    if (edited && unit && (edited.value !== r.dose.value || unit !== r.dose.unit)) {
      changes.push({
        type: 'regimenDose',
        regimenId: r.id,
        from: r.dose,
        to: { value: edited.value, unit },
      });
    }
  }
  return changes;
}

export function draftComments(draft: CoachDraft): ReviewComment[] {
  return Object.values(draft.comments)
    .filter((c) => c.text.trim())
    .map((c) => ({ id: crypto.randomUUID(), target: c.target, text: c.text.trim() }));
}

export function buildReviewResponse(
  request: ReviewRequest,
  draft: CoachDraft,
  options: { id: string; now: string },
): ReviewResponse {
  return {
    format: REVIEW_FORMAT,
    version: 1,
    kind: 'response',
    id: options.id,
    requestId: request.id,
    createdAt: options.now,
    range: request.range,
    ...(draft.reviewer.trim() ? { reviewer: draft.reviewer.trim().slice(0, 80) } : {}),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    comments: draftComments(draft),
    suggestions: draftSuggestions(request, draft).map((change) => ({
      id: crypto.randomUUID(),
      change,
    })),
  };
}

// --- Labels --------------------------------------------------------------------------------

export interface Lookup {
  workoutTemplates: Record<
    string,
    { name: string; focus?: string; slots: Array<{ id: string; exerciseIds: string[] }> }
  >;
  mealTemplates: Record<string, { name: string; items: Array<{ foodId: string }> }>;
  scheduleTemplates: Record<
    string,
    {
      name: string;
      dayTypeId: string;
      blocks: Array<{ id: string; blockTypeId: string; label?: string }>;
    }
  >;
  regimens: Record<string, { itemId: string }>;
  items: Record<string, { name: string }>;
  exercises: Record<string, { name: string }>;
  foods: Record<string, { name: string }>;
  dayTypes: Record<string, { name: string }>;
  blockTypes: Record<string, { name: string }>;
  checkIns: Record<string, { date: string }>;
  photos: Record<string, { takenOn: string; pose?: string }>;
}

export function lookupFromRequest(request: ReviewRequest): Lookup {
  const byId = <T extends { id: string }>(list: T[]): Record<string, T> =>
    Object.fromEntries(list.map((x) => [x.id, x]));
  const r = request.records;
  return {
    workoutTemplates: byId(r.workoutTemplates),
    mealTemplates: byId(r.mealTemplates),
    scheduleTemplates: byId(r.scheduleTemplates),
    regimens: byId(r.regimens),
    items: byId(r.items),
    exercises: byId(r.exercises),
    foods: byId(r.foods),
    dayTypes: byId(r.dayTypes),
    blockTypes: byId(r.blockTypes),
    checkIns: byId(r.checkIns),
    photos: byId(r.photos),
  };
}

const day = (date: string): string => format(parseISO(date), 'EEE d MMM yyyy');

export function workoutName(w: { name: string; focus?: string } | undefined): string {
  return w ? (w.focus ? `${w.name} (${w.focus})` : w.name) : 'A removed workout';
}

export function slotName(lookup: Lookup, workoutId: string, slotId: string): string {
  const w = lookup.workoutTemplates[workoutId];
  const slot = w?.slots.find((s) => s.id === slotId);
  const exercise = slot
    ? slot.exerciseIds.map((id) => lookup.exercises[id]?.name ?? 'Exercise').join(' or ')
    : 'a removed exercise';
  return `${workoutName(w)}: ${exercise}`;
}

export function blockName(lookup: Lookup, templateId: string, blockId: string): string {
  const t = lookup.scheduleTemplates[templateId];
  const block = t?.blocks.find((b) => b.id === blockId);
  const timeline = t ? (lookup.dayTypes[t.dayTypeId]?.name ?? t.name) : 'A removed timeline';
  const label = block
    ? (block.label ?? lookup.blockTypes[block.blockTypeId]?.name ?? 'Block')
    : 'a removed block';
  return `${timeline}: ${label}`;
}

/** "Push (chest focus): Bench press", "Thu 3 Dec 2026", "Check-in, 3 Dec 2026"… */
export function describeTarget(target: ReviewTarget, lookup: Lookup): string {
  switch (target.type) {
    case 'general':
      return 'Overall';
    case 'day':
      return day(target.date);
    case 'regimen': {
      const regimen = lookup.regimens[target.id];
      return regimen
        ? `Dose schedule: ${lookup.items[regimen.itemId]?.name ?? 'Item'}`
        : 'A removed dose schedule';
    }
    case 'workoutSlot':
      return slotName(lookup, target.workoutId, target.slotId);
    case 'meal':
      return `Meal: ${lookup.mealTemplates[target.mealId]?.name ?? 'a removed meal'}`;
    case 'timeBlock':
      return blockName(lookup, target.templateId, target.blockId);
    case 'checkIn': {
      const c = lookup.checkIns[target.id];
      return c ? `Check-in, ${day(c.date)}` : 'A removed check-in';
    }
    case 'photo': {
      const p = lookup.photos[target.id];
      return p ? `Photo, ${day(p.takenOn)}${p.pose ? `, ${p.pose}` : ''}` : 'A removed photo';
    }
  }
}

/** "Push: Bench press — 3 sets of 8 reps → 4 sets of 6–8 reps". */
export function describeChange(
  change: SuggestedChange,
  lookup: Lookup,
): { what: string; from: string; to: string } {
  switch (change.type) {
    case 'workoutSlot':
      return {
        what: slotName(lookup, change.workoutId, change.slotId),
        from: describeSlotTargets(change.from),
        to: describeSlotTargets(change.to),
      };
    case 'mealPortion':
      return {
        what: `${lookup.mealTemplates[change.mealId]?.name ?? 'A removed meal'}: ${
          lookup.foods[change.foodId]?.name ?? 'Food'
        }`,
        from: `${change.fromGrams} g`,
        to: `${change.toGrams} g`,
      };
    case 'timeBlock':
      return {
        what: blockName(lookup, change.templateId, change.blockId),
        from: describeBlockTimes(change.from),
        to: describeBlockTimes(change.to),
      };
    case 'regimenDose': {
      const regimen = lookup.regimens[change.regimenId];
      return {
        what: `Dose: ${regimen ? (lookup.items[regimen.itemId]?.name ?? 'Item') : 'a removed dose schedule'}`,
        from: formatQuantity(change.from),
        to: formatQuantity(change.to),
      };
    }
  }
}

/** The target a suggestion belongs to, so it shows next to the comments on the same thing. */
export function suggestionTarget(change: SuggestedChange): ReviewTarget {
  switch (change.type) {
    case 'workoutSlot':
      return { type: 'workoutSlot', workoutId: change.workoutId, slotId: change.slotId };
    case 'mealPortion':
      return { type: 'meal', mealId: change.mealId };
    case 'timeBlock':
      return { type: 'timeBlock', templateId: change.templateId, blockId: change.blockId };
    case 'regimenDose':
      return { type: 'regimen', id: change.regimenId };
  }
}
