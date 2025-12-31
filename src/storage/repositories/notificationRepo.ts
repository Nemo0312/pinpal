import { NotificationRecord } from '../../domain/notifications/notification.model';
import {
  CreateNotificationInput,
  UpdateNotificationStatusInput,
} from '../../domain/notifications/notification.types';

export interface NotificationRepository {
  create(
    input: CreateNotificationInput
  ): Promise<NotificationRecord>;

  getById(id: string): Promise<NotificationRecord | null>;

  getBySchedule(
    scheduleId: string
  ): Promise<NotificationRecord[]>;

  updateStatus(
    id: string,
    updates: UpdateNotificationStatusInput
  ): Promise<NotificationRecord>;

  deleteBySchedule(scheduleId: string): Promise<void>;
}

