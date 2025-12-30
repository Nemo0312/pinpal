export interface CreateLabInput {
  labName: string;
  labDate: string;     // ISO date

  notes?: string;
  attachmentUri?: string;
}

