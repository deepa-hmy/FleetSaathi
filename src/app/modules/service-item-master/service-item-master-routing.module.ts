import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ServiceItemMasterComponent } from './service-item-master.component';

const routes: Routes = [{ path: '', component: ServiceItemMasterComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ServiceItemMasterRoutingModule {}
