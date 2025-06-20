import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { VehicleDashboardRoutingModule } from './vehicle-dashboard-routing.module';

@NgModule({
  imports: [CommonModule, SharedModule, VehicleDashboardRoutingModule],
})
export class VehicleDashboardModule {}
