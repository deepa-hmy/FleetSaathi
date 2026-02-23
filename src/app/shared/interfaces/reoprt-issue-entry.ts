import { Timestamp } from '@angular/fire/firestore';

export interface ReportIssueEntry {
  isSample: boolean;
  isSampleMode: String;
  id:string,
  refId: string;
  refDate: Timestamp | Date;
  selectedVehicle: string;
  issueType: string;
  issueDescription: string;
  priorityLevel: string;
  faultStatus: string;
  dateReported: Timestamp | Date;
  reportedBy: string;
  beforeFix: string;
  afterFix: string;
}
