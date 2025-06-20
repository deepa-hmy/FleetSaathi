import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ChargingEntryComponent } from './charging-entry.component';

const routes: Routes = [{ path: '', component: ChargingEntryComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ChargingEntryRoutingModule {}
