import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { FuelDashboardRoutingModule } from './fuel-dashboard-routing.module';
@NgModule({
  imports: [CommonModule, SharedModule, FuelDashboardRoutingModule],
})
export class FuelDashboardModule {}
