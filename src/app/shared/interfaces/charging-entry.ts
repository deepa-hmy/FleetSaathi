import { Timestamp } from '@angular/fire/firestore';

export interface ChargingStationEntry {
  vehicleNo: string;
  driverName: string;
  odometerReading: number;
  chargingStartDate: Timestamp | Date;
  chargingStartTime: string;
  chargingEndDate: Timestamp | Date;
  chargingEndTime: string;
  chargingDuration: number;
  totalEnergy: number;
  price: number;
  energyCost: number;
  paymentMode: string;
  receiptNumber: string;
  remarks: string;
}

export interface VehicleEntry {
  chargingStation: string;
  odometerReading: number;
  chargingStartDate: Timestamp | Date;
  chargingStartTime: string;
  chargingEndDate: Timestamp | Date;
  chargingEndTime: string;
  chargingDuration: number;
  totalEnergy: number;
  price: number;
  energyCost: number;
  paymentMode: string;
  receiptNumber: string;
  remarks: string;
}

export interface ChargingEntryMaster {
  referenceNumber: string;
  referenceDate: Timestamp | Date;
  odometerReading: number;
  vehicleValue?: string;
  vehicleNo?: string;
  driverValue?: string;
  driverName?: string;
  chargingStation?: string;
  vendorName?: string;
  chargingStartDate: Timestamp | Date;
  chargingStartTime: string;
  chargingEndDate: Timestamp | Date;
  chargingEndTime: string;
  chargingDuration: number;
  totalEnergy: number;
  price: number;
  energyCost: number;
  status: string;
  paymentMode: string;
  receiptNumber: string;
  remarks: string;
  itemList?: (ChargingStationEntry | VehicleEntry)[];
}
