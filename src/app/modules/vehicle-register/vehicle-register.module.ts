import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { VehicleRegisterRoutingModule } from './vehicle-register-routing.module';
import { VehicleRegisterComponent } from './vehicle-register.component';
import { VehicleFormComponent } from './vehicle-form/vehicle-form.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [VehicleRegisterComponent, VehicleFormComponent],
  imports: [CommonModule, VehicleRegisterRoutingModule, SharedModule],
  providers: [],
})
export class VehicleRegisterModule {}
