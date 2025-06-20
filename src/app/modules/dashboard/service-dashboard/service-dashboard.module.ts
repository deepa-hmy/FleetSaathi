import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ServiceDashboardRoutingModule } from './service-dashboard-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  imports: [CommonModule, SharedModule, ServiceDashboardRoutingModule],
})
export class ServiceDashboardModule {}
