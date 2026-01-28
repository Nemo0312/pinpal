import { Settings } from '../../domain/settings/settings.model';
import { UpdateSettingsInput } from '../../domain/settings/settings.types';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

export interface SettingsRepository {
  get(): Promise<Settings>;

  update(
    updates: UpdateSettingsInput
  ): Promise<Settings>;

  initialize(): Promise<Settings>;
}

type SettingsRow = Omit<Settings, 'notificationsEnabled' | 'biometricLock' | 'exportEncrypted'> & {
  notificationsEnabled: number;
  biometricLock: number;
  exportEncrypted: number;
};

const DEFAULT_SETTINGS: Settings = {
  id: 1,
  notificationsEnabled: true,
  biometricLock: false,
  exportEncrypted: true,
  createdAt: nowIsoString(),
  updatedAt: nowIsoString()
};

const serializeSettings = (settings: Settings): SettingsRow => ({
  ...settings,
  notificationsEnabled: settings.notificationsEnabled ? 1 : 0,
  biometricLock: settings.biometricLock ? 1 : 0,
  exportEncrypted: settings.exportEncrypted ? 1 : 0
});

const deserializeSettings = (row: SettingsRow): Settings => ({
  ...row,
  notificationsEnabled: Boolean(row.notificationsEnabled),
  biometricLock: Boolean(row.biometricLock),
  exportEncrypted: Boolean(row.exportEncrypted)
});

export class SQLiteSettingsRepository implements SettingsRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async get(): Promise<Settings> {
    const db = await this.dbProvider();
    const row = await db.getById<SettingsRow>(TABLES.settings, 1);
    if (!row) {
      return this.initialize();
    }
    return deserializeSettings(row);
  }

  async update(updates: UpdateSettingsInput): Promise<Settings> {
    const current = await this.get();
    const updated: Settings = {
      ...current,
      ...updates,
      updatedAt: nowIsoString()
    };
    const db = await this.dbProvider();
    const row = serializeSettings(updated);
    await db.update(TABLES.settings, 1, row as Record<string, unknown>);
    return updated;
  }

  async initialize(): Promise<Settings> {
    const db = await this.dbProvider();
    const row = await db.getById<SettingsRow>(TABLES.settings, 1);
    if (row) {
      return deserializeSettings(row);
    }

    const created: Settings = {
      ...DEFAULT_SETTINGS,
      createdAt: nowIsoString(),
      updatedAt: nowIsoString()
    };
    await db.insert(TABLES.settings, serializeSettings(created));
    return created;
  }
}
