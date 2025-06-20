import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationSettingsRoutingModule } from './notification-settings-routing.module';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { NotificationSettingsDashboardComponent } from './notification-settings-dashboard/notification-settings-dashboard.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { NotificationDetailPopupComponent } from './notification-detail-popup/notification-detail-popup.component';
import { NotificationSettingsEditComponent } from './notification-settings-edit/notification-settings-edit.component';
import { NotificationInfoPopupComponent } from './notification-info-popup/notification-info-popup.component';
import { NotificationCheckUsagePopupComponent } from './notification-check-usage-popup/notification-check-usage-popup.component';
import { NotificationAlertPreviewPaneComponent } from './notification-alert-preview-pane/notification-alert-preview-pane.component';
import { NotificationRecipientInfoComponent } from './notification-recipient-info/notification-recipient-info.component';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { NotificationContentInfoComponent } from './notification-content-info/notification-content-info.component';
import { NotificationAddEditWithUserRolesComponent } from './notification-add-edit-with-user-roles/notification-add-edit-with-user-roles.component';
import { QuillModule } from 'ngx-quill';
import { ScheduleConfigurationComponent } from 'src/app/shared/components/schedule/schedule-configuration/schedule-configuration.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';

@NgModule({
  declarations: [
    NotificationSettingsDashboardComponent,
    NotificationDetailPopupComponent,
    NotificationSettingsEditComponent,
    NotificationInfoPopupComponent,
    NotificationCheckUsagePopupComponent,
    NotificationAlertPreviewPaneComponent,
    NotificationRecipientInfoComponent,
    NotificationContentInfoComponent,
    NotificationAddEditWithUserRolesComponent,
  ],
  imports: [
    CommonModule,
    NotificationSettingsRoutingModule,
    SharedModule,
    QuillModule,
    SharedModule,
    NgxMatTimepickerModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
    NotificationService
  ],
})
export class NotificationSettingsModule { }
