export interface Lab {
  id: string;           // UUID

  labName: string;      // user-defined (e.g. "Quest Diagnostics")
  labDate: string;      // ISO date (YYYY-MM-DD)

  notes?: string;
  attachmentUri?: string; // local file reference (optional)

  createdAt: string;    // ISO datetime
}

