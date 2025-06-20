import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PetroCardRechargeComponent } from './petro-card-recharge.component';

const routes: Routes = [{ path: '', component: PetroCardRechargeComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PetroCardRechargeRoutingModule {}
