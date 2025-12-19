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
import { LocationMasterService } from '../../location-master/location-master.service';
interface SampleModeData {
  isSampleMode: 'On' | 'Off';
}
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
  locationNameMap: { [key: string]: string } = {};
  endDate: Date = new Date();
  startDate: Date = new Date(
    this.currentDate.getFullYear(),
    this.currentDate.getMonth() - 3,
    this.currentDate.getDate()
  );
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
  // totalCompletedTripByCategory: any = [];
  vtmData: any = [];
  totalOngoingTripData: any = [];
  totalScheduledTripData: any = [];
  locationArray: any[] = [];
  totalVehiclesForMap = 0;
  totalTripData: number = 0;
  totalPlannedTrips: number = 0;
  totalOngoingTrips: number = 0;
  totalCompletedTrips: number = 0;
  totalCancellledTrips: number = 0;
  totalTerminatedTrips: number = 0;
  totalCompletedTripData: any[] = [];
  // totalCompletedTripByCategory: any[] = []; 
  totalEarningCost: any = new Array(12).fill(0);
  totalPayingCost: any = new Array(12).fill(0);
  yearCount: any = new Array(12).fill(0);
  monthCount: any = new Array(5).fill(0);
  weekCount = new Array(7).fill(0);
  categoriesYear: string[];
  completedTableTitle: any;
  completedTripsArray: any;
  isSampleMode!: SampleModeData;
  // completedTripByCategory: any[] = []; // ✅ ADD THIS LINE
  totalCompletedTripByCategory: any;

  private normalizeDate(date: any): Date | null {
    if (!date) return null;
    if (date instanceof Date) return date;
    if (date.toDate) return date.toDate(); // Firestore Timestamp
    return new Date(date);
  }
  private toJSDate(date: any): Date | null {
    if (!date) return null;
    if (date instanceof Date) return date;
    if (date._isAMomentObject) return date.toDate(); // ✅ FIX
    if (date.toDate) return date.toDate(); // Firestore Timestamp
    return new Date(date);
  }


  constructor(private vehicleRegisterService: VehicleRegisterService,
    private tripDashboardService: TripDashboardService,
    private vtmService: VehicleTypeMasterService,
      private locationService: LocationMasterService,
    public cdRef: ChangeDetectorRef,
    private backendService: BackendService,
    private tripScheduleService: TripScheduleService) {
    // const endDate = new Date(
    //   this.currentDate.getTime() - 90 * 24 * 60 * 60 * 1000
    // );
    // this.vtmService.getVehicleCategories();
    // this.startDate = endDate.toISOString().split('T')[0];
    // this.endDate = new Date().toISOString().split('T')[0];

    // const threeMonthsAgo = new Date();
    // threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    // this.startDate = threeMonthsAgo.toISOString().split('T')[0];

    // const yearStart = new Date(new Date().getFullYear(), 0, 1);
    // this.startDate = yearStart.toISOString().split('T')[0];

    // this.vehicleRegisterService.getAllVehicleMaster().subscribe((data: any) => {
    this.backendService.getAllVehicleMasterOfLoggedInUser('Active').subscribe((data: any) => {
      this.vehicleData = data;
       this.buildHeatMap();
      console.log("vehicleData", this.vehicleData);
    })
  }
  private isSampleTrip(item: any): boolean {
    return (
      item?.isSample === true ||
      item?.isSampleMode === 'On'
    );
  }



  ngOnInit() {
   const today = new Date();

// ✅ End date = today (end of day)
this.endDate = new Date(
  today.getFullYear(),
  today.getMonth(),
  today.getDate(),
  23,
  59,
  59
);

// ✅ Start date = 4 months before today (start of day)
const fourMonthsAgo = new Date(today);
fourMonthsAgo.setMonth(today.getMonth() - 3); // last 4 months inclusive
fourMonthsAgo.setHours(0, 0, 0, 0);

this.startDate = fourMonthsAgo;


    // if (!this.startDate || !this.endDate) {
    //   const today = new Date();
    //   const threeMonthsAgo = new Date();
    //   threeMonthsAgo.setMonth(today.getMonth() - 3);

    //   this.startDate = threeMonthsAgo;
    //   this.endDate = today;
    // }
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
    // ✅ ADD THIS BLOCK
    this.backendService.isSampleMode$
      .subscribe((mode: any) => {
        console.log('Dashboard received Sample Mode:', mode);

        this.isSampleMode = mode;

        // 🔁 Recalculate dashboard when mode changes
        if (this.tripData?.length) {
          this.getAllDetailsOfDashboard();
        }
      });
this.locationService.getAllLocationMaster('Active').subscribe((locations: any[]) => {
  locations.forEach(loc => {
    this.locationNameMap[loc.id] = loc.locationName;
  });

  // 🔁 Rebuild heat map AFTER locations load
  this.buildHeatMap();
});



  }

  onDateChange() {
    setTimeout(() => {

      // ✅ FORCE both dates to be JS Date
      this.startDate = this.toJSDate(this.startDate) ?? new Date();
      this.endDate = this.toJSDate(this.endDate) ?? new Date();

      console.log(
        'DATE PICKER VALUES:',
        this.startDate,
        this.endDate
      );

      this.getAllDetailsOfDashboard();
    });
  }

  buildHeatMap(): void {
  if (!this.vehicleData?.length || !Object.keys(this.locationNameMap).length) {
    this.locationArray = [];
    this.totalVehiclesForMap = 0;
    return;
  }

  this.locationArray = this.vehicleData
    .filter(
      (vehicle: any) =>
        vehicle.locationId && this.locationNameMap[vehicle.locationId]
    )
    .map((vehicle: any) => ({
      locationName: this.locationNameMap[vehicle.locationId],
      vehicleCount: 1
    }))
    .reduce((acc: any[], curr: any) => {
      const existing = acc.find(
        x => x.locationName === curr.locationName
      );
      if (existing) {
        existing.vehicleCount++;
      } else {
        acc.push(curr);
      }
      return acc;
    }, []);

  this.totalVehiclesForMap = this.locationArray.reduce(
    (sum, item) => sum + item.vehicleCount,
    0
  );

  console.log('✅ Heat Map Data:', this.locationArray);
}

