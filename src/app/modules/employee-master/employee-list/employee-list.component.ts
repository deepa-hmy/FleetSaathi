import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions, ScrollStrategy } from '@angular/cdk/overlay';
import { Component, ElementRef, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { EmployeeMasterFormComponent } from '../employee-master-form/employee-master-form.component';
import { EmployeeMasterService } from '../employee-master.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { Timestamp } from '@angular/fire/firestore';
import { LocationMasterService } from '../../location-master/location-master.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;
@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.scss'],
})
export class EmployeeListComponent {
  [x: string]: any;
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<EmployeeMaster>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  getAccessRole: any;
  locationData: any = [];
  desiOptions: any = [];
  deptOptions: any = [];
  originalData: EmployeeMaster[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<EmployeeListComponent>,
    public employeeMasterService: EmployeeMasterService,
    public locationMasterService: LocationMasterService,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.locationMasterService.getAllLocationMaster().subscribe(data => {
      this.locationData = data;
      console.log("Active locations", this.locationData);
    });
    this.employeeMasterService.employeeDesignation$.subscribe(data => {

      this.desiOptions = data;
      console.log("desioption", this.desiOptions);
    });

    this.employeeMasterService.employeeDepartment$.subscribe(data => {
      this.deptOptions = data;
    });

  }
  scrollStrategy: ScrollStrategy;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  ngOnInit() {
    this.displayedColumns = this.defaultEmpColumns.slice();
    this.getAccessRoles()
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Masters',
          'Employee Masters',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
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
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      EmployeeMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
    });
  }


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
      selectedIndex: this['selectedIndex'],
      canDelete: this.getAccessRole.canDelete,
    };
    const dialogRef = this.dialog.open(
      EmployeeMasterFormComponent,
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


  //Bulk Import Model //
  openImportModel(pageName: string, enterAnimationDuration: string, exitAnimationDuration: string,): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '95vh';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      pageName
    };
    const dialogRef = this.dialog.open(
      BulkImportComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Bulk Import Dialog result: ${result}`);
    });

  }

  //set default table columns
  defaultEmpColumns: string[] = [
    'name',
    // 'profileImg',
    'employeeCode',
    'departmentId',
    'designationId',
    'locationId',
    'status',
    'action',
  ];

  // set table columns
  // {
  //   columnDef: 'profileImg',
  //   header: 'Profile Image',
  //   cell: (element: EmployeeMaster) => `${element.profileImg}`,
  //   sortable: true,
  //   filterable: true,
  //   width: '100px',
  // },
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'name',
      header: 'Employee Name',
      cell: (element: EmployeeMaster) => `${element.name}`,
      sortable: true,
      filterable: true,
      width: '350px',
    },

    {
      columnDef: 'employeeCode',
      header: 'Employee Code',
      cell: (element: EmployeeMaster) => `${element.employeeCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'locationId',
      header: 'Location',
      cell: (element: EmployeeMaster) => {
        // console.log('log', this.locationData);
        const location = this.locationData.find(
          (item: any) => item.id === element.locationId
        );
        return location ? location.locationName : "";
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'departmentId',
      header: 'Department',
      cell: (element: EmployeeMaster) => `${element.departmentId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'designationId',
      header: 'Designation',
      cell: (element: EmployeeMaster) => `${element.designationId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: EmployeeMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'birthDate',
      header: 'Birth Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.birthDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'joinDate',
      header: 'Join Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.joinDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'resignDate',
    //   header: 'Resign Date',
    //   cell: (element: EmployeeMaster) =>
    //     `${this.formatDate((element.resignDate as Timestamp).toDate())}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'correspondenceAddress',
      header: 'Correspondence Address',
      cell: (element: EmployeeMaster) => `${element.correspondenceAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city1',
      header: 'Correspondence City',
      cell: (element: EmployeeMaster) => `${element.city1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state1',
      header: 'Correspondence State',
      cell: (element: EmployeeMaster) => `${element.state1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode1',
      header: 'Correspondence Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'permanentAddress',
      header: 'Permanent Address',
      cell: (element: EmployeeMaster) => `${element.permanentAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city2',
      header: 'Permanent City',
      cell: (element: EmployeeMaster) => `${element.city2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state2',
      header: 'Permanent State',
      cell: (element: EmployeeMaster) => `${element.state2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode2',
      header: 'Permanent Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber1',
      header: 'Primary Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber2',
      header: 'Alternate Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'emailId',
      header: 'Email Id',
      cell: (element: EmployeeMaster) => `${element.emailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinName',
      header: 'Kin Name',
      cell: (element: EmployeeMaster) => `${element.kinName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinRelation',
      header: 'Kin Relation',
      cell: (element: EmployeeMaster) => `${element.kinRelation}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinContact',
      header: 'Kin Contact',
      cell: (element: EmployeeMaster) => `${element.kinContact}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.employeeMasterService.getAllEmployeeMaster("both", "employee").subscribe(data => {
      console.log("data", data);
      const typedData = data.filter(x => {
        return x['type'] === 'employee';
      });
      this.originalData = typedData as EmployeeMaster[];
      this.dataSource.data = typedData as EmployeeMaster[];
      this.applyFilters();
    });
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

  // exportAsExcel() {
  //   // Step 1: Get headers from columnConfigs
  //   const headers = this.columnConfigs.map(col => col.header);

  //   // Step 2: Build rows using `cell()` functions in columnConfigs
  //   const rows = this.originalData.map(row =>
  //     this.columnConfigs.map(col => col.cell(row))
  //   );

  //   // Step 3: Combine headers + rows
  //   const wsData = [headers, ...rows];

  //   // Step 4: Create worksheet and workbook
  //   const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(wsData);
  //   const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //   XLSX.utils.book_append_sheet(wb, ws, 'EmployeeMaster');

  //   // Step 5: Download Excel
  //   XLSX.writeFile(wb, 'EmployeeMaster.xlsx');
  // }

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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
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

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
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

  // deleteRecord(id: string, name: string) {
  //   //show confirmation dialog
  //   const enterAnimationDuration = '225ms';
  //   const exitAnimationDuration = '225ms';
  //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
  //     width: '350px',
  //     enterAnimationDuration,
  //     exitAnimationDuration,
  //     data: {
  //       title: 'Are you sure?',
  //       message: 'Do you want to delete the record?',
  //       confirmButtonText: 'Yes',
  //       cancelButtonText: 'No',
  //     },
  //   });
  //   consfirmDialogRef.afterClosed().subscribe(result => {
  //     if (result) {
  //       this.employeeMasterService.deleteEmployeeMaster(id, name);
  //     }
  //   });
  // }

  deleteRecord(data: any) {
    console.log("employee data", data);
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
      if (result) {
        // this.employeeMasterService.deleteEmployeeMaster(id, name);
        this.employeeMasterService.deleteEmployeeMasterWithFlag(data.id, data)
      }
    });
  }

  openViewFormDialog(docId: string): void {
    //open vehicly form dialog
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      EmployeeMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`EmployeeMasterForm Dialog result: ${result}`);
    });
  }

  getBgColor(cellValue: string): string {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-primary';
    }
  }

  getNameById(data: any, def: any) {

    if (def == 'departmentId') {
      let vehData = this.deptOptions.find((value: any) => value?.id === data)
      // console.log("vehData",vehData.value);
      return vehData?.value;
    }
    else if (def == 'designationId') {
      let vehData = this.desiOptions.find((value: any) => value?.id === data)
      // console.log("vehData",vehData.value);
      return vehData?.value;
    }
    else {
      return data;
    }
  }

  getNameByIdImg(data: any) {
    return data.profileImg;

  }

  truncateTitle(title: string, maxLength: number = 50) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }
  truncateTitle2(title: string, maxLength: number) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

}
