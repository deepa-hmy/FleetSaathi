import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { LabourJobMasterRoutingModule } from './labour-job-master-routing.module';
import { LabourJobMasterComponent } from './labour-job-master.component';
import { LabourJobMasterFormComponent } from './labour-job-master-form/labour-job-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [LabourJobMasterComponent, LabourJobMasterFormComponent],
  imports: [CommonModule, LabourJobMasterRoutingModule, SharedModule],
})
export class LabourJobMasterModule {}
