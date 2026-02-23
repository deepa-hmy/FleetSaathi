import { ChangeDetectorRef, Component } from '@angular/core';
import { ReportsService } from '../report.service';
import { times } from 'lodash';
import { Timestamp } from '@angular/fire/firestore';
import { firstValueFrom } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ReportService } from 'src/app/shared/services/report.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { Location } from '@angular/common'
import { FormBuilder, FormGroup } from '@angular/forms';
@Component({
  selector: 'app-dynamic-report',
  templateUrl: './dynamic-report.component.html',
  styleUrls: ['./dynamic-report.component.scss']
})
export class DynamicReportComponent {

  // this.reportService.allColumnData = data.allColumns;
  // this.reportService.groupbyColumn = data.groupbyColumn;
  // this.reportService.markAsFav = data.markAsFav;
  // this.reportService.reportName = data.reportName;
  // this.reportService.reportDes = data.reportDes;
  // this.reportService.selectedColumns = data.selectedColumns;
  // this.reportService.defaultColumns = data.defaultColumns;
  // this.reportService.selectedModuleName = data.selectedModuleName;
  // this.reportService.selectedUser = data.selectedUser;
  // this.reportService.activeFilters = data.activeFilters ?? [];
  // this.reportService.selectModule = data.selectedCollection;
  // this.reportService.selectedFilter = data.selectedFilter;
  // this.reportService.reportId = data.id;
  // this.reportService.reportType = data.type;
  // this.reportService.frequencyType = data.frequencyType;
  // this.reportService.frequencyDate = data.frequencyDate;
  // this.reportService.frequencyDay = data.frequencyDay;
  // this.reportService.frequencyTime = data.frequencyTime;
  // this.reportService.scheduleType = data.scheduleType;
  // this.reportService.scheduleUsers = data.scheduleUsers;
  // this.reportService.reportHeader = data.reportHeader
  //   ? data.reportHeader
  //   : '';
  // this.reportService.moduleTitle = data.moduleTitle
  //   ? data.moduleTitle
  //   : '';
  // this.reportService.reportFooter = data.reportFooter
  //   ? data.reportFooter
  //   : '';
  // this.reportService.showDateFilter = data.showDateFilter ?? false,
  //   this.reportService.reportModuleName = data.reportModuleName ?? '',
  //   this.reportService.groupByListColumns = data.groupByListColumns ?? [];
  // this.reportService.path = data.path ?? '';
  // this.reportService.isCommonView = data.isCommonView ?? true;
  // this.reportService.dateFilterField = data.dateFilterField ?? '';
  // this.reportService.templateName = data.templateName ?? '';
  // this.reportService.printReport = data.printReport ?? true;
  // this.reportService.selectedDate = data.selectedDate ?? [];//for start date ,end date
  // this.reportService.isShowSelectColumns = data.isShowSelectColumns ?? true;
  // this.reportService.externalActiveFilters = data.externalActiveFilters ?? [];
  selectedRole: 'warehouse' | 'consolidated' = 'warehouse';
  locationName: string = 'All';
  allStockBalanceReport: any = [];
  finalData: any = [];
  filteredLocationData: any = [];
  stockInwardData: any = [];
  stockOutwardData: any = [];
  pdfBlobUrl: SafeResourceUrl;
  markAsFav: boolean = false;
  
  reportForm: FormGroup

  constructor(
    public reportService: ReportsService, 
    public reportNewService: ReportService, 
    public cdRef: ChangeDetectorRef, 
    private sanitizer: DomSanitizer, 
    private loaderService: ValidationService,
    public toasterServices: ToasterService,
    private location: Location,
    ) {
    console.log('this.reportService.selectedModuleName', this.reportService.selectedModuleName);
    console.log("reportService.locationData", reportService.locationData);
    console.log("reportService.availableStockData", reportService.availableStockData);
  }
  onReportTypeChange() {
    console.log('Selected Report Type:', this.selectedRole);

    // Reset location when switching to consolidated
    if (this.selectedRole === 'consolidated') {
      this.locationName = 'All';
      this.finalData = [...this.allStockBalanceReport];
    } else {
      this.generateReportById(this.locationName);
    }
  }
  goBack(){
    this.location.back()
  }
  
