// VMS DB Field Name	Data Type
// numberPlate	Text
// make	Text
// model	Text
// yearOfManufacture	Numeric
// vehicleTypeMaster.id	Text
// color	Text
// engineNum	Text
// chasisNum	Text
// vin	Text
// numTyres	Numeric
// fastTagNum	Text
// vehicleStatus	Text
// vehicleImg	Image
// registrationNum	Text
// registrationDate	Date
// registrationEndDate	Date
// rtoAuth	Text
// distAtAcquistion	Numeric
// ownershiptType	Text
// ownerName	Text
// ownerContactNum	Numeric
// ownerAddr	Text
// insuranceProvider	Text
// policyNum	Text
// policyStartDate	Date
// policyEndDate	Date
// policyPremium	Numeric
// insuranceAgent	Text
// insuranceAgentNum	Numeric
// financeProvider	Text
// financeStartDate	Date
// financeEndDate	Date
// purchaseCost	Numeric
// financeCost	Numeric
// downPayment	Numeric
// interestRate	Numeric
// installmentsCount	Numeric
// installmentsAmt	Numeric
// installmentsDate	Date
// reminderSendTo	Array

import { Timestamp } from '@angular/fire/firestore';

// create interface according to above space separated data where first value is field name and second is data type
export interface VehicleMaster {
  VehicleCategory: string;
  id: string
  numberPlate: string;
  // description:string;
  makeListId: string;
  modelListId: string;
  make: string;
  model: string;
  yearOfManufacture: number;
  vehicleTypeMaster: string;
  color: string;
  engineNum: string;
  chasisNum: string;
  fastTagNum: string;
  status: string;
  vehicleImg: string;
  registrationNum: string;
  registrationDate: Timestamp | Date;
  registrationEndDate: Timestamp | Date;
  rtoAuth: string;
  distAtAcquisition: number;
  ownershipType: string;
  ownerName: string;
  ownerContactNum: number;
  ownerAddr: string;
  insuranceProvider: string;
  policyNum: string;
  policyStartDate: Timestamp | Date;
  policyEndDate: Timestamp | Date;
  policyPremium: number;
  insuranceAgent: string;
  insuranceAgentNum: number;
  financeProvider: string;
  financeStartDate: Timestamp | Date;
  financeEndDate: Timestamp | Date;
  purchaseCost: number;
  financeCost: number;
  downPayment: number;
  interestRate: number;
  installmentCount: number;
  installmentAmt: number;
  installmentDate: Timestamp | Date;
  reminderSendTo?: Array<any>;
  makeId: string;
  modelId: string;
  location?: string;
  // locationId?: string
  vehicleStatus?: string;
  odometerReading: string;
}
