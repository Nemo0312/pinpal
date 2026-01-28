import { InjectableService } from '../injectables/injectable.service';
import { InjectionService } from '../injections/injection.service';
import { VolumeUsageService } from '../injections/volumeUsage.service';
import { LabService } from '../labs/lab.service';
import { NotificationService } from '../notifications/notification.service';
import { ScheduleService } from '../schedules/schedule.service';
import { SettingsService } from '../settings/settings.service';
import { StorageError, ValidationError } from '../errors';
import { InjectableRepository } from '../../storage/repositories/injectableRepo';
import { InjectionRepository } from '../../storage/repositories/injectionRepo';
import { VolumeUsageRepository } from '../../storage/repositories/volumeUsageRepo';
import { LabRepository } from '../../storage/repositories/labRepo';
import { BiomarkerRepository } from '../../storage/repositories/biomarkerRepo';
import { NotificationRepository } from '../../storage/repositories/notificationRepo';
import { ScheduleRepository } from '../../storage/repositories/scheduleRepo';
import { SettingsRepository } from '../../storage/repositories/settingsRepo';

const createInjectableRepo = (): InjectableRepository => ({
  create: jest.fn(),
  getById: jest.fn(),
  getAll: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

const createInjectionRepo = (): InjectionRepository => ({
  create: jest.fn(),
  getById: jest.fn(),
  getByInjectable: jest.fn(),
  getAll: jest.fn(),
});

const createVolumeUsageRepo = (): VolumeUsageRepository => ({
  getByInjectable: jest.fn(),
  upsert: jest.fn(),
  recompute: jest.fn(),
});

const createLabRepo = (): LabRepository => ({
  create: jest.fn(),
  getById: jest.fn(),
  getAll: jest.fn(),
  delete: jest.fn(),
});

const createBiomarkerRepo = (): BiomarkerRepository => ({
  create: jest.fn(),
  getByLab: jest.fn(),
  delete: jest.fn(),
});

const createNotificationRepo = (): NotificationRepository => ({
  create: jest.fn(),
  getById: jest.fn(),
  getBySchedule: jest.fn(),
  updateStatus: jest.fn(),
  deleteBySchedule: jest.fn(),
});

const createScheduleRepo = (): ScheduleRepository => ({
  create: jest.fn(),
  getById: jest.fn(),
  getByInjectable: jest.fn(),
  getActive: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
});

const createSettingsRepo = (): SettingsRepository => ({
  get: jest.fn(),
  update: jest.fn(),
  initialize: jest.fn(),
});

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Domain service validation', () => {
  test('InjectableService validates required fields', async () => {
    const service = new InjectableService(createInjectableRepo());
    await expect(
      service.createInjectable({
        name: '  ',
        concentrationValue: 1,
        concentrationUnit: 'mg/mL',
        doseUnit: 'mg',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.createInjectable({
        name: 'Test',
        concentrationValue: 0,
        concentrationUnit: 'mg/mL',
        doseUnit: 'mg',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.createInjectable({
        name: 'Test',
        concentrationValue: 1,
        concentrationUnit: ' ',
        doseUnit: 'mg',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  test('InjectionService validates required fields', async () => {
    const service = new InjectionService(createInjectionRepo());
    await expect(
      service.logInjection({
        injectableId: '',
        timestamp: '2026-01-01T00:00:00Z',
        doseValue: 1,
        doseUnit: 'mg',
        volumeMl: 1,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.logInjection({
        injectableId: 'id',
        timestamp: '2026-01-01T00:00:00Z',
        doseValue: 1,
        doseUnit: ' ',
        volumeMl: 1,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  test('ScheduleService validates update rules', async () => {
    const service = new ScheduleService(createScheduleRepo());
    await expect(service.updateSchedule('id', { reminderOffsetMin: -1 })).rejects.toBeInstanceOf(
      ValidationError,
    );

    await expect(service.updateSchedule('id', { recurrenceRule: ' ' })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  test('LabService validates biomarkers', async () => {
    const service = new LabService(createLabRepo(), createBiomarkerRepo());
    await expect(
      service.addBiomarker({
        labId: 'lab',
        name: 'Test',
        value: Number.NaN,
        unit: 'ng/dL',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      service.addBiomarker({
        labId: 'lab',
        name: 'Test',
        value: 1,
        unit: 'ng/dL',
        refRangeMin: 5,
        refRangeMax: 1,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  test('NotificationService validates times', async () => {
    const service = new NotificationService(createNotificationRepo());
    await expect(
      service.scheduleNotification({ scheduleId: 'schedule', scheduledTime: ' ' }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(service.markDelivered('id', ' ')).rejects.toBeInstanceOf(ValidationError);
  });

  test('VolumeUsageService validates identifiers', async () => {
    const service = new VolumeUsageService(createVolumeUsageRepo());
    await expect(service.getUsage('')).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('Domain service storage errors', () => {
  test('InjectableService wraps repository failures', async () => {
    const repo = createInjectableRepo();
    (repo.create as jest.Mock).mockRejectedValue(new Error('db'));
    const service = new InjectableService(repo);

    await expect(
      service.createInjectable({
        name: 'Test',
        concentrationValue: 1,
        concentrationUnit: 'mg/mL',
        doseUnit: 'mg',
      }),
    ).rejects.toBeInstanceOf(StorageError);
  });

  test('SettingsService wraps repository failures', async () => {
    const repo = createSettingsRepo();
    (repo.get as jest.Mock).mockRejectedValue(new Error('db'));
    const service = new SettingsService(repo);

    await expect(service.getSettings()).rejects.toBeInstanceOf(StorageError);
  });
});
