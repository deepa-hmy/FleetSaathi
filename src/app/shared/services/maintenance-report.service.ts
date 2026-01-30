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
    const data = await this.reportNewService.getIssueEntryData(startDate, endDate);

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
  try {
    const breakdown = (data || []).reduce((acc: any[], item: any) => {

      if (Array.isArray(item?.serviceList)) {
        item.serviceList.forEach((service: any) => {

          const total = Number(service?.total || 0);
          const itemType = service?.itemType || '';

          const categoryItem = this.categoryItems?.find((x: any) => x.id === service?.desc);
          const categoryFault = this.faultData?.find((x: any) => x.id === service?.id);

          const cat = this.categoryData?.find((c: any) =>
            (categoryItem && c.id === categoryItem.categoryId) ||
            (categoryFault && c.id === categoryFault.issueType)
          );

          const category = cat?.categoryName ?? '-';
          if (!category || category === 'undefined') return;

          let existingEntry = acc.find((e: any) => e.category === category);

          if (!existingEntry) {
            existingEntry = {
              category,
              serviceTotal: 0,
              serviceCount: 0,
              faultTotal: 0,
              faultCount: 0,
            };
            acc.push(existingEntry);
          }
          if (itemType === 'Unschedule' || itemType === 'Schedule') {
            existingEntry.serviceTotal += total;
            existingEntry.serviceCount += 1;
          } else if (itemType === 'Open Issue' || itemType === 'New Issue') {
            existingEntry.faultTotal += total;
            existingEntry.faultCount += 1;
          }
        });
      }

      return acc;
    }, []);

    const totalServiceCost = breakdown.reduce((sum: number, x: any) => sum + Number(x.serviceTotal || 0), 0);
    const totalFaultCost = breakdown.reduce((sum: number, x: any) => sum + Number(x.faultTotal || 0), 0);

    this.breakdownByServicesFaults = breakdown.map((x: any) => ({
      ...x,
      serviceAvg: totalServiceCost > 0 ? ((x.serviceTotal / totalServiceCost) * 100).toFixed(2) : "0.00",
      faultAvg: totalFaultCost > 0 ? ((x.faultTotal / totalFaultCost) * 100).toFixed(2) : "0.00",
    }));

  } catch (err) {
    this.breakdownByServicesFaults = []; // 
  }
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
      const serviceTotal = Number(service?.total || 0);
      if (!isFinite(serviceTotal)) return;

      total += serviceTotal;

      if (!costliestService[vehicleId] || serviceTotal > costliestService[vehicleId]) {
        costliestService[vehicleId] = serviceTotal;
      }

      if (!serviceFrequency[vehicleId]) {
        serviceFrequency[vehicleId] = {};
      }

      const categoryItem = this.categoryItems?.find((x: any) => x.id === service.desc);
      const categoryFault = this.faultData?.find((x: any) => x.id === service.id);

      const cat = this.categoryData.find(
        (c: any) =>
          (categoryItem && c.id === categoryItem.categoryId) ||
          (categoryFault && c.id === categoryFault.issueType)
      );

      const category = cat?.categoryName;
      if (!category) return;

      serviceFrequency[vehicleId][category] =
        (serviceFrequency[vehicleId][category] || 0) + 1;
    });

    if (!totals[vehicleId]) totals[vehicleId] = { total: 0 };
    totals[vehicleId].total += total;
  });

  // ⭐ SAME AS PDF
  const validVehicles = Object.keys(totals).filter(
    vid => isFinite(totals[vid].total) && totals[vid].total > 0
  );

  const totalCost = validVehicles.reduce(
    (sum, vid) => sum + totals[vid].total,
    0
  );

  const result = validVehicles.map(vehicleId => {
    const vehicle = this.vehicleList.find((x: any) => x.id === vehicleId);
    const frequency = serviceFrequency[vehicleId] || {};

    let maxCount = 0;
    const mostFrequentServices: string[] = [];

    for (const serviceType in frequency) {
      if (frequency[serviceType] > maxCount) {
        maxCount = frequency[serviceType];
        mostFrequentServices.length = 0;
        mostFrequentServices.push(serviceType);
      } else if (frequency[serviceType] === maxCount) {
        mostFrequentServices.push(serviceType);
      }
    }

    return {
      vehicleId,
      total: totals[vehicleId].total,
      mostFrequentServices: mostFrequentServices.join(', '),
      numberPlate: vehicle?.numberPlate || null,
      percentage: totalCost
        ? ((totals[vehicleId].total / totalCost) * 100).toFixed(2)
        : "0.00",
      costliestService: costliestService[vehicleId] || 0,
    };
  });

  this.breakdownByVehicles = result;
}


  async breakdownByCategory(data: any) {
    const breakdown = await data.reduce((acc: any, item: any) => {
      if (Array.isArray(item.serviceList)) {
        item.serviceList?.forEach((service: any) => {
          const { parts, labour, total } = service;
          const categoryItem = this.categoryItems?.find(
            (item: any) => item.id === service.desc
          );
          const categoryFault = this.faultData?.find(
            (item: any) => item.id === service.id
          );
          const cat = this.categoryData.find(
            (item: any) =>
              (categoryItem && item.id === categoryItem.categoryId) ||
              (categoryFault && item.id === categoryFault.issueType)
          );
          const category = cat ? cat.categoryName : '-';
          const existingService = acc.find(
            (entry: any) => entry.category === category
          );
          if (existingService) {
            existingService.totalPartCost += parts;
            existingService.totalLabourCost += labour;
            // existingService.total += total;
            const safeNum = (v: any) => Number(v) || 0;
            existingService.total += safeNum(total);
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
          acc.totalLabourCost += item.serviceList.reduce(
            (sum: any, { labour = 0 }) => sum + labour,
            0
          );
          acc.totalPartCost += item.serviceList.reduce(
            (sum: any, { parts = 0 }) => sum + parts,
            0
          );
          acc.totalCost += item.serviceList.reduce(
            (sum: any, { total = 0 }) => sum + total,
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

      const data = await this.reportNewService.getIssueEntryData(startDate, endDate);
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

  calculateTotal(data: any[]) {
    const totalVehicles = this.vehicleList.length;

    const acc = data.reduce(
      (a: any, item: any) => {
        if (item?.selectedVehicle && !a.uniqueVehicles.has(item.selectedVehicle)) {
          a.uniqueVehicles.add(item.selectedVehicle);
        }

        if (Array.isArray(item.serviceList)) {
          a.totalServicesCount += item.serviceList.length;
          a.totalMaintenanceCost += item.serviceList.reduce(
            (sum: number, s: any) => sum + this.toNumber(s?.total),
            0
          );
        }

        return a;
      },
      {
        uniqueVehicles: new Set<string>(),
        totalServicesCount: 0,
        totalMaintenanceCost: 0,
      }
    );

    this.overview = {
      totalVehicles,
      totalUniqueVehicless: acc.uniqueVehicles.size,
      totalServicesCount: acc.totalServicesCount,
      totalMaintenanceCost: acc.totalMaintenanceCost,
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


  async activityBreakdown(data: any[]) {
    const map = new Map<
      string,
      { category: string; totalPartCost: number; totalLabourCost: number; total: number; count: number }
    >();

    data.forEach((item: any) => {
      if (!Array.isArray(item?.serviceList)) return;

      item.serviceList.forEach((service: any) => {
        const category = this.getCategoryName(service);

        const parts = this.toNumber(service?.parts);
        const labour = this.toNumber(service?.labour);
        const total = this.toNumber(service?.total);

        if (!map.has(category)) {
          map.set(category, {
            category,
            totalPartCost: 0,
            totalLabourCost: 0,
            total: 0,
            count: 0,
          });
        }

        const row = map.get(category)!;
        row.totalPartCost += parts;
        row.totalLabourCost += labour;
        row.total += total;
        row.count += 1;
      });
    });
    const result = Array.from(map.values()).filter((x) => x.category !== '-');

    this.breakdown = result;
  }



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

  calculateTrend(data: any[]) {
    const serviceSummary: any = {};

    data.forEach((record: any) => {
      if (!Array.isArray(record?.serviceList)) return;

      record.serviceList.forEach((service: any) => {
        const categoryName = this.getCategoryName(service);
        if (categoryName === '-') return;

        if (!serviceSummary[categoryName]) {
          serviceSummary[categoryName] = {
            totalCost: 0,
            serviceCount: 0,
            typeCount: {},
            highestCostingService: { type: null, cost: 0 },
          };
        }

        serviceSummary[categoryName].totalCost += this.toNumber(service?.total);
        serviceSummary[categoryName].serviceCount++;

        const itemType = service?.desc;
        if (itemType) {
          serviceSummary[categoryName].typeCount[itemType] =
            (serviceSummary[categoryName].typeCount[itemType] || 0) + 1;
        }

        if (this.toNumber(service?.total) > serviceSummary[categoryName].highestCostingService.cost) {
          serviceSummary[categoryName].highestCostingService = {
            type: service?.desc,
            cost: this.toNumber(service?.total),
          };
        }
      });
    });

    this.trends = Object.keys(serviceSummary).map((category: string) => {
      const { totalCost, serviceCount, typeCount, highestCostingService } =
        serviceSummary[category];

      const averageCost = serviceCount > 0 ? totalCost / serviceCount : 0;

      const mostFrequentServiceType = Object.keys(typeCount).reduce((a, b) =>
        typeCount[a] > typeCount[b] ? a : b
      );

      return {
        category,
        avgCost: `${averageCost}`,
        frequentService: this.getItemName(mostFrequentServiceType),
        highestCostingService: this.getItemName(highestCostingService.type),
      };
    });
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

  vehicleBreakdown(data: any[]) {
    const acc: Record<string, number> = {};

    data.forEach((element: any) => {
      const vehicle = this.vehicleList.find((x: any) => x.id === element?.selectedVehicle);
      if (!vehicle) return;

      const vtm = this.vehicleTypeMasterData.find(
        (x: any) => x.id === vehicle?.vehicleTypeMaster
      );
      if (!vtm) return;

      const categoryRow = this.vehicleCategory.find((c: any) => c.id === vtm?.categoryId);
      const category = categoryRow?.value;
      if (!category) return;

      const totalCost = (element.serviceList || []).reduce(
        (sum: number, s: any) => sum + this.toNumber(s?.total),
        0
      );

      acc[category] = (acc[category] || 0) + totalCost;
    });

    this.vehicleBreakDown = Object.entries(acc).map(([category, totalCost]) => ({
      category,
      totalCost,
    }));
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

  calculateKPI(data: any[]) {
    const vehicleCostMap: any = {};

    let plannedCount = 0;
    let unplannedCount = 0;

    data.forEach((entry: any) => {
      const vehicle = this.vehicleList.find(
        (v: any) => v.id === entry?.selectedVehicle
      );

      if (!vehicle || !vehicle.numberPlate) return;

      if (!vehicleCostMap[vehicle.numberPlate]) {
        vehicleCostMap[vehicle.numberPlate] = {
          totalCost: 0,
          count: 0,
        };
      }
      if (Array.isArray(entry?.serviceList)) {
        entry.serviceList.forEach((service: any) => {
          const cost = this.toNumber(service?.total);

          vehicleCostMap[vehicle.numberPlate].totalCost += cost;
          vehicleCostMap[vehicle.numberPlate].count += 1;
          if ((service?.itemType || '') === 'Schedule') {
            plannedCount++;
          } else {
            // everything except Schedule = Unplanned
            unplannedCount++;
          }
        });
      }
    });

    const totalCount = plannedCount + unplannedCount;

    const plannedPercentage =
      totalCount > 0 ? ((plannedCount / totalCount) * 100).toFixed(2) : '0.00';

    const unplannedPercentage =
      totalCount > 0 ? ((unplannedCount / totalCount) * 100).toFixed(2) : '0.00';

    this.kpi['plannedPercentage'] = plannedPercentage;
    this.kpi['unplannedPercentage'] = unplannedPercentage;
    const vehicles = Object.keys(vehicleCostMap);
    const totalVehicles = vehicles.length;

    const totalCost = vehicles.reduce((sum: number, key: string) => {
      return sum + this.toNumber(vehicleCostMap[key]?.totalCost);
    }, 0);

    this.kpi['avgCost'] = totalVehicles > 0 ? totalCost / totalVehicles : 0;
  }



  getItemName(item: any) {
    return this.categoryItems.find((x: any) => x.id === item)?.itemName ?? '';
  }

}
