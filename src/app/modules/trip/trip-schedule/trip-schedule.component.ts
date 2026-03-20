import { DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TripSchedule } from 'src/app/shared/interfaces/trip-schedule';
import { AuthService } from 'src/app/shared/services/auth.service';
import { TripScheduleFormComponent } from './trip-schedule-form/trip-schedule-form.component';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { TripScheduleService } from './trip-schedule.service';
import { FormControl } from '@angular/forms';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import * as _ from "lodash";
import * as moment from 'moment';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { TripCalendarViewService } from '../trip-calendar-view/trip-calendar-view.service';
import { Timestamp } from '@angular/fire/firestore';
import { EndTripDialogComponent } from './end-trip-dialog/end-trip-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { NotificationService } from 'src/app/shared/components/notification/notification.service';
import { ModuleIcon, ModuleNames, NotificationEnum, NotificationType } from 'src/app/shared/interfaces/notification-master';
import { NotificationChannel } from 'src/app/shared/interfaces/notification-settings-master';
import { CancelTripDialogComponent } from './cancel-trip-dialog/cancel-trip-dialog.component';
import { TripUpdateComponent } from '../trip-update/trip-update.component';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { BackendService } from '@app/shared/services/backend.service';
// import * as moment from 'moment';

@Component({
  selector: 'app-trip-schedule',
  templateUrl: './trip-schedule.component.html',
  styleUrls: ['./trip-schedule.component.scss']
})
export class TripScheduleComponent implements OnInit, OnDestroy {
  accessRoles: RolesBasedAuthorization;
  tripScheduleData: TripSchedule[] = [];
  vehicleList: any = [];
  tripInformation: any = [];
  tripCardInfo: any[] = [];
  selectedMonth: string = 'Today';
  columnFilteringEnabled = false;
  private subscriptions: Subscription[] = [];
  tempEmpList: any = [];
  tempDriverList: any = [];
  public tripStatus = TripStatus;
  selectedVehicle: any[] = [];
  ranges: any = {
    Today: [moment(), moment()],
    Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
    'Last 7 Days': [moment().subtract(6, 'days'), moment()],
    'Last 30 Days': [moment().subtract(29, 'days'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [
      moment().subtract(1, 'month').startOf('month'),
      moment().subtract(1, 'month').endOf('month'),
    ],
    'This Year': [moment().startOf('year'), moment().endOf('year')]
  };
  searchValue: string = '';
  selectedDrivers: any[] = [];
  driversList: EmployeeMaster[] = [];
  destroy$: Subject<boolean> = new Subject<boolean>();

  filteredPlannedTrips: any[] = [];
  filteredOngoingTrips: TripCardInfo[] = [];
  filteredCompletedTrips: TripCardInfo[] = [];
  // TRIP_STATUS = {
  //   99 : 'all',
  //   0: 'Planned',
  //   1: 'Ongoing',
  //   2: 'Completed',
  //   3: 'Cancelled',
  //   4: 'Terminated',
  // };
  selectedStatuses: any[] = [];
  tempVehicleList: VehicleMaster[] = [];
  allVehicles: any[] = [];
  allTripData: any[] = [];
  plannedTripData: any = [];
  ongoingTripData: any = [];
  @ViewChild('filterValue1') filterValue1: ElementRef;
  showVehicleList: boolean = false;
  tempStatusList: any;
  vehicleTypeMasterData: any;
  // driver: any;
  vehicleMake: any;
  vehicleModel: any;
  getAccessRole: any;
  filteredCancelledTrips: any[];

  constructor(
    private datePipe: DatePipe,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    public dialog: MatDialog,
    public vehicleMasterService: VehicleRegisterService,
    public tripScheduleService: TripScheduleService,
    public empMasterService: EmployeeMasterService,
    private tripCalendarService: TripCalendarViewService,
    private cdRef: ChangeDetectorRef,
    public toasterService: ToasterService,
    public notificationService: NotificationService,
    public vehicleTypeMasterService: VehicleTypeMasterService,
    public backendService:BackendService,
  ) {
    this.vehicleTypeMasterService.getAllVehicleTypeMaster().subscribe(data => {
      console.log("vehicleTypeMaster", data)
      this.vehicleTypeMasterData = data;
    })

    this.vehicleTypeMasterService.vehicleMakes$.subscribe(data => {
      this.vehicleMake = data;
    })

    this.vehicleTypeMasterService.vehicleModels$.subscribe(data => {
      this.vehicleModel = data;
    })
  }

  public ngOnInit(): void {
    this.getAccessRoles();
    this.getVehicleData();
    this.tripScheduleService.getTripInformation().subscribe(tripInfo => {
      this.allTripData = tripInfo;
      this.plannedTripData = tripInfo.filter(x => x['isTripStart'] == false)
      this.ongoingTripData = tripInfo.filter(x => x['tripType'] == "tripActual")
      console.log("this.allTripData", this.allTripData)
    })
    this.tripCalendarService
      .getEmployees()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          // this.driversList = res;
          // this.driver = res;
          // this.driversList = res.filter((x: any) => {
          //   return x['type'] === 'driver';
          // });
          this.findDriver(null);
        },
      });
    this.findStatus(undefined);
    this.tripCalendarService.getVehicles()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: vehicles => {
          this.allVehicles = vehicles;
          setTimeout(() => {
            this.findVehicle(null);
          }, 1000);
        },
      });
    //     this.filterTripsByPeriod('planned');
    // this.filterTripsByPeriod('ongoing');
    // this.filterTripsByPeriod('completed');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
    this.destroy$.next(true);
  }

  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Trip Schedule',
        'Trip'
      );
      this.getAccessRole = data[0];
      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});

      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  openCreateFormDialog(enterAnimationDuration: string, exitAnimationDuration: string, action: string, document: any, pageTitle: any): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '95vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '95vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      // tripScheduleData: this.tripScheduleData
      tripScheduleData: document,
      pageTitle: pageTitle,
      canDelete: this.getAccessRole.canDelete,
    };
    console.log(document, dialogConfig.data);
    if (pageTitle == 'Plan Trip') {
      dialogConfig.data.plannedTrip = this.plannedTripData
    }
    if (pageTitle == 'Add Trip' || pageTitle == 'Plan Trip' || pageTitle == 'Edit Trip') {
      dialogConfig.data.ongoingTrip = this.ongoingTripData
    }
    const dialogRef = this.dialog.open(TripScheduleFormComponent, dialogConfig);

    this.subscriptions.push(
      dialogRef.afterClosed().subscribe(result => {
        console.log('VehicleTypeMasterForm Dialog result:', result);
      })
    );
  }

  getVehicleData() {
    const vehicleSub = this.vehicleMasterService.getAllVehicleMaster().subscribe(vehicleData => {
      this.vehicleList = vehicleData;
      const tripSub = this.tripScheduleService.getTripInformation().subscribe((tripData) => {
        this.subscriptions.push(this.empMasterService.getAllEmployeeMaster().subscribe(data => {
          this.tempEmpList = data;
          this.tempDriverList = data.filter(x => {
            return x['type'] === 'driver' && x['status'] === 'Active';
          });
          this.driversList = this.tempDriverList
          this.processTripData(tripData);
          this.tripInformation = tripData;
        }));
      });
      this.subscriptions.push(tripSub);
    });
    this.subscriptions.push(vehicleSub);
  }
  convertToDate(input: any): Date {
    if (input instanceof Timestamp) {
      return input.toDate();
    } else if (input instanceof Date) {
      return input;
    } else if (typeof input === 'string' || typeof input === 'number') {
      const date = new Date(input);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    return input;
  }
  processTripData(tripData: any) {
    console.log("tripData", tripData);
    console.log("this.tripStatus", this.tripStatus);
    this.tripCardInfo = []
    tripData.filter((x: TripSchedule) => x?.status != this.tripStatus.Deleted).forEach((trip: any) => {
      const vehicleInfo: any = this.vehicleList.find((x: { id: any; }) => x.id == trip.vehicleId);
      if (vehicleInfo) {
        let profileImage = 'assets/img/user/user12.jpg';

        let empInfo = this.tempEmpList.find((x: any) => x['id'] == trip.driverId);
        if (empInfo) {
          profileImage = empInfo['profileImg'] ?? 'assets/img/user/user12.jpg';
        }

        this.tripCardInfo.push({
          tripTitle: trip.title,
          driverId: trip.driverId,
          vehicleImg: vehicleInfo.vehicleImg,
          vehicleId: vehicleInfo.id,
          numberPlate: vehicleInfo.numberPlate,
          driverName: empInfo != undefined ? empInfo.name : '',
          driverImg: profileImage,
          // startDate: trip.startDate ? trip.startDate.toDate() : null,
          // endDate: trip.endDate ? trip.endDate.toDate() : null,
          // // ← ADD THESE TWO LINES:
          startTime: trip.startTime ?? '',
          // // endTime: trip.endTime ?? '',
          // pauseDate: trip.pauseDate ? trip.pauseDate.toDate() : null,
          // resumeDate: trip.resumeDate ? trip.resumeDate.toDate() : null,
          startDate: this.convertToDate(trip.startDate),
endDate: this.convertToDate(trip.endDate),
pauseDate: this.convertToDate(trip.pauseDate),
resumeDate: this.convertToDate(trip.resumeDate),
          pauseTime: trip.pauseTime != null ? trip.pauseTime : '',
          resumeTime: trip.resumeTime != undefined ? trip.resumeTime : '',
          endTime: trip.endTime ?? '', pauseReason: trip.pauseReason != undefined ? trip.pauseReason : '',
          endReason: trip.endReason != undefined ? trip.endReason : '',
          reason: trip.reason != undefined ? trip.reason : '',
          ETA: trip.endDate ? trip.endDate.toDate().toString() : '',
          status: trip.status ?? TripStatus.Scheduled,
          tripId: trip.id,
          progress: 40,
          odometerReading: trip.odometerReading != undefined ? trip.odometerReading : 0,
          // tripType:trip.tripType!=undefined ? trip.tripType:'',
          isTripStart: trip.isTripStart != undefined ? trip.isTripStart : false,
          tripType: trip.tripType,
          isGeneratedAccessCode:trip.isGeneratedAccessCode??false,


        });

      }
    });

    this.filterTripsByPeriod(this.selectedPeriodPlanned, 'planned', 'tripPlanned');
    this.filterTripsByPeriod(this.selectedPeriodOngoing, 'ongoing', 'tripActual');
    this.filterTripsByPeriod(this.selectedPeriodCompleted, 'completed', 'tripCompleted');

    console.log("this.tripCardInfo", this.tripCardInfo)

    // this.calculateProgress(trip.startDate.toDate(), trip.endDate.toDate())

    // // if (this.selectedVehicle) {
    // //   let vehicleInfo = this.selectedVehicle?.numberPlate
    // //   this.tripCardInfo = this.tripCardInfo.filter(x => x.numberPlate == vehicleInfo);

    // // }
    // if (this.selectedVehicle && this.selectedVehicle.length > 0) {
    //   let selectedVehicleIds = this.selectedVehicle.map(plate => {
    //     let vehicle = this.vehicleList.find((v: { numberPlate: any; }) => v.numberPlate === plate);
    //     return vehicle ? vehicle.id : null;
    //   }).filter(id => id !== null);

    //   this.tripCardInfo = this.tripCardInfo.filter(item => selectedVehicleIds.includes(item.vehicleId));

    // }
    // // filter by status
    // if (this.selectedStatuses && this.selectedStatuses.length > 0) {
    //   if (!this.selectedStatuses.includes(TripStatus[99])) {
    //     this.tripCardInfo = this.tripCardInfo.filter(x => this.selectedStatuses.includes(x.status));

    //   }
    // }

    // if (this.selectedDrivers && this.selectedDrivers.length > 0) {
    //   this.tripCardInfo = this.tripCardInfo.filter(
    //     trip => this.selectedDrivers.includes(trip.driverName)
    //   );

    // }

    // if (this.searchValue) {
    //   this.tripCardInfo = this.tripCardInfo.filter(x => x.driverName.includes(this.searchValue) ||
    //     x.numberPlate.includes(this.searchValue) ||
    //     x.tripId.includes(this.searchValue) ||
    //     x.tripTitle.includes(this.searchValue));
    // }

    // if (this.selectedDate) {
    //   // this.tripCardInfo = this.tripCardInfo.filter(x =>
    //   //   moment(x.startDate, "DD/MM/YYYY").toDate() >= moment(this.selectedDate.startDate, "DD/MM/YYYY").toDate() &&
    //   //   moment(x.endDate, 'DD/MM/YYYY').toDate() <= moment(this.selectedDate.endDate, "DD/MM/YYYY").toDate()
    //   // );

    //   const startDateFilter = moment(this.selectedDate.startDate, "DD/MM/YYYY").startOf('day');
    //   const endDateFilter = moment(this.selectedDate.endDate, "DD/MM/YYYY").endOf('day');

    //   this.tripCardInfo = this.tripCardInfo.filter(x => {
    //     const tripStartDate = moment(x.startDate);
    //     const tripEndDate = moment(x.endDate);
    //     return tripStartDate.isSameOrAfter(startDateFilter) && (x.endDate === null || tripEndDate.isSameOrBefore(endDateFilter));
    //   });


    // }
    //console.log('tripCardInfo', this.tripCardInfo);
    this.cdRef.detectChanges();
  }


  getVehicleStatus(vehicleId: string) {
    let statusOfVeh = this.vehicleList.find((x: any) => x.id == vehicleId);
    // console.log("statusOfVeh",statusOfVeh)
    if (statusOfVeh?.vehicleStatus == 'Idle' || statusOfVeh?.vehicleStatus == 'idle') {
      return true;
    }
    else {
      return false;
    }
  }


  getFilteredTripData() {
    console.log("this.allTripData", this.allTripData);

    let data = [...this.allTripData];
    console.log("maintenanceServiceData", data);

    this.tripCardInfo = []

    data.filter((x: TripSchedule) => x?.status != this.tripStatus.Deleted).forEach((trip: any) => {
      const vehicleInfo: any = this.vehicleList.find((x: { id: any; }) => x.id == trip.vehicleId);
      if (vehicleInfo) {
        let profileImage = 'assets/img/user/user12.jpg';

        let empInfo = this.tempEmpList.find((x: any) => x['id'] == trip.driverId);
        if (empInfo) {
          profileImage = empInfo['profileImg'] ?? 'assets/img/user/user12.jpg';
        }

        this.tripCardInfo.push({
          tripTitle: trip.title,
          vehicleImg: vehicleInfo.vehicleImg,
          vehicleId: vehicleInfo.id,
          numberPlate: vehicleInfo.numberPlate,
          driverName: empInfo != undefined ? empInfo.name : '',
          driverImg: profileImage,
          // startDate: trip.startDate ? trip.startDate.toDate() : null,
          // endDate: trip.endDate ? trip.endDate.toDate() : null,
          // // ← ADD THESE TWO LINES:
          startTime: trip.startTime ?? '',
          // // endTime: trip.endTime ?? '',
          // pauseDate: trip.pauseDate ? trip.pauseDate.toDate() : null,
          // resumeDate: trip.resumeDate ? trip.resumeDate.toDate() : null,
          startDate: this.convertToDate(trip.startDate),
endDate: this.convertToDate(trip.endDate),
pauseDate: this.convertToDate(trip.pauseDate),
resumeDate: this.convertToDate(trip.resumeDate),
          pauseTime: trip.pauseTime != null ? trip.pauseTime : '',
          resumeTime: trip.resumeTime != undefined ? trip.resumeTime : '',
          endTime: trip.endTime ?? '', pauseReason: trip.pauseReason != undefined ? trip.pauseReason : '',
          endReason: trip.endReason != undefined ? trip.endReason : '',
          reason: trip.reason != undefined ? trip.reason : '',
          ETA: trip.endDate ? trip.endDate.toDate().toString() : '',
          status: trip.status ?? TripStatus.Scheduled,
          tripId: trip.id,
          progress: 40,
          odometerReading: trip.odometerReading != undefined ? trip.odometerReading : 0,
          // tripType:trip.tripType!=undefined ? trip.tripType:'',
          isTripStart: trip.isTripStart != undefined ? trip.isTripStart : false,
          tripType: trip.tripType,
          isGeneratedAccessCode:trip.isGeneratedAccessCode??false
        });
      }
    });

    console.log("this.tripCardInfo", this.tripCardInfo);


    if (this?.selectedVehicle && this.selectedVehicle?.length > 0) {
      console.log("this.selectedVehicle ", this.selectedVehicle)
      let selectedVehicleIds = this.selectedVehicle.map(plate => {
        let vehicle = this.vehicleList.find((v: { numberPlate: any; }) => v.numberPlate === plate);
        return vehicle ? vehicle.id : null;
      }).filter(id => id !== null);

      this.tripCardInfo = this.tripCardInfo.filter(item => selectedVehicleIds.includes(item.vehicleId));
    }

    if (this?.selectedDrivers && this.selectedDrivers?.length > 0) {
      console.log("this.selectedDrivers ", this.selectedDrivers)
      this.tripCardInfo = this.tripCardInfo.filter(
        trip => this.selectedDrivers.includes(trip.driverName)
      );
    }

    // filter by status
    if (this?.selectedStatuses && this?.selectedStatuses?.length > 0) {
      console.log("this.selectedStatuses ", this.selectedStatuses)
      if (!this.selectedStatuses.includes(TripStatus[99])) {
        this.tripCardInfo = this.tripCardInfo.filter(x => this.selectedStatuses.includes(x.status));
      }
    }

    if (this.searchValue != '') {
      console.log("this.searchValue ", this.searchValue)
      // this.tripCardInfo = this.tripCardInfo.filter(x => x.driverName.includes(this.searchValue) ||
      //   x.numberPlate.includes(this.searchValue) ||
      //   x.tripId.includes(this.searchValue) ||
      //   x.tripTitle.includes(this.searchValue));
      if (!this.searchValue) {
  this.processTripData(this.allTripData);
  return;
}
      const search = this.searchValue.toLowerCase();

this.tripCardInfo = this.tripCardInfo.filter(x =>
  (x.driverName || '').toLowerCase().includes(search) ||
  (x.numberPlate || '').toLowerCase().includes(search) ||
  (x.tripId || '').toLowerCase().includes(search) ||
  (x.tripTitle || '').toLowerCase().includes(search)
);

    }

    // if (this.selectedDate) {
    //   console.log("this.selectedDate ",this.selectedDate)
    //   // this.tripCardInfo = this.tripCardInfo.filter(x =>
    //   //   moment(x.startDate, "DD/MM/YYYY").toDate() >= moment(this.selectedDate.startDate, "DD/MM/YYYY").toDate() &&
    //   //   moment(x.endDate, 'DD/MM/YYYY').toDate() <= moment(this.selectedDate.endDate, "DD/MM/YYYY").toDate()
    //   // );

    //   const startDateFilter = moment(this.selectedDate.startDate, "DD/MM/YYYY").startOf('day');
    //   const endDateFilter = moment(this.selectedDate.endDate, "DD/MM/YYYY").endOf('day');

    //   this.tripCardInfo = this.tripCardInfo.filter(x => {
    //     const tripStartDate = moment(x.startDate);
    //     const tripEndDate = moment(x.endDate);
    //     return tripStartDate.isSameOrAfter(startDateFilter) && (x.endDate === null || tripEndDate.isSameOrBefore(endDateFilter));
    //   });
    // }


    if (this.tripCardInfo) {
      console.log("tripCardInfo 442", this.tripCardInfo)
      this.filterTripsByPeriod(this.selectedPeriodPlanned, 'planned', 'tripPlanned');
      this.filterTripsByPeriod(this.selectedPeriodOngoing, 'ongoing', 'tripActual');
      this.filterTripsByPeriod(this.selectedPeriodCompleted, 'completed', 'tripCompleted');
    }

  }

  convertToDateTime(date: Date, time: string): Date {
    if (date && time) {
      const [hours, minutes] = time.split(':').map(Number);
      const seconds = 0;
      return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, seconds);
    }
    return new Date();
  }

  convertDateToString(dates: Date): string {
    let date = dates instanceof Timestamp ? dates.toDate() : dates;
    if (date) {
      const year = date.getFullYear().toString().padStart(4, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hour = date.getHours().toString().padStart(2, '0');
      const minute = date.getMinutes().toString().padStart(2, '0');


      return `${day}/${month}/${year} ${hour}:${minute}`;
    }
    else {
      return '';
    }

  }

  calculateDuration(givenDateTime: Date): string {
    const now = new Date();
    const delta = now.getTime() - givenDateTime.getTime();

    if (delta < 0) {
      return "Date time in the future";
    }

    const seconds = Math.abs(delta / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) {
      return "Arriving shortly";
    } else if (hours < 24) {
      return `${hours} hours`;
    } else if (days < 7) {
      return `${days} days`;
    } else {
      return `${Math.floor(days / 7)} weeks`;
    }
  }

  calculateProgress(startTime: Date, endTime: Date): number {
    const currentTime = new Date();
    startTime = new Date(startTime);
    endTime = new Date(endTime);

    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      throw new Error("Invalid start or end time");
    }
    // if (endTime <= startTime) {
    //   throw new Error("End time cannot be before start time");
    // }

    const totalDuration = endTime.getTime() - startTime.getTime();
    const elapsedTime = currentTime.getTime() - startTime.getTime();

    // return Math.min(Math.max(elapsedTime / totalDuration, 0), 1) * 100;
    return Math.round(
      Math.min(Math.max(elapsedTime / totalDuration, 0), 1) * 100
    );
  }

  selectMonth(month: string) {
    this.selectedMonth = month;

    let filteredData;
    switch (month) {
      case 'Today':
        filteredData = this.tripCardInfo.filter(x => x.startDate.toDateString() === new Date().toDateString());
        break;
      case 'Last Month':
        filteredData = this.tripCardInfo.filter(x => x.startDate >= this.getFirstDayOfLastMonth() && x.startDate <= this.getLastDayOfLastMonth());
        break;
      case 'Last Year':
        filteredData = this.tripCardInfo.filter(x => x.startDate >= this.getFirstDayOfLastYear() && x.startDate <= this.getLastDayOfLastYear());
        break;
      default:
        filteredData = this.tripCardInfo;
        break;
    }
    // Apply your dataSource logic here with the filtered data
  }

  private getFirstDayOfLastMonth(): Date {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth() - 1, 1);
  }

  private getLastDayOfLastMonth(): Date {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 0);
  }

  private getFirstDayOfLastYear(): Date {
    const today = new Date();
    return new Date(today.getFullYear() - 1, 0, 1);
  }

  private getLastDayOfLastYear(): Date {
    const today = new Date();
    return new Date(today.getFullYear() - 1, 11, 31);
  }

  applyFilter(event: Event) {
    const filterText = (
      this.filterValue1.nativeElement as HTMLInputElement
    ).value
      .trim()
      .toLowerCase();
    this.tempVehicleList = this.vehicleList.filter(
      (x: any) =>
        x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
        x?.vehicleTypeMaster?.trim().toLowerCase().includes(filterText)

    );
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  resetFilters() {
    this.filters = {};
    const inputElements = document.getElementsByClassName('filter-input') as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }
    // Apply your filter logic here
  }

  filters: { [key: string]: string[] } = {};
  activeFilters: { column: string; values: string[] }[] = [];
  // ToDate = new FormControl(new Date());
  // FromDate = new FormControl(new Date(new Date().setDate(new Date().getDate() - 7)));
  selectedDate =
    {
      startDate: moment().startOf('month').format('DD/MM/YYYY'),
      endDate: moment().format('DD/MM/YYYY'),
    };

  selectedFromDateChange() {
    // let dateFilteredData = this.notification_infos.filter(x => x.triggeredDate >= new Date(this.FromDate.value as Date));
    // this.dataSource = new MatTableDataSource<NotificationMaster>(dateFilteredData);
    // this.FromDate = new FormControl(new Date(this.FromDate.value as Date));
  }

  selectedToDateChange() {
    // let dateFilteredData = this.notification_infos.filter(x => x.triggeredDate <= new Date(this.ToDate.value as Date));
    // this.dataSource = new MatTableDataSource<NotificationMaster>(dateFilteredData);
    // this.ToDate = new FormControl(new Date(this.ToDate.value as Date));
  }

  // UpdateTripStatus(tripId: string, tripStatus: TripStatus){
  //   // this.subscriptions.push(this.tripScheduleService.getTripInformation().subscribe(x => {
  //   let selectedTrip = this.tripInformation.find((x: any) => x['id'] == tripId);
  //     if (selectedTrip) {
  //       selectedTrip['status'] = -1;
  //       this.tripScheduleService.updateTripSchedule(tripId, (selectedTrip as TripSchedule));
  //       selectedTrip['status'] = tripStatus;
  //       this.tripScheduleService.createTripSchedule((selectedTrip as TripSchedule));
  //     }
  //   // }))
  // }
  // plannedTimePeriods = ['This Week', 'Next Week', 'This Month', 'Next Month', 'This Quarter', 'Next Quarter', 'This Year']
  // plannedTimePeriods = ['This Week', 'Next Week', 'This Month', 'Next Month', 'This Quarter', 'Next Quarter', 'This Year']
  plannedTimePeriods = ['This Week', 'Last Week', 'Next Week', 'This Month', 'Last Month', 'Next Month', 'This Quarter', 'Last Quarter', 'Next Quarter', 'This Year', 'Last Year'];
  timePeriods = ['This Week', 'Last Week', 'Next Week', 'This Month', 'Last Month', 'Next Month', 'This Quarter', 'Last Quarter', 'Next Quarter', 'This Year', 'Last Year'];
  completedTimePeriods = ['This Week', 'Last Week', 'This Month', 'Last Month', 'This Quarter', 'Last Quarter', 'This Year', 'Last Year']
  // selectedPeriod = 'One Month';
  selectedPeriodPlanned = 'This Week';
  selectedPeriodOngoing = 'This Week';
  selectedPeriodCompleted = 'This Week';



  // getFilteredTrips(tripCardInfo: TripCardInfo[], tripStatuses: TripStatus[]) {
  //   return tripCardInfo.filter(x => tripStatuses.includes(x.status));
  // }
  getFilteredTrips(tripCardInfo: TripCardInfo[], tripStatuses: TripStatus[], selectedPeriod: string) {
    // console.log("tripCardInfo,tripStatuses,selectedPeriod", tripCardInfo, tripStatuses, selectedPeriod);

    // const now = moment(this.selectedDate.startDate, "DD/MM/YYYY");
    // let periodEnd: moment.Moment;
    // let periodStart: moment.Moment;
    // const startDateFilter = moment(this.selectedDate.startDate, "DD/MM/YYYY").startOf('day');
    // const endDateFilter = moment(this.selectedDate.endDate, "DD/MM/YYYY").endOf('day');

    // // this.tripCardInfo = this.tripCardInfo.filter(x => {
    // //   const tripStartDate = moment(x.startDate);
    // //   const tripEndDate = moment(x.endDate);

    // //   return tripStartDate.isSameOrAfter(startDateFilter) && tripEndDate.isSameOrBefore(endDateFilter);
    // // switch (selectedPeriod) {
    // //   case 'One Week':
    // //     periodStart = now.clone().startOf('week');
    // //     periodEnd = now.clone().endOf('week');
    // //     break;
    // //   case 'One Month':
    // //     periodStart = now.clone().startOf('month');
    // //     periodEnd = now.clone().endOf('month');
    // //     break;
    // //   case 'Three Months':
    // //     periodStart = now.clone().subtract(3, 'months').startOf('month');
    // //     periodEnd = now.clone().endOf('month');
    // //     break;
    // //   case 'Six Months':
    // //     periodStart = now.clone().subtract(6, 'months').startOf('month');
    // //     periodEnd = now.clone().endOf('month');
    // //     break;
    // //   case 'One Year':
    // //     periodStart = now.clone().startOf('year');
    // //     periodEnd = now.clone().endOf('year');
    // //     break;
    // //   default:
    // //     periodStart = now.clone().startOf('month');
    // //     periodEnd = now.clone().endOf('month');
    // // }
    // switch (selectedPeriod) {
    //   case 'This Week':
    //     periodStart = now.clone().startOf('week');
    //     periodEnd = now.clone().endOf('week');
    //     // periodStart = now.clone().startOf('week');
    //     // periodEnd = now.clone().endOf('week');

    //     break;
    //   case 'Next Week':
    //     periodStart = now.clone().add(1, 'week').startOf('week');
    //     periodEnd = now.clone().add(1, 'week').endOf('week');
    //     break;
    //   case 'This Month':
    //     periodStart = now.clone().startOf('month');
    //     periodEnd = now.clone().endOf('month');
    //     break;
    //   case 'Next Month':
    //     periodStart = now.clone().add(1, 'month').startOf('month');
    //     periodEnd = now.clone().add(1, 'month').endOf('month');
    //     break;
    //   case 'Next Quarter':
    //     periodStart = now.clone().add(1, 'quarter').startOf('quarter');
    //     periodEnd = now.clone().add(1, 'quarter').endOf('quarter');
    //     break;
    //   case 'This Year':
    //     periodStart = now.clone().startOf('year');
    //     periodEnd = now.clone().endOf('year');
    //     break;
    //   case 'Last Week':
    //     periodStart = now.clone().subtract(1, 'week').startOf('week');
    //     periodEnd = now.clone().subtract(1, 'week').endOf('week');
    //     break;
    //   case 'Last Month':
    //     periodStart = now.clone().subtract(1, 'month').startOf('month');
    //     periodEnd = now.clone().subtract(1, 'month').endOf('month');
    //     break;
    //   case 'This Quarter':
    //     periodStart = now.clone().startOf('quarter');
    //     periodEnd = now.clone().endOf('quarter');
    //     break;
    //   case 'Last Quarter':
    //     periodStart = now.clone().subtract(1, 'quarter').startOf('quarter');
    //     periodEnd = now.clone().subtract(1, 'quarter').endOf('quarter');
    //     break;
    //   default:
    //     periodStart = now.clone().startOf('week');
    //     periodEnd = now.clone().endOf('week');
    // }

    // let startDate = moment(periodStart, "DD/MM/YYYY").startOf('day');
    // let endDate = moment(periodEnd, "DD/MM/YYYY").endOf('day');
    // if (selectedPeriod == "Ongoing") {
    //   startDate = moment(this.selectedDate.startDate, "DD/MM/YYYY").startOf('day');
    //   endDate = moment(this.selectedDate.endDate, "DD/MM/YYYY").endOf('day');
    // }
    // const data = tripCardInfo.filter(x =>
    //   tripStatuses.includes(x.status) &&
    //   moment(x.startDate).isSameOrAfter(startDate) &&
    //   (x.endDate === null || moment(x.endDate).isSameOrBefore(endDate)) &&
    //   ((x.tripType === "tripActual" && x.isTripStart === true) ||
    //     (x.tripType !== "tripActual" && x.isTripStart !== true))
    // )
    // //    console.log("tripcardInfofilter",data)
    // // return tripCardInfo.filter(x => tripStatuses.includes(x.status) && moment(x.startDate).isSameOrAfter(startDate) && moment(x.endDate).isSameOrBefore(endDate)&& ((x.tripType==="tripActual" && x.isTripStart===true)|| (x.tripType != "tripActual" && x.isTripStart!=true)));
    // return tripCardInfo.filter(x =>
    //   tripStatuses.includes(x.status) &&
    //   moment(x.startDate).isSameOrAfter(startDate) &&
    //   (x.endDate === null || moment(x.endDate).isSameOrBefore(endDate)) &&
    //   ((x.tripType === "tripActual" && x.isTripStart === true) ||
    //     (x.tripType !== "tripActual" && x.isTripStart !== true))
    // );
  }


  getVehicleImg(doc: any, type: any) {
    if (type === "vehicleImg") {
      const vehicle = this.vehicleList.find((x: any) => {
        x.id === doc.vehicleId
      })
      return vehicle ? vehicle.vehicleImg : '-'
    }
    else if (type === "numberPlate") {
      const vehicle = this.vehicleList.find((x: any) => {
        x.id === doc.vehicleId
      })
      return vehicle ? vehicle.numberPlate : '-'
    }
    else if (type === "driverName") {
      const emp = this.driversList.find((x: any) => {
        x.id === doc.driverId
      })
      return emp ? emp.name : '-'
    }
    else if (type === "driverImg") {
      const emp = this.driversList.find((x: any) => {
        x.id === doc.driverId
      })
      return emp ? emp.profileImg : '-'
    }
  }

  filterTripsByPeriod(selectedPeriod: any, listType: string, tripTypeStatus: string) {
    console.log("listType", listType);
    console.log("selectedPeriod", selectedPeriod);
    console.log("this.tripCardInfo", this.tripCardInfo);

    let currentDate = new Date();
    let endDate = new Date();

    switch (selectedPeriod) {

      case 'This Week': {
        // Calculate this week: Sunday to Saturday of the current week
        const dayOfWeek = currentDate.getDay(); // Sunday = 0, Monday = 1, etc.
        const thisSunday = new Date(currentDate);
        thisSunday.setDate(currentDate.getDate() - dayOfWeek); // Most recent Sunday
        const thisSaturday = new Date(thisSunday);
        thisSaturday.setDate(thisSunday.getDate() + 6); // Following Saturday
        currentDate = thisSunday;
        endDate = thisSaturday;
        break;
      }

      case 'Next Week': {
        // Calculate next week: Sunday to Saturday of next week
        const dayOfWeek = currentDate.getDay();
        const nextSunday = new Date(currentDate);
        nextSunday.setDate(currentDate.getDate() - dayOfWeek + 7);
        const nextSaturday = new Date(nextSunday);
        nextSaturday.setDate(nextSunday.getDate() + 6);
        currentDate = nextSunday;
        endDate = nextSaturday;
        break;
      }

      case 'This Month':
        // Calculate the current month's boundaries
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const startOfMonth = new Date(year, month, 1);
        const endOfMonth = new Date(year, month + 1, 0); // day 0 of next month gives last day of current month
        currentDate = startOfMonth;
        endDate = endOfMonth;
        break;


      case 'Next Month': {
        // Calculate the next month's boundaries
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const startOfNextMonth = new Date(year, month + 1, 1);
        const endOfNextMonth = new Date(year, month + 2, 0);
        currentDate = startOfNextMonth;
        endDate = endOfNextMonth;
        break;
      }

      case 'This Quarter': {
        // Calculate the current quarter's boundaries
        const year = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();
        const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
        const startOfQuarter = new Date(year, quarterStartMonth, 1);
        const endOfQuarter = new Date(year, quarterStartMonth + 3, 0); // Last day of the third month
        currentDate = startOfQuarter;
        endDate = endOfQuarter;
        break;
      }

      case 'Next Quarter': {
        // Calculate next quarter's boundaries
        const year = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();
        const currentQuarter = Math.floor(currentMonth / 3);
        let nextQuarter = currentQuarter + 1;
        let nextQuarterYear = year;
        if (nextQuarter > 3) { // If current quarter is Q4, next quarter is Q1 of the following year
          nextQuarter = 0;
          nextQuarterYear++;
        }
        const nextQuarterStartMonth = nextQuarter * 3;
        const startOfNextQuarter = new Date(nextQuarterYear, nextQuarterStartMonth, 1);
        const endOfNextQuarter = new Date(nextQuarterYear, nextQuarterStartMonth + 3, 0);
        currentDate = startOfNextQuarter;
        endDate = endOfNextQuarter;
        break;
      }

      case 'This Year': {
        // Calculate the current year's boundaries
        const year = currentDate.getFullYear();
        const startOfYear = new Date(year, 0, 1);
        const endOfYear = new Date(year, 11, 31);
        currentDate = startOfYear;
        endDate = endOfYear;
        break;
      }

      case 'Last Year': {
        // Calculate the previous year's boundaries
        const year = currentDate.getFullYear() - 1;
        const startOfYear = new Date(year, 0, 1);
        const endOfYear = new Date(year, 11, 31);
        currentDate = startOfYear;
        endDate = endOfYear;
        break;
      }

      case 'Last Week': {
        const dayOfWeek = currentDate.getDay();
        const lastSunday = new Date(currentDate);
        lastSunday.setDate(currentDate.getDate() - dayOfWeek - 7);
        const lastSaturday = new Date(lastSunday);
        lastSaturday.setDate(lastSunday.getDate() + 6);
        currentDate = lastSunday;
        endDate = lastSaturday;
        break;
      }

      case 'Last Month': {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const startOfLastMonth = new Date(year, month - 1, 1);
        const endOfLastMonth = new Date(year, month, 0);
        currentDate = startOfLastMonth;
        endDate = endOfLastMonth;
        break;
      }

      case 'Last Quarter': {
        const year = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();

        let currentQuarter = Math.floor(currentMonth / 3);
        let lastQuarter = currentQuarter - 1;
        let lastQuarterYear = year;

        if (lastQuarter < 0) {
          lastQuarter = 3;
          lastQuarterYear--;
        }
        const lastQuarterStartMonth = lastQuarter * 3;
        const startOfLastQuarter = new Date(lastQuarterYear, lastQuarterStartMonth, 1);
        const endOfLastQuarter = new Date(lastQuarterYear, lastQuarterStartMonth + 3, 0);

        currentDate = startOfLastQuarter;
        endDate = endOfLastQuarter;
        break;
      }

      default:
        console.warn('Selected period not recognized.');
        break;
    }

    console.log("Start of Next Week (Sunday):", currentDate);
    console.log("End of Next Week (Saturday):", endDate);

    // if (listType === "planned") {
    //   this.filteredPlannedTrips = this.tripCardInfo.filter((x: any) => {
    //     let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : x.startDate;
    //     return tripStartDate && currentDate <= tripStartDate && tripStartDate <= endDate && x?.tripType == tripTypeStatus;
    //   });
    //   console.log("filteredPlannedTrips", this.filteredPlannedTrips)
    // }
    // if (listType === "ongoing") {
    //   this.filteredOngoingTrips = this.tripCardInfo.filter((x: any) => {
    //     let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : x.startDate;
    //     return tripStartDate && currentDate <= tripStartDate && tripStartDate <= endDate && x?.tripType == tripTypeStatus;
    //   });
    //   console.log("filteredOngoingTrips", this.filteredOngoingTrips)
    // }
    // if (listType === "completed") {
    //   this.filteredCompletedTrips = this.tripCardInfo.filter((x: any) => {
    //     // let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : x.startDate;
    //     let tripEndDate = x?.endDate instanceof Timestamp ? x.endDate.toDate() : x.endDate;
    //     return tripEndDate && currentDate <= tripEndDate && tripEndDate <= endDate && x?.tripType == tripTypeStatus;
    //   });
    //   console.log("filteredCompletedTrips", this.filteredCompletedTrips)
    // }

    // if (listType === "planned") {
    //   this.filteredPlannedTrips = this.tripCardInfo
    //     .filter((x: any) => {
    //       let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : new Date(x.startDate);
    //       return tripStartDate && currentDate <= tripStartDate && tripStartDate <= endDate && x?.tripType == tripTypeStatus && x?.isTripStart == false;
    //     })
    //     .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    //   console.log("filteredPlannedTrips", this.filteredPlannedTrips);
    // }

    // if (listType === "ongoing") {
    //   this.filteredOngoingTrips = this.tripCardInfo
    //     .filter((x: any) => {
    //       let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : new Date(x.startDate);
    //       return tripStartDate && currentDate <= tripStartDate && tripStartDate <= endDate && x?.tripType == tripTypeStatus;
    //     })
    //     .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    //   console.log("filteredOngoingTrips", this.filteredOngoingTrips);
    // }

    // if (listType === "planned") {
    //   this.filteredPlannedTrips = this.tripCardInfo
    //     .filter((x: any) => {
    //       let tripStartDate = x?.startDate instanceof Timestamp ? x.startDate.toDate() : new Date(x.startDate);
    //       return tripStartDate && currentDate <= tripStartDate && tripStartDate <= endDate && x?.tripType == tripTypeStatus && x?.isTripStart == false;
    //     })
    //     .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    //   console.log("filteredPlannedTrips", this.filteredPlannedTrips);
    // }

    if (listType === "planned") {
      this.filteredPlannedTrips = this.tripCardInfo
        .filter((x: any) => {
          let tripStartDate =
            x?.startDate instanceof Timestamp
              ? x.startDate.toDate()
              : new Date(x.startDate);

          return (
            x.status !== TripStatus.Cancelled &&        //  EXCLUDE CANCELLED TRIPS
            tripStartDate &&
            currentDate <= tripStartDate &&
            tripStartDate <= endDate &&
            x?.tripType == tripTypeStatus &&
            x?.isTripStart == false
          );
        })
        .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    }



    //  if (listType === "planned") {

    //   const startOfPeriod = new Date(currentDate);
    //   startOfPeriod.setHours(0,0,0,0);

    //   const endOfPeriodFinal = new Date(endDate);
    //   endOfPeriodFinal.setHours(23,59,59,999);

    //   this.filteredPlannedTrips = this.tripCardInfo
    //     .filter((x: any) => {

    //       const startDate = x.startDate instanceof Timestamp
    //             ? x.startDate.toDate()
    //             : new Date(x.startDate);

    //       return (
    //         x.status === TripStatus.Scheduled &&
    //         x.isTripStart === false &&
    //         startDate >= startOfPeriod &&
    //         startDate <= endOfPeriodFinal
    //       );

    //     })
    //     .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    // }

    if (listType === "ongoing") {

      this.filteredOngoingTrips = this.tripCardInfo
        .filter((x: any) => {

          // only ongoing should be shown
          // if (x.status !== TripStatus.Ongoing) return false;
          //check ongoing and pause trip status
          const allowedStatuses = [TripStatus.Ongoing, TripStatus.Paused];
          if (!allowedStatuses.includes(x.status)) {
            return false; // Skip trips that are not ongoing or paused
          }
          // convert to Date
          let tripStartDate =
            x?.startDate instanceof Timestamp
              ? x.startDate.toDate()
              : new Date(x.startDate);

          // apply SAME PERIOD LOGIC as planned
          return (
            tripStartDate &&
            currentDate <= tripStartDate &&
            tripStartDate <= endDate
          );
        })
        .sort((a: any, b: any) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        );

      console.log("filteredOngoingTrips", this.filteredOngoingTrips);
    }



    // if (listType === "completed") {
    //   this.filteredCompletedTrips = this.tripCardInfo
    //     .filter((x: any) => {
    //       let tripEndDate = x?.endDate instanceof Timestamp ? x.endDate.toDate() : new Date(x.endDate);
    //       return tripEndDate && currentDate <= tripEndDate && tripEndDate <= endDate && x?.tripType == tripTypeStatus;
    //     })
    //     .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    if (listType === "completed") {
      this.filteredCompletedTrips = this.tripCardInfo
        .filter((x: any) => {
          let tripEndDate =
            x?.endDate instanceof Timestamp
              ? x.endDate.toDate()
              : new Date(x.endDate);

          // Cancelled planned trip does NOT have endDate → use startDate
          if (x.status === TripStatus.Cancelled && !x.endDate) {
            tripEndDate =
              x.startDate instanceof Timestamp
                ? x.startDate.toDate()
                : new Date(x.startDate);
          }

          return (
            (x.status === TripStatus.Completed || x.status === TripStatus.Cancelled || x.status === TripStatus.Terminated) &&
            tripEndDate &&
            currentDate <= tripEndDate &&
            tripEndDate <= endDate
          );
        })
        //  VERY IMPORTANT – Keeps full object intact
        // .map(x => ({ ...x }))
        // .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
        // DESCENDING ORDER (LATEST FIRST)
        .sort((a: any, b: any) => {
          const aEnd = this.combineDateTime(a.endDate, a.endTime);
          const bEnd = this.combineDateTime(b.endDate, b.endTime);

          return bEnd.getTime() - aEnd.getTime();  // LATEST FIRST
        });


      console.log("filteredCancelledTrips", this.filteredCancelledTrips);
    }




    console.log("tripCardInfo", this.tripCardInfo)
    console.log("allTripData", this.allTripData)
  }

  startTrip(id: string, vehicleId: string | null) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.data = {
      vehicleNo: vehicleId,
    };
    const dialogRef = this.dialog.open(TripUpdateComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log("startTrip result", result);
        //create trip schedule with inprogress status
        this.tripScheduleService.getTripSchedulById(id).subscribe(async tripInfo => {
          if (tripInfo) {
            //mark old trip as deleted
            let updateTripScheduleInfo = (tripInfo as TripSchedule);
            updateTripScheduleInfo.status = TripStatus.Ongoing;
            let tripScheduleId = updateTripScheduleInfo.id;
            this.tripScheduleService.removeProperty(updateTripScheduleInfo, 'id');
            //  this.tripScheduleService.updateTripSchedule(id, updateTripScheduleInfo);

            // //create new trip schedule with ongoing status
            let tripSchedule = (tripInfo as TripSchedule);
            tripSchedule.tripId = this.generateTripId('tripActual');
            this.tripScheduleService.removeProperty(tripSchedule, 'id');
            // this.tripScheduleService.removeProperty(tripSchedule, 'endDate');
            // this.tripScheduleService.removeProperty(tripSchedule, 'endTime');
            tripSchedule.status = TripStatus.Ongoing;
            tripSchedule.startDate = result.startDate;
            tripSchedule.startTime = result.startTime;
            tripSchedule.odometerReading = result.tripStartOdometerReading;
            tripSchedule.tripStartOdometerReading = result.tripStartOdometerReading;
            tripSchedule.isTripStart = true;
            tripSchedule.tripType = "tripActual";
            tripSchedule.tripPlannedId = id
            //  Use planned trip estimated end date/time instead of null
            tripSchedule.endDate = (tripInfo as any).endDate;
            tripSchedule.endTime = (tripInfo as any).endTime;

            console.log(" Using Planned EndTime in tripActual:", tripSchedule.endTime);



            let notificationSend = false;

            this.convertMomentToDate(tripSchedule)
            // this.tripScheduleService.createTripSchedule(tripSchedule, true, tripSchedule.status).then(res => {
            console.log("FINAL tripActual object before saving:", tripSchedule);
            console.log("Saving startDate:", tripSchedule.startDate);
            console.log("Saving startTime:", tripSchedule.startTime);
            let accessCodeData: any = await this.empMasterService.getAccessCodeByTripId(id);
            if (accessCodeData) {
              tripSchedule.accessCode = accessCodeData?.accessCode ?? null
              tripSchedule.accessCodeId = accessCodeData?.id ?? null;
              tripSchedule.deviceId=accessCodeData?.deviceId ?? null;

            } else {
              tripSchedule.accessCode = null;
              tripSchedule.accessCodeId = null
              tripSchedule.deviceId=null;

            }
            this.tripScheduleService.createTripSchedule(tripSchedule, true, tripSchedule.status).then(async res => {
              // this.tripScheduleService.updateTripSchedule(id, tripSchedule, true, tripSchedule.status).then((res) => {
              this.getFilteredTripData()
              // });
              if (res === true) {
                this.tripScheduleService.getTripInformation().subscribe((data: any[]) => {

                  const currentStartedTrip = data.find((x: any) => x.tripId === tripSchedule.tripId);
                  const tripId = currentStartedTrip?.id;

                  // const  currentTripData=currentStartedTrip.concat(currentStartedTrip,{'driverData' :driverData}, {'vehicleData':vehicleData},{'vehcileTypeMasterData':vehcileTypeMasterData});

                  if (tripId && !notificationSend) {
                    notificationSend = true;
                    const driverData = this.driversList.find((x: any) => x.id === currentStartedTrip.driverId);
                    const vehicleData = this.allVehicles.find((y: any) => y.id === currentStartedTrip.vehicleId);
                    //const vehicleTypeMasterData= this.vehicleTypeMasterData.find((z:any)=>z.id===vehicleData?.vehicleTypeMaster);       
                    //convert time 

                    const formattedDate: any = this.datePipe.transform(
                      new Date((currentStartedTrip.startDate as Timestamp).toDate()),
                      'dd/MM/yyyy'
                    );
                    let vehiclemake = this.vehicleMake.find((vehicleMake: any) => vehicleMake.id === vehicleData?.makeListId)?.value;
                    let vehicleModel = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === vehicleData?.modelListId)?.value;
                    const currentTripData = [];
                    currentTripData.push({
                      id: tripId,
                      title: currentStartedTrip.title,
                      tripId: currentStartedTrip.tripId,
                      // vehicleMakeModel :vehicleData?.make +"-"+ vehicleData?.model,
                      vehicleMakeModel: vehiclemake + "-" + vehicleModel,
                      vehicleLicencePlate: vehicleData?.numberPlate,
                      driverName: driverData?.name,
                      driverContact: driverData?.contactNumber1,
                      vehicleProfilePic: vehicleData?.vehicleImg,
                      driverProfilePic: driverData?.profileImg,
                      tripOrigin: currentStartedTrip.routeDetails.origin.placeName,
                      time: this.formattedTime(currentStartedTrip.startTime),
                      date: formattedDate
                    })
                    //  console.log("currentTripData",currentTripData)
                    this.notificationService.pushNotificationData("Trip start alert", ModuleIcon.TRIP, ModuleNames.TRIP, { id: tripId }, currentTripData[0]);
                    //console.log("notification sent for ",tripId);
                     //update vehicle data
                    let updateData = { 
                    'currentTripId':id ?? null,
                    'currentDriverId': currentStartedTrip.driverId ?? null};
                    this.backendService.updateSpecificKeyDocument('vehicleMaster', vehicleData.id, updateData);
                    //update driver data
                    let updateDriverData = { 
                      'currentTripId':id ?? null,
                      'currentVehicleId': currentStartedTrip.vehicleId ?? null};
                      this.backendService.updateSpecificKeyDocument('employeeMaster', currentStartedTrip.driverId, updateDriverData)
  



                  }
                });
              }
            });
            // this.notificationService.pushNotificationData("Trip start alert", ModuleIcon.TRIP, ModuleNames.TRIP, { id: id });
          }
        });
      }
    });
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment && (moment.isMoment(obj[prop]))) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }
  //On Resume Trip Update resume Date and Start Odometer
  resumeTrip(id: string, tripActualInfo: any) {
    const dialogRef = this.dialog.open(TripUpdateComponent,
      {
        data: {
          title: 'Resume Trip',
          buttonText: 'Resume',
          tripCardInfo: tripActualInfo
        }
      });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        //create trip schedule with inprogress status
        this.tripScheduleService.getTripSchedulById(id).subscribe(tripInfo => {
          if (tripInfo) {
            let vehicleId = tripInfo['vehicleId'];
            let updateTripScheduleInfo = { ...tripInfo } as TripSchedule;
            updateTripScheduleInfo.status = TripStatus.Ongoing;
            updateTripScheduleInfo.resumeDate = result.startDate;
            updateTripScheduleInfo.resumeTime = result.startTime;
            updateTripScheduleInfo.odometerReading = result.tripStartOdometerReading;
            updateTripScheduleInfo.tripStartOdometerReading = result.tripStartOdometerReading;
            this.tripScheduleService.updateTripSchedule(id, updateTripScheduleInfo, true, updateTripScheduleInfo.status)
            // } else {
            //   this.toasterService.error('Vehicle is not available');
            // }
          }
        });
      }
    });

  }

  // cancelTrip(id: string) {
  //   //create trip schedule with inprogress status

  //   const dialogRef = this.dialog.open(CancelTripDialogComponent, {
  //     width: '300px',
  //     data: {
  //       title: 'Cancel Trip',
  //       buttonText: 'Cancel',
  //       reasonLabel: 'Reason for Cancel Trip',
  //     }
  //   });

  //   dialogRef.afterClosed().subscribe(result => {
  //     if (result) {
  //       this.tripScheduleService.getTripSchedulById(id).subscribe(tripInfo => {
  //         if (tripInfo) {
  //           //mark old trip as deleted
  //           let updateTripScheduleInfo = (tripInfo as TripSchedule);
  //           updateTripScheduleInfo.status = TripStatus.Cancelled;
  //           updateTripScheduleInfo.reason = result.reason;
  //           updateTripScheduleInfo.remarks = result.remarks;

  //           // let tripScheduleId = updateTripScheduleInfo.id;
  //           // this.tripScheduleService.removeProperty(updateTripScheduleInfo, 'id');
  //           this.tripScheduleService.updateTripSchedule(id, updateTripScheduleInfo, true, updateTripScheduleInfo.status);

  //           // //create new trip schedule with ongoing status
  //           // let tripSchedule = (tripInfo as TripSchedule);
  //           // this.tripScheduleService.removeProperty(tripSchedule, 'id');
  //           // tripSchedule.status = TripStatus.Ongoing;
  //           // this.tripScheduleService.createTripSchedule(tripSchedule);
  //         }
  //       });
  //     }
  //   });

  // }

  cancelTrip(id: string) {
    const dialogRef = this.dialog.open(CancelTripDialogComponent, {
      width: '300px',
      data: {
        title: 'Cancel Trip',
        buttonText: 'Cancel',
        reasonLabel: 'Reason for Cancel Trip',
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.tripScheduleService.getTripSchedulById(id).subscribe(tripInfo => {
          if (tripInfo) {

            // UPDATE TRIP STATUS TO CANCELLED
            let updateTripScheduleInfo = (tripInfo as TripSchedule);
            updateTripScheduleInfo.status = TripStatus.Cancelled;
            updateTripScheduleInfo.reason = result.reason;
            updateTripScheduleInfo.remarks = result.remarks;

            this.tripScheduleService
              .updateTripSchedule(id, updateTripScheduleInfo, true, updateTripScheduleInfo.status)
              .then(() => {

                // REFRESH LISTS IMMEDIATELY
                this.getFilteredTripData();

                // SUCCESS MESSAGE
                this.toasterService.success("Trip Cancelled Successfully!");
                //update vehicle current trip and driver id
                let updateData = {
                  'currentTripId': null,
                  'currentDriverId': null
                };
                this.backendService.updateSpecificKeyDocument('vehicleMaster', updateTripScheduleInfo.vehicleId, updateData)
                  .then(() => {

                    console.log("vehicle status updated");

                  })
                  .catch(() => {
                    console.log("error occured");
                  });
               //update driver 
                  let updateDriverData = {
                  'currentTripId': null,
                  'currentVehicleId': null
                };
                this.backendService.updateSpecificKeyDocument('employeeMaster', updateTripScheduleInfo.driverId, updateDriverData);
                
              });

          }
        });
      }
    });
  }

  async endTrip(id: string, tripActualInfo: any) {
    const dialogRef = this.dialog.open(EndTripDialogComponent, {
      // width: '300px',
      data: {
        title: 'End Trip',
        buttonText: 'End',
        reasonLabel: 'Reason for End Trip',
        tripCardInfo: tripActualInfo,
        canDelete: this.getAccessRole.canDelete,
      }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        await this.tripScheduleService.getTripSchedulById(id).subscribe(async tripInfo => {
          if (tripInfo) {
            console.log("")
            let updateTripScheduleInfo = tripInfo as TripSchedule;
            // updateTripScheduleInfo.status = TripStatus.Completed;
            if (result.tripStatus === "tripTerminated") {
              updateTripScheduleInfo.status = TripStatus.Terminated;
            } else {
              updateTripScheduleInfo.status = TripStatus.Completed;
            }

            updateTripScheduleInfo.endDate = moment?.isMoment(result?.endDate) ? result?.endDate.toDate() : result?.endDate;
            // updateTripScheduleInfo.endDate = result.endDate;
            updateTripScheduleInfo.endTime = result.endTime;
            updateTripScheduleInfo.endReason = result.endReason;
            updateTripScheduleInfo.tripType = result.tripStatus ?? updateTripScheduleInfo.tripType;
            updateTripScheduleInfo.odometerReading = result.tripEndOdometerReading ?? 0;
            updateTripScheduleInfo.tripEndOdometerReading = result.tripEndOdometerReading ?? 0;
            updateTripScheduleInfo.remarks = result.terminatedRemark ?? ''; 
            console.log("formData", updateTripScheduleInfo);


            await this.tripScheduleService.updateTripSchedule(id, updateTripScheduleInfo, true, updateTripScheduleInfo.status)
              .then((success) => {
                console.log('SUCCESS', success);

                // this.getFilteredTripData()
                this.tripScheduleService.getTripInformation().subscribe(data => {
                  this.tripInformation = data;
                  this.processTripData(data);   // Forces UI to use updated endDate
                });

              });

          }
        });
      }
    });
  }

  pauseTrip(id: string, tripActualInfo: any) {

    const dialogRef = this.dialog.open(EndTripDialogComponent, {
      // width: '300px',
      data: {
        title: 'Pause Trip',
        buttonText: 'Pause',
        reasonLabel: 'Reason for Pause',
        tripCardInfo: tripActualInfo,
        canDelete: this.getAccessRole?.canDelete,
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.tripScheduleService.getTripSchedulById(id).subscribe(tripInfo => {
          if (tripInfo) {
            let updateTripScheduleInfo = tripInfo as TripSchedule;
            updateTripScheduleInfo.status = TripStatus.Paused;
            updateTripScheduleInfo.pauseDate = result.pauseDate;
            updateTripScheduleInfo.pauseTime = result.pauseTime;
            updateTripScheduleInfo.pauseReason = result.pauseReason;
            this.tripScheduleService.updateTripSchedule(id, updateTripScheduleInfo, true, updateTripScheduleInfo.status);
          }
        });
      }
    });
  }
  toggleDateSelector() {
    const datepickerMatElement = document.getElementsByTagName(
      'ngx-daterangepicker-material',
    );
    const changeElement = datepickerMatElement[0].children[0];
    const hasClass = changeElement.classList.contains('hidden');
    if (hasClass) {
      changeElement.classList.add('shown');
      changeElement.classList.remove('hidden');
    } else {
      changeElement.classList.remove('shown');
      changeElement.classList.add('hidden');
    }
  }

  datesUpdated(event: any) {
    if (event.startDate == null && event.endDate == null) {
      event.startDate = moment().format('DD/MM/YYYY');
      event.endDate = moment().format('DD/MM/YYYY');
    } else {
      this.selectedDate = {
        startDate: moment(event.startDate).format('DD/MM/YYYY'),
        endDate: moment(event.endDate).format('DD/MM/YYYY'),
      };
    }
    console.log('input date: ', this.selectedDate.startDate, this.selectedDate.endDate);
    this.processTripData(this.tripInformation);
  }

  // VEHICLE SELECT METHODS
  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.allVehicles;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      this.filterValue1.nativeElement.value = '';
    }
  }

  // Select Vehicle
  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.tempVehicleList = [];
    this.filterValue1.nativeElement.value = '';
    this.processTripData(this.tripInformation);
    // this.filterVehicle(this.selectedVehicleId);
    // this.filterCalendar();
  }

  deSelectVehicle(element: any) {
    // this.selectedVehicle = undefined;
    this.tempVehicleList = this.allVehicles;
    this.processTripData(this.tripInformation);
    // this.filterCalendar();
  }

  showHideVehicleList(showHide: boolean) {
    this.showVehicleList = showHide;
  }

  // findVehicle(value: string | null) {
  //   if (value) {
  //     this.tempVehicleList = this.allVehicles.filter(option => option.numberPlate.toLowerCase().includes(value.toLowerCase()));
  //   } else {
  //     this.tempVehicleList = this.allVehicles;
  //   }
  // }

  findVehicle(value: string | null) {
    if (value) {
      const filteredList = this.allVehicles.filter(option =>
        option.numberPlate.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase())
      );

      const selectedVehicles = this.allVehicles.filter(vehicle =>
        this.selectedVehicle.includes(vehicle.id)
      );

      this.tempVehicleList = [...new Map([...selectedVehicles, ...filteredList].map(v => [v.id, v])).values()];
    } else {
      this.tempVehicleList = [...this.allVehicles];
    }
  }
  findDriver(value: string | null) {
    // if (value) {
    //   this.tempDriverList = this.driversList.filter(option => option.name.toLowerCase().startsWith(value.toLowerCase()));
    // } else {
    //   this.tempDriverList = this.driversList;
    // }

    if (value) {

      console.log("this.selectedDrivers", this.selectedDrivers);

      const filteredList = this.driversList.filter(option => option.name.toLowerCase().startsWith(value.toLowerCase()));
      const selectedDrivers = this.driversList.filter(value =>
        this.selectedDrivers.includes(value.name)
      );

      this.tempDriverList = [
        ...new Map([...selectedDrivers, ...filteredList].map(v => [v.name, v])).values()
      ];

    } else {
      this.tempDriverList = [...this.driversList];
    }
  }

  // findStatus(searchTerm: string | undefined) {
  //   if (!searchTerm) {
  //     this.tempStatusList = this.getEnumKeyValueArray(TripStatus).filter(x => x.value != -1);
  //     console.log("this.tempStatusList", this.tempStatusList);

  //   } else {
  //     this.tempStatusList = this.getEnumKeyValueArray(TripStatus).
  //       filter(x => x.value != -1).
  //       filter(status =>
  //         status.key.toLowerCase().includes(searchTerm.toLowerCase())
  //       );
  //   }
  // }

  findStatus(searchTerm: string | undefined) {
    if (searchTerm) {
      const filteredList = this.getEnumKeyValueArray(TripStatus)
        .filter(x => x.value !== -1)
        .filter(status =>
          status.key.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const selectedStatuses = this.getEnumKeyValueArray(TripStatus)
        .filter(value => this.selectedStatuses.includes(value.value)); // Assuming selectedStatuses stores selected values

      this.tempStatusList = [
        ...new Map([...selectedStatuses, ...filteredList].map(v => [v.value, v])).values()
      ];
    } else {
      this.tempStatusList = this.getEnumKeyValueArray(TripStatus).filter(x => x.value !== -1);
    }
  }


  getEnumKeyValueArray(enumType: any) {
    return Object.keys(enumType)
      .filter(key => isNaN(Number(key))) // Filter out the numeric keys
      .map(key => {
        return { key: key, value: enumType[key as keyof typeof enumType] };
      });
  }

  generateTripId(documentType: string): string {
    const currentYear = new Date().getFullYear() % 100;
    const documentTypeIdentifier = this.getDocumentTypeIdentifier(documentType);
    const sequentialNumber = this.getSequentialNumber();
    const tripId = `${currentYear}${documentTypeIdentifier}${sequentialNumber}`;
    // this.tripScheduleForm.patchValue({tripId: tripId});
    return tripId;
  }

  private getDocumentTypeIdentifier(documentType: string): string {
    switch (documentType) {
      case 'tripPlanned':
        return 'TP';
      case 'tripActual':
        return 'TA';
      default:
        throw new Error('Invalid document type');
    }
  }

  private getSequentialNumber(): string {
    const sequentialNumber = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return sequentialNumber;
  }

  formattedTime(Time: string) {
    const [hourString, minuteString] = Time.split(':');
    let hours = parseInt(hourString, 10);
    const minutes = String(minuteString).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    return `${hours}:${minutes} ${ampm}`;
  }
  // formatDateWithTime(date: Date, time: string) {
  //   if (!date) return '';

  //   const [hours, minutes] = (time ?? '00:00').split(':').map(Number);

  //   const newDate = new Date(date);
  //   newDate.setHours(hours);
  //   newDate.setMinutes(minutes);

  //   return moment(newDate).format("DD/MM/YYYY HH:mm");
  // }
  formatDateWithTime(date: Date, time: string) {
    if (!date) return '';

    // if both date & time exist → show both
    if (time && time !== '') {
      return moment(`${moment(date).format("YYYY-MM-DD")} ${time}`, "YYYY-MM-DD HH:mm")
        .format("DD/MM/YYYY HH:mm");
    }

    // if only date exists → show ONLY date
    return moment(date).format("DD/MM/YYYY");
  }

// ADD HERE (anywhere inside class, but before filterTripsByPeriod)
  combineDateTime(date: any, time: string): Date {
    if (!date) return new Date(0);

    const d = new Date(date);
    if (time) {
      const [h, m] = time.split(':').map(Number);
      d.setHours(h);
      d.setMinutes(m);
    }
    return d;
  }
}


export interface TripCardInfo {
  startTime: string;
  tripTitle: string;
  vehicleImg: string;
  vehicleId?: string;
  numberPlate: string;
  driverImg: string;
  driverName: string;
  startDate: Date;
  endDate: Date | any;
  ETA: string;
  status: TripStatus;
  tripId: string;
  progress: number;
  odometerReading: number;
  isTripStart: boolean;
  pauseDate: Date | any;
  resumeDate: Date | any;
  pauseTime: string;
  resumeTime: string;
  endTime: string;
  pauseReason: string;
  endReason: string;
  reason: string;
  tripType: string;
}

// export enum TripStatus {
//   Deleted = -1,
//   Scheduled = 0,
//   Ongoing = 1,
//   Completed = 2,
//   Paused = 2,
//   Cancelled = 2,
//   Terminated = 2
// }

export enum TripStatus {
  Deleted = -1,
  Scheduled = 0,
  Ongoing = 1,
  Completed = 2,
  Paused = 3,
  Cancelled = 4,
  Terminated = 5
}
