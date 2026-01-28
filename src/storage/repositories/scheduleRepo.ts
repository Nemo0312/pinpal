import { Schedule } from '../../domain/schedules/schedule.model';
import {
  CreateScheduleInput,
  UpdateScheduleInput,
} from '../../domain/schedules/schedule.types';
import { createId } from '../../utils/id';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

export interface ScheduleRepository {
  create(input: CreateScheduleInput): Promise<Schedule>;

  getById(id: string): Promise<Schedule | null>;

  getByInjectable(injectableId: string): Promise<Schedule[]>;

  getActive(): Promise<Schedule[]>;

  update(
    id: string,
    updates: UpdateScheduleInput
  ): Promise<Schedule>;

  delete(id: string): Promise<void>;
}

type ScheduleRow = Omit<Schedule, 'isActive'> & {
  isActive: number;
};

const serializeSchedule = (schedule: Schedule): ScheduleRow => ({
  ...schedule,
  isActive: schedule.isActive ? 1 : 0,
});

const deserializeSchedule = (row: ScheduleRow): Schedule => ({
  ...row,
  isActive: Boolean(row.isActive),
});

export class SQLiteScheduleRepository implements ScheduleRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async create(input: CreateScheduleInput): Promise<Schedule> {
    const now = nowIsoString();
    const record: Schedule = {
      id: createId(),
      createdAt: now,
      updatedAt: now,
      isActive: true,
      ...input
    };
    const db = await this.dbProvider();
    await db.insert(TABLES.schedules, serializeSchedule(record));
    return record;
  }

  async getById(id: string): Promise<Schedule | null> {
    const db = await this.dbProvider();
    const row = await db.getById<ScheduleRow>(TABLES.schedules, id);
    return row ? deserializeSchedule(row) : null;
  }

  async getByInjectable(injectableId: string): Promise<Schedule[]> {
    const db = await this.dbProvider();
    const rows = await db.find<ScheduleRow>(TABLES.schedules, {
      where: [{ field: 'injectableId', operator: '=', value: injectableId }],
      orderBy: [{ field: 'startDatetime', direction: 'asc' }]
    });
    return rows.map(deserializeSchedule);
  }

  async getActive(): Promise<Schedule[]> {
    const db = await this.dbProvider();
    const rows = await db.find<ScheduleRow>(TABLES.schedules, {
      where: [{ field: 'isActive', operator: '=', value: 1 }],
      orderBy: [{ field: 'startDatetime', direction: 'asc' }]
    });
    return rows.map(deserializeSchedule);
  }

  async update(
    id: string,
    updates: UpdateScheduleInput
  ): Promise<Schedule> {
    const db = await this.dbProvider();
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error(`Schedule ${id} not found`);
    }

    const next: Schedule = {
      ...existing,
      ...updates,
      updatedAt: nowIsoString()
    };

    const row = serializeSchedule(next);
    await db.update(TABLES.schedules, id, row as Record<string, unknown>);
    return next;
  }

  async delete(id: string): Promise<void> {
    const db = await this.dbProvider();
    await db.delete(TABLES.schedules, id);
  }
}
