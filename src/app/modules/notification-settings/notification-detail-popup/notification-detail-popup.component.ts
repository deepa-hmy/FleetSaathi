import { Component, Inject, ChangeDetectorRef } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DomSanitizer } from '@angular/platform-browser';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationHistoryViewModel, NotificationStatus } from 'src/app/shared/interfaces/notification-master';

@Component({
  selector: 'app-notification-detail-popup',
  templateUrl: './notification-detail-popup.component.html',
  styleUrls: ['./notification-detail-popup.component.scss']
})
export class NotificationDetailPopupComponent {
  row: NotificationHistoryViewModel;
  isRead: boolean = false;

  constructor(
    public dialogRef: MatDialogRef<NotificationDetailPopupComponent>,
    @Inject(MAT_DIALOG_DATA) public data: NotificationHistoryViewModel,
    private notificationService: NotificationService,
    private cd: ChangeDetectorRef,
    private sanitizer:DomSanitizer
  ) { }

  ngOnInit(): void {
    this.row = this.data;
    this.isRead = this.row.status === NotificationStatus.Read;
    this.cd.detectChanges(); // Manually trigger change detection if needed
    if (!this.isRead) {
      this.isRead = true;
      this.updateNotificationStatus(this.isRead);
    }
  }

  toggleReadStatus(event: any) {
    this.isRead = event.checked;
    this.updateNotificationStatus(this.isRead);
  }

  close() {
    this.dialogRef.close();
  }

  updateNotificationStatus(isRead: boolean) {
    this.row.status = isRead ? NotificationStatus.Read : NotificationStatus.New;
    this.notificationService.markAsReadUnread(this.row.id, this.row.status);
  }

  transform(msg:string){
    return this.sanitizer.bypassSecurityTrustHtml(msg);
  }
}
