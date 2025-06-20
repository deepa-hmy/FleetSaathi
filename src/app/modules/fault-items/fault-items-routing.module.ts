import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FaultItemsComponent } from './fault-items.component';

const routes: Routes = [{ path: '', component: FaultItemsComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FaultItemsRoutingModule { }
