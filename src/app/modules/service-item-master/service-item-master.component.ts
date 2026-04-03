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
import { ServiceItemMasterFormComponent } from './service-item-master-form/service-item-master-form.component';
import { ServiceItemMasterService } from './service-item-master.service';
import { ServiceItemMaster } from 'src/app/shared/interfaces/service-item-master';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { ServiceCategoryMaster } from 'src/app/shared/interfaces/service-category-master';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';

@Component({
  selector: 'app-service-item-master',
  templateUrl: './service-item-master.component.html',
  styleUrls: ['./service-item-master.component.scss'],
})
export class ServiceItemMasterComponent {
  getAccessRole: any;
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<ServiceItemMasterComponent>,
    public itemMasterService: ServiceItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.categoryMasterService.getAllCategoryMaster().subscribe(data => {
      this.categoryData = data;
    });
  }
  scrollStrategy: ScrollStrategy;
  categoryData: any;

  openImportModel(
    pageName: string,
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {

    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '95vh';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;

    dialogConfig.data = {
      pageName,
      template: "ServiceItem"
    };
    const dialogRef = this.dialog.open(BulkImportComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log('Bulk import closed', result);

      // ✅ RELOAD PART MATERIAL LIST
      this.initializeData();
    });
  }
  initializeData() {
    this.itemMasterService.getAllItemMaster('both').subscribe(data => {
      this.originalData = data as ServiceItemMaster[];
      this.dataSource.data = data as ServiceItemMaster[];
      this.applyFilters();
    });
  }


  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open item Master form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(
      ServiceItemMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ItemMasterForm Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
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
      ServiceItemMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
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

  //set table default columns
  defaultColumns: string[] = [
    'itemName',
    'categoryId',
    'description',
    'status',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<ServiceItemMaster>(ELEMENT_DATA);
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: ServiceItemMaster[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.columnConfigs = [
      {
        columnDef: 'itemName',
        header: 'Item Name',
        cell: (element: ServiceItemMaster) =>
          `${element.itemName ?? '-'}`,
        sortable: true,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: ServiceItemMaster) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'categoryId',
        header: 'Category Name',
        cell: (element: ServiceItemMaster) =>
          `${this.getCategoryName(element)}`,
        // (this.categoryData.find((x: any) => x.id === element.category) || {})
        //   .categoryName || '-',
        // `${this.categoryData.find((x: any) => {
        //   x.id === element.category ? x.categoryName : '-';
        // })}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'description',
        header: 'Item Description',
        cell: (element: ServiceItemMaster) => `${element.description ?? '-'}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'timeInterval',
        header: 'Interval in Time',
        cell: (element: ServiceItemMaster) =>
          `${element.timeInterval} ${element.intervalType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'kmInterval',
        header: 'Interval in Kms',
        cell: (element: ServiceItemMaster) => `${element.kmInterval} km`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.initializeData();
    // this.itemMasterService.getAllItemMaster("both").subscribe(data => {
    //   console.log("getAllItemMaster", data);
    //   this.originalData = data as ServiceItemMaster[];
    //   this.dataSource.data = data as ServiceItemMaster[];
    //   this.applyFilters();
    // });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Masters',
          'Service Item Master'
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  getCategoryName(element: ServiceItemMaster) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === element.categoryId;
      });
      if (foundElement) {
        return foundElement.categoryName;
      } else {
        return '-';
      }
    } else {
      return '-';
    }
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ServiceItemMaster.xlsx');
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
        { text: 'Service Item Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Service Item Master' + '.pdf');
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredDataWithId = filteredData.map((data: any) => {
        const newData: any = { ...data };
        newData.categoryName = this.categoryData.find(
          (x: any) => x.id === data.categoryId
        )?.categoryName;

        return newData;
      });
      const matchedIndices = filteredDataWithId.reduce(
        (indices, data, index) => {
          const matchesSearch = Object.values(data).some((value: any) => {
            if (value) {
              return value.toString().toLowerCase().includes(searchValue);
            }
            return false;
          });

          if (matchesSearch) {
            indices.push(index);
          }
          return indices;
        },
        [] as number[]
      );

      const filteredDataResults = filteredData.filter((_, index) =>
        matchedIndices.includes(index)
      );
      this.dataSource.data = filteredDataResults;
      // const filteredData =
      //   this.columnFilteringEnabled && this.activeFilters.length > 0
      //     ? this.dataSource.filteredData
      //     : this.originalData;

      // const filteredAndSearchedData = filteredData.filter(data =>
      //   Object.values(data).some(value => {
      //     if (value) {
      //       return value.toString().toLowerCase().includes(searchValue);
      //     }
      //   })
      // );
      // this.dataSource.data = filteredAndSearchedData;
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

  truncateTitle(title: string, maxLength: number = 19) {

    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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
        const fieldValue = data[column] != null ? data[column].toString().toLowerCase() : '';
        for (const value of values) {
          // if (data[column].toLowerCase().includes(value.toLowerCase())) {
          //   found = true;
          //   break;
          // }

          let fieldValue = '';

          if (column === 'categoryId') {
            fieldValue =
              this.categoryData?.find((x: any) => x.id === data.categoryId)
                ?.categoryName
                ?.toLowerCase() ?? '';
          } else {
            fieldValue = data[column]
              ? data[column].toString().toLowerCase()
              : '';
          }

          if (fieldValue.includes(value.toLowerCase())) {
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
    const searchValue = this.searchValue?.trim()?.toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }


  openActivityLog(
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
    // const dialogRef = this.dialog.open(
    //   ActivityLogDetailComponent,
    //   dialogConfig
    // );
    // dialogRef.afterClosed().subscribe(result => {
    //   console.log(`ActivitylogDetail Dialog result: ${result}`);
    // });
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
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
      if (result) {
        // this.itemMasterService.deleteItemMaster(id, name);
        this.itemMasterService.deleteItemMasteWithFlag(id, data);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    //if mobile then open router link instead of dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      ServiceItemMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`SericeItemMasterForm Dialog result: ${result}`);
    });
  }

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

  getBgColor(cellValue: string): string {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-primary';
    }
  }

}

// create dummy data accoding to serviceCategoryMaster model
const ELEMENT_DATA: ServiceItemMaster[] = [
  {
    itemName: 'string',
    categoryId: 'string',
    description: 'string',
    timeInterval: 60,
    intervalType: 'days',
    kmInterval: 6000,
    status: '',
    categoryName: '',
    serviceItemName: ''
  },
];
