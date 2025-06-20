import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { InspectionTemplateRoutingModule } from './inspection-template-routing.module';
import { InspectionTemplateComponent } from './inspection-template.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InspectionFormComponent } from './inspection-template/inspection-form.component';

@NgModule({
  declarations: [InspectionTemplateComponent, InspectionFormComponent],
  imports: [CommonModule, InspectionTemplateRoutingModule, SharedModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class InspectionTemplateModule {}
