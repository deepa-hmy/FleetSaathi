import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ServiceCategoryMasterComponent } from './service-category-master.component';

const routes: Routes = [
  { path: '', component: ServiceCategoryMasterComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ServiceCategoryMasterRoutingModule {}
