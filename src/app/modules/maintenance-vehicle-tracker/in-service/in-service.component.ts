import { Component, ElementRef, ViewChild } from '@angular/core';
import { Timestamp } from '@angular/fire/firestore';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';

import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { VehicleIn, VehicleOut, VehicleTracker } from 'src/app/shared/interfaces/vehicleTracker';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as XLSX from 'xlsx';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { MaintenanceVehicleTrackerFormComponent } from '../maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import { MaintenanceVehicleTrackerService } from '../maintenance-vehicle-tracker.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-in-service',
  templateUrl: './in-service.component.html',
  styleUrls: ['./in-service.component.scss']
})
export class InServiceComponent {
  searchValue = '';
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  // displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<any>();
  originalData: any[] = [];
  getAccessRole: any
  vehicleList: any = [];
  AvailableVehicles: any = [];
  filteredData = [];
  filters: { [key: string]: string[] } = {};
  columnConfigs: ColumnConfig[] = []

  Employees: any[] = []
  // "Employee1", "Employee2", "Employee3", "Employee4"
  Drivers: any[] = []
  serviceCenters: any[];
  vendorData: any[] = []
  locationData: any[] = []
  vehicleInList: any[] = []
  vehicleOutList: any[] = []

  // defaultEmpColumns: string[] = [];//TODO:declaring the default columns
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  action: string;

