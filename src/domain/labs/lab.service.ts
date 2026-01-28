import { LabRepository } from '../../storage/repositories/labRepo';
import { BiomarkerRepository } from '../../storage/repositories/biomarkerRepo';
import { CreateLabInput } from './lab.types';
import { CreateBiomarkerInput } from './biomarker.types';
import { Lab } from './lab.model';
import { Biomarker } from './biomarker.model';

export class LabService {
  constructor(
    private labRepo: LabRepository,
    private biomarkerRepo: BiomarkerRepository,
  ) {}

  async createLab(input: CreateLabInput): Promise<Lab> {
    if (!input.labName.trim()) {
      throw new Error('Lab name is required');
    }

    if (!input.labDate.trim()) {
      throw new Error('Lab date is required');
    }

    try {
      return await this.labRepo.create(input);
    } catch (error) {
      console.error('Failed to create lab:', error);
      throw new Error('Lab creation failed');
    }
  }

  async addBiomarker(input: CreateBiomarkerInput): Promise<Biomarker> {
    if (!input.labId) {
      throw new Error('Lab ID is required');
    }

    if (!input.name.trim()) {
      throw new Error('Biomarker name is required');
    }

    if (!input.unit.trim()) {
      throw new Error('Biomarker unit is required');
    }

    if (!Number.isFinite(input.value)) {
      throw new Error('Biomarker value must be a valid number');
    }

    if (
      input.refRangeMin !== undefined &&
      input.refRangeMax !== undefined &&
      input.refRangeMin > input.refRangeMax
    ) {
      throw new Error('Biomarker reference range is invalid');
    }

    try {
      return await this.biomarkerRepo.create(input);
    } catch (error) {
      console.error('Failed to add biomarker:', error);
      throw new Error('Biomarker creation failed');
    }
  }

  async getLabs(): Promise<Lab[]> {
    try {
      return await this.labRepo.getAll();
    } catch (error) {
      console.error('Failed to list labs:', error);
      throw new Error('Lab list failed');
    }
  }

  async getBiomarkersForLab(labId: string): Promise<Biomarker[]> {
    try {
      return await this.biomarkerRepo.getByLab(labId);
    } catch (error) {
      console.error('Failed to list biomarkers for lab:', error);
      throw new Error('Biomarker list failed');
    }
  }

  async deleteLab(id: string): Promise<void> {
    // Biomarkers should be cascade-deleted by repository implementation
    try {
      await this.labRepo.delete(id);
    } catch (error) {
      console.error('Failed to delete lab:', error);
      throw new Error('Lab deletion failed');
    }
  }
}
