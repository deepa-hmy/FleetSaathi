import { Component, ElementRef, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { MaintenanceVehicleTrackerFormComponent } from '../maintenance-vehicle-tracker-form/maintenance-vehicle-tracker-form.component';
import * as XLSX from 'xlsx';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { VehicleIn, VehicleTracker } from 'src/app/shared/interfaces/vehicleTracker';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { MaintenanceVehicleTrackerService } from '../maintenance-vehicle-tracker.service';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';

import { Timestamp } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-vehicle-in',
  templateUrl: './vehicle-in.component.html',
  styleUrls: ['./vehicle-in.component.scss']
})
export class VehicleInComponent {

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


  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  displayedColumns: string[] = [
    'refId',
    'selectedVehicle',
    'receivedBy',
    'returnDateTime',
    // 'returnTime',
    "odometerReading",
    'returnDriverId',
    'workStatus',
    'action',
  ];
  // defaultEmpColumns: string[] = [
  defaultDriverColumns: string[] = [
    'refId',
    'selectedVehicle',
    'receivedBy',
    'returnDateTime',
    // 'status',
    'odometerReading',
    'returnDriverId',
    'workStatus',
    'action',
  ];

  constructor(
    public dialog: MatDialog,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public vehicleTrackerService: MaintenanceVehicleTrackerService,
    public vehicleMasterService: VehicleRegisterService,
    public empMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    private backendService: BackendService,
    // public maintenanceVehicleTrackerService: MaintenanceVehicleTrackerService,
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
          return matchingVehicle ? matchingVehicle.numberPlate : '';
        },
        sortable: true,
        filterable: true,
        width: '100px',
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
          return matchingVehicle ? matchingVehicle.name : '';
        },
        // cell: (element: VehicleTracker) => `${element.receivedBy}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      // {
      //   columnDef: 'assignedTo',
      //   header: 'Assigned To',
      //   cell: (element: VehicleTracker) => {
      //     const matchingVehicle = this.serviceCenters.find(
      //       (x: any) => x.id === element.assignedTo);
      //     return matchingVehicle ? matchingVehicle.vendorName || matchingVehicle.locationName : '';
      //   },
      //   // cell: (element: VehicleTracker) => `${element.assignedTo}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'contactPersons',
      //   header: 'Contact Person',
      //   // cell: (element: VehicleTracker) => {
      //   //   const serviceDate: any = element.serviceDate;
      //   //   if (serviceDate && serviceDate instanceof Timestamp) {
      //   //     return this.formatDate(serviceDate.toDate());
      //   //   } else return '-';
      //   // },
      //   cell: (element: VehicleTracker) => element.contactPersons,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading',
        cell: (element: VehicleTracker) => `${element.odometerReading} km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'workStatus',
        header: 'Work Status',
        cell: (element: VehicleTracker) => `${element.workStatus}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'returnDriverId',
        header: 'Driver',
        cell: (element: VehicleTracker) => {
          const matchingVehicle = this.Drivers.find(
            (x: any) => x.id === element.returnDriverId);
          return matchingVehicle ? matchingVehicle.name : '';
        },
        // cell: (element: VehicleTracker) => `${element.driverId}`,
        sortable: true,
        filterable: true,
        width: '120px',
      },
      {
        columnDef: 'returnDateTime',
        header: 'Vehicle Received Date & Time',
        // cell: (element: VehicleIn) => {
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
        // },
        cell: (element: VehicleIn) => {

          if (element.returnDate && element.returnDate instanceof Timestamp) {

            // return `${this.formatDate(element.returnDate.toDate())} ${this.formatTime(element.sentTime)}`;
            return `${this.formatDate(element.returnDate.toDate())} ${element.returnTime}`;
          } else return '-';
        },
        // cell: (element: VehicleTracker) => `${element.returnDate}`,
        sortable: true,
        filterable: true,
        width: '180px',
      },
      // {
      //   columnDef: 'returnTime',
      //   header: 'Vehicle Received time',
      //   cell: (element: VehicleTracker) => `${element.returnTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'returnDate',
      //   header: 'Vehicle return date',
      //   cell: (element: VehicleTracker) => {
      //     const serviceDate: any = element.returnDate;
      //     if (serviceDate && serviceDate instanceof Timestamp) {
      //       return this.formatDate(serviceDate.toDate());
      //     } else return '-';
      //   },
      //   // cell: (element: VehicleTracker) => `${element.returnDate}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'returnTime',
      //   header: 'Vehicle return time',
      //   cell: (element: VehicleTracker) => `${element.returnTime}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'reason',
      //   header: 'Reason',
      //   cell: (element: VehicleTracker) => `${element.reason}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'remarks',
      //   header: 'Remarks',
      //   cell: (element: VehicleTracker) => `${element.remarks}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultDriverColumns.slice();
  }

  ngOnInit() {
    this.getAccessRoles()
    this.displayedColumns = this.defaultDriverColumns.slice()
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.vehicleTrackerService
      .getAllVehicleIn()
      .subscribe(data => {
        let allData = data.sort((a: any, b: any) => {
          const refIdA = a.refId || "";
          const refIdB = b.refId || "";
          return refIdB.localeCompare(refIdA);
        })
        console.log("allData in form reports", allData);
        this.originalData = allData as VehicleTracker[];
        this.dataSource.data = allData as VehicleTracker[];
        console.log("this.dataSource.data in form data", this.dataSource.data);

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
    XLSX.writeFile(wb, 'EmployeeMaster.xlsx');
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
        { text: 'Employee Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Employee Master' + '.pdf');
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

  deleteRecord(element: any) {
    //show confirmation dialog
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
      // if (result) {
      //   this.vehicleTrackerService.deleteVehicleIn(
      //     element
      //   ).then(async (success) => {
      //     if (success) {
      //       let updateData = { 'vehicleStatus': 'In-service' };
      //       // return this.vehicleMasterService.updateVehicleMaster(formData.selectedVehicle, vehicleMaster_updated, vehicleMaster_old, vehicleMaster_updated)
      //       await this.backendService.updateSpecificKeyDocument('vehicleMaster', element?.selectedVehicle, updateData)
      //       await this.vehicleTrackerService.changeVehicleInRef(element.vehicleOutId)

      //     }
      //   });
      // }
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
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
      action: 'edit',
      id: docId,
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      MaintenanceVehicleTrackerFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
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
      selectedIndex: 0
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
  removeFilter(elemenet: any, b: any) { }
  truncateTitle2(element: any, b: any) { }
  truncateTitle(element: any) { }
  getNameById(element: any, b: any) { }
  getNameByIdImg(element: any) { }
  applyFilterOnEnter(a: any, b: any) { }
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
      selectedIndex: 0,
      type: 'vehicleIn',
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
}
