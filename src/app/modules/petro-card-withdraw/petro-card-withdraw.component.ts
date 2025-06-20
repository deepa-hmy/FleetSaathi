import { Component, ElementRef, ViewChild } from '@angular/core';
import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Timestamp } from '@angular/fire/firestore';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { PetroCardRecharge } from 'src/app/shared/interfaces/petro-card';
import { PetroCardService } from '../petro-card/petro-card.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { PetroCardWithdrawFormComponent } from './petro-card-withdraw-form/petro-card-withdraw-form.component';
import { PetroCardWithdrawService } from './petro-card-withdraw.service';


@Component({
  selector: 'app-petro-card-withdraw',
  templateUrl: './petro-card-withdraw.component.html',
  styleUrls: ['./petro-card-withdraw.component.scss']
})
export class PetroCardWithdrawComponent {
   displayedColumns: string[] = [];
    activeFilters: { column: string; values: string[] }[] = [];
    columnFilteringEnabled = false;
    scrollStrategy: ScrollStrategy;
    dataSource = new MatTableDataSource<PetroCardRecharge>();
    filters: { [key: string]: string[] } = {};
    filteredData = [];
    employees = [];
    originalData: PetroCardRecharge[] = [];
    getAccessRole: any;
    searchValue = '';
    // set table columns
    columnConfigs: ColumnConfig[] = [];
    petroCards: any[] = [];
    @ViewChild(MatPaginator) paginator: MatPaginator;
    @ViewChild(MatSort) sort: MatSort;
    @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
    constructor(
      public dialog: MatDialog,
      private petroCardService: PetroCardService,
      private petroCardWithdrawService: PetroCardWithdrawService,
      private readonly scrollStrategyOptions: ScrollStrategyOptions,
      public createFormDialogRef: MatDialogRef<PetroCardWithdrawFormComponent>,
      public rolesBasedAuthService: RolesBasedAuthService,
      public authService: AuthService,
    ) {
      this.scrollStrategy = this.scrollStrategyOptions.noop();
    }
  
    //set table default columns
    defaultColumns: string[] = [
      'referenceNumber',
      'referenceDate',
      // 'petroCardNumber',
      'petroCard',
      'withdrawDate',
      'amount',
      'withDrawName',
      'action',
    ];
  
    // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
   async ngOnInit() {
     await this.getAccessRoles()
     await this.getEmployeeData();
     await this.getAllActivePetroCards()
      this.displayedColumns = this.defaultColumns.slice();
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
  
  
      this.columnConfigs = [
        {
          columnDef: 'referenceNumber',
          header: 'Reference Number',
          cell: (element: PetroCardRecharge) => `${element.referenceNumber}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'referenceDate',
          header: 'Reference Date',
          cell: (element: PetroCardRecharge) => {
            const date: any = element.referenceDate;
            if (date && date instanceof Timestamp) {
              return this.formatDate(date.toDate());
            } else return '-';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'petroCard',
          header: 'Petro Card Number',
          cell: (element: PetroCardRecharge) => `${element.petroCard}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'withdrawDate',
          header: 'Withdraw Date',
          cell: (element: any) => {
            const date: any = element.withdrawDate;
            if (date && date instanceof Timestamp) {
              return this.formatDate(date.toDate());
            } else return '-';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'amount',
          header: 'Amount',
          cell: (element: PetroCardRecharge) => `${element.amount}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        // {
        //   columnDef: 'status',
        //   header: 'Status',
        //   cell: (element: PetroCardRecharge) => `${element.status}`,
        //   sortable: true,
        //   filterable: true,
        //   width: '100px',
        // },
        {
          columnDef: 'withDrawName',
          header: 'withDraw By',
          cell: (element: any) => `${element.withDrawName}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'remarks',
          header: 'Remarks',
          cell: (element: PetroCardRecharge) => `${element.remarks}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
      ];
    }
  
    getEmployeeData(){
      this.petroCardWithdrawService.getAllEmployee().subscribe((data: any) => {
        console.log("getAllEmployee",data)
        this.employees = data;
      })
    }
    getAllActivePetroCards() {
      this.petroCardService.getAllPetroCard().subscribe((data: any) => {
        this.petroCards = data;
        this.getDatasourceData()
      });
    }
  
    getDatasourceData() {
      this.petroCardWithdrawService
        .getAllPetroCardWithdraw("both")
        .subscribe((data: any) => {
          console.log("data from DB", data);
          let itemArray = data
  
          itemArray.forEach((item: any) => {
            const card = this.petroCards.find((x: any) => x.id === item.petroCardNumber);
            const employee = this?.employees?.find((x: any) => x.id === item.withDrawBy);
            item['petroCard'] = card ? card.cardNumber : null
            item['withDrawName'] = employee ? employee?.['name'] : null
          })

          console.log('itemArray', itemArray);
          console.log('data', data);
  
          this.originalData = data as PetroCardRecharge[];
          this.dataSource.data = data as PetroCardRecharge[];
          this.applyFilters();
        });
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
      const dialogRef = this.dialog.open(
        PetroCardWithdrawFormComponent,
        dialogConfig
      );
      dialogRef.afterClosed().subscribe(result => {
        console.log(`PetroCardRechargeForm Dialog result: ${result}`);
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
      const dialogRef = this.dialog.open(
        PetroCardWithdrawFormComponent,
        dialogConfig
      );
      dialogRef.afterClosed().subscribe(result => {
        console.log(`PetroCardRechargeForm Dialog result: ${result}`);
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
      };
  
      const dialogRef = this.dialog.open(
        PetroCardWithdrawFormComponent,
        dialogConfig
      );
  
      dialogRef.afterClosed().subscribe(result => {
        console.log(`PetroCardRechargeForm Dialog result: ${result}`);
      });
    }
  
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
          // this.petroCardWithdrawService.deletePetroCardRecharge(id, name);
          this.petroCardWithdrawService.deletePetroCardWithdraweWithFlag(id, element);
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
      XLSX.writeFile(wb, 'PetroCardRecharge.xlsx');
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
          { text: 'Petro Card Recharge', style: 'header' },
          this._table(json, Object.getOwnPropertyNames(json[0])),
        ],
      };
      pdfMake.createPdf(docDefinition).download('Petro Card Recharge' + '.pdf');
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
  
    async getAccessRoles() {
      try {
        console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);
  
        const data: any =
          await this.rolesBasedAuthService.getRolesBasedAuthorization(
            this.authService.userSubject.getValue()?.uid as string,
            'fuel',
            'petroCardRecharge',
          );
        this.getAccessRole = data[0];
        console.log("roleBasedAuthData", data);
      } catch (error) {
        console.log('error while fetching data');
      }
    }
  
    getBadgeColor(cellValue: string) {
      // Define different colors for each option
      if (cellValue === 'Active') {
        return 'text-soft-success';
        // } else {
      } else if (cellValue === 'Inactive') {
        return 'text-soft-danger';
      } else {
        // return 'text-soft-warning';
        return 'text-soft-dark';
      }
    }
  
    truncateTitle(title: string, maxLength: number = 19) {
      return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    }
}