  async ngOnInit() {
    this.filteredLocationData = [...this.reportService.locationData]; // initialize full list
    if (this.reportService.selectedModuleName == 'Stock Balance Report') {
      this.stockInwardData = await firstValueFrom(this.reportService.getDataFromCollection('stockInwardEntry'));
      this.stockOutwardData = await firstValueFrom(this.reportService.getDataFromCollection('stockOutwardEntry'));
      console.log("reportService.stockInwardData", this?.stockInwardData);
      console.log("reportService.stockOutwardData", this?.stockOutwardData);
      await this.generateReport();
    }
    else if (this.reportService.selectedModuleName == "Low Stock Report") {
      await this.generateLowStockReport();
    }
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
  
    const success = await this.reportService.updateReport(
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
  onLocationChange(event: any) {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (tempValue == 'All') {
      this.locationName = tempValue;
      this.generateReportById(tempValue);
      return;
    }
    let filterData = this.reportService.locationData?.find((item: any) => item.id == tempValue);
    this.locationName = filterData.locationName;
    console.log("filterData", filterData);
    this.generateReportById(tempValue);
  }


  generateReport(warehouseId: any = null) {
    const data = this.reportService.availableStockData;
    const dataArray: any = [];

    // console.log("this.availableStockData", data);

    if (data && data?.length > 0) {
      data.forEach((item: any, index: number) => {
        const receivingWarehouse = this.reportService?.locationData?.find((warehouse: any) => warehouse.id === item?.warehouseId)?.locationName ?? '';
        const partName = this.reportService?.partData?.find((part: any) => part.id === item?.part)?.partName ?? '';
        const makeName = this.reportService?.partMake?.find((make: any) => make.id === item?.make)?.value ?? '';
        const modelName = this.reportService?.partModel?.find((model: any) => model.id === item?.model)?.value ?? '';
        const minStock = this.reportService?.partData?.find((part: any) => part.id === item?.part)?.minStock ?? 0;

        let latestUnitPrice = 0;
        let lastInwardDate;
        let lastOutwardDate;

        for (let i = this?.stockInwardData?.length - 1; i >= 0; i--) {
          const data = this?.stockInwardData?.[i];
          const matchedPart = data?.parts?.find((p: any) => p?.sid === item?.id);
          // console.log("matchedPart", matchedPart);

          if (matchedPart) {
            latestUnitPrice = matchedPart?.unitPrice;
            lastInwardDate = data?.inwardDate;
            break;
          }
        }

        // Get last outward date from stockOutwardData
        for (let i = this?.stockOutwardData?.length - 1; i >= 0; i--) {
          const data = this?.stockOutwardData?.[i];
          const matchedPart = data?.parts?.find((p: any) => p?.sid === item?.id);

          if (matchedPart) {
            lastOutwardDate = data?.outwardDate;
            break;
          }
        }
        const itemTotal = (item.availableQty || 0) * (latestUnitPrice || 0);
        // console.log("itemTotal", itemTotal)
        // console.log("latestUnitPrice", latestUnitPrice)

        dataArray.push({
          part: partName,
          make: makeName,
          model: modelName,
          warehouse: receivingWarehouse,
          availableQty: item.availableQty,
          unitPrice: latestUnitPrice ?? 0,
          totalCost: itemTotal ?? 0,
          lastInwardDate: this.formatDate(lastInwardDate instanceof Timestamp ? lastInwardDate?.toDate() : lastInwardDate) ?? '',
          lastOutwardDate: this.formatDate(lastOutwardDate instanceof Timestamp ? lastOutwardDate?.toDate() : lastOutwardDate) ?? '',
          minStock: minStock
        });
      });
    }

    this.allStockBalanceReport = dataArray;
    this.finalData = [...dataArray];
    console.log("dataArray", dataArray);
  }
  generateReportById(warehouseId: any) {
    if (this.locationName == 'All') {
      this.finalData = [...this.allStockBalanceReport];
    }
    else {
      this.finalData = this.allStockBalanceReport.filter((item: any) => item.warehouse == this.locationName);
    }

    console.log("finalData", this.finalData);

  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/');
  }
  isGeneratingReport = false;

  exportAsPDF() {
  if (this.isGeneratingReport) return;

  this.isGeneratingReport = true;

  // ✅ WAREHOUSE
  if (this.selectedRole === 'warehouse') {

    this.reportService.lastGeneratedReportData = [...this.finalData];
    this.reportService.lastGeneratedReportType = 'warehouse';

    this.exportPDF();
    return;
  }

  // ✅ CONSOLIDATED
  if (this.selectedRole === 'consolidated') {

    let groupedMap = new Map<string, any>();

    this.finalData.forEach((item: any) => {
      const key = `${item.part}|${item.make}|${item.model}`;

      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          part: item.part,
          make: item.make,
          model: item.model,
          availableQty: 0,
          unitPrice: item.unitPrice ?? 0,
          totalCost: 0,
          minStock: item.minStock ?? 0,
          lastInwardDate: item.lastInwardDate,
          lastOutwardDate: item.lastOutwardDate,
        });
      }

      const g = groupedMap.get(key);
      g.availableQty += item.availableQty ?? 0;
      g.totalCost += item.totalCost ?? 0;
    });

    const consolidatedData = Array.from(groupedMap.values());

    this.reportService.lastGeneratedReportData = [...consolidatedData];
    this.reportService.lastGeneratedReportType = 'consolidated';

    this.exportConsolidatedPDF(consolidatedData);
  }
}





  async exportPDF() {
    const columnArray = [
      {
        columnDef: 'part',
        header: 'Part Name',
      },
      {
        columnDef: 'make',
        header: 'Make',
      },
      {
        columnDef: 'model',
        header: 'Model',
      },
      {
        columnDef: 'availableQty',
        header: 'Available Quantity',
      },
      {
        columnDef: 'unitPrice',
        header: 'Unit Price',
      },
      {
        columnDef: 'totalCost',
        header: 'Total Cost',
      },
      {
        columnDef: 'lastInwardDate',
        header: 'Last Inward Date',
      },
      {
        columnDef: 'lastOutwardDate',
        header: 'Last Outward Date',
      },
      {
        columnDef: 'minStock',
        header: 'Min Stock Value',
      },
      {
        columnDef: 'warehouse',
        header: 'Warehouse',
      }
    ];
    const company = this.reportService?.companyDetails[0];
    console.log("company Data", company);

    const obj: any = {
      columns: columnArray,
      header: 'Stock Balance Report',
      layout: 'landscape',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: '',
    };

    obj['data'] = [...this.finalData];
    obj['showTotal'] = false;
    console.log("exportConsolidatedPDF", obj);


    this.reportNewService.exportAsPDF(obj).subscribe({
      next: (data: any) => {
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
          this.isGeneratingReport = false;
        } catch (error) {
          console.error('Error generating PDF:', error);
        }
      },
      error: (error: any) => {
        console.log('this error form server message', error);
        this.isGeneratingReport = false;
      },
    });
  }

  async exportConsolidatedPDF(finalData: any) {
    const columnArray = [
      {
        columnDef: 'part',
        header: 'Part Name',
      },
      {
        columnDef: 'make',
        header: 'Make',
      },
      {
        columnDef: 'model',
        header: 'Model',
      },
      {
        columnDef: 'availableQty',
        header: 'Available Quantity',
      },
      {
        columnDef: 'unitPrice',
        header: 'Unit Price',
      },
      {
        columnDef: 'totalCost',
        header: 'Total Cost',
      },
      {
        columnDef: 'minStock',
        header: 'Min Stock Value',
      }
    ];

    const company = this.reportService?.companyDetails[0];
    console.log("company Data", company);

    const obj: any = {
      columns: columnArray,
      header: 'Consolidated Stock Balance Report',
      layout: 'landscape',
      companyName: company?.companyName ?? '-',
      companyLogo: company?.companyLogo ?? '',
      tempalate: '',
    };

    obj['data'] = [...finalData];
    obj['showTotal'] = false;
    console.log("exportConsolidatedPDF", obj);
    this.reportNewService.exportAsPDF(obj).subscribe({
      next: (data: any) => {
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
          this.isGeneratingReport = false;
        } catch (error) {
          console.error('Error generating PDF:', error);
        }
      },
      error: (error: any) => {
        console.log('this error form server message', error);
        this.isGeneratingReport = false;
      },
    });



    // try {
    //   const data: any = await this.reportNewService.exportAsPDF(obj);
    //   console.log('data', data);
    //   if (!data || !data.data) {
    //     console.error('No data received for PDF');
    //     return;
    //   }
    //   const dataArray: any = Object.values(data.data);

    //   console.log('data', dataArray);

    //   const uint8Array = new Uint8Array(dataArray);
    //   const blob = new Blob([uint8Array], { type: 'application/pdf' });
    //   const url = window.URL.createObjectURL(blob);
    //   const scale = 1.3;
    //   const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;

    //   this.pdfBlobUrl = this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
    //   this.cdRef.detectChanges();
    // } catch (error) {
    //   console.error('Error generating PDF:', error);
    // }

  }

  // generate Low Stock Report
  generateLowStockReport() {
    const data = this.reportService.availableStockData;
    const dataArray: any = [];

    // console.log("this.availableStockData", data);

    if (data && data?.length > 0) {
      data.forEach((item: any, index: number) => {
        const receivingWarehouse = this.reportService?.locationData?.find((warehouse: any) => warehouse.id === item?.warehouseId)?.locationName ?? '';
        const partName = this.reportService?.partData?.find((part: any) => part.id === item?.part)?.partName ?? '';
        const minStock = this.reportService?.partData?.find((part: any) => part.id === item?.part)?.minStock ?? 0;


        if (item.availableQty < minStock) {
          dataArray.push({
            part: partName,
            warehouse: receivingWarehouse,
            availableQty: item.availableQty,
            minStock: minStock
          });
        }
      });
    }

    this.allStockBalanceReport = dataArray;
    this.finalData = [...dataArray];
    console.log("dataArray", dataArray);
  }

  onLocationFilter() {
    console.log("locationName", this?.locationName);
    const search = this.locationName?.toLowerCase() || '';
    if (search) {
      this.filteredLocationData = this.reportService.locationData.filter((item: any) =>
        item.locationName?.toLowerCase().includes(search)
      );
    } else {
      this.filteredLocationData = [...this.reportService.locationData];
    }


  }

  exportAsLowStockPDF() {
    this.loaderService.showLoader = true;
    const columnArray = [
      {
        columnDef: 'part',
        header: 'Part Name',
      },
      {
        columnDef: 'warehouse',
        header: 'Warehouse',
      },
      {
        columnDef: 'availableQty',
        header: 'Available Quantity',
      },
      {
        columnDef: 'minStock',
        header: 'Min Stock Level',
      },
    ];
    const company = this.reportService?.companyDetails[0];
    console.log("company Data", company);

    const obj: any = {
      columns: columnArray,
      header: 'Low Stock Report',
      layout: 'landscape',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: '',
    };

    obj['data'] = [...this.finalData];
    obj['showTotal'] = false;
    console.log("exportLowStockPDF", obj);


    this.reportNewService.exportAsPDF(obj).subscribe({
      next: (data: any) => {
        this.loaderService.showLoader = false;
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
        } catch (error) {
          console.error('Error generating PDF:', error);
          this.loaderService.showLoader = false;
        }
      },
      error: (error: any) => {
        console.log('this error form server message', error);
      },
    });
  }

}
