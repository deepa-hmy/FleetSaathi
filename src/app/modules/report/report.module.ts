import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaintenanceHistoryReportComponent } from './maintenance-history-report/maintenance-history-report.component';
import { MaintenanceSummaryReportComponent } from './maintenance-summary-report/maintenance-summary-report.component';
import { ReportRoutingModule } from './report-routing.module';
import { ReportComponent } from './report.component';
import { SharedModule } from '../../shared/shared.module';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { NgxDaterangepickerMd } from 'ngx-daterangepicker-material';
import { MaintenanceCostComponent } from './maintenance-cost/maintenance-cost.component';
import { DocumentExpirationReportComponent } from './document-expiration-report/document-expiration-report.component';
import { DocumentRenewalcostAnalysisReportComponent } from './document-renewalcost-analysis-report/document-renewalcost-analysis-report.component';
import { RenewalFrequencyAnalysisReportComponent } from './renewal-frequency-analysis-report/renewal-frequency-analysis-report.component';
import { TripReportsComponent } from './trip-reports/trip-reports.component';
import { TripCostAnalysisReportsComponent } from './trip-cost-analysis-reports/trip-cost-analysis-reports.component';
import { DynamicReportComponent } from './dynamic-report/dynamic-report.component';
import { MaintenanceCostAnalysisReportComponent } from './maintenance-cost-analysis-report/maintenance-cost-analysis-report.component'; 

@NgModule({
  declarations: [ReportComponent, MaintenanceHistoryReportComponent,
    MaintenanceSummaryReportComponent, MaintenanceCostComponent,MaintenanceCostAnalysisReportComponent,DocumentExpirationReportComponent,
    DocumentRenewalcostAnalysisReportComponent,RenewalFrequencyAnalysisReportComponent,  TripReportsComponent, TripCostAnalysisReportsComponent, DynamicReportComponent],

  imports: [
    CommonModule,
    ReportRoutingModule,
    SharedModule,
    FlexLayoutModule,
    MatTableModule,
    MatPaginatorModule,
    NgxDaterangepickerMd,
 

],
})
export class ReportModule { }