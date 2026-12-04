export const BACKUP_REMINDER_DAYS = 7;

export type BackupReminder = { kind: 'never' } | { kind: 'stale'; days: number } | { kind: 'ok' };

export function backupReminder(lastBackupAt: string | undefined, now: Date): BackupReminder {
  if (!lastBackupAt) {
    return { kind: 'never' };
  }
  const days = Math.floor((now.getTime() - new Date(lastBackupAt).getTime()) / 86_400_000);
  return days >= BACKUP_REMINDER_DAYS ? { kind: 'stale', days } : { kind: 'ok' };
}
