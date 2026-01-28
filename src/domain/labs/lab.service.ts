import { LabRepository } from '../../storage/repositories/labRepo';
import { BiomarkerRepository } from '../../storage/repositories/biomarkerRepo';
import { CreateLabInput } from './lab.types';
import { CreateBiomarkerInput } from './biomarker.types';
import { Lab } from './lab.model';
import { Biomarker } from './biomarker.model';

export class LabService {
  constructor(
    private labRepo: LabRepository,
    private biomarkerRepo: BiomarkerRepository
  ) {}

  async createLab(input: CreateLabInput): Promise<Lab> {
    if (!input.labName.trim()) {
      throw new Error('Lab name is required');
    }

    if (!input.labDate) {
      throw new Error('Lab date is required');
    }

    return this.labRepo.create(input);
  }

  async addBiomarker(
    input: CreateBiomarkerInput
  ): Promise<Biomarker> {
    if (!input.labId) {
      throw new Error('Lab ID is required');
    }

    if (!input.name.trim()) {
      throw new Error('Biomarker name is required');
    }

    return this.biomarkerRepo.create(input);
  }

  async getLabs(): Promise<Lab[]> {
    return this.labRepo.getAll();
  }

  async getBiomarkersForLab(
    labId: string
  ): Promise<Biomarker[]> {
    return this.biomarkerRepo.getByLab(labId);
  }

  async deleteLab(id: string): Promise<void> {
    // Biomarkers should be cascade-deleted by repository implementation
    return this.labRepo.delete(id);
  }
}

