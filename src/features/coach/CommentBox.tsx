import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ReviewTarget } from '@/domain';
import { targetKey, type CoachDraft } from '@/review/build';

/** A comment on one target, opened on demand. */
export function CommentBox({
  target,
  label,
  draft,
  setDraft,
}: {
  target: ReviewTarget;
  /** What the comment is about, for screen readers ("Comment on Push: Bench press"). */
  label: string;
  draft: CoachDraft;
  setDraft: React.Dispatch<React.SetStateAction<CoachDraft>>;
}): React.JSX.Element {
  const key = targetKey(target);
  const text = draft.comments[key]?.text ?? '';
  const [open, setOpen] = useState(text !== '');
  const id = `comment-${key.replaceAll(':', '-')}`;

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="justify-self-start"
        aria-label={`Comment on ${label}`}
        onClick={() => setOpen(true)}
      >
        Comment
      </Button>
    );
  }
  return (
    <div className="grid gap-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Comment on {label}
      </Label>
      <Textarea
        id={id}
        rows={2}
        maxLength={2000}
        autoFocus={text === ''}
        value={text}
        onChange={(e) =>
          setDraft((d) => ({
            ...d,
            comments: { ...d.comments, [key]: { target, text: e.target.value } },
          }))
        }
      />
    </div>
  );
}
