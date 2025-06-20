import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FuelEntryComponent } from './fuel-entry.component';

const routes: Routes = [{ path: '', component: FuelEntryComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FuelEntryRoutingModule {}
