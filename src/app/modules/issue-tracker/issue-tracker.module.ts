import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IssueTrackerRoutingModule } from './issue-tracker-routing.module';
import { IssueTrackerComponent } from './issue-tracker.component';
import { IssueTrackerFormComponent } from './issue-tracker-form/issue-tracker-form.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { IssueStatusComponent } from './issue-status/issue-status.component';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';

@NgModule({
  declarations: [
    IssueTrackerComponent,
    IssueTrackerFormComponent,
    IssueStatusComponent,
  ],
  imports: [CommonModule, IssueTrackerRoutingModule, SharedModule,NgxMatTimepickerModule],
})
export class IssueTrackerModule {}
