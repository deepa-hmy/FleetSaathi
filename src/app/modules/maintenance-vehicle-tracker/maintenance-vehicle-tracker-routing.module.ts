import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MaintenanceVehicleTrackerComponent } from './maintenance-vehicle-tracker.component';

const routes: Routes = [{ path: '', component: MaintenanceVehicleTrackerComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MaintenanceVehicleTrackerRoutingModule { }


