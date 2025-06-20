// VMS DB Field Name	Data Type
// fullName	Text
// mobile	Number
// email	Text
// role	TEXT
// dob	Date
// gender	Text
// description	Text
// image	Image File

import { Timestamp } from '@angular/fire/firestore';

export interface UserProfile {
  fullName: string;
  mobile: string;
  email: string;
  role: string;
  dob?: Timestamp | Date;
  gender?: string;
  description?: string;
  image?: string;
  status: boolean;
  empId : string;
  type : string;
}
