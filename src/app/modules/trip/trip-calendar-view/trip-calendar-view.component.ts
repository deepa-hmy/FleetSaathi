import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { TripCalendarViewService } from './trip-calendar-view.service';
import { Calendar, CalendarOptions, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import { GroupTripData, TripSchedule } from 'src/app/shared/interfaces/trip-schedule';
import * as moment from 'moment';
import { Subject, Subscription, take, takeUntil } from 'rxjs';
import tippy from 'tippy.js';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { FullCalendarComponent } from '@fullcalendar/angular';
import interactionPlugin from '@fullcalendar/interaction';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { TripScheduleFormComponent } from '../trip-schedule/trip-schedule-form/trip-schedule-form.component';
import { TripCardInfo, TripStatus } from '../trip-schedule/trip-schedule.component';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { TripScheduleService } from '../trip-schedule/trip-schedule.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { data } from 'src/app/components/charts/apexcharts/datetime-area-chart/series-data';

@Component({
  selector: 'app-trip-calendar-view',
  templateUrl: './trip-calendar-view.component.html',
  styleUrls: ['./trip-calendar-view.component.scss'],
})
export class TripCalendarViewComponent
  implements OnInit, OnDestroy, AfterViewInit {
  // Calender, Inputs
  @ViewChild('filterValue1') filterValue1: ElementRef;
  @ViewChild('calendar', { read: FullCalendarComponent })
  calendar: FullCalendarComponent;

  // CONSTANTS
  // TRIP_STATUS = {
  //   '-1': 'Deleted',
  //   0: 'Scheduled',
  //   1: 'Ongoing',
  //   2: 'Completed',
  //   3: 'Paused',
  //   4: 'Cancelled',
  //   5: 'Terminated',
  //   99: 'all'
  // };
  TRIP_BACKGROUNDS = {
    '-1': "none",
    0: 'grey',
    1: 'blue',
    2: 'green',
    3: 'orange',
    4: 'Red',
    5: 'Purple',
  };

  legends = {
    Planned: 'grey',
    Ongoing: 'blue',
    Completed: 'green',
    Cancelled: 'red',
    Terminated: 'purple',
  };

  // Variables
  allTripsForCalendar: TripSchedule[] = [];
  trips: TripSchedule[] = [];
  dateRange = {
    start: new Date(),
    end: new Date()
  }
  calendarAPI: Calendar | undefined;
  events: EventInput[] = [];
  destroy$: Subject<boolean> = new Subject<boolean>();
  allVehicles: any[] = [];
  tempVehicleList: VehicleMaster[] = [];
  selectedVehicle: any[] = [];
  driversList: EmployeeMaster[] = [];
  tempDriverList: EmployeeMaster[] = [];
  vehicleList: any = [];
  private subscriptions: Subscription[] = [];
  tempEmpList: any = [];
  EmpList: any = [];
  selectedDrivers: any[] = [];
  selectedStatuses: any = [];
  tempStatusList: any;
  searchValue: string = '';
  // Date Range
  selectedDateRange =
    {
      startDate: moment().startOf('month').format('DD/MM/YYYY'),
      endDate: moment().endOf('month').format('DD/MM/YYYY'),
    };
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
  tripCardInfo: TripCardInfo[] = [];
  // Date Range
  selectedDateTrips: TripSchedule[] = [];
  filteredTripsForView: TripSchedule[] = [];
  groupedTripsForTable: GroupTripData[] = [];
  selectedDate: string = '';
  showVehicleList: boolean = false;
  // Table Configs
  dataSource = new MatTableDataSource<TripSchedule>([]);
  displayedColumns = [
    'tripNo',
    'destination',
    'vehicle',
    'driver',
    'startTime',
    'endTime',
    'status',
    'action',
  ];
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'tripNo',
      header: 'Trip No.',
      cell: (element: TripSchedule) => `${element.tripId}`,
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'destination',
      header: 'Destination',
      cell: (element: TripSchedule) => `${element.routeDetails?.destination?.placeName}`,
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'vehicle',
      header: 'Vehicle',
      cell: (element: TripSchedule) => {
        const matchingVehicle = this.allVehicles.find(
          (x: any) => x.id === element.vehicleId
        );
        // return matchingVehicle ? matchingVehicle.numberPlate + ' - ' + matchingVehicle.make + ' ' + matchingVehicle.model : '';
        return matchingVehicle ? matchingVehicle.numberPlate : '';
      },
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'driver',
      header: 'Driver',
      cell: (element: TripSchedule) => {
        const matchingDriver = this.tempEmpList.find(
          (x: any) => x.id === element.driverId
        );
        return matchingDriver ? matchingDriver.name : '';
      },
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'startTime',
      header: 'Start Time',
      cell: (element: TripSchedule) => {
        let date: any
        if (element.startDate instanceof Timestamp) {
          // date = `${moment(element.startDate.toDate()).format('YYYY-MM-DD hh:mm A')}`;
          // date = `${moment(element.startDate.toDate())}`;
          date = this.formatDate(element.startDate.toDate());
        }
        return date;
      },
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'endTime',
      header: 'End Time (Planned)',
      cell: (element: TripSchedule) => {
        let date: any
        if (element.endDate instanceof Timestamp) {
          // date = `${moment(element.endDate.toDate()).format('YYYY-MM-DD hh:mm A')}`;
          date = this.formatDate(element.endDate.toDate());;
        }
        return date;
      },
      sortable: false,
      filterable: false,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: TripSchedule) => `${TripStatus[element.status]}`,
      sortable: false,
      filterable: false,
      width: '100px',
    },
  ];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;


  // Calendar Options
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    weekends: true,
    dayMaxEventRows: 5,
    dayCellContent: date => {

      return {
        html: `<div class='d-flex justify-content-space-between w-100'>
        <span>${date.dayNumberText}</span>
        </div>`,
      };
    },
    dayCellDidMount: (...d) => {
    },
    // datesSet: (dates) => {
    //   this.dateRange.start = dates.start;
    //   this.dateRange.end = dates.end;
    // },
    datesSet: (dates) => {
      this.dateRange.start = dates.start;
      this.dateRange.end = dates.end;

      // SYNC calendar month with date filter
      this.selectedDateRange = {
        startDate: moment(dates.start).format('DD/MM/YYYY'),
        endDate: moment(dates.end).format('DD/MM/YYYY'),
      };

      // Re-apply filters for that month
      this.filterCalendar();
    },

    // dateClick: event => {
    //   this.selectedDate = event.dateStr;
    //   this.selectedDateTrips = this.getTripsOnDay(this.selectedDate);
    //   // this.dataSource.data = this.selectedDateTrips;
    //   this.dataSource.data = this.getTripsOnDay(this.selectedDate);

    //   this.dataSource._updatePaginator(this.selectedDateTrips.length);
    //   console.log('TRIPS', this.selectedDateTrips);
    // },
    dateClick: event => {
      this.selectedDate = event.dateStr;
      this.searchValue = '';
      this.selectedVehicle = [];
      this.selectedDrivers = [];
      this.selectedStatuses = [];

      // this.selectedDateTrips = this.getTripsOnDayFromFiltered(
      //   this.selectedDate,
      //   this.filteredTripsForView
      //   // this.allTripsForCalendar
      // );
      this.selectedDateTrips = this.groupedTripsForTable
        .filter(x => x.start === this.selectedDate)
        .map(x =>
          this.trips.find(t => t.id === x.tripId)
        )
        .filter(Boolean) as TripSchedule[];

      // this.selectedDateTrips = this.getTripsOnDay(
      //   this.selectedDate
      // );


      // this.dataSource.data = this.selectedDateTrips;
      // this.paginator.length = this.selectedDateTrips.length;
      this.dataSource.data = this.selectedDateTrips;

      setTimeout(() => {
        this.paginator.pageIndex = 0;
        this.paginator.length = this.selectedDateTrips.length;
        this.paginator.firstPage();
      }, 0);
      //  FORCE SYNC

      console.log(
        'DEBUG PAGINATION →',
        'rows:', this.selectedDateTrips.length,
        'pageSize:', this.paginator.pageSize,
        'length:', this.paginator.length
      );
      console.log('TRIPS', this.selectedDateTrips);

    },

    events: (info, success, failure) => this.fetchEventFromTrips(success),
    plugins: [dayGridPlugin, interactionPlugin],
    eventDidMount: event => {
      tippy(event.el, {
        allowHTML: true,
        content: `
          <span><strong>Driver : </strong> ${event.event.extendedProps['drivers']}</span>
          <br/>
          <span><strong>Vehicle : </strong> ${event.event.extendedProps['vehicles']}</span>
          `,
      });
    },
  };
  tripStatus: any;
  vehicleMake: any;
  vehicleModel: any;

  constructor(
    private tripCalendarService: TripCalendarViewService,
    public dialog: MatDialog,
    public vehicleMasterService: VehicleRegisterService,
    public tripScheduleService: TripScheduleService,
    public empMasterService: EmployeeMasterService,
  ) {
    this.vehicleMasterService.vehicleMakes().subscribe((data: any) => {
      this.vehicleMake = data;
    })
    this.vehicleMasterService.vehicleModels().subscribe((data: any) => {
      this.vehicleModel = data;
    })
  }

  formatDate(date: any) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  ngOnInit(): void {
    this.getVehicleData()
    this.tripCalendarService
      .getEmployees()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.driversList = res;
          this.EmpList = res;
          this.driversList = res.filter((x: any) => {
            return x['type'] === 'driver';
          });
          this.findDriver(null);
        },
      });
    this.findStatus(undefined);
    setTimeout(() => {
      this.findVehicle(null);
    }, 1000);
    this.filterCalendar();
  }

  ngAfterViewInit(): void {
    this.calendarAPI = this.calendar.getApi();
    // this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }


  truncateTitle(title: string, maxLength: number = 25) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
  }
  // Date Range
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
      this.selectedDateRange = {
        startDate: moment(event.startDate).format('DD/MM/YYYY'),
        endDate: moment(event.endDate).format('DD/MM/YYYY'),
      };
    }
    this.filterCalendar();
    console.log('input date: ', this.selectedDateRange.startDate, this.selectedDateRange.endDate);
  }
  // Date Range
  getVehicleData() {
    const vehicleSub = this.
      vehicleMasterService.getAllVehicleMaster().subscribe(vehicleData => {
        this.vehicleList = vehicleData;
        const tripSub = this.tripScheduleService.getTripInformation().subscribe((_tripData: any) => {
          this.subscriptions.push(this.empMasterService.getAllEmployeeMaster().subscribe((data: any[]) => {
            this.tempEmpList = data;
            this.tempDriverList = data.filter(x => {
              return x['type'] === 'driver';
            });
          }));
        });
      });
  }
  filterCalendar() {
    let filteredTrips: any[] = [];
    filteredTrips = this.trips;
    // filter by vehicle
    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      let selectedVehicleIds = this.selectedVehicle.map(plate => {
        let vehicle = this.vehicleList.find((v: { numberPlate: any; }) => v.numberPlate === plate);
        return vehicle ? vehicle.id : null;
      }).filter(id => id !== null);

      filteredTrips = filteredTrips.filter(item => selectedVehicleIds.includes(item.vehicleId));

    }

    // filter by status
    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      if (!this.selectedStatuses.includes(TripStatus[99])) {
        filteredTrips = filteredTrips.filter(x => this.selectedStatuses.includes(x.status));

      }
    }

    if (this.selectedDrivers && this.selectedDrivers.length > 0) {
      // let empInfo = this.tempEmpList.find((x: any) => x.name == this.selectedDrivers);
      // filteredTrips = filteredTrips.filter(
      //   trip => this.selectedDrivers.includes(trip.id)
      // );
      const driverIdToNameMap = this.tempEmpList.reduce((map: { [x: string]: any; }, driver: { id: string | number; name: any; }) => {
        map[driver.id] = driver.name;
        return map;
      }, {});

      const selectedDriverIds = this.selectedDrivers.map(driverName => {
        return Object.keys(driverIdToNameMap).find(id => driverIdToNameMap[id] === driverName);
      });

      filteredTrips = filteredTrips.filter(trip => {
        return selectedDriverIds.includes(trip.driverId);
      });
    }


    if (this.searchValue) {
      filteredTrips = filteredTrips.filter(x =>
        String(x.tripId).includes(this.searchValue) ||
        x.tripTitle.includes(this.searchValue) ||
        x.numberPlate.includes(this.searchValue));
    }

    //  filter by date range
    if (this.selectedDateRange) {
      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      filteredTrips = filteredTrips.filter(x => {
        return moment(x.startDate.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && (x.endDate === null || moment(x.endDate.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter));
      });
    }
    this.filteredTripsForView = [...filteredTrips]; // ADD HERE

    this.selectedDate = '';
    if (!(this.calendarAPI instanceof Calendar)) return;
    this.calendarAPI.removeAllEvents();
    this.getEventsFromTrips(filteredTrips).forEach(event => {
      this.calendarAPI?.addEvent(event);
    });
  }
  getFormattedDate(input: any): string {
    // let date: Date;
    let date = input.toDate();
    // if (input instanceof Timestamp) {
    //   date = new Date(input.seconds * 1000 + input.nanoseconds / 1000000);
    // } else {
    // date = new Date(input.seconds * 1000 + input.nanoseconds / 1000000);

    // }
    // Format the date to a simple date string (e.g., 'YYYY-MM-DD')
    // const formattedDate = date.toISOString().split('T')[0];
    const day = String(date.getDate()).padStart(2, '0'); // Add leading zero if necessary
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-indexed
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  }
  // Fetch And Returns Events
  fetchEventFromTrips(callback: Function): void {
    new Promise<DocumentData[]>((resolve, reject) => {
      // this.tripCalendarService.getVehicles().subscribe({
      this.tripCalendarService.getVehicles().subscribe({
        next: vehicles => resolve(vehicles),
        error: err => {
          resolve([]);
        },
      });
    }).then(vehicles => {
      this.allVehicles = vehicles;

      this.tripCalendarService
        .getAllTrips()
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe({
          next: trips => {
            // console.log(trips, 'trips')
            this.trips = trips.map(trip => ({
              ...trip,
              vehicle:
                trip.vehicleId ??
                this.allVehicles.find(
                  vehicle => vehicle.id === trip.vehicleId
                )?.numberPlate ??
                trip.vehicleId,
            }));
            this.allTripsForCalendar = [...this.trips]; // ADD
            let filteredTrips: any[] = [];
            filteredTrips = this.trips;
            if (this.selectedDateRange) {
              this.filterCalendar();
              callback(this.events);
            }
          }
        });
    });
  }


  // Convert TripMaster to Event
  getEventsFromTrips(trips: TripSchedule[]) {
    const start = moment(this.dateRange.start)
    const end = moment(this.dateRange.end);
    const events: any = {

    }
    while (start.isSameOrBefore(end)) {
      const day = start.format('YYYY-MM-DD');
      const status: any = {

      }
      trips.forEach(trip => {
        const tripStatus = trip.status;
        // this.getEventStatus(start, trip);
        if (tripStatus == TripStatus.Deleted) return;
        status[tripStatus] = status[tripStatus] ? [...status[tripStatus], trip] : [trip]
      })
      events[day] = status;
      start.add(1, 'day');
    }
    let groupedTrips: GroupTripData[] = [];
    const tripEvents: EventInput[] = [];
    trips.forEach(trip => {
      let startDate: Date;
      let endDate: Date;

      if (trip.startDate instanceof Timestamp) {
        startDate = trip.startDate.toDate();
      } else {
        startDate = new Date(trip.startDate);
      }

      if (trip.endDate instanceof Timestamp) {
        endDate = trip.endDate.toDate();
      } else {
        endDate = new Date(trip.endDate);
      }
      const tripDurationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      for (let i = 0; i < tripDurationDays; i++) {
        const currentDate = new Date(startDate.getTime() + i * (1000 * 60 * 60 * 24));
        const currentDateFormatted = moment(currentDate).format('YYYY-MM-DD');
        let tripDetails: GroupTripData = {
          tripId: trip.id,
          status: trip.status,
          start: currentDateFormatted,
          end: currentDateFormatted,
          driverId: trip.driverId,
          vehicleId: trip.vehicleId
        }
        groupedTrips.push(tripDetails);
      }
    });
    // return tripEvents;
    console.log(groupedTrips, 'groupedTrips')
    this.groupedTripsForTable = groupedTrips;
    const groupTroupInfo = this.groupTripsByStatusAndDate(groupedTrips);
    for (const date in groupTroupInfo) {
      const statusGroups = groupTroupInfo[date];
      for (const status in statusGroups) {
        if (Object.prototype.hasOwnProperty.call(statusGroups, status)) {
          let tripStatus: TripStatus | undefined = this.getEnumByValue<TripStatus>(TripStatus, Number(status));
          let tripsArray = statusGroups[+status]; // Use + to convert status to number
          if (tripStatus != undefined) {
            let drivers = new Set<string>();
            let vehicles = new Set<string>();

            tripsArray.forEach(x => {
              let driver: any = x.driverId ?
                this.EmpList.find((driver: { id: string; }) => driver.id === x.driverId)?.name :
                x.driverId;
              drivers.add(driver);
              // let vehicle: any = x.vehicleId ?
              //   this.allVehicles.find(vehicle => vehicle.id === x.vehicleId)?.numberPlate :
              //   x.vehicleId;
              // vehicles.add(vehicle);
              if (x.vehicleId) {
                const vehicle = this.allVehicles.find(vehicle => vehicle.id === x.vehicleId);
                if (vehicle) {
                  vehicles.add(`${vehicle.numberPlate} ${this.getValue(vehicle.makeId, 'make')}-${this.getValue(vehicle.modelListId, 'model')}`);
                } else {
                  vehicles.add(x.vehicleId);
                }
              } else {
                vehicles.add(x.vehicleId);
              }
            });
            let tripEvent: EventInput = {
              title: `${tripsArray.length} ${this.getKeyByEnumValue(TripStatus, Number(status))} Trips`,
              allDay: true,
              start: date,
              end: date,
              color: this.TRIP_BACKGROUNDS[tripStatus],
              textColor: (status as unknown as number) === 3 ? 'black' : 'white',
              extendedProps: {
                drivers: Array.from(drivers).join(', '),
                vehicles: Array.from(vehicles).join(', '),
              },
            };
            tripEvents.push(tripEvent);
          }
        }
      }
    }
    console.log(groupTroupInfo, 'groupTroupInfo', tripEvents, 'tripEvents')
    return tripEvents;
  }
  getValue(listId: string, field: string) {
    if (field === 'make') {
      const makeData = this.vehicleMake?.find((m: any) => m.id === listId);
      return makeData ? makeData.value : '';
    }

    if (field === 'model') {
      const modelData = this.vehicleModel?.find((m: any) => m.id === listId);
      return modelData ? modelData.value : '';
    }

    return '';
  }

  // Function to get enum by value
  getEnumByValue<T>(enumObj: any, value: number): T | undefined {
    return Object.keys(enumObj)
      .filter(key => enumObj[key] === value)
      .map(key => enumObj[key])[0];
  }

  // Function to get key by enum value
  getKeyByEnumValue<T>(enumObj: any, value: number): string | undefined {
    return Object.keys(enumObj).find(key => enumObj[key] === value);
  }

  groupTripsByStatusAndDate(trips: GroupTripData[]) {
    const groupedTrips: { [date: string]: { [status: number]: GroupTripData[] } } = {};

    trips.forEach(trip => {
      const { start, status } = trip;

      if (!groupedTrips[start]) {
        groupedTrips[start] = {};
      }

      if (!groupedTrips[start][status]) {
        groupedTrips[start][status] = [];
      }

      groupedTrips[start][status].push(trip);
    });

    return groupedTrips;
  }

  // Get Page size options
  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  // Get trips on day
  getTripsOnDay(date: string) {
    let filteredTrips: any[] = [];
    filteredTrips = this.trips
    if (this.selectedDateRange) {
      // console.log("this.selectedDateRange", this.selectedDateRange);

      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      // console.log("filteredTrips", filteredTrips);

      filteredTrips = filteredTrips.filter(x => {
        return moment(x.startDate.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && moment(x.endDate?.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter);
      });


      // console.log("filteredTrips", filteredTrips);
    }

    return filteredTrips.filter(trip =>
      moment(date).isBetween(
        moment.unix((trip.startDate as any).seconds),
        moment.unix((trip.endDate as any).seconds),
        'day',
        '[]'
      )
    );
  }
  getTripsOnDayFromFiltered(date: string, trips: TripSchedule[]) {
    return trips.filter(trip =>
      moment(date).isBetween(
        moment.unix((trip.startDate as any).seconds),
        moment.unix((trip.endDate as any).seconds),
        'day',
        '[]'
      )
    );
  }

  // Open New plan trip form
  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      tripScheduleData: this.trips,
    };

    const dialogRef = this.dialog.open(TripScheduleFormComponent, dialogConfig);

    this.subscriptions.push(
      dialogRef.afterClosed().subscribe(result => {
        // console.log('VehicleTypeMasterForm Dialog result:', result);
      })
    );
    // this.selectedDate = '';
  }
  // Open View plan trip form
  openViewFormDialog(tripId: string, document: any): void {
    document.tripId = tripId;
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      tripId: tripId,
      tripScheduleData: document,
    };

    const dialogRef = this.dialog.open(TripScheduleFormComponent, dialogConfig);

    this.subscriptions.push(
      dialogRef.afterClosed().subscribe(result => {
        // console.log('VehicleTypeMasterForm Dialog result:', result);
      })
    );
  }

  // Open Edit plan trip form
  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    tripId: string,
    document: any
  ): void {
    document.tripId = tripId;
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      tripId: tripId,
      tripScheduleData: document,
    };
    const dialogRef = this.dialog.open(TripScheduleFormComponent, dialogConfig);

    this.subscriptions.push(
      dialogRef.afterClosed().subscribe(result => {
        // console.log('VehicleTypeMasterForm Dialog result:', result);
      })
    );
  }

  // Destroy Cleanup
  ngOnDestroy(): void {
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
    this.destroy$.next(true);
  }

  showHideVehicleList(showHide: boolean) {
    this.showVehicleList = showHide;
  }

  findVehicle(value: string | null) {
    if (value) {
      this.tempVehicleList = this.allVehicles.filter(option => option.numberPlate.toLowerCase().startsWith(value.toLowerCase()));
    } else {
      this.tempVehicleList = this.allVehicles;
    }
  }

  findDriver(value: string | null) {
    if (value) {
      this.tempDriverList = this.driversList.filter(option => option.name.toLowerCase().startsWith(value.toLowerCase()));
    } else {
      this.tempDriverList = this.driversList;
    }
  }

  findStatus(searchTerm: string | undefined) {
    if (!searchTerm) {
      this.tempStatusList = this.getEnumKeyValueArray(TripStatus).filter(x => x.value != -1);
    } else {
      this.tempStatusList = this.getEnumKeyValueArray(TripStatus).
        filter(x => x.value != -1).
        filter(status =>
          status.key.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
  }

  getEnumKeyValueArray(enumType: any) {
    return Object.keys(enumType)
      .filter(key => isNaN(Number(key))) // Filter out the numeric keys
      .map(key => {
        return { key: key, value: enumType[key as keyof typeof enumType] };
      });
  }
}
