import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-notification-info-popup',
  templateUrl: './notification-info-popup.component.html',
  styleUrls: ['./notification-info-popup.component.scss']
})
export class NotificationInfoPopupComponent {
  constructor(
    public dialogRef: MatDialogRef<NotificationInfoPopupComponent>
    // ,@Inject(MAT_DIALOG_DATA) public data: NotificationMaster
  ) { }
    
  close() {
    this.dialogRef.close();
  }
}
