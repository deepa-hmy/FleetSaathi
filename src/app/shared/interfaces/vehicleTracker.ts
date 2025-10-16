import { DocumentData, Timestamp } from "@angular/fire/firestore";

export interface VehicleTracker {
    odometerReading: any;
    refId: string,
    selectedVehicle: string
    assignedBy: string,
    assignedTo: string,
    contactPersons?: string,
    sentOdometerReading?: number,
    sentDriverId?: string,
    expReturnDate: Timestamp | Date,
    reason: string,
    remarks?: string,
    returnDriverId: any;
    receivedBy: string,
    inRefId: DocumentData,
    reuturnOdometerReading?: number,
    // sentDateTime: any
    sentTime: any
    sentDate: any
    // returnDateTime: Timestamp | Date,
    returnDate: Timestamp | Date,
    returnTime: any,

    id: string;
    isSample?: boolean,
    isSampleMode?: string,
    // status: string,
    // expReturnTime: string,
    // returnTime: string,
    // type: string,
    workStatus: string,
}

export interface VehicleOut {
    odometerReading: any;
    selectedVehicle: string,
    assignedTo: string,
    assignedBy: string,
    sentDate: any,
    sentTime: any,
    expReturnDate: Timestamp | Date,
    reason: string,
    remarks?: string,
    contactPersons?: string,
    inRefId: DocumentData,
    sentDriverId?: string,
    sentOdometerReading: number,
    refId: string,
    isSample?: boolean,
    isSampleMode?: string,
}

export interface VehicleIn {
    selectedVehicle: string,
    receivedBy: string,
    returnDate: any,
    returnTime: any,
    returnDriverId?: string,
    reuturnOdometerReading: number,
    workStatus: string,
    isSample?: boolean,
    isSampleMode?: string,
    refId: string,

    // assignedTo: string,
    // expReturnDate: Timestamp | Date,
    // reason: string,
    // remarks?: string,
    // contactPersons?: string,
    // inRefId: string,

}