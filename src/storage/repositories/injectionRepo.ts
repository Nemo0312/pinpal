import { InjectionLog } from '../../domain/injections/injection.model';
import { CreateInjectionLogInput } from '../../domain/injections/injection.types';

export interface InjectionRepository {
  create(input: CreateInjectionLogInput): Promise<InjectionLog>;

  getById(id: string): Promise<InjectionLog | null>;

  getByInjectable(
    injectableId: string,
    fromDatetime?: string,
    toDatetime?: string
  ): Promise<InjectionLog[]>;

  getAll(
    fromDatetime?: string,
    toDatetime?: string
  ): Promise<InjectionLog[]>;
}

