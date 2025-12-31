export type NotificationStatus =
  | 'scheduled'
  | 'delivered'
  | 'missed';

export interface NotificationRecord {
  id: string;              // UUID

  scheduleId: string;      // FK → schedules.id

  scheduledTime: string;   // ISO datetime (when reminder should fire)
  deliveredTime?: string;  // ISO datetime
  acknowledgedTime?: string; // ISO datetime

  status: NotificationStatus;
}

