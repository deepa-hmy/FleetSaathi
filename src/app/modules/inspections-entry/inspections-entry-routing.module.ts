import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InspectionsEntryComponent } from './inspections-entry.component';

const routes: Routes = [{ path: '', component: InspectionsEntryComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InspectionsEntryRoutingModule {}
