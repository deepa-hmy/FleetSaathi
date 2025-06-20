import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InspectionScheuleComponent } from './inspection-schedule.component';

const routes: Routes = [{ path: '', component: InspectionScheuleComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InspectionScheuleRoutingModule {}
