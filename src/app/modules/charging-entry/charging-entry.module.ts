import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/shared/shared.module';
import { ChargingEntryRoutingModule } from './charging-entry-routing.module';
import { ChargingEntryComponent } from './charging-entry.component';
import { ChargingEntryFormComponent } from './charging-entry-form/charging-entry-form.component';
import { AddEditEntryComponent } from './add-edit-entry/add-edit-entry.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';

@NgModule({
  declarations: [
    ChargingEntryComponent,
    ChargingEntryFormComponent,
    AddEditEntryComponent,
  ],
  imports: [CommonModule, SharedModule, ChargingEntryRoutingModule,NgxMatTimepickerModule],
})
export class ChargingEntryModule {}
