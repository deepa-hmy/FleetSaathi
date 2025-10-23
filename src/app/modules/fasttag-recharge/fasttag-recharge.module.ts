import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FasttagRechargeRoutingModule } from './fasttag-recharge-routing.module';
import { FasttagRechargeComponent } from './fasttag-recharge.component';
import { FasttagRechargeFormComponent } from './fasttag-recharge-form/fasttag-recharge-form.component';


@NgModule({
  declarations: [
    FasttagRechargeComponent,
    FasttagRechargeFormComponent
  ],
  imports: [
    CommonModule,
    FasttagRechargeRoutingModule
  ]
})
export class FasttagRechargeModule { }
