import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryComponent } from './inventory.component';
import { StockInwardEntryComponent } from './stock-inward-entry/stock-inward-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InventoryRoutingModule } from './inventory-routing.module';
// import { AddEditPartsComponent } from './add-edit-parts/add-edit-parts.component';
import { StockInwardEntryService } from './inventory.service';
import { PoEntryComponent } from './po-entry/po-entry.component';
import { PoListComponent } from './po-entry/po-list/po-list.component';
import { AddEditPoPartsComponent } from './po-entry/add-edit-po-parts/add-edit-po-parts.component';

@NgModule({
  declarations: [
    InventoryComponent,
    StockInwardEntryComponent,
    PoEntryComponent,
    PoListComponent,
    AddEditPoPartsComponent,
    
    // AddEditPartsComponent,
  ],
  imports: [CommonModule, SharedModule, InventoryRoutingModule],
  providers: [StockInwardEntryService],
})
export class InventoryModule {}
