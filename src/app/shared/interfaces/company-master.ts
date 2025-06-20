import { Timestamp } from '@angular/fire/firestore';
// VMS DB Field Name	Data Type
// companyName  Text
// printingName Text
// companyLogo    Image File
// address  Text
// city     Text
// state    Text
// pincode  Number
// contactNumber1   Text
// contactNumber2   Text
// emailId1  Text
// emailId2  Text
// website   Text
// gstNumber    Text
// gstWEF    Text
// panNumber    Text
// tanNumber    Text
// professionalTaxNumber   Text
// cinNumber    Text
// providentFundNumber  Text
// esicNumber1  Text
// esicNumber2  Text

export interface CompanyMaster {
  companyName: string;
  printingName: string;
  companyLogo: string;
  address?: string;
  city: string;
  state: string;
  pincode: number;
  primaryContactNumber: string;
  alternateContactNumber?: string;
  registeredEmailId: string;
  alternateEmailId?: string;
  website?: string;
  gstNumber?: string;
  gstWEF?: Timestamp | Date;
  panNumber?: string;
  tanNumber?: string;
  professionalTaxNumber?: string;
  cinNumber?: string;
  providentFundNumber?: string;
  esicNumber1?: string;
  esicNumber2?: string;
}
