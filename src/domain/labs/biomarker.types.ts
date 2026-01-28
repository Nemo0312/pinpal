export interface CreateBiomarkerInput {
  labId: string;

  name: string;
  value: number;
  unit: string;

  refRangeMin?: number;
  refRangeMax?: number;
}

