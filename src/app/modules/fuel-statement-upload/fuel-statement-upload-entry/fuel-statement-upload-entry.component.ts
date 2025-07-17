import { SelectionModel } from '@angular/cdk/collections';
import { Component, ElementRef, Inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import * as moment from 'moment';
import { firstValueFrom, forkJoin } from 'rxjs';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import * as XLSX from 'xlsx';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { FuelStatementUploadService } from 'src/app/shared/services/fuel-statement-upload.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { TripScheduleService } from '../../trip/trip-schedule/trip-schedule.service.spec';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { Timestamp } from '@angular/fire/firestore';
import { letterSpacing } from 'html2canvas/dist/types/css/property-descriptors/letter-spacing';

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
  selector: 'app-fuel-statement-upload-entry',
  templateUrl: './fuel-statement-upload-entry.component.html',
  styleUrls: ['./fuel-statement-upload-entry.component.scss'],
  providers: [
    {
        provide: DateAdapter,
        useClass: MomentDateAdapter,
        deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
],
})
export class FuelStatementUploadEntryComponent  implements OnInit {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild('fileInput') fileInput: ElementRef;
  @ViewChild('autoVehicle') autoVehicle: ElementRef;
   @ViewChild(MatSort) sort: MatSort;



  // Form setup
  dieselForm: FormGroup;
  showLoader = false;
  
  hasChange = false;
  // Table setup
  displayedColumns: string[] = [
      'select',
      'VehicleNo',
      'PetrolPumpName',
      'DieselQuantity',
      'Rate',
      'Amount',
      'RefDate', 
      'PaymentMode',
      'OdometerReading' ,   
      'IsVerified',
  ];

  // Data management
  allEntries: any[] = [];
  filteredEntries = new MatTableDataSource<any>([]);
  selection = new SelectionModel<any>(true, []);
  vehicles: any[] = [];
  drivers:any[]=[];
  filteredVehicles: any = [];
  filteredDrivers:any=[];
  vehicleFilter: any;
  driverFilter:any;
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date(this.currentDate);
  petrolPumpData: any = [];
  petroCardData:any=[];
  filteredPetroCardData:any=[];
  currentBranchID: any = 0;
  companyID: any = 0;
  financialYearID: any = 0;
  action: any;
  rights: any;
  accountingBranchID: any = 0;
  FinancialYearList: any = [];
    petroCardFilter: any=0;
    driverId: any=0;
    vehicleId: any=0;
    petroCardId: any=0;

  constructor(
      private fb: FormBuilder,
      public dialogRef: MatDialogRef<FuelStatementUploadEntryComponent>,
      private dialog: MatDialog,
      private vehicleService: VehicleRegisterService,     
      private toasterService: ToasterService,
      private fuelStatementService:FuelStatementUploadService,
      private petroCardsService:PetroCardService,
      public backendService:BackendService,
      private driverService:EmployeeMasterService, 
      private vendorMasterService   :VendorMasterService,
      @Inject(MAT_DIALOG_DATA) public data: any
  ) {
       if (data) {
           this.action = this.data.action;
           this.rights = this.data.rights;
           this.startDate = this.data.currentFinancialYear
               ? new Date(this.data.currentFinancialYear.StartingPeriod)
               : new Date(this.currentDate);
          this.endDate= new Date(this.currentDate);
       }
   
  }

  async ngOnInit():Promise< void >{      
      this.initializeForm();         
      this.loadInitialData();

      
  }



  /**
   * Initializes the form controls
   */
  private initializeForm(): void {
      this.dieselForm = this.fb.group({
          vehicleFilter: [''],
          driverFilter:[''],
          petroCardFilter:[''],
          startDate: [this.startDate],
          endDate: [this.endDate],
          refDate: [this.currentDate],
      });
  }

 async loadData() :Promise<void> {
      if (this.data.action === 'create') {
        await  this.loadDieselEntries();
      } else {
        await  this.loadDieselVerificationEntryData();
      }
  }

