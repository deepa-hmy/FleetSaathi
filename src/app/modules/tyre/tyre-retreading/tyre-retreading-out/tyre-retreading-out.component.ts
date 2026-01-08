import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
// import { TyreRetreadingFormComponent } from './tyre-retreading-form/tyre-retreading-form.component';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
// import { TyreRetreadingService } from './tyre-retreading.service';
// import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { Timestamp } from '@angular/fire/firestore';
import { TyreRetreadingFormComponent } from '../tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../tyre-retreading.service';
import { TyreRetreadingOutFormComponent } from './tyre-retreading-out-form/tyre-retreading-out-form.component';
import { firstValueFrom, forkJoin } from 'rxjs';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';

@Component({
  selector: 'app-tyre-retreading-out',
  templateUrl: './tyre-retreading-out.component.html',
  styleUrls: ['./tyre-retreading-out.component.scss']
})
export class TyreRetreadingOutComponent {
  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreRetreadingOut>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'refId',
    'retreadingOutDate',
    'tyre',
    // 'tyreId',
    // 'treadDepth',
    'vendorName',
    // 'sentBy',
    'employeeName',
    // 'lifeAfterRetread',
    // 'retreadCost',
    // 'notes',
  ];

  //set table columns
  defaultColumns: string[] = [
    'refId',
    'retreadingOutDate',
    'tyre',
    // 'tyreId',
    // 'treadDepth',
    'vendorName',
    // 'sentBy',
    'employeeName',
    // 'lifeAfterRetread',
    // 'retreadCost',
    // 'notes',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyre',
    header: 'Tyre',
    cell: (element: any) => `${element.tyreId}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'retreadingOutDate',
      header: 'Retread Out Date',
      // cell: (element: TyreRetreadingOut) => `${formatDate(element.retreadingOutDate, 'dd/MM/yyyy', 'en-US')}`,
      cell: (element: TyreRetreadingOut) =>
        formatDate(
          element?.retreadingOutDate instanceof Timestamp
            ? element?.retreadingOutDate.toDate()
            : element?.retreadingOutDate,
          'dd/MM/yyyy',
          'en-US'
        ),
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyre',
    //   header: 'Tyre',
    //   cell: (element: TyreRetreadingOut) => {
    //     const tyre: any = this.tyreEntry.find(
    //       (item: any) => item.id === element.tyre
    //     );
    //     return tyre ? tyre.tyreId : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'tyre',
      header: 'Tyre',
      // cell: (element: TyreRetreadingOut) => {
      //   const tyre: any = this.tyreEntry.find(
      //     (item: any) => item.id === element.tyre
      //   );
      //   return tyre ? tyre.tyreId : '';
      // },
      cell: (element: TyreRetreadingOut) => `${element.tyre}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'refId',
      header: '#RefId',
      // cell: (element: TyreRetreadingOut) => {
      //   const tyre: any = this.tyreEntry.find(
      //     (item: any) => item.id === element.tyre
      //   );
      //   return tyre ? tyre.tyreId : '';
      // },
      cell: (element: TyreRetreadingOut) => `${element.refId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'treadDepth',
    //   header: 'Retreaded Tread Depth',
    //   cell: (element: TyreRetreadingOut) => `${element.treadDepth}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'vendorName',
      header: 'Retread Vendor',
      cell: (element: TyreRetreadingOut) => `${element.vendorName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'employeeName',
      header: 'Sent By',
      cell: (element: TyreRetreadingOut) => `${element.employeeName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'lifeAfterRetread',
    //   header: 'Estimated life after retread',
    //   cell: (element: TyreRetreadingOut) => `${element.lifeAfterRetread}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'retreadCost',
    //   header: 'Retreading Cost',
    //   cell: (element: TyreRetreadingOut) => `${element.retreadCost}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreRetreadingOut) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreRetreadingOut[] = [];
  tyreEntry: TyreEntry[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  EmpData: EmployeeMaster[];
  vendors: any[];

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreRetreadingService: TyreRetreadingService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private datePipe: DatePipe,
    private employeeMasterService: EmployeeMasterService,
    private vendorMasterService: VendorMasterService,
    private authService: AuthService
  ) { }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();

    this.initializeData();
    this.getAccessRoles();
  }

  initializeData() {
    console.log('initialoizer called');
    forkJoin({
      // locationMaster: this.locationMasterService.getFilteredLocationMaster(),
      // tyreBrands: this.tyreEntryService.getTyreBrands(),
      // tyreModals: this.tyreEntryService.getModelsFromTyreEntry(),
      // vehicleMaster: this.backendService.getAllVehicleMasterOfLoggedInUser(),
      // tyreSizeData: this.tyreSizeService.getAllTyreSize("Active"),
      // tyreEntry: this.tyreRetreadingService.getFilteredTyres()
      tyreEntry: firstValueFrom(this.tyreRetreadingService.getFilteredTyres()),
      EmpData: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster(undefined, 'employee')),
      // suppliers: firstValueFrom(this.vendorMasterService.getFilteredVendorMaster()),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres'),


    }).subscribe(
      async (results) => {
        console.log('res123', results);

        this.tyreEntry = results.tyreEntry as TyreEntry[];
        this.EmpData = results.EmpData as EmployeeMaster[];
        this.vendors = results.suppliers

        this.getDatasourceData()
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }


  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre Retreading'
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

  // getTyreEntries() {
  //   this.tyreRetreadingService.getFilteredTyres().subscribe(data => {
  //     this.tyreEntry = data as TyreEntry[];

  //     this.getDatasourceData()
  //   });
  // }

  getDatasourceData() {
    this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned").subscribe(data => {
      let itemArray = data

      itemArray.forEach((item: any) => {
        const tyre = this.tyreEntry?.find((x: any) => x.id === item.tyreId);
        item['tyre'] = tyre ? tyre?.tyreId : null

        const driver = this.EmpData?.find((x) => x.id === item.sentBy)
        item['employeeName'] = driver ? driver?.name : null

        const vendor = this.vendors?.find((x) => x.id === item.retreadvendorId)
        item['vendorName'] = vendor ? vendor?.vendorName : null
      })

      console.log("TyreRetreadingOut data", itemArray, data)

      // this.originalData = itemArray as TyreRetreadingOut[];
      // this.dataSource.data = itemArray as TyreRetreadingOut[];
      // this.convertTimestamp(this.dataSource.data);
      // this.applyFilters();
      
      //======
      // Convert timestamp first
      this.convertTimestamp(data);
      // sort by retreadingOutDate DESC (latest on top)
      data.sort((a: any, b: any) => {
        return new Date(b.retreadingOutDate).getTime() - new Date(a.retreadingOutDate).getTime();
      });
      this.originalData = data as TyreRetreadingOut[];
      this.dataSource.data = data as TyreRetreadingOut[];
      this.applyFilters();

    });
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

  }

  convertTimestamp(TyreRetreadingOut: any): any {
    TyreRetreadingOut.forEach((element: any) => {
      if (element!['retreadingOutDate']) {
        element!['retreadingOutDate'] = element!['retreadingOutDate'].toDate();
        element!['retreadingOutDate'] = this.datePipe.transform(
          element!['retreadingOutDate'],
          'yyyy-MM-dd'
        );
      }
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

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      gridData: this.originalData,
      tyreEntry: this.tyreEntry,
      canDelete: this?.accessRoles?.canDelete,
      selectedIndex: 1
    };

    // const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    // const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);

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

  deleteRecord(id: string, formData: any) {
    //show confirmation dialog

    const tyre = this.tyreEntry.find((x) => x.id === formData.tyreId)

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
        // this.tyreRetreadingService.deleteTyreRetreading(id, formData);
        this.tyreRetreadingService.deleteTyreRetreadingWithFlagOut(id, formData, tyre!.tyreId);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      tyreEntry: this.tyreEntry
    };

    // const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreRetreadingForm Dialog result: ${result}`);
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
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      gridData: this.originalData,
      tyreEntry: this.tyreEntry,
      canDelete: this?.accessRoles?.canDelete,
    };

    // const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);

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
  //   XLSX.writeFile(wb, 'Retread Out Tyre.xlsx');
  // }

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
  
        XLSX.writeFile(wb, 'Retread Out Tyre.xlsx');
  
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
            if (row['Retread Out Date']) {
              const value = row['Retread Out Date'];
              if (typeof value === 'number') {
                const date = XLSX.SSF.parse_date_code(value);
                if (date) {
                  row['Retread Out Date'] =
                    String(date.d).padStart(2, '0') + '/' +
                    String(date.m).padStart(2, '0') + '/' +
                    date.y;
                }
              } else {
                row['Retread Out Date'] = String(value);
              }
            }
          });
    
          const docDefinition: any = {
            pageSize: 'A4',
            content: [
              { text: 'Retread Out Tyre', style: 'header' },
              this._table(json, Object.getOwnPropertyNames(json[0] || {})),
            ],
          };
    
          pdfMake.createPdf(docDefinition)
            .download('Retread Out Tyre.pdf');
    
          this.paginator.pageSize = oldPageSize;
          this.dataSource._updateChangeSubscription();
    
        }, 0);
      }
  //===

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
  //       { text: 'Tyre Size', style: 'header' },
  //       this._table(json, Object.getOwnPropertyNames(json[0])),
  //     ],
  //   };
  //   pdfMake.createPdf(docDefinition).download('Retread Out Tyre' + '.pdf');
  // }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        dataRow.push(row[column].toString());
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

  truncateTitle(title: string, maxLength: number = 19) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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

  openCreateInFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    formData: TyreRetreadingOut,
    page: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '75vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxWidth = '75vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      gridData: this.originalData,
      tyreEntry: this.tyreEntry,
      canDelete: this?.accessRoles?.canDelete,
      selectedIndex: 0,
      selectedTyre: formData?.tyreId,
      page

    };

    // const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);
    // const dialogRef = this.dialog.open(TyreRetreadingOutFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreRetreadingFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
  }
}

const ELEMENT_DATA: TyreRetreadingOut[] = [
  {
    id: 'ABC',
    retreadingOutDate: new Date(),
    tyreId: '123',
    // treadDepth: '21',
    vendorName: 'anyone',
    retreadvendorId: 'anyone',
    sentBy: 'anyone',
    // lifeAfterRetread: '21',
    // retreadCost: '1000',
    isRetreaded: false,
    notes: 'none',
    refId: 12
  }
];