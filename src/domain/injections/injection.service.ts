import { InjectionRepository } from '../../storage/repositories/injectionRepo';
import { CreateInjectionLogInput } from './injection.types';
import { InjectionLog } from './injection.model';

export class InjectionService {
  constructor(private repo: InjectionRepository) {}

  async logInjection(
    input: CreateInjectionLogInput
  ): Promise<InjectionLog> {
    if (!input.injectableId) {
      throw new Error('Injectable ID is required');
    }

    if (!input.timestamp) {
      throw new Error('Injection timestamp is required');
    }

    if (input.doseValue <= 0) {
      throw new Error('Dose value must be greater than zero');
    }

    if (input.volumeMl <= 0) {
      throw new Error('Volume must be greater than zero');
    }

    return this.repo.create(input);
  }

  async getInjection(id: string): Promise<InjectionLog | null> {
    return this.repo.getById(id);
  }

  async listInjectionsForInjectable(
    injectableId: string,
    from?: string,
    to?: string
  ): Promise<InjectionLog[]> {
    return this.repo.getByInjectable(injectableId, from, to);
  }

  async listAllInjections(
    from?: string,
    to?: string
  ): Promise<InjectionLog[]> {
    return this.repo.getAll(from, to);
  }
}

