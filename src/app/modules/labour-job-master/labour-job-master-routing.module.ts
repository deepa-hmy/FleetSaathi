import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LabourJobMasterComponent } from './labour-job-master.component';

const routes: Routes = [{ path: '', component: LabourJobMasterComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class LabourJobMasterRoutingModule {}
