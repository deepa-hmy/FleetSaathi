import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PartMasterRoutingModule } from './part-master-routing.module';
import { PartMasterComponent } from './part-master.component';
import { PartMasterFormComponent } from './part-master-form/part-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [PartMasterComponent, PartMasterFormComponent],
  imports: [CommonModule, PartMasterRoutingModule, SharedModule],
})
export class PartMasterModule {}
