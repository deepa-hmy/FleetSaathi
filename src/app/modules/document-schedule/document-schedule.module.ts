import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { DocumentScheduleRoutingModule } from './document-schedule-routing.module';
import { DocumentScheduleComponent } from './document-schedule.component';
import { DocumentScheduleEntryFormComponent } from './document-schedule-entry-form/document-schedule-entry-form.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  declarations: [
    DocumentScheduleComponent,
    DocumentScheduleEntryFormComponent
  ],
  imports: [
    CommonModule,
    DocumentScheduleRoutingModule,
    SharedModule
  ],
  exports:[
    DocumentScheduleComponent
  ]
})
export class DocumentScheduleModule { }
