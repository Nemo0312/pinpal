import { Lab } from '../../domain/labs/lab.model';
import { CreateLabInput } from '../../domain/labs/lab.types';
import { createId } from '../../utils/id';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

export interface LabRepository {
  create(input: CreateLabInput): Promise<Lab>;

  getById(id: string): Promise<Lab | null>;

  getAll(): Promise<Lab[]>;

  delete(id: string): Promise<void>;
}

export class SQLiteLabRepository implements LabRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async create(input: CreateLabInput): Promise<Lab> {
    const record: Lab = {
      id: createId(),
      createdAt: nowIsoString(),
      ...input
    };
    const db = await this.dbProvider();
    await db.insert(TABLES.labs, record);
    return record;
  }

  async getById(id: string): Promise<Lab | null> {
    const db = await this.dbProvider();
    return db.getById<Lab>(TABLES.labs, id);
  }

  async getAll(): Promise<Lab[]> {
    const db = await this.dbProvider();
    return db.find<Lab>(TABLES.labs, {
      orderBy: [{ field: 'labDate', direction: 'desc' }]
    });
  }

  async delete(id: string): Promise<void> {
    const db = await this.dbProvider();
    await db.delete(TABLES.labs, id);
  }
}
