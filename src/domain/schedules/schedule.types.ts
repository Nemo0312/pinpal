import { ScheduleType } from './schedule.model';

export interface CreateScheduleInput {
  injectableId: string;

  type: ScheduleType;
  startDatetime: string;
  recurrenceRule?: string;

  reminderOffsetMin: number;
  graceWindowMin: number;
}

export interface UpdateScheduleInput {
  startDatetime?: string;
  recurrenceRule?: string;

  reminderOffsetMin?: number;
  graceWindowMin?: number;

  isActive?: boolean;
}

