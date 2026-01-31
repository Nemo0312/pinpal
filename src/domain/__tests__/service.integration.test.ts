import { InjectableService } from '../injectables/injectable.service';
import { InjectionService } from '../injections/injection.service';
import { LabService } from '../labs/lab.service';
import { NotificationService } from '../notifications/notification.service';
import { ScheduleService } from '../schedules/schedule.service';
import { SettingsService } from '../settings/settings.service';
import {
  DatabaseClient,
  getDatabaseClient,
  resetDatabaseClient,
  TABLES,
} from '../../storage/database';
import { SQLiteInjectableRepository } from '../../storage/repositories/injectableRepo';
import { SQLiteInjectionRepository } from '../../storage/repositories/injectionRepo';
import { SQLiteLabRepository } from '../../storage/repositories/labRepo';
import { SQLiteBiomarkerRepository } from '../../storage/repositories/biomarkerRepo';
import { SQLiteNotificationRepository } from '../../storage/repositories/notificationRepo';
import { SQLiteScheduleRepository } from '../../storage/repositories/scheduleRepo';
import { SQLiteSettingsRepository } from '../../storage/repositories/settingsRepo';

const createDb = async (): Promise<DatabaseClient> => {
  resetDatabaseClient();
  return getDatabaseClient();
};

const clearAllTables = async (db: DatabaseClient): Promise<void> => {
  await Promise.all(Object.values(TABLES).map((table) => db.clear(table)));
};

describe('Domain services integration (in-memory db)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    db = await createDb();
    await clearAllTables(db);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('InjectableService creates and lists injectables', async () => {
    const repo = new SQLiteInjectableRepository(() => Promise.resolve(db));
    const service = new InjectableService(repo);
    const created = await service.createInjectable({
      name: 'Test Injectable',
      concentrationValue: 200,
      concentrationUnit: 'mg/mL',
      doseUnit: 'mg',
    });

    const fetched = await service.getInjectable(created.id);
    expect(fetched?.id).toBe(created.id);

    const list = await service.listInjectables();
    expect(list).toHaveLength(1);
  });

  test('Schedule and notification services persist records', async () => {
    const injectableRepo = new SQLiteInjectableRepository(() => Promise.resolve(db));
    const scheduleRepo = new SQLiteScheduleRepository(() => Promise.resolve(db));
    const notificationRepo = new SQLiteNotificationRepository(() => Promise.resolve(db));

    const injectable = await injectableRepo.create({
      name: 'Test Injectable',
      concentrationValue: 100,
      concentrationUnit: 'mg/mL',
      doseUnit: 'mg',
    });

    const scheduleService = new ScheduleService(scheduleRepo);
    const schedule = await scheduleService.createSchedule({
      injectableId: injectable.id,
      type: 'one_time',
      startDatetime: '2026-01-01T10:00:00Z',
      reminderOffsetMin: 15,
      graceWindowMin: 60,
    });

    const notificationService = new NotificationService(notificationRepo);
    await notificationService.scheduleNotification({
      scheduleId: schedule.id,
      scheduledTime: '2026-01-01T09:45:00Z',
    });

    const notifications = await notificationService.getForSchedule(schedule.id);
    expect(notifications).toHaveLength(1);
  });

  test('InjectionService logs and filters by injectable', async () => {
    const repo = new SQLiteInjectionRepository(() => Promise.resolve(db));
    const service = new InjectionService(repo);
    await service.logInjection({
      injectableId: 'inj-1',
      timestamp: '2026-01-01T00:00:00Z',
      doseValue: 100,
      doseUnit: 'mg',
      volumeMl: 1,
    });
    await service.logInjection({
      injectableId: 'inj-1',
      timestamp: '2026-01-02T00:00:00Z',
      doseValue: 100,
      doseUnit: 'mg',
      volumeMl: 1,
    });

    const filtered = await service.listInjectionsForInjectable(
      'inj-1',
      '2026-01-02T00:00:00Z',
      '2026-01-03T00:00:00Z',
    );
    expect(filtered).toHaveLength(1);
  });

  test('LabService creates labs and biomarkers', async () => {
    const labRepo = new SQLiteLabRepository(() => Promise.resolve(db));
    const biomarkerRepo = new SQLiteBiomarkerRepository(() => Promise.resolve(db));
    const service = new LabService(labRepo, biomarkerRepo);
    const lab = await service.createLab({ labName: 'Quest', labDate: '2026-01-01' });
    await service.addBiomarker({
      labId: lab.id,
      name: 'Testosterone',
      value: 450,
      unit: 'ng/dL',
    });

    const labs = await service.getLabs();
    const biomarkers = await service.getBiomarkersForLab(lab.id);
    expect(labs).toHaveLength(1);
    expect(biomarkers).toHaveLength(1);
  });

  test('SettingsService initializes defaults and updates', async () => {
    const settingsRepo = new SQLiteSettingsRepository(() => Promise.resolve(db));
    const service = new SettingsService(settingsRepo);
    const initial = await service.getSettings();
    expect(initial.notificationsEnabled).toBe(true);

    const updated = await service.updateSettings({ notificationsEnabled: false });
    expect(updated.notificationsEnabled).toBe(false);
  });
});
