// Writing dose logs. Logs are append-only: undo and corrections add entries.
import {
  injectionVolumeMl,
  localIsoDateTime,
  type DoseLog,
  type Item,
  type Quantity,
} from '@/domain';
import { appStore } from '@/store';

export interface LogDoseInput {
  item: Item;
  status: DoseLog['status'];
  dose: Quantity;
  takenAt?: Date;
  regimenId?: string | undefined;
  scheduledFor?: DoseLog['scheduledFor'];
  site?: string | undefined;
  notes?: string | undefined;
  correctsLogId?: string | undefined;
}

export async function logDose(input: LogDoseInput): Promise<DoseLog> {
  const volumeMl = input.status === 'taken' ? injectionVolumeMl(input.dose, input.item) : undefined;
  const site = input.site?.trim();
  const notes = input.notes?.trim();
  return appStore.getState().save('doseLogs', {
    id: crypto.randomUUID(),
    itemId: input.item.id,
    status: input.status,
    takenAt: localIsoDateTime(input.takenAt ?? new Date()),
    dose: input.dose,
    createdAt: new Date().toISOString(),
    ...(input.regimenId ? { regimenId: input.regimenId } : {}),
    ...(input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}),
    ...(volumeMl !== undefined ? { volumeMl } : {}),
    ...(site ? { site } : {}),
    ...(notes ? { notes } : {}),
    ...(input.correctsLogId ? { correctsLogId: input.correctsLogId } : {}),
  });
}

/** Cancels an entry by adding a voiding correction. */
export async function undoDoseLog(log: DoseLog): Promise<DoseLog> {
  return appStore.getState().save('doseLogs', {
    id: crypto.randomUUID(),
    itemId: log.itemId,
    status: log.status,
    takenAt: localIsoDateTime(new Date()),
    dose: log.dose,
    correctsLogId: log.id,
    voided: true,
    createdAt: new Date().toISOString(),
    ...(log.regimenId ? { regimenId: log.regimenId } : {}),
    ...(log.scheduledFor ? { scheduledFor: log.scheduledFor } : {}),
  });
}
