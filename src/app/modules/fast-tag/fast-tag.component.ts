import { Component, ElementRef, ViewChild } from '@angular/core';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { FastTag } from 'src/app/shared/interfaces/petro-card';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { Timestamp } from '@angular/fire/firestore';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { FasttagFormComponent } from './fasttag-form/fasttag-form.component';
import { FastTagService } from './fast-tag.service';
import { forkJoin, firstValueFrom } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-fast-tag',
  templateUrl: './fast-tag.component.html',
  styleUrls: ['./fast-tag.component.scss']
})
export class FastTagComponent {
  displayedColumns: string[] = [];
  getAccessRole: any;
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  // bankData: any = [{
  //   id: '011',
  //   bankName: "HDFC"
  // }, {
  //   id: '022',
  //   bankName: "SBI"
  // }];
  bankData: any[] = [];
  allBankData: any[] = [];
  dataSource = new MatTableDataSource<FastTag>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: FastTag[] = [];
  searchValue = '';
  // set table columns
  columnConfigs: ColumnConfig[] = [];
  vendorData: any[] = [];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  constructor(
    public dialog: MatDialog,
    private vendorMasterService: VendorMasterService,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public fastTagService: FastTagService,
    public createFormDialogRef: MatDialogRef<FasttagFormComponent>,
    private backendService:BackendService
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  //set table default columns
  defaultColumns: string[] = [
    'fastTagId',
    'bankName',
    // 'linkedBank',
    'issuingDate',
    'expiryDate',
    'openingBalance',
    'cardStatus',
    'status',
    'action',
  ];

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit() {
    this.getAccessRoles()
    this.initializeData();
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;


    this.columnConfigs = [
      {
        columnDef: 'fastTagId',
        header: 'FastTag Id',
        cell: (element: FastTag) => `${element.fastTagId}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'linkedBank',
      //   header: 'Bank Name',
      //   // cell: (element: FastTag) => `${element.linkedBank}`,
      //   cell: (element: FastTag) => {
      //     let bank = this.bankData.find((x: any) => x.id === element.linkedBank)
      //     return bank ? bank.bankName : '-'
      //   },
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      {
        columnDef: 'bankName',
        header: 'Bank Name',
        cell: (element: FastTag) => `${element.bankName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'expiryDate',
        header: 'Expiry Date',
        cell: (element: FastTag) => {
          const date: any = element.expiryDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'issuingDate',
        header: 'Issuing Date',
        cell: (element: FastTag) => {
          const date: any = element.issuingDate;
          if (date && date instanceof Timestamp) {
            return this.formatDate(date.toDate());
          } else return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'openingBalance',
        header: 'Opening Balance',
        cell: (element: FastTag) => `${element.openingBalance}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'closingBalance',
        header: 'Closing Balance',
        cell: (element: FastTag) => `${element.closingBalance}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'cardStatus',
        header: 'Card Status',
        cell: (element: FastTag) =>
          element.cardStatus === 'active'
            ? 'Active'
            : element.cardStatus === 'expired'
              ? 'Expired'
              : 'Lost / Stolen',
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'status',
        header: 'Status',
        cell: (element: FastTag) => `${element.status}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
    ];
  }

 async initializeData() {
    forkJoin({
      banks: firstValueFrom(this.fastTagService.getAllBanksData()),
    }).subscribe({
      next: ({ banks }) => {
        console.log("banks", banks);

        this.bankData = banks
        this.allBankData = banks

        this.fastTagService.getAllFastTag('both').subscribe(async(data: any) => {
          let itemArray = data
          await this.updateFieldName(itemArray)

          itemArray.forEach((item: any) => {
            const bank = this.bankData.find((x: any) => x.id === item.linkedBank);
            item['bankName'] = bank ? bank.value : null
          })


          this.originalData = data as FastTag[];
          this.dataSource.data = data as FastTag[];
        })


      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }


  async updateFieldName(data: any) {
    console.log("updateFieldName",data)
    const itemsToUpdate = data.filter((item:any) => item.isSampleMode === 'On');
    let updateData = {isSampleMode :  'both'};
    itemsToUpdate.forEach(async(item:any) => {
      console.log("itemsToUpdate",item.id)
      await this.backendService.updateSpecificKeyDocument('fastTagMaster', item.id, updateData);
    });
  }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'fuel',
          'FastTag',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(FasttagFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardForm Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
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
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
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
    const dialogRef = this.dialog.open(FasttagFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`FasttagFormComponent Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '70vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      title: 'entry',
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(FasttagFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`FasttagFormComponent Dialog result: ${result}`);
    });
  }

  // deleteRecord(id: string, name: string) {
  deleteRecord(id: string, element: any) {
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
        // this.fastTagService.deleteFastTag(id, name);
        this.fastTagService.deleteFastTagWithFlag(id, element);
      }
    });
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
    XLSX.writeFile(wb, 'FastTag.xlsx');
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
        { text: 'Petro Card', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Petro Card' + '.pdf');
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

  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    if (cellValue === 'Expired' || cellValue === 'Delete') {
      return 'text-soft-danger';
    } else if (cellValue === 'Active') {
      return 'text-soft-success';
      // } else {
    } else if (cellValue === 'Inactive') {
      return 'text-soft-dark';
    } else {
      return 'text-soft-warning';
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

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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
}
