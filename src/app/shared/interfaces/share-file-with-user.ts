import { Timestamp } from '@angular/fire/firestore';

export interface ShareFileWithUser {
  fileUploadId: string;
  sharedBy: string | undefined;
  sharedWithUserIds: any[];
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}