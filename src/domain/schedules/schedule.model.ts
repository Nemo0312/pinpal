export type ScheduleType = 'one_time' | 'recurring';

export interface Schedule {
  id: string;               // UUID
  injectableId: string;     // FK → injectables.id

  type: ScheduleType;

  startDatetime: string;    // ISO datetime
  recurrenceRule?: string;  // RRULE string or JSON

  reminderOffsetMin: number; // minutes before event
  graceWindowMin: number;    // late tolerance

  isActive: boolean;

  createdAt: string;        // ISO datetime
  updatedAt: string;        // ISO datetime
}

