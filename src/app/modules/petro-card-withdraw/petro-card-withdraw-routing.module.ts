import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PetroCardWithdrawComponent } from './petro-card-withdraw.component';

const routes: Routes = [{ path: '', component: PetroCardWithdrawComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PetroCardWithdrawRoutingModule { }
