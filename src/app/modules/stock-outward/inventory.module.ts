import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryComponent } from './inventory.component';
import { StockOutwardEntryComponent } from './stock-outward-entry/stock-outward-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InventoryRoutingModule } from './inventory-routing.module';
import { AddEditPartsComponent } from './add-edit-parts/add-edit-parts.component';
import { StockOutwardEntryService } from './inventory.service';

@NgModule({
  declarations: [
    InventoryComponent,
    StockOutwardEntryComponent,
    AddEditPartsComponent,
  ],
  imports: [CommonModule, SharedModule, InventoryRoutingModule],
  providers: [StockOutwardEntryService],
})
export class InventoryOutwardModule {}
