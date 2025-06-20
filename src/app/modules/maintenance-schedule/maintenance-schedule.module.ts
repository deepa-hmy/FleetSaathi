import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaintenanceScheduleComponent } from './maintenance-schedule.component';
import { MaintenanceScheduleRoutingModule } from './maintenance-schedule-routing.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { MaintenanceScheduleFormComponent } from './maintenance-schedule-form/maintenance-schedule-form.component';
import { MaintenanceServiceFormComponent } from './maintenance-service-form/maintenance-service-form.component';

@NgModule({
  declarations: [
    MaintenanceScheduleComponent,
    MaintenanceScheduleFormComponent,
    MaintenanceServiceFormComponent,
  ],
  imports: [CommonModule, MaintenanceScheduleRoutingModule, SharedModule],
})
export class MaintenanceScheduleModule {}
