import { TripStatus } from "src/app/modules/trip/trip-schedule/trip-schedule.component";
import { FrequencyType } from "./notification-master";
import { Timestamp } from "@angular/fire/firestore";

export interface TripSchedule {
  remarks: any;
  reason:any;
  endReason: any;
  pauseReason:any;
  endTime: any;
  startTime: any;
  totalTripExpense: any;
  expectedEarning: any;
  id: string;
  tripId: string,
  title: string,
  // selectedVehicle: string;
  driverId: string,
  startDate: Date | Timestamp,
  endDate: Date | Timestamp | any ,
  // startTime: Date,
  // endTime: Date,
  notes: string,
  vehicleId: any,
  status: TripStatus,
  expenseFieldDetails: ExpenseFields[];
  cargoDetails: CargoDataModel[];
  passengerDetails: PassengerDataModel[];
  scheduleInformation: ScheduleInformation;
  routeDetails: RouteInfo;
  fixedExpense: fixedExpense;
  odometerReading:number;
  tripStartOdometerReading:number;
  tripEndOdometerReading:number;
  tripType:string;
  tripPlannedId:string;
  isTripStart:boolean;
  pauseDate: Date | Timestamp | any;
  pauseTime: any;
  resumeDate: Date | Timestamp | any ;
  resumeTime:any;
  fuelEntryId:any;
  // ---optional for ref---
  accessCode?:number|null;
  accessCodeId?:any;
  deviceId:any;
  // -------
  isGeneratedAccessCode:boolean;}

export interface CargoDataModel {
  consignorName: string,
  consignorContactNo: string,
  consigneeName: string,
  consigneeContactNo: string,
  cargoDescription: string,
  weight: number,
  cargoPickUpLocation: string,
  cargoDropOffLocation: string,
  cargoCharges: number;
}

export interface PassengerDataModel {
  passenegerName: string,
  pickUpLocation: string,
  dropOffLocation: string,
  charges: number,
  contactNo: string;
  emailId: string;
}

export interface RouteInfo {
  origin: LatitudeLongtitudeLiteral | undefined;
  destination: LatitudeLongtitudeLiteral | undefined;
  stops: LatitudeLongtitudeLiteral[];
  distance: number;
  duration: number;
}

export interface ExpenseFields {
  label: string;
  value: number;
}

export interface ScheduleInformation {
  frequencyType: FrequencyType;
  dayFrequency: string[];
  dateFrequency: string[];
  monthlyFrequency: string[];
  preTipReminder: boolean;
  arrivalReminder: boolean;
}

export interface fixedExpense {
  fuelCost: number,
  tollCharge: number,
  driverSalary: number,
}
export interface LatitudeLongtitudeLiteral {
  index: number;
  latitude: any;
  longitude: any;
  placeName: any;
}

export interface GroupTripData{
	tripId: string;
	status: TripStatus;
	start: string;
	end: string;
  driverId: string;
  vehicleId:string;
}