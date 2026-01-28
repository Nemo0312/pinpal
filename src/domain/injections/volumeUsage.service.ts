import { VolumeUsageRepository } from '../../storage/repositories/volumeUsageRepo';
import { VolumeUsageSummary } from './volumeUsage.model';

export class VolumeUsageService {
  constructor(private repo: VolumeUsageRepository) {}

  async getUsage(
    injectableId: string
  ): Promise<VolumeUsageSummary | null> {
    return this.repo.getByInjectable(injectableId);
  }

  async addVolume(
    injectableId: string,
    volumeMl: number
  ): Promise<VolumeUsageSummary> {
    if (volumeMl <= 0) {
      throw new Error('Volume must be greater than zero');
    }

    const current = await this.repo.getByInjectable(injectableId);

    const newTotal = (current?.totalVolumeMl ?? 0) + volumeMl;

    return this.repo.upsert(injectableId, newTotal);
  }

  async recompute(
    injectableId: string
  ): Promise<VolumeUsageSummary> {
    return this.repo.recompute(injectableId);
  }
}

