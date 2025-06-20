import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ServiceItemMasterRoutingModule } from './service-item-master-routing.module';
import { ServiceItemMasterComponent } from './service-item-master.component';
import { ServiceItemMasterFormComponent } from './service-item-master-form/service-item-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [ServiceItemMasterComponent, ServiceItemMasterFormComponent],
  imports: [CommonModule, ServiceItemMasterRoutingModule, SharedModule],
})
export class ServiceItemMasterModule {}
