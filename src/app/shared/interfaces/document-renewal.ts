import { Timestamp } from '@angular/fire/firestore';

export interface DocumentRenewal {
  vehicleId: string;
  vehicleNo: string;
  title: string;
  type: string;
  status: string;
  renewalFrequency: number;
  renewalPeriod: string; //in days 1 month - 30 days, 1 year - 365 days
  lastRenewal: Timestamp | Date;
  nextRenewal: Timestamp | Date;
  reminderFrequency: number;
  reminderPeriod: string; //in days 1 month - 30 days, 1 year - 365 days
  docUrl: string;
  createdAt?: Date;
  updatedAt?: Date;
}
