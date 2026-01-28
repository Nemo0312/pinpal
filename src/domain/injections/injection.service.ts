import { InjectionRepository } from '../../storage/repositories/injectionRepo';
import { StorageError, ValidationError } from '../errors';
import { CreateInjectionLogInput } from './injection.types';
import { InjectionLog } from './injection.model';

export class InjectionService {
  constructor(private repo: InjectionRepository) {}

  async logInjection(input: CreateInjectionLogInput): Promise<InjectionLog> {
    if (!input.injectableId) {
      throw new ValidationError('Injectable ID is required');
    }

    if (!input.timestamp) {
      throw new ValidationError('Injection timestamp is required');
    }

    if (!input.doseUnit.trim()) {
      throw new ValidationError('Dose unit is required');
    }

    if (input.doseValue <= 0) {
      throw new ValidationError('Dose value must be greater than zero');
    }

    if (input.volumeMl <= 0) {
      throw new ValidationError('Volume must be greater than zero');
    }

    try {
      return await this.repo.create(input);
    } catch (error) {
      console.error('Failed to log injection:', error);
      throw new StorageError('Injection logging failed');
    }
  }

  async getInjection(id: string): Promise<InjectionLog | null> {
    try {
      return await this.repo.getById(id);
    } catch (error) {
      console.error('Failed to get injection:', error);
      throw new StorageError('Injection fetch failed');
    }
  }

  async listInjectionsForInjectable(
    injectableId: string,
    from?: string,
    to?: string,
  ): Promise<InjectionLog[]> {
    try {
      return await this.repo.getByInjectable(injectableId, from, to);
    } catch (error) {
      console.error('Failed to list injections for injectable:', error);
      throw new StorageError('Injection list failed');
    }
  }

  async listAllInjections(from?: string, to?: string): Promise<InjectionLog[]> {
    try {
      return await this.repo.getAll(from, to);
    } catch (error) {
      console.error('Failed to list all injections:', error);
      throw new StorageError('Injection list failed');
    }
  }
}
