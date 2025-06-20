import { Timestamp } from '@angular/fire/firestore';

export interface FuelStationEntry {
  vehicleNo: string;
  driverName: string;
  fuelType: string;
  fuelDate: Timestamp | Date;
  fuelTime: string;
  odometerReading: number;
  fuelQty: number;
  fuelRate: number;
  fuelAmount: number;
  paymentMode: string;
  receiptNumber: string;
  remarks: string;
}

export interface VehicleEntry {
  fuelStation: string;
  fuelDate: Timestamp | Date;
  fuelTime: string;
  odometerReading: number;
  fuelQty: number;
  fuelRate: number;
  fuelAmount: number;
  paymentMode: string;
  receiptNumber: string;
  remarks: string;
}

export interface FuelEntryMaster {
  vehicleNum?: any;
  status: any;
  referenceNumber: string;
  referenceDate: Timestamp | Date;
  odometerReading: number;
  fuelDate: Timestamp | Date;
  fuelTime: string;
  formType: string;
  fuelValue?: string;
  vendorName?: string;
  fuelTypeValue?: string;
  vehicleValue?: string;
  driverValue?: string;
  fuelType?: string;
  itemList?: (FuelStationEntry | VehicleEntry)[];
  receiptNumber?: string;
  remarks?: string;
}
