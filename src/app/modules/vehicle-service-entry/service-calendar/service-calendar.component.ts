import { AfterViewInit, Component, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FullCalendarComponent } from '@fullcalendar/angular';
import { Calendar, CalendarOptions, DatesSetArg, EventClickArg, EventInput, ViewApi } from '@fullcalendar/core';
import { firstValueFrom, pipe, Subject, Subscription, take, takeUntil, map } from 'rxjs';
import tippy from 'tippy.js';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { DateClickArg } from '@fullcalendar/interaction';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import * as moment from 'moment';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { GroupDocumentData } from 'src/app/shared/interfaces/document-schedule';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { DocumentService } from '../../document/document.service';
import { VehicleServiceEntryService } from '../vehicle-service-entry.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { MaintenanceTemplateService } from '../../maintenance-template/maintenance-template.service';
import { VehicleServiceEntryFormComponent } from '../vehicle-service-entry-form/vehicle-service-entry-form.component';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { FaultItemsService } from '../../fault-items/fault-items.service';

@Component({
  selector: 'app-service-calendar',
  templateUrl: './service-calendar.component.html',
  styleUrls: ['./service-calendar.component.scss']
})
export class ServiceCalendarComponent {
  @ViewChild('calendar', { read: FullCalendarComponent })
  calendar: FullCalendarComponent;
  calendarAPI: Calendar | undefined;
  events: EventInput[] = [];
  accessRoles: RolesBasedAuthorization;

  private subscriptions: Subscription[] = [];
  destroy$: Subject<boolean> = new Subject<boolean>();

  allServiceScheduleData: any[] = [];
  filteredServices: any[] = [];
  selectedDateDocuments: any[] = [];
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

  allVehicles: any[] = [];
  tempVehicleList: VehicleMaster[] = [];
  selectedVehicle: any[] = [];
  maintenanceServiceData: any = [];
  mainListData: any = [];
  originalData: any = [];

  allDocumentTitles: any[] = [];
  tempDocumentTitlesList: any[] = [];
  selectedDocumentTitle: any[] = [];

  documentTypes = [
    { value: 'REGISTRATION', viewValue: 'Registration' },
    { value: 'RTO', viewValue: 'RTO' },
    { value: 'INSURANCE', viewValue: 'Insurance' },
    { value: 'OTHER', viewValue: 'Other' },
  ];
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

  // Table config
  dataSource = new MatTableDataSource<any>([]);

