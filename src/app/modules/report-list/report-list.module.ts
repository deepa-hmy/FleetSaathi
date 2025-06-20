import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ReportListRoutingModule } from './report-list-routing.module';
import { AllReportsComponent } from './all-reports/all-reports.component';
import { MyReportsComponent } from './my-reports/my-reports.component';
import { FavoriteReportsComponent } from './favorite-reports/favorite-reports.component';
import { SharedReportsComponent } from './shared-reports/shared-reports.component';
import { ScheduledReportsComponent } from './scheduled-reports/scheduled-reports.component';
import { ModuleComponent } from './module/module.component';
import { SharedModule } from '../../shared/shared.module';


@NgModule({
  declarations: [
    AllReportsComponent,
    MyReportsComponent,
    FavoriteReportsComponent,
    SharedReportsComponent,
    ScheduledReportsComponent,
    ModuleComponent
  ],
  imports: [
    CommonModule,
    ReportListRoutingModule,
    SharedModule,
  ],
})
export class ReportListModule { }
