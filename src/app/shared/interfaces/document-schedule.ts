import { Timestamp } from '@angular/fire/firestore';

export interface DocumentSchedule {
  isDriver: any;
  documentTitle?: any;
  typeValue?: any;
  receiptDate: string | number | Date;
  vehicleId: string;
  vehicleNo: string;
  docMasterId: string;
  title: string;
  type: string;
  status: string;
  docStatus: string;
  renewalFrequency: number;
  renewalPeriod: string; //in days 1 month - 30 days, 1 year - 365 days
  lastRenewed: Timestamp | Date;
  nextRenewal: Timestamp | Date;
  renewalCost?: number;
  createdAt?: Date;
  updatedAt?: Date;
  vehicleNumberPlate?: string;
}

export interface GroupDocumentData {
  // documentId: string;
  vehicleId: string;
  docMasterId: string;
  status: string;
  lastRenewed: string;
  nextRenewal: string;
}