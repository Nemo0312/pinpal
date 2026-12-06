import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  applySuggestion,
  coachReviewSchema,
  currentValue,
  describeBlockTimes,
  describeSlotTargets,
  suggestionState,
  type BlockTimes,
  type CoachReview,
  type ReviewSuggestion,
  type SlotTargets,
} from '@/domain';
import { errorMessage } from '@/lib/errors';
import { describeChange, describeTarget, targetKey, type Lookup } from '@/review/build';
import { appStore, useAppStore } from '@/store';
import { useRecord } from '@/store/hooks';

const STATE_TEXT = {
  ready: undefined,
  applied: 'Your plan already has this.',
  missing: 'This is no longer in your plan, so it can’t be applied.',
} as const;

function describeCurrent(s: ReviewSuggestion, value: SlotTargets | BlockTimes | number): string {
  switch (s.change.type) {
    case 'workoutSlot':
      return describeSlotTargets(value as SlotTargets);
    case 'mealPortion':
      return `${value as number} g`;
    case 'timeBlock':
      return describeBlockTimes(value as BlockTimes);
  }
}

/** One review: suggestions to accept or reject, and comments. */
export function CoachReviewScreen(): React.JSX.Element {
  const { reviewId } = useParams();
  const review = useRecord('coachReviews', reviewId);
  const data = useAppStore((s) => s.data);
  const [busy, setBusy] = useState<string>();

  if (!review) {
    return (
      <>
        <PageHeader title="Review not found" backTo="/more/reviews" />
        <p className="text-sm text-muted-foreground">It may have been loaded on another device.</p>
      </>
    );
  }

  const lookup: Lookup = data;
  const plan = {
    workoutTemplates: data.workoutTemplates,
    mealTemplates: data.mealTemplates,
    scheduleTemplates: data.scheduleTemplates,
  };

  async function decide(
    current: CoachReview,
    suggestion: ReviewSuggestion,
    status: 'accepted' | 'rejected',
  ): Promise<void> {
    setBusy(suggestion.id);
    try {
      const now = new Date().toISOString();
      const state = appStore.getState();
      if (status === 'accepted') {
        // Goes through the record's normal schema; an invalid result is refused.
        const applied = applySuggestion(suggestion.change, plan, now);
        await state.save(applied.collection, applied.record as never);
      }
      const next = coachReviewSchema.parse({
        ...current,
        suggestions: current.suggestions.map((s) =>
          s.id === suggestion.id ? { ...s, status, decidedAt: now } : s,
        ),
        updatedAt: now,
      });
      await state.save('coachReviews', next);
      toast.success(status === 'accepted' ? 'Change applied' : 'Suggestion rejected');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(undefined);
    }
  }

  const groups = new Map<string, { label: string; date?: string; texts: string[] }>();
  for (const c of review.comments) {
    const key = targetKey(c.target);
    const group = groups.get(key) ?? {
      label: describeTarget(c.target, lookup),
      ...(c.target.type === 'day' ? { date: c.target.date } : {}),
      texts: [],
    };
    group.texts.push(c.text);
    groups.set(key, group);
  }
  const pending = review.suggestions.filter((s) => !s.status).length;

  return (
    <>
      <PageHeader
        title={review.reviewer ? `Review from ${review.reviewer}` : 'Review'}
        description={`${format(parseISO(review.range.from), 'd MMM')} to ${format(
          parseISO(review.range.to),
          'd MMM yyyy',
        )} · sent ${format(parseISO(review.respondedAt), 'd MMM yyyy')}`}
        backTo="/more/reviews"
      />
      <div className="grid gap-4">
        {review.note && (
          <section aria-labelledby="review-note" className="grid gap-2 rounded-xl border p-4">
            <h2 id="review-note" className="font-medium">
              Note
            </h2>
            <p className="text-sm whitespace-pre-wrap">{review.note}</p>
          </section>
        )}

        <section aria-labelledby="review-suggestions" className="grid gap-3 rounded-xl border p-4">
          <h2 id="review-suggestions" className="font-medium">
            Suggested changes
          </h2>
          {review.suggestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes suggested.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {pending === 0
                  ? 'All decided.'
                  : `${pending} to decide. Accepted changes update your plan; nothing changes until you accept.`}
              </p>
              <ul className="grid gap-3">
                {review.suggestions.map((s) => {
                  const { what, from, to } = describeChange(s.change, lookup);
                  const state = suggestionState(s.change, plan);
                  const now = currentValue(s.change, plan);
                  const note =
                    state === 'changed' && now !== undefined
                      ? `Your plan has changed since: it now says ${describeCurrent(s, now)}. Accepting replaces that.`
                      : state === 'changed'
                        ? undefined
                        : STATE_TEXT[state];
                  return (
                    <li
                      key={s.id}
                      aria-label={what}
                      className="grid gap-2 rounded-md border-l-2 border-primary bg-muted/40 p-3 text-sm"
                    >
                      <span className="font-medium">{what}</span>
                      <span>
                        <span className="text-muted-foreground line-through">{from}</span>
                        {' → '}
                        <span className="font-medium">{to}</span>
                      </span>
                      {!s.status && note && <span className="text-muted-foreground">{note}</span>}
                      {s.status ? (
                        <Badge variant={s.status === 'accepted' ? 'default' : 'secondary'}>
                          {s.status === 'accepted' ? 'Accepted' : 'Rejected'}
                        </Badge>
                      ) : (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={busy !== undefined || state === 'missing'}
                            onClick={() => void decide(review, s, 'accepted')}
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy !== undefined}
                            onClick={() => void decide(review, s, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="review-comments" className="grid gap-3 rounded-xl border p-4">
          <h2 id="review-comments" className="font-medium">
            Comments
          </h2>
          {groups.size === 0 ? (
            <p className="text-sm text-muted-foreground">No comments.</p>
          ) : (
            <ul className="grid gap-3">
              {[...groups.entries()].map(([key, g]) => (
                <li key={key} className="grid gap-1 text-sm">
                  <span className="font-medium">
                    {g.date ? (
                      <Link to={`/week?date=${g.date}`} className="hover:underline">
                        {g.label}
                      </Link>
                    ) : (
                      g.label
                    )}
                  </span>
                  {g.texts.map((t, i) => (
                    <p key={i} className="whitespace-pre-wrap text-muted-foreground">
                      {t}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
