import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxDaterangepickerMd } from 'ngx-daterangepicker-material';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { FullCalendarModule } from '@fullcalendar/angular';
import { SharedModule } from 'src/app/shared/shared.module';
import { DocumentRoutingModule } from './document-routing.module';
import { DocumentComponent } from './document.component';
import { DocumentRenewalFormComponent } from './document-renewal-form/document-renewal-form.component';
import { DocumentCalendarComponent } from './document-calendar/document-calendar.component';
import { DocumentFilemanagerComponent } from './document-filemanager/document-filemanager.component';

@NgModule({
  declarations: [
    DocumentComponent,
    DocumentRenewalFormComponent,
    DocumentCalendarComponent,
    DocumentFilemanagerComponent
  ],
  imports: [
    CommonModule,
    DocumentRoutingModule,
    SharedModule,
    FullCalendarModule,
    NgxDaterangepickerMd,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ]
})
export class DocumentModule { }
