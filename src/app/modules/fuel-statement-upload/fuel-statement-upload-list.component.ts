import { Component, ElementRef, ViewChild } from '@angular/core';
import * as moment from 'moment';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { FuelStatementUploadEntryComponent } from './fuel-statement-upload-entry/fuel-statement-upload-entry.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';

export const MY_FORMATS = {
    parse: {
        dateInput: 'DD/MM/YYYY',
    },
    display: {
        dateInput: 'DD/MM/YYYY',
        monthYearLabel: 'MMM YYYY',
    },
  };
  
@Component({
  selector: 'app-fuel-statement-upload-list',
  templateUrl: './fuel-statement-upload-list.component.html',
  styleUrls: ['./fuel-statement-upload-list.component.scss'],
  providers: [
    {
        provide: DateAdapter,
        useClass: MomentDateAdapter,
        deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
],
})
export class FuelStatementUploadListComponent {



  searchValue = '';
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  creditDieselEntryDataSource = new MatTableDataSource<any>();
  columnFilteringEnabled = false;
  originalData: any[] = [];
  displayedColumns: string[] = [        
      'Ref No',
      'Ref Date',
      'Vehicle No',
      'Fill Up Date',
      'Diesel Qty',
      'Amount' ,
      'action'

  ];
  //set table columns
  defaultColumns: string[] = [
    'Ref No',
    'Ref Date',
    'Vehicle No',
    'Fill Up Date',
    'Diesel Qty',
    'Amount' ,
    'action'  
  ];
  creditDieselEntryList: any = [];
  columnConfigsToShow: any = [];
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  companyId:any;
  financialYearId:any;
  currentBranchID :any;
  showTableLoader=false;
  rights:any;
  showLoader = false;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  accountingBranchID: any=0;
  FinancialYearList: any;
  currentFinancialYear: any;
  drop(event: CdkDragDrop<string[]>) {
      moveItemInArray(
          this.displayedColumns,
          event.previousIndex,
          event.currentIndex
      );
  }
  constructor(
      public dialog: MatDialog,
      public rolesBasedAuthService:RolesBasedAuthService,
      public authService:AuthService,
      // public dieselEntryService: DieselEntryService,
      public toasterService: ToasterService,     
  
     
     
  ) {}

  async ngOnInit(): Promise<void>  {
       this.showLoader = true;
       this.getAccessRoles()
      //   const rights = await this.authService.getPageRights(
      //     "Operations", "Diesel Posting Entry"
      // );
      // console.log(rights);
      // this.rights=rights
      // if (!rights[3]) {
      //     this.showLoader = false;
      //     this.router.navigate(['/login']);
      //     return;
      // }
       this.showLoader = false;
    
      this.endDate = this.currentDate.toISOString().split('T')[0];
      this.startDate = new Date(this.currentDate);
      this.displayedColumns = this.defaultColumns.slice();
      this.creditDieselEntryDataSource.paginator = this.paginator;
      Promise.all([this.getdieselEntryList()])
          .then(() => {
              console.log('All billing data fetched successfully.');
          })
          .catch((error) => {
              console.error('Error fetching billing data:', error);
          });
       
  }

  async getAccessRoles() {
    try {   
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'fuel',
          'Fuel Statement Upload',
        );
     const rights = data[0];
      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});

      this.rights = flattenedArray;
     // console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }





  getdieselEntryList() {
        // this.showTableLoader=true;
      // Check if both startDate and endDate are available
      if (this.startDate && this.endDate) {
          // const formattedStartDate = moment(this.startDate).format(
          //     'YYYY-MM-DD'
          // );
          // const formattedEndDate = moment(this.endDate).format('YYYY-MM-DD');
            const formattedStartDate = moment(this.startDate, 'YYYY-MM-DD')
                .startOf('day')
                .toDate();
            const formattedEndDate = moment(this.endDate, 'YYYY-MM-DD')
                .endOf('day')
                .toDate();
          // this.dieselEntryService
          //     .getCreditDieselVerificationHelper(
          //         formattedStartDate,
          //         formattedEndDate,
          //         this.companyId, 
          //         this.accountingBranchID,                 
          //         this.financialYearId
          //     )
          //     .subscribe({
          //         next: (data: any) => {
          //             console.log(data);
          //             const datanew = this.preloadCellValues(data.data);
          //           //  console.log(data.data);
          //             this.creditDieselEntryList = data.data;
          //             this.creditDieselEntryDataSource.data = data.data;
          //             this.originalData =
          //                 this.creditDieselEntryDataSource.data;
          //             this.creditDieselEntryDataSource.paginator =
          //                 this.paginator;
          //             console.log(this.creditDieselEntryList);
          //         },
          //         error: (err: any) => {
          //             this.toasterService.showToasterWithAction(
          //                 err.message ? err.message : 'Something went wrong',
          //                 'Ok'
          //             );
          //                this.showTableLoader=false;
          //         },
          //         complete: () => {
          //             //   this.loading = false;
          //                this.showTableLoader=false;
          //         },
          //     });
      } else {
          this.toasterService.showToasterWithAction(
              'Please select both start and end dates',
              'Ok'
          );
             this.showTableLoader=false;
      }
  }

  applySearch() {
      const searchValue = this.searchValue.trim().toLowerCase();

      if (searchValue !== '') {
          // this.dataSource.data = this.originalData;
          // return;

          const filteredData =
              this.columnFilteringEnabled && this.activeFilters.length > 0
                  ? this.creditDieselEntryDataSource.filteredData
                  : this.originalData;

          const filteredAndSearchedData = filteredData.filter((data) =>
              Object.entries(data)
                  // .filter(([key]) => !['ItemProduct_ID', 'ItemSubGroup_ID', 'InActive'].includes(key))
                  .some(([, value]) =>
                      value?.toString().toLowerCase().includes(searchValue)
                  )
          );

          console.log(filteredAndSearchedData);
          this.creditDieselEntryDataSource.data =
              filteredAndSearchedData;
      } else {
          this.creditDieselEntryDataSource.data = this.originalData;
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
          this.displayedColumns.splice(
              this.displayedColumns.length - 1,
              0,
              col
          );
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
      if (event.key === 'Enter') {
          event.preventDefault();
          const value = (event.target as HTMLInputElement).value;
          console.log('value', value);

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
          this.creditDieselEntryDataSource.filter = '';
          this.creditDieselEntryDataSource.data = this.originalData;
          this.applySearch();
          return;
      }

      this.creditDieselEntryDataSource.filterPredicate = (
          data: any,
          filter: string
      ) => {
          const filters = JSON.parse(filter) as {
              column: string;
              values: string[];
          }[];

          for (const filterItem of filters) {
              const { column, values } = filterItem;
              let found = false;

              for (const value of values) {
                  if (
                      data[column].toLowerCase().includes(value.toLowerCase())
                  ) {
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

      this.creditDieselEntryDataSource.filter =
          JSON.stringify(activeFilters);
      // this.vtmService.testQuery();
      // this.vtmService.createFilterQuery(this.filters);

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

  columnConfigs: ColumnConfig[] = [
      {
          columnDef: 'Ref No',
          header: 'Ref No',
          cell: (element: any) => `${element.RefNo ?? ''}`,
          sortable: true,
          filterable: true,
          width: '120px',
      },
      {
          columnDef: 'Ref Date',
          header: 'Ref Date',
          cell: (element: any) =>
              `${moment.utc(element.RefDate).format('DD/MM/YYYY') ?? ''}`,
          sortable: true,
          filterable: true,
          width: '130px',
      },       
      {
          columnDef: 'Vehicle No',
          header: 'Vehicle No',
          cell: (element: any) => `${element.VehicleNo ?? ''}`,
          sortable: true,
          filterable: true,
          width: '120px',
      },
       {
          columnDef: 'Fill Up Date',
          header: 'Fill Up Date',
          cell: (element: any) => `${moment.utc(element.FillUpDate).format('DD/MM/YYYY') ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
      },       
      {
          columnDef: 'Diesel Qty',
          header: 'Diesel Qty',
          cell: (element: any) => `${element.DieselQuantity ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
      },
      {
          columnDef: 'Amount',
          header: 'Amount',
          cell: (element: any) => `${element.Amount ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
      }
      
     
  ];

  //Open Create Dialog

  openCreateFormDialog(
      enterAnimationDuration: string,
      exitAnimationDuration: string
  ): void {
      const dialogConfig = new MatDialogConfig();
      // dialogConfig.scrollStrategy = this.scrollStrategy;
      dialogConfig.width = '95vw';
      dialogConfig.height = '95vh';
      dialogConfig.maxWidth = '95vw';
      dialogConfig.maxHeight = '95vh';
      dialogConfig.enterAnimationDuration = enterAnimationDuration;
      dialogConfig.exitAnimationDuration = exitAnimationDuration;
      dialogConfig.disableClose = true;
      dialogConfig.data = {
          action: 'create',
          rights:this.rights,
         currentFinancialYear:  this.currentFinancialYear 
      };

      const dialogRef = this.dialog.open(
          FuelStatementUploadEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Trip Incentive Input Entry  Dialog result: ${result}`);
        //  this.ngOnInit();
         this.getdieselEntryList();
      });
  }

  openEditFormDialog(
      enterAnimationDuration: string,
      exitAnimationDuration: string,
      element: any,
      action: any
  ): void {
      const dialogConfig = new MatDialogConfig();
      // dialogConfig.scrollStrategy = this.scrollStrategy;
      dialogConfig.width = '95vw';
      dialogConfig.height = '95vh';
      dialogConfig.maxWidth = '95vw';
      dialogConfig.maxHeight = '95vh';
      dialogConfig.enterAnimationDuration = enterAnimationDuration;
      dialogConfig.exitAnimationDuration = exitAnimationDuration;
      dialogConfig.disableClose = true;
      dialogConfig.data = {
          action: 'edit',
          // creditDieselEntryList:
          //     this.creditDieselEntryList.filter(
          //         (res: any) =>
          //             res.VerificationID ===
          //             element.VerificationID
          //     ),
          data: element,
          id: element.VerificationID,
          refDate: element.RefDate,
          refNo: element.RefNo,
          rights:this.rights,
          currentFinancialYear:  this.currentFinancialYear 
      };

      const dialogRef = this.dialog.open(
        FuelStatementUploadEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Diesel Posting Entry  Dialog result: ${result}`);
         // this.ngOnInit();
          this.getdieselEntryList();
      });
  }

  openViewFormDialog(
      enterAnimationDuration: string,
      exitAnimationDuration: string,
      element: any,
      action: any
  ): void {
      const dialogConfig = new MatDialogConfig();
      // dialogConfig.scrollStrategy = this.scrollStrategy;
      dialogConfig.width = '95vw';
      dialogConfig.height = '95vh';
      dialogConfig.maxWidth = '95vw';
      dialogConfig.maxHeight = '95vh';
      dialogConfig.enterAnimationDuration = enterAnimationDuration;
      dialogConfig.exitAnimationDuration = exitAnimationDuration;
      dialogConfig.disableClose = true;
      dialogConfig.data = {
          action: 'view',
          // creditDieselEntryList:
          //     this.creditDieselEntryList.filter(
          //         (res: any) =>
          //             res.VerificationID ===
          //             element.VerificationID
          //     ),
          data: element,
          id: element.VerificationID,
          refDate: element.RefDate,
          refNo: element.RefNo,
          rights:this.rights,
          currentFinancialYear:  this.currentFinancialYear 
      };

      const dialogRef = this.dialog.open(
        FuelStatementUploadEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Diesel Posting Entry Dialog result: ${result}`);
         // this.ngOnInit();
         this.getdieselEntryList();
      });
  }

  deleteDieselEntryPosting(element: any, action: any) {
      // Show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(
          ConfirmationDialogComponent,
          {
              width: '350px',
              enterAnimationDuration,
              exitAnimationDuration,
              data: {
                  title: 'Are you sure?',
                  message: 'Do you want to delete the record?',
                  confirmButtonText: 'Yes',
                  cancelButtonText: 'No',
              },
          }
      );
      consfirmDialogRef.afterClosed().subscribe((result) => {
          if (result) {
              console.log(element);
              // this.dieselEntryService
              //     .deleteDieselEntryPosting(element.VerificationID)
              //     .then(
              //         (success: any) => {
              //             console.log(success);

              //             if (success) {
              //                 this.toasterService.showToaster(
              //                     'Record Deleted'
              //                 );
              //                 // const activitydata = {
              //                 //     BranchID: this.currentBranchID,
              //                 //     UserId: this.authService.currentUserValue?.id,
              //                 //     PageUrl: '/Inwards/CreditDieselEntry.aspx',
              //                 //     ActivityType: 'Delete',
              //                 //     Activity:
              //                 //         'Ref No: ' +
              //                 //         `${element.RefNo}` +
              //                 //         ' C: ' +
              //                 //         ` ${this.companyId}`,
              //                 //     ActivityDateTime: this.currentDate,
              //                 // };
              
              //                 // this.activityLogService
              //                 //     .addActivity(activitydata)
              //                 //     .then((res) => {
              //                 //         console.log('activity added');
              //                 //     });
              //                // this.ngOnInit();
              //                 this.getdieselEntryList();
              //             }
              //         },
              //         (err) => {
              //             this.toasterService.showToasterWithAction(
              //                 err.message
              //                     ? err.message
              //                     : 'Something went wrong',
              //                 'Ok'
              //             );
              //         }
              //     );
          }
      });
  }

  // exportAsExcel() {
  //     const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //         this.table.nativeElement
  //     ); //converts a DOM TABLE element to a worksheet
  //     const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //     XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //     /* save to file */
  //     XLSX.writeFile(wb, 'Tyre Size.xlsx');
  // }

  // exportAsPDF() {
  //     const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
  //         this.table.nativeElement
  //     ); //converts a DOM TABLE element to a worksheet
  //     const wb: XLSX.WorkBook = XLSX.utils.book_new();
  //     XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  //     /* save to file */
  //     const json = XLSX.utils.sheet_to_json(ws);
  //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
  //     const docDefinition: any = {
  //         pageSize: 'A4',
  //         content: [
  //             { text: 'Item Product', style: 'header' },
  //             this._table(json, Object.getOwnPropertyNames(json[0])),
  //         ],
  //     };
  //     pdfMake.createPdf(docDefinition).download('Item Product' + '.pdf');
  // }

  _buildTableBody(data: any[], cols: any[]) {
      const body = [];
      body.push(cols);

      data.forEach(function (row: { [x: string]: { toString: () => any } }) {
          // reg obj doesn't have forEach
          const dataRow: any[] = [];
          cols.forEach(function (column: string | number) {
              dataRow.push(row[column]?.toString());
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

  preloadCellValues(data: any) {
      return [data].map((activityData: any) => {
          const reportData = { ...activityData };
          const allRows = [...data]; // Make a shallow copy to avoid modifying the original data
          const columns = this.displayedColumns;
          console.log('columns', columns);
          if (columns) {
              const columnConfigs = this.columnConfigs.filter((res: any) =>
                  this.displayedColumns.includes(res?.columnDef)
              );

              allRows.forEach((row: any, rowIndex: number) => {
                  //  console.log(`Processing row ${rowIndex}`, row);
                  columnConfigs.forEach((column: any) => {
                      this.getCellValue(column, row, data);
                  });
                  // console.log(`after Processing row ${rowIndex}`, row);
              });
          }
          console.log('preloadData', reportData);
          return reportData;
      });
  }

  getCellValue(column: any, element: any, data: any) {
      if (this.displayedColumns.includes(column.columnDef)) {
          const value = column?.cell ? column.cell(element) : '';
          const actualValue =
              value === undefined ||
              value === null ||
              value === 'undefined' ||
              value === 'null' ||
              value === ''
                  ? ''
                  : value;

          // Fixing the findIndex problem by using a unique identifier (e.g., 'id')
          const index = data.findIndex(
              (item: any) => item.CreditDieselEntryID === element.CreditDieselEntryID
          ); // Assuming each element has an 'id'
          //console.log(index);
          if (index !== -1) {
              // Instead of mutating data directly, create a new array or object
              data[index] = {
                  ...data[index],
                  [column.columnDef]: actualValue,
              }; // Updating the specific column value
          }

          return actualValue;
      }

      const value = column?.cell ? column.cell(element) : '';
      return value === undefined ||
          value === null ||
          value === 'undefined' ||
          value === 'null' ||
          value === ''
          ? ''
          : value;
  }

  onStartDateChange(event: any, type: any) {
      if (event.value !== null) {
          // Set the start date
          this.startDate = moment(event.value).toDate();

          // Call the API only if both dates are set
          if (this.startDate && this.endDate) {
              this.getdieselEntryList();
          }
      }
  }

  onEndDateChange(event: any, type: any) {
      if (event.value !== null) {
          // Set the end date
          this.endDate = moment(event.value).toDate();

          // Call the API only if both dates are set
          if (this.startDate && this.endDate) {
              this.getdieselEntryList();
          }
      }
  }

  truncateString(str: string, maxLength: number): string {
      return str.length > maxLength ? str.slice(0, maxLength) + '...' : str;
  }

  // getDeleteFlag(element: any) {
  //     let deleteFlag: boolean = false;
  //     let data = this.creditDieselEntryList.find(
  //         (res: any) =>
  //             res.TripIncentiveInputEntryID ===
  //                 element.TripIncentiveInputEntryID &&
  //             res.AssignedFlag === true
  //     );
  //    // console.log(data);
  //     if (data) {
  //         deleteFlag = true;
  //     }

  //     return deleteFlag;
  // }
}




