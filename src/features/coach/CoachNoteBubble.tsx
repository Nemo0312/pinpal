import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { ReviewTarget } from '@/domain';
import { cn } from '@/lib/utils';
import { describeTarget, suggestionTarget, targetKey, type Lookup } from '@/review/build';
import { useAppStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { planRecords } from './decide';
import { SuggestionItem } from './SuggestionItem';

interface Entry {
  key: string;
  reviewId: string;
  reviewer: string;
  respondedAt: string;
  target: ReviewTarget;
}

function useEntries(targets: readonly ReviewTarget[]) {
  const reviews = useCollection('coachReviews');
  const keys = new Set(targets.map(targetKey));
  const comments: Array<Entry & { text: string }> = [];
  const suggestions: Array<Entry & { suggestionId: string }> = [];
  for (const r of reviews.toSorted((a, b) => b.respondedAt.localeCompare(a.respondedAt))) {
    const base = { reviewId: r.id, reviewer: r.reviewer ?? 'Coach', respondedAt: r.respondedAt };
    for (const c of r.comments) {
      const key = targetKey(c.target);
      if (keys.has(key)) comments.push({ ...base, key, target: c.target, text: c.text });
    }
    for (const s of r.suggestions) {
      const target = suggestionTarget(s.change);
      const key = targetKey(target);
      if (!s.status && keys.has(key))
        suggestions.push({ ...base, key, target, suggestionId: s.id });
    }
  }
  return { comments, suggestions };
}

function BubbleContent({
  targets,
  comments,
  suggestions,
  readOnly,
}: {
  readOnly: boolean;
  targets: readonly ReviewTarget[];
  comments: Array<Entry & { text: string }>;
  suggestions: Array<Entry & { suggestionId: string }>;
}): React.JSX.Element {
  const data = useAppStore((s) => s.data);
  const lookup: Lookup = data;
  const plan = planRecords(data);
  // With several targets (a whole workout), each entry says which part it's about.
  const many = targets.length > 1;
  return (
    <div className="grid max-h-[60vh] gap-3 overflow-y-auto">
      {suggestions.map((e) => {
        const suggestion = data.coachReviews[e.reviewId]?.suggestions.find(
          (s) => s.id === e.suggestionId,
        );
        return suggestion ? (
          <div key={e.suggestionId} className="grid gap-1">
            <span className="text-xs text-muted-foreground">
              {e.reviewer} suggests{many ? ` for ${describeTarget(e.target, lookup)}` : ''}
            </span>
            <SuggestionItem
              reviewId={e.reviewId}
              suggestion={suggestion}
              lookup={lookup}
              plan={plan}
              compact
              readOnly={readOnly}
            />
          </div>
        ) : null;
      })}
      {comments.map((c, i) => (
        <div key={`${c.reviewId}-${i}`} className="grid gap-0.5 text-sm">
          <span className="text-xs text-muted-foreground">
            {c.reviewer}, {format(parseISO(c.respondedAt), 'd MMM')}
            {many ? ` · ${describeTarget(c.target, lookup)}` : ''}
          </span>
          <p className="whitespace-pre-wrap">{c.text}</p>
        </div>
      ))}
      <Link
        to={`/more/reviews/${(suggestions[0] ?? comments[0])!.reviewId}`}
        className="text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        Open the review
      </Link>
    </div>
  );
}

/**
 * A small "Coach" marker next to something a coach commented on or suggested a change to. It
 * opens a bubble with the comments and any open suggestions, which can be accepted right there.
 * Renders nothing when there's nothing for these targets.
 */
export function CoachNoteBubble({
  targets,
  className,
  readOnly = false,
}: {
  targets: readonly ReviewTarget[];
  className?: string;
  /** In editors, suggestions are shown but decided elsewhere. */
  readOnly?: boolean;
}): React.JSX.Element | null {
  const { comments, suggestions } = useEntries(targets);
  const count = comments.length + suggestions.length;
  if (count === 0) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-6 rounded-full px-2 text-xs',
            suggestions.length > 0 && 'border-primary',
            className,
          )}
          aria-label={`Coach notes: ${comments.length} ${
            comments.length === 1 ? 'comment' : 'comments'
          }${suggestions.length > 0 ? `, ${suggestions.length} to decide` : ''}`}
        >
          Coach {count}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="start">
        <BubbleContent
          targets={targets}
          comments={comments}
          suggestions={suggestions}
          readOnly={readOnly}
        />
      </PopoverContent>
    </Popover>
  );
}
