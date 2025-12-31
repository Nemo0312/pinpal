import { SettingsRepository } from '../../storage/repositories/settingsRepo';
import { UpdateSettingsInput } from './settings.types';
import { Settings } from './settings.model';

export class SettingsService {
  constructor(private repo: SettingsRepository) {}

  async getSettings(): Promise<Settings> {
    return this.repo.get();
  }

  async updateSettings(
    updates: UpdateSettingsInput
  ): Promise<Settings> {
    return this.repo.update(updates);
  }

  async initializeSettings(): Promise<Settings> {
    return this.repo.initialize();
  }
}

