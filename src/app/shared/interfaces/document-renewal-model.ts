import { Timestamp } from '@angular/fire/firestore';

export interface DocumentRenewalModel {
  vehicleId: string;
  docMasterId: string;
  title: string;
  type: string;
  receiptNumber: string;
  receiptDate: Timestamp | Date;
  validityPeriodFromDate: Timestamp | Date;
  validityPeriodToDate: Timestamp | Date;
  renewalCost: number;
  otherCharges: number;
  document: string;
  purchaseReceipt: string;
  others: string;
  remarks: string;
  createdAt?: Date;
  updatedAt?: Date;
}