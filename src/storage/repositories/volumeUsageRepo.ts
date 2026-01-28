import { InjectionLog } from '../../domain/injections/injection.model';
import { VolumeUsageSummary } from '../../domain/injections/volumeUsage.model';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

export interface VolumeUsageRepository {
  getByInjectable(
    injectableId: string
  ): Promise<VolumeUsageSummary | null>;

  upsert(
    injectableId: string,
    totalVolumeMl: number
  ): Promise<VolumeUsageSummary>;

  recompute(
    injectableId: string
  ): Promise<VolumeUsageSummary>;
}

export class SQLiteVolumeUsageRepository implements VolumeUsageRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async getByInjectable(
    injectableId: string
  ): Promise<VolumeUsageSummary | null> {
    const db = await this.dbProvider();
    return db.getById<VolumeUsageSummary>(TABLES.volumeUsage, injectableId, 'injectableId');
  }

  async upsert(
    injectableId: string,
    totalVolumeMl: number
  ): Promise<VolumeUsageSummary> {
    const db = await this.dbProvider();
    const existing = await this.getByInjectable(injectableId);
    const summary: VolumeUsageSummary = {
      injectableId,
      totalVolumeMl,
      lastUpdated: nowIsoString()
    };

    if (existing) {
      await db.update(
        TABLES.volumeUsage,
        injectableId,
        { ...summary },
        'injectableId'
      );
    } else {
      await db.insert(TABLES.volumeUsage, summary, 'injectableId');
    }

    return summary;
  }

  async recompute(injectableId: string): Promise<VolumeUsageSummary> {
    const db = await this.dbProvider();
    const logs = await db.find<InjectionLog>(TABLES.injectionLogs, {
      where: [{ field: 'injectableId', operator: '=', value: injectableId }]
    });
    const totalVolumeMl = logs.reduce(
      (total, log) => total + (log.volumeMl ?? 0),
      0
    );
    return this.upsert(injectableId, totalVolumeMl);
  }
}