  displayedColumns = [
    'vehicleNumberPlate',
    'itemName',
    'nextDueDate',
    'serviceDate',
    'dueDate',
    'status',
    'action'
  ];
  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'selectedVehicle',
    //   header: 'selectedVehicle',
    //   cell: (element: any) => {
    //     const matchingVehicle = this.allVehicles.find(
    //       (x: any) => x.id === element.selectedVehicle
    //     );
    //     return matchingVehicle ? matchingVehicle.numberPlate : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'vehicleNumberPlate',
      header: 'Vehicle',
      cell: (element: any) => `${element?.vehicleNumberPlate ?? element?.numberPlate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'itemName',
      header: 'Item Name',
      // cell: (element: any) => `${this.getIdToValue(element?.itemName ? element?.itemName : element?.selectedItems?.[0]?.itemName || element.desc)}`,
      cell: (element: any) => `${this.truncateTitle(element?.itemName)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'dueDate',
      header: 'Due Date',
      cell: (element: any) => {
        if (element.status === "PENDING") {
          let date: any
          if (element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate : element?.serviceDate instanceof Timestamp) {
            date = `${moment(element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate.toDate() : element?.serviceDate.toDate()).format('DD/MM/YYYY')}`;
          }
          return date;
        }
        return '-'
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'serviceDate',
      header: 'Service Date',
      cell: (element: any) => {
        if (element.status === "COMPLETED") {
          let date: any
          if (element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate : element?.serviceDate instanceof Timestamp) {
            date = `${moment(element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate.toDate() : element?.serviceDate.toDate()).format('DD/MM/YYYY')}`;
          }
          return date;
        }
        return '-'
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'nextDueDate',
      header: 'Service/nextDue Date',
      cell: (element: any) => {
        if (element.status === "EXPIRED") {
          let date: any
          if (element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate : element?.serviceDate instanceof Timestamp) {
            date = `${moment(element?.selectedItems?.[0]?.nextDueDate ? element?.selectedItems?.[0]?.nextDueDate.toDate() : element?.serviceDate.toDate()).format('DD/MM/YYYY')}`;
          }
          return date;
        }
        return '-'
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: any) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  updateDisplayedColumns(records: any) {
    const index = this.displayedColumns.length - 1;
    if (records.length > 0) {
      this.displayedColumns = ['vehicleNumberPlate', 'itemName']; // Always visible columns

      // Check conditions for dynamically showing columns
      if (records.some((element: { status: string; }) => element.status === 'PENDING')) {
        this.displayedColumns.push('dueDate');
      }
      if (records.some((element: { status: string; }) => element.status === 'COMPLETED')) {
        this.displayedColumns.push('serviceDate');
      }
      if (records.some((element: { status: string; }) => element.status === 'EXPIRED')) {
        this.displayedColumns.push('nextDueDate');
      }

      this.displayedColumns.push('status'); // Always include the action column
      this.displayedColumns.push('action'); // Always include the action column
    }
  }

  // updateDisplayedColumns() {
  //   if (this.dataSource.data.length > 0) {
  //     this.displayedColumns = ['vehicleNumberPlate', 'itemName']; // Always visible columns

  //     // Temporary array to store dynamic columns
  //     const dynamicColumns: string[] = [];

  //     if (this.dataSource.data.some(element => element.status === 'PENDING')) {
  //       dynamicColumns.push('dueDate');
  //     }
  //     if (this.dataSource.data.some(element => element.status === 'COMPLETED')) {
  //       dynamicColumns.push('serviceDate');
  //     }
  //     if (this.dataSource.data.some(element => element.status === 'EXPIRED')) {
  //       dynamicColumns.push('nextDueDate');
  //     }

  //     this.displayedColumns.push('status'); // Always present

  //     // Insert dynamic columns before 'status'
  //     this.displayedColumns.splice(this.displayedColumns.length - 1, 0, ...dynamicColumns);

  //     this.displayedColumns.push('action'); // Always last
  //   }
  // }

  // updateDisplayedColumns(records: any) {
  //   if (records.length > 0) {
  //     this.displayedColumns = ['vehicleNumberPlate', 'itemName']; // Always visible columns

  //     // Temporary array to store dynamic columns
  //     const dynamicColumns: string[] = [];

  //     // Function to check if any element has a specific status
  //     const hasStatus = (status: string) =>
  //       this.dataSource.data.some(element =>
  //         Array.isArray(element.status)
  //           ? element.status.includes(status) // If status is an array, check if it includes the given status
  //           : element.status === status // If status is a single value, compare directly
  //       );

  //     if (hasStatus('PENDING')) {
  //       dynamicColumns.push('dueDate');
  //     }
  //     if (hasStatus('COMPLETED')) {
  //       dynamicColumns.push('serviceDate');
  //     }
  //     if (hasStatus('EXPIRED')) {
  //       dynamicColumns.push('nextDueDate');
  //     }

  //     this.displayedColumns.push('status'); // Always present

  //     // Insert dynamic columns before 'status'
  //     this.displayedColumns.splice(this.displayedColumns.length - 1, 0, ...dynamicColumns);

  //     this.displayedColumns.push('action'); // Always last
  //   }
  // }





  getIdToValue(id: string) {
    let docMaster = this?.mainListData?.find((item: { id: string }) => item.id === id);
    let titleValue = docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName;
    return titleValue;
  }

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  documentMasterData: any;
  // userVehicles: any;
  @HostListener('window:scroll', ['$event'])
  onWindowScroll(event: Event) {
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
    private backendService: BackendService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private vehicleServiceEntryService: VehicleServiceEntryService,
    private itemMasterService: ServiceItemMasterService,
    private maintenanceTemplateService: MaintenanceTemplateService,
    private faultItemsService: FaultItemsService,
    private categoryMasterService: ServiceCategoryMasterService,
    private vehicleRegisterService: VehicleRegisterService,
  ) {
    this.getAccessRoles();
    // this.documentService.getAllDocumentMaster().subscribe((data: any) => {
    //   // console.log("documentMaster$", data);
    //   this.documentMasterData = data;
    // })

    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data) => {
    //   // console.log("this.userVehicles", data);
    //   this.userVehicles = data
    // })



  }

  // async ngOnInit() {
  //   this.documentService
  //     .getAllDocumentMaster()
  //     .pipe(takeUntil(this.destroy$))
  //     .subscribe({
  //       next: res => {
  //         this.allDocumentTitles = res;
  //         // console.log("this.allDocumentTitles", this.allDocumentTitles);

  //         this.findDocumentTitle(null);
  //         this.findDocumentType(null);
  //         this.findDocumentStatus(null);
  //       },
  //     });
  //   // this.findStatus(undefined);
  //   setTimeout(() => {
  //     this.findVehicle(null);
  //   }, 1000);


  //   this.vehicleServiceEntryService.getAllVehicleServiceEntry().pipe(takeUntil(this.destroy$)).subscribe(async(data: any) => {
  //     this.maintenanceServiceData = await data.map((service: any) => ({
  //       ...service,
  //       serviceList: service?.serviceList?.filter((item: any) => item.itemType === "Schedule"),
  //     }))
  //       .filter((service: any) => service?.serviceList?.length > 0); // Keep only those with matching serviceList

  //     console.log("Filtered this.maintenanceServiceData:", this.maintenanceServiceData);
  //   })

  //   const itemMasterData = await firstValueFrom(this.itemMasterService.getAllItemMaster('Active'));
  //   console.log("this.itemListData", itemMasterData);
  //   let itemListData = itemMasterData.map(x => ({ ...x, type: 'Item' }));

  //   const maintenanceTemplateData = await firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'));
  //   console.log("this.maintenanceListData", maintenanceTemplateData);
  //   let maintenanceListData = maintenanceTemplateData.map(x => ({ ...x, type: 'Template' }));




  //   if (itemListData && maintenanceListData) {
  //     this.mainListData = [...itemListData, ...maintenanceListData];
  //     console.log("this.mainListData", this.mainListData);
  //   }

  //   this.calendarOptionsSetup();
  // }
  maintenanceServiceCard: any = []

  async ngOnInit() {
    setTimeout(() => {
      this.findVehicle(null);
    }, 1000);
    // this.findDocumentTitle(null);
    // this.findDocumentType(null);
    this.findDocumentStatus(null);

    this.calendarOptionsSetup();
    // data
    //   .map((service: any) => ({
    //     ...service,
    //     serviceList: service?.serviceList?.filter((item: any) => item.itemType === "Schedule"),
    //   }))
    //   .filter((service: any) => service?.serviceList?.length > 0)


    await this.dataSetup();
  }




  async dataSetup() {
    this.vehicleRegisterService.vehicleMakes().subscribe((data: any) => {
      this.vehicleMake = data
    })
    this.vehicleRegisterService.vehicleModels().subscribe((data: any) => {
      this.vehicleModel = data
    })

    try {
      const categoryData = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster());
      console.log("categoryData:", categoryData);

      const itemMasterData = await firstValueFrom(this.itemMasterService.getAllItemMaster());
      let itemListData = itemMasterData.map(x => ({ ...x, type: 'Item' }));
      console.log("itemMasterData:", itemMasterData);

      const maintenanceTemplateData = await firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'));
      let maintenanceListData = maintenanceTemplateData.map(x => ({ ...x, type: 'Template' }));
      console.log("maintenanceTemplateData:", maintenanceTemplateData);

      let faultItemData = await firstValueFrom(this.faultItemsService.getAllFaultItems());
      console.log("faultItemData", faultItemData);

      if (itemListData && maintenanceListData && categoryData) {
        this.mainListData = [...itemListData, ...maintenanceListData, ...categoryData, ...faultItemData];
        this.originalData = this.mainListData
        console.log("this.mainListData", this.mainListData);
      }

      const vehicleMasterData = await firstValueFrom(this.vehicleServiceEntryService.getVehicles());


      vehicleMasterData.forEach((item: any) => {
        const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
        item['make'] = makeData ? makeData.value : null;

        const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
        item['model'] = modelData ? modelData.value : null;
      });

      this.allVehicles = vehicleMasterData;
      console.log("allVehicles789:", this.allVehicles);

      // serviceData.serviceList.forEach((data: any) => {

      //   console.log("serviceData.serviceList", data);
      //   this.maintenanceServiceCard.push({
      //     ...data,
      //     serviceProvider: serviceData.serviceProvider ?? null,
      //     vehicleImg: vehicleInfo.vehicleImg ?? null,
      //     numberPlate: vehicleInfo.numberPlate ?? null,
      //     serviceDate: serviceData?.serviceDate ?? null,
      //     docId: serviceData.id ?? null,
      //     odometerReading: serviceData.odometerReading ?? 0,
      //     vehicleId: serviceData.selectedVehicle ?? null,
      //     // make: make?.value,
      //     // model: model?.value
      //   });
      // });

      const vehicleData = await firstValueFrom(
        this.vehicleServiceEntryService.getAllVehicleServiceEntry().pipe(
          takeUntil(this.destroy$),
          map((data: any[]) => {
            console.log("getAllVehicleServiceEntry", data);
            data.forEach((serviceData: any) => {
              const vehicleInfo: any = this.allVehicles.find((x: { id: any }) => x.id == serviceData.selectedVehicle);
              console.log("vehicleInfo12", vehicleInfo);
              if (vehicleInfo) {
                if (serviceData?.serviceList?.length > 0) {
                  const allItemNames: string[] = [];
                  serviceData.serviceList.forEach((dataService: any) => {
                    if (dataService.selectedObjs?.length > 0) {
                      dataService.selectedObjs.forEach((selectedObj: any) => {
                        let docMaster = this?.mainListData?.find((item: { id: string }) => item.id === selectedObj.itemName);
                        let titleValue = docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName ?? docMaster?.faultType;
                        allItemNames.push(titleValue);
                      });
                    }
                  });
                  this.maintenanceServiceCard.push({
                    vehicleImg: vehicleInfo.vehicleImg ?? null,
                    numberPlate: vehicleInfo.numberPlate ?? null,
                    serviceDate: serviceData?.serviceDate ?? null,
                    docId: serviceData.id ?? null,
                    odometerReading: serviceData.odometerReading ?? 0,
                    vehicleId: serviceData.selectedVehicle ?? null,
                    itemName: allItemNames,
                  });
                }
              }
            });
            return this.maintenanceServiceCard;
          })
        )
      );
      this.maintenanceServiceData = vehicleData;
      console.log("maintenanceServiceData:", this.maintenanceServiceData);
      // Call calendarOptionsSetup after all data is successfully loaded
      this.calendarOptionsSetup();

    } catch (error) {
      console.error("Error fetching data:", error);
    }
  }









  // async dataSetup(){

  //   const vehicleMasterDataPromise = await firstValueFrom(this.vehicleServiceEntryService.getVehicles());
  //   const vehicleDataPromise = await firstValueFrom(
  //     this.vehicleServiceEntryService.getAllVehicleServiceEntry().pipe(
  //       takeUntil(this.destroy$),
  //       map((data: any[]) => {
  //         console.log("getAllVehicleServiceEntry", data)
  //         data.forEach((serviceData: any) => {
  //           const vehicleInfo: any = this.allVehicles.find((x: { id: any }) => x.id == serviceData.selectedVehicle);
  //           console.log("vehicleInfo", vehicleInfo);
  //           if (vehicleInfo) {
  //             if (serviceData?.serviceList?.length > 0) {
  //               serviceData.serviceList.forEach((data: any) => {
  //                 console.log("serviceData.serviceList", data);
  //                 this.maintenanceServiceCard.push({
  //                   ...data,
  //                   serviceProvider: serviceData.serviceProvider ?? null,
  //                   vehicleImg: vehicleInfo.vehicleImg ?? null,
  //                   numberPlate: vehicleInfo.numberPlate ?? null,
  //                   serviceDate: serviceData?.serviceDate ?? null,
  //                   docId: serviceData.id ?? null,
  //                   odometerReading: serviceData.odometerReading ?? 0,
  //                   vehicleId: serviceData.selectedVehicle ?? null,
  //                 });
  //               })
  //             }
  //           }
  //         });
  //         return this.maintenanceServiceCard; // Return the processed data
  //       })
  //     )
  //   );

  //   const categoryDataPromise = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster());
  //   const itemMasterDataPromise = await firstValueFrom(this.itemMasterService.getAllItemMaster('Active'));
  //   const maintenanceTemplateDataPromise = await firstValueFrom(this.maintenanceTemplateService.getAllMaintenanceTemplate('Active'));

  //   Promise.all([vehicleMasterDataPromise,vehicleDataPromise, itemMasterDataPromise, maintenanceTemplateDataPromise, categoryDataPromise])
  //     .then(([vehicleMasterData,vehicleData, itemMasterData, maintenanceTemplateData, categoryData]) => {

  //       this.allVehicles = vehicleMasterData;
  //       console.log("allVehicles:", this.allVehicles);
  //       console.log("maintenanceServiceCard:", this.maintenanceServiceCard);
  //       this.maintenanceServiceData = this.maintenanceServiceCard;
  //       console.log("Filtered maintenanceServiceData:", this.maintenanceServiceData);

  //       let itemListData = itemMasterData.map(x => ({ ...x, type: 'Item' }));
  //       let maintenanceListData = maintenanceTemplateData.map(x => ({ ...x, type: 'Template' }));

  //       if (itemListData && maintenanceListData && categoryData) {
  //         this.mainListData = [...itemListData, ...maintenanceListData, ...categoryData];
  //         console.log("this.mainListData", this.mainListData);
  //       }

  //       // Call calendarOptionsSetup after all data is successfully loaded
  //       this.calendarOptionsSetup();
  //     })
  //     .catch(error => {
  //       console.error("Error fetching data:", error);
  //     });
  // }



  ngAfterViewInit() {

    this.calendarAPI = this.calendar.getApi();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  // For user have access for the page or not
  async getAccessRoles() {
    try {
      // console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
        this.authService.userSubject.getValue()?.uid as string,
        'Document',
        ''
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
      // console.log('Error while fetching data:', error);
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
        console.log("eventDidMount", event);

        // Apply custom styles or HTML modifications here
        const { extendedProps } = event.event;
        console.log("extendedProps", extendedProps)
        // Apply custom styles if needed
        const customStyles = extendedProps['customStyles'];
        if (customStyles) {
          const el = event.el; // The event element
          el.style.fontWeight = customStyles.fontWeight;
          el.style.fontSize = customStyles.fontSize;
        }

        tippy(event.el, {
          allowHTML: true,
          content: `
          <span><strong>Vehicle: </strong> ${event.event.extendedProps['vehicles']}</span>  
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
  //   // console.log("onViewDidMount", arg);
  //   const titleElement = document.querySelector('.fc-toolbar-title');
  //   if (titleElement) {
  //     // console.log("titleElement");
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
    this.displayedColumns = [
      'vehicleNumberPlate',
      'itemName',
      'nextDueDate',
      'serviceDate',
      'dueDate',
      'status',
      'action'
    ];
    console.log("startDate", startDate);
    console.log("endDate", endDate);
    // this.allServiceScheduleData = this.groupDocumentsByStatus(this.allServiceScheduleData)
    this.dataSource.data = this.allServiceScheduleData.filter(x => {
      // Function to convert nextRenewal or lastRenewal to Date
      let date = x?.serviceDate ? x?.serviceDate : x?.selectedItems[0]?.nextDueDate;
      const getDate = (dateValue: any): Date | null => {
        if (dateValue instanceof Date) {
          return dateValue;
        } else if (dateValue instanceof Timestamp) {
          return dateValue?.toDate();
        }
        return null; // Not a valid date
      };
      // this.updateDisplayedColumns(this.dataSource.data)
      this.displayedColumns = [
        'vehicleNumberPlate',
        'itemName',
        'nextDueDate',
        'serviceDate',
        'dueDate',
        'status',
        'action'
      ];

      const nextRenewalDate = getDate(date);

      const isNextRenewalInRange = nextRenewalDate && nextRenewalDate >= startDate && nextRenewalDate <= endDate;

      return isNextRenewalInRange
    });

    // console.log("this.dataSource.data", this.dataSource.data);

  }

  scrollToCard() {
    const cardElement = document.getElementById('calendar-table');
    if (cardElement) {
      cardElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }



  // Calendar date click binding
  onDateClick(event: DateClickArg) {
    this.displayedColumns = [
      'vehicleNumberPlate',
      'itemName',
      'nextDueDate',
      'serviceDate',
      'dueDate',
      'status',
      'action'
    ];
    console.log("onDateClick", event);
    this.selectedDate = event.dateStr;
    this.selectedDateDocuments = this.getDocumentsOnDay(this.selectedDate);
    // console.log("selectedDateDocuments", this.selectedDateDocuments);
    this.dataSource.data = this.selectedDateDocuments;
    // this.updateDisplayedColumns(this.dataSource.data)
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
    this.updateDisplayedColumns(this.dataSource.data)
    this.dataSource._updatePaginator(this.selectedDateDocuments.length);
    this.scrollToCard()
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
    // // console.log("checkStattus of Document pending", nextRenewal);
    if (nextRenewal instanceof Timestamp) {
      nextRenewal = nextRenewal?.toDate();
    }

    const today = moment(new Date().setHours(0, 0, 0, 0));
    const ninetyDaysFromToday = moment(today).add(90, 'days');

    // if (moment(nextRenewal) >= (moment(new Date().setHours(0, 0, 0, 0)))) {
    if (nextRenewal) {
      // console.log("inside the nextRenewal");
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
    if (this?.allVehicles) {
      this.vehicleServiceEntryService.getAllMaintenanceSchedule()
        .subscribe({
          next: docs => {
            // this.allServiceScheduleData = docs.map((doc:any) => {
            //   if (doc?.selectedItems?.length > 0) {
            //     const docMaster = this.mainListData?.find(
            //       (item: { id: string }) => item.id === doc?.['selectedItems'][0]?.itemName
            //     );

            //     return {
            //       ...doc,
            //       vehicleNumberPlate: doc?.['selectedVehicle']
            //         ? this.allVehicles.find(vehicle => vehicle?.id === doc?.['selectedVehicle'])?.numberPlate
            //         : doc?.['selectedVehicle'],
            //       itemName: docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName,
            //     };
            //   }
            // });
            this.allServiceScheduleData = docs
              .map((doc: any) => {

                const vehicle = this.allVehicles.find(
                  v => v.id === doc.selectedVehicle
                );

                // 🚫 vehicle current sample mode me exist nahi karta
                if (!vehicle) {
                  return null;
                }

                if (doc?.selectedItems?.length > 0) {

                  const docMaster = this.mainListData?.find(
                    (item: any) => item.id === doc.selectedItems[0]?.itemName
                  );

                  return {
                    ...doc,
                    vehicleNumberPlate: vehicle.numberPlate,
                    itemName: docMaster?.templateName ?? docMaster?.itemName ?? docMaster?.categoryName
                  };

                }

              })
              .filter(Boolean); // null remove
            this.allServiceScheduleData?.push(...this?.maintenanceServiceData);
            // console.log("docs", docs);
            console.log("allServiceScheduleData fetchEventFromDocuments", this.allServiceScheduleData);
            // this.countOfExpiredDocuments = docs.filter(x => this.checkStatusOfDocument(x?.['selectedItems']?.[0]?.nextDueDate) == 'Expired').length;
            // this.countOfDueDocuments = docs.filter(x => this.checkStatusOfDocument(x?.['selectedItems']?.[0]?.nextDueDate) == 'Pending').length;
            const validDocs = docs.filter(x =>
              this.allVehicles.some(v => v.id === x['selectedVehicle'])
            )

            this.countOfExpiredDocuments = validDocs.filter(x =>
              this.checkStatusOfDocument(x?.['selectedItems']?.[0]?.nextDueDate) === 'Expired'
            ).length;

            this.countOfDueDocuments = validDocs.filter(x =>
              this.checkStatusOfDocument(x?.['selectedItems']?.[0]?.nextDueDate) === 'Pending'
            ).length;
            // console.log("countOfDueDocuments", this.countOfDueDocuments);
            this.filterCalendar();
            callback(this.events);
          },
        });
    }
  }

  // Get documents on day
  getDocumentsOnDay(date: string, status: any = null) {
    // console.log("date", date);
    console.log("status", status);
    // this.allServiceScheduleData = this.groupDocumentsByStatus(this.allServiceScheduleData)
    console.log("this.allServiceScheduleData", this.allServiceScheduleData);
    this.filteredServices = [];
    this.filteredServices = this.allServiceScheduleData;
    if (status === 'green' && this.selectedDate) {
      let filterDocumentRenewal = this.filteredServices.filter((doc: any) => {
        const serviceDate = doc?.serviceDate ? moment(doc?.serviceDate?.toDate()) : null;
        const selectedDateMoment = moment(serviceDate, "YYYY-MM-DD");
        return selectedDateMoment.isSame(this.selectedDate, 'day');
      });
      return filterDocumentRenewal;
    }

    if ((status === 'orange' || status === 'red') && this.selectedDate) {
      console.log("this.filteredServices on if condition status === 'orange' || status === 'red'", this.filteredServices);

      let filterDocument = this.filteredServices?.filter((doc: any) => {
        console.log("doc", doc);
        const selectedItem = doc?.selectedItems?.[0];
        if (selectedItem && selectedItem.nextDueDate !== null && selectedItem.nextDueDate !== undefined) {
          const docnextDueDate = moment(selectedItem.nextDueDate?.toDate());
          const selectedDateMoment = moment(this.selectedDate, "YYYY-MM-DD");
          return docnextDueDate.isSame(selectedDateMoment, 'day');
        } else {
          return false; // Return false if nextDueDate is missing or invalid
        }
      });

      console.log("filterDocument", filterDocument);
      return filterDocument;
    }

    if (this.selectedDate) {
      this.filteredServices = this.filteredServices.filter(doc => {
        const selectedItem = doc?.selectedItems?.[0] || doc?.serviceDate;
        const servicefilterList = selectedItem?.nextDueDate || selectedItem;

        if (servicefilterList) {
          const docnextDueDate = moment(servicefilterList?.toDate ? servicefilterList.toDate() : servicefilterList);
          const selectedDateMoment = moment(this.selectedDate, "YYYY-MM-DD");
          return docnextDueDate.isSame(selectedDateMoment, 'day');
        }

        return false;
      });

      console.log("Filtered Documents:", this.filteredServices);
      return this.filteredServices;
    }


    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      this.filteredServices = this.filteredServices.filter(
        document => this.selectedVehicle.includes(document.vehicleId)
      );
    }


    // filter by document title
    if (this.selectedDocumentTitle && this.selectedDocumentTitle.length > 0) {
      this.filteredServices = this.filteredServices.filter(x => this.selectedDocumentTitle.includes(x.title));
    }

    // filter by document type
    if (this.selectedTypes && this.selectedTypes.length > 0) {
      this.filteredServices = this.filteredServices.filter(x => this.selectedTypes.includes(x.type));
    }

    // filter by document type
    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      this.filteredServices = this.filteredServices.filter
        (x => this.selectedStatuses.includes(this.checkStatusOfDocument(x.nextRenewal)));
    }

    // filter by search bar
    if (this.searchValue) {
      this.filteredServices = this.filteredServices.filter(x =>
        x.title.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.type.toLowerCase().includes(this.searchValue.toLowerCase()) ||
        x.vehicleNumberPlate.toLowerCase().includes(this.searchValue.toLowerCase())
      );
    }

    if (this.selectedDateRange) {
      // console.log("this.filteredServices on if condition", this.filteredServices);
      const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
      const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
      this.filteredServices = this.filteredServices?.filter(x => {
        return moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrAfter(startDateFilter) && moment(x.nextRenewal?.toDate(), "DD/MM/YYYY").isSameOrBefore(endDateFilter);
      });
    }

    // return this.filteredServices.filter(doc =>
    //   moment(date).isSame(moment.unix((doc.nextRenewal as any).seconds), 'day')
    // );

    const targetDate = moment(date).startOf('day');
    // console.log("this.filteredServices", this.filteredServices);

    // Apply the filter logic to filteredServices
    return this.allServiceScheduleData.filter(doc => {
      // Extract nextRenewal and lastRenewal as Date objects
      const nextRenewalDate = doc.nextRenewal ? new Date((doc.nextRenewal as any).seconds * 1000) : null;
      const lastRenewalDate = doc.lastRenewed ? new Date((doc.lastRenewed as any).seconds * 1000) : null;

      // Log the extracted dates for debugging
      // if (nextRenewalDate) {
      //   // console.log('nextRenewalDate:', nextRenewalDate.toISOString().split('T')[0]); // Format as YYYY-MM-DD
      // } else {
      //   // console.log('nextRenewalDate is null or undefined');
      // }

      // if (lastRenewalDate) {
      //   // console.log('lastRenewalDate:', lastRenewalDate.toISOString().split('T')[0]); // Format as YYYY-MM-DD
      // } else {
      //   // console.log('lastRenewalDate is null or undefined');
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
  //     // console.log("docStatus", docStatus);
  //     status[docStatus] = status[docStatus] ? [...status[docStatus], doc] : [doc]
  //     // console.log("status", status);
  //   })
  //   events[day] = status;
  //   start.add(1, 'day');
  // }
  // Convert document data to Event
  getEventsFromDocuments(docs: any) {
    // console.log("getEventsFromDocuments docs data", docs);

    const start = moment(this.dateRange.start)
    const end = moment(this.dateRange.end);
    const events: any = {}

    let groupedDocuments: any[] = [];
    const documentEvents: EventInput[] = [];

    // console.log("after checkStatusOfDocument", docs);

    docs.forEach((doc: any) => {
      let { serviceDate } = doc;
      if (serviceDate) {
        if (serviceDate instanceof Timestamp) {
          serviceDate = moment(serviceDate.toDate()).format('YYYY-MM-DD');
        } else if (serviceDate) {
          serviceDate = moment(new Date(serviceDate)).format('YYYY-MM-DD');
        }
      }
      else {
        let { nextDueDate, lastPerformedDate } = doc?.selectedItems?.[0];

        // Format nextRenewal if it's a Timestamp
        if (nextDueDate instanceof Timestamp) {
          nextDueDate = moment(nextDueDate.toDate()).format('YYYY-MM-DD');
        } else if (nextDueDate) {
          nextDueDate = moment(new Date(nextDueDate)).format('YYYY-MM-DD');
        }

        // Format lastRenewed if it's a Timestamp
        if (lastPerformedDate instanceof Timestamp) {
          lastPerformedDate = moment(lastPerformedDate.toDate()).format('YYYY-MM-DD');
        } else if (lastPerformedDate) {
          lastPerformedDate = moment(new Date(lastPerformedDate)).format('YYYY-MM-DD');
        }
      }
    });

    // console.log("groupedDocuments before function call", docs);


    // const groupTroupInfo = this.groupDocumentsByStatusAndDate(groupedDocuments);
    const groupTroupInfo = this.groupDocumentsByStatusAndDate(docs);
    console.log("groupTroupInfo", groupTroupInfo);

    for (const date in groupTroupInfo) {

      const statusGroups = groupTroupInfo[date];
      for (const status in statusGroups) {
        if (Object.prototype.hasOwnProperty.call(statusGroups, status)) {
          let docStatus = status;
          let docsArray = statusGroups[status];
          // // console.log("docsArray statusGroups[status]", docsArray);
          if (docStatus != undefined || docStatus != "Active") {
            let titles = new Set<string>();
            let vehicles = new Set<string>();

            if (docsArray) {
              docsArray.forEach((x: any) => {
                let foundItem = this.mainListData.find((item: { id: string }) =>
                  item?.id === x?.itemName || x?.selectedItems?.[0]?.itemName
                );

                let title: any = foundItem?.itemName || foundItem?.templateName || foundItem?.categoryName;
                console.log("title", title);
                titles.add(title);

                if (x?.vehicleId || x?.selectedVehicle) {
                  const vehicle = this.allVehicles.find(vehicle => vehicle.id === x?.vehicleId || vehicle.id === x?.selectedVehicle);
                  if (vehicle) {
                    vehicles.add(`${vehicle.numberPlate}`);
                  } else {
                    vehicles.add(x?.selectedVehicle);
                  }
                } else {
                  vehicles.add(x?.selectedVehicle);
                }
              });
            }

            console.log("docsArray", docsArray)

            // docsArray?.[0]?.selectedItems?.forEach((x: any) => {
            //   let title: any = this.mainListData.find((item: { id: string }) => item.id === x?.itemName)?.itemName;
            //   console.log("title", title)
            //   console.log("title", title)
            //   titles.add(title);

            //   if (docsArray?.[0]?.selectedVehicle) {
            //     const vehicle = this.allVehicles.find(vehicle => vehicle.id === docsArray?.[0]?.selectedVehicle);
            //     if (vehicle) {
            //       vehicles.add(`${vehicle.numberPlate}`);
            //       // vehicles.add(`${vehicle.numberPlate} ${vehicle.makeListId}-${vehicle.modelListId}`);
            //     } else {
            //       vehicles.add(docsArray?.[0]?.selectedVehicle);
            //     }
            //   } else {
            //     vehicles.add(x.selectedVehicle);
            //   }
            // });

            const normalizedStatus = docStatus?.trim()?.toUpperCase()
            // console.log("normalizedStatus 779", normalizedStatus);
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

            // console.log("documentEvent", documentEvent);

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








  //   getEventsFromDocuments(docs: any[]) {
  //     // console.log("getEventsFromDocuments docs", docs);
  //     // console.log("this.dateRange", this.dateRange);

  //     const start = moment(this.dateRange.start);
  //     const end = moment(this.dateRange.end);

  //     const events: any = {};

  //     // console.log("start", start);
  //     // console.log("end", end);

  //     while (start.isSameOrBefore(end)) {
  //         const day = start.format('YYYY-MM-DD');
  //         const status: any = {};

  //         docs.forEach(doc => {
  //             // Convert renewal dates if they are Timestamps
  //             const lastRenewal = doc.lastRenewal instanceof Timestamp ? doc.lastRenewal.toDate() : new Date(doc.lastRenewal);
  //             const nextRenewal = doc.nextRenewal instanceof Timestamp ? doc.nextRenewal.toDate() : new Date(doc.nextRenewal);

  //             // Check the status of the document
  //             const docStatus = this.checkStatusOfDocument(nextRenewal, lastRenewal);
  //             // console.log("docStatus", docStatus);

  //             status[docStatus] = status[docStatus] ? [...status[docStatus], doc] : [doc];
  //             // console.log("status", status);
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

  //     // console.log(groupedDocuments, 'groupedDocuments');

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

  //     // console.log(groupTroupInfo, 'groupTroupInfo', documentEvents, 'documentEvents');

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
  //     // console.log("lastRenewal",lastRenewal);
  //     // console.log("nextRenewal",nextRenewal);
  //     // console.log("status",status);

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

      if (doc?.serviceDate) {
        const { serviceDate } = doc;
        let serviceDates: string = '';

        if (serviceDate) {
          serviceDates = moment(serviceDate.toDate()).format("YYYY-MM-DD");
        }

        const groupKey = serviceDates;
        if (serviceDates) {
          if (!groupedDocuments[groupKey]) {
            groupedDocuments[groupKey] = {};
          }

          if (!groupedDocuments[groupKey][doc.status]) {
            groupedDocuments[groupKey][doc.status] = [];
          }

          groupedDocuments[groupKey][doc.status].push(doc);
        }
      }

      // else {
      //   const { nextDueDate } = doc?.selectedItems[0];

      //   let nextDueDates: string = '';

      //   if (nextDueDate) {
      //     nextDueDates = moment(nextDueDate.toDate()).format("YYYY-MM-DD");
      //   }

      //   // console.log("Formatted nextDueDates:", nextDueDates);
      //   // console.log("nextDueDate", nextDueDate)

      //   const groupKey = nextDueDates;
      //   if (nextDueDates) {
      //     if (!groupedDocuments[groupKey]) {
      //       groupedDocuments[groupKey] = {};
      //     }

      //     if (!groupedDocuments[groupKey][doc.status]) {
      //       groupedDocuments[groupKey][doc.status] = [];
      //     }

      //     groupedDocuments[groupKey][doc.status].push(doc);
      //   }
      // }
      else {

        let nextDueDate = doc?.selectedItems?.[0]?.nextDueDate;

        // if service entry
        if (!nextDueDate && doc?.serviceDate) {
          nextDueDate = doc.serviceDate;
        }

        let nextDueDates = '';

        if (nextDueDate) {
          nextDueDates = moment(
            nextDueDate instanceof Timestamp
              ? nextDueDate.toDate()
              : nextDueDate
          ).format("YYYY-MM-DD");
        }

        const groupKey = nextDueDates;

        if (groupKey) {

          if (!groupedDocuments[groupKey]) {
            groupedDocuments[groupKey] = {};
          }

          if (!groupedDocuments[groupKey][doc.status]) {
            groupedDocuments[groupKey][doc.status] = [];
          }

          groupedDocuments[groupKey][doc.status].push(doc);
        }
      }
    });

    return groupedDocuments;
  }



  groupDocumentsByStatus(docs: any) {
    // console.log("groupDocumentsByStatus 1285", docs);

    // const currentDate = moment().startOf('day'); // Current date at the start of the day
    const currentDate = new Date(); // Current date at the start of the day
    docs.forEach((doc: any) => {
      if (doc?.serviceDate) {
        doc.status = 'COMPLETED';
      }
      else {
        const { nextDueDate, lastPerformedDate } = doc?.selectedItems?.[0];
        // console.log("selectedItems", doc?.selectedItems);
        // console.log("selectedItems?[0]", doc?.selectedItems[0]);
        if (nextDueDate && typeof nextDueDate === 'string') {
          const nextDueDateMoment = moment(nextDueDate, "YYYY/MM/DD");
          if (nextDueDateMoment) {
            doc.nextDueDate = Timestamp.fromDate(nextDueDateMoment.toDate());
          } else {
            console.warn("Invalid receiptDate format for doc:", doc);
          }
        }

        if (lastPerformedDate && typeof lastPerformedDate === 'string') {
          const lastPerformedDateMoment = moment(lastPerformedDate, "YYYY/MM/DD");
          if (lastPerformedDateMoment) {
            doc.lastPerformedDate = Timestamp.fromDate(lastPerformedDateMoment.toDate());
          } else {
            console.warn("Invalid lastRenewal format for doc:", doc);
          }
        }

        if (nextDueDate && typeof nextDueDate !== 'string') {
          let nextDueDateDate = nextDueDate instanceof Timestamp ? nextDueDate?.toDate() : nextDueDate;
          const nextDueDateDateOnly = new Date(nextDueDateDate.setHours(0, 0, 0, 0));
          const currentDateOnly = new Date(currentDate.setHours(0, 0, 0, 0));

          // console.log("nextDueDateDate", nextDueDateDateOnly);
          // console.log("currentDate", currentDateOnly);
          doc.status = nextDueDateDateOnly >= currentDateOnly ? 'PENDING' : 'EXPIRED';
        }
      }
    });
    // console.log("return docs", docs);

    return docs;
  }





  updateDocumentsByTimestamp(docs: any) {
    // console.log("groupDocumentsByStatus", docs);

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
    // console.log("return docs", docs);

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
      // this.allServiceScheduleData = this.groupDocumentsByStatus(this.allServiceScheduleData)
      // this.dataSource.data = this.allServiceScheduleData.filter((x:any) => this.checkStatusOfDocument(x.nextRenewal,x.receiptDate) == status);
      const currentDate = new Date();
      this.dataSource.data = this?.allServiceScheduleData?.filter((item: any) => {
        console.log("item?.[0]?.nextDueDate", item?.selectedItems?.[0]?.nextDueDate);

        let nextRenewalDate = item?.selectedItems?.[0]?.nextDueDate instanceof Timestamp ? item?.selectedItems?.[0]?.nextDueDate?.toDate() : item?.selectedItems?.[0]?.nextDueDate;
        const nextRenewalDateOnly = nextRenewalDate ? new Date(nextRenewalDate?.setHours(0, 0, 0, 0)) : null;
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return nextRenewalDateOnly && nextRenewalDateOnly < currentDateOnly;
      });
      this.updateDisplayedColumns(this.dataSource.data)

      console.log("Filtered Data:", this.dataSource.data);
      this.dataSource._updatePaginator(this.dataSource.data.length);
    }
    else {
      // this.allServiceScheduleData = this.groupDocumentsByStatus(this.allServiceScheduleData)
      // this.dataSource.data = this.allServiceScheduleData.filter((x:any) => this.checkStatusOfDocument(x.nextRenewal,x.receiptDate) == status);
      const currentDate = new Date();
      const futureDate = new Date();
      futureDate.setDate(currentDate.getDate() + 90); // Add 90 days to current date

      // Filter the data
      this.dataSource.data = this.allServiceScheduleData?.filter((item: any) => {
        let nextRenewalDate = item?.selectedItems?.[0]?.nextDueDate instanceof Timestamp ? item?.selectedItems?.[0]?.nextDueDate?.toDate() : item?.selectedItems?.[0]?.nextDueDate;
        const nextRenewalDateOnly = nextRenewalDate ? new Date(nextRenewalDate?.setHours(0, 0, 0, 0)) : null;
        const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
        return nextRenewalDateOnly && nextRenewalDateOnly >= currentDateOnly && nextRenewalDate <= futureDate;
      });
      this.updateDisplayedColumns(this.dataSource.data)

      console.log("Filtered Data:", this.dataSource.data);
      this.dataSource._updatePaginator(this.dataSource.data.length);
    }
  }

  // Filter Calendar
  filterCalendar() {
    this.filteredServices = [];
    this.allServiceScheduleData = this.groupDocumentsByStatus(this.allServiceScheduleData)
    console.log("call function inside filterCalendar 1478", this.allServiceScheduleData);

    this.filteredServices = this.allServiceScheduleData;

    // filter by vehicle
    if (this.selectedVehicle && this.selectedVehicle.length > 0) {
      console.log("this.selectedVehicle && this.selectedVehicle.length > 0", this.selectedVehicle);
      this.filteredServices = this.filteredServices.filter(
        document => this.selectedVehicle.includes(document.selectedVehicle)
      );
    }

    // filter by document title
    if (this.selectedDocumentTitle && this.selectedDocumentTitle.length > 0) {
      console.log("this.selectedDocumentTitle && this.selectedDocumentTitle.length > 0", this.selectedDocumentTitle);
      this.filteredServices = this.filteredServices.filter(x => this.selectedDocumentTitle.includes(x.itemName ?? x?.selectedItems?.[0]?.itemName));
    }

    // // filter by document type
    // if (this.selectedTypes && this.selectedTypes.length > 0) {
    //   // console.log("this.selectedTypes && this.selectedTypes.length > 0");
    //   this.filteredServices = this.filteredServices.filter(x => this.selectedTypes.includes(x.type));
    //   // console.log("filteredServices", this.filteredServices);
    // }

    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      // console.log("this.selectedStatuses && this.selectedStatuses.length > 0");
      // this.filteredServices = this.groupDocumentsByStatus(this.filteredServices)
      console.log("this.selectedStatuses", this.selectedStatuses);
      // console.log("this.filteredServices", this.filteredServices);
      this.filteredServices = this.filteredServices.filter(x => this.selectedStatuses.includes(x.status));
    }

    // if (this.searchValue) {
    //   // console.log("this,searchValue", this.searchValue);
    //   // console.log("this.filteredServices", this.filteredServices);
    //   this.filteredServices = this.filteredServices.filter(x =>
    //     x.title.toLowerCase().includes(this.searchValue.toLowerCase()) ||
    //     x.type.toLowerCase().includes(this.searchValue.toLowerCase()) ||
    //     x.status.toLowerCase().includes(this.searchValue.toLowerCase()) ||
    //     x.vehicleNumberPlate.toLowerCase().includes(this.searchValue.toLowerCase())
    //   );
    // }

    // //  filter by date range
    // if (this.selectedDateRange && !this.selectedStatuses) {
    //   this.filteredServices = this.updateDocumentsByTimestamp(this.filteredServices)
    //   const startDateFilter = moment(this.selectedDateRange.startDate, "DD/MM/YYYY").startOf('day');
    //   const endDateFilter = moment(this.selectedDateRange.endDate, "DD/MM/YYYY").endOf('day');
    //   // console.log("this.selectedDateRange", this.selectedDateRange);
    //   // console.log("this.filteredServices on select Date Range", this.filteredServices);

    //   // Filter documents based on both nextRenewal and lastRenewal dates
    //   this.filteredServices = this.filteredServices.filter(x => {
    //     const nextRenewalDate = moment(x.nextRenewal?.toDate(), "DD/MM/YYYY");
    //     const lastRenewalDate = moment(x.lastRenewal?.toDate(), "DD/MM/YYYY");
    //     const receiptDate = moment(x.receiptDate?.toDate(), "DD/MM/YYYY");

    //     // Check if either nextRenewal or lastRenewal date falls within the date range
    //     return (
    //       (nextRenewalDate.isSameOrAfter(startDateFilter) && nextRenewalDate.isSameOrBefore(endDateFilter)) ||
    //       (lastRenewalDate.isSameOrAfter(startDateFilter) && lastRenewalDate.isSameOrBefore(endDateFilter)) ||
    //       (receiptDate.isSameOrAfter(startDateFilter) && receiptDate.isSameOrBefore(endDateFilter))
    //     );
    //   });
    // }

    // this.filteredServices = this.groupDocumentsByStatus(this.filteredServices);
    // console.log("filterDocuments testign", this.filteredServices);

    if (!(this.calendarAPI instanceof Calendar)) return;
    this.calendarAPI.removeAllEvents();

    this.getEventsFromDocuments(this.filteredServices).forEach(event => {
      // console.log("getEventsFromDocuments",event)
      this.calendarAPI?.addEvent(event);
    });

    // const formattedEvents = this.getEventsFromDocuments(this.filteredServices).map(event => ({
    //   ...event,
    //   start: moment(event.start, "DD/MM/YYYY").format("YYYY-MM-DD"),
    //   end: moment(event.end, "DD/MM/YYYY").format("YYYY-MM-DD"),
    // }));

    // formattedEvents.forEach(event => {
    //   // console.log("Formatted Event:", event);
    //   this.calendarAPI?.addEvent(event);
    // });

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
    //   this.mainListData = this.originalData.filter((option: any) => option?.templateName?.toLowerCase()?.includes(value?.toLowerCase()) || option?.itemName?.toLowerCase()?.includes(value?.toLowerCase()) || option?.categoryName?.toLowerCase()?.includes(value?.toLowerCase()));
    // } else {
    //   this.mainListData = this.originalData;
    // }

    if (value) {
      const filteredList = this.originalData.filter((option: any) => option?.templateName?.toLowerCase()?.includes(value?.toLowerCase()) || option?.itemName?.toLowerCase()?.includes(value?.toLowerCase()) || option?.categoryName?.toLowerCase()?.includes(value?.toLowerCase()))
      const selectedDocumentTitle = this.originalData.filter((value: any) =>
        this.selectedDocumentTitle.includes(value.id)
      );

      this.mainListData = [
        ...new Map([...selectedDocumentTitle, ...filteredList].map(v => [v.id, v])).values()
      ];

    } else {
      this.mainListData = [...this.originalData];
    }
  }

  // Search document type
  findDocumentType(value: string | null) {
    if (value) {
      this.tempDocumentTypes = this.documentTypes.filter(option => option.viewValue.replace(/\s+/g, '').toLowerCase().includes(value.toLowerCase()));
    } else {
      this.tempDocumentTypes = this.documentTypes;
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


  openCreateFormDialog(enterAnimationDuration: string,
    exitAnimationDuration: string, action: string, document?: any, hasAuthortiyToUpdate: any = null
  ): void {
    console.log("document", document);
    let setDocumentData: any = {};
    hasAuthortiyToUpdate = true;
    // setDocumentData = document?.documentData?.selectedItems?.[0] ?? {};
    setDocumentData = document?.selectedItems?.[0] ?? {};

    if (typeof setDocumentData === 'object' && setDocumentData !== null) {

      // setDocumentData['id'] = document?.documentData?.id ?? null;
      setDocumentData['id'] = document?.id ?? null;
    }



    let selectedVehicle = this.allVehicles.find((x: any) => x.id == document?.selectedVehicle || document?.vehicleId)
    const dialogConfig = new MatDialogConfig();
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      // action: action,
      // selectedVehicle: selectedVehicle,
      // vehicleId: document?.selectedVehicle ?? document?.vehicleId,
      // docMasterId: document?.id,
      // documentData: document,
      // hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      // setDocumentData: setDocumentData,
      // id: document.docId,
      action: action,
      selectedVehicle: selectedVehicle,
      docMasterId: document?.docId ?? null,
      hasAuthortiyToUpdate: hasAuthortiyToUpdate,
      type: null,
      id: document.docId,
      scheduleDueDate: document?.selectedItems?.[0]?.nextDueDate ?? null,
    };

    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe((result: any) => {
      setTimeout(() => {
        console.log("result of dialogue box", result);
        if (result) {

          this.selectedDate = '';
          this.calendarOptionsSetup();
          this.dataSource.data = []
        }
        //  else {
        //   this.selectedDate = '';
        //   this.calendarOptionsSetup();
        // }
      }, 1000);
    });
  }

  openViewFormDialog(docId: string): void {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
      setTimeout(() => {
        console.log("result of dialogue box", result);
        if (result) {

          this.selectedDate = '';
          this.calendarOptionsSetup();
          this.dataSource.data = []
        }
        //  else {
        //   this.selectedDate = '';
        //   this.calendarOptionsSetup();
        // }
      }, 1000);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
    };

    const dialogRef = this.dialog.open(
      VehicleServiceEntryFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleServiceEntryFormComponent Dialog result: ${result}`);
    });
  }


  truncateTitle(title: string, maxLength: number = 19) {
    if (Array.isArray(title)) {
      let titleLen = title.join(',');
      return titleLen?.length > maxLength ? titleLen?.substring(0, maxLength) + '...' : titleLen;
    }
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }


  // After View Init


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
