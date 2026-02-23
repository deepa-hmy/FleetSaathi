import { Component } from '@angular/core';
import { TyreDashboardService } from './tyre-dashboard.service';
import { firstValueFrom } from 'rxjs';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { Timestamp } from '@angular/fire/firestore';

@Component({
  selector: 'app-tyre-dashboard',
  templateUrl: './tyre-dashboard.component.html',
  styleUrls: ['./tyre-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TyreDashboardComponent {
  currentDate = new Date();
  startDate: any = new Date(this.currentDate);
  endDate: any = this.currentDate.toISOString().split('T')[0];
  idleCount: number = 0;
  onVehilce: number = 0;
  inMaintenance: number = 0;
  damageScrap: number = 0;
  totalTyres: number = 0;
  yearCount: any = new Array(12).fill(0);
  categoriesYear: any;
  tyreCatData: any;
  tyreData: any = [];
  tyreBrands: any = [];
  tyreModals: any = [];
  tyreSizeData: any = [];
  tyreBreakUpData: any[] = [];
  tyreScrapData: any[] = [];


  constructor(private tyreDashboardService: TyreDashboardService) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];

  }

  async ngOnInit() {
    await this.setUpOfData()

  }


  async setUpOfData() {
    this.tyreData = await firstValueFrom(this.tyreDashboardService.getAllTyreData());
    this.totalTyres = this.tyreData.length;   // ✅ ADD THIS
    this.tyreBrands = await firstValueFrom(this.tyreDashboardService.getAllTyreBrands());
    this.tyreModals = await firstValueFrom(this.tyreDashboardService.getAllTyreModals());
    this.tyreSizeData = await firstValueFrom(this.tyreDashboardService.getAllTyreSize());
    this.tyreScrapData = await firstValueFrom(this.tyreDashboardService.getAllTyreScrap());
    console.log("tyreData", this.tyreData);
    console.log("tyreBrands", this.tyreBrands);
    console.log("tyreModals", this.tyreModals);
    console.log("tyreSizeData", this.tyreSizeData);

    await this.getAllStatus()
  }

  async onDateChange() {
    await this.getAllStatus();
  }


  // async getAllStatus() {
  //   console.log("this.startDate", this.startDate);
  //   console.log("this.endDate", this.endDate);
  //   console.log("new Date this.startDate", new Date(this.startDate));
  //   console.log("new Date this.endDate", new Date(this.endDate));


  // let filterdTyreData = this.tyreData.filter((x: any) => {
  //   const purchaseDate = x?.purchaseDate instanceof Timestamp
  //     ? x.purchaseDate?.toDate()
  //     : x?.purchaseDate;

  //   const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : null;
  //   const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : null;
  //   const purchaseDateOnly = purchaseDate ? new Date(purchaseDate.setHours(0, 0, 0, 0)) : null;

  //   return (
  //     purchaseDateOnly &&
  //     (!startDateOnly || purchaseDateOnly >= startDateOnly) &&
  //     (!endDateOnly || purchaseDateOnly <= endDateOnly)
  //   );
  // });
  // console.log("filterdTyreData", filterdTyreData);

  //   this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
  //   this.yearCount = new Array(this.categoriesYear.length).fill(0);

  //   this.tyreCatData= this.tyreSizeData.map((item: any) =>
  //     item.sizeCode
  //   );
  //   console.log("tyreCatData", this.tyreCatData);

  //   await this.tyreBySizeBreakUp(this.tyreData)
  //   await this.tyreCounts(this.tyreData)

  // }
  async getAllStatus() {
    const filteredData = this.tyreData;

    this.tyreCatData = this.tyreSizeData.map((x: any) => x.sizeCode);

    await this.tyreBySizeBreakUp(filteredData);
    await this.tyreCounts(filteredData);
  }


  filterByDate(data: any[]) {
    const start = new Date(this.startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(this.endDate);
    end.setHours(23, 59, 59, 999);

    return data.filter((x: any) => {
      let d =
        x.purchaseDate instanceof Timestamp
          ? x.purchaseDate.toDate()
          : x.purchaseDate;

      d = new Date(d);
      d.setHours(0, 0, 0, 0);

      return d >= start && d <= end;
    });
  }

  tyreCounts(data: any[]) {
    this.totalTyres = this.tyreData.length;
    this.idleCount = 0;
    this.onVehilce = 0;
    this.inMaintenance = 0;
    const scrapIds = this.tyreScrapData.map(x => x.tyre);
    data.forEach((item) => {
      console.log("STATUS:", item.tyreStatus);
      if (scrapIds.includes(item.id)) return;

      if (item.status === 'InStock') {
        this.idleCount++;
      }
      else if (item.status === 'Mounted') {
        this.onVehilce++;
      }
      else if (item.status === 'Maintenance') {
        this.inMaintenance++;
      }
  });
    this.damageScrap = this.tyreScrapData.length;
console.log("Total Tyres:", this.totalTyres);
console.log("idleCount", this.idleCount);
console.log("onVehilce", this.onVehilce);
console.log("inMaintenance", this.inMaintenance);
console.log("damageScrap", this.damageScrap);
  }

  // async tyreBySizeBreakUp(data: any[]){
  //   data.forEach(async(item) => {
  //     const tyreBrand = await this.getNameById(item?.brandId, 'brand');
  //     const tyreModel = await this.getNameById(item?.modelId, 'model');
  //     const tyreSize = await this.getNameById(item?.size, 'size');
  //     if (tyreBrand && tyreModel) {

  //       let purchaseDate: any = item?.purchaseDate instanceof Timestamp ? item?.purchaseDate?.toDate() : item?.purchaseDate;
  //       purchaseDate = new Date(purchaseDate);
  //       purchaseDate.setHours(0, 0, 0, 0);
  //         const startMonth = new Date(this.startDate).getMonth();
  //         const reportMonth = purchaseDate.getMonth();

  //         // Calculate correct month index
  //         const monthIndex = (reportMonth >= startMonth)
  //           ? reportMonth - startMonth
  //           : 12 - startMonth + reportMonth;

  //         if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
  //           this.yearCount[monthIndex]++;
  //         }
  //     }
  //   });
  // }

  // async tyreBySizeBreakUp(data: any[]) {
  //   let tyreSizeData = this.tyreSizeData.map((item: any) =>
  //     item.sizeCode
  //   );
  //   console.log("tyreSizeData",tyreSizeData);

  //   this.tyreBreakUpData = [];

  //   await Promise.all(
  //     data.map(async (item) => {
  //       const tyreBrand = await this.getNameById(item?.brandId, 'brand');
  //       const tyreSize = await this.getNameById(item?.size, 'size');

  //       if (tyreBrand && tyreSize) {
  //         let purchaseDate: any = item?.purchaseDate instanceof Timestamp
  //           ? item?.purchaseDate?.toDate()
  //           : item?.purchaseDate;

  //         purchaseDate = new Date(purchaseDate);
  //         purchaseDate.setHours(0, 0, 0, 0);

  //         // Correctly calculate month index based on date range
  //         const startYear = new Date(this.startDate).getFullYear();
  //         const startMonth = new Date(this.startDate).getMonth();
  //         const purchaseYear = purchaseDate.getFullYear();
  //         const purchaseMonth = purchaseDate.getMonth();

  //         const monthIndex = (purchaseYear - startYear) * 12 + (purchaseMonth - startMonth);

  //         if (monthIndex >= 0 && monthIndex < this.tyreBreakUpData.length) {
  //           const monthEntry = this.tyreBreakUpData[monthIndex];

  //           // Check for existing entry with brand + model + size
  //           const existingEntry = monthEntry.data.find(
  //             (entry: any) =>
  //               entry.brand === tyreBrand &&
  //               entry.size === tyreSize
  //           );

  //           if (existingEntry) {
  //             existingEntry.count += 1; // Increment count for duplicates
  //           } else {
  //             monthEntry.data.push({
  //               brand: tyreBrand,
  //               size: tyreSize,
  //               count: 1 // Initialize count as 1
  //             });
  //           }
  //         }
  //       }
  //     })
  //   );

  //   console.log("Final Tyre Data:", this.tyreBreakUpData);
  // }


  async tyreBySizeBreakUp(data: any[]) {
  this.tyreBreakUpData = [];

  await Promise.all(
    data.map(async (item) => {
      const tyreBrand = await this.getNameById(item?.brandId, 'brand');
      const tyreSize = await this.getNameById(item?.size, 'size');

      if (tyreBrand && tyreSize) {
        let entry = this.tyreBreakUpData.find((entry) => entry.size === tyreSize);

        if (!entry) {
          entry = { size: tyreSize, data: [] };
          this.tyreBreakUpData.push(entry);
        }

        const existingEntry = entry.data.find((e: any) => e.brand === tyreBrand);

        if (existingEntry) {
          existingEntry.count += 1;
        } else {
          entry.data.push({
            brand: tyreBrand,
            count: 1,
          });
        }
      }
    })
  );

  console.log("Final Tyre Data:", this.tyreBreakUpData);
}




getNameById(id: any, type: string) {
  if (type == 'brand') {
    let brand = this.tyreBrands.find((item: any) => item.id == id);
    console.log("brand", brand);
    return brand?.value
  }
  else if (type == 'model') {
    let model = this.tyreModals.find((item: any) => item.id == id);
    console.log("model", model);
    return model?.value
  }
  else if (type == 'size') {
    let size = this.tyreSizeData.find((item: any) => item.id == id);
    console.log("size", size);
    return size?.sizeCode
  }
}













getMonthDifference(startDate: string, endDate: string): string[] {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const months: string[] = [];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  while (start <= end) {
    months.push(monthNames[start.getMonth()]); // Add month name to array
    start.setMonth(start.getMonth() + 1);      // Move to next month
  }

  return months;
}

}
