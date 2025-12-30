export interface Biomarker {
  id: string;        // UUID
  labId: string;     // FK → labs.id

  name: string;      // e.g. "Testosterone", "A1C"
  value: number;
  unit: string;      // e.g. "ng/dL", "%"

  refRangeMin?: number;
  refRangeMax?: number;

  createdAt: string; // ISO datetime
}

