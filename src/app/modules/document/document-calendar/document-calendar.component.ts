import { AfterViewInit, Component, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FullCalendarComponent } from '@fullcalendar/angular';
import { Calendar, CalendarOptions, DatesSetArg, EventClickArg, EventInput, ViewApi } from '@fullcalendar/core';
import { pipe, Subject, Subscription, take, takeUntil } from 'rxjs';
import tippy from 'tippy.js';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { DateClickArg } from '@fullcalendar/interaction';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import * as moment from 'moment';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { DocumentService } from '../document.service';
import { DocumentSchedule, GroupDocumentData } from 'src/app/shared/interfaces/document-schedule';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { DocumentRenewalModel } from 'src/app/shared/interfaces/document-renewal-model';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { DocumentRenewalFormComponent } from '../document-renewal-form/document-renewal-form.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocumentMasterService } from '../../document-master/document-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';

@Component({
  selector: 'app-document-calendar',
  templateUrl: './document-calendar.component.html',
  styleUrls: ['./document-calendar.component.scss']
})
export class DocumentCalendarComponent implements OnInit, OnDestroy, AfterViewInit {

  @ViewChild('calendar', { read: FullCalendarComponent })
  calendar: FullCalendarComponent;
  calendarAPI: Calendar | undefined;
  events: EventInput[] = [];
  accessRoles: RolesBasedAuthorization;

  private subscriptions: Subscription[] = [];
  destroy$: Subject<boolean> = new Subject<boolean>();

  allDocumentScheduleData: DocumentSchedule[] = [];
  filteredDocuments: any[] = [];
  selectedDateDocuments: DocumentSchedule[] = [];
  selectedDate: string = '';
  showButton: boolean = false;

