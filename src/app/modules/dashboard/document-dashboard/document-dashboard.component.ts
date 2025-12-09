import { Component } from '@angular/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import { DocumentDashboardService } from './document-dashboard.service';
import { firstValueFrom } from 'rxjs';
import { Timestamp } from '@angular/fire/firestore';


@Component({
  selector: 'app-document-dashboard',
  templateUrl: './document-dashboard.component.html',
  styleUrls: ['./document-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DocumentDashboardComponent {
  currentDate = new Date();
  startDate: any = new Date(this.currentDate);
  endDate: any = this.currentDate.toISOString().split('T')[0];
  documentSceheduleData: any = [];
  filterdocumentSceheduleData: any = [];
  documentRenewalData: any = [];
  documentCategories: any = [];
  docTitles: any = [];
  activeCompliant: number = 0;
  expiredCount: number = 0;
  upForRenewal: number = 0;
  renewalCount: number = 0;
  totalDocLength: number = 0;
  yearCount: any = new Array(12).fill(0);
  yearCost: any = new Array(12).fill(0);
  categoriesYear: any;

  constructor(private documentDashboardService: DocumentDashboardService) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = endDate.toISOString().split('T')[0];

  }

  async ngOnInit() {
    await this.setUpOfData()

  }


  async setUpOfData() {
    this.docTitles = await firstValueFrom(this.documentDashboardService.getAllDocumentTiltes());
    this.documentSceheduleData = await firstValueFrom(this.documentDashboardService.getAllDocumentDashboard());
    this.documentRenewalData = await firstValueFrom(this.documentDashboardService.getAllDocumentRenewalData());
    await this.countSetup()
    await this.getAllStatus()
  }

  // onDateChange() {
  //   this.countSetup()
  //   this.getAllStatus();
  // }


  async countSetup() {
    this.activeCompliant = 0;
    this.expiredCount = 0;
    this.upForRenewal = 0;
    console.log("this.documentSceheduleData", this.documentSceheduleData);
    console.log("this.documentRenewalData", this.documentRenewalData);

    const currentDate = new Date();
    const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));

    const futureDate = new Date(currentDateOnly);
    futureDate.setDate(futureDate.getDate() + 30);

    this.filterdocumentSceheduleData = this.documentSceheduleData.filter((x: any) => {
      const nextRenewalDate = x?.nextRenewal instanceof Timestamp
        ? x.nextRenewal?.toDate()
        : x?.nextRenewal;

      // const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : null;
      // const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : null;
      // const nextRenewalOnly = nextRenewalDate ? new Date(nextRenewalDate.setHours(0, 0, 0, 0)) : null;

      // return (
      //   nextRenewalOnly &&
      //   (!startDateOnly || nextRenewalOnly >= startDateOnly) &&
      //   (!endDateOnly || nextRenewalOnly <= endDateOnly)
      // );
      return true; // show all data since date filter removed
    });

    // let filterdocumentRenewalData = this.documentRenewalData.filter((x: any) => {
    //   const receiptDate = x?.receiptDate instanceof Timestamp ? x.receiptDate?.toDate() : x?.receiptDate; receiptDate
    //   const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : null;
    //   const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : null;
    //   const receiptDateOnly = receiptDate ? new Date(receiptDate.setHours(0, 0, 0, 0)) : null;
    //   return (
    //     receiptDateOnly &&
    //     (!startDateOnly || receiptDateOnly >= startDateOnly) &&
    //     (!endDateOnly || receiptDateOnly <= endDateOnly)
    //   );
    // });

    this.upForRenewal = this.filterdocumentSceheduleData.filter((x: any) => {
      const nextRenewal = x?.nextRenewal instanceof Timestamp
        ? x?.nextRenewal?.toDate()
        : x?.nextRenewal;

      const nextRenewalOnly = nextRenewal
        ? new Date(nextRenewal.setHours(0, 0, 0, 0))
        : null;

      return nextRenewalOnly && nextRenewalOnly >= currentDateOnly && nextRenewalOnly <= futureDate;
    }).length;

    console.log("upForRenewal", this.upForRenewal);

    let expiredCount = this.filterdocumentSceheduleData.filter((x: any) => {
      const nextRenewal = x?.nextRenewal instanceof Timestamp
        ? x?.nextRenewal?.toDate()
        : x?.nextRenewal;

      const nextRenewalOnly = nextRenewal
        ? new Date(nextRenewal.setHours(0, 0, 0, 0))
        : null;

      if (nextRenewalOnly) {
        console.log(`nextRenewalOnly ${nextRenewalOnly} <  currentDateOnly ${currentDateOnly}`, nextRenewalOnly < currentDateOnly);
      }

      return nextRenewalOnly && nextRenewalOnly < currentDateOnly;
    });
    console.log("expiredCount_-", expiredCount);

    this.expiredCount = this.filterdocumentSceheduleData.filter((x: any) => {
      const nextRenewal = x?.nextRenewal instanceof Timestamp
        ? x?.nextRenewal?.toDate()
        : x?.nextRenewal;

      const nextRenewalOnly = nextRenewal
        ? new Date(nextRenewal.setHours(0, 0, 0, 0))
        : null;

      return nextRenewalOnly && nextRenewalOnly < currentDateOnly;
    }).length;

    console.log("expiredCount", this.expiredCount);

    // this.activeCompliant =
    //   this.documentSceheduleData.length - (this.upForRenewal + this.expiredCount);
    this.activeCompliant = this.filterdocumentSceheduleData.length - this.expiredCount;


    console.log("activeCompliant", this.activeCompliant);

  }



  async getAllStatus() {
    console.log("this.startDate", this.startDate);
    console.log("this.endDate", this.endDate);
    console.log("new Date this.startDate", new Date(this.startDate));
    console.log("new Date this.endDate", new Date(this.endDate));


    let filterdocumentSceheduleData = this.documentSceheduleData.filter((x: any) => {
      const nextRenewalDate = x?.nextRenewal instanceof Timestamp
        ? x.nextRenewal?.toDate()
        : x?.nextRenewal;

      // const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : null;
      // const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : null;
      // const nextRenewalOnly = nextRenewalDate ? new Date(nextRenewalDate.setHours(0, 0, 0, 0)) : null;

      // return (
      //   nextRenewalOnly &&
      //   (!startDateOnly || nextRenewalOnly >= startDateOnly) &&
      //   (!endDateOnly || nextRenewalOnly <= endDateOnly)
      // );
      return true;
    });

    let filterdocumentRenewalData = this.documentRenewalData.filter((x: any) => {
      const receiptDate = x?.receiptDate instanceof Timestamp ? x.receiptDate?.toDate() : x?.receiptDate; receiptDate
      // const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : null;
      // const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : null;
      // const receiptDateOnly = receiptDate ? new Date(receiptDate.setHours(0, 0, 0, 0)) : null;
      // return (
      //   receiptDateOnly &&
      //   (!startDateOnly || receiptDateOnly >= startDateOnly) &&
      //   (!endDateOnly || receiptDateOnly <= endDateOnly)
      // );
      return true;
    });



    console.log("filterdocumentSceheduleData", filterdocumentSceheduleData);
    console.log("filterdocumentRenewalData", filterdocumentRenewalData);
    await this.createVehicleCategory(filterdocumentSceheduleData)

    this.categoriesYear = await this.getMonthDifference(this.startDate, this.endDate);
    console.log("categoriesYear", this.categoriesYear);
    this.yearCount = new Array(this.categoriesYear.length).fill(0);
    this.yearCost = new Array(this.categoriesYear.length).fill(0);
    this.totalDocLength = 0;

    await this.createRenewalTrends(filterdocumentRenewalData)

    await this.renewalCounts(filterdocumentSceheduleData, filterdocumentRenewalData)

    // this.documentSceheduleData = this.documentSceheduleData.filter((x:any)=>{
    //   const nextRenewalDate = x.nextRenewal instanceof Timestamp ? x.nextRenewal?.toDate() : x.nextRenewal;
    //   return nextRenewalDate >= new Date(this.startDate) && nextRenewalDate <= new Date(this.endDate)
    // })



  }



  async createVehicleCategory(docCatData: any) {
    let docData = this.docTitles.map((item: any) => item.title);
    console.log("docData", docData);

    const docCategories = docData;
    const categoriesCount = new Map();
    docCategories.forEach((category: any) => {
      categoriesCount.set(category, 0);
    });

    docCatData.forEach((doc: any) => {
      const docCategory = this.getNameById(doc?.docMasterId, 'docTilte');
      if (categoriesCount.has(docCategory)) {
        categoriesCount.set(docCategory, categoriesCount.get(docCategory) + 1);
      }
    });

    const documentCategories = await Array.from(
      categoriesCount.entries()
    )?.map(([category, count]) => ({ [category]: count }));


    this.documentCategories = documentCategories.filter((category) => {
      const value = Object.values(category)[0];
      return value !== 0;
    });


    console.log("this.documentCategories", this.documentCategories);
  }

  async createRenewalTrends(renewalData: any) {
    console.log("createRenewalTrends", renewalData)
    for (const data of renewalData) {
      let receiptDate: any =
        data?.receiptDate && data?.receiptDate.toDate();
      receiptDate = new Date(receiptDate);
      receiptDate.setHours(0, 0, 0, 0);

      const startMonth = new Date(this.startDate).getMonth();
      const reportMonth = receiptDate.getMonth();

      // Calculate correct month index
      const monthIndex = (reportMonth >= startMonth)
        ? reportMonth - startMonth
        : 12 - startMonth + reportMonth;

      if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
        this.yearCount[monthIndex]++;
        this.yearCost[monthIndex] += data.renewalCost;
        this.totalDocLength++;
        console.log("totalDocLength", this.totalDocLength)
      }
    }

    console.log("yearCount", this.yearCount);
    console.log("yearCost", this.yearCost);
    console.log("this.categoriesYear", this.categoriesYear);

  }

  // this.renewalCount 
  renewalCounts(sceheduleData: any[], renewalData: any[]) {
    this.renewalCount = 0;

    sceheduleData.forEach((schedule) => {
      const matchingRenewal = renewalData.find(
        (renewal) =>
          renewal.vehicleId === schedule.vehicleId &&
          renewal.docMasterId === schedule.docMasterId
      );

      if (matchingRenewal) {
        const receiptDate = matchingRenewal?.receiptDate instanceof Timestamp
          ? matchingRenewal.receiptDate.toDate()
          : new Date(matchingRenewal?.receiptDate);

        const nextRenewalDate = schedule?.nextRenewal instanceof Timestamp
          ? schedule.nextRenewal.toDate()
          : new Date(schedule?.nextRenewal);

        if (receiptDate && nextRenewalDate && receiptDate <= nextRenewalDate) {
          this.renewalCount++;
        }
      }
    });
    console.log("renewalCount", this.renewalCount)

    console.log("Total Renewal Count:", this.renewalCount);
  }


  getNameById(id: any, type: string) {
    if (type == 'docTilte') {
      let docTitle = this.docTitles?.find((item: any) => item.id == id);
      console.log("docTitle", docTitle);
      return docTitle?.title ?? '';
    }

  }



  // getMonthDifference(startDate: string, endDate: string): string[] {
  //   console.log("startDate",startDate);
  //   console.log("endDate",endDate);

  //   const start = new Date(startDate);
  //   const end = new Date(endDate);
  //   console.log("start",start);
  //   console.log("end",end);

  //   const months: string[] = [];
  //   const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  //     "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  //   while (start <= end) {
  //     months.push(monthNames[start.getMonth()]); // Add month name to array
  //     start.setMonth(start.getMonth() + 1);      // Move to next month
  //   }

  //   return months;
  // }


  getMonthDifference(startDate: string, endDate: string): string[] {
    const start = new Date(startDate);
    const end = new Date(endDate);

    start.setDate(1); // FIX: Reset to 1st day of month
    end.setDate(1);   // Optional: clean end date

    const months: string[] = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    while (start <= end) {
      months.push(monthNames[start.getMonth()]);
      start.setMonth(start.getMonth() + 1);
    }

    return months;
  }



}