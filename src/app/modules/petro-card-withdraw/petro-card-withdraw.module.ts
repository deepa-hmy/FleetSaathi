import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PetroCardWithdrawRoutingModule } from './petro-card-withdraw-routing.module';
import { PetroCardWithdrawComponent } from './petro-card-withdraw.component';
import { PetroCardWithdrawFormComponent } from './petro-card-withdraw-form/petro-card-withdraw-form.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    PetroCardWithdrawComponent,
    PetroCardWithdrawFormComponent
  ],
  imports: [
    CommonModule,
    PetroCardWithdrawRoutingModule,
    SharedModule
  ]
})
export class PetroCardWithdrawModule { }
