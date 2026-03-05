import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VehicleServiceEntryRoutingModule } from './vehicle-service-entry-routing.module';
import { VehicleServiceEntryComponent } from './vehicle-service-entry.component';
import { VehicleServiceEntryFormComponent } from './vehicle-service-entry-form/vehicle-service-entry-form.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { ServiceIssuesDetailsComponent } from './service-issues-details/service-issues-details.component';
import { CommonModelComponent } from './common-model/common-model.component';
import { ServiceCalendarComponent } from './service-calendar/service-calendar.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { NgApexchartsModule } from "ng-apexcharts";
import { EditPartLabourComponent } from './edit-part-labour/edit-part-labour.component';

@NgModule({
  declarations: [
    VehicleServiceEntryComponent,
    VehicleServiceEntryFormComponent,
    ServiceIssuesDetailsComponent,
    CommonModelComponent,
    ServiceCalendarComponent,
    EditPartLabourComponent,
  ],
  imports: [CommonModule, VehicleServiceEntryRoutingModule, SharedModule,FullCalendarModule],
  // schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class VehicleServiceEntryModule {}