  async loadDieselVerificationEntryData() {
     // this.dieselForm.patchValue({ refDate: moment.utc(this.data.refDate)});
      // let filteredCreditDieselEntryList = this.data.creditDieselEntryList;
        // let entries = await firstValueFrom(
        //   this.dieselService.getDieselVerificationEntryByID(this.data.id              
        //   )
     // );
     // let filteredCreditDieselEntryList = entries.data;
      // this.filteredEntries = new MatTableDataSource(
      //     filteredCreditDieselEntryList
      // );
      // setTimeout(() => {
      //     filteredCreditDieselEntryList.forEach((item: any, index: any) => {
      //         this.selection.select(item);
      //     });
      //     this.filteredEntries.paginator = this.paginator;             
      //      this.filteredEntries.sort = this.sort;
      //          this.filteredEntries.sortingDataAccessor = (
      //                   item,
      //                   property
      //               ) => {
      //                   switch (property) {
      //                       case 'RefDate':
      //                           return new Date(item.FillUpDate);
      //                       default:
      //                           return item[property];
      //                   }
      //               };

      // });
  }

  /**
   * Loads initial data including vehicles and existing diesel entries
   */
  private async loadInitialData(): Promise<void> {
      this.showLoader = true;
      try {
         
          forkJoin({
              vehicleList: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser("Active")),
              petroCards: firstValueFrom(this.petroCardsService.getAllPetroCard("Active")),
              driverList: firstValueFrom(this.driverService.getAllEmployeeMaster(undefined, "driver")),
              fuelStationList: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active'),

          }).subscribe((res) => {           
              const vehicles = res.vehicleList;
             const petroCardData=res.petroCards;
             const drivers=res.driverList;
             this.petrolPumpData=res.fuelStationList??[];
             //vehicle data
              this.vehicles =this.filteredVehicles= vehicles ? vehicles
            //   .filter(
            //           (res: any) =>
            //               (res.ownerShipType === 'OWNED' ||
            //                   res.ownerShipType === 'ATTACHED')                      
            //       )
                  .sort((a: any, b: any) => {
                      return a.numberPlate.localeCompare(b.numberPlate);
                  }):[];

                  //petro card data
                  this.petroCardData = petroCardData ? petroCardData
                  .sort((a: any, b: any) => {
                    return a.cardNumber.localeCompare(b.cardNumber);
                }):[];
                this.dieselForm.get('petroCardFilter')?.disable();
                // drivers data
                this.filteredDrivers =this.drivers= drivers ? drivers
                .sort((a: any, b: any) => {
                  return a.name.localeCompare(b.name);
              }):[];
          })    

        
          await this.loadData();
      } catch (err) {
          this.toasterService.error('Failed to load vehicles');
      } finally {
          this.showLoader = false;
      }
  }

  /**
   * Loads diesel entries from the service
   */
