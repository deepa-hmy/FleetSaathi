import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MaterialModule } from './material/material.module';
import { WindowService } from './services/window.service';
import { ToasterService } from './services/toaster.service';
import { NgxEditorModule } from 'ngx-editor';
// import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
import { MatDialogRef } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from './components/confirmation-dialog/confirmation-dialog.component';
import { ImageCropperComponent } from './components/image-cropper/image-cropper.component';
import { ImageCropperModule } from 'ngx-image-cropper';
import { DateFormatPipe } from './pipe/date-format.pipe';
import { UtilityService } from './services/utility.service';
import { UploadService } from './services/upload.service';
import { TagsComponent } from './components/tags/tags.component';
// import { ReportListingPageComponent } from './components/report-listing-page/report-listing-page.component';
import { FlexModule } from '@angular/flex-layout';
import { NgxDaterangepickerMd } from 'ngx-daterangepicker-material';
// import { ScheduleReportComponent } from './components/schedule-report/schedule-report.component';
import { SelectDropDownModule } from 'ngx-select-dropdown';
import { ScheduleConfigurationComponent } from './components/schedule/schedule-configuration/schedule-configuration.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
// import { ReportShareComponent } from './components/report-share/report-share.component';
import { AddOptionComponent } from './components/add-option/add-option.component';
import { AddManageOptionComponent } from './components/add-manage-option/add-manage-option.component';
import { ReportShareComponent } from './components/report-share/report-share.component';
import { OdometerComponent } from './components/odometer/odometer.component';
import { VehicleCardComponent } from './components/vehicle-card/vehicle-card.component';
import { ShowMultipleAlertComponent } from './components/show-multiple-alert/show-multiple-alert.component';
import { MatChipsModule } from '@angular/material/chips';
import { ReportListingPageComponent } from './components/report-listing-page/report-listing-page.component';
import { ScheduleReportComponent } from './components/schedule-report/schedule-report.component';
import { TyreCardComponent } from './components/tyre-card/tyre-card.component';
import { CommonComponent } from './components/common/common.component';
import { ProgressBarComponent } from './components/progress-bar/progress-bar.component';
import { CityStateComponent } from './components/city-state/city-state.component';
import { DocumentDashboardComponent } from '../modules/dashboard/document-dashboard/document-dashboard.component';
import { AddEditPartsComponent } from '../modules/inventory/add-edit-parts/add-edit-parts.component';
import { AddEditPartsOutwardComponent } from '../modules/stock-outward/add-edit-parts/add-edit-parts.component';


// import { FileManagerComponent } from './components/file-manager/file-manager.component';

@NgModule({
  declarations: [
    ConfirmationDialogComponent,
    ImageCropperComponent,
    DateFormatPipe,
    AddOptionComponent,
    AddManageOptionComponent,
    ReportListingPageComponent,
    ScheduleReportComponent,
    ScheduleConfigurationComponent,
    ReportShareComponent,
    OdometerComponent,
    VehicleCardComponent,
    ShowMultipleAlertComponent,
    TyreCardComponent,
    CommonComponent,
    ProgressBarComponent,
    CityStateComponent,
    AddEditPartsComponent,
    AddEditPartsOutwardComponent
   ],
  imports: [CommonModule, MaterialModule, NgxEditorModule, ImageCropperModule, NgxMatTimepickerModule, MatChipsModule],
  exports: [
    MaterialModule,
    NgxEditorModule,
    ImageCropperComponent,
    DateFormatPipe,
    AddManageOptionComponent,
    ReportListingPageComponent,
    OdometerComponent,
    VehicleCardComponent,
    TyreCardComponent,
    ProgressBarComponent,
    CommonComponent,
    AddEditPartsComponent,
    AddEditPartsOutwardComponent
  ],
  providers: [
    DatePipe,
    ToasterService,
    WindowService,
    {
      provide: MatDialogRef,
      useValue: {},
    },
    UtilityService,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SharedModule { }
