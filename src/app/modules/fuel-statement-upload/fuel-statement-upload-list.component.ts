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
import { FuelStatementUploadService } from 'src/app/shared/services/fuel-statement-upload.service';
import {  firstValueFrom, forkJoin } from 'rxjs';
import { Timestamp } from '@angular/fire/firestore';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { PetroCardService } from '../petro-card/petro-card.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { FuelStatementVerifyEntryComponent } from './fuel-statement-verify-entry/fuel-statement-verify-entry.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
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
  fuelStatementEntryDataSource = new MatTableDataSource<any>();
  columnFilteringEnabled = false;
  originalData: any[] = [];
  displayedColumns: string[] = [        
      'Ref No',
      'Upload Date',
      'Upload Type',
      'Total Entries',
      'Total Qty',
      'Total Rate',
      'Total Amount',   
    //   'Vehicle No',
    //   'Fuel Station',
    //   'Fill Up Date',
    //   'Fuel Qty',
    //   'Fuel Rate',
    //   'Amount',
      'action'  

  ];
  //set table columns
  defaultColumns: string[] = [
    'Ref No',
    'Upload Date',
    'Upload Type',
    'Total Entries',
    'Total Qty',
    'Total Rate',
    'Total Amount',   
  //   'Vehicle No',
  //   'Fuel Station',
  //   'Fill Up Date',
  //   'Fuel Qty',
  //   'Fuel Rate',
  //   'Amount',
    'action'  

];

  fuelStatementEntryList: any = [];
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
    fuelType:any;
    petrolPumpData:any;
    filteredVehicles:any;
    filteredDrivers:any;
    drivers: any;
    petroCardData: any;
    vehicles: any;
    vehicleTypeMasterData: any;
    fuelStatementData:any;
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
      public toasterService: ToasterService,   
      private fuelStatementService:FuelStatementUploadService ,
      private vehicleService: VehicleRegisterService,  
      private petroCardsService:PetroCardService,
      public backendService:BackendService,
      private driverService:EmployeeMasterService, 
      private vendorMasterService   :VendorMasterService,
      public vtmService: VehicleTypeMasterService,  
     
     
  ) {}

  async ngOnInit(): Promise<void>  {
       this.showLoader = true;
       this.getAccessRoles();
       this.loadInitialData();      
       this.showLoader = false;    
      this.endDate = this.currentDate.toISOString().split('T')[0];
      this.startDate = new Date(this.currentDate);
      this.displayedColumns = this.defaultColumns.slice();
      this.fuelStatementEntryDataSource.paginator = this.paginator;
      Promise.all([this.getFuelStatementEntryList()])
          .then(() => {
              console.log('All data fetched successfully.');
          })
          .catch((error) => {
              console.error('Error fetching  data:', error);
          });
       
  }

  private async loadInitialData(): Promise<void> {
    this.showLoader = true;
    try {
       
        forkJoin({
            vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
            petroCards: firstValueFrom(this.petroCardsService.getAllPetroCard("Active")),
            driverList: firstValueFrom(this.driverService.getAllEmployeeMaster(undefined, "driver")),
            fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),
            fuelTypes: firstValueFrom(this.vtmService.fuelTypes$),
            vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())

        }).subscribe((res) => {           
            const vehicles = res.vehicleList;
           const petroCardData=res.petroCards;
           const drivers=res.driverList;
           this.fuelType=res.fuelTypes;
           this.vehicleTypeMasterData=res.vehicleTypeMasterData;
           this.petrolPumpData=res.fuelStationList??[];
           //vehicle data
            this.vehicles =this.filteredVehicles = vehicles ??[] ;
                //petro card data
                this.petroCardData = petroCardData ??[];           
              // drivers data
              this.filteredDrivers =this.drivers= drivers ??[];
        }) 
      
    } catch (err) {
        this.toasterService.error('Failed to load data');
    } finally {
        this.showLoader = false;
    }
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
     console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }





    async getFuelStatementEntryList() {
        try {
            this.showTableLoader = true;
            // Check if both startDate and endDate are available
            if (this.startDate && this.endDate) {
                const formattedStartDate = moment(this.startDate, 'YYYY-MM-DD')
                    .startOf('day')
                    .toDate();
                const formattedEndDate = moment(this.endDate, 'YYYY-MM-DD')
                    .endOf('day')
                    .toDate();

                let entries: any = [] = await firstValueFrom(
                    this.fuelStatementService.getFuelSatementEntries(
                        formattedStartDate,
                        formattedEndDate
                    )
                );
             
                // check if any verified record found then disable
                const updatedEntries = await Promise.all(
                    (entries ?? []).map(async (entry:any) => {
                        const verifiedData :any[]= await firstValueFrom(
                            this.fuelStatementService.getVerifiedFuelStatementById(entry.id)
                        );
                        const isVerified = (verifiedData ?? []).some((item: any) => item?.IsVerified === true);                    
                        const hasDeleteRights =  this.rights?.canDelete || this.rights?.all;
    
                        return {
                            ...entry,
                            deleteFlag:hasDeleteRights && isVerified,
                        };
                    })
                );               
             
             
                this.fuelStatementEntryList = updatedEntries??[];
                const datanew = this.preloadCellValues(updatedEntries??[]);
                this.fuelStatementEntryDataSource.data = updatedEntries;
                this.originalData = this.fuelStatementEntryDataSource.data;
                setTimeout(() => {
                this.fuelStatementEntryDataSource.paginator = this.paginator;
                this.fuelStatementEntryDataSource.sort=this.sort;
                this.fuelStatementEntryDataSource.sortingDataAccessor = (item, property) => {
                    switch (property) {
                        case 'Upload Date': return new Date((item.uploadDate as Timestamp).toDate());
                        default: return item[property];
                    }
                };
            });
                
                //  console.log(this.fuelStatementEntryList);
                this.showTableLoader = false;
            } else {
                this.toasterService.showToasterWithAction(
                    'Please select both start and end dates',
                    'Ok'
                );
                this.showTableLoader = false;
            }
        } catch (err: any) {
            this.toasterService.error('Failed to load verified entries');
            console.error(err);
        } finally {
            this.showTableLoader = false;
        }


    }

  applySearch() {
      const searchValue = this.searchValue.trim().toLowerCase();

      if (searchValue !== '') {
          // this.dataSource.data = this.originalData;
          // return;

          const filteredData =
              this.columnFilteringEnabled && this.activeFilters.length > 0
                  ? this.fuelStatementEntryDataSource.filteredData
                  : this.originalData;

          const filteredAndSearchedData = filteredData.filter((data) =>
              Object.entries(data)
                  // .filter(([key]) => !['ItemProduct_ID', 'ItemSubGroup_ID', 'InActive'].includes(key))
                  .some(([, value]) =>
                      value?.toString().toLowerCase().includes(searchValue)
                  )
          );

          console.log(filteredAndSearchedData);
          this.fuelStatementEntryDataSource.data =
              filteredAndSearchedData;
      } else {
          this.fuelStatementEntryDataSource.data = this.originalData;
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
          this.fuelStatementEntryDataSource.filter = '';
          this.fuelStatementEntryDataSource.data = this.originalData;
          this.applySearch();
          return;
      }

      this.fuelStatementEntryDataSource.filterPredicate = (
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

      this.fuelStatementEntryDataSource.filter =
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
          cell: (element: any) => `${element.refNo ?? ''}`,
          sortable: true,
          filterable: true,
          width: '120px',
      },
      {
          columnDef: 'Upload Date',
          header: 'Upload Date',
          cell: (element: any) =>
              `${this.getFormatedDate(element.uploadDate) ?? ''}`,
          sortable: true,
          filterable: true,
          width: '130px',
      }, 
     
      {
          columnDef: 'Upload Type',
          header: 'Upload Type',
          cell: (element: any) => `${element.uploadType?? ''}`,
          sortable: true,
          filterable: true,
          width: '120px',
      },
      {
        columnDef: 'Total Entries',
        header: 'Total Entries',
        cell: (element: any) => `${element.totalEntries ?? ''}`,
        sortable: true,
        filterable: true,
        width: '120px',
    },
  
            
      {
          columnDef: 'Total Qty',
          header: 'Total Qty',
          cell: (element: any) => `${element.totalQty ?? 0}`,
          sortable: true,
          filterable: true,
          width: '100px',
      },
      {
        columnDef: 'Total Rate',
        header: 'Total Rate',
        cell: (element: any) => `${element.totalRate ?? 0}`,
        sortable: true,
        filterable: true,
        width: '100px',
    },
      
      {
          columnDef: 'Total Amount',
          header: 'Total Amount',
          cell: (element: any) => `${element.totalAmount ??0 }`,
          sortable: true,
          filterable: true,
          width: '100px',
      }    
      
     
  ];


   /**
   * get values by id
   */
   getValueById(id: any, type: any) {
    switch (type) {
        case 'vehicle':
            return this.vehicles.find((res: any) => res.id === id)?.['numberPlate'] ?? '';
        case 'petrolPump':
            return this.petrolPumpData.find((res: any) => res.id === id)?.['vendorName'] ?? '';
        case 'petroCard':
            return this.petroCardData.find((res: any) => res.id === id)?.['cardNumber'] ?? '';
        case 'fuelType':
            return this.fuelType.find((res: any) => res.id === id)?.['value'] ?? '';
        default:
            return '';
    }
}

