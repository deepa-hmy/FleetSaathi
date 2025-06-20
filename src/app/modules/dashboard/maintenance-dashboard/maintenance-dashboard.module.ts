import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaintenanceDashboardRoutingModule } from './maintenance-dashboard-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  imports: [CommonModule, SharedModule, MaintenanceDashboardRoutingModule],
})
export class MaintenanceDashboardModule {}
