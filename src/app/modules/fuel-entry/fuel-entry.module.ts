import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FuelEntryFormComponent } from './fuel-entry-form/fuel-entry-form.component';
import { FuelEntryRoutingModule } from './fuel-entry-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { AddEditEntryComponent } from '../fuel-entry/add-edit-entry/add-edit-entry.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';

@NgModule({
  declarations: [
    AddEditEntryComponent,
    FuelEntryFormComponent,
    FuelEntryFormComponent,
  ],
  imports: [CommonModule, SharedModule, FuelEntryRoutingModule,NgxMatTimepickerModule],
})
export class FuelEntryModule {}
