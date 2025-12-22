import { ChangeDetectorRef, Component } from '@angular/core';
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
import { TripScheduleService } from '../../trip/trip-schedule/trip-schedule.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { TripDashboardService } from './trip-dashboard.service';
import { BackendService } from 'src/app/shared/services/backend.service';
@Component({
  selector: 'app-trip-dashboard',
  templateUrl: './trip-dashboard.component.html',
  styleUrls: ['./trip-dashboard.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TripDashboardComponent {
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  //upcoming change to complete
  upComingTitle = 'Complete Trip Details';
  onGoingTitle = 'Ongoing Trip Details';
  // upComingTableTitle = [
  //   { key: 'title', value: 'Trip Title' },
  //   { key: 'estStartDate', value: 'Est. Start Date' },
  //   { key: 'vehicleNo', value: 'Vehicle No.' },
  //   { key: 'driver', value: 'Driver' },
  //   { key: 'from', value: 'From' },
  //   { key: 'to', value: 'To' },
  //   { key: 'estCost', value: 'Est. Cost' },
  //   { key: 'estEarning', value: 'Est. Earning' },
  // ];
  upComingTableTitle = [
    { key: 'title', value: 'Trip Title' },
    { key: 'startDate', value: 'Start Date' },
    { key: 'endDate', value: 'End Date' },
    { key: 'vehicleNo', value: 'Vehicle No.' },
    { key: 'driver', value: 'Driver' },
    { key: 'from', value: 'From' },
    { key: 'to', value: 'To' },
    { key: 'estCost', value: 'Est. Cost' },
    { key: 'estEarning', value: 'Est. Earning' },
  ];
  onGoingTableTitle = [
    { key: 'title', value: 'Trip Title' },
    { key: 'startDate', value: 'Start Date' },
    { key: 'vehicleNo', value: 'Vehicle No.' },
    { key: 'driver', value: 'Driver' },
    { key: 'from', value: 'From' },
    { key: 'to', value: 'To' },
    { key: 'cost', value: 'Cost' },
    { key: 'earning', value: 'Earning' },
  ];
  tripData: any = [];
  vehicleData: any = [];
  vehicleCategory: any = [];
  totalCompletedTripByCategory: any = [];
  vtmData: any = [];
  totalOngoingTripData: any = [];
  totalScheduledTripData: any = [];
  totalTripData: number = 0;
  totalPlannedTrips: number = 0;
  totalOngoingTrips: number = 0;
  totalCompletedTrips: number = 0;
  totalCancellledTrips: number = 0;
  totalTerminatedTrips: number = 0;

  totalEarningCost: any = new Array(12).fill(0);
  totalPayingCost: any = new Array(12).fill(0);
  yearCount: any = new Array(12).fill(0);
  monthCount: any = new Array(5).fill(0);
  weekCount = new Array(7).fill(0);
  categoriesYear: string[];

  constructor(private vehicleRegisterService: VehicleRegisterService,
    private tripDashboardService: TripDashboardService,
    private vtmService: VehicleTypeMasterService,
    public cdRef: ChangeDetectorRef,
    private backendService: BackendService,
    private tripScheduleService: TripScheduleService) {
    const endDate = new Date(
      this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    );
    this.vtmService.getVehicleCategories();
    this.startDate = endDate.toISOString().split('T')[0];
    // this.vehicleRegisterService.getAllVehicleMaster().subscribe((data: any) => {
    this.backendService.getAllVehicleMasterOfLoggedInUser('Active').subscribe((data: any) => {
      this.vehicleData = data
      console.log("vehicleData", this.vehicleData);
    })
  }

  ngOnInit() {
    this.vtmService.vehicleCategories$.subscribe(data => {
      this.vehicleCategory = data
      console.log("vehicleCategory", this.vehicleCategory);
    })

    this.vtmService.getAllVehicleTypeMaster("Active").subscribe((data: any) => {
      this.vtmData = data
      console.log("vehicleCategory", this.vehicleCategory);
    })

    this.tripScheduleService.getTripInformation().subscribe(async (data: any) => {
      console.log("this.tripData", data);
      this.tripData = data;
      await this.getAllDetailsOfDashboard();
    });
  }

  onDateChange() {
    console.log('Start Date:', this.startDate);
    console.log('End Date:', this.endDate);
    this.getAllDetailsOfDashboard()
  }

  async getAllDetailsOfDashboard() {

    // this.yearCount.fill(0);
    // this.monthCount.fill(0);
    // this.weekCount.fill(0);
    // this.totalEarningCost.fill(0);
    // this.totalPayingCost.fill(0);

    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    this.yearCount = new Array(this.categoriesYear?.length).fill(0); // Match yearCount with categoriesYear length

    // this.startDate = new Date(this.startDate)
    // this.endDate = new Date(this.endDate)

    const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : new Date();
    const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : new Date();

    // this.yearCloseCount = new Array(this.categoriesYear?.length).fill(0);
    // this.totalPausedTrips = this.tripData.filter((item: any) => item.status === 3).length;

    this.totalPlannedTrips = this.tripData.filter((item: any) => item.status === 0 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalOngoingTrips = this.tripData.filter((item: any) => item.status === 1 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalTripData = this.tripData.filter((item: any) =>item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalCompletedTrips = this.tripData.filter((item: any) => item.status === 2 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalCancellledTrips = this.tripData.filter((item: any) => item.status === 4 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalTerminatedTrips = this.tripData.filter((item: any) => item.status === 5 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // let CompletedTripByCategory = this.tripData.filter((item: any) => item.status === 2 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    // this.totalScheduledTripData = this.tripData.filter((item: any) => item.status === 0 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    // this.totalOngoingTripData = this.tripData.filter((item: any) => item.status === 1 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    this.totalPlannedTrips = this.tripData.filter((item: any) => {
      if (item.status === 0 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0); // Set hours to 00:00
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;


    this.totalOngoingTrips = this.tripData.filter((item: any) => {
      if (item.status === 1 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalTripData = this.tripData.filter((item: any) => {
      if (item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalCompletedTrips = this.tripData.filter((item: any) => {
      if (item.status === 2 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalCancellledTrips = this.tripData.filter((item: any) => {
      if (item.status === 4 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalTerminatedTrips = this.tripData.filter((item: any) => {
      if (item.status === 5 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    let CompletedTripByCategory = this.tripData.filter((item: any) => {
      if (item.status === 2 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    });

    //upcoming change to complete
    this.totalScheduledTripData = this.tripData.filter((item: any) => {
      if (item.status === 2 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    });

    console.log("this.totalScheduledTripData",this.totalScheduledTripData);
    

    this.totalOngoingTripData = this.tripData.filter((item: any) => {
      if (item.status === 1 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    });


    console.log("CompletedTripByCategory", CompletedTripByCategory);
    if (CompletedTripByCategory) {
      this.totalCompletedTripByCategory = CompletedTripByCategory.map((item: any) => {
        const vehicle = this.vehicleData.find((vehicle: any) => vehicle.id === item.vehicleId);
        return vehicle ? this.getCategoryName(vehicle.vehicleTypeMaster) : null;
      })
        .filter((category: string | null) => category !== null) // Remove null values
        .reduce((acc: any[], category: string) => {
          const existingCategory = acc.find((entry) => Object.keys(entry)[0] === category);
          if (existingCategory) {
            existingCategory[category]++;
          } else {
            acc.push({ [category]: 1 });
          }
          return acc;
        }, []);

      console.log("totalCompletedTripByCategory", this.totalCompletedTripByCategory)
    }

    if (CompletedTripByCategory && CompletedTripByCategory?.length) {
      await Promise.all(
        CompletedTripByCategory.map(async (item: any) => {
          if (item && item?.status) {
            let startDate: any = item?.startDate && item?.startDate.toDate();
            startDate = new Date(startDate);
            startDate.setHours(0, 0, 0, 0);

            // // this year count
            // const currentYear = new Date().getFullYear();
            // if (startDate.getFullYear() === currentYear) {
            //   const currentMonth = startDate.getMonth();
            //   this.yearCount[currentMonth]++;
            // }

            if (startDate >= startDateOnly && startDate <= endDateOnly) {
              const startMonth = new Date(startDateOnly).getMonth();
              const reportMonth = startDate.getMonth();

              const monthIndex = (reportMonth >= startMonth)
                ? reportMonth - startMonth
                : 12 - startMonth + reportMonth;

              if (monthIndex >= 0 && monthIndex < this.yearCount?.length) {
                this.yearCount[monthIndex]++;
              }
            }

            // this month count
            // const currentMonth = new Date().getMonth();
            // if (
            //   startDate.getFullYear() === currentYear &&
            //   startDate.getMonth() === currentMonth
            // ) {
            //   const weekOfMonth = Math.floor(startDate.getDate() / 7);
            //   this.monthCount[weekOfMonth]++;
            // }

            // // this week count
            // const currentWeekStartDate = new Date();
            // currentWeekStartDate.setDate(
            //   currentWeekStartDate.getDate() - currentWeekStartDate.getDay()
            // );
            // const currentWeekEndDate = new Date(currentWeekStartDate);
            // currentWeekEndDate.setDate(currentWeekStartDate.getDate() + 6);
            // if (
            //   startDate.getFullYear() === currentYear &&
            //   startDate >= currentWeekStartDate &&
            //   startDate <= currentWeekEndDate
            // ) {
            //   const dayOfWeek = startDate.getDay();
            //   this.weekCount[dayOfWeek]++;
            // }
          }
          // console.log("yearCount", this.yearCount)
          // console.log("monthCount", this.monthCount)
          // console.log("weekCount", this.weekCount)
        })
      );
    }
    this.totalEarningCost = new Array(this.categoriesYear?.length).fill(0);
    this.totalPayingCost = new Array(this.categoriesYear?.length).fill(0);

    if (this.tripData && this.tripData?.length) {
      await Promise.all(
        this.tripData.map(async (item: any) => {
          if (item && item?.status) {
            let startDate: any = item?.startDate && item?.startDate.toDate();
            startDate = new Date(startDate);
            startDate.setHours(0, 0, 0, 0);
            // Extract expectedEarning
            const expectedEarning = item.expectedEarning || 0;
            const totalPayingCost = item.totalTripExpense || 0;
            // this year count
            // const currentYear = new Date().getFullYear();
            // if (startDate.getFullYear() === currentYear) {
            if (startDate >= startDateOnly && startDate <= endDateOnly) {
              // const currentMonth = startDate.getMonth();

              const startMonth = new Date(startDateOnly).getMonth();
              const reportMonth = startDate.getMonth();

              const monthIndex = (reportMonth >= startMonth)
                ? reportMonth - startMonth
                : 12 - startMonth + reportMonth;

              if (monthIndex >= 0 && monthIndex < this.yearCount?.length) {
                this.yearCount[monthIndex]++;
                this.totalEarningCost[monthIndex] += expectedEarning;
                this.totalPayingCost[monthIndex] += totalPayingCost;
              }

              this.cdRef.detectChanges();
              this.cdRef.markForCheck();
            }
          }
        })
      );
      console.log("totalEarningCost", this.totalEarningCost)
      console.log("totalPayingCost", this.totalPayingCost)
    }


    const currentYear = new Date().getFullYear();

    let filterDateData = this.tripData.filter((item: any) => {
      const startDate = item.startDate?.toDate ? item.startDate.toDate() : new Date(item.startDate);
      return startDate.getFullYear() === currentYear;
    });

    console.log("filterDateData", filterDateData);



  }


  getCategoryName(vtmId: any) {
    let filteredData = this.vtmData.find((x: any) => x.id === vtmId);
    if (filteredData) {
      let filteredVehicleCategory = this.vehicleCategory.filter((x: any) => x.id === filteredData.categoryId);
      console.log("filteredVehicleCategory", filteredVehicleCategory);
      return filteredVehicleCategory[0]?.value
    }
    else {
      return null;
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
