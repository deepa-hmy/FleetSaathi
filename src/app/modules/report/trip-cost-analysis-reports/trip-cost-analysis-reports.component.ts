import { ChangeDetectorRef, Component } from '@angular/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { DomSanitizer } from '@angular/platform-browser';

import { Location } from '@angular/common';
import { ReportService } from 'src/app/shared/services/report.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { ReportsService } from '../report.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import * as moment from 'moment';
import { TripReportsService } from 'src/app/shared/services/trip-reports.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-trip-cost-analysis-reports',
  templateUrl: './trip-cost-analysis-reports.component.html',
  styleUrls: ['./trip-cost-analysis-reports.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TripCostAnalysisReportsComponent {

  currentDate = new Date();
  endDate: any ;
  startDate: any ;
  pdfBlobUrl: any;
  companyDetails: any;
  reportData: any; 
  selectedDate: any;
  markAsFav: boolean = false;
  reportForm: FormGroup;
  
  constructor(
    public reportNewService: ReportsService,
    public sharedReportService: ReportService,
    public cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer,  
    public validationServices: ValidationService,
    public toasterServices: ToasterService,
    private tripReportService:TripReportsService,
    private location: Location,
  ) {
    this.validationServices.showLoader = false;
    const currentDate = new Date();
    const endDate = new Date(currentDate);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 120);
    const startDateISO = startDate.toISOString().split('T')[0];
    const endDateISO = endDate.toISOString().split('T')[0];
    // console.log('Start Date:', startDateISO);
    // console.log('End Date:', endDateISO);
    this.startDate = startDate;
    this.endDate = endDate;

  }
  goBack(){
    this.location.back()
  }
  
  async ngOnInit() {
    try {
      this.validationServices.showLoader = false;
     await this.tripReportService.initialize();   

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  async toggleFavourite() {
    const userId = this.reportNewService.loggedingUserId;
    const report = this.reportNewService.currentReport;
  
    if (!report || !report.id) {
      this.toasterServices.error('Report not loaded');
      return;
    }
  
    // 🔐 GUARDED FIELDS (NEVER LOST AGAIN)
    report.reportModuleName ??= report.selectedModuleName;
    report.isCommonView ??= true;
    report.type ??= 'system';
  
    report.specificLoggedingUser = report.specificLoggedingUser || [];
  
    const index = report.specificLoggedingUser.indexOf(userId);
    if (index > -1) {
      report.specificLoggedingUser.splice(index, 1);
      report.markAsFav = false;
    } else {
      report.specificLoggedingUser.push(userId);
      report.markAsFav = true;
    }
  
    const success = await this.reportNewService['updateReport'](
      report.id,
      report,        // 🔥 FULL OBJECT ONLY
      'favorite'
    );
  
    if (success) {
      // 🔁 sync UI everywhere
      this.reportNewService.markAsFav = report.markAsFav;
      this.markAsFav = report.markAsFav;
  
      this.reportForm.patchValue(
        { markAsFav: report.markAsFav },
        { emitEvent: false }
      );
  
      // 🔄 refresh list
      await this.reportNewService['getTableDataForAllReports']();
      await this.reportNewService['triggerOnInit']();
    }
  }


  exportAsPDF(type:any) {
    this.validationServices.showLoader = true
    console.log('generate pdf', this.startDate, this.endDate);
    this.generatePDF(type);

  }

  async generatePDF(type:any) {
    const reportData = await this.tripReportService.getTripCostAnalysisReport(
      moment(this.startDate).toDate(),
      moment(this.endDate).toDate()
    );  
    console.log('reportData', reportData);
    if(!reportData){
      this.validationServices.showLoader=false;
      return 
    }
    const company = this.sharedReportService?.companyDetails[0];
    const obj: any = {
      header: 'Trip Cost Analysis Report',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'trip-cost-analysis',
      duration: {
        startDate: moment(this.startDate).format('DD/MM/YYYY'),
        endDate: moment(this.endDate).format('DD/MM/YYYY'),
      },
      preparedBy: localStorage.getItem('loginUserName'),
    };
    obj['data'] = reportData;
  if(type==="GeneratePDF"){
    // console.log('obj', obj);   
    this.sharedReportService.exportAsPDF(obj).subscribe({
      next: data => {
        const dataArray: any = Object.values(data.data);
        try {
          // console.log('data', dataArray);
          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], {
            type: 'application/pdf',
          });
          const url = window.URL.createObjectURL(blob);
          window.open(url, '_blank');
          const a = document.createElement('a');
          a.href = url;
          // const scale = 1.2;
          // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          // this.pdfBlobUrl =
          //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          this.cdRef.detectChanges();
          this.validationServices.showLoader = false
        } catch (error) {
          console.error('Error generating PDF:', error);
          this.validationServices.showLoader = false
          this.toasterServices.error('Error generating pdf...');
        }
      },
    });
  }else{

    this.reportData=obj;
    this.validationServices.showLoader=false;
   
  }
  }

  
  onEndDateChange(event: any, type: any) {
    if (event.value !== null) {
      this.endDate = moment(event.value).toDate();
     // console.log(this.endDate)
    }
  }

  onStartDateChange(event: any, type: any) {
    if (event.value != null) {
      this.startDate = moment(event.value).toDate();

    }

  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR"
    }).format(amount);
  }

  getTotalDistance() {
    return this.reportData?.data?.tripDetails.reduce((sum:any, t:any) => sum + t.distance, 0);
  }

  getTotalFuel() {
    return this.reportData?.data?.tripDetails.reduce((sum:any, t:any) => sum + t.fuelCost, 0);
  }

  getTotalToll() {
    return this.reportData?.data?.tripDetails.reduce((sum:any, t:any) => sum + t.tollCost, 0);
  }

  getTotalOtherExpenses() {
    return this.reportData?.data?.tripDetails.reduce((sum:any, t:any) => sum + t.otherExpenses, 0);
  }

  getTotalCost() {
    return this.reportData?.data?.tripDetails.reduce((sum:any, t:any) => sum + t.totalCost, 0);
  }

}
