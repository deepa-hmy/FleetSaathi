import { ChangeDetectorRef, Component } from '@angular/core';
import { ReportsService } from '../report.service';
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
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ReportService } from 'src/app/shared/services/report.service';
import * as moment from 'moment';
import { DomSanitizer } from '@angular/platform-browser';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { firstValueFrom } from 'rxjs';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { Location } from '@angular/common';
import { FormGroup } from '@angular/forms';
@Component({
  selector: 'app-maintenance-summary-report',
  templateUrl: './maintenance-summary-report.component.html',
  styleUrls: ['./maintenance-summary-report.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class MaintenanceSummaryReportComponent {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  categoryItems: any = [];
  categoryData: any = [];
  vehicleCategory: any = [];
  faultData: any = [];
  overview: any;
  breakdown: any;
  trends: any;
  vehicleBreakDown: any;
  kpi: any = {
    avgCost: null,
    avgTime: null,
    plannedPercentage: null,
    unplannedPercentage: null,
  };
  pdfBlobUrl: any;
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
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
    this.vtmService.getVehicleCategories();
    const endDate = new Date(
      this.currentDate.getTime() - 30 * 24 * 60 * 60 * 1000 //180 before
    );
    this.startDate = endDate.toISOString().split('T')[0];
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit() {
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
  }

  ngAfterViewInit() {
    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data;
    })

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
          this.vehicleList = data2.filter((vehicle: any) => {
            return vehicle.status === 'Active' && data1.some((vtm: any) => {
              return vtm.id === vehicle.vehicleTypeMaster;
            });
          });
        });
    });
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
      await this.reportNewService.getTableDataForAllReports();
      await this.reportNewService.triggerOnInit();
    }
  }

  exportAsPDF(type: any) {
    this.validationServices.showLoader = true
    console.log('generate pdf', this.startDate, this.endDate);
    this.reportNewService
      .getIssueEntryData(this.startDate, this.endDate)
      .then(data => {
        data.forEach((d: any, i: number) => {
          console.log(
            `ENTRY ${i}`,
            'vehicle:', d.selectedVehicle,
            'services:', d.serviceList?.length
          );
        });

        console.log('data', data);
        const data1 = data.filter((res: any) => {
          // Find the vehicle object in vehicleList by matching selectedVehicle
          const vehicle = this.vehicleList.find((vehicle: any) => vehicle.id === res.selectedVehicle);

          return vehicle && vehicle.status === 'Active';
        });

        const promises = [
          this.calculateTotal(data1),
          this.activityBreakdown(data1),
          this.calculateTrend(data1),
          this.vehicleBreakdown(data1),
          this.calculateKPI(data1),
        ];
        return Promise.all(promises);
      })
      .then(() => {
        this.generatePDF(type);

      })
      .catch(error => {
        console.log('error', error);
        this.validationServices.showLoader = false
        this.toasterServices.error('Error generating pdf...');
      });
  }

  generatePDF(type: any) {
    const company = this.reportService?.companyDetails[0];
    const obj: any = {
      header: 'Fleet Maintenance Summary Report',
      layout: 'portrait',
      companyName: company?.companyName ?? null,
      companyLogo: company?.companyLogo ?? 'test',
      tempalate: 'maintenance-summary',
      duration: {
        startDate: moment(this.startDate).format('DD-MM-YYYY'),
        endDate: moment(this.endDate).format('DD-MM-YYYY'),
      },
    };
    obj['data'] = {
      overview: this.overview,
      breakdown: this.breakdown,
      trends: this.trends,
      vehicleBreakDown: this.vehicleBreakDown,
      kpi: this.kpi,
    };
    console.log('obj', obj);
    console.log(
      '          labels: data.data.breakdown.map((activity) => activity.category),',
      obj.data.breakdown.map((activity: any) => activity.category)
    );

    if (type === "GeneratePDF") {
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
            // const scale = 1.2;
            // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
            // this.pdfBlobUrl =
            //   this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
            window.open(url, '_blank');
            const a = document.createElement('a');
            a.href = url;
            this.cdRef.detectChanges();
            this.validationServices.showLoader = false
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

            this.validationServices.showLoader = false
            this.toasterServices.error('Error generating pdf...');
          }
        },
      });
    } else {
      this.reportData = obj;
      this.validationServices.showLoader = false
    }
  }

  calculateTotal(data: any) {
    const { totalUniqueVehicles, totalServicesCount, totalMaintenanceCost } =
      data.reduce(
        (acc: any, item: any) => {
          if (!acc.totalUniqueVehicles.includes(item.selectedVehicle)) {
            acc.totalUniqueVehicles.push(item.selectedVehicle);
          }
          if (Array.isArray(item.serviceList)) {
            acc.totalServicesCount += item.serviceList.length;
            // acc.totalMaintenanceCost += item.serviceList.reduce(
            //   (sum: any, service: any) => {
            //     // return sum + (service.total || 0);
            //     const costObj = service.selectedObjs?.[0] || {};
            //     const parts = Number(costObj.totalPartRate || costObj.parts || 0);
            //     const labour = Number(costObj.totalLabourRate || costObj.labour || 0);

            //     return sum += (parts + labour);

            //   },
            //   0
            // );
            acc.totalMaintenanceCost += item.serviceList.reduce(
              (sum: number, service: any) => sum + this.getServiceCost(service),
              0
            );

          }
          return acc;
        },
        {
          totalUniqueVehicles: [],
          totalServicesCount: 0,
          totalMaintenanceCost: 0,
        }
      );
    const totalUniqueVehicless: any = totalUniqueVehicles.length;
    const totalVehicles = this.vehicleList.length;
    this.overview = {
      totalVehicles,
      totalUniqueVehicless,
      totalServicesCount,
      totalMaintenanceCost,
    };
  }

  // async activityBreakdown(data: any) {
  //   console.log("this.categoryItems All Data", this.categoryItems);

  //   const breakdown = await data.reduce(async (accPromise: any, item: any) => {
  //     const acc = await accPromise;
  //     if (Array.isArray(item.serviceList)) {
  //       console.log("item.serviceList", item.serviceList);
  //       const servicePromises = item.serviceList.map(async (service: any) => {

  //         // const { id, parts, labour, total } = service;

  //         // const parts = Number(service?.parts || 0);
  //         // const labour = Number(service?.labour || 0);
  //         // const total = Number(service?.total || 0);
  //         const costObj = service.selectedObjs?.[0] || {};

  //         const total = this.getServiceCost(service);
  //         const parts = Number(costObj.parts || costObj.totalPartRate || 0);
  //         const labour = Number(costObj.labour || costObj.totalLabourRate || 0);



  //         // const categoryItem = this.categoryItems?.find(
  //         //   (item: any) => item.id === service.desc
  //         // );

  //         const serviceItemId = service.selectedObjs?.[0]?.id;

  //         let cat = null;

  //         // If Fault
  //         if (service.selectedObjs?.[0]?.itemType?.toLowerCase().includes('fault')) {
  //           const categoryFault = this.faultData?.find(
  //             (item: any) => item.id === serviceItemId
  //           );
  //           cat = this.categoryData.find(
  //             (c: any) => c.id === categoryFault?.issueType
  //           );
  //         }
  //         // If Service
  //         else {
  //           const categoryItem = this.categoryItems?.find(
  //             (item: any) => item.id === serviceItemId
  //           );
  //           cat = this.categoryData.find(
  //             (c: any) => c.id === categoryItem?.categoryId
  //           );
  //         }
  //         const category = cat?.categoryName ?? 'OTHER';
  //         // if (!category) return;
  //         const existingService = acc.find(
  //           (entry: any) => entry?.category === category
  //         );

  //         if (existingService) {
  //           existingService.totalPartCost += parts;
  //           existingService.totalLabourCost += labour;
  //           existingService.total += total;
  //           existingService.count += 1;
  //         } else {
  //           acc.push({
  //             category,
  //             totalPartCost: parts,
  //             totalLabourCost: labour,
  //             total: total,
  //             count: 1,
  //           });
  //         }
  //       });
  //       await Promise.all(servicePromises);
  //     }
  //     return acc;
  //   }, Promise.resolve([]));
  //   this.breakdown = breakdown;
  //   console.log('Maintenance Activity Breakdown', breakdown);

  // }

  async activityBreakdown(data: any) {

    const result: any = {};

    data.forEach((entry: any) => {

      if (!Array.isArray(entry.serviceList)) return;

      entry.serviceList.forEach((service: any) => {

        const obj = service.selectedObjs?.[0];
        if (!obj) return;

        const itemType = (obj.itemType || '').toLowerCase();

        let categoryName = '';

        if (itemType.includes('fault') || itemType.includes('issue')) {

          const fault = this.faultData.find(
            (f: any) => f.id === obj.id
          );

          const category = this.categoryData.find(
            (c: any) => c.id === fault?.issueType
          );

          categoryName = category?.categoryName;
        }

        else if (itemType.includes('schedule') || itemType.includes('service')) {

          const serviceItem = this.categoryItems.find(
            (i: any) => i.id === obj.itemName
          );

          const category = this.categoryData.find(
            (c: any) => c.id === serviceItem?.categoryId
          );

          categoryName = category?.categoryName;
        }

        if (!categoryName) return;

        const cost = this.getServiceCost(service);
        const parts = Number(obj.parts || obj.totalPartRate || 0);
        const labour = Number(obj.labour || obj.totalLabourRate || 0);

        if (!result[categoryName]) {
          result[categoryName] = {
            category: categoryName,
            totalPartCost: 0,
            totalLabourCost: 0,
            total: 0,
            count: 0
          };
        }

        result[categoryName].totalPartCost += parts;
        result[categoryName].totalLabourCost += labour;
        result[categoryName].total += cost;
        result[categoryName].count++;

      });

    });

    this.breakdown = Object.values(result);

    console.log("FINAL BREAKDOWN", this.breakdown);
  }

  private getServiceCost(service: any): number {
    const costObj = service.selectedObjs?.[0] || {};

    if (costObj.total != null) {
      return Number(costObj.total);
    }

    const parts = Number(costObj.totalPartRate || costObj.parts || 0);
    const labour = Number(costObj.totalLabourRate || costObj.labour || 0);

    return parts + labour;
  }


  // calculateTrend(data: any) {
  //   const serviceSummary: any = {};
  //   data.forEach((service: any) => {
  //     if (service.serviceList) {
  //       service.serviceList.forEach((item: any) => {
  //         // const categoryItem = this.categoryItems.find(
  //         //   (catItem: any) => catItem.id === item.desc
  //         // );

  //         const serviceItemId = item.selectedObjs?.[0]?.id;

  //         const categoryItem = this.categoryItems.find(
  //           (catItem: any) => catItem.id === serviceItemId
  //         );
  //         const categoryFault = this.faultData?.find(
  //           (item: any) => item.id === serviceItemId
  //         );
  //         if (categoryItem || categoryFault) {
  //           const category = this.categoryData.find(
  //             (item: any) =>
  //               (categoryItem && item.id === categoryItem.categoryId) ||
  //               (categoryFault && item.id === categoryFault.issueType)
  //           );
  //           const categoryName = category
  //             ? category.categoryName
  //             : categoryItem.categoryId;
  //           if (!serviceSummary[categoryName]) {
  //             serviceSummary[categoryName] = {
  //               totalCost: 0,
  //               serviceCount: 0,
  //               typeCount: {},
  //               highestCostingService: { type: null, cost: 0 },
  //             };
  //           }
  //           // serviceSummary[categoryName].totalCost += item.total || 0;
  //           const costObj = item.selectedObjs?.[0] || {};
  //           serviceSummary[categoryName].totalCost += Number(costObj.total || costObj.labour || 0);

  //           serviceSummary[categoryName].serviceCount++;
  //           // const itemType = item.id;
  //           const itemType = item.selectedObjs?.[0]?.id;

  //           if (itemType) {
  //             serviceSummary[categoryName].typeCount[itemType] =
  //               (serviceSummary[categoryName].typeCount[itemType] || 0) + 1;
  //           }
  //           // if (
  //           //   item.total >
  //           //   serviceSummary[categoryName].highestCostingService.cost
  //           // ) {
  //           //   serviceSummary[categoryName].highestCostingService = {
  //           //     type: item.desc,
  //           //     cost: item.total,
  //           //   };
  //           // }

  //           const currentCost = Number(costObj.total || costObj.labour || 0);

  //           if (currentCost > serviceSummary[categoryName].highestCostingService.cost) {
  //             serviceSummary[categoryName].highestCostingService = {
  //               type: serviceItemId,
  //               cost: currentCost,
  //             };
  //           }
  //         }
  //       });
  //     }
  //   });
  //   const result = Object.keys(serviceSummary)?.map(category => {
  //     const { totalCost, serviceCount, typeCount, highestCostingService } =
  //       serviceSummary[category];
  //     const averageCost = serviceCount > 0 ? totalCost / serviceCount : 0;
  //     console.log('typeCount', totalCost, serviceCount, typeCount, highestCostingService);
  //     const mostFrequentServiceType = Object.keys(typeCount).reduce((a, b) =>
  //       typeCount[a] > typeCount[b] ? a : b
  //     );
  //     //  console.log(mostFrequentServiceType,this.getItemName(mostFrequentServiceType),category )
  //     return {
  //       category: category,
  //       avgCost: `${averageCost}`,
  //       frequentService: this.getItemName(mostFrequentServiceType),
  //       highestCostingService: this.getItemName(highestCostingService.type),
  //     };
  //   });
  //   // console.log(result);
  //   this.trends = result;
  // }

  calculateTrend(data: any) {

    const summary: any = {};

    data.forEach((entry: any) => {

      if (!Array.isArray(entry.serviceList)) return;

      entry.serviceList.forEach((service: any) => {

        const obj = service.selectedObjs?.[0];
        if (!obj) return;

        const itemType = (obj.itemType || '').toLowerCase();

        let categoryName = '';
        let typeName = '';
        let serviceItemId = '';
        if (itemType.includes('fault') || itemType.includes('issue')) {

          serviceItemId = obj.id;

          const fault = this.faultData.find(
            (f: any) => f.id === serviceItemId
          );
          if (!fault) return;

          const category = this.categoryData.find(
            (c: any) => c.id === fault.issueType
          );
          if (!category) return;

          categoryName = category.categoryName;
          typeName = obj.desc?.trim();
        }
        else if (itemType.includes('schedule') || itemType.includes('service')) {

          serviceItemId = obj.itemName;

          const serviceItem = this.categoryItems.find(
            (i: any) => i.id === serviceItemId
          );
          if (!serviceItem) return;

          const category = this.categoryData.find(
            (c: any) => c.id === serviceItem.categoryId
          );
          if (!category) return;

          categoryName = category.categoryName;
          typeName = serviceItem.itemName;
        }

        else {
          return;
        }

        if (!summary[categoryName]) {
          summary[categoryName] = {
            totalCost: 0,
            count: 0,
            typeMap: {},
            highest: { type: '', cost: 0 }
          };
        }

        const cost = this.getServiceCost(service);

        summary[categoryName].totalCost += cost;
        summary[categoryName].count++;

        summary[categoryName].typeMap[typeName] =
          (summary[categoryName].typeMap[typeName] || 0) + 1;

        if (cost > summary[categoryName].highest.cost) {
          summary[categoryName].highest = {
            type: typeName,
            cost
          };
        }

      });

    });

    this.trends = Object.keys(summary).map(category => {

      const dataObj = summary[category];

      let mostFrequent = '';

      const keys = Object.keys(dataObj.typeMap);

      if (keys.length > 0) {
        mostFrequent = keys.reduce((a, b) =>
          dataObj.typeMap[a] > dataObj.typeMap[b] ? a : b
        );
      }

      return {
        category,
        avgCost: (dataObj.totalCost / dataObj.count).toFixed(2),
        frequentService: mostFrequent,
        highestCostingService: dataObj.highest.type
      };

    });

    console.log("FINAL TRENDS", this.trends);
  }

  vehicleBreakdown(data: any) {
    const result = Object.entries(
      data.reduce((acc: any, element: any) => {

        console.log("this.vehicleList", this.vehicleList);
        const vehicle = this.vehicleList.find(
          (x: any) => x.id === element?.selectedVehicle
        );
        if (!vehicle) return acc;
        console.log("vehicle Data", vehicle);
        console.log("vehicleTypeMasterData", this.vehicleTypeMasterData);
        const vtm = this.vehicleTypeMasterData.find(
          (x: any) => x.id === vehicle?.vehicleTypeMaster
        );
        if (!vtm) return acc;
        console.log("vtm Data", vtm);
        let categoryFilterData = this.vehicleCategory.find((data: any) => data.id == vtm?.categoryId)
        // const category = vtm?.categoryId;
        if (!categoryFilterData?.value) return acc;
        const category = categoryFilterData?.value;

        console.log("categoryName is", category);

        if (!acc[category]) {
          acc[category] = 0;
        }
        // acc[category] += element.serviceList?.reduce(
        //   (sum: any, service: any) => {
        //     const costObj = service.selectedObjs?.[0] || {};
        //     sum + Number(costObj.total || costObj.labour || 0),0
        //   }

        //     //sum + (service.total || 0),

        // );
        acc[category] += element.serviceList.reduce(
          (sum: number, service: any) => sum + this.getServiceCost(service),
          0
        );


        return acc;
      }, {})
    ).map(([category, totalCost]) => ({ category, totalCost }));
    this.vehicleBreakDown = result;
  }

  private getServiceDate(service: any): Date | null {
    return (
      service.serviceDate?.toDate?.() ||
      service.refDate?.toDate?.() ||
      service.dateReported?.toDate?.() ||
      null
    );
  }


  calculateKPI(data: any) {
    console.log("Maintenance Data", data);
    const result = data.reduce((acc: any, element: any) => {

      const vehicle = this.vehicleList.find(
        (x: any) => x.id === element?.selectedVehicle
      );

      if (!vehicle) return acc;

      if (!acc[vehicle.numberPlate]) {
        acc[vehicle.numberPlate] = {
          totalCost: 0,
          count: 0,
        };
      }

      acc[vehicle.numberPlate].totalCost +=
        element.serviceList.reduce(
          (sum: number, service: any) => sum + this.getServiceCost(service),
          0
        );

      acc[vehicle.numberPlate].count++;

      return acc;

    }, {});



    const results: any = Object.entries(result).map(
      ([key, value]: [string, any]) => ({
        vehicleNumber: key,
        averageCost: value.totalCost.toFixed(2),
      })
    );



    const totalVehicles = Object.keys(result).length;

    const totalCost = results.reduce(
      (sum: any, item: any) => sum + parseFloat(item.averageCost),
      0
    );

    let plannedCount = 0;
    let unplannedCount = 0;

    data.forEach((entry: any) => {

      if (entry.serviceList) {

        entry.serviceList.forEach((service: any) => {

          const type =
            service.itemType ||
            service.selectedObjs?.[0]?.itemType ||
            service.scheduleType ||
            '';

          const normalizedType = type.toLowerCase();

          if (
            normalizedType.includes('schedule') ||
            normalizedType.includes('planned')
          ) {
            plannedCount++;
          } else {
            unplannedCount++;
          }

        });

      }

    });

    const totalCount = plannedCount + unplannedCount;

    const plannedPercentage =
      totalCount > 0 ? ((plannedCount / totalCount) * 100).toFixed(2) : 0;

    const unplannedPercentage =
      totalCount > 0 ? ((unplannedCount / totalCount) * 100).toFixed(2) : 0;



    const vehicleDates: any = {};

    data.forEach((entry: any) => {

      const vehicleId = entry.selectedVehicle;

      if (!entry.serviceDate?.seconds) return;

      // Firestore timestamp → JS date
      const date = new Date(entry.serviceDate.seconds * 1000);

      if (!vehicleDates[vehicleId]) {
        vehicleDates[vehicleId] = [];
      }

      vehicleDates[vehicleId].push(date);

    });


    let totalDays = 0;
    let intervalCount = 0;

    Object.values(vehicleDates).forEach((dates: any) => {

      if (dates.length < 2) return;

      dates.sort((a: any, b: any) => a.getTime() - b.getTime());

      for (let i = 1; i < dates.length; i++) {

        const diff =
          (dates[i].getTime() - dates[i - 1].getTime()) /
          (1000 * 60 * 60 * 24);

        totalDays += diff;
        intervalCount++;

      }

    });

    const avgTime =
      intervalCount > 0 ? (totalDays / intervalCount).toFixed(2) : "0";

    this.kpi['plannedPercentage'] = plannedPercentage;
    this.kpi['unplannedPercentage'] = unplannedPercentage;
    this.kpi['avgCost'] = (totalCost / totalVehicles).toFixed(2);
    this.kpi['avgTime'] = avgTime;

  }

  // getItemName(item: any) {
  //   return this.categoryItems.find((x: any) => x.id === item)?.itemName ?? '';
  // }
  getItemName(itemId: any) {
    return this.categoryItems.find((x: any) => x.id === itemId)?.itemName ?? '';
  }
  formatCurrency(amount: number): string {
    if (!amount) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  }

  getBreakdownTotal(key: string): number {
    if (!this.reportData?.data?.breakdown) return 0;
    return this.reportData?.data.breakdown.reduce((sum: any, activity: any) => sum + (activity[key] || 0), 0);
  }
}
