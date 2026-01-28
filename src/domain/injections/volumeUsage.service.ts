import { VolumeUsageRepository } from '../../storage/repositories/volumeUsageRepo';
import { StorageError, ValidationError } from '../errors';
import { VolumeUsageSummary } from './volumeUsage.model';

export class VolumeUsageService {
  constructor(private repo: VolumeUsageRepository) {}

  async getUsage(injectableId: string): Promise<VolumeUsageSummary | null> {
    if (!injectableId) {
      throw new ValidationError('Injectable ID is required');
    }

    try {
      return await this.repo.getByInjectable(injectableId);
    } catch (error) {
      console.error('Failed to get volume usage:', error);
      throw new StorageError('Volume usage fetch failed');
    }
  }

  async addVolume(injectableId: string, volumeMl: number): Promise<VolumeUsageSummary> {
    if (!injectableId) {
      throw new ValidationError('Injectable ID is required');
    }

    if (volumeMl <= 0) {
      throw new ValidationError('Volume must be greater than zero');
    }

    try {
      const current = await this.repo.getByInjectable(injectableId);

      const newTotal = (current?.totalVolumeMl ?? 0) + volumeMl;

      return await this.repo.upsert(injectableId, newTotal);
    } catch (error) {
      console.error('Failed to add volume usage:', error);
      throw new StorageError('Volume usage update failed');
    }
  }

  async recompute(injectableId: string): Promise<VolumeUsageSummary> {
    if (!injectableId) {
      throw new ValidationError('Injectable ID is required');
    }

    try {
      return await this.repo.recompute(injectableId);
    } catch (error) {
      console.error('Failed to recompute volume usage:', error);
      throw new StorageError('Volume usage recompute failed');
    }
  }
}
