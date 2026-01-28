import { ScheduleRepository } from '../../storage/repositories/scheduleRepo';
import {
  CreateScheduleInput,
  UpdateScheduleInput,
} from './schedule.types';
import { Schedule } from './schedule.model';

export class ScheduleService {
  constructor(private repo: ScheduleRepository) {}

  async createSchedule(input: CreateScheduleInput): Promise<Schedule> {
    if (!input.injectableId) {
      throw new Error('Injectable ID is required');
    }

    if (!input.startDatetime) {
      throw new Error('Start datetime is required');
    }

    if (input.reminderOffsetMin < 0) {
      throw new Error('Reminder offset cannot be negative');
    }

    if (input.graceWindowMin < 0) {
      throw new Error('Grace window cannot be negative');
    }

    if (input.type === 'recurring' && !input.recurrenceRule) {
      throw new Error('Recurring schedules require a recurrence rule');
    }

    return this.repo.create(input);
  }

  async getSchedule(id: string): Promise<Schedule | null> {
    return this.repo.getById(id);
  }

  async listSchedulesForInjectable(
    injectableId: string
  ): Promise<Schedule[]> {
    return this.repo.getByInjectable(injectableId);
  }

  async listActiveSchedules(): Promise<Schedule[]> {
    return this.repo.getActive();
  }

  async updateSchedule(
    id: string,
    updates: UpdateScheduleInput
  ): Promise<Schedule> {
    return this.repo.update(id, updates);
  }

  async deleteSchedule(id: string): Promise<void> {
    return this.repo.delete(id);
  }
}

