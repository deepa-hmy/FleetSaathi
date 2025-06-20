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
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { ServiceCategoryMaster } from 'src/app/shared/interfaces/service-category-master';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { FaultItemsFormComponent } from './fault-items-form/fault-items-form.component';
import { FaultItemMaster } from 'src/app/shared/interfaces/fault-item';
import { FaultItemsService } from './fault-items.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';

@Component({
  selector: 'app-fault-items',
  templateUrl: './fault-items.component.html',
  styleUrls: ['./fault-items.component.scss']
})
export class FaultItemsComponent {

  // set table columns
  columnConfigs: ColumnConfig[];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<FaultItemMaster>(ELEMENT_DATA);
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';
  originalData: FaultItemMaster[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  scrollStrategy: ScrollStrategy;
  categoryData: any;
  faultData: any;
  getAccessRole: any;

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public faultItemsService: FaultItemsService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    // this.faultItemsService.getAllFaultItems("both").subscribe(data => {
    //   console.log("getAllFaultItems", data);
    //   this.originalData = data as FaultItemMaster[];
    //   this.dataSource.data = data as FaultItemMaster[];
    // });

    this.faultItemsService.getAllFaultsTypes().subscribe(data => {
      console.log("getAllFaultsTypes", data);
      this.faultData = data;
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
      canDelete: this.getAccessRole.canDelete,
    };
    const dialogRef = this.dialog.open(
      FaultItemsFormComponent,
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
    };

    const dialogRef = this.dialog.open(
      FaultItemsFormComponent,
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
    // 'categoryId',
    'categoryName',
    'faultType',
    'description',
    'status',
    'action',
  ];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.initializeData()
    this.columnConfigs = [
      // {
      //   columnDef: 'category',
      //   header: 'Category Name',
      //   cell: (element: FaultItemMaster) =>
      //     `${this.getCategoryName(element)}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'categoryId',
      //   header: 'Category Name',
      //   cell: (element: FaultItemMaster) => `${this.getCategoryName(element)}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'categoryName',
        header: 'Category Name',
        cell: (element: FaultItemMaster) => `${element.categoryName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: FaultItemMaster) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'faultType',
        header: 'Fault Type',
        cell: (element: FaultItemMaster) => `${element.faultType}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'description',
        header: 'Fault Description',
        cell: (element: FaultItemMaster) => `${element?.description ? element.description : ' '}`,
        sortable: true,
        filterable: true,
        width: '100px',
      }
    ];
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()
  }

  initializeData() {
    this.faultItemsService.getAllCategoryMaster().subscribe(data => {
      console.log("getAllCategoryMaster", data);
      this.categoryData = data;
      // });


      this.faultItemsService.getAllFaultItems("both").subscribe(async (data: any) => {
        let itemArray = await data;
        console.log("data", data);

        itemArray.forEach((item: any) => {
          const cat = this.categoryData.find((type: any) => type.id === item.categoryId);
          item['categoryName'] = cat ? cat.categoryName : null;

        });

        this.originalData = data as FaultItemMaster[];
        this.dataSource.data = data as FaultItemMaster[];
        this.applyFilters();
      });
    })
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;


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

  getCategoryName(element: FaultItemMaster) {
    if (this.categoryData) {
      const foundElement = this.categoryData.find((x: any) => {
        return x.id === element.categoryId;
      });
      if (foundElement) {
        return foundElement.categoryName?.toUpperCase();
      } else {
        return ' ';
      }
    } else {
      return ' ';
    }
  }

  getFaultName(element: FaultItemMaster) {
    if (this.faultData) {
      const foundElement = this.faultData.find((x: any) => {
        return x.id === element.faultType;
      });
      if (foundElement) {
        return foundElement.value?.toUpperCase();
      } else {
        return ' ';
      }
    } else {
      return ' ';
    }
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'FaultItemMaster.xlsx');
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

  truncateTitle(title: string, maxLength: number = 19) {

    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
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
      console.log("filteredData", filteredData);
      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
        })
      );
      console.log("filteredAndSearchedData", filteredAndSearchedData);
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
        const fieldValue = data[column] != null ? data[column].toString().toLowerCase() : '';
        for (const value of values) {
          // if (data[column].toLowerCase().includes(value.toLowerCase())) {
          //   found = true;
          //   break;
          // }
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


  // openActivityLog(
  //   enterAnimationDuration: string,
  //   exitAnimationDuration: string,
  //   Page: string
  // ): void {
  //   const dialogConfig = new MatDialogConfig();
  //   dialogConfig.width = '80vw';
  //   dialogConfig.maxWidth = '90vw';
  //   dialogConfig.height = '90vh';
  //   dialogConfig.maxHeight = '90vh';
  //   dialogConfig.enterAnimationDuration = enterAnimationDuration;
  //   dialogConfig.exitAnimationDuration = exitAnimationDuration;
  //   dialogConfig.disableClose = true;
  //   dialogConfig.data = {
  //     action: 'ListPage',
  //     Page: Page,
  //   };
  // }
  // const dialogRef = this.dialog.open(
  //   ActivityLogDetailComponent,
  //   dialogConfig
  // );
  // dialogRef.afterClosed().subscribe(result => {
  //   console.log(`ActivitylogDetail Dialog result: ${result}`);
  // });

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
        // this.faultItemsService.deleteItemMaster(id);
        this.faultItemsService.deleteItemMasterWithFlag(id, data);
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
      FaultItemsFormComponent,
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
const ELEMENT_DATA: FaultItemMaster[] = [
  {
    categoryId: 'string',
    faultType: 'string',
    description: 'string',
    category: '',
    status: ''
  },
];