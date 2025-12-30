import { Schedule } from './schedule.model';

export interface ReminderInstance {
  scheduleId: string;
  injectableId: string;

  scheduledTime: string;   // ISO datetime (actual injection time)
  reminderTime: string;    // ISO datetime (notification fire time)

  graceWindowMin: number;
}

