import { create } from 'zustand';
import { Schedule } from '../domain/schedules/schedule.model';
import { CreateScheduleInput, UpdateScheduleInput } from '../domain/schedules/schedule.types';
import { scheduleService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface ScheduleState {
  schedules: Schedule[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadSchedulesForInjectable: (injectableId: string) => Promise<void>;
  loadActiveSchedules: () => Promise<void>;
  createSchedule: (input: CreateScheduleInput) => Promise<Schedule>;
  updateSchedule: (id: string, updates: UpdateScheduleInput) => Promise<Schedule>;
  deleteSchedule: (id: string) => Promise<void>;
}

export const selectActiveSchedules = (state: ScheduleState): Schedule[] =>
  state.schedules.filter((schedule) => schedule.isActive);

export const selectSchedulesForInjectable = (
  state: ScheduleState,
  injectableId: string,
): Schedule[] => state.schedules.filter((schedule) => schedule.injectableId === injectableId);

export const useScheduleStore = create<ScheduleState>((set) => ({
  schedules: [],
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadSchedulesForInjectable: async (injectableId) => {
    set({ loading: true, error: null });
    try {
      const schedules = await scheduleService.listSchedulesForInjectable(injectableId);
      set({ schedules, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load schedules'),
      });
      throw error;
    }
  },
  loadActiveSchedules: async () => {
    set({ loading: true, error: null });
    try {
      const schedules = await scheduleService.listActiveSchedules();
      set({ schedules, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load schedules'),
      });
      throw error;
    }
  },
  createSchedule: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await scheduleService.createSchedule(input);
      set((state) => ({
        schedules: [...state.schedules, created].sort((a, b) =>
          a.startDatetime.localeCompare(b.startDatetime),
        ),
        loading: false,
      }));
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to create schedule'),
      });
      throw error;
    }
  },
  updateSchedule: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const updated = await scheduleService.updateSchedule(id, updates);
      set((state) => ({
        schedules: state.schedules
          .map((schedule) => (schedule.id === id ? updated : schedule))
          .sort((a, b) => a.startDatetime.localeCompare(b.startDatetime)),
        loading: false,
      }));
      return updated;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update schedule'),
      });
      throw error;
    }
  },
  deleteSchedule: async (id) => {
    set({ loading: true, error: null });
    try {
      await scheduleService.deleteSchedule(id);
      set((state) => ({
        schedules: state.schedules.filter((schedule) => schedule.id !== id),
        loading: false,
      }));
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to delete schedule'),
      });
      throw error;
    }
  },
}));
