import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { VehicleRegisterComponent } from './vehicle-register.component';

const routes: Routes = [{ path: '', component: VehicleRegisterComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class VehicleRegisterRoutingModule {}
