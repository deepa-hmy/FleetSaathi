import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { DocumentDashboardRoutingModule } from './document-dashboard-routing.module';
import { DocumentDashboardComponent } from './document-dashboard.component';
import { SharedModule } from 'src/app/shared/shared.module';


@NgModule({
  imports: [
    CommonModule,
    SharedModule,
    DocumentDashboardRoutingModule
  ]
})
export class DocumentDashboardModule { }
