import { Injectable } from '../../domain/injectables/injectable.model';
import { CreateInjectableInput } from '../../domain/injectables/injectable.types';
import { createId } from '../../utils/id';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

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

export class SQLiteInjectableRepository implements InjectableRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async create(input: CreateInjectableInput): Promise<Injectable> {
    const db = await this.dbProvider();
    const now = nowIsoString();
    const record: Injectable = {
      id: createId(),
      createdAt: now,
      updatedAt: now,
      ...input
    };

    await db.insert(TABLES.injectables, record);
    return record;
  }

  async getById(id: string): Promise<Injectable | null> {
    const db = await this.dbProvider();
    return db.getById<Injectable>(TABLES.injectables, id);
  }

  async getAll(): Promise<Injectable[]> {
    const db = await this.dbProvider();
    return db.find<Injectable>(TABLES.injectables, {
      orderBy: [{ field: 'name', direction: 'asc' }]
    });
  }

  async update(
    id: string,
    updates: Partial<CreateInjectableInput>
  ): Promise<Injectable> {
    const db = await this.dbProvider();
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error(`Injectable ${id} not found`);
    }

    const next: Injectable = {
      ...existing,
      ...updates,
      updatedAt: nowIsoString()
    };

    const payload: Record<string, unknown> = {
      ...updates,
      updatedAt: next.updatedAt
    };

    await db.update(TABLES.injectables, id, payload);

    return next;
  }

  async delete(id: string): Promise<void> {
    const db = await this.dbProvider();
    await db.delete(TABLES.injectables, id);
  }
}
