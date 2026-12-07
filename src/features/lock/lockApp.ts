// The one way the app locks itself: keep open forms, back up if that's switched on, then drop
// the key. Locking always happens, even if saving a draft or the backup fails.
import { toast } from 'sonner';
import { errorMessage } from '@/lib/errors';
import { appStore } from '@/store';
import { runAutoBackup } from './autoBackup';
import { saveOpenDrafts } from './drafts';

let locking = false;

export async function lockApp(): Promise<void> {
  if (locking || appStore.getState().status !== 'unlocked') return;
  locking = true;
  try {
    await saveOpenDrafts().catch(() => 0);
    try {
      const result = await runAutoBackup();
      if (result === 'needsPermission') {
        toast.warning('Automatic backup is paused. Allow access again under More, Backup.');
      }
    } catch (e) {
      toast.error(`Automatic backup failed: ${errorMessage(e)}`);
    }
  } finally {
    locking = false;
    appStore.getState().lock();
  }
}
