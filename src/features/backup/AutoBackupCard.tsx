import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { Settings } from '@/domain';
import {
  canWriteToChosenFile,
  chooseBackupFile,
  forgetBackupFile,
  getBackupFile,
  type BackupFileHandle,
} from '@/features/lock/autoBackup';
import { errorMessage } from '@/lib/errors';
import { appStore, selectSettings, useAppStore } from '@/store';

async function setMode(mode: Settings['autoBackup']): Promise<void> {
  const current = selectSettings(appStore.getState());
  const { autoBackup: _old, ...rest } = current;
  await appStore.getState().save('settings', {
    ...rest,
    ...(mode ? { autoBackup: mode } : {}),
    updatedAt: new Date().toISOString(),
  });
}

/** Writes an encrypted backup each time the app locks after something changed. */
export function AutoBackupCard(): React.JSX.Element {
  const mode = useAppStore((s) => selectSettings(s).autoBackup);
  const [fileSupported] = useState(canWriteToChosenFile);
  const [handle, setHandle] = useState<BackupFileHandle>();
  const [permission, setPermission] = useState<PermissionState>();

  useEffect(() => {
    if (!fileSupported) return;
    let cancelled = false;
    void getBackupFile().then(async (h) => {
      if (cancelled || !h) return;
      setHandle(h);
      setPermission(await h.queryPermission({ mode: 'readwrite' }));
    });
    return () => {
      cancelled = true;
    };
  }, [fileSupported]);

  async function choose(): Promise<void> {
    try {
      const h = await chooseBackupFile();
      setHandle(h);
      setPermission('granted');
      await setMode('file');
      toast.success(`Backups will be saved to ${h.name} when the app locks`);
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      toast.error(errorMessage(e));
    }
  }

  async function allowAgain(): Promise<void> {
    if (!handle) return;
    setPermission(await handle.requestPermission({ mode: 'readwrite' }));
  }

  async function turnOff(): Promise<void> {
    await setMode(undefined);
    if (fileSupported) {
      await forgetBackupFile();
      setHandle(undefined);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Back up automatically</CardTitle>
        <CardDescription>
          Each time the app locks after something changed, it saves an encrypted backup. Like the
          one above, it opens only with your passphrase.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {fileSupported ? (
          mode === 'file' && handle ? (
            <>
              <p>
                Saving to <span className="font-medium">{handle.name}</span>, replaced with the
                latest each time.
              </p>
              {permission !== 'granted' && (
                <p className="text-muted-foreground">
                  The browser needs permission again before it can write to this file.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {permission !== 'granted' && (
                  <Button size="sm" onClick={() => void allowAgain()}>
                    Allow access
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => void choose()}>
                  Choose another file
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void turnOff()}>
                  Turn off
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">
                Pick a file once, for example in a cloud-synced folder, and the app keeps it up to
                date.
              </p>
              <Button size="sm" className="justify-self-start" onClick={() => void choose()}>
                Choose a backup file
              </Button>
            </>
          )
        ) : (
          <>
            <div className="flex items-start gap-2">
              <Checkbox
                id="auto-backup-download"
                className="mt-0.5"
                checked={mode === 'download'}
                onCheckedChange={(v) => void setMode(v === true ? 'download' : undefined)}
              />
              <Label htmlFor="auto-backup-download" className="leading-snug font-normal">
                Download a backup file when the app locks
              </Label>
            </div>
            <p className="text-muted-foreground">
              This browser can’t keep writing to one file, so each backup is a new download. Some
              phones only allow downloads right after a tap, so a backup from the app locking itself
              may not arrive; tapping Lock always works.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
