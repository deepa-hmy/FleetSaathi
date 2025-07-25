import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryComponent } from './inventory.component';
import { StockInwardEntryComponent } from './stock-inward-entry/stock-inward-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InventoryRoutingModule } from './inventory-routing.module';
// import { AddEditPartsComponent } from './add-edit-parts/add-edit-parts.component';
import { StockInwardEntryService } from './inventory.service';

@NgModule({
  declarations: [
    InventoryComponent,
    StockInwardEntryComponent,
    // AddEditPartsComponent,
  ],
  imports: [CommonModule, SharedModule, InventoryRoutingModule],
  providers: [StockInwardEntryService],
})
export class InventoryModule {}
