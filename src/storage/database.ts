import type { SQLiteDatabase } from 'react-native-sqlite-storage';

type SQLiteModule = typeof import('react-native-sqlite-storage');

export type ComparisonOperator = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'between';

export interface WhereCondition<T> {
  field: keyof T | string;
  operator?: ComparisonOperator;
  value?: unknown;
  from?: unknown;
  to?: unknown;
}

export interface OrderByClause<T> {
  field: keyof T | string;
  direction?: 'asc' | 'desc';
}

export interface FindOptions<T> {
  where?: Array<WhereCondition<T>>;
  orderBy?: Array<OrderByClause<T>>;
  limit?: number;
}

export interface DatabaseClient {
  execute(sql: string, params?: unknown[]): Promise<void>;
  insert(table: string, record: unknown, primaryKey?: string): Promise<void>;
  update(
    table: string,
    id: string | number,
    updates: Record<string, unknown>,
    primaryKey?: string,
  ): Promise<void>;
  delete(table: string, id: string | number, primaryKey?: string): Promise<void>;
  getById<T>(table: string, id: string | number, primaryKey?: string): Promise<T | null>;
  find<T>(table: string, options?: FindOptions<T>): Promise<T[]>;
  clear(table: string): Promise<void>;
  transaction<T>(fn: (client: DatabaseClient) => Promise<T>): Promise<T>;
}

export const TABLES = {
  injectables: 'injectables',
  schedules: 'schedules',
  injectionLogs: 'injection_logs',
  volumeUsage: 'volume_usage_summary',
  labs: 'labs',
  biomarkers: 'biomarkers',
  notifications: 'notifications',
  settings: 'settings',
} as const;

interface Migration {
  id: string;
  statements: string[];
}

