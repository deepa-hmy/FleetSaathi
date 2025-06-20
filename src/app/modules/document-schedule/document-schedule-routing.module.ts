import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumentScheduleComponent } from './document-schedule.component';

const routes: Routes = [{path:'', component: DocumentScheduleComponent}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DocumentScheduleRoutingModule { }
