import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TyreSizeComponent } from './tyre-size/tyre-size.component';
import { TyreEntryComponent } from './tyre-entry/tyre-entry.component';
import { TyreMountUnmountComponent } from './tyre-mount-unmount/tyre-mount-unmount.component';
import { TyreInventoryComponent } from './tyre-inventory/tyre-inventory.component';
import { TyreRotationSchedulerComponent } from './tyre-rotation-scheduler/tyre-rotation-scheduler.component';
import { TyreRotationComponent } from './tyre-rotation/tyre-rotation.component';
import { TyreInspectionComponent } from './tyre-inspection/tyre-inspection.component';
import { TyreSellComponent } from './tyre-sell/tyre-sell.component';
import { TyreScrapComponent } from './tyre-scrap/tyre-scrap.component';
import { TyreRetreadingComponent } from './tyre-retreading/tyre-retreading.component';
import { TyreMaintenanceComponent } from './tyre-maintenance/tyre-maintenance.component';
import { TyreSaleComponent } from './tyre-sale/tyre-sale.component';
import { TyreScrapSellComponent } from './tyre-scrap-sell/tyre-scrap-sell.component';
import { RFIDComponent } from './rfid/rfid.component';

const routes: Routes = [
  { path: 'tyre-size', component: TyreSizeComponent },
  { path: 'tyre-entry', component: TyreEntryComponent },
  { path: 'tyre-inventory', component: TyreInventoryComponent },
  { path: 'tyre-mount-unmount', component: TyreMountUnmountComponent },
  { path: 'tyre-rotation-scheduler', component: TyreRotationSchedulerComponent },
  { path: 'tyre-rotation', component: TyreRotationComponent },
  { path: 'tyre-retreading', component: TyreRetreadingComponent },
  { path: 'tyre-scrap', component: TyreScrapComponent },
  { path: 'tyre-sell', component: TyreSellComponent },
  { path: 'tyre-sale', component: TyreSaleComponent },
  { path: 'tyre-inspection', component: TyreInspectionComponent },
  { path: 'tyre-maintenance', component: TyreMaintenanceComponent },
  { path: 'tyre-scrap-sell', component: TyreScrapSellComponent  },
  { path: 'rfid-form', component: RFIDComponent  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TyreRoutingModule {}
