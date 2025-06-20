import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AllReportsComponent } from './all-reports/all-reports.component';
import { MyReportsComponent } from './my-reports/my-reports.component';
import { FavoriteReportsComponent } from './favorite-reports/favorite-reports.component';
import { SharedReportsComponent } from './shared-reports/shared-reports.component';
import { ScheduledReportsComponent } from './scheduled-reports/scheduled-reports.component';
import { ModuleComponent } from './module/module.component';

const routes: Routes = [
  { path: 'all-reports', component: AllReportsComponent },
  { path: 'my-reports', component: MyReportsComponent },
  { path: 'favorite-reports', component: FavoriteReportsComponent },
  { path: 'shared-reports', component: SharedReportsComponent },
  { path: 'scheduled-reports', component: ScheduledReportsComponent },
  { path: 'report-module/:id', component: ModuleComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReportListRoutingModule { }
