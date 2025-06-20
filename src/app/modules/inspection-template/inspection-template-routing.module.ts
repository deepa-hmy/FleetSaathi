import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InspectionTemplateComponent } from './inspection-template.component';

const routes: Routes = [{ path: '', component: InspectionTemplateComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InspectionTemplateRoutingModule {}
