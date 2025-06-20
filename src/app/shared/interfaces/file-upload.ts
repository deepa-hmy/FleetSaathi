import { Timestamp } from '@angular/fire/firestore';

export interface FileUpload {
  module: string;
  page: string;
  documentId: string;
  vehicleId: string | null;
  name: string;
  displayName: string;
  type: string;
  label: string;
  url: string;
  size: number;
  tags: any[];
  uploadedDate: Timestamp | Date;
  uploadedBy: string | null;
}
