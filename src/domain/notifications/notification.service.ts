import { NotificationRepository } from '../../storage/repositories/notificationRepo';
import { CreateNotificationInput } from './notification.types';
import { NotificationRecord } from './notification.model';

export class NotificationService {
  constructor(private repo: NotificationRepository) {}

  async scheduleNotification(input: CreateNotificationInput): Promise<NotificationRecord> {
    if (!input.scheduleId) {
      throw new Error('Schedule ID is required');
    }

    if (!input.scheduledTime.trim()) {
      throw new Error('Scheduled time is required');
    }

    try {
      return await this.repo.create(input);
    } catch (error) {
      console.error('Failed to schedule notification:', error);
      throw new Error('Notification scheduling failed');
    }
  }

  async markDelivered(id: string, deliveredTime: string): Promise<NotificationRecord> {
    if (!deliveredTime.trim()) {
      throw new Error('Delivered time is required');
    }
    try {
      return await this.repo.updateStatus(id, {
        status: 'delivered',
        deliveredTime,
      });
    } catch (error) {
      console.error('Failed to mark notification delivered:', error);
      throw new Error('Notification update failed');
    }
  }

  async markAcknowledged(id: string, acknowledgedTime: string): Promise<NotificationRecord> {
    if (!acknowledgedTime.trim()) {
      throw new Error('Acknowledged time is required');
    }
    try {
      return await this.repo.updateStatus(id, {
        status: 'delivered',
        acknowledgedTime,
      });
    } catch (error) {
      console.error('Failed to mark notification acknowledged:', error);
      throw new Error('Notification update failed');
    }
  }

  async markMissed(id: string): Promise<NotificationRecord> {
    try {
      return await this.repo.updateStatus(id, {
        status: 'missed',
      });
    } catch (error) {
      console.error('Failed to mark notification missed:', error);
      throw new Error('Notification update failed');
    }
  }

  async getForSchedule(scheduleId: string): Promise<NotificationRecord[]> {
    try {
      return await this.repo.getBySchedule(scheduleId);
    } catch (error) {
      console.error('Failed to list notifications for schedule:', error);
      throw new Error('Notification list failed');
    }
  }

  async deleteForSchedule(scheduleId: string): Promise<void> {
    try {
      await this.repo.deleteBySchedule(scheduleId);
    } catch (error) {
      console.error('Failed to delete notifications for schedule:', error);
      throw new Error('Notification deletion failed');
    }
  }
}
