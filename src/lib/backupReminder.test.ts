import { describe, expect, it } from 'vitest';
import { backupReminder } from './backupReminder';

describe('backupReminder', () => {
  const now = new Date('2026-12-10T12:00:00Z');

  it('asks for a first backup', () => {
    expect(backupReminder(undefined, now)).toEqual({ kind: 'never' });
  });

  it('is quiet for recent backups and nags after a week', () => {
    expect(backupReminder('2026-12-04T13:00:00Z', now)).toEqual({ kind: 'ok' });
    expect(backupReminder('2026-12-03T12:00:00Z', now)).toEqual({ kind: 'stale', days: 7 });
  });
});
