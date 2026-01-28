import { SettingsRepository } from '../../storage/repositories/settingsRepo';
import { UpdateSettingsInput } from './settings.types';
import { Settings } from './settings.model';

export class SettingsService {
  constructor(private repo: SettingsRepository) {}

  async getSettings(): Promise<Settings> {
    try {
      return await this.repo.get();
    } catch (error) {
      console.error('Failed to get settings:', error);
      throw new Error('Settings fetch failed');
    }
  }

  async updateSettings(updates: UpdateSettingsInput): Promise<Settings> {
    try {
      return await this.repo.update(updates);
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw new Error('Settings update failed');
    }
  }

  async initializeSettings(): Promise<Settings> {
    try {
      return await this.repo.initialize();
    } catch (error) {
      console.error('Failed to initialize settings:', error);
      throw new Error('Settings initialization failed');
    }
  }
}
