import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TyreRoutingModule } from './tyre-routing.module';
import { TyreSizeComponent } from './tyre-size/tyre-size.component';
import { TyreEntryComponent } from './tyre-entry/tyre-entry.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { TyreSizeFormComponent } from './tyre-size/tyre-size-form/tyre-size-form.component';
import { TyreEntryFormComponent } from './tyre-entry/tyre-entry-form/tyre-entry-form.component';
import { TyreMountUnmountComponent } from './tyre-mount-unmount/tyre-mount-unmount.component';
import { TyreMountUnmountFormComponent } from './tyre-mount-unmount/tyre-mount-unmount-form/tyre-mount-unmount-form.component';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { TyreAxleConfigurationComponent } from './tyre-mount-unmount/tyre-axle-configuration/tyre-axle-configuration.component';
import { TyreInventoryComponent } from './tyre-inventory/tyre-inventory.component';
import { TyreRotationComponent } from './tyre-rotation/tyre-rotation.component';
import { TyreRotationFormComponent } from './tyre-rotation/tyre-rotation-form/tyre-rotation-form.component';
import { AxleConfigurationRotationComponent } from './tyre-rotation/axle-configuration-rotation/axle-configuration-rotation.component';
import { TyreRotationSchedulerComponent } from './tyre-rotation-scheduler/tyre-rotation-scheduler.component';
import { TyreRotationSchedulerFormComponent } from './tyre-rotation-scheduler/tyre-rotation-scheduler-form/tyre-rotation-scheduler-form.component';
import { TyreRetreadingComponent } from './tyre-retreading/tyre-retreading.component';
import { TyreRetreadingFormComponent } from './tyre-retreading/tyre-retreading-form/tyre-retreading-form.component';
import { TyreScrapComponent } from './tyre-scrap/tyre-scrap.component';
import { TyreScrapFormComponent } from './tyre-scrap/tyre-scrap-form/tyre-scrap-form.component';
import { TyreInspectionComponent } from './tyre-inspection/tyre-inspection.component';
import { TyreInspectionFormComponent } from './tyre-inspection/tyre-inspection-form/tyre-inspection-form.component';
import { TyreMaintenanceComponent } from './tyre-maintenance/tyre-maintenance.component';
import { TyreMaintenanceFormComponent } from './tyre-maintenance/tyre-maintenance-form/tyre-maintenance-form.component';
import { TyreSellComponent } from './tyre-sell/tyre-sell.component';
import { TyreSellFormComponent } from './tyre-sell/tyre-sell-form/tyre-sell-form.component';
import { TyreSaleComponent } from './tyre-sale/tyre-sale.component';
import { TyreSaleFormComponent } from './tyre-sale/tyre-sale-form/tyre-sale-form.component';
import { TyreScrapSellComponent } from './tyre-scrap-sell/tyre-scrap-sell.component';
import { CopyTyreDataComponent } from './copy-tyre-data/copy-tyre-data.component';
import { TyreRetreadingOutComponent } from './tyre-retreading/tyre-retreading-out/tyre-retreading-out.component';
import { TyreRetreadingOutFormComponent } from './tyre-retreading/tyre-retreading-out/tyre-retreading-out-form/tyre-retreading-out-form.component';
import { TyreRetreadingInComponent } from './tyre-retreading/tyre-retreading-in/tyre-retreading-in.component';
import { TyreRetreadingInFormComponent } from './tyre-retreading/tyre-retreading-in/tyre-retreading-in-form/tyre-retreading-in-form.component';
import { TyreRetreadingAllComponent } from './tyre-retreading/tyre-retreading-all/tyre-retreading-all.component';
import {  RFIDComponent } from './rfid/rfid.component';
import { RFIDFormComponent } from './rfid/rfid-form/rfid-form.component';

@NgModule({
  declarations: [
    TyreSizeComponent,
    TyreEntryComponent,
    TyreSizeFormComponent,
    TyreSizeFormComponent,
    TyreEntryFormComponent,
    TyreMountUnmountComponent,
    TyreMountUnmountFormComponent,
    TyreAxleConfigurationComponent,
    TyreInventoryComponent,
    TyreRotationComponent,
    TyreRotationFormComponent,
    AxleConfigurationRotationComponent,
    TyreRotationSchedulerComponent,
    TyreRotationSchedulerFormComponent,
    TyreRetreadingComponent,
    TyreRetreadingFormComponent,
    TyreScrapComponent,
    TyreScrapFormComponent,
    TyreSellComponent,
    TyreSellFormComponent,
    TyreInspectionComponent,
    TyreInspectionFormComponent,
    TyreMaintenanceComponent,
    TyreMaintenanceFormComponent,
    TyreSaleComponent,
    TyreSaleFormComponent,
    TyreScrapSellComponent,
    CopyTyreDataComponent,
    TyreRetreadingOutComponent,
    TyreRetreadingOutFormComponent,
    TyreRetreadingInComponent,
    TyreRetreadingInFormComponent,
    TyreRetreadingAllComponent,  
    RFIDComponent,
    RFIDFormComponent

  ],
  imports: [
    CommonModule,
    TyreRoutingModule,
    SharedModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
})
export class TyreModule { }
