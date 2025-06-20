import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ServiceDashboardComponent } from './service-dashboard.component';

const routes: Routes = [{ path: '', component: ServiceDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ServiceDashboardRoutingModule {}
