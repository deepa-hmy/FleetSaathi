import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { VehicleTypeMasterRoutingModule } from './vehicle-type-master-routing.module';
import { VehicleTypeMasterComponent } from './vehicle-type-master.component';
import { SharedModule } from '../../shared/shared.module';
import { VehicleTypeMasterFormComponent } from './vehicle-type-master-form/vehicle-type-master-form.component';
import { VehicleEmployeeListComponent } from './vehicle-employee-list/vehicle-employee-list.component';

@NgModule({
  declarations: [VehicleTypeMasterComponent, VehicleTypeMasterFormComponent, VehicleEmployeeListComponent],
  imports: [CommonModule, VehicleTypeMasterRoutingModule, SharedModule],
  providers: [],
})
export class VehicleTypeMasterModule {}
