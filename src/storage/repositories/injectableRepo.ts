import { Injectable } from '../../domain/injectables/injectable.model';
import { CreateInjectableInput } from '../../domain/injectables/injectable.types';

export interface InjectableRepository {
  create(input: CreateInjectableInput): Promise<Injectable>;

  getById(id: string): Promise<Injectable | null>;

  getAll(): Promise<Injectable[]>;

  update(
    id: string,
    updates: Partial<CreateInjectableInput>
  ): Promise<Injectable>;

  delete(id: string): Promise<void>;
}