private async loadDieselEntries(): Promise<void> {
  try {
      this.showLoader = true;

      const startMoment = moment(this.startDate, 'DD/MM/YYYY')
          .startOf('day')
          .toDate();
      const endMoment = moment(this.endDate, 'DD/MM/YYYY')
          .endOf('day')
          .toDate();

      let entries:any=[] = await firstValueFrom(
          this.fuelStatementService.getPendingForVerificationEntries(
              startMoment,
              endMoment ,this.vehicleFilter?this.vehicleId:0           
          )
      );
     // const vehicleNo = this.vehicleFilter;
    
      const dieselData = entries? entries.sort((a: any, b: any) => {
                return (
                    new Date(a.fuelDate).getTime() -
                    new Date(b.fuelDate).getTime()
                );
            })
          : [];
    //   if (vehicleNo) {
    //       this.allEntries = dieselData?.filter(
    //           (res: any) =>
    //               res.VehicleNo.toLowerCase().trim() === vehicleNo.toLowerCase().trim()
    //       ) ?? [];
    //   } else {
    //       this.allEntries = dieselData ?? [];
    //   }

      this.filteredEntries = new MatTableDataSource(dieselData);
      setTimeout(() => {
          this.filteredEntries.paginator = this.paginator;                      
           this.filteredEntries.sort = this.sort;
           this.filteredEntries.sortingDataAccessor = (item, property) => {
switch (property) {
   case 'RefDate': return new Date(item.fuelDate);
   default: return item[property];
}
};
      });

  } catch (err: any) {
      this.toasterService.error('Failed to load diesel entries');
      console.error(err);
  } finally {
      this.showLoader = false;
  }
}



    getValueById(id: any, type: any) {
        switch (type) {
            case 'vehicle':
                return this.vehicles.find(res => res.id === id)?.numberPlate ?? '';
                break;
            case 'petrolPump':
                return this.petrolPumpData.find((res: any) => res.id === id)?.vendorName ?? '';
                break;
                defualt:
                return '';
        }
}




  ngAfterViewInit() {
      if (this.filteredEntries) {
          this.filteredEntries.paginator = this.paginator;
             this.filteredEntries.sort = this.sort;
                    this.filteredEntries.sortingDataAccessor = (
                        item,
                        property
                    ) => {
                        switch (property) {
                            case 'RefDate':
                                return new Date(item.fuelDate);
                            default:
                                return item[property];
                        }
                    };
      }
  }

  /**
   * Filters entries based on form controls
   */
  filterEntries(): void {
      const { vehicleFilter, startDate, endDate } = this.dieselForm.value;

      this.filteredEntries.data = this.allEntries.filter((entry) => {
          // Filter by vehicle
          const vehicleMatch =
              !vehicleFilter || entry.vehicleNo === vehicleFilter;

          // Filter by date range
          let dateMatch = true;
          if (startDate || endDate) {
              const entryDate = new Date(entry.fillDate).getTime();
              const startTime = startDate
                  ? new Date(startDate).setHours(0, 0, 0, 0)
                  : null;
              const endTime = endDate
                  ? new Date(endDate).setHours(23, 59, 59, 999)
                  : null;

              dateMatch =
                  (!startTime || entryDate >= startTime) &&
                  (!endTime || entryDate <= endTime);
          }

          return vehicleMatch && dateMatch;
      });

      // Reset selection when filtering
      this.selection.clear();
  }

  /**
   * Handles file input for Excel upload
   * @param event File input change event
   */
  handleFileInput(event: any): void {
      const file = event.target.files[0];
      if (!file) return;

      this.showLoader = true;
      const fileReader = new FileReader();

      fileReader.onload = (e: any) => {
          try {
              const workbook = XLSX.read(e.target.result, { type: 'binary' });
              const worksheet = workbook.Sheets[workbook.SheetNames[0]];
              const jsonData = XLSX.utils.sheet_to_json(worksheet);

              // Process and validate the Excel data
              const processedEntries = this.processExcelData(jsonData);
              if (processedEntries.length > 0) {                
                  console.log(processedEntries);
                 // this.showLoader = false;
                  this.saveDieselEntries(processedEntries);
              } else {
                  this.toasterService.error(
                      'No valid entries found in the Excel file'
                  );
                  this.showLoader = false;
              }
          } catch (error) {
              this.toasterService.error('Error processing Excel file');
              this.showLoader = false;
              console.error('Excel processing error:', error);
          }

          // Reset file input
          //  this.fileInput.nativeElement.value = '';
      };

      fileReader.readAsArrayBuffer(file);
  }

  /**
   * Processes and validates Excel data into DieselEntry format
   * @param excelData Raw data from Excel
   * @returns Array of validated DieselEntry objects
   */
  private processExcelData(excelData: any[]): any[] {
   
      const entries: any[] = [];

    //   if(this.vehicleId && this.driverId && this.petroCardId){
    //   this.toasterService.showToaster('Please select required fields')
    //     return [];
    //   }
      excelData.forEach((row, index) => {
          try {
              const newDataArray: any = [];
              // console.log(row);
              for (let key in row) {
                  const column = key.trim();
                  const columnValue = row[key];
                  newDataArray[column] = columnValue;
              }
              // Validate required fields - adjust based on your Excel structure
              if (
                  !newDataArray['Vehicle No. (Card)']?.toString().trim() || //vehicle No
                  !newDataArray['Merchant Name']?.toString().trim() ||
                  !newDataArray['Quantity']?.toString().trim() ||
                  !newDataArray['RSP']?.toString().trim() //rate
              ) {
                  console.warn(
                      `Skipping row ${index + 2} - missing required fields`
                  );
                  return;
              }
              const vehicleNo = newDataArray['Vehicle No. (Card)']
                  ?.toString().toLowerCase()
                  .trim();
              const petrolPump = newDataArray['Merchant Name']
                  ?.toString().toLowerCase()
                  .trim();

                  //matched vehicle
              const matchedVehicle = this.filteredVehicles.find(
                  (v: any) => v.numberPlate.trim().toLowerCase() === vehicleNo
              );

              //match fuelStation
              const matchedPump = this.petrolPumpData.find(
                  (p: any) => p.vendorName.toString().toLowerCase() === petrolPump?.toString()?.toLowerCase()
              ); // Adjust if key is different

              if (!matchedVehicle || !matchedPump) {//|| !matchedPump
                this.toasterService.showToaster(`Skipping row ${
                    index + 2
                } - Vehicle No  or Petrol Pump missing master list`);
                 
                // console.warn(
                //       `Skipping row ${
                //           index + 2
                //       } - Vehicle No  or Petrol Pump missing master list`
                //   );
                  return;
              }
              // Create entry object
              const entry: any = {
                //   driverId:this.driverId??0 ,  
                //   petroCardId:this.petroCardId??0,                              
                  fuelDate: this.parseExcelDate(
                      newDataArray['Txn Date'] || new Date()
                  ),
                  vehicleId: matchedVehicle.id,
                  fuelStationId: matchedPump?matchedPump.id:0,
                  fuelQty: parseFloat(newDataArray['Quantity']),
                  fuelRate: parseFloat(newDataArray['RSP']),
                  fuelAmount:parseFloat(newDataArray['Amount']),
                  IsVerified: false,
                //   PetrolPumpName: newDataArray['Merchant Name']
                //       ?.toString().toUpperCase()
                //       .trim()??'',
                  vehicleNo: newDataArray['Vehicle No. (Card)']
                      ?.toString()
                      .trim(),
                //   petrolPump: newDataArray['Merchant Name']
                //       ?.toString().toUpperCase()
                //       .trim()??'', 
                  paymentMode:this.getPaymentMode(newDataArray['Txn Mode']?.toString().trim().toLowerCase())  ,   
                  odometerReading:newDataArray['Odometer (User Entry)']?.toString().trim()??0,       
                  fileReference: 'IOCL Upload',
              };

              // Additional validation
              if (
                  isNaN(entry.fuelQty) ||
                  isNaN(entry.fuelRate) ||
                  isNaN(entry.fuelAmount)
              ) {
                //   console.warn(
                //       `Skipping row ${index + 2} - invalid numeric values`
                //   );
                  return;
              }
console.log( ` ${index + 2}` ,entry);
              entries.push(entry);
          } catch (error) {
              console.error(`Error processing row ${index + 2}:`, error);
          }
      });
console.log('data',entries)
      return entries;
   
  }

  /**
   * Parses Excel date into JavaScript Date object
   * @param excelDate Date from Excel (could be number or string)
   * @returns JavaScript Date object
   */
  private parseExcelDate(excelDate: any): Date {
      try {
          // If Excel date is a number (Excel serial date format)
          if (typeof excelDate === 'number') {
              return new Date((excelDate - 25569) * 86400 * 1000);
          }

          // If already a Date object
          if (excelDate instanceof Date) {
              return excelDate;
          }
          if (typeof excelDate === 'string') {
              const date = moment(excelDate, 'DD/MM/YYYY HH:mm:ss', false);
              if (date.isValid()) {
                  console.log(date.toDate());
                  return date.toDate();
              }
          }

          // Try parsing as string
          return new Date(excelDate);
      } catch (error) {
          console.warn('Failed to parse date, using current date instead');
          return new Date();
      }
  }




  getPaymentMode(data: any) {
    switch (data) {
      case 'cash':
        return 'Cash';
      case 'card':
        return 'Card';
      case 'credit':
        return 'Credit';
      case 'upi':
        return 'UPI';
      case 'netbanking':
        return 'Net Banking';
      default:
        return this.petroCardFilter.find((e: any) => e.cardName.toLowerCase() === data)?.cardName;
    }
  }

  /**
   * Saves new diesel entries to the database
   * @param entries Array of DieselEntry to save
   */
  private async saveDieselEntries(entries: any[]): Promise<void> {
      try {
          this.showLoader = true;
         const savedEntries = [];
     const  saveSuccess=   await this.fuelStatementService.uploadFuelStatement(entries);        
         if (saveSuccess) {
        //    this.dialogRef.close();
           this.toasterService.success("Fuel Statement Uploaded Successfully");
           this.showLoader = false;
         } else {
           this.toasterService.showToaster("Error occurred while saving data");
           this.showLoader = false;
         } 
          this.loadDieselEntries();
          this.filterEntries();          
         
      } catch (err) {
          this.toasterService.error('Failed to save diesel entries');
          this.showLoader = false;
      } finally {
          this.showLoader = false;
      }
  }

  /**
   * Marks selected entries as verified
   */
  verifySelected(): void {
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
                  message:
                      'This action will post the selected records. Do you want to continue?',
                  confirmButtonText: 'Yes',
                  cancelButtonText: 'No',
              },
          }
      );
      consfirmDialogRef.afterClosed().subscribe(async (result) => {
          if (result) {
              const selectedIds = this.selection.selected
                  .map((entry) => entry.id)
                  .filter((id) => !!id);             
              if (this.selection.selected.length === 0) {
                  this.toasterService.showToaster(
                      'Please select at least one entry'
                  );
                  return;
              }
              const itemList = this.selection.selected.map(
                  (Item, index) => ({                    
                      fuelAmount:Item.fuelAmount,
                      fuelDate: Item.fuelDate,
                      fuelQty: Item.fuelQty,
                    fuelRate:Item.fuelRate,
                    fuelStation:Item.fuelStationId,
                    fuelTime: moment(new Date((Item.fuelDate as Timestamp).toDate())).format('HH:mm'),
                    odometerReading:Item.odometerReading,
                    paymentMode:Item.paymentMode,
                    receiptNumber:'',
                    remarks:'',
                    uuid:'',
                    vehicleNo:this.vehicleId
                  })
              );
              let formData: any = []
              formData = {
                driverValue:this.driverId,
                formType:'vehicle',
                fuelValue:'',
                itemList:itemList,
                receipts:'',
                referenceDate:new Date(),
                referenceNumber:'',
                status:'Active',
                vehicleValue:this.vehicleId
              };             
              this.showLoader = true;
             const  saveSuccess=   await this.fuelStatementService.savefuelEntries(formData,selectedIds);        
             if (saveSuccess) {
            //    this.dialogRef.close();
               this.toasterService.success("Verification done for selected records ");
               this.showLoader = false;
             } else {
               this.toasterService.showToaster("Error occurred while saving data");
               this.showLoader = false;
             } 
           }
       });
  }

