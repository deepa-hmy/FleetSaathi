import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumentComponent } from './document.component';
import { DocumentCalendarComponent } from './document-calendar/document-calendar.component';
import { DocumentFilemanagerComponent } from './document-filemanager/document-filemanager.component';

const routes: Routes = [
  { path: '', component: DocumentComponent },
  { path: 'document-calendar', component: DocumentCalendarComponent },
  { path: 'document-filemanager', component: DocumentFilemanagerComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DocumentRoutingModule { }
