import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MaintenanceVehicleTrackerRoutingModule } from './maintenance-vehicle-tracker-routing.module';
import { MaintenanceVehicleTrackerComponent } from './maintenance-vehicle-tracker.component';
import { VehicleOutComponent } from './vehicle-out/vehicle-out.component';
import { VehicleOutFormComponent } from './vehicle-out/vehicle-out-form/vehicle-out-form.component';
import { VehicleInComponent } from './vehicle-in/vehicle-in.component';
import { VehicleInFormComponent } from './vehicle-in/vehicle-in-formm/vehicle-in-formm.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { MaintenanceVehicleTrackerFormComponent } from './maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
import { InServiceComponent } from './in-service/in-service.component';
import { NgxMatDatetimePickerModule, NgxMatNativeDateModule,NGX_MAT_DATE_FORMATS } from '@angular-material-components/datetime-picker';
// import { MatMomentDatetimeModule } from "@mat-datetimepicker/moment";
import { MatDatepickerModule } from "@angular/material/datepicker";




@NgModule({
  declarations: [
    MaintenanceVehicleTrackerComponent,
    VehicleOutComponent,
    VehicleOutFormComponent,
    VehicleInComponent,
    VehicleInFormComponent,
    MaintenanceVehicleTrackerFormComponent,
    InServiceComponent,
  ],
  imports: [
    CommonModule,
    MaintenanceVehicleTrackerRoutingModule,
    SharedModule,
    NgxMatTimepickerModule,
    NgxMatDatetimePickerModule,
    NgxMatTimepickerModule,
    NgxMatNativeDateModule,
  ]
  
})
export class MaintenanceVehicleTrackerModule { }
