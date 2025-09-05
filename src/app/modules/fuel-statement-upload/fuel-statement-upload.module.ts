import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FuelStatementUploadListComponent } from './fuel-statement-upload-list.component';
import { FuelStatementUploadEntryComponent } from './fuel-statement-upload-entry/fuel-statement-upload-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { FuelEntryRoutingModule } from './fuel-statement-upload-routing.module';
import { FuelStatementVerifyEntryComponent } from './fuel-statement-verify-entry/fuel-statement-verify-entry.component';



@NgModule({
  declarations: [FuelStatementUploadListComponent,FuelStatementUploadEntryComponent,FuelStatementVerifyEntryComponent],
  imports: [
    CommonModule,SharedModule,FuelEntryRoutingModule
  ]
})
export class FuelStatementUploadModule { }
