import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FasttagRechargeComponent } from './fasttag-recharge.component';

const routes: Routes = [{ path: '', component: FasttagRechargeComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FasttagRechargeRoutingModule { }
