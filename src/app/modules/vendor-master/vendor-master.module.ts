import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { VendorMasterRoutingModule } from './vendor-master-routing.module';
import { VendorMasterComponent } from './vendor-master.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { VendorMasterFormComponent } from './vendor-master-form/vendor-master-form.component';

@NgModule({
  declarations: [VendorMasterComponent, VendorMasterFormComponent],
  imports: [CommonModule, VendorMasterRoutingModule, SharedModule],
})
export class VendorMasterModule {}
