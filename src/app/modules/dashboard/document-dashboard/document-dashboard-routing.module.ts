import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumentDashboardComponent } from './document-dashboard.component';

const routes: Routes = [{ path: '', component: DocumentDashboardComponent }];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DocumentDashboardRoutingModule { }
