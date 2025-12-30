import { VolumeUsageSummary } from '../../domain/injections/volumeUsage.model';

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

