import { ChangeDetectorRef, Component } from '@angular/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { DomSanitizer } from '@angular/platform-browser';
// import { MY_FORMATS } from 'src/app/components/ui-kit/datepicker/datepicker-ym-picker/datepicker-ym-picker.component';
import { ReportsService } from '../report.service';
import { ReportService } from 'src/app/shared/services/report.service';
import * as moment from 'moment';
import { ChildActivationStart } from '@angular/router';
import { CompanyMasterService } from '../../company-master/company-master.service';
import { firstValueFrom } from 'rxjs';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { Timestamp } from '@angular/fire/firestore';
import { DocumentService } from '../../document/document.service';
import { DocumentReportService } from 'src/app/shared/services/document-report.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import {BackendService} from 'src/app/shared/services/backend.service';
import * as XLSX from 'xlsx';
import { Location } from '@angular/common';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-document-expiration-report',
  templateUrl: './document-expiration-report.component.html',
  styleUrls: ['./document-expiration-report.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DocumentExpirationReportComponent {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1)
  minDate: any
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
  documentDetails: any = [];
  keyInsights: any = [];
  selectedDate: any;
  documentRenewalData: any;
  documentType: any = [];
  markAsFav: boolean = false;
  reportForm: FormGroup
  reportData1: any;

  constructor(
    public reportService: ReportsService,
    public reportNewService: ReportsService,
    public sharedReportService: ReportService,
    public cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
    private documentMasterService: DocumentMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private vehicleTypeMasterService: VehicleTypeMasterService,
    private documentService: DocumentService,
    private documentReportService: DocumentReportService,
    public validationServices: ValidationService,
    public toasterServices: ToasterService,
    private backendService: BackendService,
    private location: Location,
    private fb: FormBuilder
  ) {
    const currentDate = new Date();
    const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 90);
    const startDateISO = startDate.toISOString().split('T')[0];
    const endDateISO = endDate.toISOString().split('T')[0];
    console.log('Start Date:', startDateISO);
    console.log('End Date:', endDateISO);
    this.startDate = startDate;
    this.endDate = endDate;
    this.minDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1); // Start of the current month
    const reportData = this.documentReportService.getDocumentExpiryReportData(
      startDate,
      endDate
    );
    
    const rows = reportData.documentDetails;
    this.reportForm = this.fb.group({
      selectedDate: [
        {
          startDate: moment(startDate).format('DD/MM/YYYY'),
          endDate: moment(endDate).format('DD/MM/YYYY'),
        },
      ],
      markAsFav: [this.reportService.markAsFav],
    }); 
  }
  
  goBack() {
    this.location.back();
  }

  async ngOnInit() {
    try {
      await this.documentReportService.Initialize();
  
      const reportId = this.reportService.reportId;
      if (!reportId) return;
  
      // 🔴 Fetch fresh report data
      const reportData = await this.reportService.getSingleReport(reportId);
  
      if (reportData) {
        this.reportService['specificLoggedingUser'] =
          reportData.specificLoggedingUser || [];
  
        const userId = this.reportService.loggedingUserId;
  
        this.reportService.markAsFav =
          reportData.specificLoggedingUser?.includes(userId) ?? false;
  
        this.reportForm.patchValue({
          markAsFav: this.reportService.markAsFav
        });
      }
    } catch (e) {
      console.error('Error loading report favourite state', e);
    }
  }
  
  

  
  exportAsPDF() {
    this.validationServices.showLoader = true
    console.log('generate pdf', this.startDate, this.endDate);
    this.generatePDF();

  }
  generateReport(){
    const reportData = this.documentReportService.getDocumentExpiryReportData(this.startDate, this.endDate);
    console.log('reportData', reportData);
    const company = this.sharedReportService?.companyDetails[0];
    const obj: any = {
      header: 'Document Expiration Analysis',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'document-expiry',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
      preparedBy: localStorage.getItem('loginUserName') != "undefined" ? localStorage.getItem('loginUserName') : '',
    };
    obj['data'] = reportData;
    console.log('obj', obj);
    obj.markAsFav = this.reportService.markAsFav;
    this.reportData=obj;
  }

  generatePDF() {
    const reportData = this.documentReportService.getDocumentExpiryReportData(this.startDate, this.endDate);
    console.log('reportData', reportData);
    const company = this.sharedReportService?.companyDetails[0];
    const obj: any = {
      header: 'Document Expiration Analysis',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'document-expiry',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
      preparedBy: localStorage.getItem('loginUserName') != "undefined" ? localStorage.getItem('loginUserName') : '',
    };
    obj['data'] = reportData;
    console.log('obj', obj);
    obj.markAsFav = this.reportService.markAsFav;

    // console.log(
    //   '          labels: data.data.breakdown.map((activity) => activity.category),',
    //   obj.data.breakdown.map((activity: any) => activity.category)
    // );

    this.sharedReportService.exportAsPDF(obj).subscribe({
      next: data => {
        const dataArray: any = Object.values(data.data);
        try {
          console.log('data', dataArray);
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
