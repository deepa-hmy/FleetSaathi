import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportIssueEntryComponent } from './report-issue-entry.component';
import { ReportIssueEntryFormComponent } from './report-issue-entry-form/report-issue-entry-form.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { ReportIssueEntryRoutingModule } from './report-issue-entry-routing.module';
import { AddEditEntryComponent } from './add-edit-entry/add-edit-entry.component';

@NgModule({
  declarations: [
    ReportIssueEntryComponent,
    ReportIssueEntryFormComponent,
    AddEditEntryComponent,
  ],
  imports: [CommonModule, ReportIssueEntryRoutingModule, SharedModule],
})
export class ReportIssueEntryModule {}
