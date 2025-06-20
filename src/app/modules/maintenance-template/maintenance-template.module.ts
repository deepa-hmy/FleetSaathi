import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MaintenanceTemplateRoutingModule } from './maintenance-template-routing.module';
import { MaintenanceTemplateComponent } from './maintenance-template.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { MaintenanceFormComponent } from './maintenance-form/maintenance-form.component';

@NgModule({
  declarations: [MaintenanceTemplateComponent, MaintenanceFormComponent],
  imports: [CommonModule, MaintenanceTemplateRoutingModule, SharedModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MaintenanceTemplateModule {}
