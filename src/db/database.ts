// IndexedDB layout. Only ciphertext is stored: each record row is { collection, id, iv, data }.
// The collection name and id stay readable so rows can be addressed; everything else is encrypted.
import Dexie, { type Table } from 'dexie';
import type { VaultMeta } from '@/crypto/vault';

export const DATABASE_NAME = 'rowspams-planner';

export interface EncryptedRow {
  collection: string;
  id: string;
  iv: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

export interface MetaRow {
  key: 'vault';
  value: VaultMeta;
}

export class AppDatabase extends Dexie {
  declare meta: Table<MetaRow, MetaRow['key']>;
  declare records: Table<EncryptedRow, [string, string]>;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    this.version(1).stores({
      meta: 'key',
      records: '[collection+id], collection',
    });
  }

  async getVaultMeta(): Promise<VaultMeta | undefined> {
    return (await this.meta.get('vault'))?.value;
  }

  async setVaultMeta(value: VaultMeta): Promise<void> {
    await this.meta.put({ key: 'vault', value });
  }
}
