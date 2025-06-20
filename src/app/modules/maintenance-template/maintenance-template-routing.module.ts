import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MaintenanceTemplateComponent } from './maintenance-template.component';

const routes: Routes = [{ path: '', component: MaintenanceTemplateComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MaintenanceTemplateRoutingModule {}
