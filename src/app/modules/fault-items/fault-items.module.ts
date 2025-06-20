import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FaultItemsRoutingModule } from './fault-items-routing.module';
import { FaultItemsComponent } from './fault-items.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { FaultItemsFormComponent } from './fault-items-form/fault-items-form.component';


@NgModule({
  declarations: [FaultItemsComponent, FaultItemsFormComponent],
  imports: [CommonModule, FaultItemsRoutingModule, SharedModule],
})
export class FaultItemsModule { }
