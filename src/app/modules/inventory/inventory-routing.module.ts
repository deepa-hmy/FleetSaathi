import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InventoryComponent } from './inventory.component';
import { PoListComponent } from './po-entry/po-list/po-list.component';

const routes: Routes = [
  { path: '', component: InventoryComponent },
  { path: 'stock-inward-entry', component: InventoryComponent },
  { path: 'po-entry', component: PoListComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InventoryRoutingModule {}
