import { SettingsRepository } from '../../storage/repositories/settingsRepo';
import { StorageError } from '../errors';
import { UpdateSettingsInput } from './settings.types';
import { Settings } from './settings.model';

export class SettingsService {
  constructor(private repo: SettingsRepository) {}

  async getSettings(): Promise<Settings> {
    try {
      return await this.repo.get();
    } catch (error) {
      console.error('Failed to get settings:', error);
      throw new StorageError('Settings fetch failed');
    }
  }

  async updateSettings(updates: UpdateSettingsInput): Promise<Settings> {
    try {
      return await this.repo.update(updates);
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw new StorageError('Settings update failed');
    }
  }

  async initializeSettings(): Promise<Settings> {
    try {
      return await this.repo.initialize();
    } catch (error) {
      console.error('Failed to initialize settings:', error);
      throw new StorageError('Settings initialization failed');
    }
  }
}
