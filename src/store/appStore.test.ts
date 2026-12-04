import { describe, expect, it } from 'vitest';
import { WrongPassphraseError } from '@/crypto/vault';
import { InvalidBackupError, parseBackup } from '@/db/backup';
import { AppDatabase } from '@/db/database';
import { AppendOnlyError } from '@/db/repository';
import type { DoseLog, PlanBlock } from '@/domain';
import { createAppStore, selectSettings, type SyncChannel, type SyncMessage } from './appStore';

const PASS = 'correct horse battery';
const NOW = '2026-12-04T09:00:00.000Z';

function setup(): { db: AppDatabase; store: ReturnType<typeof createAppStore> } {
  const db = new AppDatabase(`test-${crypto.randomUUID()}`);
  const store = createAppStore(db, { iterations: 100_000, now: () => NOW, channel: null });
  return { db, store };
}

/** An in-memory stand-in for BroadcastChannel: delivers to every other member. */
function channelHub(): () => SyncChannel & { flush(): Promise<void> } {
  const members: Array<(m: SyncMessage) => void> = [];
  const pending: Promise<void>[] = [];
  return () => {
    let listener: ((event: MessageEvent<SyncMessage>) => void) | undefined;
    const deliver = (m: SyncMessage): void => listener?.({ data: m } as MessageEvent<SyncMessage>);
    members.push(deliver);
    return {
      postMessage(message) {
        for (const member of members) {
          if (member !== deliver) {
            pending.push(Promise.resolve().then(() => member(message)));
          }
        }
      },
      addEventListener(_type, l) {
        listener = l;
      },
      async flush() {
        await Promise.all(pending);
        // Let the async handlers (decrypt, set) finish.
        await new Promise((r) => setTimeout(r, 50));
      },
    };
  };
}

