// The unlocked app state. After unlock every record is decrypted into memory here;
// writes are validated and encrypted to IndexedDB first, then applied to memory.
// The data key lives only in this closure, never in the (inspectable) store state.
import { createStore, type StoreApi } from 'zustand/vanilla';
import { changePassphrase, createVault, unlockVault, type VaultMeta } from '@/crypto/vault';
import { createBackup, restoreBackup, verifyBackup, type BackupFile } from '@/db/backup';
import {
  emptyCollectionData,
  type CollectionData,
  type CollectionName,
  type RecordOf,
} from '@/db/collections';
import type { AppDatabase } from '@/db/database';
import { EncryptedRepository, type LoadIssue } from '@/db/repository';
import {
  builtInBlockTypes,
  builtInDayTypes,
  createDefaultSettings,
  SETTINGS_ID,
  type Settings,
} from '@/domain';

export type AppStatus = 'loading' | 'setup' | 'locked' | 'unlocked';

export interface AppState {
  status: AppStatus;
  data: CollectionData;
  loadIssues: LoadIssue[];

  /** Reads whether a vault exists. Call once at startup. */
  init(): Promise<void>;
  /** First run: creates the vault, default settings and built-in library entries. */
  setUp(passphrase: string): Promise<void>;
  /** Throws WrongPassphraseError on a bad passphrase. */
  unlock(passphrase: string): Promise<void>;
  /** Drops the key and all decrypted data from memory. */
  lock(): void;
  save<C extends CollectionName>(collection: C, record: RecordOf<C>): Promise<RecordOf<C>>;
  remove(collection: CollectionName, id: string): Promise<void>;
  changePassphrase(current: string, next: string): Promise<void>;
  /** Builds an encrypted backup and records when it was made. */
  exportBackup(): Promise<BackupFile>;
  /** Verifies the backup with its passphrase, replaces all local data and unlocks with it. */
  restoreBackup(file: BackupFile, passphrase: string): Promise<void>;
  /** Deletes the vault and all data. Used when the passphrase is lost. */
  eraseEverything(): Promise<void>;
}

export interface AppStoreOptions {
  /** PBKDF2 iterations for new vaults; tests lower this for speed. */
  iterations?: number;
  now?: () => string;
  newId?: () => string;
}

export type AppStore = StoreApi<AppState>;

export function createAppStore(db: AppDatabase, options: AppStoreOptions = {}): AppStore {
  const now = options.now ?? ((): string => new Date().toISOString());
  const newId = options.newId ?? ((): string => crypto.randomUUID());

  let session: { repo: EncryptedRepository; meta: VaultMeta } | null = null;

  function requireSession(): { repo: EncryptedRepository; meta: VaultMeta } {
    if (!session) {
      throw new Error('The app is locked');
    }
    return session;
  }

  return createStore<AppState>()((set, get) => {
    async function openSession(meta: VaultMeta, key: CryptoKey): Promise<void> {
      const repo = new EncryptedRepository(db, key);
      const { data, issues } = await repo.loadAll();
      session = { repo, meta };
      set({ status: 'unlocked', data, loadIssues: issues });
    }

    return {
      status: 'loading',
      data: emptyCollectionData(),
      loadIssues: [],

      async init() {
        const meta = await db.getVaultMeta();
        set({ status: meta ? 'locked' : 'setup' });
      },

      async setUp(passphrase) {
        if (await db.getVaultMeta()) {
          throw new Error('A vault already exists');
        }
        const { meta, key } = await createVault(passphrase, {
          ...(options.iterations ? { iterations: options.iterations } : {}),
          now: now(),
        });
        const repo = new EncryptedRepository(db, key);
        const stamp = now();
        await repo.put('settings', createDefaultSettings(stamp));
        for (const blockType of builtInBlockTypes(stamp, newId)) {
          await repo.put('blockTypes', blockType);
        }
        for (const dayType of builtInDayTypes(stamp, newId)) {
          await repo.put('dayTypes', dayType);
        }
        // Written last: a vault only "exists" once its seed data is in place.
        await db.setVaultMeta(meta);
        await openSession(meta, key);
      },

      async unlock(passphrase) {
        const meta = await db.getVaultMeta();
        if (!meta) {
          throw new Error('No vault to unlock');
        }
        const key = await unlockVault(meta, passphrase);
        await openSession(meta, key);
      },

      lock() {
        session = null;
        set({ status: 'locked', data: emptyCollectionData(), loadIssues: [] });
      },

      async save(collection, record) {
        const saved = await requireSession().repo.put(collection, record);
        const id = (saved as { id: string }).id;
        set((state) => ({
          data: { ...state.data, [collection]: { ...state.data[collection], [id]: saved } },
        }));
        return saved;
      },

      async remove(collection, id) {
        await requireSession().repo.remove(collection, id);
        set((state) => {
          const next = { ...state.data[collection] };
          delete next[id];
          return { data: { ...state.data, [collection]: next } };
        });
      },

      async changePassphrase(current, next) {
        const { repo, meta } = requireSession();
        const updated = await changePassphrase(meta, current, next);
        await db.setVaultMeta(updated);
        session = { repo, meta: updated };
      },

      async exportBackup() {
        requireSession();
        const backup = await createBackup(db, now());
        const settings = selectSettings(get());
        await get().save('settings', {
          ...settings,
          lastBackupAt: backup.createdAt,
          updatedAt: now(),
        });
        return backup;
      },

      async restoreBackup(file, passphrase) {
        const key = await verifyBackup(file, passphrase);
        await restoreBackup(db, file);
        await openSession(file.vault, key);
      },

      async eraseEverything() {
        session = null;
        await db.transaction('rw', db.meta, db.records, async () => {
          await db.records.clear();
          await db.meta.clear();
        });
        set({ status: 'setup', data: emptyCollectionData(), loadIssues: [] });
      },
    };
  });
}

/** Current settings, falling back to defaults if the record is missing. */
export function selectSettings(state: Pick<AppState, 'data'>): Settings {
  return state.data.settings[SETTINGS_ID] ?? createDefaultSettings(new Date(0).toISOString());
}
