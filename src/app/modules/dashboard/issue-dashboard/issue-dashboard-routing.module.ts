import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IssueDashboardComponent } from './issue-dashboard.component';

const routes: Routes = [{ path: '', component: IssueDashboardComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class IssueDashboardRoutingModule {}
