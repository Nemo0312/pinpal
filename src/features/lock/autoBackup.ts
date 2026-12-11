// Writes an encrypted backup when the app locks, if anything changed since the last one.
// Backups copy the already-encrypted records, so this works with any lock, even the idle one.
import { backupFileName } from '@/db/backup';
import type { CollectionName } from '@/db/collections';
import { brandFileName } from '@/lib/brand';
import { downloadTextFile } from '@/lib/download';
import { deleteDeviceValue, getDeviceValue, setDeviceValue } from '@/lib/deviceStore';
import { appStore, selectSettings } from '@/store';

const HANDLE_KEY = 'autoBackupFile';

/** The File System Access parts used here (Chrome and Edge on computers). */
export interface BackupFileHandle {
  name: string;
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

type SaveFilePicker = (options: {
  suggestedName: string;
  types: Array<{ description: string; accept: Record<string, string[]> }>;
}) => Promise<BackupFileHandle>;

function filePicker(): SaveFilePicker | undefined {
  return (window as unknown as { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
}

/** Whether this browser can keep writing to one chosen file. */
export function canWriteToChosenFile(): boolean {
  return typeof filePicker() === 'function';
}

export function getBackupFile(): Promise<BackupFileHandle | undefined> {
  return getDeviceValue<BackupFileHandle>(HANDLE_KEY);
}

/** Asks where to keep the backup. Needs a click or tap to call. */
export async function chooseBackupFile(): Promise<BackupFileHandle> {
  const pick = filePicker();
  if (!pick) throw new Error('This browser can’t save to a chosen file');
  const handle = await pick({
    suggestedName: brandFileName('auto-backup.json'),
    types: [{ description: 'Encrypted backup', accept: { 'application/json': ['.json'] } }],
  });
  await setDeviceValue(HANDLE_KEY, handle);
  return handle;
}

export function forgetBackupFile(): Promise<void> {
  return deleteDeviceValue(HANDLE_KEY);
}

// --- Has anything changed since the last backup? -------------------------------------------

/** Changes to these don't need a new backup on their own. */
const IGNORED = new Set<CollectionName>(['settings', 'drafts']);
let changed = false;

/** Call once at start-up. Opening the vault doesn't count as a change; saving anything does. */
export function trackChanges(): void {
  appStore.subscribe((state, previous) => {
    if (state.status !== 'unlocked' || previous.status !== 'unlocked') {
      changed = false;
      return;
    }
    if (state.data === previous.data) return;
    for (const name of Object.keys(state.data) as CollectionName[]) {
      if (!IGNORED.has(name) && state.data[name] !== previous.data[name]) {
        changed = true;
        return;
      }
    }
  });
}

export function hasUnbackedChanges(): boolean {
  return changed;
}

export type AutoBackupResult = 'saved' | 'downloaded' | 'unchanged' | 'off' | 'needsPermission';

/** Runs the chosen automatic backup. Call while still unlocked, just before locking. */
export async function runAutoBackup(): Promise<AutoBackupResult> {
  const state = appStore.getState();
  const mode = selectSettings(state).autoBackup;
  if (state.status !== 'unlocked' || !mode) return 'off';
  if (!changed) return 'unchanged';
  if (mode === 'file') {
    const handle = await getBackupFile();
    if (!handle) return 'off';
    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      return 'needsPermission';
    }
    const backup = await state.exportBackup();
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(backup));
    await writable.close();
    changed = false;
    return 'saved';
  }
  const backup = await state.exportBackup();
  downloadTextFile(backupFileName(backup.createdAt), JSON.stringify(backup));
  changed = false;
  return 'downloaded';
}
