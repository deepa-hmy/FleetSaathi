import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { TripRoutingModule } from './trip-routing.module';
import { TripScheduleComponent } from './trip-schedule/trip-schedule.component';
import { TripScheduleFormComponent } from './trip-schedule/trip-schedule-form/trip-schedule-form.component';
import { GoogleMapsModule } from '@angular/google-maps';
import { DriverIncidentEntryComponent } from './driver-incident-entry/driver-incident-entry.component';
import { NgxMaskDirective, NgxMaskPipe, provideNgxMask } from 'ngx-mask';
import { TripCalendarViewComponent } from './trip-calendar-view/trip-calendar-view.component';
import { TripDetailListingComponent } from './trip-detail-listing/trip-detail-listing.component'
import { FullCalendarModule } from '@fullcalendar/angular';
import { VmsMapComponent } from './vms-map/vms-map.component';
import { AutoCompletePlaceComponent } from './auto-complete-place/auto-complete-place.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
import { NgxDaterangepickerMd } from 'ngx-daterangepicker-material';
import { AddPassengerFormComponent } from './trip-schedule/add-passenger-form/add-passenger-form.component';
import { AddCargoFormComponent } from './trip-schedule/add-cargo-form/add-cargo-form.component';
import { AddExpenseCategoryComponent } from './trip-schedule/add-expense-category/add-expense-category.component';
import { TripSelectionDialogComponent } from './trip-schedule/trip-selection-dialog/trip-selection-dialog.component';
import { EndTripDialogComponent } from './trip-schedule/end-trip-dialog/end-trip-dialog.component';
import { RouteSelectionDialogComponent } from './trip-schedule/route-selection-dialog/route-selection-dialog.component';
import { CancelTripDialogComponent } from './trip-schedule/cancel-trip-dialog/cancel-trip-dialog.component';
import { TripUpdateComponent } from './trip-update/trip-update.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import {MatChipsModule} from '@angular/material/chips';
import { FuelEntryModule } from '../fuel-entry/fuel-entry.module';

@NgModule({
  declarations: [
    TripScheduleComponent,
    TripScheduleFormComponent,
    DriverIncidentEntryComponent,
    TripCalendarViewComponent,
    TripDetailListingComponent,
    VmsMapComponent,
    AutoCompletePlaceComponent,
    AddPassengerFormComponent,
    AddCargoFormComponent,
    AddExpenseCategoryComponent,
    TripSelectionDialogComponent,
    EndTripDialogComponent,
    RouteSelectionDialogComponent,
    CancelTripDialogComponent,
    TripUpdateComponent
  ],
  imports: [
    NgxMaskDirective,
    NgxMaskPipe,
    CommonModule,
    TripRoutingModule,
    SharedModule,
    GoogleMapsModule,
    FullCalendarModule,
    NgxMatTimepickerModule,
    NgxDaterangepickerMd,
    MatDatepickerModule,
    MatFormFieldModule,
    MatChipsModule,
    FuelEntryModule,
  ],
  providers: [
    provideNgxMask(),
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
})
export class TripModule { }
