import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InspectionItemMasterComponent } from './inspection-item-master.component';

const routes: Routes = [{ path: '', component: InspectionItemMasterComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InspectionItemMasterRoutingModule {}
