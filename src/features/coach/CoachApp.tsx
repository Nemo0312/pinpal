import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BRAND } from '@/lib/brand';
import { downloadBlob } from '@/lib/download';
import { errorMessage } from '@/lib/errors';
import { shareFile } from '@/lib/share';
import {
  buildReviewResponse,
  draftComments,
  draftSuggestions,
  EMPTY_DRAFT,
  lookupFromRequest,
  type CoachDraft,
} from '@/review/build';
import {
  reviewFileName,
  reviewResponseSchema,
  sealReviewFile,
  type OpenedReviewFile,
  type ReviewRequest,
} from '@/review/file';
import {
  CheckInsSection,
  DaysSection,
  MealsSection,
  PhotosSection,
  RecordsSection,
  RegimensSection,
  TimelinesSection,
  WorkoutsSection,
} from './CoachSections';
import { closeCoachMode } from './coachMode';
import { OpenReviewFileForm } from './OpenReviewFileForm';

function range(request: ReviewRequest): string {
  const { from, to } = request.range;
  return `${format(parseISO(from), 'd MMM')} to ${format(parseISO(to), 'd MMM yyyy')}`;
}

function Reviewing({
  request,
  password,
}: {
  request: ReviewRequest;
  password?: string;
}): React.JSX.Element {
  const [draft, setDraft] = useState<CoachDraft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState(false);
  const lookup = lookupFromRequest(request);
  const comments = draftComments(draft).length;
  const suggestions = draftSuggestions(request, draft).length;
  const dirty = comments > 0 || suggestions > 0 || draft.note.trim() !== '';

  // Everything is in memory only; warn before the tab closes with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function makeFile(): Promise<File | undefined> {
    const response = buildReviewResponse(request, draft, {
      id: crypto.randomUUID(),
      now: new Date().toISOString(),
    });
    const checked = reviewResponseSchema.safeParse(response);
    if (!checked.success) {
      toast.error(`Check your edits: ${errorMessage(checked.error)}`);
      return undefined;
    }
    const text = await sealReviewFile(checked.data, password);
    return new File([text], reviewFileName('response', request.range.from, request.range.to), {
      type: 'application/json',
    });
  }

  async function send(action: 'download' | 'share'): Promise<void> {
    setBusy(true);
    try {
      const file = await makeFile();
      if (!file) return;
      if (action === 'download') {
        downloadBlob(file.name, file);
        toast.success('Response saved. Send it back to the person who asked.');
      } else {
        const outcome = await shareFile(file, {
          subject: `${BRAND.name} review`,
          body: 'Here is my review. Open it in your planner under More, Coach reviews.',
        });
        if (outcome === 'shared') toast.success('Response shared');
        if (outcome === 'downloaded') {
          toast.success('Response downloaded. Attach it to the email draft that opened.');
        }
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const sectionProps = { request, lookup, draft, setDraft };
  return (
    <div className="grid gap-4 pb-28">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Review: {range(request)}</h1>
        <p className="text-sm text-muted-foreground">
          Comment on anything, and change sets and reps, grams or block times to suggest edits. The
          person accepts or rejects each one. Nothing is saved on this device.
        </p>
      </header>
      {request.message && (
        <Alert>
          <AlertDescription className="whitespace-pre-wrap">
            <span className="font-medium text-foreground">Their message: </span>
            {request.message}
          </AlertDescription>
        </Alert>
      )}
      <section aria-labelledby="coach-overall" className="grid gap-3 rounded-xl border p-4">
        <h2 id="coach-overall" className="font-medium">
          Overall
        </h2>
        <div className="grid gap-2 sm:max-w-xs">
          <Label htmlFor="coach-name">Your name (optional)</Label>
          <Input
            id="coach-name"
            maxLength={80}
            value={draft.reviewer}
            onChange={(e) => setDraft((d) => ({ ...d, reviewer: e.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="coach-note">Overall note</Label>
          <Textarea
            id="coach-note"
            rows={4}
            maxLength={5000}
            value={draft.note}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
          />
        </div>
      </section>
      <DaysSection {...sectionProps} />
      <WorkoutsSection {...sectionProps} />
      <MealsSection {...sectionProps} />
      <TimelinesSection {...sectionProps} />
      <RegimensSection {...sectionProps} />
      <CheckInsSection {...sectionProps} />
      <PhotosSection {...sectionProps} />
      <RecordsSection request={request} />

      <div className="fixed inset-x-0 bottom-0 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3">
          <p className="flex-1 text-sm text-muted-foreground" aria-live="polite">
            {comments} {comments === 1 ? 'comment' : 'comments'}, {suggestions} suggested{' '}
            {suggestions === 1 ? 'change' : 'changes'}
          </p>
          <Button variant="outline" disabled={busy} onClick={() => void send('share')}>
            Email or share
          </Button>
          <Button disabled={busy} onClick={() => void send('download')}>
            Save response
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Coach mode: open a review request, comment and suggest, save a response. No vault needed. */
export default function CoachApp(): React.JSX.Element {
  const [opened, setOpened] = useState<OpenedReviewFile>();
  const request = opened?.payload.kind === 'request' ? opened.payload : undefined;

  function leave(): void {
    if (request && !window.confirm('Close this review? Anything not saved to a file is lost.')) {
      return;
    }
    closeCoachMode();
  }

  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="flex-1 text-sm font-medium">Coach mode</span>
        <ThemeToggle />
        <Button variant="ghost" size="sm" onClick={leave}>
          Close
        </Button>
      </div>
      <main className="mx-auto max-w-3xl px-4 pt-4">
        {request ? (
          <Reviewing key={request.id} request={request} password={opened?.password} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Open a review file</CardTitle>
              <CardDescription>
                Someone sent you their plan and logs to review. Open the file here; it stays in this
                tab only and is gone when you close it.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <OpenReviewFileForm
                id="coach-file"
                label="Review file"
                onOpened={(file) => {
                  if (file.payload.kind === 'response') {
                    toast.error(
                      'This is a review response. Open it in your own planner under More, Coach reviews.',
                    );
                    return;
                  }
                  setOpened(file);
                }}
              />
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
