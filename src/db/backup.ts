// Encrypted backup files. A backup is the vault's wrapped key plus every encrypted row,
// copied as-is: nothing is decrypted to make it, and it opens with the passphrase that was
// current when it was made. Restoring checks every record before replacing anything.
import { z } from 'zod';
import { base64ToBytes, bytesToBase64 } from '@/crypto/encoding';
import { unlockVault, vaultMetaSchema } from '@/crypto/vault';
import type { AppDatabase, EncryptedRow } from './database';
import { decryptRow } from './repository';

export const BACKUP_FORMAT = 'rowspams-planner-backup';

export const backupFileSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(1),
  createdAt: z.iso.datetime({ offset: true }),
  vault: vaultMetaSchema,
  records: z.array(
    z.object({
      collection: z.string().min(1),
      id: z.string().min(1),
      iv: z.base64(),
      data: z.base64(),
    }),
  ),
});
export type BackupFile = z.infer<typeof backupFileSchema>;

export class InvalidBackupError extends Error {
  constructor(message = 'This file is not a RowSpam’s Planner backup') {
    super(message);
    this.name = 'InvalidBackupError';
  }
}

export async function createBackup(
  db: AppDatabase,
  now = new Date().toISOString(),
): Promise<BackupFile> {
  const vault = await db.getVaultMeta();
  if (!vault) {
    throw new Error('Nothing to back up yet');
  }
  const rows = await db.records.toArray();
  return {
    format: BACKUP_FORMAT,
    version: 1,
    createdAt: now,
    vault,
    records: rows.map((row) => ({
      collection: row.collection,
      id: row.id,
      iv: bytesToBase64(row.iv),
      data: bytesToBase64(row.data),
    })),
  };
}

export function backupFileName(createdAt: string): string {
  return `rowspams-planner-backup-${createdAt.slice(0, 10)}.json`;
}

export function parseBackup(text: string): BackupFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new InvalidBackupError();
  }
  const parsed = backupFileSchema.safeParse(json);
  if (!parsed.success) {
    throw new InvalidBackupError();
  }
  return parsed.data;
}

function toRows(file: BackupFile): EncryptedRow[] {
  return file.records.map((r) => ({
    collection: r.collection,
    id: r.id,
    iv: base64ToBytes(r.iv),
    data: base64ToBytes(r.data),
  }));
}

/**
 * Unlocks the backup with its passphrase and checks every record decrypts and validates.
 * Throws WrongPassphraseError or InvalidBackupError; returns the backup's key on success.
 */
export async function verifyBackup(file: BackupFile, passphrase: string): Promise<CryptoKey> {
  const key = await unlockVault(file.vault, passphrase);
  for (const row of toRows(file)) {
    const result = await decryptRow(key, row);
    if (!result.ok) {
      throw new InvalidBackupError(
        result.issue.reason === 'unknownCollection'
          ? 'This backup was made by a newer version of the app'
          : 'This backup is damaged and cannot be restored',
      );
    }
  }
  return key;
}

/** Replaces all local data with the backup. Call verifyBackup first. */
export async function restoreBackup(db: AppDatabase, file: BackupFile): Promise<void> {
  const rows = toRows(file);
  await db.transaction('rw', db.meta, db.records, async () => {
    await db.records.clear();
    await db.meta.clear();
    await db.setVaultMeta(file.vault);
    await db.records.bulkPut(rows);
  });
}
