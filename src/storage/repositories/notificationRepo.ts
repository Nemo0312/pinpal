import { NotificationRecord } from '../../domain/notifications/notification.model';
import {
  CreateNotificationInput,
  UpdateNotificationStatusInput,
} from '../../domain/notifications/notification.types';
import { createId } from '../../utils/id';
import { DatabaseClient, getDatabaseClient, TABLES } from '../database';

export interface NotificationRepository {
  create(input: CreateNotificationInput): Promise<NotificationRecord>;

  getById(id: string): Promise<NotificationRecord | null>;

  getBySchedule(scheduleId: string): Promise<NotificationRecord[]>;

  updateStatus(id: string, updates: UpdateNotificationStatusInput): Promise<NotificationRecord>;

  deleteBySchedule(scheduleId: string): Promise<void>;
}

export class SQLiteNotificationRepository implements NotificationRepository {
  constructor(private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient) {}

  async create(input: CreateNotificationInput): Promise<NotificationRecord> {
    const record: NotificationRecord = {
      id: createId(),
      status: 'scheduled',
      ...input,
    };
    const db = await this.dbProvider();
    await db.insert(TABLES.notifications, record);
    return record;
  }

  async getById(id: string): Promise<NotificationRecord | null> {
    const db = await this.dbProvider();
    return db.getById<NotificationRecord>(TABLES.notifications, id);
  }

  async getBySchedule(scheduleId: string): Promise<NotificationRecord[]> {
    const db = await this.dbProvider();
    return db.find<NotificationRecord>(TABLES.notifications, {
      where: [{ field: 'scheduleId', operator: '=', value: scheduleId }],
      orderBy: [{ field: 'scheduledTime', direction: 'asc' }],
    });
  }

  async updateStatus(
    id: string,
    updates: UpdateNotificationStatusInput,
  ): Promise<NotificationRecord> {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error(`Notification ${id} not found`);
    }
    const db = await this.dbProvider();
    const next: NotificationRecord = {
      ...existing,
      ...updates,
      deliveredTime: updates.deliveredTime ?? existing.deliveredTime,
      acknowledgedTime: updates.acknowledgedTime ?? existing.acknowledgedTime,
      status: updates.status,
    };
    await db.update(TABLES.notifications, id, {
      status: next.status,
      deliveredTime: next.deliveredTime,
      acknowledgedTime: next.acknowledgedTime,
    });
    return next;
  }

  async deleteBySchedule(scheduleId: string): Promise<void> {
    const db = await this.dbProvider();
    await db.transaction(async (txn) => {
      const notifications = await txn.find<NotificationRecord>(TABLES.notifications, {
        where: [{ field: 'scheduleId', operator: '=', value: scheduleId }],
        orderBy: [{ field: 'scheduledTime', direction: 'asc' }],
      });
      await Promise.all(notifications.map((record) => txn.delete(TABLES.notifications, record.id)));
    });
  }
}
