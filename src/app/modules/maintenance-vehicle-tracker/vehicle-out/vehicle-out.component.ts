import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as XLSX from 'xlsx';
import { VehicleOutFormComponent } from './vehicle-out-form/vehicle-out-form.component';
import { MaintenanceVehicleTrackerFormComponent } from '../maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';

import { MaintenanceVehicleTrackerService } from '../maintenance-vehicle-tracker.service';
import { VehicleTracker, VehicleOut } from 'src/app/shared/interfaces/vehicleTracker';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { Timestamp } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-vehicle-out',
  templateUrl: './vehicle-out.component.html',
  styleUrls: ['./vehicle-out.component.scss']
})
export class VehicleOutComponent {
  searchValue = '';
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  // displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<VehicleTracker>(); //TODO:creating the interface suitable for this page
  originalData: VehicleTracker[] = [];
  getAccessRole: any
  vehicleList: any = [];
  AvailableVehicles: any = [];
  filteredData = [];
  filters: { [key: string]: string[] } = {};
  columnConfigs: ColumnConfig[] = [] //TODO:creating the columnconf

  Employees: any[] = []
  // "Employee1", "Employee2", "Employee3", "Employee4"
  Drivers: any[] = []
  serviceCenters: any[];
  vendorData: any[] = []
  locationData: any[] = []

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
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public locationMasterService: LocationMasterService,
    public validationService:ValidationService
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
          const matchingVehicle = this.vehicleList?.find(
            (x: any) => x.id === element?.selectedVehicle
          );
          return matchingVehicle ? matchingVehicle.numberPlate : '';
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
          const matchingVehicle = this.Employees?.find(
            (x: any) => x.id === element.assignedBy
          );
          return matchingVehicle ? matchingVehicle.name : '';
        },
        // cell: (element: VehicleTracker) => `${element.assignedBy}`,
        sortable: true,
        filterable: true,
        width: '130px',
      },
      {
        columnDef: 'assignedTo',
        header: 'Sent To',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.serviceCenters?.find(
            (x: any) => x.id === element.assignedTo);
          return matchingVehicle ? matchingVehicle.vendorName || matchingVehicle.locationName : '';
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
        cell: (element: VehicleTracker) => element.contactPersons,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading',
        cell: (element: VehicleOut) => `${element.odometerReading} km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'driverId',
        header: 'Driver',
        cell: (element: VehicleOut) => {
          const matchingVehicle = this.Drivers?.find(
            (x: any) => x.id === element.sentDriverId);
          return matchingVehicle ? matchingVehicle.name : '';
        },
        // cell: (element: VehicleTracker) => `${element.driverId}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'sentDateTime',
        header: 'Vehicle Out Date & Time',
        // cell: (element: VehicleOut) => {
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
        // },
        cell: (element: VehicleOut) => {

          if (element.sentDate && element.sentDate instanceof Timestamp) {

            // return `${this.formatDate(element.sentDate.toDate())} ${this.formatTime(element.sentTime)}`;
            return `${this.formatDate(element.sentDate.toDate())} ${element.sentTime}`;
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.dropOffDate}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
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
        header: 'Expected Return date',
        cell: (element: VehicleOut) => {
          const serviceDate: any = element.expReturnDate;
          if (serviceDate && serviceDate instanceof Timestamp) {
            return this.formatDate(serviceDate.toDate());
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.returnDate}`,
        sortable: true,
        filterable: true,
        width: '200px',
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
        cell: (element: VehicleOut) => `${element.reason}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'remarks',
        header: 'Remarks',
        cell: (element: VehicleOut) => `${element.remarks}`,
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
    'assignedTo',
    'sentDateTime',
    'odometerReading',
    'reason',
    'action',
  ];
  defaultEmpColumns: string[] = [
    'refId',
    'selectedVehicle',
    'assignedBy',
    'assignedTo',
    'sentDateTime',
    'odometerReading',
    'reason',
    'action',
  ];

  ngOnInit() {
    this.getAccessRoles()
    this.displayedColumns = this.defaultEmpColumns.slice()
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.vehicleTrackerService
      .getAllVehicleOut("null")
      .subscribe(data => {
        let allData = data.sort((a: any, b: any) => {
          const dateA = a.sentDate instanceof Timestamp ? a.sentDate?.toDate() : a.sentDate;
          const dateB = b.sentDate instanceof Timestamp ? b.sentDate?.toDate() : b.sentDate;
          return dateB - dateA;
        })
        console.log("allData out form reports", allData);
        this.originalData = allData as VehicleTracker[];
        this.dataSource.data = allData as VehicleTracker[];
        console.log("this.dataSource.data", this.dataSource.data);

        this.applyFilters();


      })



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

  formatTime(time: any) {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minute.toString().padStart(2, "0")} ${period}`;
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
        })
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
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.vehicleTrackerService.deleteVehicleOut(
          element,isOdometerMatch
        );
      }
    });
  }
  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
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
      selectedIndex: 1,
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
      selectedIndex: 1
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
    exitAnimationDuration: string,
    type: string,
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
    if (type == 'out') {
      dialogConfig.data = {
        action: 'create',
        selectedIndex: 1,
        type: 'vehicleOut',
        canDelete: this.getAccessRole.canDelete,
      };
    } else {
      dialogConfig.data = {
        action: 'create',
        selectedIndex: 0,
        type: 'vehicleIn',
        canDelete: this.getAccessRole.canDelete,
      };
    }

    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
    });
  }
}
