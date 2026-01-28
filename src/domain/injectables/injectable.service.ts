import { InjectableRepository } from '../../storage/repositories/injectableRepo';
import { StorageError, ValidationError } from '../errors';
import { CreateInjectableInput } from './injectable.types';
import { Injectable } from './injectable.model';

export class InjectableService {
  constructor(private repo: InjectableRepository) {}

  async createInjectable(input: CreateInjectableInput): Promise<Injectable> {
    if (!input.name.trim()) {
      throw new ValidationError('Injectable name is required');
    }

    if (input.concentrationValue <= 0) {
      throw new ValidationError('Concentration must be greater than zero');
    }

    if (!input.concentrationUnit.trim()) {
      throw new ValidationError('Concentration unit is required');
    }

    if (!input.doseUnit.trim()) {
      throw new ValidationError('Dose unit is required');
    }

    try {
      return await this.repo.create(input);
    } catch (error) {
      console.error('Failed to create injectable:', error);
      throw new StorageError('Injectable creation failed');
    }
  }

  async listInjectables(): Promise<Injectable[]> {
    try {
      return await this.repo.getAll();
    } catch (error) {
      console.error('Failed to list injectables:', error);
      throw new StorageError('Injectable list failed');
    }
  }

  async getInjectable(id: string): Promise<Injectable | null> {
    try {
      return await this.repo.getById(id);
    } catch (error) {
      console.error('Failed to get injectable:', error);
      throw new StorageError('Injectable fetch failed');
    }
  }

  async updateInjectable(id: string, updates: Partial<CreateInjectableInput>): Promise<Injectable> {
    if (updates.name !== undefined && !updates.name.trim()) {
      throw new ValidationError('Injectable name is required');
    }

    if (updates.concentrationValue !== undefined && updates.concentrationValue <= 0) {
      throw new ValidationError('Concentration must be greater than zero');
    }

    if (updates.concentrationUnit !== undefined && !updates.concentrationUnit.trim()) {
      throw new ValidationError('Concentration unit is required');
    }

    if (updates.doseUnit !== undefined && !updates.doseUnit.trim()) {
      throw new ValidationError('Dose unit is required');
    }

    try {
      return await this.repo.update(id, updates);
    } catch (error) {
      console.error('Failed to update injectable:', error);
      throw new StorageError('Injectable update failed');
    }
  }

  async deleteInjectable(id: string): Promise<void> {
    try {
      await this.repo.delete(id);
    } catch (error) {
      console.error('Failed to delete injectable:', error);
      throw new StorageError('Injectable deletion failed');
    }
  }
}
