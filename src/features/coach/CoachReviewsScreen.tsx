import { format, parseISO } from 'date-fns';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { coachReviewSchema } from '@/domain';
import { errorMessage } from '@/lib/errors';
import type { OpenedReviewFile } from '@/review/file';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { OpenReviewFileForm } from './OpenReviewFileForm';
import { SendForReviewDialog } from './SendForReviewDialog';

/** Send plans out for review, load responses, and see past reviews. */
export function CoachReviewsScreen(): React.JSX.Element {
  const navigate = useNavigate();
  const reviews = useCollection('coachReviews').toSorted((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  async function load({ payload }: OpenedReviewFile): Promise<void> {
    if (payload.kind !== 'response') {
      toast.error(
        'This is a review request. A coach opens it in coach mode, from the lock screen.',
      );
      return;
    }
    const existing = appStore.getState().data.coachReviews[payload.id];
    if (existing) {
      toast.success('This review was already loaded');
      await navigate(`/more/reviews/${payload.id}`);
      return;
    }
    const now = new Date().toISOString();
    const parsed = coachReviewSchema.safeParse({
      id: payload.id,
      requestId: payload.requestId,
      ...(payload.reviewer ? { reviewer: payload.reviewer } : {}),
      ...(payload.note ? { note: payload.note } : {}),
      range: payload.range,
      respondedAt: payload.createdAt,
      comments: payload.comments,
      suggestions: payload.suggestions,
      createdAt: now,
      updatedAt: now,
    });
    if (!parsed.success) {
      toast.error(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('coachReviews', parsed.data);
      await navigate(`/more/reviews/${payload.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Coach reviews"
        description="Send your plan and logs to someone you chose, then accept or reject what they suggest."
        backTo="/more"
      />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Ask for a review</CardTitle>
            <CardDescription>
              Pick a date range and what to include. Your coach opens the file in this app’s coach
              mode; nothing is uploaded anywhere.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SendForReviewDialog />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Load a response</CardTitle>
            <CardDescription>
              Open the file your coach sent back to see their comments and suggestions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OpenReviewFileForm
              id="response-file"
              label="Response file"
              onOpened={(f) => void load(f)}
            />
          </CardContent>
        </Card>
        <section aria-labelledby="reviews-heading" className="grid gap-2">
          <h2 id="reviews-heading" className="font-medium">
            Past reviews
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reviews loaded yet.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {reviews.map((r) => {
                const pending = r.suggestions.filter((s) => !s.status).length;
                return (
                  <li key={r.id}>
                    <Link
                      to={`/more/reviews/${r.id}`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-accent"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {r.reviewer ?? 'Review'} · {format(parseISO(r.range.from), 'd MMM')} to{' '}
                          {format(parseISO(r.range.to), 'd MMM yyyy')}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {r.comments.length} {r.comments.length === 1 ? 'comment' : 'comments'},{' '}
                          {r.suggestions.length}{' '}
                          {r.suggestions.length === 1 ? 'suggestion' : 'suggestions'}
                          {pending > 0 ? `, ${pending} to decide` : ''}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
