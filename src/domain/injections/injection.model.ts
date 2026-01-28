export interface InjectionLog {
  id: string;              // UUID

  injectableId: string;    // FK → injectables.id
  scheduleId?: string;     // FK → schedules.id (nullable)

  timestamp: string;       // ISO datetime (actual injection time)

  doseValue: number;
  doseUnit: string;

  volumeMl: number;

  notes?: string;

  createdAt: string;       // ISO datetime
}

