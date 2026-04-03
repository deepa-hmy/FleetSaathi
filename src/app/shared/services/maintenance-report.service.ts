import { Injectable } from '@angular/core';
import { ReportsService } from 'src/app/modules/report/report.service';
import { ReportService } from './report.service';
import { ServiceItemMasterService } from 'src/app/modules/service-item-master/service-item-master.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { ServiceCategoryMasterService } from 'src/app/modules/service-category-master/service-category-master.service';
import { ReportIssueEntryService } from 'src/app/modules/report-issue-entry/report-issue-entry.service';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MaintenanceReportService {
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
  tempVehicleList: any[] = [];
  vehicleCategory: any = [];

  constructor(
    public reportNewService: ReportsService,
    public reportService: ReportService,
    public serviceItemMasterService: ServiceItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public reportIssueEntryService: ReportIssueEntryService
  ) {
    this.vtmService.getVehicleCategories();
    this.initialize();
    const endDate = new Date(
      this.currentDate.getTime() - 180 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];
  }

  async ngOnInit() {
    try {
      this.initialize();

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }
  ngAfterViewInit() {
    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data;
    })

  }


  // async initialize() {
  //   try {
  //     const [vehicles, itemMasterData, categoryMasterData, faultData] =
  //       await Promise.all([
  //         this.getVehicles(),
  //         firstValueFrom(this.serviceItemMasterService.getAllItemMasterForReports()),
  //         firstValueFrom(this.categoryMasterService.getAllCategoryMasterForReports()),
  //         firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntryForReports()),
  //       ]);
  //     this.categoryItems = itemMasterData;
  //     this.categoryData = categoryMasterData;
  //     this.faultData = faultData;
  //   } catch (error) {
  //     console.error('Error during initialization:', error);
  //   }
  // }

  async initialize() {
    try {
      // ✅ force fresh data every time
      this.vehicleList = [];
      this.vehicleTypeMasterData = [];
      this.vehicleCategory = [];
      this.categoryItems = [];
      this.categoryData = [];
      this.faultData = [];

      // ✅ first load vehicle categories
      await firstValueFrom(this.vtmService.vehicleCategories$);
      this.vtmService.vehicleCategories$.subscribe((data: any) => {
        this.vehicleCategory = data || [];
      });

      // ✅ load everything properly (NO subscribe inside await)
      const [itemMasterData, categoryMasterData, faultData, vtmData, vehiclesData] =
        await Promise.all([
          firstValueFrom(this.serviceItemMasterService.getAllItemMasterForReports()),
          firstValueFrom(this.categoryMasterService.getAllCategoryMasterForReports()),
          firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntryForReports()),
          firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
          firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster()),
        ]);

      this.categoryItems = itemMasterData || [];
      this.categoryData = categoryMasterData || [];
      this.faultData = faultData || [];

      this.vehicleTypeMasterData = vtmData || [];

      // ✅ only active vehicles
      this.vehicleList = (vehiclesData || []).filter((vehicle: any) => {
        return (
          vehicle?.status === 'Active'
          // &&
          // this.vehicleTypeMasterData.some((vtm: any) => vtm.id === vehicle.vehicleTypeMaster)
        );
      });
    } catch (error) {
      console.error('Error during initialize():', error);
    }
  }



  getVehicleCategories() {
    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data;
    })
  }

  //  async getVehicles() {
  //   await this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
  //       this.vehicleRegisterService
  //         .getAllVehicleMaster()
  //         .subscribe((data2: any) => {
  //           this.vehicleTypeMasterData = data1;
  //           this.vehicleList = data2.filter((vehicle: any) => {
  //             return  vehicle.status==='Active' && data1.some((vtm: any) => {
  //               return vtm.id === vehicle.vehicleTypeMaster;
  //             });
  //           });
  //         });
  //     });
  //   }

  async getVehicles() {
    const data1: any = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster());
    const data2: any = await firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster());

    this.vehicleTypeMasterData = data1 || [];

    this.vehicleList = (data2 || []).filter((vehicle: any) => {
      return vehicle.status === 'Active' &&
        this.vehicleTypeMasterData.some((vtm: any) => vtm.id === vehicle.vehicleTypeMaster);
    });
  }




  // async getMaintenaceCostReport(startDate: any, endDate: any) {
  //   try {
  //     console.log('generate pdf', startDate, endDate);

  //     // Fetch issue entry data
  //     const data = await this.reportNewService.getIssueEntryData(startDate, endDate);
  //     console.log('data', data);

  //     // Ensure that you handle all the calculations correctly in parallel
  //     const promises = [
  //       this.calculateSummary(data),
  //       this.breakdownByCategory(data),
  //       this.breakdownByVehicle(data),
  //       this.breakdownByServiceFault(data),
  //     ];

  //     const results = await Promise.all(promises);

  //     const [summary, breakdownCategory, breakdownVehicle, breakdownServiceFault] = results;

  //     // Return the results in the expected format
  //     return {
  //       summary: this.totalSummary,
  //       breakdownCategory: this.breakdownByCategories,
  //       breakdownVehicle: this.breakdownByVehicles,
  //       breakdownServiceFault: this.breakdownByServicesFaults,
  //     };
  //   } catch (error) {
  //     console.log('error', error);
  //     return null;
  //   }
  // }

  async getMaintenaceCostReport(startDate: any, endDate: any) {
    try {
      const data = await this.reportNewService['getIssueEntryData'](startDate, endDate);

      await Promise.all([
        this.calculateSummary(data),
        this.breakdownByCategory(data),
        this.breakdownByVehicle(data),
        this.breakdownByServiceFault(data),
      ]);

      return {
        summary: this.totalSummary ?? {},
        breakdownCategory: (this.breakdownByCategories ?? []).filter((x: any) => x?.category && x?.category !== 'undefined'),
        breakdownVehicle: (this.breakdownByVehicles ?? []).filter((x: any) => x?.vehicleId && x?.numberPlate),
        breakdownServiceFault: (this.breakdownByServicesFaults ?? []).filter((x: any) => x?.category && x?.category !== 'undefined'),
      };

    } catch (error) {
      return {
        summary: {},
        breakdownCategory: [],
        breakdownVehicle: [],
        breakdownServiceFault: [],
      };
    }
  }




  // async breakdownByServiceFault(data: any) {
  //   const breakdown = await data.reduce((acc: any, item: any) => {
  //     if (Array.isArray(item.serviceList)) {
  //       item.serviceList?.forEach((service: any) => {
  //         const { total, itemType } = service;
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
  //         const category = cat ? cat.categoryName : '-';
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
  //     (sum: any, entry: any) => sum + entry.faultTotal,
  //     0
  //   );
  //   const breakdownWithPercentage = breakdown.map((entry: any) => ({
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


  // async breakdownByVehicle(data: any) {
  //   const totals: any = {};
  //   const serviceFrequency: any = {};
  //   const costliestService: any = {};
  //   data.forEach((item: any) => {
  //     const vehicleId = item.selectedVehicle;
  //     let total = 0;
  //     item.serviceList?.forEach((service: any) => {
  //       total += service.total;
  //       if (
  //         !costliestService[vehicleId] ||
  //         service.total > costliestService[vehicleId]
  //       ) {
  //         costliestService[vehicleId] = service.total;
  //       }
  //       if (!serviceFrequency[vehicleId]) {
  //         serviceFrequency[vehicleId] = {};
  //       }
  //       const categoryItem = this.categoryItems?.find(
  //         (item: any) => item.id === service.desc
  //       );
  //       const categoryFault = this.faultData?.find(
  //         (item: any) => item.id === service.id
  //       );
  //       const cat = this.categoryData.find(
  //         (item: any) =>
  //           (categoryItem && item.id === categoryItem.categoryId) ||
  //           (categoryFault && item.id === categoryFault.issueType)
  //       );
  //       const category = cat ? cat.categoryName : '-';
  //       serviceFrequency[vehicleId][category] =
  //         (serviceFrequency[vehicleId][category] || 0) + 1;
  //     });
  //     if (!totals[vehicleId]) {
  //       totals[vehicleId] = { total: 0 };
  //     }
  //     totals[vehicleId].total += total;
  //   });
  //   const totalCost: any = Object.values(totals).reduce(
  //     (sum, total: any) => sum + total.total,
  //     0
  //   );
  //   const result = Object.keys(totals).map(vehicleId => {
  //     const vehicle = this.vehicleList.find((x: any) => x.id === vehicleId);
  //     const frequency = serviceFrequency[vehicleId];
  //     let maxCount = 0;
  //     const mostFrequentServices = [];
  //     for (const serviceType in frequency) {
  //       if (frequency[serviceType] > maxCount) {
  //         maxCount = frequency[serviceType];
  //         mostFrequentServices.length = 0;
  //         mostFrequentServices.push(serviceType);
  //       } else if (frequency[serviceType] === maxCount) {
  //         mostFrequentServices.push(serviceType);
  //       }
  //     }
  //     return {
  //       vehicleId: vehicleId,
  //       total: totals[vehicleId].total,
  //       mostFrequentServices: mostFrequentServices.join(', '),
  //       numberPlate: vehicle ? vehicle.numberPlate : null,
  //       percentage: totalCost
  //         ? ((totals[vehicleId].total / totalCost) * 100).toFixed(2)
  //         : '0.00',
  //       costliestService: costliestService[vehicleId] || 0, // Add costliest service
  //     };
  //   });
  //   this.breakdownByVehicles = result;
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
        const obj = service.selectedObjs?.[0] || {};
        const serviceItemId = obj.itemName;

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
        const serviceName = categoryItem?.itemName;

        if (!serviceName) return;

        serviceFrequency[vehicleId][serviceName] =
          (serviceFrequency[vehicleId][serviceName] || 0) + 1;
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

          const parts = Number(costObj.parts || costObj.totalPartRate || 0);
          const labour = Number(costObj.labour || costObj.totalLabourRate || 0);
          const total = this.getServiceCost(service);

          //==
          const obj = service.selectedObjs?.[0] || {};
          const itemType = (obj.itemType || '').toLowerCase();

          let cat: any;

          if (itemType.includes('schedule') || itemType.includes('service')) {

            const serviceItem = this.categoryItems.find(
              (i: any) => i.id === obj.itemName
            );

            cat = this.categoryData.find(
              (c: any) => c.id === serviceItem?.categoryId
            );

          } else if (itemType.includes('fault') || itemType.includes('issue')) {

            const fault = this.faultData.find(
              (f: any) => f.id === obj.id
            );

            cat = this.categoryData.find(
              (c: any) => c.id === fault?.issueType
            );

          }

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
              return sum + Number(costObj.labour || costObj.totalLabourRate || 0);
            },
            0
          );

          acc.totalPartCost += item.serviceList.reduce(
            (sum: number, service: any) => {
              const costObj = service.selectedObjs?.[0] || {};
              return sum + Number(costObj.parts || costObj.totalPartRate || 0);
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



  ///Maintenance Summary Report//




  private toNumber(v: any): number {
    const n = Number(v);
    return isNaN(n) ? 0 : n;
  }

  private safeText(v: any, fallback = '-'): string {
    if (v === null || v === undefined) return fallback;
    const s = String(v).trim();
    return s === '' ? fallback : s;
  }

  private getCategoryName(service: any): string {
    const categoryItem = this.categoryItems?.find((x: any) => x.id === service?.desc);
    const categoryFault = this.faultData?.find((x: any) => x.id === service?.id);

    const cat = this.categoryData?.find(
      (c: any) =>
        (categoryItem && c.id === categoryItem.categoryId) ||
        (categoryFault && c.id === categoryFault.issueType)
    );

    return this.safeText(cat?.categoryName, '-');
  }

  // async getMaintenaceSummaryReport(startDate: any, endDate: any) {
  //   try {

  //     console.log('generate pdf', startDate, endDate);

  //     // Fetch issue entry data
  //     const data = await this.reportNewService.getIssueEntryData(startDate, endDate);
  //     console.log('data', data);

  //     // Ensure that you handle all the calculations correctly in parallel
  //     // const promises = [
  //     //   this.calculateTotal(data),
  //     //   this.activityBreakdown(data),
  //     //   this.calculateTrend(data),
  //     //   this.vehicleBreakdown(data),
  //     //   this.calculateKPI(data),
  //     // ];

  //     // const results = await Promise.all(promises);

  //     const [overview, breakdown, trends, vehicleBreakDown, kpi] = filtered;

  //     // Return the results in the expected format
  //     return {
  //       overview: this.overview,
  //       breakdown: this.breakdown,
  //       trends: this.trends,
  //       vehicleBreakDown: this.vehicleBreakDown,
  //       kpi: this.kpi,
  //     };
  //   } catch (error) {
  //     console.log('error', error);
  //     return null;
  //   }
  // }

  async getMaintenaceSummaryReport(startDate: any, endDate: any) {
    try {
      await this.initialize();

      const data = await this.reportNewService['getIssueEntryData'](startDate, endDate);
      const filtered = (data || []).filter((res: any) => {
        const vehicle = this.vehicleList.find((v: any) => v.id === res.selectedVehicle);
        return vehicle && vehicle.status === 'Active';
      });

      await Promise.all([
        this.calculateTotal(filtered),
        this.activityBreakdown(filtered),
        this.calculateTrend(filtered),
        this.vehicleBreakdown(filtered),
        this.calculateKPI(filtered),
      ]);

      return {
        overview: this.overview,
        breakdown: this.breakdown,
        trends: this.trends,
        vehicleBreakDown: this.vehicleBreakDown,
        kpi: this.kpi,
      };
    } catch (error) {
      console.log('error', error);
      return null;
    }
  }


  // calculateTotal(data: any) {
  //   const { totalUniqueVehicles, totalServicesCount, totalMaintenanceCost } =
  //     data.reduce(
  //       (acc: any, item: any) => {
  //         if (!acc.totalUniqueVehicles.includes(item.selectedVehicle)) {
  //           acc.totalUniqueVehicles.push(item.selectedVehicle);
  //         }
  //         if (Array.isArray(item.serviceList)) {
  //           acc.totalServicesCount += item.serviceList.length;
  //           acc.totalMaintenanceCost += item.serviceList.reduce(
  //             (sum: any, service: any) => {
  //               return sum + (service.total || 0);
  //             },
  //             0
  //           );
  //         }
  //         return acc;
  //       },
  //       {
  //         totalUniqueVehicles: [],
  //         totalServicesCount: 0,
  //         totalMaintenanceCost: 0,
  //       }
  //     );
  //   const totalUniqueVehicless: any = totalUniqueVehicles.length;
  //   const totalVehicles = this.vehicleList.length;
  //   console.log(this.vehicleList)
  //   this.overview = {
  //     totalVehicles,
  //     totalUniqueVehicless,
  //     totalServicesCount,
  //     totalMaintenanceCost,
  //   };
  // }

  calculateTotal(data: any) {
    const { totalUniqueVehicles, totalServicesCount, totalMaintenanceCost } =
      data.reduce(
        (acc: any, item: any) => {
          if (!acc.totalUniqueVehicles.includes(item.selectedVehicle)) {
            acc.totalUniqueVehicles.push(item.selectedVehicle);
          }
          if (Array.isArray(item.serviceList)) {
            acc.totalServicesCount += item.serviceList.length;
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
  //         const { id, parts, labour, total } = service;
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
  //         console.log("this.categoryData find Name", cat);

  //         const category = cat ? cat?.categoryName : '-';
  //         const existingService = acc.find(
  //           (entry: any) => entry?.category === category
  //         );

  //         if (existingService) {
  //           existingService.totalPartCost += parts;
  //           existingService.totalLabourCost += labour;
  //           // existingService.total += total;
  //           const safeNum = (v: any) => Number(v) || 0;
  //           existingService.total += safeNum(total);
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
  //==



  // calculateTrend(data: any) {
  //   const serviceSummary: any = {};
  //   data.forEach((service: any) => {
  //     if (service.serviceList) {
  //       service.serviceList.forEach(async (item: any) => {
  //         const categoryItem = this.categoryItems.find(
  //           (catItem: any) => catItem.id === item.desc
  //         );
  //         const categoryFault = this.faultData?.find(
  //           (item: any) => item.id === service.id
  //         );
  //         if (categoryItem || categoryFault) {
  //           const category = this.categoryData.find(
  //             (item: any) =>
  //               (categoryItem && item.id === categoryItem.categoryId) ||
  //               (categoryFault && item.id === categoryFault.issueType)
  //           );
  //           const categoryName = category
  //             ? category.categoryName
  //             : categoryItem.category;
  //           if (!serviceSummary[categoryName]) {
  //             serviceSummary[categoryName] = {
  //               totalCost: 0,
  //               serviceCount: 0,
  //               typeCount: {},
  //               highestCostingService: { type: null, cost: 0 },
  //             };
  //           }
  //           serviceSummary[categoryName].totalCost += item.total || 0;
  //           serviceSummary[categoryName].serviceCount++;
  //           const itemType = item.id;
  //           if (itemType) {
  //             serviceSummary[categoryName].typeCount[itemType] =
  //               (serviceSummary[categoryName].typeCount[itemType] || 0) + 1;
  //           }
  //           if (
  //             item.total >
  //             serviceSummary[categoryName].highestCostingService.cost
  //           ) {
  //             serviceSummary[categoryName].highestCostingService = {
  //               type: item.desc,
  //               cost: item.total,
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
  //     const mostFrequentServiceType = Object.keys(typeCount).reduce((a, b) =>
  //       typeCount[a] > typeCount[b] ? a : b
  //     );
  //     console.log(highestCostingService);
  //     return {
  //       category: category,
  //       avgCost: `${averageCost}`,
  //       frequentService: this.getItemName(mostFrequentServiceType),
  //       highestCostingService: this.getItemName(highestCostingService.type),
  //     };
  //   });
  //   console.log(result);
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



  // vehicleBreakdown(data: any) {
  //   const result = Object.entries(
  //     data.reduce((acc: any, element: any) => {

  //       console.log("this.vehicleList", this.vehicleList);
  //       const vehicle = this.vehicleList.find(
  //         (x: any) => x.id === element?.selectedVehicle
  //       );
  //       console.log("vehicle Data", vehicle);
  //       console.log("vehicleTypeMasterData", this.vehicleTypeMasterData);
  //       const vtm = this.vehicleTypeMasterData.find(
  //         (x: any) => x.id === vehicle?.vehicleTypeMaster
  //       );
  //       console.log("vtm Data", vtm);
  //       let categoryFilterData = this.vehicleCategory.find((data: any) => data.id == vtm?.categoryId)
  //       // const category = vtm?.categoryId;
  //       const category = categoryFilterData?.value;
  //       console.log("categoryName is", category);

  //       if (!acc[category]) {
  //         acc[category] = 0;
  //       }
  //       acc[category] += element.serviceList?.reduce(
  //         (sum: any, service: any) => sum + (service.total || 0),
  //         0
  //       );
  //       return acc;
  //     }, {})
  //   ).map(([category, totalCost]) => ({ category, totalCost }));
  //   this.vehicleBreakDown = result;
  // }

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
        acc[category] += (element.serviceList || []).reduce(
          (sum: number, service: any) => sum + this.getServiceCost(service),
          0
        );


        return acc;
      }, {})
    ).map(([category, totalCost]) => ({ category, totalCost }));
    this.vehicleBreakDown = result;
  }


  // calculateKPI(data: any) {
  //   const result = data.reduce((acc: any, element: any) => {
  //     const vehicle = this.vehicleList.find(
  //       (x: any) => x.id === element?.selectedVehicle
  //     );
  //     if (!acc[vehicle?.numberPlate]) {
  //       acc[vehicle?.numberPlate] = {
  //         totalCost: 0,
  //         count: 0,
  //       };
  //     }
  //     acc[vehicle?.numberPlate].totalCost +=
  //       element.serviceList &&
  //       element.serviceList?.reduce(
  //         (sum: any, service: any) => sum + (service.total || 0),
  //         0
  //       );
  //     acc[vehicle?.numberPlate].count++;
  //     return acc;
  //   }, {});
  //   const results: any = Object.entries(result).map(
  //     ([key, value]: [string, any]) => ({
  //       vehicleNumber: key,
  //       averageCost: value.totalCost.toFixed(2),
  //       // averageCost: (value.totalCost / value.count).toFixed(2),
  //     })
  //   );
  //   const totalVehicles = Object.keys(result).length;
  //   const totalCost = results
  //     .reduce((sum: any, item: any) => sum + parseFloat(item.averageCost), 0)
  //     .toString();
  //   let plannedCount = 0;
  //   let unplannedCount = 0;
  //   data.forEach((entry: any) => {
  //     if (entry.serviceList) {
  //       entry.serviceList.forEach((service: any) => {
  //         if (service.itemType === 'Schedule') {
  //           plannedCount++;
  //         } else {
  //           // } else if (service.itemType === 'Unschedule Service') {
  //           unplannedCount++;
  //         }
  //       });
  //     }
  //   });
  //   const totalCount = plannedCount + unplannedCount;
  //   const plannedPercentage =
  //     totalCount > 0 ? ((plannedCount / totalCount) * 100).toFixed(2) : 0;
  //   const unplannedPercentage =
  //     totalCount > 0 ? ((unplannedCount / totalCount) * 100).toFixed(2) : 0;
  //   this.kpi['plannedPercentage'] = plannedPercentage;
  //   this.kpi['unplannedPercentage'] = unplannedPercentage;
  //   this.kpi['avgCost'] = totalCost / totalVehicles;
  // }


  calculateKPI(data: any) {
    const result = data.reduce((acc: any, element: any) => {
      const vehicle = this.vehicleList.find(
        (x: any) => x.id === element?.selectedVehicle
      );

      if (!vehicle) return acc;

      if (!acc[vehicle?.numberPlate]) {
        acc[vehicle?.numberPlate] = {
          totalCost: 0,
          count: 0,
        };
      }

      acc[vehicle.numberPlate].totalCost +=
        element.serviceList.reduce(
          (sum: number, service: any) => sum + this.getServiceCost(service),
          0
        );


      acc[vehicle?.numberPlate].count++;
      return acc;
    }, {});
    const results: any = Object.entries(result).map(
      ([key, value]: [string, any]) => ({
        vehicleNumber: key,
        averageCost: value.totalCost.toFixed(2),
        // averageCost: (value.totalCost / value.count).toFixed(2),
      })
    );
    const totalVehicles = Object.keys(result).length;
    const totalCost = results
      .reduce((sum: any, item: any) => sum + parseFloat(item.averageCost), 0)
      .toString();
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
    this.kpi['plannedPercentage'] = plannedPercentage;
    this.kpi['unplannedPercentage'] = unplannedPercentage;
    this.kpi['avgCost'] = totalCost / totalVehicles;
  }



  getItemName(item: any) {
    return this.categoryItems.find((x: any) => x.id === item)?.itemName ?? '';
  }

}
