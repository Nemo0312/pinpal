import { InjectableRepository } from '../../storage/repositories/injectableRepo';
import { CreateInjectableInput } from './injectable.types';
import { Injectable } from './injectable.model';

export class InjectableService {
  constructor(private repo: InjectableRepository) {}

  async createInjectable(input: CreateInjectableInput): Promise<Injectable> {
    if (!input.name.trim()) {
      throw new Error('Injectable name is required');
    }

    if (input.concentrationValue <= 0) {
      throw new Error('Concentration must be greater than zero');
    }

    return this.repo.create(input);
  }

  async listInjectables(): Promise<Injectable[]> {
    return this.repo.getAll();
  }

  async getInjectable(id: string): Promise<Injectable | null> {
    return this.repo.getById(id);
  }

  async updateInjectable(
    id: string,
    updates: Partial<CreateInjectableInput>
  ): Promise<Injectable> {
    return this.repo.update(id, updates);
  }

  async deleteInjectable(id: string): Promise<void> {
    return this.repo.delete(id);
  }
}

