import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AssignFasttagRoutingModule } from './assign-fasttag-routing.module';
import { AssignFasttagComponent } from './assign-fasttag.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    AssignFasttagComponent
  ],
  imports: [
    CommonModule,
    AssignFasttagRoutingModule,
    SharedModule
  ]
})
export class AssignFasttagModule { }