getFormatedDate(date:any){
  let newdate= new Date((date as Timestamp).toDate());
return moment(newdate).format('DD/MM/YYYY HH:mm:ss')
}


  /**
   * Calculates total quantity from filtered entries
   * @returns Total quantity in liters
   */
  getTotalQuantity(): number {
      return this.filteredEntries.filteredData.reduce(
          (sum, entry) => sum + parseFloat(entry.fuelQty),
          0
      );
  }

  /**
   * Calculates total amount from filtered entries
   * @returns Total amount in INR
   */
  getTotalAmount(): number {
      return this.filteredEntries.filteredData.reduce(
          (sum, entry) => sum + parseFloat(entry.fuelAmount),
          0
      );
  }

  /**
   * Table selection methods
   */
  isAllSelected(): boolean {
      const numSelected = this.selection.selected.length;
      const numRows = this.filteredEntries.data.filter(
          (entry) => !entry.verified
      ).length;
      return numSelected === numRows;
  }

  masterToggle(): void {
      if (this.isAllSelected()) {
          this.selection.clear();
      } else {
          this.filteredEntries.data
              .filter((entry) => !entry.verified)
              .forEach((row) => this.selection.select(row));
      }
  }

  /**
   * Closes the dialog
   */
  // close(): void {
  //   //this.dialogRef.close();
  // }
  close(status?: boolean): void {
      if (this.hasChange) {
          const confirmDialog = this.dialog.open(
              ConfirmationDialogComponent,
              {
                  width: '350px',
                  data: {
                      title: 'Are you sure?',
                      message: 'Do you want to discard the changes?',
                      confirmButtonText: 'Yes',
                      cancelButtonText: 'No',
                  },
              }
          );

          confirmDialog.afterClosed().subscribe((result) => {
              if (result) {
                  this.dialogRef.close(status);
                  this.ngOnDestroy();
              }
          });
      } else {
          this.dialogRef.close(status);
          this.ngOnDestroy();
      }
  }

  ngOnDestroy() {
      // if (this.subscriptions) {
      //     this.subscriptions.unsubscribe();
      // }
  }

  submitDieselForm() {}

  onVehicleInputChange(event: Event): void {
      const input = (event.target as HTMLInputElement).value;
      this.vehicleFilter = input;

      if (this.vehicleFilter && this.vehicleFilter.trim()) {
          const filterText = this.vehicleFilter.trim().toLowerCase();

          this.filteredVehicles = this.vehicles.filter((vehicle) =>
              vehicle.numberPlate.toLowerCase().includes(filterText)
          );
      } else {
          this.filteredVehicles = [...this.vehicles];
      }

      if (!this.vehicleFilter) {
          this.loadDieselEntries();
      }
  }

  highlightVehicleMatch(vehicleNo: string): string {
      if (!this.vehicleFilter) return vehicleNo;

      const escaped = this.vehicleFilter.replace(
          /[-\/\\^$*+?.()|[\]{}]/g,
          '\\$&'
      );
      const regex = new RegExp(`(${escaped})`, 'gi');
      return vehicleNo.replace(regex, '<mark>$1</mark>');
  }


  onDriverInputChange(event: Event): void {
    const input = (event.target as HTMLInputElement).value;
    this.driverFilter = input;

    if (this.driverFilter && this.driverFilter.trim()) {
        const filterText = this.driverFilter.trim().toLowerCase();

        this.filteredDrivers = this.drivers.filter((driver) =>
            driver.name.toLowerCase().includes(filterText)
        );
    } else {
        this.filteredDrivers = [...this.drivers];
    }  
}

