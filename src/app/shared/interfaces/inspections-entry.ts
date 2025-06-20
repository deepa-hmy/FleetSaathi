import { Timestamp } from '@angular/fire/firestore';

export interface InspectionsEntry {
  inspectorName: any;
  vehicleName: any;
  status: any;
  inspectionDate: Timestamp | Date;
  referenceNumber: any;
  odometerReading: number;
  vehicle: string;
  formType: string;
  inspector: string;
  // template: string;
  result: string;
  totalFaults: number;
  itemList: InspectionItemEntry[];
  // faultList: any[];
}

export interface InspectionItemEntry {
  category: string;
  item: string;
  status: string;
  comment: string;
  file: string;
}
