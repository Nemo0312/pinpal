import { LabRepository } from '../../storage/repositories/labRepo';
import { BiomarkerRepository } from '../../storage/repositories/biomarkerRepo';
import { StorageError, ValidationError } from '../errors';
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
      throw new ValidationError('Lab name is required');
    }

    if (!input.labDate.trim()) {
      throw new ValidationError('Lab date is required');
    }

    try {
      return await this.labRepo.create(input);
    } catch (error) {
      console.error('Failed to create lab:', error);
      throw new StorageError('Lab creation failed');
    }
  }

  async addBiomarker(input: CreateBiomarkerInput): Promise<Biomarker> {
    if (!input.labId) {
      throw new ValidationError('Lab ID is required');
    }

    if (!input.name.trim()) {
      throw new ValidationError('Biomarker name is required');
    }

    if (!input.unit.trim()) {
      throw new ValidationError('Biomarker unit is required');
    }

    if (!Number.isFinite(input.value)) {
      throw new ValidationError('Biomarker value must be a valid number');
    }

    if (
      input.refRangeMin !== undefined &&
      input.refRangeMax !== undefined &&
      input.refRangeMin > input.refRangeMax
    ) {
      throw new ValidationError('Biomarker reference range is invalid');
    }

    try {
      return await this.biomarkerRepo.create(input);
    } catch (error) {
      console.error('Failed to add biomarker:', error);
      throw new StorageError('Biomarker creation failed');
    }
  }

  async getLabs(): Promise<Lab[]> {
    try {
      return await this.labRepo.getAll();
    } catch (error) {
      console.error('Failed to list labs:', error);
      throw new StorageError('Lab list failed');
    }
  }

  async getBiomarkersForLab(labId: string): Promise<Biomarker[]> {
    try {
      return await this.biomarkerRepo.getByLab(labId);
    } catch (error) {
      console.error('Failed to list biomarkers for lab:', error);
      throw new StorageError('Biomarker list failed');
    }
  }

  async deleteLab(id: string): Promise<void> {
    // Biomarkers should be cascade-deleted by repository implementation
    try {
      await this.labRepo.delete(id);
    } catch (error) {
      console.error('Failed to delete lab:', error);
      throw new StorageError('Lab deletion failed');
    }
  }
}
