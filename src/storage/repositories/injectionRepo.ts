import { InjectionLog } from '../../domain/injections/injection.model';
import { CreateInjectionLogInput } from '../../domain/injections/injection.types';
import { createId } from '../../utils/id';
import { nowIsoString } from '../../utils/time';
import { DatabaseClient, getDatabaseClient, TABLES, WhereCondition } from '../database';

export interface InjectionRepository {
  create(input: CreateInjectionLogInput): Promise<InjectionLog>;

  getById(id: string): Promise<InjectionLog | null>;

  getByInjectable(
    injectableId: string,
    fromDatetime?: string,
    toDatetime?: string,
  ): Promise<InjectionLog[]>;

  getAll(fromDatetime?: string, toDatetime?: string): Promise<InjectionLog[]>;
}

export class SQLiteInjectionRepository implements InjectionRepository {
  constructor(private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient) {}

  async create(input: CreateInjectionLogInput): Promise<InjectionLog> {
    const record: InjectionLog = {
      id: createId(),
      createdAt: nowIsoString(),
      ...input,
    };
    const db = await this.dbProvider();
    await db.insert(TABLES.injectionLogs, record);
    return record;
  }

  async getById(id: string): Promise<InjectionLog | null> {
    const db = await this.dbProvider();
    return db.getById<InjectionLog>(TABLES.injectionLogs, id);
  }

  async getByInjectable(
    injectableId: string,
    fromDatetime?: string,
    toDatetime?: string,
  ): Promise<InjectionLog[]> {
    const db = await this.dbProvider();
    const where: Array<WhereCondition<InjectionLog>> = [
      { field: 'injectableId', operator: '=', value: injectableId },
    ];
    if (fromDatetime && toDatetime) {
      where.push({
        field: 'timestamp',
        operator: 'between',
        from: fromDatetime,
        to: toDatetime,
      });
    } else if (fromDatetime) {
      where.push({
        field: 'timestamp',
        operator: '>=',
        value: fromDatetime,
      });
    } else if (toDatetime) {
      where.push({
        field: 'timestamp',
        operator: '<=',
        value: toDatetime,
      });
    }
    return db.find<InjectionLog>(TABLES.injectionLogs, {
      where,
      orderBy: [{ field: 'timestamp', direction: 'desc' }],
    });
  }

  async getAll(fromDatetime?: string, toDatetime?: string): Promise<InjectionLog[]> {
    const db = await this.dbProvider();
    const where: Array<WhereCondition<InjectionLog>> = [];
    if (fromDatetime && toDatetime) {
      where.push({
        field: 'timestamp',
        operator: 'between',
        from: fromDatetime,
        to: toDatetime,
      });
    } else if (fromDatetime) {
      where.push({
        field: 'timestamp',
        operator: '>=',
        value: fromDatetime,
      });
    } else if (toDatetime) {
      where.push({
        field: 'timestamp',
        operator: '<=',
        value: toDatetime,
      });
    }
    return db.find<InjectionLog>(TABLES.injectionLogs, {
      where,
      orderBy: [{ field: 'timestamp', direction: 'desc' }],
    });
  }
}
