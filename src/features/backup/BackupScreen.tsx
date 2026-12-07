import { useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { backupFileName } from '@/db/backup';
import { RestoreBackupDialog } from '@/features/auth/RestoreBackupDialog';
import { downloadTextFile } from '@/lib/download';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';
import { AutoBackupCard } from './AutoBackupCard';

export function BackupScreen(): React.JSX.Element {
  const lastBackupAt = useAppStore((s) => selectSettings(s).lastBackupAt);
  const [busy, setBusy] = useState(false);

  async function download(): Promise<void> {
    setBusy(true);
    try {
      const backup = await appStore.getState().exportBackup();
      downloadTextFile(backupFileName(backup.createdAt), JSON.stringify(backup));
      toast.success('Backup downloaded');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Backup & restore" backTo="/more" />
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Make a backup</CardTitle>
            <CardDescription>
              The file is encrypted and opens only with your current passphrase. Keep it somewhere
              safe, like a cloud drive or another device.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              {lastBackupAt
                ? `Last backup: ${format(new Date(lastBackupAt), 'd MMM yyyy, HH:mm')}`
                : 'No backup made yet.'}
            </p>
            <Button className="justify-self-start" disabled={busy} onClick={() => void download()}>
              {busy ? 'Preparing…' : 'Download backup'}
            </Button>
          </CardContent>
        </Card>
        <AutoBackupCard />
        <Card>
          <CardHeader>
            <CardTitle>Restore a backup</CardTitle>
            <CardDescription>
              Replaces everything on this device with the backup’s contents.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RestoreBackupDialog
              replacesExistingData
              trigger={<Button variant="outline">Choose backup file…</Button>}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