getFormatedDate(date:any){
    let newdate= new Date((date as Timestamp).toDate());
  return moment(newdate).format('DD/MM/YYYY HH:mm:ss')
  }



  openUploadFuelStatementFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
): void {
    const dialogConfig = new MatDialogConfig();   
    dialogConfig.width = '50vw';
    dialogConfig.height = '50vh';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '50vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
        action: 'create',
        rights:this.rights,     
    };

    const dialogRef = this.dialog.open(
        FuelStatementUploadEntryComponent,
        dialogConfig
    );

    dialogRef.afterClosed().subscribe((result) => {
        console.log(`Trip Incentive Input Entry  Dialog result: ${result}`);
      //  this.ngOnInit();
       this.getFuelStatementEntryList();
    });
}

  //Open Create Dialog

  openVerifyFuelStatementFormDialog(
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
          FuelStatementVerifyEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Trip Incentive Input Entry  Dialog result: ${result}`);
        //  this.ngOnInit();
         this.getFuelStatementEntryList();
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
          fuelStatementEntryList:
              this.fuelStatementEntryList.filter(
                  (res: any) =>
                      res.id ===
                      element.id
              ),
          data: element,
          id: element.id,
          refDate: element.refDate,
          refNo: element.refNo,
          rights:this.rights,       
      };

      const dialogRef = this.dialog.open(
        FuelStatementVerifyEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Diesel Posting Entry  Dialog result: ${result}`);
         // this.ngOnInit();
          this.getFuelStatementEntryList();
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
        fuelStatementEntryList:
              this.fuelStatementEntryList.filter(
                  (res: any) =>
                      res.id ===
                      element.id
              ),
          data: element,
          id: element.id,
          refDate: element.refDate,
          refNo: element.refNo,
          rights:this.rights,
      
      };

      const dialogRef = this.dialog.open(
        FuelStatementVerifyEntryComponent,
          dialogConfig
      );

      dialogRef.afterClosed().subscribe((result) => {
          console.log(`Diesel Posting Entry Dialog result: ${result}`);
         // this.ngOnInit();
         this.getFuelStatementEntryList();
      });
  }

  deleteFuelStatementEntry(element: any, action: any,page:any) {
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
              this.fuelStatementService
              .deleteFuelStatementEntry(element.refNo,element.id)
              .then(
                  (success: any) => {
                      //  console.log(success);
                      if (success) {
                          this.toasterService.showToaster(
                              'Record Deleted'
                          );
                          //  this.dialogRef.close();   
                          Promise.all([this.getFuelStatementEntryList()])
                          .then(() => {
                              console.log('All data fetched successfully.');
                          })
                          .catch((error) => {
                              console.error('Error fetching  data:', error);
                          });                  
                          this.showLoader = false;
                      }
                  },
                  (err: any) => {
                      this.toasterService.showToasterWithAction(
                          err.message
                              ? err.message
                              : 'Something went wrong',
                          'Ok'
                      );
                      this.showLoader = false;
                    
                      // this.dialogRef.close();
                  }
              );
          }
      });
  }

  exportAsExcel() {
           
    const filteredData = this.fuelStatementEntryDataSource.data.map(row => {
          const filteredRow: any = {};
          this.displayedColumns.forEach(col => {
              if(col!=='action'){
              filteredRow[col] = row[col];}
          });
          return filteredRow;
      });
 
          const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(
              filteredData
          ); //converts a DOM TABLE element to a worksheet
          const wb: XLSX.WorkBook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
 
          /* save to file */
          XLSX.writeFile(wb, 'Fuel Statement Upload Report.xlsx');
      }
    exportAsPDF() {
        const filteredData = this.fuelStatementEntryDataSource.data.map(row => {
            const filteredRow: any = {};
            this.displayedColumns.forEach(col => {
                if (col !== 'action') {
                    filteredRow[col] = row[col];
                }
            });
            return filteredRow;
        });

        if (!filteredData.length) return;

        const columns = Object.keys(filteredData[0]);

        const docDefinition: any = {
           // pageOrientation: 'landscape',
            pageMargins: [30, 30, 30, 30],
            defaultStyle: {
                fontSize: 10, // Shrink font for many columns
                margin: [0, 0, 0, 0]
            },
            content: [
                {
                    text: 'Fuel Statement Upload Report',
                    style: 'header',
                    margin: [0, 0, 0, 10]
                },
                this._table(filteredData, columns)
            ],
            styles: {
                header: {
                    fontSize: 14,
                    bold: true,
                    alignment: 'center'
                }
            }
        };

        pdfMake.createPdf(docDefinition).download('Fuel Statement Upload Report.pdf');
    }
    _table(data: any[], cols: any[]) {
        // Define specific widths for selected columns
        const columnWidthMap: Record<string, string | number> = {
            'Ref No':'auto',
            'Upload Date': 'auto',
            'Upload Type': 70,
            'Total Entries': 65,
            'Total Qty':65,
            'Total Rate': 65,
            'Total Amount': 65

        };

        // Dynamically assign width based on column name
        const colWidths = cols.map(col => {
            const key = col; // Normalize for case-insensitive match
            return columnWidthMap[key] ?? '*'; // Use mapped width or fallback to '*'
        });

        return {
            table: {
                headerRows: 1,
                widths: colWidths,
                body: this._buildTableBody(data, cols),
            },
            layout: {
                fillColor: (rowIndex: number) => (rowIndex === 0 ? '#CCCCCC' : null),
                paddingLeft: () => 2,
                paddingRight: () => 2,
                paddingTop: () => 2,
                paddingBottom: () => 2,
            }, width: '100%'
        };
    }

    _buildTableBody(data: any[], cols: any[]) {
        const body = [];

        // Define which columns should be right-aligned
        const rightAlignColumns = ['Ref No', 'Total Entries','Total Qty', 'Total Rate', 'Total Amount'];

        // Header row
        body.push(
            cols.map(col => ({ text: col, bold: true }))
        );

        // Data rows
        data.forEach(row => {
            const dataRow = cols.map(col => {
                const value = row[col];
                const formattedValue = value !== null && value !== undefined ? value.toString() : '';

                // Apply right alignment if the column is in the list
                if (rightAlignColumns.includes(col)) {
                    return {
                        text: formattedValue,
                        alignment: 'right'
                    };
                }

                return { text: formattedValue, alignment: 'left' };
            });

            body.push(dataRow);
        });

        return body;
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
              (item: any) => item.id === element.id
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
              this.getFuelStatementEntryList();
          }
      }
  }

  onEndDateChange(event: any, type: any) {
      if (event.value !== null) {
          // Set the end date
          this.endDate = moment(event.value).toDate();

          // Call the API only if both dates are set
          if (this.startDate && this.endDate) {
              this.getFuelStatementEntryList();
          }
      }
  }

  truncateString(str: string, maxLength: number): string {
      return str.length > maxLength ? str.slice(0, maxLength) + '...' : str;
  }

     /**
   *get activity log for fuel statement entry
   */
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
}




