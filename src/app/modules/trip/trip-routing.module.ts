import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TripScheduleComponent } from './trip-schedule/trip-schedule.component';
import { DriverIncidentEntryComponent } from './driver-incident-entry/driver-incident-entry.component';
import { TripCalendarViewComponent } from './trip-calendar-view/trip-calendar-view.component';

const routes: Routes = [
  { path: 'trip-schedule', component: TripScheduleComponent },
  { path: 'driver-incident', component: DriverIncidentEntryComponent},
  { path: 'trip-calendar', component: TripCalendarViewComponent}
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TripRoutingModule {}
