import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { weekNoteSchema } from '@/domain';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { useCollection } from '@/store/hooks';
import { peekDraft } from '@/features/lock/drafts';
import { useLockDraft } from '@/features/lock/useLockDraft';

/** The user's notes for a week, plus any text kept from an import. Keyed by the week's start. */
export function WeekNotes({ dates }: { dates: string[] }): React.JSX.Element {
  // Imported weeks may start on a different weekday, so any date in the week matches.
  const note = useCollection('weekNotes')
    .filter((n) => dates.includes(n.id))
    .toSorted((a, b) => (a.id === dates[0] ? -1 : b.id === dates[0] ? 1 : 0))[0];
  const draftKey = `weekNotes:${dates[0]}`;
  const [draft, setDraft] = useState(
    () => peekDraft<{ text: string }>(draftKey)?.text ?? note?.notes ?? '',
  );
  const [loadedFor, setLoadedFor] = useState(note?.updatedAt);
  if (note?.updatedAt !== loadedFor) {
    setLoadedFor(note?.updatedAt);
    setDraft(note?.notes ?? '');
  }

  useLockDraft(draftKey, 'Week notes', { text: draft }, draft.trim() !== (note?.notes ?? ''));

  async function save(): Promise<void> {
    const now = new Date().toISOString();
    const text = draft.trim();
    const parsed = weekNoteSchema.safeParse({
      id: note?.id ?? dates[0],
      ...(text ? { notes: text } : {}),
      ...(note?.imported ? { imported: note.imported } : {}),
      createdAt: note?.createdAt ?? now,
      updatedAt: now,
    });
    if (!parsed.success) {
      toast.error(errorMessage(parsed.error));
      return;
    }
    try {
      await appStore.getState().save('weekNotes', parsed.data);
      toast.success('Week notes saved');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <section aria-labelledby="week-notes-heading" className="grid gap-3 rounded-xl border p-4">
      <h2 id="week-notes-heading" className="font-medium">
        Notes
      </h2>
      <div className="grid gap-2">
        <Label htmlFor="week-notes" className="sr-only">
          Notes for this week
        </Label>
        <Textarea
          id="week-notes"
          rows={4}
          maxLength={5000}
          placeholder="How the week went, what to change next week"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </div>
      <Button
        className="justify-self-start"
        size="sm"
        disabled={draft.trim() === (note?.notes ?? '')}
        onClick={() => void save()}
      >
        Save notes
      </Button>
      {note?.imported && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Imported notes</summary>
          <div className="mt-2 max-h-[60vh] overflow-y-auto rounded-md bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap">
            {note.imported}
          </div>
        </details>
      )}
    </section>
  );
}
