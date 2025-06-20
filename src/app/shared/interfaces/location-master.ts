// VMS DB Field Name	Data Type
// locationName  Text
import { Timestamp } from '@angular/fire/firestore';
// locationType  Text
// address  Text
// city     Text
// state    Text
// pincode  Number
// contactNumber1   Text
// contactNumber2   Text
// emailId1  Text
// emailId2  Text
// gstNumber    Text
// gstWEF    Text
export interface LocationMaster {
  locationId: any;
  id: string;
  locationName: string;
  locationType: string;
  status: string;
  address: string;
  city: string;
  state: string;
  pincode: number;
  primaryContactNumber: string;
  alternateContactNumber?: string;
  primaryEmailId: string;
  alternateEmailId?: string;
  gstNumber?: string;
  gstWEF?: Timestamp | Date;
}
