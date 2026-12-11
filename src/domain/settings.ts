// Single-row app configuration.
import { z } from 'zod';
import { isoDateTimeSchema, massUnitSchema, timestampsShape } from './common';
import { dashboardLayoutSchema } from './dashboard';

export const SETTINGS_ID = 'settings';

export const settingsSchema = z.object({
  id: z.literal(SETTINGS_ID),
  massUnit: massUnitSchema,
  foodMassUnit: z.enum(['g', 'oz']),
  /** 0 = Sunday ... 6 = Saturday. */
  weekStartsOn: z.int().min(0).max(6),
  autoLockMinutes: z.int().min(1).max(240),
  /** How long after its time a dose counts as overdue rather than due. Default 60. */
  overdueAfterMinutes: z.int().min(5).max(1440).optional(),
  lastBackupAt: isoDateTimeSchema.optional(),
  /** Set when the vault was started with made-up sample data; shows a "start fresh" banner. */
  sampleData: z.literal(true).optional(),
  /** When the welcome tour was finished or turned down, so the invitation stops showing. */
  tourDoneAt: isoDateTimeSchema.optional(),
  /**
   * Write an encrypted backup when the app locks after changes: to a file chosen on this device
   * (browsers that allow it), or as a download.
   */
  autoBackup: z.enum(['file', 'download']).optional(),
  /** The dashboard's widgets, in order. Unset until the dashboard is first customised. */
  dashboard: dashboardLayoutSchema.optional(),
  /**
   * Optional AI helper for shopping lists. Off unless configured. The key is stored only in
   * this encrypted record (and therefore in encrypted backups).
   */
  ai: z
    .object({
      provider: z.literal('anthropic'),
      apiKey: z.string().trim().min(1).max(500),
      model: z.string().trim().min(1).max(100),
    })
    .optional(),
  ...timestampsShape,
});
export type Settings = z.infer<typeof settingsSchema>;

export function createDefaultSettings(now: string): Settings {
  return {
    id: SETTINGS_ID,
    massUnit: 'lb',
    foodMassUnit: 'g',
    weekStartsOn: 1,
    autoLockMinutes: 5,
    createdAt: now,
    updatedAt: now,
  };
}
