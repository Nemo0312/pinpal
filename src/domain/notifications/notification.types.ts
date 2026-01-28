import { NotificationStatus } from './notification.model';

export interface CreateNotificationInput {
  scheduleId: string;
  scheduledTime: string;
}

export interface UpdateNotificationStatusInput {
  status: NotificationStatus;
  deliveredTime?: string;
  acknowledgedTime?: string;
}

