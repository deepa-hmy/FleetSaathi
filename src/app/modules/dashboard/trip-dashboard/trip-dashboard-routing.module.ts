import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TripDashboardComponent } from './trip-dashboard.component';

const routes: Routes = [{ path: '', component: TripDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TripDashboardRoutingModule {}
