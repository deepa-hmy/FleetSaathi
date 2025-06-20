import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { TripDashboardRoutingModule } from './trip-dashboard-routing.module';

@NgModule({
  imports: [CommonModule, SharedModule, TripDashboardRoutingModule],
})
export class TripDashboardModule {}
