import { Biomarker } from '../../domain/labs/biomarker.model';
import { CreateBiomarkerInput } from '../../domain/labs/biomarker.types';
import { createId } from '../../utils/id';
import { nowIsoString } from '../../utils/time';
import {
  DatabaseClient,
  getDatabaseClient,
  TABLES
} from '../database';

export interface BiomarkerRepository {
  create(input: CreateBiomarkerInput): Promise<Biomarker>;

  getByLab(labId: string): Promise<Biomarker[]>;

  delete(id: string): Promise<void>;
}

export class SQLiteBiomarkerRepository implements BiomarkerRepository {
  constructor(
    private readonly dbProvider: () => Promise<DatabaseClient> = getDatabaseClient
  ) {}

  async create(input: CreateBiomarkerInput): Promise<Biomarker> {
    const record: Biomarker = {
      id: createId(),
      createdAt: nowIsoString(),
      ...input
    };
    const db = await this.dbProvider();
    await db.insert(TABLES.biomarkers, record);
    return record;
  }

  async getByLab(labId: string): Promise<Biomarker[]> {
    const db = await this.dbProvider();
    return db.find<Biomarker>(TABLES.biomarkers, {
      where: [{ field: 'labId', operator: '=', value: labId }],
      orderBy: [{ field: 'createdAt', direction: 'asc' }]
    });
  }

  async delete(id: string): Promise<void> {
    const db = await this.dbProvider();
    await db.delete(TABLES.biomarkers, id);
  }
}
