import {  CUSTOM_ELEMENTS_SCHEMA,NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { VehicleUserAssociationComponent } from './vehicle-user-association.component';
import { RouterModule, Routes } from '@angular/router';



const routes: Routes = [{ path: '', component: VehicleUserAssociationComponent }];

@NgModule({
  declarations: [VehicleUserAssociationComponent],
  imports: [CommonModule,SharedModule,RouterModule.forChild(routes)],
  exports:[RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class VehicleUserAssociationModule { }
