import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Timestamp } from '@angular/fire/firestore';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import * as moment from 'moment';
import { firstValueFrom } from 'rxjs';
// import { MY_FORMATS } from 'src/app/components/ui-kit/datepicker/datepicker-ym-picker/datepicker-ym-picker.component';
import { ReportsService } from '../report.service';
import { ReportService } from 'src/app/shared/services/report.service';
import { DomSanitizer } from '@angular/platform-browser';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { DocumentService } from '../../document/document.service';
import { DocumentReportService } from 'src/app/shared/services/document-report.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { Location } from '@angular/common';
import { FormBuilder, FormGroup } from '@angular/forms';
@Component({
  selector: 'app-renewal-frequency-analysis-report',
  templateUrl: './renewal-frequency-analysis-report.component.html',
  styleUrls: ['./renewal-frequency-analysis-report.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})

export class RenewalFrequencyAnalysisReportComponent {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  pdfBlobUrl: any;
  companyDetails: any;
  reportData: any;
  documentScheduleData: any;
  documentMasterData: any;
  vehicleMasterData: any;
  vehicleTypeMaster: any;
  vehicleMakes: any;
  vehicleModels: any;
  summary: any = [];
  documentDetailsByDocumentType: any = [];
  documentDetailsByDocumentName: any = [];
  keyInsights: any = [];
  selectedDate: any;
  documentRenewalData: any;
  documentType: any = [];
  markAsFav: boolean = false;
  reportForm: FormGroup

 
  

  constructor(
    public reportNewService: ReportsService,
    public sharedReportService: ReportService,
    public cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
    private documentMasterService: DocumentMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private vehicleTypeMasterService: VehicleTypeMasterService,
    private documentService: DocumentService,
    public validationServices: ValidationService,
    public toasterServices: ToasterService,
    private documentReportService: DocumentReportService,
    private backendService: BackendService,
    public reportService: ReportsService,
    private location: Location
  ) {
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

      this.documentReportService.Initialize();
      // const [documentSchedule,documentMaster,vehicleMaster,documentRenewal,documentType] =
      //   await Promise.all([        
      //     firstValueFrom(this.documentService.getAllDocumentSchedules('')),        
      //     firstValueFrom(this.documentMasterService.getAllDocumentMaster()),
      //     firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster()), 
      //     firstValueFrom(this.reportNewService.getdocumentRenewalDataAsPerDateRange(this.startDate,this.endDate)), 
      //      firstValueFrom(this.documentMasterService.getAllDocumentTypes()),       

      //   ]);
      // this.vehicleMasterData=vehicleMaster;
      // this.documentScheduleData = documentSchedule;
      // this.documentMasterData=documentMaster;
      // this.documentRenewalData=documentRenewal;
      // this.documentType=documentType;

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  exportAsPDF() {
    this.validationServices.showLoader = true
    console.log('generate pdf', this.startDate, this.endDate);
    this.generatePDF();

  }


  async generateReport(){    
    const reportData = await this.documentReportService.getDocumentRenewalFrequencyAnlysisReportData(this.startDate, this.endDate);
    console.log('reportData', reportData);
    const company = this.sharedReportService?.companyDetails[0];
    const obj: any = {
      header: 'Renewal Frequency Analysis',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'renewal-frequency-analysis',
      duration: {
        startDate: moment(this.startDate).format('DD/MM/YYYY'),
        endDate: moment(this.endDate).format('DD/MM/YYYY'),
      },
      preparedBy: localStorage.getItem('loginUserName'),
    };
    obj['data'] = reportData;
    this.reportData=obj;
  }

  async generatePDF() {
    const reportData = await this.documentReportService.getDocumentRenewalFrequencyAnlysisReportData(this.startDate, this.endDate);
    console.log('reportData', reportData);
    const company = this.sharedReportService?.companyDetails[0];
    const obj: any = {
      header: 'Renewal Frequency Analysis',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'renewal-frequency-analysis',
      duration: {
        startDate: moment(this.startDate).format('DD/MM/YYYY'),
        endDate: moment(this.endDate).format('DD/MM/YYYY'),
      },
      preparedBy: localStorage.getItem('loginUserName'),
    };
    obj['data'] = reportData;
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
          // const scale = 1.2;
          // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          // this.pdfBlobUrl =
          //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          window.open(url, '_blank');
          const a = document.createElement('a');
          a.href = url;
          this.cdRef.detectChanges();
          this.validationServices.showLoader = false
        } catch (error) {
          console.error('Error generating PDF:', error);
          this.validationServices.showLoader = false
          this.toasterServices.error('Error generating pdf...');
        }
      },
    });
  }
async toggleFavourite() {
    const userId = this.reportService.loggedingUserId;
    const report = this.reportService.currentReport;
  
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
  
    const success = await this.reportService['updateReport'](
      report.id,
      report,        // 🔥 FULL OBJECT ONLY
      'favorite'
    );
  
    if (success) {
      // 🔁 sync UI everywhere
      this.reportService.markAsFav = report.markAsFav;
      this.markAsFav = report.markAsFav;
  
      this.reportForm.patchValue(
        { markAsFav: report.markAsFav },
        { emitEvent: false }
      );
  
      // 🔄 refresh list
      await this.reportService.getTableDataForAllReports();
      await this.reportService.triggerOnInit();
    }
  }
  onEndDateChange(event: any, type: any) {
    if (event.value !== null) {
      this.endDate = moment(event.value).toDate();
      console.log(this.endDate)
    }
  }

  onStartDateChange(event: any, type: any) {
    if (event.value != null) {
      this.startDate = moment(event.value).toDate();

    }

  }


  ngOnDestroy() {
    this.backendService.hideHeader = true;
  }

}
