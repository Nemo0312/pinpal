import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { suggestionState, type PlanRecords, type ReviewSuggestion } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { describeChange, type Lookup } from '@/review/build';
import { decideSuggestion, suggestionNote } from './decide';

/** One suggested change shown like a tracked change, with Accept and Reject. */
export function SuggestionItem({
  reviewId,
  suggestion,
  lookup,
  plan,
  compact = false,
  readOnly = false,
}: {
  reviewId: string;
  suggestion: ReviewSuggestion;
  lookup: Lookup;
  plan: PlanRecords;
  /** Inside a bubble the target is already clear, so its name is left out. */
  compact?: boolean;
  /** Inside an editor whose unsaved copy would overwrite an accepted change. */
  readOnly?: boolean;
}): React.JSX.Element {
  const [busy, setBusy] = useState(false);
  const { what, from, to } = describeChange(suggestion.change, lookup);
  const state = suggestionState(suggestion.change, plan);
  const note = suggestionNote(suggestion.change, plan);

  async function decide(status: 'accepted' | 'rejected'): Promise<void> {
    setBusy(true);
    try {
      await decideSuggestion(reviewId, suggestion.id, status);
      toast.success(status === 'accepted' ? 'Change applied' : 'Suggestion rejected');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="group"
      aria-label={`Suggestion: ${what}`}
      className="grid gap-2 rounded-md border-l-2 border-primary bg-muted/40 p-3 text-sm"
    >
      {!compact && <span className="font-medium">{what}</span>}
      <span>
        <span className="text-muted-foreground line-through">{from}</span>
        {' → '}
        <span className="font-medium">{to}</span>
      </span>
      {!suggestion.status && note && <span className="text-muted-foreground">{note}</span>}
      {suggestion.status ? (
        <Badge
          className="justify-self-start"
          variant={suggestion.status === 'accepted' ? 'default' : 'secondary'}
        >
          {suggestion.status === 'accepted' ? 'Accepted' : 'Rejected'}
        </Badge>
      ) : readOnly ? (
        <span className="text-xs text-muted-foreground">
          Close this editor to accept or reject it.
        </span>
      ) : (
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={busy || state === 'missing'}
            onClick={() => void decide('accepted')}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void decide('rejected')}
          >
            Reject
          </Button>
        </div>
      )}
    </div>
  );
}
