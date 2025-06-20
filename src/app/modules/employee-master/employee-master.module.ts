import {
  CUSTOM_ELEMENTS_SCHEMA,
  NO_ERRORS_SCHEMA,
  NgModule,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { EmployeeMasterRoutingModule } from './employee-master-routing.module';
import { EmployeeMasterComponent } from './employee-master.component';
import { EmployeeMasterFormComponent } from './employee-master-form/employee-master-form.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { EmployeeFormComponent } from './employee-form/employee-form.component';
import { DriverFormComponent } from './driver-form/driver-form.component';
import { EmployeeListComponent } from './employee-list/employee-list.component';
import { DriverListComponent } from './driver-list/driver-list.component';

@NgModule({
  declarations: [
    EmployeeMasterComponent,
    EmployeeMasterFormComponent,
    EmployeeFormComponent,
    DriverFormComponent,
    EmployeeListComponent,
    DriverListComponent,
  ],
  imports: [CommonModule, EmployeeMasterRoutingModule, SharedModule],
})
export class EmployeeMasterModule {}
