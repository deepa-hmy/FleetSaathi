import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ServiceCategoryMasterRoutingModule } from './service-category-master-routing.module';
import { ServiceCategoryMasterComponent } from './service-category-master.component';
import { ServiceCategoryMasterFormComponent } from './service-category-master-form/service-category-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [
    ServiceCategoryMasterComponent,
    ServiceCategoryMasterFormComponent,
  ],
  imports: [CommonModule, ServiceCategoryMasterRoutingModule, SharedModule],
})
export class ServiceCategoryMasterModule {}
