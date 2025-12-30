export interface CreateInjectionLogInput {
  injectableId: string;
  scheduleId?: string;

  timestamp: string;

  doseValue: number;
  doseUnit: string;

  volumeMl: number;
  notes?: string;
}

