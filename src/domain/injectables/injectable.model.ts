export interface Injectable {
  id: string; // UUID
  name: string;

  concentrationValue: number; // e.g. 200
  concentrationUnit: string;  // e.g. "mg/mL", "IU/mL"

  doseUnit: string;           // e.g. "mg", "IU", "units"
  notes?: string;

  createdAt: string;          // ISO datetime
  updatedAt: string;          // ISO datetime
}