private resetAllDashboardCounts(): void {
  this.totalTripData = 0;
  this.totalPlannedTrips = 0;
  this.totalOngoingTrips = 0;
  this.totalCompletedTrips = 0;
  this.totalCancellledTrips = 0;
  this.totalTerminatedTrips = 0;

  this.totalCompletedTripData = [];
  this.totalScheduledTripData = [];
  this.totalOngoingTripData = [];
  this.totalCompletedTripByCategory = [];

  this.yearCount = [];
  this.monthCount = [];
  this.weekCount = [];

  this.totalEarningCost = [];
  this.totalPayingCost = [];

  this.locationArray = [];
  this.totalVehiclesForMap = 0;
}


  async getAllDetailsOfDashboard() {
    const realTrips = this.tripData.filter(
      (t: { isSample: boolean; isSampleMode: string; }) => t.isSample !== true && t.isSampleMode !== 'On'
    );

    const sampleTrips = this.tripData.filter(
      (t: { isSample: boolean; isSampleMode: string; }) => t.isSample === true || t.isSampleMode === 'On'
    );

    console.log(
      'DB TOTAL COMPLETED (NO DATE FILTER):',
      this.tripData.filter((t: any) => t.status === 2).length
    );

    const start = this.toJSDate(this.startDate);
    const end = this.toJSDate(this.endDate);

    if (!start || !end) return;

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const startDateOnly = start;
    const endDateOnly = end;

    console.log('DATE RANGE USED:', startDateOnly, endDateOnly);

    // 🔒 FIX: handle inverted date range (VERY IMPORTANT)
    if (startDateOnly > endDateOnly) {
      const tempTime = startDateOnly.getTime();
      startDateOnly.setTime(endDateOnly.getTime());
      endDateOnly.setTime(tempTime);
    }

    const isSampleModeOn =
      this.isSampleMode?.isSampleMode === 'On';

    // 🔥 STEP 1: Decide dashboard base data (VERY IMPORTANT)
    // 🔥 STEP 2 — Decide dashboard source (FINAL FIX)
    let dashboardTrips: any[] = [];

    if (isSampleModeOn) {
  dashboardTrips = sampleTrips;
} else {
  dashboardTrips = realTrips;
}


    console.log(
      'Trips before filter:',
      this.tripData.map((t: any) => ({
        id: t.id,
        status: t.status,
        start: t.startDate,
        end: t.endDate,
        sample: t.isSample,
        sampleMode: t.isSampleMode
      }))
    );

    console.log(
      'Dashboard Trips After Sample Filter:',
      dashboardTrips.length
    );
// ✅ HARD RESET WHEN NO DATA (IMPORTANT)
if (!dashboardTrips || dashboardTrips.length === 0) {
  console.warn('No trips found for dashboard — resetting counts to 0');
  this.resetAllDashboardCounts();
  return;
}

    console.log('Sample Mode ON:', isSampleModeOn);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const completedAllTrips = dashboardTrips.filter((item: { status: number; endDate: any; }) => {
      if (item.status !== 2) return false;

      const endDate = this.toJSDate(item.endDate);
      if (!endDate) return false;

      endDate.setHours(0, 0, 0, 0);

      return endDate >= startDateOnly && endDate <= endDateOnly;
    });


    this.totalCompletedTrips = completedAllTrips.length;
    this.totalCompletedTripData = completedAllTrips;

    console.log({
      completedDB: this.tripData.filter((t: any) => t.status === 2).length,
      completedUI: completedAllTrips.length,
      cancelled: this.totalCancellledTrips,
      terminated: this.totalTerminatedTrips,
    });


    //  this.totalCompletedTripData = this.tripData.filter((item: any) => { 
    //     const isSampleTrip =
    //       item.isSample === true ||
    //       item.isSampleMode?.value?.isSampleMode === 'On';

    //     // sample mode OFF → remove sample trips
    //     if (!isSampleModeOn && isSampleTrip) return false;

    //     return item.status === 2;
    //   });

    if (!this.tripData || !this.tripData.length) return;
    // this.yearCount.fill(0);
    // this.monthCount.fill(0);
    // this.weekCount.fill(0);
    // this.totalEarningCost.fill(0);
    // this.totalPayingCost.fill(0);

    this.categoriesYear = this.getMonthDifference(this.startDate, this.endDate);
    this.yearCount = new Array(this.categoriesYear?.length).fill(0); // Match yearCount with categoriesYear length

    // this.startDate = new Date(this.startDate)
    // this.endDate = new Date(this.endDate)

    // const startDateOnly = this.startDate ? new Date(new Date(this.startDate).setHours(0, 0, 0, 0)) : new Date();
    // const endDateOnly = this.endDate ? new Date(new Date(this.endDate).setHours(0, 0, 0, 0)) : new Date();

    // this.yearCloseCount = new Array(this.categoriesYear?.length).fill(0);
    // this.totalPausedTrips = this.tripData.filter((item: any) => item.status === 3).length;

    // this.totalPlannedTrips = this.tripData.filter((item: any) =>
    //    item.status === 0 &&
    //  item?.startDate &&
    //   item?.startDate.toDate() >= this.startDate &&
    //    item?.startDate.toDate() <= this.endDate).length;

    // this.totalOngoingTrips = this.tripData.filter((item: any) => item.status === 1 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalTripData = this.tripData.filter((item: any) =>item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalCompletedTrips = this.tripData.filter((item: any) => item.status === 2 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalCancellledTrips = this.tripData.filter((item: any) => item.status === 4 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // this.totalTerminatedTrips = this.tripData.filter((item: any) => item.status === 5 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate).length;

    // let CompletedTripByCategory = this.tripData.filter((item: any) => item.status === 2 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    // this.totalScheduledTripData = this.tripData.filter((item: any) => item.status === 0 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    // this.totalOngoingTripData = this.tripData.filter((item: any) => item.status === 1 && item?.startDate && item?.startDate.toDate() >= this.startDate && item?.startDate.toDate() <= this.endDate);

    // this.totalPlannedTrips = this.tripData.filter((item: any) => {
    //   if (item.status === 0 && item?.startDate) {
    //     const tripStartDate = item.startDate.toDate();
    //     tripStartDate.setHours(0, 0, 0, 0); // Set hours to 00:00
    //     return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
    //   }
    //   return false;
    // }).length;
    this.totalScheduledTripData = dashboardTrips.filter((item: any) => {
      // ✅ ONLY planned
      if (item.status !== 0) return false;

      // ❌ if trip already started, do NOT count as scheduled
      if (item.isTripStart === true) return false;

      // ❌ if planned trip already converted to real trip
      if (item.tripPlannedId) return false;

      const tripStartDate = this.toJSDate(item.startDate);
      if (!tripStartDate) return false;

      tripStartDate.setHours(0, 0, 0, 0);

      return (
        tripStartDate >= startDateOnly &&
        tripStartDate <= endDateOnly
      );
    });

    this.totalPlannedTrips = this.totalScheduledTripData.length;
    console.log(
      'FINAL ACTIVE PLANNED TRIPS:',
      this.totalScheduledTripData.map((t: any) => ({
        id: t.id,
        isTripStart: t.isTripStart,
        tripPlannedId: t.tripPlannedId,
        status: t.status
      }))
    );


    // ✅ STORE PLANNED TRIPS ARRAY (THIS IS 25)
    const plannedTrips = this.tripData.filter((item: any) => {
      if (
        item.status !== 0 ||
        !item?.startDate ||
        item.isSample === true ||
        this.isSampleTrip(item)
      ) return false;

      const tripStartDate = item.startDate.toDate();
      tripStartDate.setHours(0, 0, 0, 0);

      return tripStartDate.getTime() >= startDateOnly.getTime()
        && tripStartDate.getTime() <= endDateOnly.getTime();
    });

    console.log(
      'Sample planned trips (REAL):',
      this.tripData.filter(
        (t: any) => t.status === 0 && t.isSampleMode?.value?.isSampleMode === 'On'
      )
    );
    console.log(
      'REAL sample planned trips:',
      this.tripData.filter((t: any) => t.status === 0 && (t.isSample === true || t.isSampleMode === 'On'))
    );

    console.log(
      'Planned trips:',
      this.tripData.filter((t: any) => t.status === 0)
    );
    console.log(
      'Sample planned trips:',
      this.tripData.filter((t: any) => t.status === 0 && t.isSampleMode === true)
    );

    console.log('Completed Trips (UI):', completedAllTrips.length);
    console.log(
      'Completed Trips missing endDate:',
      this.tripData.filter((t: any) => t.status === 2 && !t.endDate)
    );

    this.totalOngoingTrips = dashboardTrips.filter((item: any) => {
      if (item.status === 1 && item?.startDate) {
        const tripStartDate = item.startDate.toDate();
        tripStartDate.setHours(0, 0, 0, 0);
        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    // this.totalTripData = this.tripData.filter((item: any) => {
    //   if (item?.startDate) {
    //     const tripStartDate = item.startDate.toDate();
    //     tripStartDate.setHours(0, 0, 0, 0);
    //     return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
    //   }
    //   return false;
    // }).length;

    // this.totalCompletedTrips = this.tripData.filter((item: any) => {
    //   if (item.status === 2 && item?.startDate) {
    //     const tripStartDate = item.startDate.toDate();
    //     tripStartDate.setHours(0, 0, 0, 0);
    //     return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
    //   }
    //   return false;
    // }).length;
    //     this.totalCompletedTrips = completedAllTrips.length;
    // this.totalCompletedTripData = completedAllTrips;

    this.totalCancellledTrips = dashboardTrips.filter((item: any) => {
      if (item.status === 4 && item?.startDate) {
        const tripStartDate = this.toJSDate(item.startDate);
        if (!tripStartDate) return false;

        tripStartDate.setHours(0, 0, 0, 0);

        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalTerminatedTrips = dashboardTrips.filter((item: any) => {
      if (item.status === 5 && item?.startDate) {
        const tripStartDate = this.toJSDate(item.startDate);
        if (!tripStartDate) return false;

        tripStartDate.setHours(0, 0, 0, 0);

        return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
      }
      return false;
    }).length;

    this.totalTripData =
      this.totalCompletedTrips +
      this.totalCancellledTrips +
      this.totalTerminatedTrips;

    console.log(
      'RANGE CHECK:',
      startDateOnly,
      endDateOnly
    );

    // this.totalCompletedTripData = this.tripData.filter((item: any) => {
    //   const invalidCompleted = this.totalCompletedTripData.filter(
    //     (t: any) => !t.startDate || !t.endDate
    //   );
    //   console.log(
    //     'Completed trips missing dates:',
    //     invalidCompleted.length,
    //     invalidCompleted
    //   );
    //   const isSampleTrip =  item.isSample === true ||   item.isSampleMode?.value?.isSampleMode === 'On';
    //   // sample mode handling
    //   if (!isSampleModeOn && isSampleTrip) {
    //     return false;
    //   }
    //   // ONLY completed check
    //   return item.status === 2;
    // });
    // this.totalCompletedTripData = completedAllTrips;

    console.log(
      'FINAL Completed Trip Data for table:',
      this.totalCompletedTripData.length,
      this.totalCompletedTripData
    );
    // const CompletedTripByCategory = this.totalCompletedTripData;

    const CompletedTripByCategory = completedAllTrips;




    //upcoming change to complete
    // this.totalScheduledTripData = this.tripData.filter((item: any) => {
    //   if (item.status === 2 && item?.startDate) {
    //     const tripStartDate = item.startDate.toDate();
    //     tripStartDate.setHours(0, 0, 0, 0);
    //     return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
    //   }
    //   return false;
    // });
    // this.totalScheduledTripData = dashboardTrips.filter((item: any) => {
    //   if (
    //     item.status !== 0 ||        // ✅ PLANNED
    //     !item?.startDate ||
    //     item.isSample === true ||
    //     this.isSampleTrip(item)
    //   ) return false;

    //   const tripStartDate = this.toJSDate(item.startDate);
    //   if (!tripStartDate) return false;

    //   tripStartDate.setHours(0, 0, 0, 0);

    //   return (
    //     tripStartDate.getTime() >= startDateOnly.getTime() &&
    //     tripStartDate.getTime() <= endDateOnly.getTime()
    //   );
    // });




    console.log("this.totalScheduledTripData", this.totalScheduledTripData);
    console.log(
      'Scheduled trips used in card:',
      this.totalScheduledTripData.length
    );
    console.log({
      completedTrips: completedAllTrips.length,
      cancelledTrips: this.totalCancellledTrips,
      terminatedTrips: this.totalTerminatedTrips,
    });


    // this.totalOngoingTripData = this.tripData.filter((item: any) => {
    //   if (item.status === 1 && item?.startDate) {
    //     const tripStartDate = item.startDate.toDate();
    //     tripStartDate.setHours(0, 0, 0, 0);
    //     return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;
    //   }
    //   return false;
    // });

    // this.totalOngoingTripData = dashboardTrips.filter((item: any) => {
    //   if (
    //     item.status !== 1 ||                 // Ongoing
    //     !item?.startDate ||
    //     item.isSample === true ||             // 🔥 exclude sample
    //     this.isSampleTrip(item)
    //   ) return false;

    //   const tripStartDate = this.toJSDate(item.startDate);
    //   if (!tripStartDate) return false;

    //   tripStartDate.setHours(0, 0, 0, 0);


    //   return tripStartDate >= startDateOnly && tripStartDate <= endDateOnly;

    // });
    this.totalOngoingTripData = dashboardTrips.filter((item: any) => {
      if (item.status !== 1) return false;

      // sample-mode isolation already applied in dashboardTrips
      return true;
    });
    console.log("this.totalOngoingTripData", this.totalOngoingTripData);
    console.log(
      'Ongoing trips used in card:',
      this.totalOngoingTripData.length
    );


    console.log("CompletedTripByCategory", CompletedTripByCategory);

    if (CompletedTripByCategory) {
      this.totalCompletedTripByCategory = CompletedTripByCategory
        .map((item: any) => {
          const vehicle = this.vehicleData.find(
            (v: any) => v.id === item.vehicleId
          );

          // 👇 fallback category
          return vehicle
            ? this.getCategoryName(vehicle.vehicleTypeMaster)
            : 'UNKNOWN';
        })
        .reduce((acc: any[], category: string) => {
          const existing = acc.find(e => Object.keys(e)[0] === category);
          if (existing) {
            existing[category]++;
          } else {
            acc.push({ [category]: 1 });
          }
          return acc;
        }, []);

      console.log(
        'Completed trips without vehicle:',
        this.totalCompletedTripData.filter(
          t => !this.vehicleData.find((v: any) => v.id === t.vehicleId)
        )
      );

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
    console.log(
      'Sample trip keys:',
      Object.keys(this.tripData[0] || {})
    );

    // this.locationArray = this.vehicleData
    //   .filter((vehicle: any) => vehicle.locationId)
    //   .map((vehicle: any) => {
    //     const locationName = this.locationNameMap[vehicle.locationId];

    //     return locationName
    //       ? { locationName, vehicleCount: 1 }
    //       : null;
    //   })
    //   .filter(Boolean)
    //   .reduce((acc: any[], curr: any) => {
    //     const existing = acc.find(
    //       x => x.locationName === curr.locationName
    //     );

    //     if (existing) {
    //       existing.vehicleCount++;
    //     } else {
    //       acc.push(curr);
    //     }

    //     return acc;
    //   }, []);


    // this.totalVehiclesForMap = this.locationArray.reduce(
    //   (sum, item) => sum + item.vehicleCount,
    //   0
    // );

    // console.log('locationArray (HeatMap)', this.locationArray);
    // console.log('totalVehiclesForMap', this.totalVehiclesForMap);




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


  getMonthDifference(startDate: any, endDate: any): string[] {
    console.log('SAFE RANGE AFTER MONTH CALC:', startDate, endDate);

    const startRaw = this.toJSDate(startDate);
    const endRaw = this.toJSDate(endDate);

    if (!startRaw || !endRaw) return [];

    // ✅ CLONE to avoid mutation
    const start = new Date(startRaw.getTime());
    const end = new Date(endRaw.getTime());


    const months: string[] = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    while (start <= end) {
      months.push(monthNames[start.getMonth()]);
      start.setMonth(start.getMonth() + 1);
    }
    return months;
  }



}
