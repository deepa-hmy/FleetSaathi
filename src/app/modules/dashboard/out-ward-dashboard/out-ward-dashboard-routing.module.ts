import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OutWardDashboardComponent } from './out-ward-dashboard.component';

const routes: Routes = [{ path: '', component: OutWardDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OutWardDashboardRoutingModule { }
