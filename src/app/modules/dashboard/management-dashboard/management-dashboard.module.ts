import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { ManagementDashboardRoutingModule } from './management-dashboard-routing.module';

@NgModule({
  imports: [CommonModule, SharedModule, ManagementDashboardRoutingModule],
})
export class ManagementDashboardModule {}
