import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MIN_PASSPHRASE_LENGTH } from '@/crypto/vault';
import { openCoachMode } from '@/features/coach/coachMode';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { AuthLayout } from './AuthLayout';
import { HomeScreenFirstNotice } from './InstallAppHelp';
import { RestoreBackupDialog } from './RestoreBackupDialog';

export function SetupScreen(): React.JSX.Element {
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [withSample, setWithSample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const tooShort = passphrase.length < MIN_PASSPHRASE_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== passphrase;
  const canSubmit = !tooShort && confirm === passphrase && understood && !busy;

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await appStore.getState().setUp(passphrase);
      if (withSample) {
        // The app opens right away; the sample fills in behind a progress toast.
        const id = toast.loading('Adding sample data…');
        // Loaded only when asked for, so it isn't part of every first visit.
        import('@/features/demo/loadSampleData')
          .then(({ loadSampleData }) => loadSampleData((message) => toast.loading(message, { id })))
          .then(() => toast.success('Sample data added', { id }))
          .catch((e: unknown) => toast.error(errorMessage(e), { id }));
      }
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <HomeScreenFirstNotice hasPlanner={false} />
      <Card>
        <CardHeader>
          <CardTitle>Create your passphrase</CardTitle>
          <CardDescription>
            Everything you enter stays in this browser, encrypted with this passphrase. There is no
            account and no server.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
            <div className="grid gap-2">
              <Label htmlFor="passphrase">Passphrase</Label>
              <Input
                id="passphrase"
                type="password"
                autoComplete="new-password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                aria-describedby="passphrase-hint"
              />
              <p id="passphrase-hint" className="text-xs text-muted-foreground">
                At least {MIN_PASSPHRASE_LENGTH} characters. A few unrelated words work well.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm">Confirm passphrase</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={mismatch}
              />
              {mismatch && <p className="text-xs text-destructive">The passphrases don’t match.</p>}
            </div>
            <div className="flex items-start gap-2">
              <Checkbox
                id="understood"
                checked={understood}
                onCheckedChange={(c) => setUnderstood(c === true)}
              />
              <Label htmlFor="understood" className="leading-snug font-normal">
                I understand that if I forget my passphrase, my data can’t be recovered except from
                a backup.
              </Label>
            </div>
            <div className="flex items-start gap-2">
              <Checkbox
                id="with-sample"
                checked={withSample}
                onCheckedChange={(c) => setWithSample(c === true)}
              />
              <Label htmlFor="with-sample" className="leading-snug font-normal">
                Fill it with made-up sample data so I can look around first. You can start fresh at
                any time.
              </Label>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={!canSubmit}>
              {busy ? 'Creating…' : 'Create and open'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="mt-4 text-center">
        <RestoreBackupDialog
          trigger={
            <Button variant="link" size="sm">
              Restore from a backup instead
            </Button>
          }
        />
      </div>
      <div className="mt-2 text-center">
        <Button variant="link" size="sm" onClick={openCoachMode}>
          Review someone else’s file (coach mode)
        </Button>
      </div>
    </AuthLayout>
  );
}
