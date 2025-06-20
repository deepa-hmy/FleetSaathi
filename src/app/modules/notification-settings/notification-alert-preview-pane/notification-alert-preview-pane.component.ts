import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EditorChangeContent, EditorChangeSelection } from 'ngx-quill';
import Quill from 'quill';
import { Subscription } from 'rxjs';
import { CustomizerSettingsService } from 'src/app/components/customizer-settings/customizer-settings.service';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationContentViewModel, NotificationSettingViewModel, NotificationType } from 'src/app/shared/interfaces/notification-master';

@Component({
  selector: 'app-notification-alert-preview-pane',
  templateUrl: './notification-alert-preview-pane.component.html',
  styleUrls: ['./notification-alert-preview-pane.component.scss']
})
export class NotificationAlertPreviewPaneComponent implements OnInit {
  subscriptions: Array<Subscription> = [];
  notificationRecipientInfo: NotificationContentViewModel[] = [];
  blurred = false;
  focused = false;
  public notificationType = NotificationType;

  created(event: Quill) {}

  changedEditor(event: EditorChangeContent | EditorChangeSelection) {}

  focus($event: any) {
    this.focused = true;
    this.blurred = false;
  }

  blur($event: any) {
    this.focused = false;
    this.blurred = true;
  }

  constructor(
    private notificationService: NotificationService,
    public dialogRef: MatDialogRef<NotificationAlertPreviewPaneComponent>
    , @Inject(MAT_DIALOG_DATA) public data: NotificationSettingViewModel
    , public themeService: CustomizerSettingsService
  ) { }

  toggleRTLEnabledTheme() {
    this.themeService.toggleRTLEnabledTheme();
  }

  ngOnInit() {
    // this.subscriptions.push(this.notificationService.notificationContents$.subscribe((notification_preview_contents: NotificationContentViewModel[]) => {
    //   this.notificationRecipientInfo = notification_preview_contents;
    // }));
  }

  close() {
    this.dialogRef.close();
  }

  //#region Common Functions
  ngOnDestroy(): void {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach(subscription => {
        subscription.unsubscribe();
      })
    }
  }
  //#endregion
}
