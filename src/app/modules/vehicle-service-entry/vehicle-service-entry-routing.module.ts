import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { VehicleServiceEntryComponent } from './vehicle-service-entry.component';
import { ServiceCalendarComponent } from './service-calendar/service-calendar.component';

const routes: Routes = [
  { path: '', component: VehicleServiceEntryComponent },
  { path: 'service-calendar', component: ServiceCalendarComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class VehicleServiceEntryRoutingModule {}
