import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InspectionItemMasterRoutingModule } from './inspection-item-master-routing.module';
import { InspectionItemMasterComponent } from './inspection-item-master.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [
    InspectionItemMasterComponent,
    // InspectionItemMasterFormComponent,
  ],
  imports: [CommonModule, InspectionItemMasterRoutingModule, SharedModule],
})
export class InspectionItemMasterModule {}
