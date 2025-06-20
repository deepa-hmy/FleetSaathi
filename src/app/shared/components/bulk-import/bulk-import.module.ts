


import {  NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from 'src/app/shared/shared.module';
import { BulkImportComponent } from './bulk-import.component';
import { BulkImportRoutingModule } from './bulk-import-routing.module';

@NgModule({
  declarations: [BulkImportComponent],
  imports: [CommonModule,SharedModule,BulkImportRoutingModule], 
 
})



export class BulkImportModule {




 }

