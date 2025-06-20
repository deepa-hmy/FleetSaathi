import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ReportIssueEntryComponent } from './report-issue-entry.component';

const routes: Routes = [{ path: '', component: ReportIssueEntryComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportIssueEntryRoutingModule {}
