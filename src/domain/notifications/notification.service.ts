import { NotificationRepository } from '../../storage/repositories/notificationRepo';
import {
  CreateNotificationInput,
  UpdateNotificationStatusInput,
} from './notification.types';
import { NotificationRecord } from './notification.model';

export class NotificationService {
  constructor(private repo: NotificationRepository) {}

  async scheduleNotification(
    input: CreateNotificationInput
  ): Promise<NotificationRecord> {
    if (!input.scheduleId) {
      throw new Error('Schedule ID is required');
    }

    if (!input.scheduledTime) {
      throw new Error('Scheduled time is required');
    }

    return this.repo.create(input);
  }

  async markDelivered(
    id: string,
    deliveredTime: string
  ): Promise<NotificationRecord> {
    return this.repo.updateStatus(id, {
      status: 'delivered',
      deliveredTime,
    });
  }

  async markAcknowledged(
    id: string,
    acknowledgedTime: string
  ): Promise<NotificationRecord> {
    return this.repo.updateStatus(id, {
      status: 'delivered',
      acknowledgedTime,
    });
  }

  async markMissed(
    id: string
  ): Promise<NotificationRecord> {
    return this.repo.updateStatus(id, {
      status: 'missed',
    });
  }

  async getForSchedule(
    scheduleId: string
  ): Promise<NotificationRecord[]> {
    return this.repo.getBySchedule(scheduleId);
  }

  async deleteForSchedule(
    scheduleId: string
  ): Promise<void> {
    return this.repo.deleteBySchedule(scheduleId);
  }
}

