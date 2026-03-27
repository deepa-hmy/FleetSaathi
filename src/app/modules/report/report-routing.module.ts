import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ReportIssueEntryComponent } from '../report-issue-entry/report-issue-entry.component';
import { MaintenanceSummaryReportComponent } from './maintenance-summary-report/maintenance-summary-report.component';
import { MaintenanceHistoryReportComponent } from './maintenance-history-report/maintenance-history-report.component';
import { ReportComponent } from './report.component';
import { MaintenanceCostComponent } from './maintenance-cost/maintenance-cost.component';
import { MaintenanceCostAnalysisReportComponent } from './maintenance-cost-analysis-report/maintenance-cost-analysis-report.component';
import { DocumentExpirationReportComponent } from './document-expiration-report/document-expiration-report.component';
import { DocumentRenewalcostAnalysisReportComponent } from './document-renewalcost-analysis-report/document-renewalcost-analysis-report.component';
import { RenewalFrequencyAnalysisReportComponent } from './renewal-frequency-analysis-report/renewal-frequency-analysis-report.component';
import { TripCostAnalysisReportsComponent } from './trip-cost-analysis-reports/trip-cost-analysis-reports.component';
import { DynamicReportComponent } from './dynamic-report/dynamic-report.component';

const routes: Routes = [
  // { path: '', component: ReportIssueEntryComponent },
  { path: '', component: ReportComponent },
  { path:'document-expiration',component:DocumentExpirationReportComponent},
  { path:'document-renewal-cost-analysis',component:DocumentRenewalcostAnalysisReportComponent},
  { path: 'maintenance-cost', component: MaintenanceCostComponent },
  { path: 'maintenance-cost-analysis', component: MaintenanceCostAnalysisReportComponent },
  { path: 'maintenance-summary', component: MaintenanceSummaryReportComponent },
  { path: 'maintenance-history', component: MaintenanceHistoryReportComponent },
  { path: 'renewal-frequency-analysis-report', component: RenewalFrequencyAnalysisReportComponent },
  { path: 'trip-cost-analysis-report',component:TripCostAnalysisReportsComponent},
  { path: 'dynamic-report',component:DynamicReportComponent},
  
 
];

//const routes: Routes = [{ path: '', component: ReportComponent }];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportRoutingModule {}
