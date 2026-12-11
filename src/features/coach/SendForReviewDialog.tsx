import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MIN_PASSPHRASE_LENGTH } from '@/crypto/vault';
import { bytesToBase64 } from '@/crypto/encoding';
import { addDaysIso } from '@/domain';
import {
  photosInRange,
  EXPORT_SECTIONS,
  SECTION_LABELS,
  type ExportSection,
} from '@/export/tables';
import { BRAND } from '@/lib/brand';
import { downloadBlob } from '@/lib/download';
import { errorMessage } from '@/lib/errors';
import { shareFile } from '@/lib/share';
import { useToday } from '@/lib/useToday';
import { buildReviewRequest } from '@/review/build';
import { reviewFileName, sealReviewFile, type ReviewRequest } from '@/review/file';
import { appStore, selectSettings } from '@/store';

const DEFAULT_SECTIONS: ExportSection[] = ['plan', 'logs', 'checkIns'];

async function makeRequestFile(choice: {
  from: string;
  to: string;
  sections: Set<ExportSection>;
  message: string;
  password: string;
  onProgress: (message: string) => void;
}): Promise<File> {
  const state = appStore.getState();
  const images: ReviewRequest['images'] = [];
  if (choice.sections.has('photos')) {
    const photos = photosInRange(state.data, choice.from, choice.to);
    for (const [i, photo] of photos.entries()) {
      choice.onProgress(`Decrypting photo ${i + 1} of ${photos.length}…`);
      const bytes = await state.readBlob(photo.blobId);
      if (bytes)
        images.push({ photoId: photo.id, mimeType: photo.mimeType, base64: bytesToBase64(bytes) });
    }
  }
  const request = buildReviewRequest(
    state.data,
    {
      id: crypto.randomUUID(),
      now: new Date().toISOString(),
      from: choice.from,
      to: choice.to,
      sections: new Set(EXPORT_SECTIONS.filter((s) => choice.sections.has(s))),
      massUnit: selectSettings(state).massUnit,
      message: choice.message,
    },
    images,
  );
  choice.onProgress(choice.password ? 'Protecting the file…' : 'Building the file…');
  const text = await sealReviewFile(request, choice.password || undefined);
  return new File([text], reviewFileName('request', choice.from, choice.to), {
    type: 'application/json',
  });
}

/** Builds a review request for a coach: a range, sections, a message and an optional password. */
export function SendForReviewDialog(): React.JSX.Element {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState({ from: addDaysIso(today, -13), to: today });
  const [sections, setSections] = useState(new Set<ExportSection>(DEFAULT_SECTIONS));
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [progress, setProgress] = useState<string>();

  const rangeValid = range.from !== '' && range.to !== '' && range.from <= range.to;
  const passwordProblem =
    password === ''
      ? undefined
      : password.length < MIN_PASSPHRASE_LENGTH
        ? `Use at least ${MIN_PASSPHRASE_LENGTH} characters.`
        : password !== confirm
          ? 'The passwords don’t match.'
          : undefined;
  const ready =
    rangeValid && sections.size > 0 && !passwordProblem && (password !== '' || understood);

  async function run(action: 'download' | 'share'): Promise<void> {
    setProgress('Preparing…');
    try {
      const file = await makeRequestFile({
        ...range,
        sections,
        message,
        password,
        onProgress: setProgress,
      });
      if (action === 'download') {
        downloadBlob(file.name, file);
        toast.success('Review file downloaded');
        setOpen(false);
      } else {
        const outcome = await shareFile(file, {
          subject: `${BRAND.name}: please review`,
          body: [
            'Could you review my plan and logs?',
            `Open the attached file at the ${BRAND.name} app: choose “Review someone else’s file (coach mode)”.`,
            password ? 'I’ll send you the share password separately.' : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        });
        if (outcome === 'shared') toast.success('Review file shared');
        if (outcome === 'downloaded') {
          toast.success('Review file downloaded. Attach it to the email draft that opened.');
        }
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRange({ from: addDaysIso(today, -13), to: today });
          setSections(new Set(DEFAULT_SECTIONS));
          setMessage('');
          setPassword('');
          setConfirm('');
          setUnderstood(false);
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button>Send for review</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send for review</DialogTitle>
          <DialogDescription>
            Makes a file for your coach. They open it in this app’s coach mode, comment, suggest
            changes and send a response file back.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3">
            {(['from', 'to'] as const).map((end) => (
              <div key={end} className="grid gap-2">
                <Label htmlFor={`review-${end}`}>{end === 'from' ? 'From' : 'To'}</Label>
                <Input
                  id={`review-${end}`}
                  type="date"
                  value={range[end]}
                  onChange={(e) => setRange((r) => ({ ...r, [end]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Sections</legend>
            {EXPORT_SECTIONS.map((s) => (
              <div key={s} className="flex items-center gap-2">
                <Checkbox
                  id={`review-section-${s}`}
                  checked={sections.has(s)}
                  onCheckedChange={(v) =>
                    setSections((current) => {
                      const next = new Set(current);
                      if (v === true) next.add(s);
                      else next.delete(s);
                      return next;
                    })
                  }
                />
                <Label htmlFor={`review-section-${s}`} className="font-normal">
                  {SECTION_LABELS[s]}
                </Label>
              </div>
            ))}
          </fieldset>
          <div className="grid gap-2">
            <Label htmlFor="review-message">Message (optional)</Label>
            <Textarea
              id="review-message"
              rows={3}
              maxLength={5000}
              placeholder="What would you like feedback on?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="review-password">Share password (optional)</Label>
            <Input
              id="review-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {password !== '' && (
              <>
                <Label htmlFor="review-password-confirm">Confirm share password</Label>
                <Input
                  id="review-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </>
            )}
            <p className="text-sm text-muted-foreground">
              {passwordProblem ??
                'Encrypts the file and the coach’s response. Send the password separately, not in the same email. It is not your passphrase.'}
            </p>
          </div>
          {password === '' && (
            <>
              <Alert>
                <AlertTitle>Without a share password the file is not encrypted</AlertTitle>
                <AlertDescription>
                  Anyone who gets it can read everything in it
                  {sections.has('photos') ? ', including the photos' : ''}.
                </AlertDescription>
              </Alert>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="review-understood"
                  className="mt-0.5"
                  checked={understood}
                  onCheckedChange={(v) => setUnderstood(v === true)}
                />
                <Label htmlFor="review-understood" className="font-normal">
                  I understand this file isn’t protected
                </Label>
              </div>
            </>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            disabled={!ready || progress !== undefined}
            onClick={() => void run('share')}
          >
            Email or share
          </Button>
          <Button disabled={!ready || progress !== undefined} onClick={() => void run('download')}>
            {progress ?? 'Download'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
