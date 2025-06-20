import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { OutWardDashboardRoutingModule } from './out-ward-dashboard-routing.module';
import { OutWardDashboardComponent } from './out-ward-dashboard.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  // declarations: [
  //   OutWardDashboardComponent
  // ],
  imports: [
    CommonModule,
    SharedModule,
    OutWardDashboardRoutingModule
  ]
})
export class OutWardDashboardModule { }