  constructor(
    public dialog: MatDialog,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public vehicleTrackerService: MaintenanceVehicleTrackerService,
    public validationService: ValidationService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public locationMasterService: LocationMasterService,


  ) {

    this.columnConfigs = [
      {
        columnDef: 'refId',
        header: 'Ref No#',
        cell: (element: VehicleTracker) => `${element.refId}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      // {
      //   columnDef: 'status',
      //   header: 'Status',
      //   cell: (element: VehicleTracker) => `${element.status}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'selectedVehicle',
        header: 'Vehicle',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.vehicleList.find(
            (x: any) => x.id === element.selectedVehicle
          );
          return matchingVehicle ? matchingVehicle.numberPlate : '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'assignedBy',
        header: 'Sent By',
        // cell: (element: VehicleTracker) => {
        //   const serviceDate: any = element.serviceDate;
        //   if (serviceDate && serviceDate instanceof Timestamp) {
        //     return this.formatDate(serviceDate.toDate());
        //   } else return '-';
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.Employees.find(
            (x: any) => x.id === element.assignedBy
          );
          return matchingVehicle ? matchingVehicle.name : '-';
        },
        // cell: (element: VehicleTracker) => `${element.assignedBy}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'receivedBy',
        header: 'Received By',
        // cell: (element: VehicleTracker) => {
        //   const serviceDate: any = element.serviceDate;
        //   if (serviceDate && serviceDate instanceof Timestamp) {
        //     return this.formatDate(serviceDate.toDate());
        //   } else return '-';
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.Employees.find(
            (x: any) => x.id === element.receivedBy
          );
          return matchingVehicle ? matchingVehicle.name : '-';
        },
        // cell: (element: VehicleTracker) => `${element.assignedBy}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'assignedTo',
        header: 'Sent To',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.serviceCenters.find(
            (x: any) => x.id === element.assignedTo);
          return matchingVehicle ? matchingVehicle.vendorName || matchingVehicle.locationName : '-';
        },
        // cell: (element: VehicleTracker) => `${element.assignedTo}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'contactPersons',
        header: 'Contact Person',
        // cell: (element: VehicleTracker) => {
        //   const serviceDate: any = element.serviceDate;
        //   if (serviceDate && serviceDate instanceof Timestamp) {
        //     return this.formatDate(serviceDate.toDate());
        //   } else return '-';
        // },
        cell: (element: VehicleTracker) => element.contactPersons || '-',
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'sentOdometerReading',
        header: 'Sent Odometer Reading',
        cell: (element: VehicleTracker) => {
          return element.sentOdometerReading ? `${element.sentOdometerReading} km` : '-'
        },
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'reuturnOdometerReading',
        header: 'Return Odometer Reading',
        cell: (element: VehicleTracker) => {
          return element.reuturnOdometerReading ? `${element.reuturnOdometerReading} km` : '-'
        },
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'sentDriverId',
        header: 'Sent Driver',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.Drivers.find(
            (x: any) => x.id === element.sentDriverId);
          return matchingVehicle ? matchingVehicle.name : '-';
        },
        // cell: (element: VehicleTracker) => `${element.driverId}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'returnDriverId',
        header: 'Return Driver',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.Drivers.find(
            (x: any) => x.id === element.returnDriverId);
          return matchingVehicle ? matchingVehicle.name : '-';
        },
        // cell: (element: VehicleTracker) => `${element.driverId}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'returnDateTime',
        header: 'Vehicle Return Date & Time',
        // cell: (element: VehicleTracker) => {
        //   const serviceDate: any = element.returnDateTime;
        //   if (serviceDate && serviceDate instanceof Timestamp) {
        //     const date = serviceDate.toDate(); // Convert to Date object

        //     const options: Intl.DateTimeFormatOptions = {
        //       // weekday: 'long',
        //       year: 'numeric',
        //       month: 'numeric',
        //       day: 'numeric',
        //       hour: 'numeric',
        //       minute: 'numeric',
        //       // timeZoneName: 'short' // Optional, remove if not needed
        //     };
        //     const formattedDate = date.toLocaleString('en-US', options);// Assuming formatDate method formats the date correctly

        //     // Ensure dropOffTime is a valid number
        //     const returnDateTime = element.returnDateTime ? element.returnDateTime : 0;

        //     // Return the formatted string with both date and time
        //     return `${formattedDate}`;
        //   } else return '-';
        cell: (element: VehicleTracker) => {

          if (element.returnDate && element.returnDate instanceof Timestamp) {

            // return `${this.formatDate(element.returnDate.toDate())} ${this.formatTime(element.sentTime)}`;
            return `${this.formatDate(element.returnDate.toDate())} ${element.returnTime}`;
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.dropOffDate}`,
        sortable: true,
        filterable: true,
        width: '180px',
      },
      {
        columnDef: 'sentDateTime',
        header: 'Vehicle Out Date & Time',
        // cell: (element: VehicleTracker) => {
        //   const serviceDate: any = element.sentDateTime;
        //   if (serviceDate && serviceDate instanceof Timestamp) {
        //     const date = serviceDate.toDate(); // Convert to Date object

        //     const options: Intl.DateTimeFormatOptions = {
        //       // weekday: 'long',
        //       year: 'numeric',
        //       month: 'numeric',
        //       day: 'numeric',
        //       hour: 'numeric',
        //       minute: 'numeric',
        //       // timeZoneName: 'short' // Optional, remove if not needed
        //     };
        //     const formattedDate = date.toLocaleString('en-US', options);// Assuming formatDate method formats the date correctly

        //     // Ensure dropOffTime is a valid number
        //     const sentDateTime = element.sentDateTime ? element.sentDateTime : 0;

        //     // Return the formatted string with both date and time
        //     return `${formattedDate}`;
        //   } else return '-';
        cell: (element: VehicleTracker) => {

          if (element.sentDate && element.sentDate instanceof Timestamp) {

            // return `${this.formatDate(element.returnDate.toDate())} ${this.formatTime(element.sentTime)}`;
            return `${this.formatDate(element.sentDate.toDate())} ${element.sentTime}`;
          } else return '-';
          // },
        },
        // cell: (element: VehicleTracker) => `${element.dropOffDate}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },

      // {
      //   columnDef: 'dropOffDate',
      //   header: 'Vehicle out date & time',
      //   cell: (element: VehicleTracker) => {
      //     const serviceDate: any = element.dropOffDate;
      //     if (serviceDate && serviceDate instanceof Timestamp) {
      //       const date = serviceDate.toDate(); // Convert to Date object
      //       const formattedDate = this.formatDate(date); // Assuming formatDate method formats the date correctly

      //       // Ensure dropOffTime is a valid number
      //       const dropOffTime = element.dropOffTime ? element.dropOffTime : 0;

      //       // Return the formatted string with both date and time
      //       return `${formattedDate},${dropOffTime}`;
      //     } else return '-';
      //   },
      //   // cell: (element: VehicleTracker) => `${element.dropOffDate}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'dropOffTime',
      //   header: 'Vehicle sent time',
      //   cell: (element: VehicleTracker) => `${element.dropOffTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'expReturnDate',
        header: 'Expected Return Date',
        cell: (element: VehicleTracker) => {
          const serviceDate: any = element.expReturnDate;
          if (serviceDate && serviceDate instanceof Timestamp) {
            return this.formatDate(serviceDate.toDate());
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.returnDate}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'workStatus',
        header: 'Work Status',
        cell: (element: VehicleTracker) => {
          const serviceDate: any = element.workStatus;
          if (serviceDate && serviceDate instanceof Timestamp) {
            return this.formatDate(serviceDate.toDate());
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.returnDate}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      // {
      //   columnDef: 'returnTime',
      //   header: 'Vehicle return time',
      //   cell: (element: VehicleTracker) => `${element.expReturnTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'reason',
        header: 'Reason',
        cell: (element: VehicleTracker) => element.reason ? `${element.reason}` : '-',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: VehicleTracker) => element.remarks ? `${element.remarks}` : '-',
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];

  }

  displayedColumns: string[] = [
    'refId',
    'selectedVehicle',
    'assignedBy',
    'receivedBy',
    'sentDateTime',
    'returnDateTime',
    'reason',
    'action',
  ];
  defaultEmpColumns: string[] = [
    'refId',
    'selectedVehicle',
    'assignedBy',
    'receivedBy',
    'sentDateTime',
    'returnDateTime',
    'reason',
    'action',
  ];

  loadCombinedData() {
    // Fetch vehicleIn data first
    this.vehicleTrackerService.getAllVehicleIn().subscribe(vehicleInData => {
      console.log("Vehicle In Data:", vehicleInData);
      const vehicleIn = this.mapTyreRetreadingData(vehicleInData, 'in')

      // Fetch vehicleOut data after receiving vehicleIn data
      this.vehicleTrackerService.getAllVehicleOut().subscribe(vehicleOutData => {
        console.log("Vehicle Out Data:", vehicleOutData);
        const vehicleOut = this.mapTyreRetreadingData(vehicleOutData, 'out')

        // Combine the two datasets
        const combinedData = [...vehicleIn, ...vehicleOut];
        combinedData.forEach((item: any) => {
          let baseDate: Date | null = null;
          let timeString: string | null = null;

          // If sentDate/sentTime exist → use them, else use returnDate/returnTime
          if (item?.sentDate) {
            baseDate = item.sentDate instanceof Timestamp ? item.sentDate.toDate() : new Date(item.sentDate);
            timeString = item.sentTime;
          } else if (item?.returnDate) {
            baseDate = item.returnDate instanceof Timestamp ? item.returnDate.toDate() : new Date(item.returnDate);
            timeString = item.returnTime;
          }

          if (baseDate && timeString) {
            // Convert 12-hour time string to hours/minutes
            const [time, modifier] = timeString.split(" ");
            let [hours, minutes] = time.split(":").map(Number);

            if (modifier === "PM" && hours < 12) hours += 12;
            if (modifier === "AM" && hours === 12) hours = 0;

            // Create new date with same date but updated time
            const combinedDate = new Date(baseDate);
            combinedDate.setHours(hours);
            combinedDate.setMinutes(minutes);
            combinedDate.setSeconds(0);
            combinedDate.setMilliseconds(0);

            item["date"] = combinedDate;
          } else {
            item["date"] = null;
          }
        });


        combinedData.sort((a: any, b: any) => {
          const dateA = a.date ? new Date(a.date).getTime() : 0;
          const dateB = b.date ? new Date(b.date).getTime() : 0;
          return dateB - dateA; // Descending (latest first)
        });

        // Update the table data source
        this.dataSource.data = combinedData;
        this.originalData = combinedData;
        console.log("Combined Data:", this.dataSource.data);

        // Assign paginator and sort after data is loaded
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
      });
    });
  }

  private mapTyreRetreadingData(data: any[], flag: string): any[] {
    return data.map(item => ({
      ...item,
      // tyre: this.tyreEntry?.find((x: any) => x.id === item.tyreId)?.tyreId || null,
      // employeeName: this.EmpData?.find((x) => x.id === item.sentBy)?.name || null,
      // vendorName: this.vendors?.find((x) => x.id === item.retreadvendorId)?.vendorName || null,
      flag
    }));
  }


  ngOnInit() {
    this.getAccessRoles()
    this.displayedColumns = this.defaultEmpColumns.slice()
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.loadCombinedData();

    console.log("this.dataSource.data123", this.dataSource.data);
    // console.log();


    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleList = data
    });


    // this.AvailableVehicles=this.vehicleList.filter((item)=>)

    this.empMasterService.getAllEmployeeMaster('employee').subscribe(data => {
      this.Employees = data;
      console.log("employees", data);
    });

    this.empMasterService.getAllEmployeeMaster('driver').subscribe(data => {
      this.Drivers = data;
      console.log("drivers", data);
    });

    this.vendorMasterService.getAllVendorMaster('', 'serviceCenter').subscribe(vendors => {
      this.vendorData = vendors;
      console.log("vendors", this.vendorData);
    });

    this.locationMasterService.getAllLocationMaster('Garage').subscribe(locations => {
      this.locationData = locations
      console.log("locations", this.locationData);
      // this.serviceCenters=this.vendorData.concat(this.locationData)
      this.serviceCenters = [...this.vendorData, ...this.locationData]
      console.log("serviceCenters", this.serviceCenters);
    })

  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Maintenance',
          'Vehicle tracker',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultEmpColumns.slice();
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
          return
        }
        )
      );
      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
    }
  }

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );
    this.activeFilters = activeFilters;
    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];
      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;
        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'MaintenanceVehicleTracker.xlsx');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        const cellValue = row && row[column] != null ? row[column].toString() : '';
        dataRow.push(cellValue);
      });
      body.push(dataRow);
    });

    return body;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  exportAsPDF() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    const json = XLSX.utils.sheet_to_json(ws);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docDefinition: any = {
      pageSize: 'A4',
      content: [
        { text: 'Maintenance Vehicle Tracker', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Maintenance Vehicle Tracker' + '.pdf');
  }

  OpenVehicleIn(enterAnimationDuration: string,
    exitAnimationDuration: string,
    element: any
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      selectedIndex: 0,
      type: 'vehicleIn',
      canDelete: this.getAccessRole.canDelete,
      element
    };
    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
    });
  }

  OpenActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    Page: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'ListPage',
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  async deleteRecord(element: any) {
    //show confirmation dialog
    console.log("element", element);
    let collectionName: any;
    if (element?.flag == 'in') {
      collectionName = 'vehicleInTracker'
    } else {
      collectionName = 'vehicleOutTracker'
    }
    let isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(element?.odometerReading, element?.selectedVehicle));
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        if (element?.flag == 'in') {
          console.log("isOdometerMatch", isOdometerMatch);
          this.vehicleTrackerService.deleteVehicleIn(
            element,isOdometerMatch
          ).then(async (success) => {
            if (success) {
              let updateData = { 'vehicleStatus': 'In-service' };
              await this.validationService.updateSpecificKeyDocumentOfVehicle('vehicleMaster', element?.selectedVehicle, updateData)
              await this.vehicleTrackerService.changeVehicleInRef(element.vehicleOutId)
            }
          });
        }
        else {
          this.vehicleTrackerService.deleteVehicleOut(element,isOdometerMatch);
        }
      }
    });
  }
  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    flag: string
  ): void {
    console.log("docId", docId);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      type: "vehicleOut",
      // selectedIndex: 1,
      selectedIndex: flag === 'in' ? 0 : 1,
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`MaintenanceVehicleTrackerForm Dialog result: ${result}`);
    });
  }
  openViewFormDialog(docId: string, flag: string): void {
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
      // selectedIndex: 1
      selectedIndex: flag === 'in' ? 0 : 1,
    };
    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
    });
  }
  getBgColor(value: string): string {
    if (value === "In-service") {
      return 'text-soft-danger';
    } else if (value === "Idle") {
      return 'text-soft-primary';
    } else {
      return 'text-soft-success';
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
    this.applyFilters();
  }
  truncateTitle2(element: any, b: any) { }
  truncateTitle(element: any) { }
  getNameById(element: any, b: any) { }
  getNameByIdImg(element: any) { }
  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log("filterValue", value);

      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }
      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }
  drop(element: any) { }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open employee master form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      selectedIndex: 1,
      type: 'vehicleOut',
      canDelete: this.getAccessRole.canDelete,
    };
    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
    });
  }

  chekFirstDocumentOfVehicle(selectedVehicle: string, date: any): boolean {
    if (!this.originalData || this.originalData.length === 0) {
      return false;
    }
    // console.log('this.originalData',this.originalData);

    const filterVehicleData = this.originalData
      .filter((x: any) => x.selectedVehicle === selectedVehicle)
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // console.log('filterVehicleData',filterVehicleData);
    return filterVehicleData.length > 0 && new Date(filterVehicleData[0].date).getTime() === new Date(date).getTime();
  }
}
