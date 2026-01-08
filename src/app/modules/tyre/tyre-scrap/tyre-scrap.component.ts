import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreScrap } from 'src/app/shared/interfaces/tyre/tyre-scrap';
import { TyreScrapFormComponent } from './tyre-scrap-form/tyre-scrap-form.component';
import { TyreScrapService } from './tyre-scrap.service';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { Timestamp } from '@angular/fire/firestore';

@Component({
  selector: 'app-tyre-scrap',
  templateUrl: './tyre-scrap.component.html',
  styleUrls: ['./tyre-scrap.component.scss']
})
export class TyreScrapComponent {

  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreScrap>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'scrapDate',
    'tyreId',
    'scrapReason',
    'notes',
  ];

  //set table columns
  defaultColumns: string[] = [
    'scrapDate',
    'tyreId',
    'scrapReason',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyre',
    header: 'Tyre',
    cell: (element: any) => `${element.tyre}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'scrapDate',
    //   header: 'Scrap Date',
    //   cell: (element: TyreScrap) => `${formatDate(element.scrapDate, 'dd/MM/yyyy', 'en-US')}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'scrapDate',
      header: 'Scrap Date',
      cell: (element: TyreScrap) =>
        formatDate(
          element?.scrapDate instanceof Timestamp
            ? element?.scrapDate.toDate()
            : element?.scrapDate,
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
    //   cell: (element: TyreScrap) => {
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
      columnDef: 'tyreId',
      header: 'Tyre',
      cell: (element: TyreScrap) => `${element.tyreId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'scrapReason',
      header: 'Tyre Scrap Reason',
      cell: (element: TyreScrap) => `${element.scrapReason}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreScrap) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreScrap[] = [];
  tyreEntry: TyreEntry[] = [];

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
    public createFormDialogRef: MatDialogRef<TyreScrapFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreScrapService: TyreScrapService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private datePipe: DatePipe,
    private authService: AuthService
  ) { }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getTyreEntries();
    this.getAccessRoles();
    // this.initializeData();
  }

  // initializeData() {
  //   // forkJoin({
  //   //   CategoryData: firstValueFrom(this.vehicleService.getVehicleCategories()),
  //   // }).subscribe(
  //   //   (results) => {
  //   //     this.vehicleCategorieData = results.vehicleCategories;
  //   //     this.vehicleMake = results.vehicleMakes;
  //   //     this.vehicleModel = results.vehicleModels;
  //   //     this.vehicleTypeMasterData = results.vehicleTypeMaster;

  //   //     console.log('All data initialized:', results);
  //   //     this.getAllVehicleMasterOfLoggedIn();

  //   //   },
  //   //   (error) => {
  //   //     console.error('Error initializing data:', error);
  //   //   }
  //   // );

  //   // this.vendorMasterService
  //   //   .getServiceCenterVendorMaster('fuel')
  //   //   .then((data: any) => {
  //   //     this.vendorData = data;

  //   //     this.getAllInspectionMaster()
  //   //   });

  //   // });

  //   this.getTyreEntries();
  // }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre scrap'
        );
      // const flattenedArray = data.reduce((acc: any, obj: any) => {
      //   const newObj: any = {};
      //   for (const key in obj) {
      //     newObj[key] = obj[key] === true;
      //   }
      //   return { ...acc, ...newObj };
      // }, {});
      this.accessRoles = data[0];
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  getTyreEntries() {
    this.tyreScrapService.getFilteredTyres().subscribe(data => {
      this.tyreEntry = data as TyreEntry[];

      this.getDatasourceData()
    });
  }

  getDatasourceData() {
    this.tyreScrapService.getAllTyreScrap("both").subscribe(data => {
      let itemArray = data

      itemArray.forEach((item: any) => {
        const tyre = this.tyreEntry.find((x: any) => x.id === item.tyre);
        item['tyreId'] = tyre ? tyre.tyreId : null
      })

      // this.originalData = data as TyreScrap[];
      // this.dataSource.data = data as TyreScrap[];
      // this.convertTimestamp(this.dataSource.data);
      // this.applyFilters();

      //========
      // convert timestamp first
      this.convertTimestamp(data);

      // sort by scrapDate DESC (latest on top)
      data.sort((a: any, b: any) => {
        return new Date(b.scrapDate).getTime() - new Date(a.scrapDate).getTime();
      });

      this.originalData = data as TyreScrap[];
      this.dataSource.data = data as TyreScrap[];
      this.applyFilters();

    });
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;


    // });
  }

  // convertTimestamp(TyreScrap: any): any {
  //   TyreScrap.forEach((element: any) => {
  //     if (element!['scrapDate']) {
  //       element!['scrapDate'] = element!['scrapDate'].toDate();
  //       element!['scrapDate'] = this.datePipe.transform(
  //         element!['scrapDate'],
  //         'yyyy-MM-dd'
  //       );
  //     }
  //   });
  // }
  // convertTimestamp(TyreScrap: any): any {
  //   TyreScrap.forEach((element: any) => {
  //     if (element!['scrapDate']) {
  //       element!['scrapDate'] && element!['scrapDate'] instanceof Timestamp
  //         ? element!['scrapDate'].toDate()
  //         : element!['scrapDate'],
  //         'dd/MM/yyyy',
  //         'en-US';
  //     }
  //   });
  // }
  //===========
  convertTimestamp(data: any[]): void {
    data.forEach((element: any) => {
      if (element.scrapDate instanceof Timestamp) {
        element.scrapDate = element.scrapDate.toDate();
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

  truncateTitle(title: string, maxLength: number = 19) {
    // console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    // console.log("docMaster",docMaster[0]?.['title']);
    // let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '50vw';
    dialogConfig.height = '52vh';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '52vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      gridData: this.originalData,
      tyreEntry: this.tyreEntry
    };

    const dialogRef = this.dialog.open(TyreScrapFormComponent, dialogConfig);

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

    let tyreId = formData.tyre
    const tyre = this.tyreEntry.find((x) => x.id === tyreId)

    // this.tyreScrapForm.controls['tyre'].setValue(tyre?.id)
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
        // this.tyreScrapService.deleteTyreScrap(id, vehicle);
        this.tyreScrapService.deleteTyreScrapWithFlag(id, formData, tyre!.tyreId);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      tyreEntry: this.tyreEntry
    };

    const dialogRef = this.dialog.open(TyreScrapFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreScrapForm Dialog result: ${result}`);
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
    dialogConfig.width = '50vw';
    dialogConfig.height = '52vh';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '52vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      gridData: this.originalData,
      tyreEntry: this.tyreEntry
    };

    const dialogRef = this.dialog.open(TyreScrapFormComponent, dialogConfig);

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


const ELEMENT_DATA: TyreScrap[] = [
  {
    id: 'ABC',
    scrapDate: new Date(),
    tyre: '123',
    scrapReason: 'none',
    notes: 'none'
  }
]