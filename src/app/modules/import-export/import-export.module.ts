import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImportExportComponent } from './import-export.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InspectionItemMasterRoutingModule } from '../inspection-item-master/inspection-item-master-routing.module';
// import { ImportExportComponent } from './import-export.component';



@NgModule({
  declarations: [
    ImportExportComponent
  ],
  imports: [
    CommonModule, InspectionItemMasterRoutingModule, SharedModule
  ]
})
export class ImportExportModule { }
