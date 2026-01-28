export interface VolumeUsageSummary {
  injectableId: string;   // PK, FK → injectables.id
  totalVolumeMl: number;
  lastUpdated: string;    // ISO datetime
}

