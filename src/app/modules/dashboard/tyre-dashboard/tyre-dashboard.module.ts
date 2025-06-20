import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TyreDashboardRoutingModule } from './tyre-dashboard-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  imports: [
    CommonModule,
    SharedModule,
    TyreDashboardRoutingModule,
  ]
})
export class TyreDashboardModule { }
