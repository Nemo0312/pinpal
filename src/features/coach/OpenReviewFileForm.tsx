import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage } from '@/lib/errors';
import { MAX_REVIEW_FILE_BYTES, tooLarge } from '@/lib/fileLimits';
import { openReviewFile, PasswordNeededError, type OpenedReviewFile } from '@/review/file';

/** Picks a review file and asks for its share password when it has one. */
export function OpenReviewFileForm({
  id,
  label,
  onOpened,
}: {
  id: string;
  label: string;
  onOpened: (opened: OpenedReviewFile) => void;
}): React.JSX.Element {
  const [text, setText] = useState<string>();
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function open(content: string, pass?: string): Promise<void> {
    setBusy(true);
    setError(undefined);
    try {
      onOpened(await openReviewFile(content, pass));
      setNeedsPassword(false);
      setPassword('');
    } catch (e) {
      if (e instanceof PasswordNeededError) {
        setNeedsPassword(true);
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function pick(file: File | undefined): Promise<void> {
    if (!file) return;
    const problem = tooLarge(file, MAX_REVIEW_FILE_BYTES);
    if (problem) {
      setError(problem);
      return;
    }
    const content = await file.text();
    setText(content);
    setNeedsPassword(false);
    await open(content);
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor={id}>{label}</Label>
        <input
          id={id}
          type="file"
          accept=".json,application/json"
          className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
      </div>
      {needsPassword && text !== undefined && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void open(text, password);
          }}
        >
          <Label htmlFor={`${id}-password`}>Share password</Label>
          <p className="text-sm text-muted-foreground">
            This file is protected. Ask the person who sent it for the share password.
          </p>
          <Input
            id={`${id}-password`}
            type="password"
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" className="justify-self-start" disabled={!password || busy}>
            {busy ? 'Opening…' : 'Open'}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
