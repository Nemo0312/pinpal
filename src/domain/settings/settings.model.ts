export interface Settings {
  id: number; // always = 1 (single-row table)

  notificationsEnabled: boolean;
  biometricLock: boolean;
  exportEncrypted: boolean;

  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

