import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { openCoachMode } from '@/features/coach/coachMode';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { AuthLayout } from './AuthLayout';
import { HomeScreenFirstNotice } from './InstallAppHelp';
import { ForgotPassphraseDialog } from './ForgotPassphraseDialog';

export function UnlockScreen(): React.JSX.Element {
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!passphrase || busy) {
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await appStore.getState().unlock(passphrase);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <HomeScreenFirstNotice hasPlanner={true} />
      <Card>
        <CardHeader>
          <CardTitle>Locked</CardTitle>
          <CardDescription>Enter your passphrase to open your planner.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
            <div className="grid gap-2">
              <Label htmlFor="unlock-passphrase">Passphrase</Label>
              <Input
                id="unlock-passphrase"
                type="password"
                autoComplete="current-password"
                autoFocus
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                aria-invalid={error !== undefined}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={!passphrase || busy}>
              {busy ? 'Unlocking…' : 'Unlock'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="mt-4 text-center">
        <ForgotPassphraseDialog />
      </div>
      <div className="mt-2 text-center">
        <Button variant="link" size="sm" onClick={openCoachMode}>
          Review someone else’s file (coach mode)
        </Button>
      </div>
    </AuthLayout>
  );
}
