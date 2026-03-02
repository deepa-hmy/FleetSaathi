import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ReportsService } from '../report.service';
import { ReportService } from 'src/app/shared/services/report.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import * as moment from 'moment';
import { DomSanitizer } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_LOCALE, MAT_DATE_FORMATS } from '@angular/material/core';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Location } from '@angular/common';
import { FormGroup } from '@angular/forms';
@Component({
  selector: 'app-maintenance-cost',
  templateUrl: './maintenance-cost.component.html',
  styleUrls: ['./maintenance-cost.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class MaintenanceCostComponent implements OnInit {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  pdfBlobUrl: any;
  vehicleList: any[] = [];
  categoryItems: any = [];
  faultData: any = [];
  categoryData: any = [];
  vehicleTypeMasterData: any[] = [];
  totalSummary: any;
  breakdownByCategories: any[] = [];
  breakdownByVehicles: any[] = [];
  breakdownByServicesFaults: any[] = [];
  markAsFav: boolean = false;
  reportForm: FormGroup;
  reportData: any;
  constructor(
    public reportNewService: ReportsService,
    public reportService: ReportService,
    public serviceItemMasterService: ServiceItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
    public validationServices: ValidationService,
    public toasterServices: ToasterService,
    private location: Location

  ) {
    const endDate = new Date(
      this.currentDate.getTime() - 30 * 24 * 60 * 60 * 1000 //180
    );
    this.startDate = endDate.toISOString().split('T')[0];
  }

  async ngOnInit() {
    try {
      const [vehicles, itemMasterData, categoryMasterData, faultData] =
        await Promise.all([
          this.getVehicles(),
          firstValueFrom(this.serviceItemMasterService.getAllItemMasterForReports()),
          firstValueFrom(this.categoryMasterService.getAllCategoryMasterForReports()),
          firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntryForReports()),
        ]);
      this.categoryItems = itemMasterData;
      this.categoryData = categoryMasterData;
      this.faultData = faultData;
    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      this.vehicleRegisterService
        .getAllVehicleMaster()
        .subscribe((data2: any) => {
          this.vehicleTypeMasterData = data1;
          this.vehicleList = data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return vtm.id === vehicle.vehicleTypeMaster;
            });
          });
        });
    });
  }

  exportAsPDF() {
    console.log('generate pdf', this.startDate, this.endDate);
    this.validationServices.showLoader = true
    this.reportNewService
      .getIssueEntryData(this.startDate, this.endDate)
      .then(data => {
        console.log('data', data);
        const promises = [
          this.calculateSummary(data),
          this.breakdownByCategory(data),
          this.breakdownByVehicle(data),
          this.breakdownByServiceFault(data),
        ];
        return Promise.all(promises);
      })
      .then(() => {
        this.generatePDF();
        // this.validationServices.showLoader = false
      })
      .catch(error => {
        console.log('error', error);
        this.validationServices.showLoader = false
        this.toasterServices.error('Error generating pdf...');


      });
  }
  goBack() {
    this.location.back();
  }

  async toggleFavourite() {
    const userId = this.reportNewService.loggedingUserId;
    const report = this.reportNewService.currentReport;

    if (!report || !report.id) {
      this.toasterServices.error('Report not loaded');
      return;
    }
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

    const success = await this.reportNewService.updateReport(
      report.id,
      report,        
      'favorite'
    );

    if (success) {
      this.reportNewService.markAsFav = report.markAsFav;
      this.markAsFav = report.markAsFav;

      this.reportForm.patchValue(
        { markAsFav: report.markAsFav },
        { emitEvent: false }
      );
      await this.reportNewService.getTableDataForAllReports();
      await this.reportNewService.triggerOnInit();
    }
  }

  // async breakdownByServiceFault(data: any) {
  //   const breakdown = await data.reduce((acc: any, item: any) => {
  //     if (Array.isArray(item.serviceList)) {
  //       item.serviceList?.forEach((service: any) => {
  //         // const { total, itemType } = service;
  //         // const total = Number(service?.total || 0);
  //         const total = this.getServiceCost(service);
  //         const itemType = service?.itemType;
  //         const categoryItem = this.categoryItems?.find(
  //           (item: any) => item.id === service.desc
  //         );
  //         const categoryFault = this.faultData?.find(
  //           (item: any) => item.id === service.id
  //         );
  //         const cat = this.categoryData.find(
  //           (item: any) =>
  //             (categoryItem && item.id === categoryItem.categoryId) ||
  //             (categoryFault && item.id === categoryFault.issueType)
  //         );
  //         console.log("filter Category ", cat, item.id);
  //         // const category = cat ? cat.categoryName : '-';
  //         if (!cat || !cat.categoryName) return;
  //         const category = cat.categoryName;
  //         const existingEntry = acc.find(
  //           (entry: any) => entry.category === category
  //         );

  //         if (
  //           itemType === 'Unschedule' ||
  //           itemType === 'Schedule'
  //         ) {
  //           if (existingEntry) {
  //             existingEntry.serviceTotal =
  //               (existingEntry.serviceTotal || 0) + total;
  //             existingEntry.serviceCount =
  //               (existingEntry.serviceCount || 0) + 1;
  //           } else {
  //             acc.push({
  //               category,
  //               serviceTotal: total,
  //               serviceCount: 1,
  //               faultTotal: 0,
  //               faultCount: 0,
  //             });
  //           }
  //         } else if (itemType === 'Open Issue' || itemType === 'New Issue') {
  //           if (existingEntry) {
  //             existingEntry.faultTotal =
  //               (existingEntry.faultTotal || 0) + total;
  //             existingEntry.faultCount = (existingEntry.faultCount || 0) + 1;
  //           } else {
  //             acc.push({
  //               category,
  //               serviceTotal: 0,
  //               serviceCount: 0,
  //               faultTotal: total,
  //               faultCount: 1,
  //             });
  //           }
  //         }
  //       });
  //     }
  //     return acc;
  //   }, []);
  //   const totalCost = breakdown.reduce(
  //     (sum: any, entry: any) => sum + entry.serviceTotal,
  //     0
  //   );
  //   const totalFaultCost = breakdown.reduce(
  //     (sum: number, entry: any) => sum + entry.faultTotal,
  //     0
  //   );
  //   const cleanBreakdown = breakdown.filter(
  //     (e: any) => e.serviceTotal > 0 || e.faultTotal > 0
  //   );
  //   const breakdownWithPercentage = cleanBreakdown.map((entry: any) => ({
  //     ...entry,
  //     serviceAvg: totalCost
  //       ? ((entry.serviceTotal / totalCost) * 100).toFixed(2)
  //       : '0.00',
  //     faultAvg: totalFaultCost
  //       ? ((entry.faultTotal / totalFaultCost) * 100).toFixed(2)
  //       : '0.00',
  //   }));
  //   this.breakdownByServicesFaults = breakdownWithPercentage;
  // }

