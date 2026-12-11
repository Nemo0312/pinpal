// The unlocked app state. After unlock every record is decrypted into memory here;
// writes are validated and encrypted to IndexedDB first, then applied to memory.
// The data key lives only in this closure, never in the (inspectable) store state.
// Open tabs keep each other current over a BroadcastChannel: record changes are re-read from
// IndexedDB, and vault-level changes (passphrase, restore, erase) lock the other tabs.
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
  builtInBiomarkers,
  builtInBlockTypes,
  builtInDayTypes,
  builtInExercises,
  builtInFoods,
  createDefaultSettings,
  DEFAULT_OVERDUE_AFTER_MINUTES,
  SETTINGS_ID,
  type Photo,
  type Settings,
} from '@/domain';
import { brandStorageName } from '@/lib/brand';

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
  /** Stores a photo's encrypted image (and optional thumbnail), then its record. */
  savePhoto(
    photo: Photo,
    image: Uint8Array<ArrayBuffer>,
    thumbnail?: Uint8Array<ArrayBuffer>,
  ): Promise<Photo>;
  /** Decrypts stored binary content such as a photo. */
  readBlob(id: string): Promise<Uint8Array<ArrayBuffer> | undefined>;
  deletePhoto(id: string): Promise<void>;
  /** Applies a change made in another tab. */
  handleSyncMessage(message: SyncMessage): Promise<void>;
}

/** Messages between tabs. They carry only collection names and ids, never data. */
export type SyncMessage =
  { kind: 'record'; collection: CollectionName; id: string } | { kind: 'vault' };

export interface SyncChannel {
  postMessage(message: SyncMessage): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<SyncMessage>) => void): void;
}

export const SYNC_CHANNEL_NAME = brandStorageName('sync');

export interface AppStoreOptions {
  /** PBKDF2 iterations for new vaults; tests lower this for speed. */
  iterations?: number;
  now?: () => string;
  newId?: () => string;
  /** Cross-tab channel; pass null to disable. Defaults to a BroadcastChannel when available. */
  channel?: SyncChannel | null;
}

function defaultChannel(): SyncChannel | null {
  return typeof BroadcastChannel === 'undefined'
    ? null
    : (new BroadcastChannel(SYNC_CHANNEL_NAME) as SyncChannel);
}

export type AppStore = StoreApi<AppState>;

