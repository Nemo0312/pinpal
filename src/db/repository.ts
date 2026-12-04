// Reads and writes records through the encryption layer, validating every record.
import { decryptBytes, decryptJson, encryptBytes, encryptJson } from '@/crypto/cipher';
import {
  APPEND_ONLY,
  COLLECTIONS,
  emptyCollectionData,
  isCollectionName,
  type CollectionData,
  type CollectionName,
  type RecordOf,
} from './collections';
import type { AppDatabase, EncryptedRow } from './database';

export class AppendOnlyError extends Error {
  constructor(collection: CollectionName) {
    super(`Records in ${collection} cannot be changed or deleted; add a correction instead`);
    this.name = 'AppendOnlyError';
  }
}

/** A stored record that couldn't be decrypted or no longer matches its schema. */
export interface LoadIssue {
  collection: string;
  id: string;
  reason: 'decrypt' | 'invalid' | 'unknownCollection';
}

export function recordAad(collection: string, id: string): string {
  return `${collection}:${id}`;
}

export function blobAad(id: string): string {
  return `blob:${id}`;
}

export async function decryptRow(
  key: CryptoKey,
  row: EncryptedRow,
): Promise<
  { ok: true; collection: CollectionName; record: unknown } | { ok: false; issue: LoadIssue }
> {
  const { collection, id } = row;
  if (!isCollectionName(collection)) {
    return { ok: false, issue: { collection, id, reason: 'unknownCollection' } };
  }
  let plain: unknown;
  try {
    plain = await decryptJson(key, row, recordAad(collection, id));
  } catch {
    return { ok: false, issue: { collection, id, reason: 'decrypt' } };
  }
  const parsed = COLLECTIONS[collection].safeParse(plain);
  if (!parsed.success || (parsed.data as { id: string }).id !== id) {
    return { ok: false, issue: { collection, id, reason: 'invalid' } };
  }
  return { ok: true, collection, record: parsed.data };
}

export class EncryptedRepository {
  private readonly db: AppDatabase;
  private readonly key: CryptoKey;

  constructor(db: AppDatabase, key: CryptoKey) {
    this.db = db;
    this.key = key;
  }

  /** Decrypts everything. Bad records are skipped and reported rather than failing the unlock. */
  async loadAll(): Promise<{ data: CollectionData; issues: LoadIssue[] }> {
    const data = emptyCollectionData();
    const issues: LoadIssue[] = [];
    const rows = await this.db.records.toArray();
    for (const row of rows) {
      const result = await decryptRow(this.key, row);
      if (result.ok) {
        (data[result.collection] as Record<string, unknown>)[row.id] = result.record;
      } else {
        issues.push(result.issue);
      }
    }
    return { data, issues };
  }

  /** Validates, encrypts and stores a record. Returns the parsed record. */
  async put<C extends CollectionName>(collection: C, record: RecordOf<C>): Promise<RecordOf<C>> {
    const parsed = COLLECTIONS[collection].parse(record) as RecordOf<C>;
    const id = (parsed as { id: string }).id;
    if (APPEND_ONLY.has(collection) && (await this.db.records.get([collection, id]))) {
      throw new AppendOnlyError(collection);
    }
    const ciphertext = await encryptJson(this.key, parsed, recordAad(collection, id));
    await this.db.records.put({ collection, id, ...ciphertext });
    return parsed;
  }

  /** Re-reads one record, e.g. after another tab changed it. Undefined if gone or unreadable. */
  async get<C extends CollectionName>(collection: C, id: string): Promise<RecordOf<C> | undefined> {
    const row = await this.db.records.get([collection, id]);
    if (!row) {
      return undefined;
    }
    const result = await decryptRow(this.key, row);
    return result.ok ? (result.record as RecordOf<C>) : undefined;
  }

  async putBlob(id: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    const ciphertext = await encryptBytes(this.key, bytes, blobAad(id));
    await this.db.blobs.put({ id, ...ciphertext });
  }

  /** Decrypted bytes, or undefined if the blob doesn't exist. */
  async getBlob(id: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const row = await this.db.blobs.get(id);
    return row ? decryptBytes(this.key, row, blobAad(id)) : undefined;
  }

  async deleteBlobs(ids: readonly string[]): Promise<void> {
    await this.db.blobs.bulkDelete([...ids]);
  }

  async remove(collection: CollectionName, id: string): Promise<void> {
    if (APPEND_ONLY.has(collection)) {
      throw new AppendOnlyError(collection);
    }
    await this.db.records.delete([collection, id]);
  }
}
