import { format, parseISO } from 'date-fns';
import { Link, useParams } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { describeTarget, targetKey, type Lookup } from '@/review/build';
import { useAppStore } from '@/store';
import { useRecord } from '@/store/hooks';
import { planRecords } from './decide';
import { SuggestionItem } from './SuggestionItem';

/** One review: suggestions to accept or reject, and comments. */
export function CoachReviewScreen(): React.JSX.Element {
  const { reviewId } = useParams();
  const review = useRecord('coachReviews', reviewId);
  const data = useAppStore((s) => s.data);

  if (!review) {
    return (
      <>
        <PageHeader title="Review not found" backTo="/more/reviews" />
        <p className="text-sm text-muted-foreground">It may have been loaded on another device.</p>
      </>
    );
  }

  const lookup: Lookup = data;
  const plan = planRecords(data);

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
                {review.suggestions.map((s) => (
                  <li key={s.id}>
                    <SuggestionItem
                      reviewId={review.id}
                      suggestion={s}
                      lookup={lookup}
                      plan={plan}
                    />
                  </li>
                ))}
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
