import { Timestamp } from '@angular/fire/firestore';

export interface IssueTracker {
  selectedVehicle: string;
  issueDate: Timestamp | Date;
  estimatedStartDate: Timestamp | Date;
  estimatedCompleteDate: Timestamp | Date;
  contactPerson: string;
}