async breakdownByServiceFault(data: any) {

  const result: any = {};

  data.forEach((entry: any) => {

    if (!Array.isArray(entry.serviceList)) return;

    entry.serviceList.forEach((service: any) => {

      const obj = service?.selectedObjs?.[0] || {};
      const cost = this.getServiceCost(service);
      const itemType = (obj.itemType || '').toLowerCase();

      let category = 'UNKNOWN';
      let typeName = '';
      if (itemType.includes('schedule') || itemType.includes('service')) {

        const serviceItemId = obj.itemName;

        const serviceItem = this.categoryItems.find(
          (i: any) => i.id === serviceItemId
        );

        typeName = serviceItem?.itemName || 'UNKNOWN SERVICE';

        const cat = this.categoryData.find(
          (c: any) => c.id === serviceItem?.categoryId
        );

        category = cat?.categoryName || 'UNKNOWN';

      }
      else if (itemType.includes('fault')) {

        const faultId = obj.id;

        typeName = (obj.desc || '').trim();

        const fault = this.faultData.find(
          (f: any) => f.id === faultId
        );

        const cat = this.categoryData.find(
          (c: any) => c.id === fault?.issueType
        );

        category = cat?.categoryName || 'UNKNOWN';
      }

      const key = `${category}__${typeName}`;

      if (!result[key]) {
        result[key] = {
          category,
          typeName,
          serviceCount: 0,
          serviceTotal: 0,
          faultCount: 0,
          faultTotal: 0
        };
      }

      if (itemType.includes('fault')) {
        result[key].faultCount += 1;
        result[key].faultTotal += cost;
      } else {
        result[key].serviceCount += 1;
        result[key].serviceTotal += cost;
      }

    });

  });

  const finalArray = Object.values(result);

  const totalServiceCost = finalArray.reduce(
    (sum: number, row: any) => sum + row.serviceTotal,
    0
  );

  const totalFaultCost = finalArray.reduce(
    (sum: number, row: any) => sum + row.faultTotal,
    0
  );

  this.breakdownByServicesFaults = finalArray.map((row: any) => ({
    ...row,
    serviceAvg: totalServiceCost
      ? ((row.serviceTotal / totalServiceCost) * 100).toFixed(2)
      : '0.00',
    faultAvg: totalFaultCost
      ? ((row.faultTotal / totalFaultCost) * 100).toFixed(2)
      : '0.00'
  }));


  console.log("======= SERVICE TABLE =======");
  console.table(
    this.breakdownByServicesFaults.filter(r => r.serviceCount > 0)
  );

  console.log("======= FAULT TABLE =======");
  console.table(
    this.breakdownByServicesFaults.filter(r => r.faultCount > 0)
  );
}

  getItemName(itemId: any) {
    return this.categoryItems.find((x: any) => x.id === itemId)?.itemName ?? '';
  }
  // async breakdownByServiceFault(data: any) {
  //   const serviceMap: any = {};
  //   const faultMap: any = {};

  //   data.forEach((item: any) => {
  //     if (!Array.isArray(item.serviceList)) return;

  //     item.serviceList.forEach((service: any) => {
  //       const total = this.getServiceCost(service);

  //       const rawType =
  //         service.itemType ||
  //         service.selectedObjs?.[0]?.itemType ||
  //         '';

  //       const type = rawType.toLowerCase();
  //       const serviceItemId = service.selectedObjs?.[0]?.id;

  //       const categoryItem = this.categoryItems.find(
  //         (i: any) => i.id === serviceItemId
  //       );

  //       const categoryFault = this.faultData.find(
  //         (f: any) => f.id === service.id
  //       );

  //       const cat = this.categoryData.find(
  //         (c: any) =>
  //           (categoryItem && c.id === categoryItem.categoryId) ||
  //           (categoryFault && c.id === categoryFault.issueType)
  //       );

  //       const category = cat?.categoryName;//?? 'UNCATEGORIZED'
  //       if (!category) return;
  //       if (type.includes('schedule') || type.includes('planned')) {
  //         const key = `${category}__${serviceItemId || 'UNKNOWN_SERVICE'}`;

  //         if (!serviceMap[key]) {
  //           serviceMap[key] = {
  //             category,
  //             serviceCount: 0,
  //             serviceTotal: 0,
  //           };
  //         }

  //         serviceMap[key].serviceCount += 1;
  //         serviceMap[key].serviceTotal += total;
  //       }
  //       else {
  //         const key = `${category}__${service.id || 'UNKNOWN_FAULT'}`;

  //         if (!faultMap[key]) {
  //           faultMap[key] = {
  //             category,
  //             faultCount: 0,
  //             faultTotal: 0,
  //           };
  //         }

  //         faultMap[key].faultCount += 1;
  //         faultMap[key].faultTotal += total;
  //       }
  //     });
  //   });
  //   const finalArray: any[] = [];
  //   Object.values(serviceMap).forEach((s: any) => {
  //     finalArray.push({
  //       category: s.category,
  //       serviceType: this.getItemName(s.serviceItemId),
  //       serviceCount: s.serviceCount,
  //       serviceTotal: s.serviceTotal,
  //       serviceAvg:
  //         s.serviceCount > 0
  //           ? ((s.serviceTotal / s.serviceCount) * 1).toFixed(2)
  //           : '0.00',

  //       faultCount: 0,
  //       faultTotal: 0,
  //       faultAvg: '0.00',
  //     });
  //   });
  //   Object.values(faultMap).forEach((f: any) => {
  //     finalArray.push({
  //       category: f.category,

  //       serviceCount: 0,
  //       serviceTotal: 0,
  //       serviceAvg: '0.00',

  //       faultCount: f.faultCount,
  //       faultTotal: f.faultTotal,
  //       faultAvg:
  //         f.faultCount > 0
  //           ? ((f.faultTotal / f.faultCount) * 1).toFixed(2)
  //           : '0.00',
  //     });
  //   });
  //   this.breakdownByServicesFaults = finalArray;


  // }


  async breakdownByVehicle(data: any) {
    const totals: any = {};
    const serviceFrequency: any = {};
    const costliestService: any = {};
    data.forEach((item: any) => {
      const vehicleId = item.selectedVehicle;
      let total = 0;
      item.serviceList?.forEach((service: any) => {
        // const serviceTotal = Number(service?.total || 0);
        const serviceTotal = this.getServiceCost(service);
        if (!isFinite(serviceTotal)) return;

        total += serviceTotal;
        // total += service.total;
        if (
          !costliestService[vehicleId] ||
          serviceTotal > costliestService[vehicleId] //service.total
        ) {
          costliestService[vehicleId] = serviceTotal;
        }
        if (!serviceFrequency[vehicleId]) {
          serviceFrequency[vehicleId] = {};
        }
        // const categoryItem = this.categoryItems?.find(
        //   (item: any) => item.id === service.desc
        // );
        // const categoryFault = this.faultData?.find(
        //   (item: any) => item.id === service.id
        // );
        // const cat = this.categoryData.find(
        //   (item: any) =>
        //     (categoryItem && item.id === categoryItem.categoryId) ||
        //     (categoryFault && item.id === categoryFault.issueType)
        // );
        //==
        const serviceItemId = service.selectedObjs?.[0]?.id;

        const categoryItem = this.categoryItems.find(
          (item: any) => item.id === serviceItemId
        );

        const categoryFault = this.faultData.find(
          (f: any) => f.id === service.id
        );

        const cat = this.categoryData.find(
          (c: any) =>
            (categoryItem && c.id === categoryItem.categoryId) ||
            (categoryFault && c.id === categoryFault.issueType)
        );
        //==
        const category = cat?.categoryName;
        if (!category) return;
        serviceFrequency[vehicleId][category] =
          (serviceFrequency[vehicleId][category] || 0) + 1;
      });
      console.log(serviceFrequency);
      if (!totals[vehicleId]) {
        totals[vehicleId] = { total: 0 };
      }
      totals[vehicleId].total += total;
    });
    const validVehicles = Object.keys(totals).filter(
      vid => isFinite(totals[vid].total) && totals[vid].total > 0
    );
    // const totalCost: any = Object.values(totals).reduce(
    //   (sum, total: any) => sum + total.total,
    //   0
    // );

    const totalCost = validVehicles.reduce(
      (sum, vid) => sum + totals[vid].total,
      0
    );
    // const result = Object.keys(totals).map
    const result = validVehicles.map(vehicleId => {
      const vehicle = this.vehicleList.find((x: any) => x.id === vehicleId);
      const frequency = serviceFrequency[vehicleId];
      let maxCount = 0;
      const mostFrequentServices = [];
      for (const serviceType in frequency) {
        if (frequency[serviceType] > maxCount) {
          maxCount = frequency[serviceType];
          mostFrequentServices.length = 0;
          mostFrequentServices.push(serviceType);
        } else if (frequency[serviceType] === maxCount) {
          mostFrequentServices.push(serviceType);
        }
      }

      console.log(mostFrequentServices);
      return {
        vehicleId: vehicleId,
        total: totals[vehicleId].total,
        mostFrequentServices: mostFrequentServices.join(', '),
        numberPlate: vehicle ? vehicle.numberPlate : null,
        percentage: totalCost
          ? ((totals[vehicleId].total / totalCost) * 100).toFixed(2)
          : '0.00',
        costliestService: costliestService[vehicleId] || 0, // Add costliest service
      };
    });
    console.log(result, 'breakdownbyvehicle');
    this.breakdownByVehicles = result;
  }

  async breakdownByCategory(data: any) {
    const breakdown = await data.reduce((acc: any, item: any) => {
      if (Array.isArray(item.serviceList)) {
        item.serviceList?.forEach((service: any) => {
          // const { parts, labour, total } = service;
          //==
          const costObj = service.selectedObjs?.[0] || {};

          const parts = Number(costObj.totalPartRate || costObj.parts || 0);
          const labour = Number(costObj.totalLabourRate || costObj.labour || 0);
          const total = this.getServiceCost(service);

          //==
          const serviceItemId = service.selectedObjs?.[0]?.id;

          const categoryItem = this.categoryItems.find(
            (item: any) => item.id === serviceItemId
          );

          const categoryFault = this.faultData.find(
            (f: any) => f.id === service.id
          );

          const cat = this.categoryData.find(
            (c: any) =>
              (categoryItem && c.id === categoryItem.categoryId) ||
              (categoryFault && c.id === categoryFault.issueType)
          );

          const category = cat?.categoryName ?? 'OTHER';
          const existingService = acc.find(
            (entry: any) => entry.category === category
          );
          if (existingService) {
            existingService.totalPartCost += parts;
            existingService.totalLabourCost += labour;
            existingService.total += total;
          } else {
            acc.push({
              category,
              totalPartCost: parts,
              totalLabourCost: labour,
              total: total,
            });
          }
        });
      }
      return acc;
    }, []);
    const totalCost = breakdown.reduce(
      (sum: any, entry: any) => sum + entry.total,
      0
    );
    const breakdownWithPercentage = breakdown.map((entry: any) => ({
      ...entry,
      percentage: totalCost
        ? ((entry.total / totalCost) * 100).toFixed(2)
        : '0.00',
    }));
    this.breakdownByCategories = breakdownWithPercentage;
  }

  //==
  private getServiceCost(service: any): number {
    const costObj = service.selectedObjs?.[0] || {};

    if (costObj.total != null) {
      return Number(costObj.total);
    }

    const parts = Number(costObj.totalPartRate || costObj.parts || 0);
    const labour = Number(costObj.totalLabourRate || costObj.labour || 0);

    return parts + labour;
  }
  //==

  calculateSummary(data: any) {
    console.log('data', data);
    const {
      totalUniqueVehicles,
      totalServicesCount,
      totalLabourCost,
      totalPartCost,
      totalCost,
    } = data.reduce(
      (acc: any, item: any) => {
        if (!acc.totalUniqueVehicles.includes(item.selectedVehicle)) {
          acc.totalUniqueVehicles.push(item.selectedVehicle);
        }
        if (Array.isArray(item.serviceList)) {
          acc.totalServicesCount += item.serviceList.length;
          // acc.totalLabourCost += item.serviceList.reduce(
          //   (sum: any, { labour = 0 }) => sum + labour,
          //   0
          // );
          // acc.totalPartCost += item.serviceList.reduce(
          //   (sum: any, { parts = 0 }) => sum + parts,
          //   0
          // );
          // acc.totalCost += item.serviceList.reduce(
          //   (sum: any, { total = 0 }) => sum + total,
          //   0
          // );
          acc.totalLabourCost += item.serviceList.reduce(
            (sum: number, service: any) => {
              const costObj = service.selectedObjs?.[0] || {};
              return sum + Number(costObj.totalLabourRate || costObj.labour || 0);
            },
            0
          );

          acc.totalPartCost += item.serviceList.reduce(
            (sum: number, service: any) => {
              const costObj = service.selectedObjs?.[0] || {};
              return sum + Number(costObj.totalPartRate || costObj.parts || 0);
            },
            0
          );
          acc.totalCost += item.serviceList.reduce(
            (sum: number, service: any) => sum + this.getServiceCost(service),
            0
          );
        }
        return acc;
      },
      {
        totalUniqueVehicles: [],
        totalServicesCount: 0,
        totalLabourCost: 0,
        totalPartCost: 0,
        totalCost: 0,
      }
    );
    const totalUniqueVehicless: any = totalUniqueVehicles.length;
    this.totalSummary = {
      totalUniqueVehicless,
      totalServicesCount,
      totalLabourCost,
      totalPartCost,
      totalCost,
    };
    console.log('totalSummary', this.totalSummary);
  }
  generateReport(){
      console.log('generate pdf', this.startDate, this.endDate);
           this.reportNewService
        .getIssueEntryData(this.startDate, this.endDate)
        .then(data => {
          console.log('data', data);
          const promises = [
            this.calculateSummary(data),
            this.breakdownByCategory(data),
            this.breakdownByVehicle(data),
            this.breakdownByServiceFault(data),
          ];
          return Promise.all(promises);
        })
        .then(() => {
        
    const company = this.reportService?.companyDetails[0];
    const obj: any = {
      header: 'Fleet Maintenance Cost Report',
      layout: 'portrait',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: 'maintenance-cost',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
    };
    obj['data'] = {
      summary: this.totalSummary,
      breakdownCategory: this.breakdownByCategories,
      breakdownVehicle: this.breakdownByVehicles,
      breakdownServiceFault: this.breakdownByServicesFaults,
    };
   this.reportData=obj;
        })
        .catch(error => {
          console.log('error', error);
          //this.validationServices.showLoader = false
          //this.toasterServices.error('Error generating pdf...');
  
  
        }); 
   
  }

  generatePDF() {
    console.log('generate pdf data');
    const company = this.reportService?.companyDetails[0];
    const obj: any = {
      header: 'Fleet Maintenance Cost Report',
      layout: 'portrait',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: 'maintenance-cost',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
    };
    obj['data'] = {
      summary: this.totalSummary,
      breakdownCategory: this.breakdownByCategories,
      breakdownVehicle: this.breakdownByVehicles,
      breakdownServiceFault: this.breakdownByServicesFaults,
    };
    console.log('object:::::::', obj);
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
          window.open(url, '_blank');
          const a = document.createElement('a');
          a.href = url;
          // const scale = 1.7;
          // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
          // this.pdfBlobUrl =
          //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
          this.cdRef.detectChanges();
          this.validationServices.showLoader = false;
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
          this.validationServices.showLoader = false;
          console.error('Error generating PDF:', error);
        }
      },
    });
  }




formatCurrency(amount: any): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return '';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(num);
}

getCategoryTotal() {
  return this.reportData?.data?.breakdownCategory
    ?.reduce((sum: number, item: any) => sum + item.total, 0);
}

getCategoryPartTotal() {
  return this.reportData?.data?.breakdownCategory
    ?.reduce((sum: number, item: any) => sum + item.totalPartCost, 0);
}

getCategoryLabourTotal() {
  return this.reportData?.data?.breakdownCategory
    ?.reduce((sum: number, item: any) => sum + item.totalLabourCost, 0);
}

getVehicleTotal() {
  return this.reportData?.data?.breakdownVehicle
    ?.reduce((sum: number, item: any) => sum + item.total, 0);
}

}
