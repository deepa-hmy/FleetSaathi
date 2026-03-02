import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { MaintenanceScheduleService } from '../../maintenance-schedule/maintenance-schedule.service';
import { VehicleServiceEntryService } from '../../vehicle-service-entry/vehicle-service-entry.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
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
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-service-dashboard',
  templateUrl: './service-dashboard.component.html',
  styleUrls: ['./service-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class ServiceDashboardComponent implements OnInit {
  totalCategoryCounts: any;
  serviceCategoryData: any;
  categories: any;
  maintenanceScheduleData: any;
  maintenanceEntryData: any;
  serviceProviderData: any;
  serviceProviderCopyData: any;
  garageScheduleCount = 0;
  garageUnscheduleCount = 0;
  serviceCenterScheduleCount = 0;
  serviceCenterUnscheduleCount = 0;
  totalScheduleServiceProvider: any;
  totalUnscheduleServiceProvider: any;
  currentDate = new Date();
  startDate: Date = new Date();
  endDate: Date = new Date();
  scheduleCount = 0;
  unscheduleCount = 0;
  upcomingCount = 0;
  overDueCount = 0;
  totalSchedulePartCost = 0;
  totalScheduleLabourCost = 0;
  totalUnschedulePartCost = 0;
  totalUnscheduleLabourCost = 0;
  inHouseSchedulePartCost = 0;
  inHouseScheduleLabourCost = 0;
  inHouseUnSchedulePartCost = 0;
  inHouseUnScheduleLabourCost = 0;
  outSideSchedulePartCost = 0;
  outSideScheduleLabourCost = 0;
  outSideUnSchedulePartCost = 0;
  outSideUnScheduleLabourCost = 0;
  dashboard = 'service';
  serviceProvider: any;
  serviceItemData: any;
  yearCount: any = new Array(12).fill(0);
  monthCount: any = new Array(5).fill(0);
  weekCount = new Array(7).fill(0);
  yearCloseCount: any = new Array(12).fill(0);
  monthCloseCount: any = new Array(5).fill(0);
  weekCloseCount: any = new Array(7).fill(0);
  yearPartCost: any = new Array(12).fill(0);
  monthPartCost: any = new Array(5).fill(0);
  weekPartCost: any = new Array(7).fill(0);
  yearLabourCost: any = new Array(12).fill(0);
  monthLabourCost: any = new Array(5).fill(0);
  weekLabourCost: any = new Array(7).fill(0);
  categoriesYear: string[];
  constructor(
    private maintenanceScheduleService: MaintenanceScheduleService,
    private maintenanceEntryService: VehicleServiceEntryService,
    private serviceCategoryMasterService: ServiceCategoryMasterService,
    private locationMasterService: LocationMasterService,
    private serviceItemMasterServie: ServiceItemMasterService,
    private vendorMasterService: VendorMasterService,
    private cdRef: ChangeDetectorRef
  ) {
    const pastDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.startDate = pastDate;
    this.endDate = this.currentDate;
    this.getServiceProvider();
  }

  async ngOnInit() {
    await this.getAllValues();
  }

  async getServiceProvider() {
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter', "Active"
    );
    //console.log("data1", data1);
    //console.log("data2", data2);

    this.serviceProviderCopyData = [...data1, ...data2];
    //console.log("this.serviceProviderCopyData", this.serviceProviderCopyData);
    this.serviceProviderData = await this.serviceProviderCopyData.sort((a: any, b: any) =>
      (a?.locationName || a?.vendorName)
        .toUpperCase()
        .localeCompare((b?.locationName || b?.vendorName).toUpperCase())
    );
    //console.log("serviceProviderData sort", this.serviceProviderData);
    // //console.log('sasdadseklfjdl', this.serviceCategoryData);
  }

  formatDate(date: any) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month?.length < 2) month = '0' + month;
    if (day?.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  async onDateChange(flag: string) {

    if (this.startDate && (this.startDate as any)._isAMomentObject) {
      this.startDate = (this.startDate as any).toDate();
    }

    if (this.endDate && (this.endDate as any)._isAMomentObject) {
      this.endDate = (this.endDate as any).toDate();
    }

    await this.getAllValues();
  }

  async getAllValues() {
    try {
      // Fetching all data concurrently using Promise.all, and using firstValueFrom to convert observables to promises
      const [
        maintenanceEntryData,
        serviceProviderData,
        serviceItemData,
        serviceCategoryData,
        maintenanceScheduleData,
      ] = await Promise.all([
        firstValueFrom(
          this.maintenanceEntryService.getAllVehicleServiceEntry()
        ),
        await this.getServiceProvider(),
        // firstValueFrom(this.serviceItemMasterServie.getAllItemMaster("Active")),
        firstValueFrom(this.serviceItemMasterServie.getAllItemMaster("Active")),
        firstValueFrom(
          this.serviceCategoryMasterService.getAllCategoryMaster("Active")
        ),
        firstValueFrom(
          this.maintenanceScheduleService.getAllMaintenanceSchedule('Active')
        ),
      ]);

      // Assigning the resolved data to class properties as normal objects
      this.maintenanceEntryData = maintenanceEntryData;
      console.log("Total maintenanceEntryData:", this.maintenanceEntryData?.length);
      console.log("StartDate:", this.startDate);
      console.log("EndDate:", this.endDate);
      this.serviceProviderData = serviceProviderData;
      this.serviceItemData = serviceItemData;
      this.serviceCategoryData = serviceCategoryData;
      this.maintenanceScheduleData = maintenanceScheduleData;

      // Logging the service category data for debugging

      // After fetching and assigning data, make additional calls
      await this.getAllStatus();
      await this.getOverdueUpcoming();
      await this.getChangeCountEvent();
      await this.getServiceProviderCounts(this.maintenanceEntryData);
    } catch (error) {
      // Handle any errors during the fetching process
      console.error('Error fetching data:', error);
    }
    this.cdRef.detectChanges();
  }

  // async getAllValues() {
  //   const [
  //     maintenanceEntryData,
  //     serviceProviderData,
  //     serviceItemData,
  //     serviceCategoryData,
  //     maintenanceScheduleData,
  //   ] = await Promise.all([
  //     this.maintenanceEntryService.getAllVehicleServiceEntry(),
  //     this.getServiceProvider(),
  //     this.serviceItemMasterServie.getAllItemMaster(),
  //     this.serviceCategoryMasterService.getAllCategoryMaster(),
  //     this.maintenanceScheduleService.getAllMaintenanceSchedule(),
  //   ]);

  //   this.maintenanceEntryData = maintenanceEntryData;
  //   this.serviceProviderData = serviceProviderData;
  //   this.serviceItemData = serviceItemData;
  //   this.serviceCategoryData = serviceCategoryData;
  //   this.maintenanceScheduleData = maintenanceScheduleData;
  //   //console.log('serviceCategoryData', this.serviceCategoryData);

  //   await this.getAllStatus();
  //   await this.getOverdueUpcoming();
  //   await this.getChangeCountEvent();
  //   await this.getServiceProviderCounts(this.maintenanceEntryData);
  // }

  // upcoming and overdue count added
  async getOverdueUpcoming() {
    if (!this.maintenanceScheduleData?.length) return;
    console.log(
      'Schedule items with nextDueDate:',
      this.maintenanceScheduleData
        ?.flatMap((i: any) => i.selectedItems || [])
        ?.filter((d: any) => d?.nextDueDate)
        ?.map((d: any) => d.nextDueDate.toDate())
    );
    console.log('StartDate:', this.startDate);
    console.log('EndDate:', this.endDate);
    this.upcomingCount = 0;
    this.overDueCount = 0;
    this.yearCloseCount.fill(0);
    this.monthCloseCount.fill(0);
    this.weekCloseCount.fill(0);

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    const currentWeekStartDate = new Date(currentDate);
    currentWeekStartDate.setDate(currentDate.getDate() - currentDate.getDay());
    const currentWeekEndDate = new Date(currentWeekStartDate);
    currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
    const past30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const future30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    this.maintenanceScheduleData?.forEach((item: any) => {
      item.selectedItems?.forEach((data: any) => {
        const issueDate = data?.nextDueDate ? data?.nextDueDate?.toDate() : null;
        if (!issueDate) return;
        issueDate.setHours(0, 0, 0, 0)

        const startDateOnly = new Date(new Date(this.startDate).setHours(0, 0, 0, 0));
        const endDateOnly = new Date(new Date(this.endDate).setHours(23, 59, 59, 999));

        if (issueDate >= startDateOnly && issueDate <= endDateOnly) {

          if (issueDate > past30Days && issueDate < currentDate) {
            this.overDueCount++;

            if (issueDate.getFullYear() === currentYear) {
              this.yearCloseCount[issueDate.getMonth()] =
                this.yearCloseCount[issueDate.getMonth()] + 1;

              if (issueDate.getMonth() === currentMonth) {
                const weekIndex = Math.floor(issueDate.getDate() / 7);
                this.monthCloseCount[weekIndex] =
                  (this.monthCloseCount[weekIndex] || 0) + 1;
              }

              if (
                issueDate >= currentWeekStartDate &&
                issueDate <= currentWeekEndDate
              ) {
                const dayIndex = issueDate.getDay();
                this.weekCloseCount[dayIndex] =
                  (this.weekCloseCount[dayIndex] || 0) + 1;
              }
            }
          }
          else if (issueDate < future30Days && issueDate > currentDate) {
            this.upcomingCount++;
          }
          console.log(
            '[PENDING]',
            issueDate.toDateString(),
            'Month:', issueDate.getMonth(),
            'YearCount:', this.yearCloseCount[issueDate.getMonth()]
          );

        }
      });
    });

    //console.log("this.yearCloseCount", this.yearCloseCount);
    //console.log("this.monthCloseCount", this.monthCloseCount);
    //console.log("this.weekCloseCount", this.weekCloseCount);


  }

  /*************  ✨ Codeium Command ⭐  *************/
  /**
   * 
   * @param data 
/******  a271c759-ced6-4a79-bf3c-e67931251531  *******/
  async getServiceProviderCounts(data: any) {

    this.inHouseScheduleLabourCost = 0;
    this.inHouseSchedulePartCost = 0;
    this.inHouseUnScheduleLabourCost = 0;
    this.inHouseUnSchedulePartCost = 0;
    this.outSideScheduleLabourCost = 0;
    this.outSideSchedulePartCost = 0;
    this.outSideUnScheduleLabourCost = 0;
    this.outSideUnSchedulePartCost = 0;

    let serviceProviderCounts1: any = {
      'Inhouse Garage': 0,
      'Outside Service Center': 0,
    };
    let serviceProviderCounts2: any = {
      'Inhouse Garage': 0,
      'Outside Service Center': 0,
    };
    this.totalScheduleLabourCost = 0;
    this.totalSchedulePartCost = 0;
    this.totalUnschedulePartCost = 0;
    this.totalUnscheduleLabourCost = 0;
    let scheduleServiceProviderCount = 0;
    let unscheduleServiceProviderCount = 0;
    //console.log('maintenanceEntryData', data);
    //console.log("serviceProviderCopyData", this.serviceProviderCopyData);

    if (data && Array.isArray(data)) {
      data.forEach((service: any) => {
        console.log("Service Provider Value:", service?.serviceProvider);

        service.serviceList?.forEach((listItem: any) => {
          listItem.selectedObjs?.forEach((item: any) => {

            if (item.itemType === 'Schedule') {
              this.totalScheduleLabourCost += item?.labour || 0;
              this.totalSchedulePartCost += item?.parts || 0;
              scheduleServiceProviderCount++;
            }

            if (item.itemType === 'Unschedule') {
              this.totalUnscheduleLabourCost += item?.labour || 0;
              this.totalUnschedulePartCost += item?.parts || 0;
              unscheduleServiceProviderCount++;
            }

          });
        });

        // INHOUSE
        const providerType = this.getNameById(service?.serviceProvider);

        if (providerType?.toLowerCase().includes('garage')) {
          service.serviceList?.forEach((listItem: any) => {
            listItem.selectedObjs?.forEach((item: any) => {

              if (item.itemType === 'Schedule') {
                this.inHouseScheduleLabourCost += item?.labour || 0;
                this.inHouseSchedulePartCost += item?.parts || 0;
              }

              if (item.itemType === 'Unschedule') {
                this.inHouseUnScheduleLabourCost += item?.labour || 0;
                this.inHouseUnSchedulePartCost += item?.parts || 0;
              }

            });
          });
        }

        // OUTSIDE
        const providerService = this.getNameByIdService(service?.serviceProvider);

        if (providerService?.toLowerCase().includes('servicecenter')) {
          service.serviceList?.forEach((listItem: any) => {
            listItem.selectedObjs?.forEach((item: any) => {

              if (item.itemType === 'Schedule') {
                this.outSideScheduleLabourCost += item?.labour || 0;
                this.outSideSchedulePartCost += item?.parts || 0;
              }

              if (item.itemType === 'Unschedule') {
                this.outSideUnScheduleLabourCost += item?.labour || 0;
                this.outSideUnSchedulePartCost += item?.parts || 0;
              }

            });
          });
        }
        console.log("ProviderType:", providerType);
        console.log("ProviderService:", providerService);
      });
    }
    // await this.getServiceProvider();

    // //console.log(
    //   'sdfushdifyg',
    //   // this.totalScheduleLabourCost,
    //   // this.totalSchedulePartCost,
    //   // this.totalUnschedulePartCost,
    //   // this.totalUnscheduleLabourCost,
    //   // scheduleServiceProviderCount,
    //   // unscheduleServiceProviderCount,
    //   this.serviceProviderData
    // );
    //console.log("serviceProviderData", this.serviceProviderData);

    if (this.serviceProviderData && this.serviceProviderData?.length > 0) {
      this.serviceProviderData?.forEach((serviceProvider: any) => {
        const serviceProviderCount1 =
          // serviceProviderCounts1[
          // serviceProvider.locationType === 'Garage'
          //   ? 'Inhouse Garage'
          //   : 'Outside Service Center'
          // ];
          // serviceProviderCounts1[
          serviceProviderCounts1['Inhouse Garage'] = this.inHouseScheduleLabourCost + this.inHouseSchedulePartCost;
        serviceProviderCounts1['Outside Service Center'] = this.outSideScheduleLabourCost + this.outSideSchedulePartCost;

        serviceProviderCounts2['Inhouse Garage'] = this.inHouseUnScheduleLabourCost + this.inHouseUnSchedulePartCost;
        serviceProviderCounts2['Outside Service Center'] = this.outSideUnScheduleLabourCost + this.outSideUnSchedulePartCost;
        // serviceProviderCounts1[
        //   serviceProvider.locationType === 'Garage'
        //     ? 'Inhouse Garage'
        //     : 'Outside Service Center'
        // ] = serviceProviderCount1 + scheduleServiceProviderCount;
        const serviceProviderCount2 =
          serviceProviderCounts2[
          serviceProvider.locationType.includes('Garage')
            ? 'Inhouse Garage'
            : 'Outside Service Center'
          ];
        // const serviceProviderCount2 =
        //   serviceProviderCounts2[
        //   serviceProvider.locationType === 'Garage'
        //     ? 'Inhouse Garage'
        //     : 'Outside Service Center'
        //   ];

        serviceProviderCounts2[
          serviceProvider.locationType.includes('Garage')
            ? 'Inhouse Garage'
            : 'Outside Service Center'
        ] = serviceProviderCount2 + unscheduleServiceProviderCount;
      });
      //   serviceProviderCounts2[
      //     serviceProvider.locationType === 'Garage'
      //       ? 'Inhouse Garage'
      //       : 'Outside Service Center'
      //   ] = serviceProviderCount2 + unscheduleServiceProviderCount;
      // });

      // //console.log(
      //   'serviceProviderCounts1',
      //   this.totalScheduleServiceProvider,
      //   serviceProviderCounts1,
      //   serviceProviderCounts2
      // );

    }

    // //console.log(
    //   'serviceProviderCounts2',
    //   this.totalUnscheduleServiceProvider,
    //   serviceProviderCounts2,
    //   unscheduleServiceProviderCount
    // );

    // this.totalUnscheduleServiceProvider =
    //   serviceProviderCounts2 &&
    //   Object.values(serviceProviderCounts2)?.map((count: any) =>
    //     Number.isNaN((count / unscheduleServiceProviderCount) * 100)
    //       ? 0
    //       : Number(((count / unscheduleServiceProviderCount) * 100).toFixed(2))
    //   );
    // serviceProviderCounts2 = [6, 9];
    this.totalUnscheduleServiceProvider =
      serviceProviderCounts2 &&
      Object.values(serviceProviderCounts2)?.map((count: any) =>
        unscheduleServiceProviderCount === 0
          ? 0
          : Number(((count / unscheduleServiceProviderCount) * 100).toFixed(2))
      );

    // serviceProviderCounts1 = [6, 9];
    this.totalScheduleServiceProvider =
      serviceProviderCounts1 &&
      Object.values(serviceProviderCounts1)?.map((count: any) =>
        scheduleServiceProviderCount === 0
          ? 0
          : Number(((count / scheduleServiceProviderCount) * 100).toFixed(2))
      );
    //console.log("totalUnscheduleServiceProvider", this.totalUnscheduleServiceProvider);
    //console.log("totalScheduleServiceProvider", this.totalScheduleServiceProvider);
  }

 
    //console.log("this.serviceProviderData 425", this.serviceProviderCopyData)
    // //console.log("getNameById",id);

    // this.serviceProviderCopyData?.forEach((serviceProvider: any) => {
    //   if(serviceProvider.id == id){
    //     return serviceProvider.locationType || "serviceCenter" ;
    //   }
    //   else{
    //     return null;
    //   }
    // })
   getNameById(id: any) {
  if (!id) return null;

  console.log("Checking Provider ID:", id);
  console.log("Available Providers:", this.serviceProviderCopyData);

  const filterDataValue = this.serviceProviderCopyData?.find(
    (item: any) => String(item?.id) === String(id)
  );

  console.log("Matched Provider:", filterDataValue);

  return filterDataValue?.locationType || null;
}
getNameByIdService(id: any) {
  if (!id) return null;

  const filterDataValue = this.serviceProviderCopyData?.find(
    (item: any) => String(item?.id) === String(id)
  );

  console.log("Matched Service Provider:", filterDataValue);

  return filterDataValue?.vendorService?.includes('serviceCenter')
    ? 'serviceCenter'
    : null;
}

  /*************  ✨ Codeium Command ⭐  *************/
  /**
   * Updates the schedule and unschedule service counts, as well as the category counts,
   * based on maintenance entry data within a specified date range.
   *
   * It checks for the existence and validity of `maintenanceEntryData` and processes
   * entries to calculate service counts and category-wise service counts. The results
   * are stored in `scheduleCount`, `unscheduleCount`, `categories`, and `totalCategoryCounts`.
   *
   * The function filters the entries to include only those with service dates
   * between `startDate` and `endDate`. It also categorizes services into 'Schedule'
   * and 'Unschedule' based on the item type.
   *
   * The function also updates the list of categories and their corresponding counts
   * if there are any services in that category.
   *
   * Preconditions:
   * - `maintenanceEntryData` is expected to be an array of entries with `serviceDate` and `serviceList`.
   * - `serviceCategoryData` and `serviceItemData` are expected to be arrays that contain category and item details.
   *
   * Postconditions:
   * - `scheduleCount` and `unscheduleCount` are updated with the counts of scheduled and unscheduled services.
   * - `categories` is updated with the names of categories that have services.
   * - `totalCategoryCounts` is updated with the counts of services in each category.
   */

  /******  1246ceca-2fd4-43ff-a76f-6b33bd3a2cb7  *******/
  getAllStatus() {

    this.scheduleCount = 0;
    this.unscheduleCount = 0;
    this.totalCategoryCounts = [];

    const start = new Date(this.startDate);
    const end = new Date(this.endDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (!this.maintenanceEntryData || !Array.isArray(this.maintenanceEntryData)) {
      return;
    }

    // =======================
    // CATEGORY CALCULATION
    // =======================

    const data: any[] = this.maintenanceEntryData.flatMap((entry: any) => {
      const issueDate = entry?.serviceDate?.toDate?.();
      if (!issueDate) return [];

      issueDate.setHours(0, 0, 0, 0);

      if (issueDate >= start && issueDate <= end) {
        return entry.serviceList?.flatMap((listItem: any) =>
          listItem.selectedObjs?.filter(
            (item: any) =>
              item.itemType === 'Schedule' ||
              item.itemType === 'Unschedule'
          ) || []
        ) || [];
      }

      return [];
    });

    const counts =
      this.serviceCategoryData && Array.isArray(this.serviceCategoryData)
        ? this.serviceCategoryData.reduce((acc: any, category: any) => {
          acc[category.categoryName] = 0;
          return acc;
        }, {})
        : {};

    data.forEach((item: any) => {
      const serviceItem = this.serviceItemData?.find(
        (x: any) => x?.id === item?.id || x?.itemName === item?.itemName
      );

      if (serviceItem?.categoryId) {
        const serviceCategory = this.serviceCategoryData?.find(
          (x: any) => x?.id === serviceItem?.categoryId
        );
        if (serviceCategory) {
          counts[serviceCategory.categoryName] =
            (counts[serviceCategory.categoryName] || 0) + 1;
        }
      }
    });

    this.categories =
      this.serviceCategoryData?.map((item: any) => item?.categoryName) || [];

    if (this.categories) {
      const filteredCategories = this.categories.filter(
        (category: any) => counts[category] > 0
      );

      this.categories = filteredCategories;
      this.totalCategoryCounts = filteredCategories.map(
        (category: any) => counts[category] || 0
      );
    }

    // =======================
    // SCHEDULE COUNT
    // =======================

    this.scheduleCount = this.maintenanceEntryData.reduce(
      (sum: number, obj: any) => {
        const issueDate = obj?.serviceDate?.toDate?.();
        if (!issueDate) return sum;

        issueDate.setHours(0, 0, 0, 0);

        if (issueDate >= start && issueDate <= end) {
          return (
            sum +
            (obj.serviceList?.reduce((sum: number, listItem: any) =>
              sum + (listItem.selectedObjs?.filter(
                (item: any) => item.itemType === 'Schedule'
              )?.length || 0)
              , 0) || 0)
          );
        }
        console.log("Schedule Count (Date Filtered):", this.scheduleCount);
        return sum;
      },
      0
    );

    // =======================
    // UNSCHEDULE COUNT
    // =======================

    this.unscheduleCount = this.maintenanceEntryData.reduce(
      (sum: number, obj: any) => {
        const issueDate = obj?.serviceDate?.toDate?.();
        if (!issueDate) return sum;

        issueDate.setHours(0, 0, 0, 0);

        if (issueDate >= start && issueDate <= end) {
          return (
            sum +
            (obj.serviceList?.reduce((sum: number, listItem: any) =>
              sum + (listItem.selectedObjs?.filter(
                (item: any) => item.itemType === 'Unschedule'
              )?.length || 0)
              , 0) || 0)
          );
        }
        console.log("Unschedule Count (Date Filtered):", this.unscheduleCount);
        return sum;
      },
      0
    );
  }


  filterCategoryData(event: any) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    //console.log("filterCategoryData", event);
    //console.log("this.maintenanceEntryData", this.maintenanceEntryData);
    let data;
    if (event == 'All') {
      data = this.maintenanceEntryData.flatMap((entry: any) => {
        const issueDate = entry?.serviceDate?.toDate();
        if (!issueDate) return [];
        issueDate.setHours(0, 0, 0, 0);

        return entry.serviceList?.filter(
          (item: any) =>
            (item.itemType === 'Schedule' ||
              item.itemType === 'Unschedule') &&
            issueDate >= start && issueDate <= end
        );
      });
    }
    else {
      data = this.maintenanceEntryData.flatMap((entry: any) => {
        const issueDate: any = entry?.serviceDate && entry.serviceDate.toDate();
        if (!issueDate) return [];
        issueDate.setHours(0, 0, 0, 0);
        return entry.serviceList?.flatMap((listItem: any) =>
          listItem.selectedObjs?.filter(
            (item: any) =>
              item.itemType === event
          ) || []
        ) || [];
      });
    }

    //console.log("data", data);


    const counts =
      this.serviceCategoryData && Array.isArray(this.serviceCategoryData)
        ? this.serviceCategoryData.reduce((acc: any, category: any) => {
          acc[category.categoryName] = 0;
          return acc;
        }, {})
        : {};

    data?.forEach((item: any) => {
      const serviceItem = this.serviceItemData?.find(
        (x: any) => x?.id === item?.id || item?.itemName
      );

      if (serviceItem?.categoryId) {
        const serviceCategory = this.serviceCategoryData?.find(
          (x: any) => x?.id === serviceItem?.categoryId
        );
        if (serviceCategory) {
          counts[serviceCategory?.categoryName] =
            (counts[serviceCategory?.categoryName] || 0) + 1;
        }
      }
    });
    //console.log("serviceCategoryData", this.serviceCategoryData, this.categories);
    this.categories =
      this.serviceCategoryData?.map((item: any) => item?.categoryName) || [];
    //console.log("categories", this.categories);


    if (this.categories) {
      const filteredCategories = this.categories.filter((category: any) => counts[category] > 0);

      // Update this.categories and calculate totalCategoryCounts
      this.categories = filteredCategories;
      this.totalCategoryCounts = filteredCategories.map((category: any) => counts[category] || 0);
    }

    //console.log('Updated Categories:', this.categories);
    //console.log('Updated TotalCategoryCounts:', this.totalCategoryCounts);

  }


  async filterCatogoryCostData(event: any) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    //console.log("filterCategoryData", event);
    //console.log("this.yearCount", this.yearCount);
    //console.log("this.yearPartCost", this.yearPartCost);
    //console.log("this.yearLabourCost", this.yearLabourCost);
    //console.log("this.categoriesYear", this.categoriesYear);
    this.yearCount = new Array(this.categoriesYear.length).fill(0);
    this.yearPartCost = new Array(this.categoriesYear.length).fill(0);
    this.yearLabourCost = new Array(this.categoriesYear.length).fill(0);


    if (event == 'All') {
      if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
        await Promise.all(
          this.maintenanceEntryData.map(async (item: any) => {
            if (item && item.serviceList && item?.serviceDate) {
              for (const data of item.serviceList) {
                if (
                  data.itemType === 'Schedule' ||
                  data.itemType === 'Unschedule'
                ) {
                  let issueDate: any = item?.serviceDate && item?.serviceDate?.toDate();
                  issueDate = new Date(issueDate);
                  issueDate.setHours(0, 0, 0, 0);
                  if (issueDate >= start && issueDate <= end) {

                    const startMonth = new Date(this.startDate).getMonth();
                    const reportMonth = issueDate.getMonth();

                    // Calculate correct month index
                    const monthIndex = (reportMonth >= startMonth)
                      ? reportMonth - startMonth
                      : 12 - startMonth + reportMonth;

                    if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                      this.yearCount[monthIndex]++;
                      this.yearLabourCost[monthIndex] += data.labour;
                      this.yearPartCost[monthIndex] -= data.parts;
                    }
                  }
                }
              }
            }
          })
        );
      }


      // data?.forEach((service: any) => {
      //   let issueDate: any =
      //     service?.serviceDate && service?.serviceDate.toDate();
      //   issueDate = new Date(issueDate);
      //   issueDate.setHours(0, 0, 0, 0);
      //   if (
      //     issueDate > new Date(this.startDate) &&
      //     issueDate < new Date(this.endDate)
      //   ) {

      //     service.serviceList?.forEach((item: any) => {
      //       if (item.itemType === 'Schedule') {
      //         this.totalScheduleLabourCost += item?.labour || 0;
      //         this.totalSchedulePartCost += item?.parts || 0;
      //         scheduleServiceProviderCount++;
      //       }
      //       if (item.itemType === 'Unschedule') {
      //         this.totalUnscheduleLabourCost += item?.labour || 0;
      //         this.totalUnschedulePartCost += item?.parts || 0;
      //         unscheduleServiceProviderCount++;
      //       }
      //     });

      //     // service?.forEach((item: any) => {
      //     //console.log("service.foreach", service);

      //     if (this.getNameById(service?.serviceProvider) == 'Garage') {
      //       service.serviceList?.forEach((item: any) => {
      //         if (item.itemType === 'Schedule') {
      //           this.inHouseScheduleLabourCost += item?.labour || 0;
      //           this.inHouseSchedulePartCost += item?.parts || 0;
      //         }
      //         if (item.itemType === 'Unschedule') {
      //           this.inHouseUnScheduleLabourCost += item?.labour || 0;
      //           this.inHouseUnSchedulePartCost += item?.parts || 0;
      //         }
      //       });
      //     }
      //     if (this.getNameByIdService(service?.serviceProvider) === 'serviceCenter') {
      //       service.serviceList?.forEach((item: any) => {
      //         if (item.itemType === 'Schedule') {
      //           this.outSideScheduleLabourCost += item?.labour || 0;
      //           this.outSideSchedulePartCost += item?.parts || 0;
      //         }
      //         if (item.itemType === 'Unschedule') {
      //           this.outSideUnScheduleLabourCost += item?.labour || 0;
      //           this.outSideUnSchedulePartCost += item?.parts || 0;
      //         }
      //       });
      //     }
      //     // })

      //   }
      // });

    }
    else {
      if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
        await Promise.all(
          this.maintenanceEntryData.map(async (item: any) => {
            if (item && item.serviceList && item?.serviceDate) {
              for (const data of item.serviceList) {
                if (data.itemType == event) {
                  //console.log("data.itemType == event", data.itemType, event);

                  let issueDate: any = item?.serviceDate && item?.serviceDate?.toDate();
                  issueDate = new Date(issueDate);
                  issueDate.setHours(0, 0, 0, 0);
                  if (issueDate >= start && issueDate <= end) {

                    const startMonth = new Date(this.startDate).getMonth();
                    const reportMonth = issueDate.getMonth();

                    // Calculate correct month index
                    const monthIndex = (reportMonth >= startMonth)
                      ? reportMonth - startMonth
                      : 12 - startMonth + reportMonth;

                    if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                      this.yearCount[monthIndex]++;
                      this.yearLabourCost[monthIndex] += data.labour;
                      this.yearPartCost[monthIndex] -= data.parts;
                    }
                  }
                }
              }
            }
          })
        );
      }
    }



  }
  async filterCatogoryIssue(event: any) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    //console.log("filterCategoryData", event);
    //console.log("this.yearCount", this.yearCount);
    //console.log("this.yearPartCost", this.yearPartCost);
    //console.log("this.yearLabourCost", this.yearLabourCost);
    //console.log("this.categoriesYear", this.categoriesYear);
    this.yearCount = new Array(this.categoriesYear.length).fill(0);

    if (event == 'All') {
      if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
        await Promise.all(
          this.maintenanceEntryData.map(async (item: any) => {
            if (item && item.serviceList && item?.serviceDate) {
              for (const data of item.serviceList) {
                if (
                  data.itemType === 'Schedule' ||
                  data.itemType === 'Unschedule'
                ) {
                  let issueDate: any =
                    item?.serviceDate && item?.serviceDate.toDate();
                  issueDate = new Date(issueDate);
                  issueDate.setHours(0, 0, 0, 0);
                  if (issueDate >= start && issueDate <= end) {

                    const startMonth = new Date(this.startDate).getMonth();
                    const reportMonth = issueDate.getMonth();

                    // Calculate correct month index
                    const monthIndex = (reportMonth >= startMonth)
                      ? reportMonth - startMonth
                      : 12 - startMonth + reportMonth;

                    if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                      this.yearCount[monthIndex]++;
                    }
                  }
                }
              }
            }
          })
        );
      }
    } else {
      if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
        await Promise.all(
          this.maintenanceEntryData.map(async (item: any) => {
            if (item && item.serviceList && item?.serviceDate) {
              for (const data of item.serviceList) {
                if (data.itemType === event) {
                  let issueDate: any =
                    item?.serviceDate && item?.serviceDate.toDate();
                  issueDate = new Date(issueDate);
                  issueDate.setHours(0, 0, 0, 0);
                  if (issueDate >= start && issueDate <= end) {
                    const startMonth = new Date(this.startDate).getMonth();
                    const reportMonth = issueDate.getMonth();
                    const monthIndex = (reportMonth >= startMonth)
                      ? reportMonth - startMonth
                      : 12 - startMonth + reportMonth;

                    if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                      this.yearCount[monthIndex]++;
                    }
                  }
                }
              }
            }
          })
        );
      }
    }


  }


  // async getChangeCountEvent() {
  //   this.yearCount = new Array(12).fill(0);
  //   this.monthCount = new Array(5).fill(0);
  //   this.weekCount = new Array(7).fill(0);

  //   this.yearPartCost = new Array(12).fill(0);
  //   this.monthPartCost = new Array(5).fill(0);
  //   this.weekPartCost = new Array(7).fill(0);
  //   this.yearLabourCost = new Array(12).fill(0);
  //   this.monthLabourCost = new Array(5).fill(0);
  //   this.weekLabourCost = new Array(7).fill(0);

  //   if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
  //     await Promise.all(
  //       this.maintenanceEntryData.map(async (item: any) => {
  //         if (item && item.serviceList && item?.serviceDate) {
  //           for (const data of item.serviceList) {
  //             if (
  //               data.itemType === 'Schedule' ||
  //               data.itemType === 'Unschedule'
  //             ) {
  //               let issueDate: any =
  //                 item?.serviceDate && item?.serviceDate.toDate();
  //               issueDate = new Date(issueDate);
  //               issueDate.setHours(0, 0, 0, 0);

  //               // this year count
  //               const currentYear = new Date().getFullYear();
  //               if (issueDate.getFullYear() === currentYear) {
  //                 const currentMonth = issueDate.getMonth();
  //                 this.yearCount[currentMonth]++;
  //                 this.yearLabourCost[currentMonth] += data.labour;
  //                 this.yearPartCost[currentMonth] -= data.parts;
  //               }
  //               // this month count
  //               const currentMonth = new Date().getMonth();
  //               if (
  //                 issueDate.getFullYear() === currentYear &&
  //                 issueDate.getMonth() === currentMonth
  //               ) {
  //                 const weekOfMonth = Math.floor(issueDate.getDate() / 7);
  //                 this.monthCount[weekOfMonth]++;
  //                 this.monthLabourCost[weekOfMonth] += data.labour;
  //                 this.monthPartCost[weekOfMonth] -= data.parts;
  //               }
  //               // this week count
  //               const currentWeekStartDate = new Date();
  //               currentWeekStartDate.setDate(
  //                 currentWeekStartDate.getDate() - currentWeekStartDate.getDay()
  //               );
  //               const currentWeekEndDate = new Date(currentWeekStartDate);
  //               currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
  //               if (
  //                 issueDate.getFullYear() === currentYear &&
  //                 issueDate >= currentWeekStartDate &&
  //                 issueDate <= currentWeekEndDate
  //               ) {
  //                 const dayOfWeek = issueDate.getDay();
  //                 this.weekCount[dayOfWeek]++;
  //                 this.weekLabourCost[dayOfWeek] += data.labour;
  //                 this.weekPartCost[dayOfWeek] -= data.parts;
  //               }
  //             }
  //           }
  //           //console.log("yearCount", this.yearCount)
  //           //console.log("monthCount", this.monthCount)
  //           //console.log("weekCount", this.weekCount)
  //         }
  //       })
  //     );
  //   }
  //   this.cdRef.detectChanges();
  //   // //console.log('Counts', this.yearCount, this.monthCount, this.weekCount);
  // }


  async getChangeCountEvent() {
    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    this.yearCount = new Array(this.categoriesYear.length).fill(0);
    this.yearLabourCost = new Array(this.categoriesYear.length).fill(0);
    this.yearPartCost = new Array(this.categoriesYear.length).fill(0);

    // this.startDate = new Date(this.startDate);
    // this.endDate = new Date(this.endDate);

    const startDateOnly = new Date(this.startDate);
    startDateOnly.setHours(0, 0, 0, 0);

    const endDateOnly = new Date(this.endDate);
    endDateOnly.setHours(23, 59, 59, 999);

    if (this.maintenanceEntryData && this.maintenanceEntryData?.length) {
      await Promise.all(
        this.maintenanceEntryData.map(async (item: any) => {
          if (item && item.serviceList && item?.serviceDate) {
            for (const listItem of item.serviceList) {
              for (const data of (listItem.selectedObjs || [])) {
                if (
                  data.itemType === 'Schedule' ||
                  data.itemType === 'Unschedule'
                ) {
                  let issueDate = item?.serviceDate?.toDate
                    ? item.serviceDate.toDate()
                    : new Date(item?.serviceDate);
                  if (!issueDate) continue;
                  issueDate = new Date(issueDate);
                  issueDate.setHours(0, 0, 0, 0);

                  if (issueDate >= startDateOnly && issueDate <= endDateOnly) {
                    console.log("Chart Matched:", issueDate);
                    const startMonth = new Date(this.startDate).getMonth();
                    const reportMonth = issueDate.getMonth();

                    // Calculate correct month index
                    const monthIndex = (reportMonth >= startMonth)
                      ? reportMonth - startMonth
                      : 12 - startMonth + reportMonth;

                    if (monthIndex >= 0 && monthIndex < this.yearCount.length) {
                      this.yearCount[monthIndex]++;
                      this.yearLabourCost[monthIndex] += data.labour;
                      this.yearPartCost[monthIndex] -= data.parts;
                    }
                  }
                }
              }
            }
          }
        })
      );
    }
    this.cdRef.detectChanges();
    //console.log("yearCount yearLabourCost yearPartCost", this.yearCount, this.yearLabourCost, this.yearPartCost);

  }


  getMonthDifference(startDate: Date, endDate: Date): string[] {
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