const MIGRATIONS: Migration[] = [
  {
    id: '001_core_tables',
    statements: [
      `CREATE TABLE IF NOT EXISTS ${TABLES.injectables} (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        concentrationValue REAL NOT NULL,
        concentrationUnit TEXT NOT NULL,
        doseUnit TEXT NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.schedules} (
        id TEXT PRIMARY KEY NOT NULL,
        injectableId TEXT NOT NULL,
        type TEXT NOT NULL,
        startDatetime TEXT NOT NULL,
        recurrenceRule TEXT,
        reminderOffsetMin INTEGER NOT NULL,
        graceWindowMin INTEGER NOT NULL,
        isActive INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.injectionLogs} (
        id TEXT PRIMARY KEY NOT NULL,
        injectableId TEXT NOT NULL,
        scheduleId TEXT,
        timestamp TEXT NOT NULL,
        doseValue REAL NOT NULL,
        doseUnit TEXT NOT NULL,
        volumeMl REAL NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.volumeUsage} (
        injectableId TEXT PRIMARY KEY NOT NULL,
        totalVolumeMl REAL NOT NULL,
        lastUpdated TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.labs} (
        id TEXT PRIMARY KEY NOT NULL,
        labName TEXT NOT NULL,
        labDate TEXT NOT NULL,
        notes TEXT,
        attachmentUri TEXT,
        createdAt TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.biomarkers} (
        id TEXT PRIMARY KEY NOT NULL,
        labId TEXT NOT NULL,
        name TEXT NOT NULL,
        value REAL NOT NULL,
        unit TEXT NOT NULL,
        refRangeMin REAL,
        refRangeMax REAL,
        createdAt TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.notifications} (
        id TEXT PRIMARY KEY NOT NULL,
        scheduleId TEXT NOT NULL,
        scheduledTime TEXT NOT NULL,
        deliveredTime TEXT,
        acknowledgedTime TEXT,
        status TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.settings} (
        id INTEGER PRIMARY KEY NOT NULL,
        notificationsEnabled INTEGER NOT NULL,
        biometricLock INTEGER NOT NULL,
        exportEncrypted INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );`,
    ],
  },
  {
    id: '002_constraints_indexes',
    statements: [
      `CREATE TABLE IF NOT EXISTS ${TABLES.schedules}_new (
        id TEXT PRIMARY KEY NOT NULL,
        injectableId TEXT NOT NULL,
        type TEXT NOT NULL,
        startDatetime TEXT NOT NULL,
        recurrenceRule TEXT,
        reminderOffsetMin INTEGER NOT NULL,
        graceWindowMin INTEGER NOT NULL,
        isActive INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        FOREIGN KEY(injectableId) REFERENCES ${TABLES.injectables}(id) ON DELETE CASCADE
      );`,
      `INSERT INTO ${TABLES.schedules}_new (
        id,
        injectableId,
        type,
        startDatetime,
        recurrenceRule,
        reminderOffsetMin,
        graceWindowMin,
        isActive,
        createdAt,
        updatedAt
      ) SELECT
        id,
        injectableId,
        type,
        startDatetime,
        recurrenceRule,
        reminderOffsetMin,
        graceWindowMin,
        isActive,
        createdAt,
        updatedAt
      FROM ${TABLES.schedules};`,
      `DROP TABLE ${TABLES.schedules};`,
      `ALTER TABLE ${TABLES.schedules}_new RENAME TO ${TABLES.schedules};`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.injectionLogs}_new (
        id TEXT PRIMARY KEY NOT NULL,
        injectableId TEXT NOT NULL,
        scheduleId TEXT,
        timestamp TEXT NOT NULL,
        doseValue REAL NOT NULL,
        doseUnit TEXT NOT NULL,
        volumeMl REAL NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL,
        FOREIGN KEY(injectableId) REFERENCES ${TABLES.injectables}(id) ON DELETE RESTRICT,
        FOREIGN KEY(scheduleId) REFERENCES ${TABLES.schedules}(id) ON DELETE SET NULL
      );`,
      `INSERT INTO ${TABLES.injectionLogs}_new (
        id,
        injectableId,
        scheduleId,
        timestamp,
        doseValue,
        doseUnit,
        volumeMl,
        notes,
        createdAt
      ) SELECT
        id,
        injectableId,
        scheduleId,
        timestamp,
        doseValue,
        doseUnit,
        volumeMl,
        notes,
        createdAt
      FROM ${TABLES.injectionLogs};`,
      `DROP TABLE ${TABLES.injectionLogs};`,
      `ALTER TABLE ${TABLES.injectionLogs}_new RENAME TO ${TABLES.injectionLogs};`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.volumeUsage}_new (
        injectableId TEXT PRIMARY KEY NOT NULL,
        totalVolumeMl REAL NOT NULL,
        lastUpdated TEXT NOT NULL,
        FOREIGN KEY(injectableId) REFERENCES ${TABLES.injectables}(id) ON DELETE CASCADE
      );`,
      `INSERT INTO ${TABLES.volumeUsage}_new (
        injectableId,
        totalVolumeMl,
        lastUpdated
      ) SELECT
        injectableId,
        totalVolumeMl,
        lastUpdated
      FROM ${TABLES.volumeUsage};`,
      `DROP TABLE ${TABLES.volumeUsage};`,
      `ALTER TABLE ${TABLES.volumeUsage}_new RENAME TO ${TABLES.volumeUsage};`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.biomarkers}_new (
        id TEXT PRIMARY KEY NOT NULL,
        labId TEXT NOT NULL,
        name TEXT NOT NULL,
        value REAL NOT NULL,
        unit TEXT NOT NULL,
        refRangeMin REAL,
        refRangeMax REAL,
        createdAt TEXT NOT NULL,
        FOREIGN KEY(labId) REFERENCES ${TABLES.labs}(id) ON DELETE CASCADE
      );`,
      `INSERT INTO ${TABLES.biomarkers}_new (
        id,
        labId,
        name,
        value,
        unit,
        refRangeMin,
        refRangeMax,
        createdAt
      ) SELECT
        id,
        labId,
        name,
        value,
        unit,
        refRangeMin,
        refRangeMax,
        createdAt
      FROM ${TABLES.biomarkers};`,
      `DROP TABLE ${TABLES.biomarkers};`,
      `ALTER TABLE ${TABLES.biomarkers}_new RENAME TO ${TABLES.biomarkers};`,
      `CREATE TABLE IF NOT EXISTS ${TABLES.notifications}_new (
        id TEXT PRIMARY KEY NOT NULL,
        scheduleId TEXT NOT NULL,
        scheduledTime TEXT NOT NULL,
        deliveredTime TEXT,
        acknowledgedTime TEXT,
        status TEXT NOT NULL,
        FOREIGN KEY(scheduleId) REFERENCES ${TABLES.schedules}(id) ON DELETE CASCADE
      );`,
      `INSERT INTO ${TABLES.notifications}_new (
        id,
        scheduleId,
        scheduledTime,
        deliveredTime,
        acknowledgedTime,
        status
      ) SELECT
        id,
        scheduleId,
        scheduledTime,
        deliveredTime,
        acknowledgedTime,
        status
      FROM ${TABLES.notifications};`,
      `DROP TABLE ${TABLES.notifications};`,
      `ALTER TABLE ${TABLES.notifications}_new RENAME TO ${TABLES.notifications};`,
      `CREATE INDEX IF NOT EXISTS idx_schedules_injectableId ON ${TABLES.schedules}(injectableId);`,
      `CREATE INDEX IF NOT EXISTS idx_schedules_isActive ON ${TABLES.schedules}(isActive);`,
      `CREATE INDEX IF NOT EXISTS idx_injection_logs_injectableId ON ${TABLES.injectionLogs}(injectableId);`,
      `CREATE INDEX IF NOT EXISTS idx_injection_logs_scheduleId ON ${TABLES.injectionLogs}(scheduleId);`,
      `CREATE INDEX IF NOT EXISTS idx_injection_logs_timestamp ON ${TABLES.injectionLogs}(timestamp);`,
      `CREATE INDEX IF NOT EXISTS idx_volume_usage_injectableId ON ${TABLES.volumeUsage}(injectableId);`,
      `CREATE INDEX IF NOT EXISTS idx_biomarkers_labId ON ${TABLES.biomarkers}(labId);`,
      `CREATE INDEX IF NOT EXISTS idx_notifications_scheduleId ON ${TABLES.notifications}(scheduleId);`,
      `CREATE INDEX IF NOT EXISTS idx_labs_labDate ON ${TABLES.labs}(labDate);`,
    ],
  },
];

class InMemoryDatabaseClient implements DatabaseClient {
  private tables = new Map<string, Map<string | number, Record<string, unknown>>>();

  async execute(_sql: string, _params: unknown[] = []): Promise<void> {
    return Promise.resolve();
  }

  async transaction<T>(fn: (client: DatabaseClient) => Promise<T>): Promise<T> {
    return fn(this);
  }

  async insert(table: string, record: unknown, primaryKey = 'id'): Promise<void> {
    const normalized = this.ensureObject(record);
    const tableRef = this.getTable(table);
    const keyValue = this.getPrimaryKey(normalized, primaryKey);
    tableRef.set(keyValue, { ...normalized });
  }

  async update(
    table: string,
    id: string | number,
    updates: Record<string, unknown>,
    primaryKey = 'id',
  ): Promise<void> {
    const tableRef = this.getTable(table);
    const record = this.findByPrimary(tableRef, id, primaryKey);
    if (!record) {
      throw new Error(`Record not found in ${table} for id ${id}`);
    }
    Object.assign(record, updates);
  }

  async delete(table: string, id: string | number, primaryKey = 'id'): Promise<void> {
    const tableRef = this.getTable(table);
    if (primaryKey === 'id') {
      tableRef.delete(id);
      return;
    }
    for (const [storedId, record] of tableRef.entries()) {
      if (record[primaryKey] === id) {
        tableRef.delete(storedId);
        return;
      }
    }
  }

  async getById<T>(table: string, id: string | number, primaryKey = 'id'): Promise<T | null> {
    const tableRef = this.getTable(table);
    if (primaryKey === 'id') {
      return (tableRef.get(id) as T | undefined) ?? null;
    }
    for (const record of tableRef.values()) {
      if (record[primaryKey] === id) {
        return record as T;
      }
    }
    return null;
  }

  async find<T>(table: string, options?: FindOptions<T>): Promise<T[]> {
    const tableRef = this.getTable(table);
    let rows = Array.from(tableRef.values()) as T[];

    if (options?.where?.length) {
      rows = rows.filter((row) => this.matchesWhere(row, options.where));
    }

    if (options?.orderBy?.length) {
      rows.sort((a, b) => this.sortRows(a, b, options.orderBy ?? []));
    }

    if (options?.limit) {
      rows = rows.slice(0, options.limit);
    }

    return rows.map((row) => ({ ...row }));
  }

  async clear(table: string): Promise<void> {
    this.getTable(table).clear();
  }

  private getTable(table: string): Map<string | number, Record<string, unknown>> {
    if (!this.tables.has(table)) {
      this.tables.set(table, new Map());
    }
    return this.tables.get(table)!;
  }

  private getPrimaryKey(record: Record<string, unknown>, primaryKey: string): string | number {
    const value = record[primaryKey];
    if (typeof value === 'string' || typeof value === 'number') {
      return value;
    }
    throw new Error(`Record must include a ${primaryKey} field`);
  }

  private matchesWhere<T>(row: T, conditions?: Array<WhereCondition<T>>): boolean {
    if (!conditions) {
      return true;
    }

    return conditions.every((condition) => {
      const value = (row as Record<string, unknown>)[condition.field as string];
      const targetValue = condition.value;
      const operator = condition.operator ?? '=';

      switch (operator) {
        case '=':
          return value === targetValue;
        case '!=':
          return value !== targetValue;
        case '>':
          return (value as number | string) > (targetValue as number | string);
        case '>=':
          return (value as number | string) >= (targetValue as number | string);
        case '<':
          return (value as number | string) < (targetValue as number | string);
        case '<=':
          return (value as number | string) <= (targetValue as number | string);
        case 'between': {
          const from = condition.from ?? targetValue;
          const to = condition.to ?? targetValue;
          if (from && to) {
            return (
              (value as number | string) >= (from as number | string) &&
              (value as number | string) <= (to as number | string)
            );
          }
          return true;
        }
        default:
          return true;
      }
    });
  }

  private sortRows<T>(a: T, b: T, clauses: Array<OrderByClause<T>>): number {
    for (const clause of clauses) {
      const aValue = (a as Record<string, unknown>)[clause.field as string];
      const bValue = (b as Record<string, unknown>)[clause.field as string];
      if (aValue === bValue) {
        continue;
      }

      const multiplier = clause.direction === 'desc' ? -1 : 1;
      if (aValue == null) {
        return 1 * multiplier;
      }
      if (bValue == null) {
        return -1 * multiplier;
      }

      if (aValue > bValue) {
        return 1 * multiplier;
      }
      return -1 * multiplier;
    }
    return 0;
  }

  private findByPrimary(
    tableRef: Map<string | number, Record<string, unknown>>,
    id: string | number,
    primaryKey: string,
  ): Record<string, unknown> | undefined {
    if (primaryKey === 'id') {
      return tableRef.get(id);
    }

    for (const record of tableRef.values()) {
      if ((record[primaryKey] as string | number) === id) {
        return record;
      }
    }

    return undefined;
  }

  private ensureObject(record: unknown): Record<string, unknown> {
    if (typeof record === 'object' && record !== null) {
      return record as Record<string, unknown>;
    }
    throw new Error('Record must be an object');
  }
}

class SQLiteDatabaseClient implements DatabaseClient {
  constructor(private readonly db: SQLiteDatabase) {}
  
  async execute(sql: string, params: unknown[] = []): Promise<void> {
    await this.db.executeSql(sql, params);
  }

  async transaction<T>(fn: (client: DatabaseClient) => Promise<T>): Promise<T> {
    await this.execute('BEGIN;');
    try {
      const result = await fn(this);
      await this.execute('COMMIT;');
      return result;
    } catch (error) {
      await this.execute('ROLLBACK;');
      throw error;
    }
  }

  async insert(table: string, record: unknown, _primaryKey = 'id'): Promise<void> {
    if (typeof record !== 'object' || record == null) {
      throw new Error('Record must be an object');
    }
    const normalized = record as Record<string, unknown>;
    const keys = Object.keys(normalized);
    if (!keys.length) {
      return;
    }
    const columns = keys.map((key) => `"${key}"`).join(', ');
    const placeholders = keys.map(() => '?').join(', ');
    const values = keys.map((key) => normalized[key]);

    await this.db.executeSql(`INSERT INTO ${table} (${columns}) VALUES (${placeholders});`, values);
  }

  async update(
    table: string,
    id: string | number,
    updates: Record<string, unknown>,
    primaryKey = 'id',
  ): Promise<void> {
    const keys = Object.keys(updates);
    if (!keys.length) {
      return;
    }
    const sets = keys.map((key) => `"${key}" = ?`).join(', ');
    const values = keys.map((key) => updates[key]);
    values.push(id);

    await this.db.executeSql(`UPDATE ${table} SET ${sets} WHERE "${primaryKey}" = ?;`, values);
  }

  async delete(table: string, id: string | number, primaryKey = 'id'): Promise<void> {
    await this.db.executeSql(`DELETE FROM ${table} WHERE "${primaryKey}" = ?;`, [id]);
  }

  async getById<T>(table: string, id: string | number, primaryKey = 'id'): Promise<T | null> {
    const results = await this.find<T>(table, {
      where: [
        {
          field: primaryKey,
          operator: '=',
          value: id,
        },
      ],
      limit: 1,
    });
    return results[0] ?? null;
  }

  async find<T>(table: string, options?: FindOptions<T>): Promise<T[]> {
    const { whereClause, params } = buildWhereClause(options?.where);
    const orderClause = buildOrderClause(options?.orderBy);
    const limitClause = options?.limit ? ` LIMIT ${options.limit}` : '';
    const sql = `SELECT * FROM ${table}${whereClause}${orderClause}${limitClause};`;
    const resultSets = await this.db.executeSql(sql, params);
    const rows: T[] = [];
    resultSets.forEach((result) => {
      const { rows: sqliteRows } = result;
      for (let i = 0; i < sqliteRows.length; i += 1) {
        rows.push(sqliteRows.item(i));
      }
    });
    return rows;
  }

  async clear(table: string): Promise<void> {
    await this.db.executeSql(`DELETE FROM ${table};`);
  }
}

const buildWhereClause = <T>(
  conditions?: Array<WhereCondition<T>>,
): { whereClause: string; params: unknown[] } => {
  if (!conditions?.length) {
    return { whereClause: '', params: [] };
  }

  const parts: string[] = [];
  const params: unknown[] = [];

  for (const condition of conditions) {
    const operator = condition.operator ?? '=';
    const fieldName = `"${String(condition.field)}"`;
    if (operator === 'between') {
      parts.push(`${fieldName} BETWEEN ? AND ?`);
      params.push(condition.from ?? condition.value ?? null);
      params.push(condition.to ?? condition.value ?? null);
      continue;
    }
    parts.push(`${fieldName} ${operator} ?`);
    params.push(condition.value);
  }

  return {
    whereClause: parts.length ? ` WHERE ${parts.join(' AND ')}` : '',
    params,
  };
};

const buildOrderClause = <T>(orderBy?: Array<OrderByClause<T>>): string => {
  if (!orderBy?.length) {
    return '';
  }
  const clauses = orderBy.map((clause) => {
    const direction = clause.direction?.toUpperCase() ?? 'ASC';
    return `"${String(clause.field)}" ${direction}`;
  });
  return ` ORDER BY ${clauses.join(', ')}`;
};

import { Platform } from 'react-native';

let sqliteModule: SQLiteModule | null | undefined;

const loadSQLiteModule = (): SQLiteModule | null => {
  if (Platform.OS === 'web') {
    return null;
  }

  if (sqliteModule !== undefined) {
    return sqliteModule;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('react-native-sqlite-storage') as SQLiteModule;
    module.enablePromise(true);
    sqliteModule = module;
  } catch {
    sqliteModule = null;
  }

  return sqliteModule;
};

let clientPromise: Promise<DatabaseClient> | null = null;

const applyMigrations = async (_sqlite: SQLiteModule, db: SQLiteDatabase): Promise<void> => {
  await db.executeSql(
    'CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY NOT NULL, appliedAt TEXT NOT NULL);',
  );

  const appliedResults = await db.executeSql('SELECT id FROM migrations;');
  const applied = new Set<string>();
  appliedResults.forEach((result) => {
    const { rows } = result;
    for (let i = 0; i < rows.length; i += 1) {
      applied.add(rows.item(i).id as string);
    }
  });

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) {
      continue;
    }

    await db.transaction(async (txn) => {
      for (const statement of migration.statements) {
        await txn.executeSql(statement);
      }
      await txn.executeSql('INSERT INTO migrations (id, appliedAt) VALUES (?, ?);', [
        migration.id,
        new Date().toISOString(),
      ]);
    });
  }
};

const createDatabaseClient = async (): Promise<DatabaseClient> => {
  const sqlite = loadSQLiteModule();
  if (sqlite) {
    try {
      const db = await sqlite.openDatabase({ name: 'pinpal.db', location: 'default' });
      await db.executeSql('PRAGMA foreign_keys = ON;');
      await applyMigrations(sqlite, db);
      return new SQLiteDatabaseClient(db);
    } catch (error) {
      console.warn('SQLite database unavailable, using in-memory fallback.', error);
    }
  }

  return new InMemoryDatabaseClient();
};

export const getDatabaseClient = async (): Promise<DatabaseClient> => {
  if (!clientPromise) {
    clientPromise = createDatabaseClient();
  }
  return clientPromise;
};

export const resetDatabaseClient = (): void => {
  clientPromise = null;
};
