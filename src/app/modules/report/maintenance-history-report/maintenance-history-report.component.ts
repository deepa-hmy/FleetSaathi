import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { ReportService } from 'src/app/shared/services/report.service';
import { ReportsService } from '../report.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
// import { ReportsService } from '../report.service';
import * as moment from 'moment';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import {Location} from '@angular/common';

@Component({
  selector: 'app-maintenance-history-report',
  templateUrl: './maintenance-history-report.component.html',
  styleUrls: ['./maintenance-history-report.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class MaintenanceHistoryReportComponent implements OnInit {
  @ViewChild('filterValue1') filterValue1: any;
  selectedVehicle: any;
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  categoryItems: any = [];
  categoryData: any = [];
  faultData: any = [];
  pdfBlobUrl: SafeResourceUrl;
  markAsFav: boolean = false;
  constructor(
    public reportNewService: ReportsService,
    public serviceItemMasterService: ServiceItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public reportService: ReportService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
    public validationServices: ValidationService,
    public toasterServices: ToasterService,
    private location: Location
  ) {
    // this.getVehicles();
    const endDate = new Date(
      this.currentDate.getTime() - 180 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
  }
  toggleFavourite() {
    this.markAsFav = !this.markAsFav;
  }
  async ngOnInit() {
    const [vehicles, itemMasterData, categoryMasterData, faultData] =
      await Promise.all([
        this.getVehicles(),
        firstValueFrom(this.serviceItemMasterService.getAllItemMasterForReports()),
        firstValueFrom(this.categoryMasterService.getAllCategoryMasterForReports()),
        firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntry()),
      ]);
    this.categoryItems = itemMasterData;
    this.categoryData = categoryMasterData;
    this.faultData = faultData;
  }
  goBack() {
    this.location.back();
  }
  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      this.vehicleRegisterService
        .getAllVehicleMaster()
        .subscribe((data2: any) => {
          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          this.vehicleList = data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return (
                vtm.id === vehicle.vehicleTypeMaster &&
                vtm.fuelType !== 'Electric'
              );
            });
          });
        });
    });
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      this.filterValue1.nativeElement.value = '';
    }
  }

  selectVehicle(vehicle: any) {
    this.selectedVehicle = vehicle;
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
  }

  exportAsPDF() {
    this.validationServices.showLoader = true
    console.log(
      'generate pdf',
      this.selectedVehicle,
      this.startDate,
      this.endDate
    );
    this.reportNewService
      .getVehicleIssueEntryData(
        this.selectedVehicle,
        this.startDate,
        this.endDate
      )
      .then(data => {
        console.log('data', data);
        this.printReport(data);
        this.validationServices.showLoader = false
      })
      .catch(error => {
        console.log('error', error);
        this.validationServices.showLoader = false
        this.toasterServices.error('Error generating pdf...');
      });
  }

  async printReport(element: any) {
    console.log('element', element);
    const columnArray = [
      {
        columnDef: 'date',
        header: 'Date',
      },
      {
        columnDef: 'servicePerformed',
        header: 'Service Performed',
      },
      {
        columnDef: 'category',
        header: 'Category',
      },
      {
        columnDef: 'serviceType',
        header: 'Service Type',
      },
      {
        columnDef: 'partReplaced',
        header: 'Part Replaced',
      },
      {
        columnDef: 'labourDesc',
        header: 'Labour Description',
      },
      {
        columnDef: 'labourHrs',
        header: 'Labour Hrs',
      },
      {
        columnDef: 'partCost',
        header: 'Part Cost',
      },
      {
        columnDef: 'labourCost',
        header: 'Labour Cost',
      },
      {
        columnDef: 'totalCost',
        header: 'Total Cost',
      },
    ];
    console.log("element", element);
    const serviceDataArray = await this.createServiceArray(element);
    const company = this.reportService?.companyDetails[0];
    console.log("company Data", company);
    console.log("this.vehicleList", this.vehicleList);
    const vehicle = await this.vehicleList.find(
      (x: any) => x.id === element[0]?.selectedVehicle
    );
    console.log("filter Vehicle Data", vehicle);

    const obj: any = {
      columns: columnArray,
      header: 'Fleet Maintenance History Report',
      layout: 'landscape',
      companyName: company?.companyName ?? '-',
      companyLogo: company?.companyLogo ?? '',
      vehicle: vehicle,
      tempalate: 'maintenance-history',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
    };
    obj['data'] = serviceDataArray;
    console.log('serviceDataArray', serviceDataArray, columnArray, obj);
    this.reportService.exportAsPDF(obj).subscribe({
      next: data => {
        const dataArray: any = Object.values(data.data);
        try {
          console.log('data', dataArray);
          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], {
            type: 'application/pdf',
          });
          const url = window.URL.createObjectURL(blob);
          const scale = 1.3;
          const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          this.pdfBlobUrl =
            this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          this.cdRef.detectChanges();
          // const a = document.createElement('a');
          // a.href = url;
          // a.download = `maintenance.pdf`;
          // a.style.display = 'none';
          // document.body.appendChild(a);
          // a.click();
          // setTimeout(() => {
          //   window.open(url, '_blank');
          //   document.body.removeChild(a);
          //   window.URL.revokeObjectURL(url);
          // }, 0);
        } catch (error) {
          console.error('Error generating PDF:', error);
        }
      },
      error: error => {
        console.log('this error form server message', error);
      },
    });
  }

  createServiceArray(dataArray: any) {
    console.log("createServiceArray", dataArray);
    const serviceArray: any = [];
    dataArray.map(async (data: any) => {
      data &&
        data.serviceList &&
        data.serviceList.forEach(async (service: any) => {
          const serviceDateTime = new Date(data.serviceDate.seconds * 1000).toLocaleDateString('en-GB');
          const serviceDate = new Date(this.reportNewService.normalizeDate(this.reportNewService.parseDate(serviceDateTime)));
        
          let  item = this.categoryItems?.find((x: any) => x.id === service.desc);
          console.log(service.desc,item);   
         const servicePerformed=   item ? `${item.itemName}` :service.desc; 
        // console.log('servicePerformed',servicePerformed)   
          const categoryItem = this.categoryItems?.find(
            (item: any) => item.id === service.desc
          );
          const categoryFault = this.faultData?.find(
            (item: any) => item.id === service.desc
          );
          const cat = this.categoryData.find(
            (item: any) =>
              (categoryItem && item.id === categoryItem.categoryId) ||
              (categoryFault && item.id === categoryFault.issueType)
          );
          console.log("filter Category ", cat);

          const category = cat ? cat.categoryName : '-';
          const serviceType = service.itemType;
          const partReplaced =
            service.partDetails.map((part: any) => part.partName).join(', ') ||
            'None';
            let totalLabourHours = 0;
          let totalLabourCost = 0;
          let totalTaxPercentage=0;
          let  totalLabourAmount=0
          let  taxPercentage=0;
          let taxAmount=0;         
          const labourDescriptions: any = [];
          service.labourDetails.forEach((labour: any) => {
            totalLabourHours += labour.estimationTime || 0;
            totalLabourCost += labour.labourCost || 0;
            totalTaxPercentage += labour.taxPer||0;
          
            labourDescriptions.push(labour.jobName || '-');
          });
        let partCost=  service.partDetails.reduce(
            (total: any, part: any) => total +  this.reportNewService.getFormatedAmount(part.cost || 0),
            0
          )?? 0
         taxPercentage = this.reportNewService.getFormatedAmount( totalTaxPercentage ?? 0); // Get the tax percentage from the item
         taxAmount = taxPercentage?(( this.reportNewService.getFormatedAmount(totalLabourCost) * taxPercentage / 100)) :0;
         totalLabourCost=taxAmount+totalLabourCost;
          const combinedLabourDesc = labourDescriptions.join(', ') || '-';
          if (
            (totalLabourCost != 0 || this.reportNewService.getFormatedAmount(service.total ?? 0) != 0 || this.reportNewService.getFormatedAmount(partCost ?? 0) != 0)
           ) {
          serviceArray.push({
            date: serviceDateTime,// to show date formated 
            serviceDateField:  serviceDate, // to sort date wise
            servicePerformed: servicePerformed,
            category: category,
            serviceType: serviceType,
            partReplaced: partReplaced,
            labourDesc: combinedLabourDesc,
            labourHrs: totalLabourHours,
            partCost: service.partDetails.reduce(
              (total: any, part: any) => total + (part.cost || 0),
              0
            ),
            labourCost: totalLabourCost,
            totalCost: service.total || 0,
          });
        }
        });
    });
    serviceArray.sort((a: any, b: any) => {
  
      const dateA = new Date(a.serviceDateField); 
      const dateB = new Date(b.serviceDateField); 
      
     
      if (isNaN(dateA.getTime())) {
      // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
       return 1; 
      }
      else{
        //console.log(`valid date format for serviceDate: ${a.serviceDateField}`);
      }
      
      if (isNaN(dateB.getTime())) {
     //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
       return -1; 
      }
      else{
        //console.log(`valid date format for serviceDate: ${b.serviceDateField}`);
      }
      
     
      if (dateA > dateB) {
       return -1;
      }
      if (dateA < dateB) {
       return 1;
      }
      return 0;
     });
  
     console.log(serviceArray);
     //remove SeriveDateField 
     return serviceArray?.map((obj:any)=>{
      const {serviceDateField ,...rest}=obj;
      return rest?rest:[];
     });  
  }
}
