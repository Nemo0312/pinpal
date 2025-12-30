import { Lab } from '../../domain/labs/lab.model';
import { CreateLabInput } from '../../domain/labs/lab.types';

export interface LabRepository {
  create(input: CreateLabInput): Promise<Lab>;

  getById(id: string): Promise<Lab | null>;

  getAll(): Promise<Lab[]>;

  delete(id: string): Promise<void>;
}

