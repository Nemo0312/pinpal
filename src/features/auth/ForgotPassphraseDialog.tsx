import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { appStore } from '@/store';
import { RestoreBackupDialog } from './RestoreBackupDialog';

const CONFIRM_WORD = 'ERASE';

export function ForgotPassphraseDialog(): React.JSX.Element {
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  async function erase(): Promise<void> {
    setBusy(true);
    await appStore.getState().eraseEverything();
  }

  return (
    <Dialog onOpenChange={() => setConfirm('')}>
      <DialogTrigger asChild>
        <Button variant="link" size="sm">
          Forgot your passphrase?
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Forgot your passphrase?</DialogTitle>
          <DialogDescription>
            Your data is encrypted with it, so it can’t be reset. You can restore a backup (with the
            passphrase that backup used), or erase everything on this device and start over.
          </DialogDescription>
        </DialogHeader>
        <RestoreBackupDialog
          replacesExistingData
          trigger={<Button variant="outline">Restore a backup</Button>}
        />
        <div className="grid gap-2 rounded-lg border border-destructive/40 p-3">
          <Label htmlFor="erase-confirm">
            Type {CONFIRM_WORD} to permanently delete all data on this device
          </Label>
          <Input
            id="erase-confirm"
            autoComplete="off"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <DialogFooter>
            <Button
              variant="destructive"
              disabled={confirm !== CONFIRM_WORD || busy}
              onClick={() => void erase()}
            >
              Erase everything
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
