import { Timestamp } from '@angular/fire/firestore';

export interface VehicleServiceEntry {
  isWorkOrder: boolean;
  workOrderNumber: number;
  issueDate: Timestamp | Date;
  remarks: string;
  selectedVehicle: string;
  vehicle?: string;
  serviceDate: Timestamp | Date;
  /** Due date from PM schedule when logging service from calendar — enables PM on-time %. */
  scheduleDueDate?: Timestamp | Date;
  refDate: Timestamp | Date;
  refId: string;
  odometerReading: number;
  serviceProvider: string;
  serviceProviderName?: string;
  contactName?: string;
  contactNumber?: string;
  jobInvoiceNumber?: string;
  partInvoiceNumber?: string;
  serviceList?: ItemList[];

}

export type ItemList = {
  id: string;
  desc: string;
  labour: number;
  labourDetails: any[];
  parts: number;
  partDetails: any[];
  total: number;
};
