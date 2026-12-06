// Accepting or rejecting a coach's suggestion, shared by the review screen and the bubbles.
import type { CollectionData } from '@/db/collections';
import {
  applySuggestion,
  coachReviewSchema,
  currentValue,
  describeBlockTimes,
  describeSlotTargets,
  formatQuantity,
  suggestionState,
  type BlockTimes,
  type PlanRecords,
  type Quantity,
  type SlotTargets,
  type SuggestedChange,
} from '@/domain';
import { appStore } from '@/store';

export function planRecords(data: CollectionData): PlanRecords {
  return {
    workoutTemplates: data.workoutTemplates,
    mealTemplates: data.mealTemplates,
    scheduleTemplates: data.scheduleTemplates,
    regimens: data.regimens,
  };
}

function describeValue(change: SuggestedChange, value: unknown): string {
  switch (change.type) {
    case 'workoutSlot':
      return describeSlotTargets(value as SlotTargets);
    case 'mealPortion':
      return `${value as number} g`;
    case 'timeBlock':
      return describeBlockTimes(value as BlockTimes);
    case 'regimenDose':
      return formatQuantity(value as Quantity);
  }
}

/** A line explaining how the suggestion relates to the plan as it is now, if it needs one. */
export function suggestionNote(change: SuggestedChange, plan: PlanRecords): string | undefined {
  switch (suggestionState(change, plan)) {
    case 'ready':
      return undefined;
    case 'applied':
      return 'Your plan already has this.';
    case 'missing':
      return 'This is no longer in your plan, so it can’t be applied.';
    case 'changed':
      return `Your plan has changed since: it now says ${describeValue(
        change,
        currentValue(change, plan),
      )}. Accepting replaces that.`;
  }
}

/**
 * Records the decision on a suggestion; accepting first saves the changed record, validated by
 * its normal schema. Reads the latest data so a decision made elsewhere isn't overwritten.
 */
export async function decideSuggestion(
  reviewId: string,
  suggestionId: string,
  status: 'accepted' | 'rejected',
): Promise<void> {
  const state = appStore.getState();
  const review = state.data.coachReviews[reviewId];
  const suggestion = review?.suggestions.find((s) => s.id === suggestionId);
  if (!review || !suggestion) {
    throw new Error('This review is no longer here');
  }
  const now = new Date().toISOString();
  if (status === 'accepted') {
    const applied = applySuggestion(suggestion.change, planRecords(state.data), now);
    await state.save(applied.collection, applied.record as never);
  }
  await state.save(
    'coachReviews',
    coachReviewSchema.parse({
      ...review,
      suggestions: review.suggestions.map((s) =>
        s.id === suggestionId ? { ...s, status, decidedAt: now } : s,
      ),
      updatedAt: now,
    }),
  );
}
