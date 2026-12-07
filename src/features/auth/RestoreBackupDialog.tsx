import { useState } from 'react';
import { toast } from 'sonner';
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
import { parseBackup } from '@/db/backup';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { MAX_BACKUP_FILE_BYTES, tooLarge } from '@/lib/fileLimits';

export interface RestoreBackupDialogProps {
  trigger: React.ReactNode;
  /** Shown when there is existing data that the restore will replace. */
  replacesExistingData?: boolean;
}

export function RestoreBackupDialog({
  trigger,
  replacesExistingData = false,
}: RestoreBackupDialogProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File>();
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  function reset(): void {
    setFile(undefined);
    setPassphrase('');
    setError(undefined);
    setBusy(false);
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!file || !passphrase) {
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const problem = tooLarge(file, MAX_BACKUP_FILE_BYTES);
      if (problem) throw new Error(problem);
      const backup = parseBackup(await file.text());
      await appStore.getState().restoreBackup(backup, passphrase);
      setOpen(false);
      reset();
      toast.success('Backup restored');
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          reset();
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>Restore a backup</DialogTitle>
            <DialogDescription>
              Use the passphrase that was in use when the backup was made. After restoring, that
              passphrase unlocks the app.
              {replacesExistingData && ' Everything currently on this device will be replaced.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="backup-file">Backup file</Label>
            <Input
              id="backup-file"
              type="file"
              accept="application/json,.json"
              onChange={(e) => setFile(e.target.files?.[0])}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="backup-passphrase">Backup passphrase</Label>
            <Input
              id="backup-passphrase"
              type="password"
              autoComplete="off"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="submit"
              variant={replacesExistingData ? 'destructive' : 'default'}
              disabled={!file || !passphrase || busy}
            >
              {busy ? 'Restoring…' : replacesExistingData ? 'Replace and restore' : 'Restore'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
