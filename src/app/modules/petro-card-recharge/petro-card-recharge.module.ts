import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetroCardRechargeRoutingModule } from './petro-card-recharge-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { PetroCardRechargeFormComponent } from './petro-card-recharge-form/petro-card-recharge-form.component';
import { PetroCardRechargeComponent } from './petro-card-recharge.component';

@NgModule({
  declarations: [PetroCardRechargeComponent, PetroCardRechargeFormComponent],
  imports: [CommonModule, SharedModule, PetroCardRechargeRoutingModule],
})
export class PetroCardRechargeModule {}
