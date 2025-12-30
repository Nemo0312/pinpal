import { Schedule } from '../../domain/schedules/schedule.model';
import {
  CreateScheduleInput,
  UpdateScheduleInput,
} from '../../domain/schedules/schedule.types';

export interface ScheduleRepository {
  create(input: CreateScheduleInput): Promise<Schedule>;

  getById(id: string): Promise<Schedule | null>;

  getByInjectable(injectableId: string): Promise<Schedule[]>;

  getActive(): Promise<Schedule[]>;

  update(
    id: string,
    updates: UpdateScheduleInput
  ): Promise<Schedule>;

  delete(id: string): Promise<void>;
}

