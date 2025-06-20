import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from 'src_old/app/shared/material/material.module';
import { VmsDropdownComponent } from './vms-dropdown/vms-dropdown.component';

const components = [VmsDropdownComponent];

@NgModule({
  declarations: components,
  imports: [CommonModule, MaterialModule],
  exports: components,
})
export class ComponentModule {}
