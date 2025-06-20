import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InspectionScheuleComponent } from './inspection-schedule.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InspectionScheuleRoutingModule } from './inspection-schedule-routing.module';
import { InspectionFormComponent } from './inspection-schedule-form/inspection-form.component';

@NgModule({
  declarations: [InspectionScheuleComponent, InspectionFormComponent],
  imports: [CommonModule, SharedModule, InspectionScheuleRoutingModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class InspectionScheuleModule {}
