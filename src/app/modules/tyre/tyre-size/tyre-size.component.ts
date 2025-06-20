import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { DOCUMENT } from '@angular/common';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { TyreSizeFormComponent } from './tyre-size-form/tyre-size-form.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { MatTableDataSource } from '@angular/material/table';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { TyreSizeService } from './tyre-size.service';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-tyre-size',
  templateUrl: './tyre-size.component.html',
  styleUrls: ['./tyre-size.component.scss'],
})
export class TyreSizeComponent {
  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreSize>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'sizeCode',
    'tyreWidth',
    'aspectRatio',
    'tyreConstruction',
    'tyreDiameter',
    'loadIndex',
    'speedRating',
    'status',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = [
    'sizeCode',
    'tyreWidth',
    'aspectRatio',
    'tyreConstruction',
    'tyreDiameter',
    'loadIndex',
    'speedRating',
    'status',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'sizeCode',
    header: 'Size code',
    cell: (element: any) => `${element.category}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'sizeCode',
      header: 'Size code',
      cell: (element: TyreSize) => `${element.sizeCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: TyreSize) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreWidth',
      header: 'Tyre width',
      cell: (element: TyreSize) => `${element.tyreWidth}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'aspectRatio',
      header: 'Aspect ratio',
      cell: (element: TyreSize) => `${element.aspectRatio}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreConstruction',
      header: 'Tyre construction',
      cell: (element: TyreSize) => {
        return element.tyreConstruction == 'radial' ? 'Radial' : element.tyreConstruction == 'bias' ? 'Bias' : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreDiameter',
      header: 'Tyre diameter',
      cell: (element: TyreSize) => `${element.tyreDiameter}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'loadIndex',
      header: 'Load index',
      cell: (element: TyreSize) => `${element.loadIndex}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'speedRating',
      header: 'Speed rating',
      cell: (element: TyreSize) => `${element.speedRating}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreSize[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  getAccessRole: any;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<TyreSizeFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreService: TyreSizeService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
  ) { }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles();
  }

  // async getAccessRoles() {
  //   try {
  //     const data: any =
  //       await this.rolesBasedAuthService.getRolesBasedAuthorization(
  //         this.authService.userSubject.getValue()?.uid as string,
  //         'tyre',
  //         ''
  //       );
  //     const flattenedArray = data.reduce((acc: any, obj: any) => {
  //       const newObj: any = {};
  //       for (const key in obj) {
  //         newObj[key] = obj[key] === 'true';
  //       }
  //       return { ...acc, ...newObj };
  //     }, {});
  //     this.accessRoles = flattenedArray;
  //   } catch (error) {
  //     console.log('error while fetching data');
  //   }
  // }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Tyre',
          'Tyre size'
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.tyreService.getAllTyreSize("both").subscribe(data => {
      this.originalData = data as TyreSize[];
      this.dataSource.data = data as TyreSize[];
      this.applyFilters();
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
    dialogConfig.width = '40vw';
    dialogConfig.height = '65vh';
    dialogConfig.maxWidth = '40vw';
    dialogConfig.maxHeight = '65vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      gridData: this.originalData,
    };

    const dialogRef = this.dialog.open(TyreSizeFormComponent, dialogConfig);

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

  // applyFilters() {
  //   const activeFilters = Object.entries(this.filters).reduce(
  //     (acc, [column, values]) => {
  //       if (values.length > 0) {
  //         acc.push({ column, values });
  //       }
  //       return acc;
  //     },
  //     [] as { column: string; values: string[] }[]
  //   );

  //   this.activeFilters = activeFilters;

  //   if (activeFilters.length === 0) {
  //     this.dataSource.filter = '';
  //     this.dataSource.data = this.originalData;
  //     this.applySearch();
  //     return;
  //   }

  //   this.dataSource.filterPredicate = (data: any, filter: string) => {
  //     const filters = JSON.parse(filter) as {
  //       column: string;
  //       values: string[];
  //     }[];

  //     for (const filterItem of filters) {
  //       const { column, values } = filterItem;
  //       let found = false;

  //       for (const value of values) {
  //         if (data[column]?.toLowerCase().includes(value?.toLowerCase())) {
  //           found = true;
  //           break;
  //         }
  //       }

  //       if (!found) {
  //         return false;
  //       }
  //     }

  //     return true;
  //   };

  //   this.dataSource.filter = JSON.stringify(activeFilters);

  //   console.log('activeFilters', activeFilters);

  //   const searchValue = this.searchValue.trim().toLowerCase();

  //   if (!searchValue || searchValue === '') {
  //     this.applySearch();
  //   }
  // }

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
          // Ensure column value is a string before calling `toLowerCase()`
          const columnValue = data[column] ? String(data[column]).toLowerCase() : '';

          if (columnValue.includes(value?.toLowerCase())) {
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

  deleteRecord(id: string, data: any) {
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
        // this.tyreService.deleteTyreSize(id, sizeCode);
        this.tyreService.deleteTyreSizeWithFlag(id, data);
      }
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
    };

    const dialogRef = this.dialog.open(TyreSizeFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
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
    };

    const dialogRef = this.dialog.open(TyreSizeFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'Tyre Size.xlsx');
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
        { text: 'Tyre Size', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Tyre Size' + '.pdf');
  }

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

const ELEMENT_DATA: TyreSize[] = [
  {
    id: 'abc',
    sizeCode: '195/55r1687V',
    tyreWidth: 195,
    aspectRatio: 55,
    tyreConstruction: 'r',
    tyreDiameter: 16,
    loadIndex: '87',
    speedRating: 'V',
    status: ""
  },
];
