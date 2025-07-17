import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FuelStatementUploadListComponent } from './fuel-statement-upload-list.component';
import { FuelStatementUploadEntryComponent } from './fuel-statement-upload-entry/fuel-statement-upload-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { FuelEntryRoutingModule } from './fuel-statement-upload-routing.module';



@NgModule({
  declarations: [FuelStatementUploadListComponent,FuelStatementUploadEntryComponent],
  imports: [
    CommonModule,SharedModule,FuelEntryRoutingModule
  ]
})
export class FuelStatementUploadModule { }
