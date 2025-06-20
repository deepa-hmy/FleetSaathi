import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IssueDashboardRoutingModule } from './issue-dashboard-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  imports: [CommonModule, SharedModule, IssueDashboardRoutingModule],
})
export class IssueDashboardModule {}
