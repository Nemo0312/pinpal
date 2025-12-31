import { Settings } from '../../domain/settings/settings.model';
import { UpdateSettingsInput } from '../../domain/settings/settings.types';

export interface SettingsRepository {
  get(): Promise<Settings>;

  update(
    updates: UpdateSettingsInput
  ): Promise<Settings>;

  initialize(): Promise<Settings>;
}

