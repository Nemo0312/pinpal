import { ScheduleRepository } from '../../storage/repositories/scheduleRepo';
import { StorageError, ValidationError } from '../errors';
import { CreateScheduleInput, UpdateScheduleInput } from './schedule.types';
import { Schedule } from './schedule.model';

export class ScheduleService {
  constructor(private repo: ScheduleRepository) {}

  async createSchedule(input: CreateScheduleInput): Promise<Schedule> {
    if (!input.injectableId) {
      throw new ValidationError('Injectable ID is required');
    }

    if (!input.type) {
      throw new ValidationError('Schedule type is required');
    }

    if (!input.startDatetime) {
      throw new ValidationError('Start datetime is required');
    }

    if (input.reminderOffsetMin < 0) {
      throw new ValidationError('Reminder offset cannot be negative');
    }

    if (input.graceWindowMin < 0) {
      throw new ValidationError('Grace window cannot be negative');
    }

    if (input.type === 'recurring' && !input.recurrenceRule) {
      throw new ValidationError('Recurring schedules require a recurrence rule');
    }

    try {
      return await this.repo.create(input);
    } catch (error) {
      console.error('Failed to create schedule:', error);
      throw new StorageError('Schedule creation failed');
    }
  }

  async getSchedule(id: string): Promise<Schedule | null> {
    try {
      return await this.repo.getById(id);
    } catch (error) {
      console.error('Failed to get schedule:', error);
      throw new StorageError('Schedule fetch failed');
    }
  }

  async listSchedulesForInjectable(injectableId: string): Promise<Schedule[]> {
    try {
      return await this.repo.getByInjectable(injectableId);
    } catch (error) {
      console.error('Failed to list schedules for injectable:', error);
      throw new StorageError('Schedule list failed');
    }
  }

  async listActiveSchedules(): Promise<Schedule[]> {
    try {
      return await this.repo.getActive();
    } catch (error) {
      console.error('Failed to list active schedules:', error);
      throw new StorageError('Active schedule list failed');
    }
  }

  async updateSchedule(id: string, updates: UpdateScheduleInput): Promise<Schedule> {
    if (updates.reminderOffsetMin !== undefined && updates.reminderOffsetMin < 0) {
      throw new ValidationError('Reminder offset cannot be negative');
    }

    if (updates.graceWindowMin !== undefined && updates.graceWindowMin < 0) {
      throw new ValidationError('Grace window cannot be negative');
    }

    if (updates.recurrenceRule !== undefined && !updates.recurrenceRule.trim()) {
      throw new ValidationError('Recurrence rule cannot be empty');
    }

    try {
      return await this.repo.update(id, updates);
    } catch (error) {
      console.error('Failed to update schedule:', error);
      throw new StorageError('Schedule update failed');
    }
  }

  async deleteSchedule(id: string): Promise<void> {
    try {
      await this.repo.delete(id);
    } catch (error) {
      console.error('Failed to delete schedule:', error);
      throw new StorageError('Schedule deletion failed');
    }
  }
}
