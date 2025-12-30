import { Biomarker } from '../../domain/labs/biomarker.model';
import { CreateBiomarkerInput } from '../../domain/labs/biomarker.types';

export interface BiomarkerRepository {
  create(input: CreateBiomarkerInput): Promise<Biomarker>;

  getByLab(labId: string): Promise<Biomarker[]>;

  delete(id: string): Promise<void>;
}