export function createAppStore(db: AppDatabase, options: AppStoreOptions = {}): AppStore {
  const now = options.now ?? ((): string => new Date().toISOString());
  const newId = options.newId ?? ((): string => crypto.randomUUID());

  const channel = options.channel === undefined ? defaultChannel() : options.channel;
  let session: { repo: EncryptedRepository; meta: VaultMeta } | null = null;

  function requireSession(): { repo: EncryptedRepository; meta: VaultMeta } {
    if (!session) {
      throw new Error('The app is locked');
    }
    return session;
  }

  const store = createStore<AppState>()((set, get) => {
    async function openSession(meta: VaultMeta, key: CryptoKey): Promise<void> {
      const repo = new EncryptedRepository(db, key);
      const { data, issues } = await repo.loadAll();
      await addMissingBuiltIns(repo, data);
      session = { repo, meta };
      set({ status: 'unlocked', data, loadIssues: issues });
    }

    /**
     * Built-in library entries added in later versions reach existing vaults here. An entry
     * counts as present if a built-in with the same name exists (custom ones don't count).
     */
    async function addMissingBuiltIns(
      repo: EncryptedRepository,
      data: CollectionData,
    ): Promise<void> {
      const stamp = now();
      const existing = new Set(
        Object.values(data.exercises)
          .filter((e) => !e.isCustom)
          .map((e) => e.name.toLowerCase()),
      );
      for (const exercise of builtInExercises(stamp, newId)) {
        if (!existing.has(exercise.name.toLowerCase())) {
          data.exercises[exercise.id] = await repo.put('exercises', exercise);
        }
      }
      const existingFoods = new Set(
        Object.values(data.foods)
          .filter((f) => !f.isCustom)
          .map((f) => f.name.toLowerCase()),
      );
      for (const food of builtInFoods(stamp, newId)) {
        if (!existingFoods.has(food.name.toLowerCase())) {
          data.foods[food.id] = await repo.put('foods', food);
        }
      }
      const existingBiomarkers = new Set(
        Object.values(data.biomarkers)
          .filter((b) => !b.isCustom)
          .map((b) => b.name.toLowerCase()),
      );
      for (const biomarker of builtInBiomarkers(stamp, newId)) {
        if (!existingBiomarkers.has(biomarker.name.toLowerCase())) {
          data.biomarkers[biomarker.id] = await repo.put('biomarkers', biomarker);
        }
      }
    }

    function applyRecord<C extends CollectionName>(
      collection: C,
      id: string,
      record: RecordOf<C> | undefined,
    ): void {
      set((state) => {
        const next: Record<string, unknown> = { ...state.data[collection] };
        if (record === undefined) {
          delete next[id];
        } else {
          next[id] = record;
        }
        return { data: { ...state.data, [collection]: next } };
      });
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
        applyRecord(collection, id, saved);
        channel?.postMessage({ kind: 'record', collection, id });
        return saved;
      },

      async remove(collection, id) {
        await requireSession().repo.remove(collection, id);
        applyRecord(collection, id, undefined);
        channel?.postMessage({ kind: 'record', collection, id });
      },

      async savePhoto(photo, image, thumbnail) {
        const { repo } = requireSession();
        if (thumbnail && !photo.thumbBlobId) {
          throw new Error('A thumbnail needs a thumbBlobId');
        }
        await repo.putBlob(photo.blobId, image);
        if (thumbnail && photo.thumbBlobId) {
          await repo.putBlob(photo.thumbBlobId, thumbnail);
        }
        return get().save('photos', photo);
      },

      async readBlob(id) {
        return requireSession().repo.getBlob(id);
      },

      async deletePhoto(id) {
        const { repo } = requireSession();
        const photo = get().data.photos[id];
        await get().remove('photos', id);
        if (photo) {
          await repo.deleteBlobs(
            photo.thumbBlobId ? [photo.blobId, photo.thumbBlobId] : [photo.blobId],
          );
        }
      },

      async handleSyncMessage(message) {
        if (message.kind === 'vault') {
          session = null;
          const meta = await db.getVaultMeta();
          set({ status: meta ? 'locked' : 'setup', data: emptyCollectionData(), loadIssues: [] });
          return;
        }
        if (!session) {
          return;
        }
        const record = await session.repo.get(message.collection, message.id);
        applyRecord(message.collection, message.id, record);
      },

      async changePassphrase(current, next) {
        const { repo, meta } = requireSession();
        const updated = await changePassphrase(meta, current, next);
        await db.setVaultMeta(updated);
        session = { repo, meta: updated };
        channel?.postMessage({ kind: 'vault' });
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
        channel?.postMessage({ kind: 'vault' });
      },

      async eraseEverything() {
        session = null;
        await db.clearAll();
        set({ status: 'setup', data: emptyCollectionData(), loadIssues: [] });
        channel?.postMessage({ kind: 'vault' });
      },
    };
  });

  channel?.addEventListener('message', (event) => {
    void store.getState().handleSyncMessage(event.data);
  });
  return store;
}

export function overdueAfterMinutes(settings: Settings): number {
  return settings.overdueAfterMinutes ?? DEFAULT_OVERDUE_AFTER_MINUTES;
}

/** Current settings, falling back to defaults if the record is missing. */
export function selectSettings(state: Pick<AppState, 'data'>): Settings {
  return state.data.settings[SETTINGS_ID] ?? createDefaultSettings(new Date(0).toISOString());
}