highlightDriverMatch(DriverName: string): string {
    if (!this.driverFilter) return DriverName;

    const escaped = this.driverFilter.replace(
        /[-\/\\^$*+?.()|[\]{}]/g,
        '\\$&'
    );
    const regex = new RegExp(`(${escaped})`, 'gi');
    return DriverName.replace(regex, '<mark>$1</mark>');
}



onPetroCardInputChange(event: Event): void {
    const input = (event.target as HTMLInputElement).value;
    this.petroCardFilter = input;
    const petroCardData=this.petroCardData.filter((res:any)=>res.assignVehicle.includes(this.vehicleId))??[];

    if (this.petroCardFilter && this.petroCardFilter.trim()) {
        const filterText = this.petroCardFilter.trim().toLowerCase();      
        this.filteredPetroCardData =petroCardData.filter((petroCard: any) =>
        petroCard.cardNumber.toLowerCase().includes(filterText)
        );
    } else {
        this.filteredPetroCardData = [...petroCardData];
    }  
}

highlightPetroCardMatch(cardNumber: string): string {
    if (!this.petroCardFilter) return cardNumber;

    const escaped = this.petroCardFilter.replace(
        /[-\/\\^$*+?.()|[\]{}]/g,
        '\\$&'
    );
    const regex = new RegExp(`(${escaped})`, 'gi');
    return cardNumber.replace(regex, '<mark>$1</mark>');
}

  truncateString(str: string, maxLength: number): string {
      return str.length > maxLength ? str.slice(0, maxLength) + '...' : str;
  }

  async onDateChange(event: any, type: any) {
      if (event.value !== null && type === 'startDate') {
          // Set the start date
          this.startDate = moment(event.value).toDate();
      } else if (event.value !== null && type === 'endDate') {
          this.endDate = moment(event.value).toDate();
      }
      if (this.startDate && this.endDate && this.startDate < this.endDate) {
          // Call the API only if both dates are set
          this.dieselForm.patchValue({ startDate: this.startDate });
          this.dieselForm.patchValue({ endDate: this.endDate });
          console.log(this.dieselForm.value);
          await this.loadDieselEntries();
      }
  }

  async onVehicleSelected(event: MatAutocompleteSelectedEvent) {
  const vehicleId = event.option.value;
  this.vehicleId=vehicleId??0
  this.vehicleFilter=this.filteredVehicles.find((res:any)=>vehicleId===res.id)?.numberPlate??''; 
  this.dieselForm.patchValue({vehicleFilter:this.vehicleFilter}) ;
  this.dieselForm.get('petroCardFilter')?.enable();
  this.filteredPetroCardData=this.petroCardData.filter((res:any)=>res.assignVehicle.includes(vehicleId))??[];
  await this.loadDieselEntries();
  }

  async onDriverSelected(event: MatAutocompleteSelectedEvent) {  
    const driverId = event.option.value;
    this.driverId=driverId??0;
    this.driverFilter=this.filteredDrivers.find((res:any)=>driverId===res.id)?.name??'';  
    this.dieselForm.patchValue({driverFilter:this.driverFilter}) ;
}

