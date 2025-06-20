import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { VehicleTypeMasterComponent } from './vehicle-type-master.component';

const routes: Routes = [{ path: '', component: VehicleTypeMasterComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class VehicleTypeMasterRoutingModule {}
