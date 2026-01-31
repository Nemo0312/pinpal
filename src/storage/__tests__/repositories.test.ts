import { SQLiteBiomarkerRepository } from '../repositories/biomarkerRepo';
import { SQLiteInjectableRepository } from '../repositories/injectableRepo';
import { SQLiteInjectionRepository } from '../repositories/injectionRepo';
import { SQLiteLabRepository } from '../repositories/labRepo';
import { SQLiteNotificationRepository } from '../repositories/notificationRepo';
import { SQLiteScheduleRepository } from '../repositories/scheduleRepo';
import { SQLiteSettingsRepository } from '../repositories/settingsRepo';
import { SQLiteVolumeUsageRepository } from '../repositories/volumeUsageRepo';
import { DatabaseClient, getDatabaseClient, resetDatabaseClient, TABLES } from '../database';

const createDb = async (): Promise<DatabaseClient> => {
  resetDatabaseClient();
  return getDatabaseClient();
};

const clearAllTables = async (db: DatabaseClient): Promise<void> => {
  await Promise.all(Object.values(TABLES).map((table) => db.clear(table)));
};

const iso = (value: string): boolean => /^\d{4}-\d{2}-\d{2}T/.test(value);

describe('SQLite repositories (in-memory fallback)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await createDb();
    await clearAllTables(db);
  });

  test('Injectable repository create/update/delete', async () => {
    const repo = new SQLiteInjectableRepository(() => Promise.resolve(db));
    const created = await repo.create({
      name: 'Test Injectable',
      concentrationValue: 200,
      concentrationUnit: 'mg/mL',
      doseUnit: 'mg',
    });

    const fetched = await repo.getById(created.id);
    expect(fetched?.name).toBe('Test Injectable');
    expect(iso(fetched?.createdAt ?? '')).toBe(true);
    expect(iso(fetched?.updatedAt ?? '')).toBe(true);

    const updated = await repo.update(created.id, { name: 'Updated' });
    expect(updated.name).toBe('Updated');
    expect(iso(updated.updatedAt)).toBe(true);

    await repo.delete(created.id);
    const deleted = await repo.getById(created.id);
    expect(deleted).toBeNull();
  });

  test('Injectable repository throws on missing update', async () => {
    const repo = new SQLiteInjectableRepository(() => Promise.resolve(db));
    await expect(repo.update('missing', { name: 'Nope' })).rejects.toThrow(
      'Injectable missing not found',
    );
  });

  test('Schedule repository stores active flag and filters', async () => {
    const repo = new SQLiteScheduleRepository(() => Promise.resolve(db));
    const created = await repo.create({
      injectableId: 'inj-1',
      type: 'recurring',
      startDatetime: '2026-01-01T00:00:00Z',
      recurrenceRule: 'FREQ=WEEKLY',
      reminderOffsetMin: 30,
      graceWindowMin: 60,
    });

    expect(created.isActive).toBe(true);
    const active = await repo.getActive();
    expect(active.map((schedule) => schedule.id)).toContain(created.id);

    const updated = await repo.update(created.id, { isActive: false });
    expect(updated.isActive).toBe(false);
    const stillActive = await repo.getActive();
    expect(stillActive.map((schedule) => schedule.id)).not.toContain(created.id);
  });

  test('Schedule repository throws on missing update', async () => {
    const repo = new SQLiteScheduleRepository(() => Promise.resolve(db));
    await expect(repo.update('missing', { isActive: false })).rejects.toThrow(
      'Schedule missing not found',
    );
  });

  test('Settings repository initializes and updates defaults', async () => {
    const repo = new SQLiteSettingsRepository(() => Promise.resolve(db));
    const initial = await repo.get();
    expect(initial.id).toBe(1);
    expect(initial.notificationsEnabled).toBe(true);
    expect(initial.exportEncrypted).toBe(true);

    const updated = await repo.update({
      notificationsEnabled: false,
      biometricLock: true,
    });
    expect(updated.notificationsEnabled).toBe(false);
    expect(updated.biometricLock).toBe(true);
  });

  test('Injection repository filters by date bounds', async () => {
    const repo = new SQLiteInjectionRepository(() => Promise.resolve(db));
    await repo.create({
      injectableId: 'inj-1',
      timestamp: '2026-01-01T00:00:00Z',
      doseValue: 100,
      doseUnit: 'mg',
      volumeMl: 1,
    });
    await repo.create({
      injectableId: 'inj-1',
      timestamp: '2026-01-02T00:00:00Z',
      doseValue: 100,
      doseUnit: 'mg',
      volumeMl: 1,
    });
    await repo.create({
      injectableId: 'inj-1',
      timestamp: '2026-01-03T00:00:00Z',
      doseValue: 100,
      doseUnit: 'mg',
      volumeMl: 1,
    });

    const fromOnly = await repo.getByInjectable('inj-1', '2026-01-02T00:00:00Z');
    expect(fromOnly).toHaveLength(2);

    const toOnly = await repo.getByInjectable('inj-1', undefined, '2026-01-02T00:00:00Z');
    expect(toOnly).toHaveLength(2);

    const between = await repo.getByInjectable(
      'inj-1',
      '2026-01-02T00:00:00Z',
      '2026-01-02T23:59:59Z',
    );
    expect(between).toHaveLength(1);
    expect(between[0]?.timestamp).toBe('2026-01-02T00:00:00Z');
  });

  test('Volume usage recomputes totals from logs', async () => {
    const injectionRepo = new SQLiteInjectionRepository(() => Promise.resolve(db));
    const volumeRepo = new SQLiteVolumeUsageRepository(() => Promise.resolve(db));
    await injectionRepo.create({
      injectableId: 'inj-2',
      timestamp: '2026-01-01T00:00:00Z',
      doseValue: 10,
      doseUnit: 'mg',
      volumeMl: 0.5,
    });
    await injectionRepo.create({
      injectableId: 'inj-2',
      timestamp: '2026-01-02T00:00:00Z',
      doseValue: 10,
      doseUnit: 'mg',
      volumeMl: 0.25,
    });

    const summary = await volumeRepo.recompute('inj-2');
    expect(summary.totalVolumeMl).toBeCloseTo(0.75, 5);
  });

  test('Notification repository deletes by schedule', async () => {
    const repo = new SQLiteNotificationRepository(() => Promise.resolve(db));
    const first = await repo.create({
      scheduleId: 'schedule-1',
      scheduledTime: '2026-01-01T00:00:00Z',
    });
    const second = await repo.create({
      scheduleId: 'schedule-1',
      scheduledTime: '2026-01-02T00:00:00Z',
    });
    await repo.create({
      scheduleId: 'schedule-2',
      scheduledTime: '2026-01-02T00:00:00Z',
    });

    await repo.deleteBySchedule('schedule-1');
    const remainingFirst = await repo.getById(first.id);
    const remainingSecond = await repo.getById(second.id);
    expect(remainingFirst).toBeNull();
    expect(remainingSecond).toBeNull();
  });

  test('Notification repository throws on missing update', async () => {
    const repo = new SQLiteNotificationRepository(() => Promise.resolve(db));
    await expect(
      repo.updateStatus('missing', { status: 'delivered', deliveredTime: '2026-01-01T00:00:00Z' }),
    ).rejects.toThrow('Notification missing not found');
  });

  test('Lab and biomarker repositories connect records', async () => {
    const labRepo = new SQLiteLabRepository(() => Promise.resolve(db));
    const biomarkerRepo = new SQLiteBiomarkerRepository(() => Promise.resolve(db));
    const lab = await labRepo.create({
      labName: 'LabCorp',
      labDate: '2026-01-01',
    });
    await biomarkerRepo.create({
      labId: lab.id,
      name: 'Testosterone',
      value: 450,
      unit: 'ng/dL',
    });

    const biomarkers = await biomarkerRepo.getByLab(lab.id);
    expect(biomarkers).toHaveLength(1);
    expect(biomarkers[0]?.labId).toBe(lab.id);
  });
});