function planBlock(name = 'Winter block'): PlanBlock {
  return {
    id: crypto.randomUUID(),
    name,
    startDate: '2026-12-07',
    lengthWeeks: 12,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe('app store', () => {
  it('starts in setup when there is no vault', async () => {
    const { store } = setup();
    await store.getState().init();
    expect(store.getState().status).toBe('setup');
  });

  it('sets up a vault with defaults and built-in library entries', async () => {
    const { store } = setup();
    await store.getState().init();
    await store.getState().setUp(PASS);
    const state = store.getState();
    expect(state.status).toBe('unlocked');
    expect(selectSettings(state).massUnit).toBe('lb');
    const dayTypes = Object.values(state.data.dayTypes).map((d) => d.name);
    expect(dayTypes).toEqual(expect.arrayContaining(['Training day', 'Rest day']));
    expect(Object.values(state.data.blockTypes).every((b) => !b.isCustom)).toBe(true);
  });

  it('stores only ciphertext in IndexedDB', async () => {
    const { db, store } = setup();
    await store.getState().setUp(PASS);
    await store.getState().save('planBlocks', planBlock('Very secret block name'));
    const rows = await db.records.toArray();
    const text = new TextDecoder().decode(rows.find((r) => r.collection === 'planBlocks')!.data);
    expect(text).not.toContain('Very secret');
  });

  it('locks, then unlocks with the right passphrase and restores data', async () => {
    const { store } = setup();
    await store.getState().setUp(PASS);
    const block = await store.getState().save('planBlocks', planBlock());
    store.getState().lock();
    expect(store.getState().status).toBe('locked');
    expect(store.getState().data.planBlocks).toEqual({});

    await expect(store.getState().unlock('not the passphrase')).rejects.toBeInstanceOf(
      WrongPassphraseError,
    );
    await store.getState().unlock(PASS);
    expect(store.getState().data.planBlocks[block.id]).toEqual(block);
  });

  it('a second store on the same database sees the vault and data', async () => {
    const { db, store } = setup();
    await store.getState().setUp(PASS);
    const block = await store.getState().save('planBlocks', planBlock());
    const reopened = createAppStore(db, { iterations: 100_000 });
    await reopened.getState().init();
    expect(reopened.getState().status).toBe('locked');
    await reopened.getState().unlock(PASS);
    expect(reopened.getState().data.planBlocks[block.id]?.name).toBe('Winter block');
  });

  it('rejects invalid records without touching state', async () => {
    const { store } = setup();
    await store.getState().setUp(PASS);
    await expect(
      store.getState().save('planBlocks', { ...planBlock(), lengthWeeks: 0 }),
    ).rejects.toThrow();
    expect(store.getState().data.planBlocks).toEqual({});
  });

  it('refuses to edit or delete dose logs', async () => {
    const { store } = setup();
    await store.getState().setUp(PASS);
    const log: DoseLog = {
      id: crypto.randomUUID(),
      itemId: crypto.randomUUID(),
      status: 'taken',
      takenAt: NOW,
      dose: { value: 57.1, unit: 'mg' },
      createdAt: NOW,
    };
    await store.getState().save('doseLogs', log);
    await expect(
      store.getState().save('doseLogs', { ...log, dose: { value: 60, unit: 'mg' } }),
    ).rejects.toBeInstanceOf(AppendOnlyError);
    await expect(store.getState().remove('doseLogs', log.id)).rejects.toBeInstanceOf(
      AppendOnlyError,
    );
  });

  it('removes records', async () => {
    const { store } = setup();
    await store.getState().setUp(PASS);
    const block = await store.getState().save('planBlocks', planBlock());
    await store.getState().remove('planBlocks', block.id);
    expect(store.getState().data.planBlocks[block.id]).toBeUndefined();
  });

  it('changes the passphrase', async () => {
    const { store } = setup();
    await store.getState().setUp(PASS);
    await expect(store.getState().changePassphrase('wrong one!', 'new passphrase')).rejects.toThrow(
      WrongPassphraseError,
    );
    await store.getState().changePassphrase(PASS, 'new passphrase');
    store.getState().lock();
    await expect(store.getState().unlock(PASS)).rejects.toBeInstanceOf(WrongPassphraseError);
    await store.getState().unlock('new passphrase');
    expect(store.getState().status).toBe('unlocked');
  });

  it('erases everything and returns to setup', async () => {
    const { db, store } = setup();
    await store.getState().setUp(PASS);
    await store.getState().eraseEverything();
    expect(store.getState().status).toBe('setup');
    expect(await db.records.count()).toBe(0);
    expect(await db.getVaultMeta()).toBeUndefined();
  });
});

describe('cross-tab sync', () => {
  it('shares record changes and locks other tabs on vault changes', async () => {
    const hub = channelHub();
    const db = new AppDatabase(`test-${crypto.randomUUID()}`);
    const channelA = hub();
    const channelB = hub();
    const tabA = createAppStore(db, { iterations: 100_000, channel: channelA });
    const tabB = createAppStore(db, { iterations: 100_000, channel: channelB });

    await tabA.getState().setUp(PASS);
    await tabB.getState().init();
    await tabB.getState().unlock(PASS);

    const block = await tabA.getState().save('planBlocks', planBlock('From tab A'));
    await channelA.flush();
    expect(tabB.getState().data.planBlocks[block.id]?.name).toBe('From tab A');

    await tabA.getState().remove('planBlocks', block.id);
    await channelA.flush();
    expect(tabB.getState().data.planBlocks[block.id]).toBeUndefined();

    await tabA.getState().changePassphrase(PASS, 'another passphrase');
    await channelA.flush();
    expect(tabB.getState().status).toBe('locked');
    expect(tabB.getState().data.planBlocks).toEqual({});

    await tabA.getState().eraseEverything();
    await channelA.flush();
    expect(tabB.getState().status).toBe('setup');
  });
});

describe('backups', () => {
  it('round-trips through a file into a fresh device', async () => {
    const source = setup();
    await source.store.getState().setUp(PASS);
    const block = await source.store.getState().save('planBlocks', planBlock());
    const backup = await source.store.getState().exportBackup();
    expect(selectSettings(source.store.getState()).lastBackupAt).toBe(backup.createdAt);

    const text = JSON.stringify(backup);
    expect(text).not.toContain('Winter block');

    const target = setup();
    await target.store.getState().init();
    await target.store.getState().restoreBackup(parseBackup(text), PASS);
    expect(target.store.getState().status).toBe('unlocked');
    expect(target.store.getState().data.planBlocks[block.id]).toEqual(block);
  });

  it('replaces existing data and switches to the backup passphrase', async () => {
    const source = setup();
    await source.store.getState().setUp(PASS);
    const backup = await source.store.getState().exportBackup();

    const target = setup();
    await target.store.getState().setUp('other device passphrase');
    const local = await target.store.getState().save('planBlocks', planBlock('Local only'));
    await target.store.getState().restoreBackup(backup, PASS);
    expect(target.store.getState().data.planBlocks[local.id]).toBeUndefined();

    target.store.getState().lock();
    await expect(target.store.getState().unlock('other device passphrase')).rejects.toBeInstanceOf(
      WrongPassphraseError,
    );
    await target.store.getState().unlock(PASS);
  });

  it('leaves local data alone when the backup passphrase is wrong', async () => {
    const source = setup();
    await source.store.getState().setUp(PASS);
    const backup = await source.store.getState().exportBackup();

    const target = setup();
    await target.store.getState().setUp('other device passphrase');
    const local = await target.store.getState().save('planBlocks', planBlock('Local only'));
    await expect(
      target.store.getState().restoreBackup(backup, 'wrong guess!'),
    ).rejects.toBeInstanceOf(WrongPassphraseError);
    expect(target.store.getState().data.planBlocks[local.id]).toBeDefined();
  });

  it('rejects damaged or foreign files', async () => {
    const source = setup();
    await source.store.getState().setUp(PASS);
    const backup = await source.store.getState().exportBackup();

    expect(() => parseBackup('not json')).toThrow(InvalidBackupError);
    expect(() => parseBackup(JSON.stringify({ hello: 'world' }))).toThrow(InvalidBackupError);

    const damaged = structuredClone(backup);
    const first = damaged.records[0]!;
    first.data = first.data.startsWith('A') ? `B${first.data.slice(1)}` : `A${first.data.slice(1)}`;
    const target = setup();
    await target.store.getState().init();
    await expect(target.store.getState().restoreBackup(damaged, PASS)).rejects.toBeInstanceOf(
      InvalidBackupError,
    );
    expect(target.store.getState().status).toBe('setup');
  });
});