async onPetroCardSelected(event: MatAutocompleteSelectedEvent) {   
    const cardId = event.option.value;
    this.petroCardId=cardId??0
    this.petroCardFilter=this.filteredPetroCardData.find((res:any)=>cardId===res.id)?.cardNumber??'';  
    this.dieselForm.patchValue({petroCardFilter:this.petroCardFilter}) ;
}

  DeletePosting(id: any) {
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
                  message: 'Do you want to delete the all records?',
                  confirmButtonText: 'Yes',
                  cancelButtonText: 'No',
              },
          }
      );
      consfirmDialogRef.afterClosed().subscribe((result) => {
          if (result) {
              //  console.log(element);
              // this.dieselService.deleteDieselEntryPosting(id).then(
              //     (success: any) => {
              //         //  console.log(success);
              //         if (success) {
              //             this.toasterService.showToaster('Record Deleted');
              //             this.dialogRef.close();
              //         }
              //     },
              //     (err: any) => {
              //         this.toasterService.showToasterWithAction(
              //             err.message ? err.message : 'Something went wrong',
              //             'Ok'
              //         );
              //         this.dialogRef.close();
              //     }
              // );
          }
      });
  }

  deleteSelected() {
      if (this.selection.selected.length === 0) {
        this.toasterService.showToaster(
            'Please select at least one entry'
        );
          return;
      }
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
                  message:
                      'This action will delete the selected records. Do you want to continue?',
                  confirmButtonText: 'Yes',
                  cancelButtonText: 'No',
              },
          }
      );
      consfirmDialogRef.afterClosed().subscribe((result) => {
          if (result) {
              let ids: any = [];
              const selectedIds = this.selection.selected
                  .map((entry) => entry.id)
                  .filter((id) => !!id);
              console.log(
                  'Selected pending records for delete :',
                  selectedIds
              );

              ids = selectedIds.join(',');
              console.log(
                  'Selected pending records id  for delete: ',
                  ids
              );
              this.showLoader = true;
              this.fuelStatementService
                  .deletePendingVerificationDieselEntry(this.selection.selected)
                  .then(
                      (success: any) => {
                          //  console.log(success);
                          if (success) {
                              this.toasterService.showToaster(
                                  'Record Deleted'
                              );
                              //  this.dialogRef.close();
                              this.loadData();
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

  applyFilterOnEnter(event: KeyboardEvent){
      if (event.key === 'Enter') {
       const value = (event.target as HTMLInputElement).value;
      console.log(value);
      const filterValue=this.petrolPumpData.find((res:any)=> res.vendorName.toString().toLowerCase() === value.trim().toLowerCase())?.id;
      if(filterValue){
          this.filteredEntries.filter = filterValue;
          this.filteredEntries.filterPredicate = (
              data: any,
              filter: any
          ): boolean => data.fuelStationId?.includes(filter);
      }
      else{
          this.filteredEntries.filter = '';  
      }
  }

  }



}