  currentMonth: string = '';
  countOfExpiredDocuments: number;
  countOfDueDocuments: number;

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
    'Last 30 Days': [moment().subtract(1, 'month'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [
      moment().subtract(1, 'month').startOf('month'),
      moment().subtract(1, 'month').endOf('month'),
    ],
    'This Year': [moment().startOf('year'), moment().endOf('year')]
  };

  allVehicles: VehicleMaster[] = [];
  tempVehicleList: VehicleMaster[] = [];
  selectedVehicle: any[] = [];

  allDocumentTitles: any[] = [];
  tempDocumentTitlesList: any[] = [];
  selectedDocumentTitle: any[] = [];

  documentTypes: any[] = [];
  tempDocumentTypes: any[] = [];
  selectedTypes: any[] = [];

  documentStatus = [
    { value: 'PENDING', viewValue: 'PENDING' },
    { value: 'EXPIRED', viewValue: 'EXPIRED' },
    { value: 'COMPLETED', viewValue: 'COMPLETED' },
  ];
  tempDocumentStatuses: any[] = [];
  selectedStatuses: any[] = [];
  vehicleMake: any[] = [];
  vehicleModel: any[] = [];
  documentRenewal: any = [];
  drivingLicenseId: string | null = null;

  // Table config
  dataSource = new MatTableDataSource<DocumentSchedule>([]);
  displayedColumns = [
    'documentTitle',
    'documentType',
    'vehicle',
    'dueDate',
    'estimatedCost',
    'status',
    'action',
  ];
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'documentTitle',
      header: 'Document Title',
      cell: (element: DocumentSchedule) => `${this.truncateTitle(element.docMasterId)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'documentType',
      header: 'Document Type',
      // cell: (element: DocumentSchedule) => `${element.type}`,
      cell: (element: DocumentSchedule) => {
        const type = this.documentTypes.find((x: any) => x.id === element.type)
        return type ? type.value : '-'
      }, sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'vehicle',
      header: 'Vehicle',
      cell: (element: any) => {

        // ✅ DRIVER DOCUMENT
        if (element.isDriver) {
          return element.vehicleNumberPlate; // driver name
        }
      
        // ✅ VEHICLE DOCUMENT
        const matchingVehicle = this.allVehicles.find(
          (x: any) => x.id === element.vehicleId
        );
      
        return matchingVehicle ? matchingVehicle.numberPlate : '';
      
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'dueDate',
      header: 'Due Date',
      cell: (element: DocumentSchedule) => {
        let date: any
        if (element.nextRenewal instanceof Timestamp) {
          date = `${moment(element.nextRenewal.toDate()).format('DD-MM-YYYY')}`;

          // date = `${new Date()}`;
        }
        return date;
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'estimatedCost',
      header: 'Estimated Cost',
      cell: (element: DocumentSchedule) => {
        if (element.renewalCost != null) {
          return element.renewalCost;
        }
        return 0;
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      // cell: (element: DocumentSchedule) => {
      //   return this.checkStatusOfDocument(element.nextRenewal);
      // },
      cell: (element: DocumentSchedule) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  documentMasterData: any;
  // userVehicles: any;
  @HostListener('window:scroll', ['$event'])
  onWindowScroll() {
    this.showButton = window.scrollY > 0;
  }

  dateRange = {
    start: moment(new Date()),
    end: moment(new Date())
  }

  legends = {
    red: 'Documents expired',
    orange: 'Documents due for renewal',
  };

  DOCUMENT_BACKGROUNDS = {
    '-1': 'none',
    'Expired': 'red',
    'Pending': 'orange',
  };

  // Calendar Options
  calendarOptions: CalendarOptions;

  constructor(
    public dialog: MatDialog,
    public documentService: DocumentService,
    private authService: AuthService,
    public documentMasterService: DocumentMasterService,
    public vehicleService: VehicleRegisterService,
    private backendService: BackendService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private employeeMasterService: EmployeeMasterService 
  ) {
    this.getAccessRoles();
    this.documentService.getAllDocumentMaster().subscribe((data: any) => {
      console.log("documentMaster$", data);
      this.documentMasterData = data;
    })

    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data) => {
    //   console.log("this.userVehicles", data);
    //   this.userVehicles = data
    // })

    this.documentService.getAllDocumentRenewals().subscribe((data: any) => {
      this.documentRenewal = data;
      console.log("getAllDocumentRenewals", data);
    })
  }

  ngOnInit(): void {
    this.documentMasterService.getAllDocumentTypes().subscribe((data) => {
      this.documentTypes = data
      console.log("documentTypes", data);

    })

    this.vehicleService.vehicleMakes().subscribe((data: any) => {
      this.vehicleMake = data
    })
    this.vehicleService.vehicleModels().subscribe((data: any) => {
      this.vehicleModel = data
    })

    this.documentService
      .getAllDocumentMaster()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.allDocumentTitles = res;
          console.log("this.allDocumentTitles", this.allDocumentTitles);

          this.findDocumentTitle(null);
          this.findDocumentType(null);
          this.findDocumentStatus(null);
        },
      });
    // this.findStatus(undefined);
    setTimeout(() => {
      this.findVehicle(null);
    }, 1000);
    this.calendarOptionsSetup();
  }

  // For user have access for the page or not
  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        'Calendar'
      );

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

  // Calendar configuration
  calendarOptionsSetup() {
    this.calendarOptions = {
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
      headerToolbar: {
        left: 'title',
        right: 'today prev,next'
      },
      viewDidMount: this.onViewDidMount.bind(this),
      dayCellDidMount: (...d) => {

      },
      datesSet: this.onDatesSet.bind(this),
      dateClick: this.onDateClick.bind(this),
      eventClick: this.onEventClick.bind(this),
      events: (info, success, failure) => this.fetchEventFromDocuments(success),
      plugins: [dayGridPlugin, interactionPlugin],
      eventDidMount: event => {
        // Apply custom styles or HTML modifications here
        const { extendedProps } = event.event;

        // Apply custom styles if needed
        const customStyles = extendedProps['customStyles'];
        if (customStyles) {
          const el = event.el; // The event element
          el.style.fontWeight = customStyles.fontWeight;
          el.style.fontSize = customStyles.fontSize;
        }
        const isDriver = event.event.extendedProps['isDriver'];
        const label = isDriver ? 'Driver' : 'Vehicle';

        tippy(event.el, {
          allowHTML: true,
          content: `
              <span><strong>${label}: </strong> ${event.event.extendedProps['vehicles']}</span>
              <br/>
              <span><strong>Title: </strong> ${event.event.extendedProps['titles']}</span>
            `,
        });

      },
    };
  }


  // Get the start and end dates of the current month
  // onDatesSet(dates: DatesSetArg) {
  //   this.selectedDate = '';
  //   const month = moment(dates.view.currentStart).format('MMMM');
  //   const year = moment(dates.view.currentStart).format('YYYY');
  //   this.currentMonth = month + ' ' + year;
  //   this.dateRange.start = moment(dates.view.currentStart);
  //   this.dateRange.end = moment(dates.view.currentEnd).subtract(1, 'days');

  //   this.getMonthDateFunction(month, year);
  // }


  onDatesSet(dateInfo: any) {
    console.log("onDatesSet", dateInfo);

    const view = dateInfo.view;
    const startMonthDate = new Date(view.currentStart.getFullYear(), view.currentStart.getMonth(), 1);
    const endMonthDate = new Date(view.currentStart.getFullYear(), view.currentStart.getMonth() + 1, 0);

    // Format dates to "dd/mm/yyyy"
    const startFormatted = this.formatDate(startMonthDate);
    const endFormatted = this.formatDate(endMonthDate);

    // Call your function with these dates
    this.getMonthDateFunction(startFormatted, endFormatted);
  }

  getMonthDateFunction(startDate: string, endDate: string) {
    // Perform the desired action with month and date
    // this.selectedDateRange = { // comment and 
    //   startDate: startDate,
    //   endDate: endDate,
    // }

    this.filterCalendar();
  }

  formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }


  // To display month data into the GRID
  // onViewDidMount(arg: { view: ViewApi }) {
  //   console.log("onViewDidMount", arg);
  //   const titleElement = document.querySelector('.fc-toolbar-title');
  //   if (titleElement) {
  //     console.log("titleElement");
  //     titleElement.addEventListener('click', () => {
  //       this.selectedDate = '';
  //       this.filterCalendar();
  //     });
  //   }
  // }

  onViewDidMount(arg: any) {
    console.log("onViewDidMount", arg.view);
    this.addTitleClickListener(arg.view);
  }

  addTitleClickListener(view: any) {
    const titleElement = document.querySelector('.fc-toolbar-title');
    if (titleElement) {
      titleElement.addEventListener('click', () => {
        const startDate = view.currentStart;
        const endDate = new Date(view.currentEnd);
        // Subtract one day from the end date
        endDate.setDate(endDate.getDate() - 1);
        this.getStartDateToEndDateData(startDate, endDate);
        this.scrollToCard();
      });
    }
  }

  getStartDateToEndDateData(startDate: Date, endDate: Date) {
    console.log("startDate", startDate);
    console.log("endDate", endDate);
    console.log("allDocumentScheduleData", this.allDocumentScheduleData);
    this.allDocumentScheduleData = this.groupDocumentsByStatus(this.allDocumentScheduleData)
    this.dataSource.data = this.allDocumentScheduleData.filter(x => {
      // Function to convert nextRenewal or lastRenewal to Date
      const getDate = (dateValue: any): Date | null => {
        if (dateValue instanceof Date) {
          return dateValue; // Already a Date
        } else if (dateValue instanceof Timestamp) {
          return dateValue.toDate(); // Firestore Timestamp
        }
        return null; // Not a valid date
      };

      // Get the dates for nextRenewal and lastRenewal
      const nextRenewalDate = getDate(x.nextRenewal);
      // const lastRenewalDate = getDate(x.lastRenewed);

      // Check if either nextRenewalDate or lastRenewalDate falls within the specified range
      const isNextRenewalInRange = nextRenewalDate && nextRenewalDate >= startDate && nextRenewalDate <= endDate;
      // const isLastRenewalInRange = lastRenewalDate && lastRenewalDate >= startDate && lastRenewalDate <= endDate;

      return isNextRenewalInRange
      // || isLastRenewalInRange; // Return if either date is in range

    });

    console.log("this.dataSource.data", this.dataSource.data);

  }

  scrollToCard() {
    const cardElement = document.getElementById('calendar-table');
    if (cardElement) {
      cardElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }



  // Calendar date click binding
  onDateClick(event: DateClickArg) {
    console.log("onDateClick", event);
    this.selectedDate = event.dateStr;
    this.selectedDateDocuments = this.getDocumentsOnDay(this.selectedDate);
    console.log("selectedDateDocuments", this.selectedDateDocuments);
    this.dataSource.data = this.selectedDateDocuments;
    this.dataSource._updatePaginator(this.selectedDateDocuments.length);
    this.scrollToCard()
  }

  // Calendar event click binding
  onEventClick(info: EventClickArg) {
    console.log("onEventClick", info);
    this.selectedDate = moment(info.event.start).format('YYYY-MM-DD');
    const status = info.event._def.ui.textColor;
    this.selectedDateDocuments = this.getDocumentsOnDay(this?.selectedDate, status);
    this.selectedDateDocuments = this.groupDocumentsByStatus(this.selectedDateDocuments)
    console.log("selectedDateDocuments", this.selectedDateDocuments);
    this.dataSource.data = this.selectedDateDocuments;
    this.dataSource._updatePaginator(this.selectedDateDocuments.length);
  }




  // Checking the status of the document
  // checkStatusOfDocument(nextRenewal: any,lastRenewal: any=null) {
  //   if (nextRenewal instanceof Timestamp || lastRenewal instanceof Timestamp ) {
  //     if (moment(nextRenewal.toDate()) >= moment(new Date().setHours(0, 0, 0, 0))) {
  //       return 'Pending';
  //     }
  //     else if(moment(lastRenewal.toDate()) <= moment(nextRenewal.toDate()))
  //     {
  //       return 'Completed';
  //     }
  //      else {
  //       return 'Expired';
  //     }
  //   }
  //   return 'Expired';
  // }


  //   checkStatusOfDocument(nextRenewal: any, lastRenewal: any = null) {
  //     // Convert to Date objects if they are instances of Timestamp
  //     if (nextRenewal instanceof Timestamp) {
  //         nextRenewal = nextRenewal.toDate();
  //     }
  //     if (lastRenewal instanceof Timestamp) {
  //         lastRenewal = lastRenewal.toDate();
  //     }

  //     // Get today's date at midnight
  //     const today = moment(new Date().setHours(0, 0, 0, 0));

  //     // Determine the status of the document
  //     if (moment(nextRenewal).isSameOrAfter(today)) {
  //         // If nextRenewal is today or in the future
  //         if (lastRenewal && moment(lastRenewal).isSameOrBefore(nextRenewal)) {
  //             return 'Completed'; // lastRenewal is before or on nextRenewal
  //         } else {
  //             return 'Pending'; // nextRenewal is in the future and lastRenewal is not before it
  //         }
  //     } else {
  //         return 'Expired'; // nextRenewal is in the past
  //     }
  // }


  checkStatusOfDocument(nextRenewal: any, receiptDate: any = null) {
    // console.log("checkStattus of Document pending", nextRenewal);
    if (nextRenewal instanceof Timestamp) {
      nextRenewal = nextRenewal?.toDate();
    }

    const today = moment(new Date().setHours(0, 0, 0, 0));
    const ninetyDaysFromToday = moment(today).add(90, 'days');

    // if (moment(nextRenewal) >= (moment(new Date().setHours(0, 0, 0, 0)))) {
    if (nextRenewal) {
      console.log("inside the nextRenewal");
      if (moment(nextRenewal).isBetween(today, ninetyDaysFromToday, 'day', '[]')) {
        return 'Pending';
      }
      else if (moment(nextRenewal) < (moment(new Date().setHours(0, 0, 0, 0)))) {
        return 'Expired';
      }
      else {
        return 'null'
      }
    }
    else if (receiptDate) {
      console.log("inside the COMPLETED");
      return 'COMPLETED'
    }
    else {
      return 'null'
    }
  }

  // checkStatusOfDocumentLastRenewal(nextRenewal: any, lastRenewal: any) {

  //   if (lastRenewal instanceof Timestamp) {
  //     lastRenewal = lastRenewal.toDate();
  //   }
  //   // Get today's date at midnight
  //   const today = moment(new Date().setHours(0, 0, 0, 0));

  //   if (lastRenewal && moment(lastRenewal).isSameOrBefore(nextRenewal)) {
  //     return 'COMPLETED';
  //   } else {
  //     return 'PENDING';
  //   }
  // }




  // Fetch And Returns Events
  fetchEventFromDocuments(callback: Function): void {

    this.documentService.getVehicles().pipe(take(1)).subscribe((vehicles: any[]) => {
  
      vehicles.forEach((item: any) => {
        const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
        item['make'] = makeData ? makeData.value : null;
  
        const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
        item['model'] = modelData ? modelData.value : null;
      });
  
      this.allVehicles = vehicles;
  
      this.documentService.getAllDocumentSchedules().pipe(take(1)).subscribe((docs: any[]) => {
  
        docs.push(...this.documentRenewal);
  
        // 🔵 FETCH DRIVERS
        this.employeeMasterService.getAllEmployeeMaster('both', 'driver')
          .pipe(take(1))
          .subscribe((drivers: any[]) => {
            
        const drivingLicenseDoc = this.documentMasterData?.find(
          (x: any) => x.title?.toUpperCase() === 'LICENSE'
        );
            drivers
              .filter(x => x.type === 'driver' && x.status?.toLowerCase() ==='active')
              .forEach(driver => {
  
                if (!driver.validTill) return;
  
                const expiryDate =
                  driver.validTill instanceof Timestamp
                    ? driver.validTill.toDate()
                    : new Date(driver.validTill);
  
                   
                    
                    docs.push({
                      docMasterId: drivingLicenseDoc?.id,
                      vehicleId: null,
                      vehicleNumberPlate: driver.name,
                      nextRenewal: Timestamp.fromDate(expiryDate),
                      receiptDate: null,
                      status: this.checkStatusOfDocument(Timestamp.fromDate(expiryDate)),
                      isDriver: true,
                      type: drivingLicenseDoc?.type,
                      // ✅ ADD THESE
                      driverImg: driver.profileImg,
                      licenceNo: driver.licenceNo
                    });
  
              });
  
            console.log("FINAL DOCS (VEHICLE + DRIVER)", docs);
  
            this.allDocumentScheduleData = docs.map(doc => ({
              ...doc,
              vehicleNumberPlate: doc.vehicleId
                ? this.allVehicles.find(vehicle => vehicle.id === doc.vehicleId)?.numberPlate
                : doc.vehicleNumberPlate,
            }));
  
            this.countOfExpiredDocuments =
              docs.filter(x => this.checkStatusOfDocument(x.nextRenewal) === 'Expired').length;
  
            this.countOfDueDocuments =
              docs.filter(x => this.checkStatusOfDocument(x.nextRenewal) === 'Pending').length;
  
            this.filterCalendar();
  
            callback(this.events);
  
          });
  
      });
  
    });
  
  }

  // Get documents on day
  getDocumentsOnDay(date: string, status: any = null) {
    console.log("date", date);
    console.log("status", status);
    this.allDocumentScheduleData = this.groupDocumentsByStatus(this.allDocumentScheduleData)
    console.log("this.allDocumentScheduleData", this.allDocumentScheduleData);
    this.filteredDocuments = [];
    this.filteredDocuments = this.allDocumentScheduleData;
    // filter by vehicle

    // if (status == 'green' && this.selectedDate) {
    //    this.filteredDocuments.filter(doc =>
    //     return moment(this.selectedDate)?.isSame(moment(doc?.receiptDate?.toDate(), "DD/MM/YYYY")
    //   ));
    // }
    //  this.filteredDocuments?.filter(x => {
    //   return moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter);
    // });
    if (status === 'green' && this.selectedDate) {
      this.documentRenewal = this.groupDocumentsByStatus(this.documentRenewal)
      console.log("this.documentRenewal on if condition", this.documentRenewal);
      // this.filteredDocuments = this.filteredDocuments.filter(doc => {
      let filterDocumentRenewal = this.documentRenewal.filter((doc: any) => {
        // Ensure doc?.receiptDate exists and convert it to a moment object
        const docReceiptDate = doc?.receiptDate ? moment(doc?.receiptDate?.toDate()) : null;
        // Convert this.selectedDate (DD/MM/YYYY) into a moment object
        const selectedDateMoment = moment(docReceiptDate, "DD/MM/YYYY");
        console.log("docReceiptDate", docReceiptDate);
        console.log("selectedDate", this.selectedDate);
        console.log("selectedDateMoment", selectedDateMoment);
        return selectedDateMoment.isSame(this.selectedDate, 'day');
      });
      console.log("filterDocumentRenewal", filterDocumentRenewal);
      return filterDocumentRenewal;
    }

    if ((status === 'orange' || status === 'red') && this.selectedDate) {
      this.filteredDocuments = this.groupDocumentsByStatus(this.filteredDocuments)
      console.log("this.filteredDocuments on if condition", this.filteredDocuments);
      // this.filteredDocuments = this.filteredDocuments.filter(doc => {
      let filterDocument = this.filteredDocuments.filter((doc: any) => {
        // Ensure doc?.receiptDate exists and convert it to a moment object
        const docReceiptDate = doc?.nextRenewal ? moment(doc?.nextRenewal?.toDate()) : null;
        // Convert this.selectedDate (DD/MM/YYYY) into a moment object
        const selectedDateMoment = moment(docReceiptDate, "DD/MM/YYYY");
        console.log("docReceiptDate", docReceiptDate);
        console.log("selectedDate", this.selectedDate);
        console.log("selectedDateMoment", selectedDateMoment);
        return selectedDateMoment.isSame(this.selectedDate, 'day');
      });
      console.log("filterDocument", filterDocument);
      return filterDocument;
    }

    // if (this.selectedDate) {
    //   console.log("selectedDate",this.selectedDate);
    //   console.log("this.filteredDocuments on if condition", this.filteredDocuments);
    //   this.filteredDocuments = this.filteredDocuments.filter(doc => {
    //     // Ensure doc?.receiptDate exists and convert it to a moment object
    //     const docReceiptDate = doc?.nextRenewal ?? doc?.receiptDate  ? moment(doc?.nextRenewal?.toDate() ?? doc?.receiptDate?.toDate()) : null;

    //     // Convert this.selectedDate (DD/MM/YYYY) into a moment object
    //     const selectedDateMoment = moment(docReceiptDate, "DD/MM/YYYY");
    //     console.log("docReceiptDate",docReceiptDate);
    //     console.log("selectedDateMoment",selectedDateMoment);

    //     // Compare the two dates for equality on 'day' granularity
    //     return selectedDateMoment.isSame(docReceiptDate, 'day');
    //   });
    //   console.log("this.filteredDocuments",this.filteredDocuments);
    //   return this.filteredDocuments

    // }

    // if (this.selectedDate) {
    //   console.log("selectedDate:", this.selectedDate);
    //   this.filteredDocuments = this.groupDocumentsByStatus(this.filteredDocuments)
    //   console.log("this.filteredDocuments before filtering:", this.filteredDocuments);
    //   this.filteredDocuments = this.filteredDocuments.filter(doc => {
    //     // Check and convert `nextRenewal` or `receiptDate` into a valid date
    //     const docReceiptDate =
    //       doc?.nextRenewal ? moment(doc?.nextRenewal?.toDate()): doc?.receiptDate ? moment(doc?.receiptDate?.toDate())
    //         : null;    

    //     // Convert `this.selectedDate` (DD/MM/YYYY) into a moment object
    //     const selectedDateMoment = moment(docReceiptDate, "DD/MM/YYYY");

    //     console.log("docReceiptDate:", docReceiptDate?.format("DD/MM/YYYY"));
    //     console.log("selectedDateMoment:", selectedDateMoment?.format("DD/MM/YYYY"));

    //     // Compare the two dates for equality on 'day' granularity
    //     return selectedDateMoment.isSame(this.selectedDate, 'day');
    //   });

    //   console.log("Filtered Documents:", this.filteredDocuments);
    //   return this.filteredDocuments;
    // }

    if (this.selectedDate) {
      console.log("selectedDate:", this.selectedDate);

      // Group documents if needed
      this.filteredDocuments = this.groupDocumentsByStatus(this.filteredDocuments);
      console.log("this.filteredDocuments before filtering:", this.filteredDocuments);

      // Filter documents by date
      this.filteredDocuments = this.filteredDocuments.filter(doc => {
        // Validate and convert `nextRenewal` or `receiptDate` to a `moment` object
        const docReceiptDate =
          doc?.nextRenewal instanceof Timestamp
            ? moment(doc.nextRenewal.toDate())
            : doc?.receiptDate instanceof Timestamp
              ? moment(doc.receiptDate.toDate())
              : null;

        if (!docReceiptDate) {
          console.warn("Skipping document due to invalid or missing date:", doc);
          return false; // Skip documents with invalid or missing dates
        }

        // Convert `this.selectedDate` (DD/MM/YYYY) into a moment object
        const selectedDateMoment = moment(this.selectedDate, "DD/MM/YYYY");

        if (!selectedDateMoment.isValid()) {
          console.error("Invalid selected date format:", this.selectedDate);
          return false; // Skip filtering if the selected date is invalid
        }

        // Debugging: Log both dates being compared
        console.log("docReceiptDate:", docReceiptDate.format("DD/MM/YYYY"));
        console.log("selectedDateMoment:", selectedDateMoment.format("DD/MM/YYYY"));

        // Compare dates for equality on 'day' granularity
        return selectedDateMoment.isSame(docReceiptDate, 'day');
      });

      console.log("Filtered Documents:", this.filteredDocuments);
      return this.filteredDocuments;
    }







    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter(
        document => this.selectedVehicle.includes(document.vehicleId)
      );
    }


    // filter by document title
    if (this.selectedDocumentTitle && this.selectedDocumentTitle.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter(x =>
        this.selectedDocumentTitle.includes(x.docMasterId)
      );    }

    // filter by document type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter(x => this.selectedTypes.includes(x.type));
    }

    // filter by document type
    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter
        (x => this.selectedStatuses.includes(this.checkStatusOfDocument(x.nextRenewal)));
    }

    // filter by search bar
    if (this.searchValue) {
      this.filteredDocuments = this.filteredDocuments.filter(x =>this.allDocumentTitles
        .find(d => d.id === x.docMasterId)?.title?.toLowerCase().includes(this.searchValue.toLowerCase())||
        x.type.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.vehicleNumberPlate.toLowerCase().includes(this.searchValue.toLowerCase())
      );
    }

    if (this.selectedDateRange) {
      console.log("this.filteredDocuments on if condition", this.filteredDocuments);
      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      this.filteredDocuments = this.filteredDocuments?.filter(x => {
        return moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter);
      });
    }

    // return this.filteredDocuments.filter(doc =>
    //   moment(date).isSame(moment.unix((doc.nextRenewal as any).seconds), 'day')
    // );

    const targetDate = moment(date).startOf('day');
    console.log("this.filteredDocuments", this.filteredDocuments);

    // Apply the filter logic to filteredDocuments
    return this.allDocumentScheduleData.filter(doc => {
      // Extract nextRenewal and lastRenewal as Date objects
      const nextRenewalDate = doc.nextRenewal ? new Date((doc.nextRenewal as any).seconds * 1000) : null;
      const lastRenewalDate = doc.lastRenewed ? new Date((doc.lastRenewed as any).seconds * 1000) : null;

      // Log the extracted dates for debugging
      // if (nextRenewalDate) {
      //   console.log('nextRenewalDate:', nextRenewalDate.toISOString().split('T')[0]); // Format as YYYY-MM-DD
      // } else {
      //   console.log('nextRenewalDate is null or undefined');
      // }

      // if (lastRenewalDate) {
      //   console.log('lastRenewalDate:', lastRenewalDate.toISOString().split('T')[0]); // Format as YYYY-MM-DD
      // } else {
      //   console.log('lastRenewalDate is null or undefined');
      // }

      // Check if targetDate matches either renewal date
      return (nextRenewalDate && targetDate.isSame(moment(nextRenewalDate), 'day')) ||
        (lastRenewalDate && targetDate.isSame(moment(lastRenewalDate), 'day'));
    });

  }


  // while (start.isSameOrBefore(end)) {
  //   const day = start.format('YYYY-MM-DD');
  //   const status: any = {};

  //   docs.forEach(doc => {
  //     const docStatus = this.checkStatusOfDocument(doc.nextRenewal,doc.lastRenewal);
  //     console.log("docStatus", docStatus);
  //     status[docStatus] = status[docStatus] ? [...status[docStatus], doc] : [doc]
  //     console.log("status", status);
  //   })
  //   events[day] = status;
  //   start.add(1, 'day');
  // }
  // Convert document data to Event
  getEventsFromDocuments(docs: any) {
    console.log("getEventsFromDocuments docs data", docs);

    const start = moment(this.dateRange.start)
    const end = moment(this.dateRange.end);
    const events: any = {}

    // while (start.isSameOrBefore(end)) { // 12/17/2024
    //   const day = start.format('YYYY-MM-DD');
    //   const status: any = {};

    //   docs.forEach((doc: any) => { // remove 12/17/24
    //     // Convert renewal dates if they are Timestamps
    //     // const lastRenewal = doc?.lastRenewed instanceof Timestamp ? doc?.lastRenewed?.toDate() : new Date(doc?.lastRenewed);
    //     const nextRenewal = doc?.nextRenewal instanceof Timestamp ? doc?.nextRenewal?.toDate() : new Date(doc?.nextRenewal);
    //     const receiptDate = doc?.receiptDate instanceof Timestamp ? doc?.receiptDate?.toDate() : new Date(doc?.receiptDate);

    //     // Check the status of the document
    //     const docStatus = this.checkStatusOfDocument(nextRenewal, receiptDate);// remove 12/17/24
    //     // const docStatusLastRenewal = this.checkStatusOfDocumentLastRenewal(nextRenewal, lastRenewal); // remove 12/17/24

    //     status[docStatus] = status[docStatus] ? [...status[docStatus], doc] : [doc];// remove 12/17/24
    //     // status[docStatusLastRenewal] = status[docStatusLastRenewal] ? [...status[docStatusLastRenewal], doc] : [doc]; // remove 12/17/24
    //   });

    //   // events[day] = status;
    //   start.add(1, 'day');
    // }

    // let groupDocumentsByStatusData = this.groupDocumentsByStatus(docs)
    // console.log("after groupDocumentsByStatusData", groupDocumentsByStatusData);

    let groupedDocuments: any[] = [];
    const documentEvents: EventInput[] = [];

    console.log("after checkStatusOfDocument", docs);


    // docs.forEach((doc: any) => {
    //   let lastDate: Date;
    //   let receiptDate: Date;
    //   let lastDateRenewal: Date;
    //   let nextDate: Date;

    //   if (doc?.nextRenewal instanceof Timestamp) {
    //     lastDate = doc?.nextRenewal.toDate();

    //   } else {
    //     lastDate = new Date(doc.nextRenewal);
    //   }

    //   if (doc?.receiptDate instanceof Timestamp) {
    //     receiptDate = doc?.receiptDate.toDate();

    //   } else {
    //     receiptDate = new Date(doc.receiptDate);
    //   }

    //   if (doc?.nextRenewal instanceof Timestamp) {
    //     nextDate = doc?.nextRenewal.toDate();
    //   } else {
    //     nextDate = new Date(doc.nextRenewal);
    //   }

    //   if (doc?.lastRenewed instanceof Timestamp) {
    //     lastDateRenewal = doc?.lastRenewed.toDate();
    //   } else {
    //     lastDateRenewal = new Date(doc?.lastRenewed);
    //   }

    //     const docDurationDays = Math.ceil((nextDate?.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    //     console.log("docDurationDays", docDurationDays, docs.length);


    //     for (let i = 0; i < docDurationDays; i++) {
    //       const lastDateRenewaltDate = new Date(lastDateRenewal.getTime() + i * (1000 * 60 * 60 * 24));
    //       const lastRenewaltDateFormatted = moment(lastDateRenewaltDate).format('YYYY-MM-DD');
    //       const currentDate = new Date(lastDate.getTime() + i * (1000 * 60 * 60 * 24));
    //       const currentDateFormatted = moment(currentDate).format('YYYY-MM-DD');
    //       const rectDate = new Date(receiptDate.getTime() + i * (1000 * 60 * 60 * 24));
    //       const receiptDateFormatted = rectDate ? moment(rectDate).format('YYYY-MM-DD') : 'null';
    //       let docDetails: any = {
    //         vehicleId: doc.vehicleId,
    //         docMasterId: doc.docMasterId,
    //         status: doc.status,
    //         lastRenewed: lastRenewaltDateFormatted,
    //         nextRenewal: currentDateFormatted,
    //         receiptDate: receiptDateFormatted,
    //       }
    //       groupedDocuments.push(docDetails);
    //     }
    //   });


    docs.forEach((doc: any) => {
      // Format receiptDate if it's a Timestamp
      if (doc?.receiptDate instanceof Timestamp) {
        doc.receiptDate = moment(doc.receiptDate.toDate()).format('YYYY-MM-DD');
      } else if (doc?.receiptDate) {
        doc.receiptDate = moment(new Date(doc.receiptDate)).format('YYYY-MM-DD');
      }

      // Format nextRenewal if it's a Timestamp
      if (doc?.nextRenewal instanceof Timestamp) {
        doc.nextRenewal = moment(doc.nextRenewal.toDate()).format('YYYY-MM-DD');
      } else if (doc?.nextRenewal) {
        doc.nextRenewal = moment(new Date(doc.nextRenewal)).format('YYYY-MM-DD');
      }

      // Format lastRenewed if it's a Timestamp
      if (doc?.lastRenewed instanceof Timestamp) {
        doc.lastRenewed = moment(doc.lastRenewed.toDate()).format('YYYY-MM-DD');
      } else if (doc?.lastRenewed) {
        doc.lastRenewed = moment(new Date(doc.lastRenewed)).format('YYYY-MM-DD');
      }
    });

    console.log("groupedDocuments before function call", docs);


    // const groupTroupInfo = this.groupDocumentsByStatusAndDate(groupedDocuments);
    const groupTroupInfo = this.groupDocumentsByStatusAndDate(docs);
    console.log("groupTroupInfo", groupTroupInfo);

    for (const date in groupTroupInfo) {

      const statusGroups = groupTroupInfo[date];
      for (const status in statusGroups) {
        if (Object.prototype.hasOwnProperty.call(statusGroups, status)) {
          let docStatus = status;
          let docsArray = statusGroups[status];
          // console.log("docsArray statusGroups[status]", docsArray);
          if (docStatus != undefined) {
            let titles = new Set<string>();
            let vehicles = new Set<string>();


            docsArray.forEach((x: any) => {

              let title: any = x.docMasterId ?
                this.allDocumentTitles.find((title: { id: string }) => title.id === x.docMasterId)?.title :
                x.docMasterId;
            
              titles.add(title);
            
              // ✅ DRIVER
              if (x.isDriver) {
                vehicles.add(x.vehicleNumberPlate); // driver name
              }
            
              // ✅ VEHICLE
              else if (x.vehicleId) {
                const vehicle = this.allVehicles.find(vehicle => vehicle.id === x.vehicleId);
            
                if (vehicle) {
                  vehicles.add(`${vehicle.numberPlate} ${vehicle.make}-${vehicle.model}`);
                } else {
                  vehicles.add(x.vehicleId);
                }
              }
            
            });
            const normalizedStatus = docStatus?.trim()?.toUpperCase()
            console.log("normalizedStatus 779", normalizedStatus);
            let documentEvent: EventInput = {
              title: normalizedStatus === 'COMPLETED'
                ? `${docsArray.length} ${docStatus}`
                : normalizedStatus === 'PENDING'
                  ? `${docsArray.length} DUE`
                  : normalizedStatus === 'EXPIRED'
                    ? `${docsArray.length} ${docStatus}`
                    : `${docsArray.length} ${docStatus}`, // Fallback for other statuses
              allDay: true,
              start: date,
              end: date,
              // textColor: docStatus?.trim() === "EXPIRED"
              //   ? 'red'
              //   : docStatus?.trim() === "PENDING"
              //     ? 'orange'
              //     : docStatus?.toUpperCase()?.trim() === "COMPLETED"
              //       ? 'green'
              //       : 'gray', // Default color if status is not recognized
              // Normalize docStatus for consistent comparison


              textColor: normalizedStatus === "COMPLETED"
                ? 'green'
                : normalizedStatus === "PENDING"
                  ? 'orange'
                  : normalizedStatus === "EXPIRED"
                    ? 'red'
                    : 'gray',

              color: 'white',
              extendedProps: {
                titles: Array.from(titles).join(', '),
                vehicles: Array.from(vehicles).join(', '),
                customStyles: {
                  fontWeight: 'bold', // Make text bold
                  fontSize: '14px'    // Increase font size (adjust as needed)
                }
              },
            };

            // console.log("documentEvent",documentEvent );

            documentEvents.push(documentEvent);
          }
        }
      }
    }
    return documentEvents;
  }



  // let documentEvent: EventInput = {
  //   title: docStatus == 'Expired' ? `${docsArray.length} ${docStatus} Document` : `${docsArray.length} Due Document`,
  //   allDay: true,
  //   start: date,
  //   end: date,
  //   color: docStatus == 'Expired' ? 'red' : 'orange',
  //   textColor: 'black',
  //   extendedProps: {
  //     titles: Array.from(titles).join(', '),
  //     vehicles: Array.from(vehicles).join(', '),
  //   },
  // };


  // title: docStatus === 'Expired' 
  //   ? `${docsArray.length} ${docStatus} Document` 
  //   : docStatus === 'Pending' 
  //     ? `${docsArray.length} Due Document` 
  //     : `${docsArray.length} ${docStatus} Document`,\








  //   getEventsFromDocuments(docs: DocumentSchedule[]) {
  //     console.log("getEventsFromDocuments docs", docs);
  //     console.log("this.dateRange", this.dateRange);

  //     const start = moment(this.dateRange.start);
  //     const end = moment(this.dateRange.end);

  //     const events: any = {};

  //     console.log("start", start);
  //     console.log("end", end);

  //     while (start.isSameOrBefore(end)) {
  //         const day = start.format('YYYY-MM-DD');
  //         const status: any = {};

  //         docs.forEach(doc => {
  //             // Convert renewal dates if they are Timestamps
  //             const lastRenewal = doc.lastRenewal instanceof Timestamp ? doc.lastRenewal.toDate() : new Date(doc.lastRenewal);
  //             const nextRenewal = doc.nextRenewal instanceof Timestamp ? doc.nextRenewal.toDate() : new Date(doc.nextRenewal);

  //             // Check the status of the document
  //             const docStatus = this.checkStatusOfDocument(nextRenewal, lastRenewal);
  //             console.log("docStatus", docStatus);

  //             status[docStatus] = status[docStatus] ? [...status[docStatus], doc] : [doc];
  //             console.log("status", status);
  //         });

  //         events[day] = status;
  //         start.add(1, 'day');
  //     }

  //     let groupedDocuments: GroupDocumentData[] = [];
  //     const documentEvents: EventInput[] = [];

  //     docs.forEach(doc => {
  //         let lastDate: Date;
  //         let nextDate: Date;

  //         if (doc.nextRenewal instanceof Timestamp) {
  //             lastDate = doc.nextRenewal.toDate();
  //         } else {
  //             lastDate = new Date(doc.nextRenewal);
  //         }

  //         if (doc.nextRenewal instanceof Timestamp) {
  //             nextDate = doc.nextRenewal.toDate();
  //         } else {
  //             nextDate = new Date(doc.nextRenewal);
  //         }

  //         const docDurationDays = Math.ceil((nextDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  //         for (let i = 0; i < docDurationDays; i++) {
  //             const currentDate = new Date(lastDate.getTime() + i * (1000 * 60 * 60 * 24));
  //             const currentDateFormatted = moment(currentDate).format('YYYY-MM-DD');

  //             let docDetails: GroupDocumentData = {
  //                 vehicleId: doc.vehicleId,
  //                 docMasterId: doc.docMasterId,
  //                 status: this.checkStatusOfDocument(nextDate, lastDate),
  //                 lastRenewal: currentDateFormatted,
  //                 nextRenewal: currentDateFormatted,
  //             };

  //             groupedDocuments.push(docDetails);
  //         }
  //     });

  //     console.log(groupedDocuments, 'groupedDocuments');

  //     const groupTroupInfo = this.groupDocumentsByStatusAndDate(groupedDocuments);

  //     for (const date in groupTroupInfo) {
  //         const statusGroups = groupTroupInfo[date];
  //         for (const status in statusGroups) {
  //             if (Object.prototype.hasOwnProperty.call(statusGroups, status)) {
  //                 let docStatus = status;
  //                 let docsArray = statusGroups[status];

  //                 if (docStatus != undefined) {
  //                     let titles = new Set<string>();
  //                     let vehicles = new Set<string>();

  //                     docsArray.forEach(x => {
  //                         let title: any = x.docMasterId ?
  //                             this.allDocumentTitles.find((title: { id: string; }) => title.id === x.docMasterId)?.title :
  //                             x.docMasterId;
  //                         titles.add(title);

  //                         if (x.vehicleId) {
  //                             const vehicle = this.allVehicles.find(vehicle => vehicle.id === x.vehicleId);
  //                             if (vehicle) {
  //                                 vehicles.add(`${vehicle.numberPlate} ${vehicle.make}-${vehicle.model}`);
  //                             } else {
  //                                 vehicles.add(x.vehicleId);
  //                             }
  //                         } else {
  //                             vehicles.add(x.vehicleId);
  //                         }
  //                     });

  //                     let documentEvent: EventInput = {
  //                         title: docStatus === 'Expired' ? `${docsArray.length} ${docStatus} Document` : `${docsArray.length} ${docStatus} Document`,
  //                         allDay: true,
  //                         start: date,
  //                         end: date,
  //                         color: docStatus === 'Expired' ? 'red' : (docStatus === 'Completed' ? 'green' : 'orange'),
  //                         textColor: 'black',
  //                         extendedProps: {
  //                             titles: Array.from(titles).join(', '),
  //                             vehicles: Array.from(vehicles).join(', '),
  //                         },
  //                     };

  //                     documentEvents.push(documentEvent);
  //                 }
  //             }
  //         }
  //     }

  //     console.log(groupTroupInfo, 'groupTroupInfo', documentEvents, 'documentEvents');

  //     return documentEvents;
  // }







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

  // Grouping data with stutus and date
  // docs.forEach(doc => {
  //   const { lastRenewal, nextRenewal, status } = doc;
  //     console.log("lastRenewal",lastRenewal);
  //     console.log("nextRenewal",nextRenewal);
  //     console.log("status",status);

  //   if (!groupedDocuments[lastRenewal]) {
  //     groupedDocuments[lastRenewal] = {};
  //   }

  //   if (!groupedDocuments[lastRenewal][status]) {
  //     groupedDocuments[lastRenewal][status] = [];
  //   }

  //   groupedDocuments[lastRenewal][status].push(doc);
  // });

  groupDocumentsByStatusAndDate(docs: any) {
    console.log("groupDocumentsByStatusAndDate", docs);

    const groupedDocuments: { [date: string]: { [status: string]: any } } = {};

    docs.forEach((doc: any) => {
      const { nextRenewal, receiptDate } = doc; // Destructure the required fields
      let nextRenewalDate;
      // Convert nextRenewal to a Moment object
      if (nextRenewal) {
        if (moment?.isMoment(nextRenewal)) {
          nextRenewalDate = moment(nextRenewal?.toDate(), "DD/MM/YYYY");
        } else {
          nextRenewalDate = moment(nextRenewal, "DD/MM/YYYY");
        }
      }
      // const currentDate = moment().startOf('day'); // Current date at the start of the day

      // // Dynamically assign the status based on the nextRenewal date // commented on ----------- 19/12
      // if (nextRenewalDate) {
      //   if (nextRenewalDate?.isBefore(currentDate)) {
      //     doc.status = 'EXPIRED'; // If nextRenewal is before today, set status to EXPIRED
      //   } else {
      //     doc.status = 'PENDING'; // If nextRenewal is today or later, set status to PENDING
      //   }
      // } else if (receiptDate) {
      //   // If nextRenewal doesn't exist but receiptDate exists, assign COMPLETED
      //   doc.status = 'COMPLETED';
      // }

      // Group documents based on nextRenewal or receiptDate and status
      const groupKey = nextRenewal || receiptDate; // Use nextRenewal if it exists; otherwise, use receiptDate

      if (!groupedDocuments[groupKey]) {
        groupedDocuments[groupKey] = {};
      }

      if (!groupedDocuments[groupKey][doc.status]) {
        groupedDocuments[groupKey][doc.status] = [];
      }

      groupedDocuments[groupKey][doc.status].push(doc);
    });


    // const { lastRenewed, nextRenewal } = doc; // Destructure the required fields
    // docs.forEach(doc => {
    //   const { lastRenewed, nextRenewal, status } = doc;

    //   // Handle the status conditions
    //    if (doc.status === 'PENDING') {
    //     // Push to nextRenewal with status PENDING
    //     if (!groupedDocuments[nextRenewal]) {
    //       groupedDocuments[nextRenewal] = {};
    //     }
    //     if (!groupedDocuments[nextRenewal]['PENDING']) {
    //       groupedDocuments[nextRenewal]['PENDING'] = [];
    //     }
    //     groupedDocuments[nextRenewal]['PENDING'].push(doc);
    //   } else if (doc.status === 'EXPIRED') {
    //     // Push to nextRenewal with status EXPIRED
    //     if (!groupedDocuments[nextRenewal]) {
    //       groupedDocuments[nextRenewal] = {};
    //     }
    //     if (!groupedDocuments[nextRenewal]['EXPIRED']) {
    //       groupedDocuments[nextRenewal]['EXPIRED'] = [];
    //     }
    //     groupedDocuments[nextRenewal]['EXPIRED'].push(doc);
    //   }
    //   else if (doc.status === 'COMPLETED') {
    //     // Push to lastRenewal with status COMPLETED
    //     if (!groupedDocuments[lastRenewed]) {
    //       groupedDocuments[lastRenewed] = {};
    //     }
    //     if (!groupedDocuments[lastRenewed]['COMPLETED']) {
    //       groupedDocuments[lastRenewed]['COMPLETED'] = [];
    //     }
    //     groupedDocuments[lastRenewed]['COMPLETED'].push(doc);

    //     // Push to nextRenewal with status PENDING
    //     if (!groupedDocuments[nextRenewal]) {
    //       groupedDocuments[nextRenewal] = {};
    //     }
    //     if (!groupedDocuments[nextRenewal]['PENDING']) {
    //       groupedDocuments[nextRenewal]['PENDING'] = [];
    //     }
    //     groupedDocuments[nextRenewal]['PENDING'].push(doc);
    //   }

    // });

    return groupedDocuments;
  }



  groupDocumentsByStatus(docs: any) {
    console.log("groupDocumentsByStatus", docs);

    // const currentDate = moment().startOf('day'); // Current date at the start of the day
    const currentDate = new Date(); // Current date at the start of the day
    docs.forEach((doc: any) => {
      const { nextRenewal, receiptDate, lastRenewal } = doc;
      // let nextRenewalDate;
      // Convert nextRenewal to a Moment object
      // if (nextRenewal) {
      //   if (moment?.isMoment(nextRenewal)) {
      //     nextRenewalDate = moment(nextRenewal?.toDate(), "YYYY/MM/DD");
      //   } else {
      //     nextRenewalDate = moment(nextRenewal, "YYYY/MM/DD");
      //   }
      // }

      if (nextRenewal && typeof nextRenewal === 'string') {
        const nextRenewalMoment = moment(nextRenewal, "YYYY/MM/DD");
        if (nextRenewalMoment) {
          doc.nextRenewal = Timestamp.fromDate(nextRenewalMoment.toDate());
        } else {
          console.warn("Invalid receiptDate format for doc:", doc);
        }
      }

      if (receiptDate && typeof receiptDate === 'string') {
        const receiptDateMoment = moment(receiptDate, "YYYY/MM/DD");
        if (receiptDateMoment) {
          doc.receiptDate = Timestamp.fromDate(receiptDateMoment.toDate());
        } else {
          console.warn("Invalid receiptDate format for doc:", doc);
        }
      }

      if (lastRenewal && typeof lastRenewal === 'string') {
        const lastRenewalMoment = moment(lastRenewal, "YYYY/MM/DD");
        if (lastRenewalMoment) {
          doc.lastRenewal = Timestamp.fromDate(lastRenewalMoment.toDate());
        } else {
          console.warn("Invalid lastRenewal format for doc:", doc);
        }
      }

      if (nextRenewal && typeof nextRenewal !== 'string') {
        // if (typeof nextRenewal == 'string') {
        //   const lastRenewalMoment = moment(lastRenewal, "YYYY/MM/DD");
        //   doc.lastRenewal = Timestamp.fromDate(lastRenewalMoment.toDate());
        //   doc.status = lastRenewalMoment?.toDate() >= currentDate ? 'PENDING' : 'EXPIRED';
        // }
        // else {
        // Check if nextRenewal is before the current date
        let nextRenewalDate = nextRenewal instanceof Timestamp ? nextRenewal?.toDate() : nextRenewal;
        const nextRenewalDateOnly = new Date(nextRenewalDate.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));

        // console.log("nextRenewalDate", nextRenewalDateOnly);
        // console.log("currentDate", currentDateOnly);
        doc.status = nextRenewalDateOnly >= currentDateOnly ? 'PENDING' : 'EXPIRED';
        // }
      }
      else if (receiptDate) {
        // Assign COMPLETED if receiptDate exists and nextRenewal is invalid or missing
        doc.status = 'COMPLETED';
      }
    });
    console.log("return docs", docs);

    return docs;
  }





  updateDocumentsByTimestamp(docs: any) {
    console.log("groupDocumentsByStatus", docs);

    docs.forEach((doc: any) => {
      const { nextRenewal, receiptDate, lastRenewal } = doc;

      if (nextRenewal && typeof nextRenewal === 'string') {
        const nextRenewalMoment = moment(nextRenewal, "YYYY/MM/DD");
        if (nextRenewalMoment) {
          doc.nextRenewal = Timestamp.fromDate(nextRenewalMoment.toDate());
        } else {
          console.warn("Invalid receiptDate format for doc:", doc);
        }
      }

      if (receiptDate && typeof receiptDate === 'string') {
        const receiptDateMoment = moment(receiptDate, "YYYY/MM/DD");
        if (receiptDateMoment) {
          doc.receiptDate = Timestamp.fromDate(receiptDateMoment.toDate());
        } else {
          console.warn("Invalid receiptDate format for doc:", doc);
        }
      }

      if (lastRenewal && typeof lastRenewal === 'string') {
        const lastRenewalMoment = moment(lastRenewal, "YYYY/MM/DD");
        if (lastRenewalMoment) {
          doc.lastRenewal = Timestamp.fromDate(lastRenewalMoment.toDate());
        } else {
          console.warn("Invalid lastRenewal format for doc:", doc);
        }
      }
    });
    console.log("return docs", docs);

    return docs;
  }

  //  convertToTimestamp(dateString:any) {
  //   const momentDate = moment(dateString, 'YYYY/MM/DD');  // Parse using Moment.js

  //   // Check if the moment object is valid
  //   if (!momentDate.isValid()) {
  //     console.error('Invalid date format:', dateString);
  //     return null; // Return null if the date is invalid
  //   }

  //   return Timestamp.fromDate(momentDate?.toDate()); // Convert the Date object to Firestore Timestamp
  // }

  filterCalendarData() {
    const currentDate = new Date(); // Get the current date
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

    // Format dates to "dd/mm/yyyy"
    const startFormatted = this.formatDate(startOfMonth);
    const endFormatted = this.formatDate(endOfMonth);

    // Call your function with these dates
    this.getMonthDateFunction(startFormatted, endFormatted);
  }

  // On click on summary
  filterGridDataByStatus(status: string) {
    if (status == 'Expired') {
      this.allDocumentScheduleData = this.groupDocumentsByStatus(this.allDocumentScheduleData)
      // this.dataSource.data = this.allDocumentScheduleData.filter((x:any) => this.checkStatusOfDocument(x.nextRenewal,x.receiptDate) == status);
      const currentDate = new Date();

      // Filter the data
      this.dataSource.data = this.allDocumentScheduleData?.filter((item: any) => {
        let nextRenewalDate = item?.nextRenewal instanceof Timestamp ? item?.nextRenewal?.toDate() : item?.nextRenewal;
        const nextRenewalDateOnly = new Date(nextRenewalDate?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return nextRenewalDateOnly && nextRenewalDateOnly < currentDateOnly;
      });

      console.log("Filtered Data:", this.dataSource.data);
      this.dataSource._updatePaginator(this.dataSource.data.length);
    }
    else {
      this.allDocumentScheduleData = this.groupDocumentsByStatus(this.allDocumentScheduleData)
      // this.dataSource.data = this.allDocumentScheduleData.filter((x:any) => this.checkStatusOfDocument(x.nextRenewal,x.receiptDate) == status);
      const currentDate = new Date();
      const futureDate = new Date();
      futureDate.setDate(currentDate.getDate() + 90); // Add 90 days to current date

      // Filter the data
      this.dataSource.data = this.allDocumentScheduleData?.filter((item: any) => {
        let nextRenewalDate = item?.nextRenewal instanceof Timestamp ? item?.nextRenewal?.toDate() : item?.nextRenewal;
        const nextRenewalDateOnly = new Date(nextRenewalDate?.setHours(0, 0, 0, 0));
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return nextRenewalDateOnly && nextRenewalDateOnly >= currentDateOnly && nextRenewalDate <= futureDate;
      });

      console.log("Filtered Data:", this.dataSource.data);
      this.dataSource._updatePaginator(this.dataSource.data.length);
    }
  }

  // Filter Calendar
  filterCalendar() {
    this.filteredDocuments = [];
    this.allDocumentScheduleData = this.groupDocumentsByStatus(this.allDocumentScheduleData)
    console.log("call function inside filterCalendar 1478", this.allDocumentScheduleData);

    this.filteredDocuments = this.allDocumentScheduleData;

    // filter by vehicle
    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter(
        document => this.selectedVehicle.includes(document.vehicleId)
      );
    }

    // filter by document title
    if (this.selectedDocumentTitle && this.selectedDocumentTitle.length > 0) {
      this.filteredDocuments = this.filteredDocuments.filter(x => this.selectedDocumentTitle.includes(x.docMasterId));
    }

    // filter by document type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      console.log("selectedTypes", this.selectedTypes);
      this.filteredDocuments = this.filteredDocuments.filter(x => this.selectedTypes.includes(x.type));
      console.log("filteredDocuments", this.filteredDocuments);
    }

    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      this.filteredDocuments = this.groupDocumentsByStatus(this.filteredDocuments)
      console.log("this.selectedStatuses", this.selectedStatuses);
      console.log("this.filteredDocuments", this.filteredDocuments);
      // Filter documents by selected statuses
      this.filteredDocuments = this.filteredDocuments.filter(x => this.selectedStatuses.includes(x.status));

      // const startOfMonth = moment().startOf('month');
      // const endOfMonth = moment().endOf('month');
      // const currentDate = moment().startOf('day');

      // if (this.selectedStatuses.includes('PENDING')) {    
      //   // Filter documents with nextRenewal in the current month
      //   this.filteredDocuments = this.filteredDocuments.filter(x => {
      //     const nextRenewalDate = moment(x.nextRenewal?.toDate(), "DD/MM/YYYY");

      //     // Check if nextRenewal is within the current month
      //     return (
      //       nextRenewalDate.isSameOrAfter(startOfMonth) && 
      //       nextRenewalDate.isSameOrBefore(endOfMonth)
      //     );
      //   });
      // }
      // if (this.selectedStatuses && this.selectedStatuses.includes('EXPIRED')) {      
      //   // Filter for 'EXPIRED' where nextRenewal is less than the current date
      //   this.filteredDocuments = this.filteredDocuments.filter(x => {
      //     const nextRenewalDate = moment(x.nextRenewal?.toDate(), "DD/MM/YYYY");

      //     // Check if nextRenewal is before today
      //     return nextRenewalDate.isBefore(currentDate);
      //   });
      // }

    }


    // filter by document type
    // if (this.selectedDateRange && this.selectedStatuses && this.selectedStatuses.length > 0) {
    //   console.log("this.filteredDocuments", this.filteredDocuments);
    //   console.log("this.selectedStatuses", this.selectedStatuses);
    //   // this.filteredDocuments = this.filteredDocuments.filter
    //   //   (x => this.selectedStatuses.includes(x.status));

    //   if (this.selectedStatuses.includes('PENDING')) {
    //     const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
    //     const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');

    //     this.filteredDocuments = this.filteredDocuments.filter(x => {
    //       const nextRenewalDate = moment(x.nextRenewal?.toDate(), "DD/MM/YYYY");

    //       return (
    //         (nextRenewalDate.isSameOrAfter(startDateFilter) && nextRenewalDate.isSameOrBefore(endDateFilter))
    //       );
    //     });
    //   }
    // }


    // filter by search bar
    if (this.searchValue) {
      console.log("this,searchValue", this.searchValue);
      console.log("this.filteredDocuments", this.filteredDocuments);
      this.filteredDocuments = this.filteredDocuments.filter(x =>
        x.title.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.type.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.status.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.vehicleNumberPlate.toLowerCase().includes(this.searchValue.toLowerCase())
      );
    }

    //  filter by date range
    if (this.selectedDateRange && !this.selectedStatuses) {
      this.filteredDocuments = this.updateDocumentsByTimestamp(this.filteredDocuments)
      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      // this.filteredDocuments = this.filteredDocuments.filter(x => {
      //   return moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && moment(x.nextRenewal.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter);
      // });
      console.log("this.selectedDateRange", this.selectedDateRange);
      console.log("this.filteredDocuments on select Date Range", this.filteredDocuments);
      // Filter documents based on both nextRenewal and lastRenewal dates
      this.filteredDocuments = this.filteredDocuments.filter(x => {
        const nextRenewalDate = moment(x.nextRenewal?.toDate(), "DD/MM/YYYY");
        const lastRenewalDate = moment(x.lastRenewal?.toDate(), "DD/MM/YYYY");
        const receiptDate = moment(x.receiptDate?.toDate(), "DD/MM/YYYY");

        // Check if either nextRenewal or lastRenewal date falls within the date range
        return (
          (nextRenewalDate.isSameOrAfter(startDateFilter) && nextRenewalDate.isSameOrBefore(endDateFilter)) ||
          (lastRenewalDate.isSameOrAfter(startDateFilter) && lastRenewalDate.isSameOrBefore(endDateFilter)) ||
          (receiptDate.isSameOrAfter(startDateFilter) && receiptDate.isSameOrBefore(endDateFilter))
        );
      });
    }// add the receiptDate ( if receiptDate in between month falls then return data of that receiptDate
    // this.filteredDocuments = this.updateDocumentsByTimestamp(this.filteredDocuments);
    this.filteredDocuments = this.groupDocumentsByStatus(this.filteredDocuments);
    console.log("filterDocuments testign", this.filteredDocuments);

    const startMonthDateFilter = moment(this.dateRange.start, "DD/MM/YYYY").startOf('day');
    const endMonthDateFilter = moment(this.dateRange.end, "DD/MM/YYYY").endOf('day');

    // let monthGridData = this.filteredDocuments.filter(x => {
    //   return moment(x?.nextRenewal?.toDate() ?? x?.receiptDate?.toDate(), "DD/MM/YYYY").isSameOrAfter(startMonthDateFilter) && moment(x?.nextRenewal?.toDate() ?? x?.receiptDate?.toDate(), "DD/MM/YYYY").isSameOrBefore(endMonthDateFilter);
    // }).sort((a, b) => {
    //   if (moment(a.nextRenewal).isAfter(b.nextRenewal)) {
    //     return -1;
    //   }
    //   if (moment(a.nextRenewal).isBefore(b.nextRenewal)) {
    //     return 1;
    //   }
    //   return 0;
    // });

    // this.dataSource.data = monthGridData;
    // this.dataSource._updatePaginator(monthGridData.length);

    if (!(this.calendarAPI instanceof Calendar)) return;
    this.calendarAPI.removeAllEvents();
    this.getEventsFromDocuments(this.filteredDocuments).forEach(event => {
      this.calendarAPI?.addEvent(event);
    });
  }

  // Format Date
  getFormattedDate(input: any): string {
    let date = input.toDate();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Filtering Calendar By Date Range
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
  }

  // Search vehicle
  // findVehicle(value: string | null) {
  //   if (value) {
  //     this.tempVehicleList = this.allVehicles.filter(option => option.numberPlate.toLowerCase().startsWith(value.toLowerCase()));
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

  // Search document title
  findDocumentTitle(value: string | null) {
    // if (value) {
    //   this.tempDocumentTitlesList = this.allDocumentTitles.filter(option => option?.title?.toLowerCase()?.includes(value?.toLowerCase()));
    // } else {
    //   this.tempDocumentTitlesList = this.allDocumentTitles;
    // }

    if (value) {
      const filteredList = this.allDocumentTitles.filter(option => option?.title?.toLowerCase()?.includes(value?.toLowerCase()));

      const selectedDocumentTitle = this.allDocumentTitles.filter(value =>
        this.selectedDocumentTitle.includes(value.id)
      );

      this.tempDocumentTitlesList = [
        ...new Map([...selectedDocumentTitle, ...filteredList].map(v => [v.id, v])).values()
      ];

    } else {
      this.tempDocumentTitlesList = [...this.allDocumentTitles];
    }
  }

  // Search document type
  findDocumentType(value: string | null) {
    // if (value) {
    //   this.tempDocumentTypes = this.documentTypes.filter(option => option.viewValue.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
    // } else {
    //   this.tempDocumentTypes = this.documentTypes;
    // }
    if (value) {
      const filteredList = this.documentTypes.filter(option =>
        option?.value?.toLowerCase()?.includes(value?.toLowerCase())
      );
      const selectedTypes = this.documentTypes.filter(value =>
        this.selectedTypes.includes(value.id)
      );

      this.tempDocumentTypes = [
        ...new Map([...selectedTypes, ...filteredList].map(v => [v.id, v])).values()
      ];

    } else {
      this.tempDocumentTypes = [...this.documentTypes];
    }
  }

  // Search document status
  findDocumentStatus(value: string | null) {
    // if (value) {
    //   this.tempDocumentStatuses = this.documentStatus.filter(option => option.viewValue.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
    // } else {
    //   this.tempDocumentStatuses = this.documentStatus;
    // }

    if (value) {
      const filteredList = this.documentStatus.filter(option => option.viewValue.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()))

      const selectedStatuses = this.documentStatus.filter(value =>
        this.selectedStatuses.includes(value.viewValue)
      );

      this.tempDocumentStatuses = [
        ...new Map([...selectedStatuses, ...filteredList].map(v => [v.viewValue, v])).values()
      ];

    } else {
      this.tempDocumentStatuses = [...this.documentStatus];
    }
  }

  // Get Page size options (GRID)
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

  // Filter Date Range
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

  // Changing document schedule to renewal data for view details
  changeDocumentData(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    action: string,
    document: DocumentSchedule,
    hasAuthortiyToUpdate: any = null
  ) {
  
    if (action == 'create') {
      hasAuthortiyToUpdate = true;
    }
  
    if (action === 'view') {
  
      // DRIVER
      if (document.isDriver) {
  
        this.openCreateFormDialog(
          enterAnimationDuration,
          exitAnimationDuration,
          action,
          document
        );
  
        return;
      }
  
      // VEHICLE
      this.documentService
        .getDocumentRenewalByVehicleIdAndDocumentMasterId(
          document.vehicleId,
          document.docMasterId
        )
        .subscribe((data: DocumentData[]) => {
  
          if (data.length > 0) {
  
            const renewalData = data[data.length - 1] as DocumentRenewalModel;
  
            this.openCreateFormDialog(
              enterAnimationDuration,
              exitAnimationDuration,
              action,
              renewalData
            );
  
          } else {
  
            this.openCreateFormDialog(
              enterAnimationDuration,
              exitAnimationDuration,
              action,
              document
            );
  
          }
  
        });
  
    }
    else if (action === 'edit' && hasAuthortiyToUpdate == null) {
  
      this.openCreateFormDialog(
        enterAnimationDuration,
        exitAnimationDuration,
        action,
        document,
        hasAuthortiyToUpdate,
        'editDocument'
      );
  
    }
    else {
  
      this.openCreateFormDialog(
        enterAnimationDuration,
        exitAnimationDuration,
        action,
        document,
        hasAuthortiyToUpdate
      );
  
    }
  
  }

  // Open Renew Now and View Details Renewal Form Popup
  openCreateFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?:any, hasAuthortiyToUpdate: any = null, actionType: any = null
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: action,
      type: actionType,
      documentTypes: this.documentTypes,
      documents: this.allDocumentTitles,
      vehicleId: document?.vehicleId,
      docMasterId: document?.docMasterId,
      id: document?.id,
      documentData: document,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
    
      // DRIVER SUPPORT
      isDriver: document?.isDriver,
      driverName: document?.numberPlate,
      driverPhoto: document?.driverImg,   // ✅ USE driverImg
      licenceNo: document?.licenceNo
    };

    const dialogRef = this.dialog.open(
      DocumentRenewalFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe((result: any) => {
      setTimeout(() => {
        this.selectedDate = '';
        this.calendarOptionsSetup();
      }, 1000);
    });
  }


  truncateTitle(title: string, maxLength: number = 19) {
    let docMaster = this.documentMasterData.filter((data: { [x: string]: string; }) => data['id'] == title)
    let titleValue = docMaster[0]?.['title']
    if (titleValue) {
      return titleValue?.length > maxLength ? titleValue?.substring(0, maxLength)?.toUpperCase() + '...' : titleValue?.toUpperCase();
    }
    else {
      return ' ';
    }
    // return titleValue
  }

  chekFirstDocumentOfVehicle(vehicleId: string, receiptDate: any): boolean {
    if (!this.allDocumentScheduleData || this.allDocumentScheduleData.length === 0) {
      return false;
    }
    const filterVehicleData = this.allDocumentScheduleData
      .filter((x: any) => x.vehicleId === vehicleId)
      .sort((a: any, b: any) => new Date(b?.receiptDate).getTime() - new Date(a?.receiptDate).getTime());

    return filterVehicleData?.length > 0 && new Date(filterVehicleData[0]?.receiptDate)?.getTime() === new Date(receiptDate)?.getTime();
  }


  // After View Init
  ngAfterViewInit(): void {
    this.calendarAPI = this.calendar.getApi();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  // Destroy Cleanup
  ngOnDestroy(): void {
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
    this.destroy$.next(true);
  }

  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth' // Smooth scroll
    });
  }

  getBgColor(cellValue: string): string {
    if (cellValue === 'COMPLETED') {
      return 'text-soft-success';
    } else if (cellValue === 'EXPIRED') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-warning';
    }
  }

}
