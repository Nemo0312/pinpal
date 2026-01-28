import { create } from 'zustand';
import { NotificationRecord } from '../domain/notifications/notification.model';
import { CreateNotificationInput } from '../domain/notifications/notification.types';
import { notificationService } from './store';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

interface NotificationState {
  notificationsByScheduleId: Record<string, NotificationRecord[]>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadForSchedule: (scheduleId: string) => Promise<void>;
  scheduleNotification: (input: CreateNotificationInput) => Promise<NotificationRecord>;
  markDelivered: (
    id: string,
    deliveredTime: string,
    scheduleId?: string,
  ) => Promise<NotificationRecord>;
  markAcknowledged: (
    id: string,
    acknowledgedTime: string,
    scheduleId?: string,
  ) => Promise<NotificationRecord>;
  markMissed: (id: string, scheduleId?: string) => Promise<NotificationRecord>;
  deleteForSchedule: (scheduleId: string) => Promise<void>;
}

export const selectNotificationsForSchedule = (
  state: NotificationState,
  scheduleId: string,
): NotificationRecord[] => state.notificationsByScheduleId[scheduleId] ?? [];

const updateNotificationList = (
  list: NotificationRecord[] | undefined,
  updated: NotificationRecord,
): NotificationRecord[] => {
  const next = list ? [...list] : [];
  const index = next.findIndex((item) => item.id === updated.id);
  if (index >= 0) {
    next[index] = updated;
  } else {
    next.push(updated);
  }
  return next.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
};

export const useNotificationStore = create<NotificationState>((set) => ({
  notificationsByScheduleId: {},
  loading: false,
  error: null,
  clearError: () => set({ error: null }),
  loadForSchedule: async (scheduleId) => {
    set({ loading: true, error: null });
    try {
      const notifications = await notificationService.getForSchedule(scheduleId);
      set((state) => ({
        notificationsByScheduleId: {
          ...state.notificationsByScheduleId,
          [scheduleId]: notifications,
        },
        loading: false,
      }));
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to load notifications'),
      });
      throw error;
    }
  },
  scheduleNotification: async (input) => {
    set({ loading: true, error: null });
    try {
      const created = await notificationService.scheduleNotification(input);
      set((state) => ({
        notificationsByScheduleId: {
          ...state.notificationsByScheduleId,
          [input.scheduleId]: updateNotificationList(
            state.notificationsByScheduleId[input.scheduleId],
            created,
          ),
        },
        loading: false,
      }));
      return created;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to schedule notification'),
      });
      throw error;
    }
  },
  markDelivered: async (id, deliveredTime, scheduleId) => {
    set({ loading: true, error: null });
    try {
      const updated = await notificationService.markDelivered(id, deliveredTime);
      if (scheduleId) {
        set((state) => ({
          notificationsByScheduleId: {
            ...state.notificationsByScheduleId,
            [scheduleId]: updateNotificationList(
              state.notificationsByScheduleId[scheduleId],
              updated,
            ),
          },
          loading: false,
        }));
      } else {
        set({ loading: false });
      }
      return updated;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update notification'),
      });
      throw error;
    }
  },
  markAcknowledged: async (id, acknowledgedTime, scheduleId) => {
    set({ loading: true, error: null });
    try {
      const updated = await notificationService.markAcknowledged(id, acknowledgedTime);
      if (scheduleId) {
        set((state) => ({
          notificationsByScheduleId: {
            ...state.notificationsByScheduleId,
            [scheduleId]: updateNotificationList(
              state.notificationsByScheduleId[scheduleId],
              updated,
            ),
          },
          loading: false,
        }));
      } else {
        set({ loading: false });
      }
      return updated;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update notification'),
      });
      throw error;
    }
  },
  markMissed: async (id, scheduleId) => {
    set({ loading: true, error: null });
    try {
      const updated = await notificationService.markMissed(id);
      if (scheduleId) {
        set((state) => ({
          notificationsByScheduleId: {
            ...state.notificationsByScheduleId,
            [scheduleId]: updateNotificationList(
              state.notificationsByScheduleId[scheduleId],
              updated,
            ),
          },
          loading: false,
        }));
      } else {
        set({ loading: false });
      }
      return updated;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to update notification'),
      });
      throw error;
    }
  },
  deleteForSchedule: async (scheduleId) => {
    set({ loading: true, error: null });
    try {
      await notificationService.deleteForSchedule(scheduleId);
      set((state) => {
        const next = { ...state.notificationsByScheduleId };
        delete next[scheduleId];
        return { notificationsByScheduleId: next, loading: false };
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error, 'Failed to delete notifications'),
      });
      throw error;
    }
  },
}));
