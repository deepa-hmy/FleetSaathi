import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TyreDashboardComponent } from './tyre-dashboard.component';

const routes: Routes = [{ path: '', component: TyreDashboardComponent }];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TyreDashboardRoutingModule { }
