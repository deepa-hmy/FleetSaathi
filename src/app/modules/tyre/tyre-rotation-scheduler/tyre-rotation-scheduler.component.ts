import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreRotationScheduler } from 'src/app/shared/interfaces/tyre/tyre-rotation-scheduler';
import { TyreRotationSchedulerFormComponent } from './tyre-rotation-scheduler-form/tyre-rotation-scheduler-form.component';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { RotationSchedulerService } from './rotation-scheduler.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import * as moment from 'moment';
import { Timestamp } from '@angular/fire/firestore';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-tyre-rotation-scheduler',
  templateUrl: './tyre-rotation-scheduler.component.html',
  styleUrls: ['./tyre-rotation-scheduler.component.scss']
})
export class TyreRotationSchedulerComponent {
  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreRotationScheduler>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'vehicle',
    'rotationInterval',
    'rotationIntervalPeriod',
    'rotationIntervalPeriodType',
    'lastRotationDate'
  ];

  //set table columns
  defaultColumns: string[] = [
    'vehicle',
    'rotationInterval',
    'rotationIntervalPeriod',
    'rotationIntervalPeriodType',
    'lastRotationDate',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'vehicle',
    header: 'Vehicle',
    cell: (element: any) => `${element.vehicle}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'vehicle',
      header: 'Vehicle',
      cell: (element: any) => `${element.vehicle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'rotationInterval',
      header: 'Rotation Interval',
      cell: (element: TyreRotationScheduler) => `${element.rotationInterval}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'rotationIntervalPeriod',
      header: 'Rotation Interval Period',
      cell: (element: TyreRotationScheduler) => `${element.rotationIntervalPeriod}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'rotationIntervalPeriodType',
      header: 'Rotation Interval Period Type',
      cell: (element: TyreRotationScheduler) => `${element.rotationIntervalPeriodType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'lastRotationDate',
      header: 'Last Rotation Date',
      cell: (element: TyreRotationScheduler) => `${this.formatDate(element.lastRotationDate)}`,
      // cell: (element: TyreRotationScheduler) => `${element.lastRotationDate}`,
      // cell: (element: TyreRotationScheduler) => `${this.formatDate((element.lastRotationDate))}`,
      // cell: (element: TyreRotationScheduler) => element.lastRotationDate ?
      //   `${this.formatDate((element?.lastRotationDate))}` : '',

      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      // cell: (element: TyreRotationScheduler) => `${formatDate(element.lastRotationDate, 'dd/MM/yyyy', 'en-US')}`,
      cell: (element: TyreRotationScheduler) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  columnFilteringEnabled = false;
  originalData: TyreRotationScheduler[] = [];
  vehicleMaster: VehicleMaster[] = [];
  filteredVehicleMaster: VehicleMaster[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreRotationSchedulerFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public rotationSchedulerService: RotationSchedulerService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private backendService: BackendService,
    private datePipe: DatePipe,
    private authService: AuthService
  ) { }

  // formatDate(date: any) {
  //   const d = new Date(date);
  //   let month = '' + (d.getMonth() + 1);
  //   let day = '' + d.getDate();
  //   const year = d.getFullYear();
  //   if (month?.length < 2) month = '0' + month;
  //   if (day?.length < 2) day = '0' + day;
  //   return [day, month, year].join('/');
  // }
  //=======
  //=============
  formatDate(date: any): string {
    if (!date) return '';

    // Firestore Timestamp
    if (date instanceof Timestamp) {
      date = date.toDate();
    }

    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
  }



  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getVehicleMaster();
    this.getAccessRoles();
  }

  // formatDate(date: Date) {
  //   // if (date instanceof Timestamp) {
  //   //   return date ? date?.toDate() : null;
  //   // }
  //   // else{
  //   const d = new Date(date);
  //   let month = '' + (d.getMonth() + 1);
  //   let day = '' + d.getDate();
  //   const year = d.getFullYear();

  //   if (month.length < 2) month = '0' + month;
  //   if (day.length < 2) day = '0' + day;

  //   return date ? [day, month, year].join('/') : null;
  //   // }
  // }

  // formatDate(data: any) {

  //   if (data && typeof data.toDate === 'function') {
  //     // For Firebase Timestamp
  //     // return data.toDate().toLocaleString('en-GB');
  //     return data.toDate().toLocaleDateString('en-GB');
  //     // return data.toDate();
  //   }

  //   if (data && data.seconds) {
  //     // For plain object with seconds and nanoseconds
  //     const timestamp = new Timestamp(data.seconds, data.nanoseconds);
  //     // return timestamp.toDate().toLocaleString('en-GB');
  //     return timestamp.toDate().toLocaleDateString('en-GB');
  //     // return timestamp.toDate();

  //   }

  //   const date = new Date(data);
  //   const timestamp = Timestamp.fromDate(date);
  //   return timestamp.toDate().toLocaleDateString('en-GB');


  //   // return `${data.toDate()}`; // Fallback for invalid data
  // }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre rotation scheduler'
        );
      // const flattenedArray = data.reduce((acc: any, obj: any) => {
      //   const newObj: any = {};
      //   for (const key in obj) {
      //     newObj[key] = obj[key] === 'true';
      //   }
      //   return { ...acc, ...newObj };
      // }, {});
      this.accessRoles = data[0];
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  // ngAfterViewInit() {
  //   this.dataSource.paginator = this.paginator;
  //   this.dataSource.sort = this.sort;
  //   this.rotationSchedulerService.getAllTyreRotationScheduler().subscribe(data => {
  //     this.originalData = data as TyreRotationScheduler[];
  //     console.log("dataSource", data);

  //     this.dataSource.data = data as TyreRotationScheduler[];
  //     this.filterVehicle();
  //     // this.convertTimestamp(this.dataSource.data);
  //     this.applyFilters();
  //   });
  // }
  //==========
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.rotationSchedulerService
      .getAllTyreRotationScheduler()
      .subscribe((data: TyreRotationScheduler[]) => {
        // this.originalData = [...data];
        // this.dataSource.data = [...data];

        //===
        const sortedData = [...data].sort((a, b) => {
          const dateA =
            a.lastRotationDate instanceof Timestamp
              ? a.lastRotationDate.toDate().getTime()
              : new Date(a.lastRotationDate).getTime();

          const dateB =
            b.lastRotationDate instanceof Timestamp
              ? b.lastRotationDate.toDate().getTime()
              : new Date(b.lastRotationDate).getTime();

          return dateB - dateA;
        });

        this.originalData = sortedData;
        this.dataSource.data = sortedData;

        //===

        this.filterVehicle();
        this.applyFilters();
      });
  }



  filterVehicle() {
    this.dataSource.data.forEach((el: any) => {
      const array = this.filteredVehicleMaster.length ? this.filteredVehicleMaster : this.vehicleMaster;
      this.filteredVehicleMaster = [...array.filter((i: any) => i.numberPlate != el.vehicle)];
    })
  }

  // convertTimestamp(tyreRotationScheduler: any): any {
  //   tyreRotationScheduler.forEach((element: any) => {
  //     if (element!['lastRotationDate']) {
  //       element!['lastRotationDate'] = element!['lastRotationDate'].toDate();
  //       element!['lastRotationDate'] = this.datePipe.transform(
  //         element!['lastRotationDate'],
  //         'yyyy-MM-dd'
  //       );
  //     }
  //   });
  // }

  //======

  //=====
  //  convertTimestamp(data: any[]): void {
  //   data.forEach((element: any) => {

  //     const value = element['lastRotationDate'];

  //     // Firestore Timestamp
  //     if (value && typeof value.toDate === 'function') {
  //       element['lastRotationDate'] = value.toDate();
  //     }
  //     // Plain object { seconds, nanoseconds }
  //     else if (value?.seconds) {
  //       element['lastRotationDate'] = new Date(value.seconds * 1000);
  //     }
  //     // Already JS Date
  //     else if (value instanceof Date) {
  //       element['lastRotationDate'] = value;
  //     }
  //     // Invalid / empty
  //     else {
  //       element['lastRotationDate'] = null;
  //     }
  //   });
  // }

  getVehicleMaster() {
    this.backendService?.getAllVehicleMasterOfLoggedInUser("Active").subscribe(data => {
      this.vehicleMaster = data as VehicleMaster[];
      console.log("this.vehicleMaster123", this.vehicleMaster);

    });
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;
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
      // this.displayedColumns.push(col);
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog
    this.filterVehicle();
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '80vw';
    dialogConfig.height = '75vh';
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '75vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicleMaster: this.filteredVehicleMaster.length > 0 ? this.filteredVehicleMaster : this.vehicleMaster,
      gridData: this.originalData,
    };

    const dialogRef = this.dialog.open(TyreRotationSchedulerFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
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

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);
      // if (value) {
      //   this.filters[column] = value;
      // } else {
      //   delete this.filters[column];
      // }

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

  deleteRecord(id: string, vehicle: string) {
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
      console.log(`Dialog result: ${result}`);
      if (result) {
        // this.rotationSchedulerService.deleteTyreRotationScheduler(id, vehicle);
        this.rotationSchedulerService.deleteTyreRotationSchedulerWithFlag(id, vehicle);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      vehicleMaster: this.filteredVehicleMaster
    };

    const dialogRef = this.dialog.open(TyreRotationSchedulerFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreRotationSchedulerForm Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      gridData: this.originalData,
      vehicleMaster: this.filteredVehicleMaster
    };

    const dialogRef = this.dialog.open(TyreRotationSchedulerFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
  }

  // exportAsExcel() {
  //   const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //     this.table.nativeElement
  //   ); //converts a DOM TABLE element to a worksheet
  //   const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //   /* save to file */
  //   XLSX.writeFile(wb, 'Tyre Rotation Schedule.xlsx');
  // }

  // exportAsPDF() {
  //   const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //     this.table.nativeElement
  //   ); //converts a DOM TABLE element to a worksheet
  //   const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //   /* save to file */
  //   const json = XLSX.utils.sheet_to_json(ws);
  //   // eslint-disable-next-line @typescript-eslint/no-explicit-any
  //   const docDefinition: any = {
  //     pageSize: 'A4',
  //     content: [
  //       { text: 'Tyre Rotation Schedule', style: 'header' },
  //       this._table(json, Object.getOwnPropertyNames(json[0])),
  //     ],
  //   };
  //   pdfMake.createPdf(docDefinition).download('Tyre Rotation Schedule' + '.pdf');
  // }

  //===

  //===
  
  exportAsExcel() {
    const originalPageSize = this.paginator.pageSize;
    const originalPageIndex = this.paginator.pageIndex;

    this.paginator.pageSize = this.dataSource.data.length;
    this.paginator.pageIndex = 0;
    this.dataSource._updateChangeSubscription();

    setTimeout(() => {
      const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
        this.table.nativeElement,
        { raw: true }
      );

      Object.keys(ws).forEach(key => {
        if (key.startsWith('E')) {
          if (ws[key]?.v) {
            ws[key].v = `${ws[key].v}`;
            ws[key].t = 's';
          }
        }
      });

      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

      XLSX.writeFile(wb, 'Tyre Rotation Schedule.xlsx');

      this.paginator.pageSize = originalPageSize;
      this.paginator.pageIndex = originalPageIndex;
      this.dataSource._updateChangeSubscription();
    });
  }

  exportAsPDF() {
    const oldPageSize = this.paginator.pageSize;
    this.paginator.pageSize = this.originalData.length;
    this.dataSource._updateChangeSubscription();

    setTimeout(() => {

      const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
        this.table.nativeElement
      );

      let json: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (!Array.isArray(json)) json = [];

      json.forEach(row => {
        if (row['Last Rotation Date']) {
          const value = row['Last Rotation Date'];
          if (typeof value === 'number') {
            const date = XLSX.SSF.parse_date_code(value);
            if (date) {
              row['Last Rotation Date'] =
                String(date.d).padStart(2, '0') + '/' +
                String(date.m).padStart(2, '0') + '/' +
                date.y;
            }
          } else {
            row['Last Rotation Date'] = String(value);
          }
        }
      });

      const docDefinition: any = {
        pageSize: 'A4',
        content: [
          { text: 'Tyre Rotation Schedule', style: 'header' },
          this._table(json, Object.getOwnPropertyNames(json[0] || {})),
        ],
      };

      pdfMake.createPdf(docDefinition)
        .download('Tyre Rotation Schedule.pdf');

      this.paginator.pageSize = oldPageSize;
      this.dataSource._updateChangeSubscription();

    }, 0);
  }

  //===

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        // dataRow.push(row[column].toString());
        //===
        const cellValue = row[column];
        dataRow.push(cellValue !== undefined && cellValue !== null ? cellValue.toString() : '');

        //===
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

  getBgColor(cellValue: string, value: string) {
    // if (value === 'status') {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-dark';
    } else {
      return 'text-soft-primary';
      // }
    }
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
}

const ELEMENT_DATA: TyreRotationScheduler[] = [
  {
    id: 'ABC',
    vehicle: 'MH 0C 123',
    rotationInterval: 'N/A',
    rotationIntervalPeriod: 6,
    rotationIntervalPeriodType: 'Day',
    lastRotationDate: new Date(),
    status: ''
  },
];
