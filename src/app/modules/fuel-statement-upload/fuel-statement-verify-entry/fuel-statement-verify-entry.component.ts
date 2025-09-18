

import { SelectionModel } from '@angular/cdk/collections';
import { Component, ElementRef, Inject, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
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
import { v4 as uuidv4 } from 'uuid';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';
import { BulkImportService } from 'src/app/shared/components/bulk-import/bulk-import.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';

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
  selector: 'app-fuel-statement-verify-entry',
  templateUrl: './fuel-statement-verify-entry.component.html',
  styleUrls: ['./fuel-statement-verify-entry.component.scss'],
  providers: [
    {
        provide: DateAdapter,
        useClass: MomentDateAdapter,
        deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
],
})
export class FuelStatementVerifyEntryComponent  implements OnInit {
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
    drivers: any[] = [];
    filteredVehicles: any = [];
    filteredDrivers: any = [];
    vehicleFilter: any;
    driverFilter: any;
    currentDate = new Date();
    endDate: any = this.currentDate.toISOString().split('T')[0];
    startDate: any = new Date(this.currentDate);
    petrolPumpData: any = [];
    petroCardData: any = [];
    filteredPetroCardData: any = [];
    currentBranchID: any = 0;
    companyID: any = 0;
    financialYearID: any = 0;
    action: any;
    rights: any;
    accountingBranchID: any = 0;
    FinancialYearList: any = [];
    petroCardFilter: any = 0;
    driverId: any = 0;
    vehicleId: any = 0;
    petroCardId: any = 0;
    vehicleTypeMasterData: any = [];
    fuelType:any=[];
    private petrolPumpFieldCache: Map<string, any> = new Map();
    private processingCustomFields: Map<string, Promise<any>> = new Map();
    private idCache = new Map();

  constructor(
      private fb: FormBuilder,
      public dialogRef: MatDialogRef<FuelStatementVerifyEntryComponent>,
      private dialog: MatDialog,
      private vehicleService: VehicleRegisterService,     
      private toasterService: ToasterService,
      private fuelStatementService:FuelStatementUploadService,
      private petroCardsService:PetroCardService,
      public backendService:BackendService,
      private driverService:EmployeeMasterService, 
      private vendorMasterService   :VendorMasterService,
      public vtmService: VehicleTypeMasterService,
      private bulkimportService:BulkImportService,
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



  /**
   * Loads initial data including vehicles and existing IOCL entries
   */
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
          this.toasterService.error('Failed to load data');
      } finally {
          this.showLoader = false;
      }
  }


    /**
   * Loads as per action 
   */
 async loadData() :Promise<void> {
  if (this.data.action === 'create') {
    await  this.loadPendingForVerificationEntries();
  } else {
    await  this.loadFuelSatementEntryData();
  }
}


  /**
   * Loads fuel entry data from the service
   */
  async loadFuelSatementEntryData() {
    try{
      this.showLoader = true;
      this.dieselForm.patchValue({ refDate: moment.utc(this.data.refDate)});
      this.dieselForm.patchValue({ refNo:this.data.refNo});
        let entries:any = await firstValueFrom(
          this.fuelStatementService.getFuelStatementById(this.data.id              
          )
     );
         
      const dieselData = entries? entries.sort((a: any, b: any) => {
        return (
            new Date(a.fuelDate).getTime() -
            new Date(b.fuelDate).getTime()
        );
    })
  : [];   

this.filteredEntries = new MatTableDataSource(dieselData);
setTimeout(() => {
  this.filteredEntries.paginator = this.paginator;
  this.filteredEntries.sort = this.sort;
  this.filteredEntries.sortingDataAccessor = (item, property) => {
      switch (property) {
          case 'RefDate': return (item.fuelDate as Timestamp).toDate().getTime();// new Date((item.fuelDate as Timestamp).toDate());
          default: return item[property];
      }
  };
});
    }
    catch (err: any) {
      this.toasterService.error('Failed to load fuel statement entries');
      console.error(err);
  } finally {
      this.showLoader = false;
  }
  }

  /**
   * Loads pending verification diesel entries from the service
   */
private async loadPendingForVerificationEntries(): Promise<void> {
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
    
      const dieselData = entries? entries.sort((a: any, b: any) => {
                return (
                    new Date(a.fuelDate).getTime() -
                    new Date(b.fuelDate).getTime()
                );
            })
          : [];   

      this.filteredEntries = new MatTableDataSource(dieselData);
      setTimeout(() => {
          this.filteredEntries.paginator = this.paginator;
          this.filteredEntries.sort = this.sort;
          this.filteredEntries.sortingDataAccessor = (item, property) => {
              switch (property) {
                  case 'RefDate': return (item.fuelDate as Timestamp).toDate().getTime();//new Date((item.fuelDate as Timestamp).toDate());
                  default: return item[property];
              }
          };
      });

  } catch (err: any) {
      this.toasterService.error('Failed to load pending diesel entries');
      console.error(err);
  } finally {
      this.showLoader = false;
  }
}


 /**
   * get values by id
   */
    getValueById(id: any, type: any) {
        switch (type) {
            case 'vehicle':
                return this.vehicles.find(res => res.id === id)?.numberPlate ?? '';
            case 'petrolPump':
                return this.petrolPumpData.find((res: any) => res.id === id)?.vendorName ?? '';
            case 'petroCard':
                return this.petroCardData.find((res: any) => res.id === id)?.cardNumber ?? id;
            case 'fuelType':
                return this.fuelType.find((res: any) => res.id === id)?.value ?? '';
            default:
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
                            case 'RefDate': return(item.fuelDate as Timestamp).toDate().getTime(); // new Date((item.fuelDate as Timestamp).toDate()); 
                            default: return item[property];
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


  async getCachedId(value: string,collectionName:any) {
    const key = `${collectionName}:${value}`;
    if (this.idCache.has(key)) return this.idCache.get(key);

    const id = await this.petrolPumpData.find((res:any)=>res.vendorName=== value)?.id;
    this.idCache.set(key, id);
    return id;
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

              
              //matched vehicle
              const matchedVehicle = this.filteredVehicles.find(
                  (v: any) => v.id === this.vehicleId
              ); 
              
              const matchPetroCard=this.petroCardData.find((p:any)=> p.id===this.petroCardId);

              if(!matchPetroCard){
                 this.toasterService.showToaster("Petro Card not selected ");
              }
  
                if (!matchedVehicle ) {//|| !matchedPump
                  this.toasterService.showToaster("Vehicle No. not selected");                 
                    return;
                }
              let fuelTypeId: any = null; let fuelTypeValue: any = null;
  
                //get fuelType by vehicle type master             
                const vtm = this.vehicleTypeMasterData.find(
                   (e :any)=> e.id === matchedVehicle.vehicleTypeMaster
                  );

              fuelTypeId = vtm.fuelTypeId ?? null; //fuel Type Id
              const fuelTypeInfo = this.fuelType.find((fuelData: any) => fuelData.id === vtm.fuelTypeId); //fuel type record
              fuelTypeValue = fuelTypeInfo.value ?? null; //fuel type value
              //create itemList for fuel entry 
              const itemList = this.selection.selected.map(
                  (Item, index) => ({                    
                      fuelAmount: Item.fuelAmount ?? null,
                      fuelDate: Item.fuelDate ?? null,
                      fuelTypeId: Item.fuelTypeId ?? null,
                      fuelType: Item.fuelTypeValue ?? null,
                      fuelQty: Item.fuelQty ?? null,
                      fuelRate: Item.fuelRate ?? null,
                      fuelStation: Item.fuelStationId ?? null,
                      fuelTime: moment(new Date((Item.fuelDate as Timestamp).toDate())).format('HH:mm') ?? null,
                      odometerReading: parseFloat(Item.odometerReading) ?? null,
                      paymentMode:matchPetroCard.id ?? null,
                      receiptNumber: '',
                      remarks: '',
                      uuid: uuidv4(),
                      vehicleNo: this.vehicleId ?? null
                  })
              );
              let formData: any = []
              formData = {
                  driverValue: this.driverId,
                  formType: 'vehicle',
                  fuelValue: fuelTypeValue ?? null,
                  fuelType: fuelTypeId ?? null,
                  itemList: itemList,
                  receipts: [],
                  referenceDate: new Date(),
                  referenceNumber: '',
                  status: 'Active',
                  vehicleValue: this.vehicleId
              };             
              this.showLoader = true;
             const  saveSuccess=   await this.fuelStatementService.savefuelEntries(formData,selectedIds);        
             if (saveSuccess) {
               this.dialogRef.close();
               this.toasterService.success("Verification done for selected records ");
               this.showLoader = false;
             } else {
                this.dialogRef.close();
               this.toasterService.showToaster("Error occurred while saving data");
               this.showLoader = false;
             } 
           }
       });
  }

    /**
   * Get formated date from timestamp to IST
   * @returns date 
   */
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
   * Calculates total rate from filtered entries
   * @returns Total rate in liters
   */
  getTotalRate(): number {
    return this.filteredEntries.filteredData.reduce(
        (sum, entry) => sum + parseFloat(entry.fuelRate),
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

   /**
   * Table selection methods
   */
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


   /**
   * Vehicle Input change event
   */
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
          this.loadPendingForVerificationEntries();
      }
  }


    /**
   * Vehicle Selected show in highlighted
   */
  highlightVehicleMatch(vehicleNo: string): string {
      if (!this.vehicleFilter) return vehicleNo;

      const escaped = this.vehicleFilter.replace(
          /[-\/\\^$*+?.()|[\]{}]/g,
          '\\$&'
      );
      const regex = new RegExp(`(${escaped})`, 'gi');
      return vehicleNo.replace(regex, '<mark>$1</mark>');
  }

    /**
   * Driver Input change event
   */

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

  /**
   * Driver Selected show in highlighted
   */
highlightDriverMatch(DriverName: string): string {
    if (!this.driverFilter) return DriverName;

    const escaped = this.driverFilter.replace(
        /[-\/\\^$*+?.()|[\]{}]/g,
        '\\$&'
    );
    const regex = new RegExp(`(${escaped})`, 'gi');
    return DriverName.replace(regex, '<mark>$1</mark>');
}


  /**
   * Petro Card Input change event
   */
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


/**
   * Petro Card Selected show in highlighted
   */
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

  /**
   * Date change event
   */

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
       //   console.log(this.dieselForm.value);
          await this.loadPendingForVerificationEntries();
      }
  }


  
  /**
   * Vehicle select event
   */
  async onVehicleSelected(event: MatAutocompleteSelectedEvent) {
  const vehicleId = event.option.value;
  this.vehicleId=vehicleId??0
  this.vehicleFilter=this.filteredVehicles.find((res:any)=>vehicleId===res.id)?.numberPlate??''; 
  this.dieselForm.patchValue({vehicleFilter:this.vehicleFilter}) ;
  this.dieselForm.get('petroCardFilter')?.enable();
  this.filteredPetroCardData=this.petroCardData.filter((res:any)=>res.assignVehicle.includes(vehicleId))??[];
  await this.loadPendingForVerificationEntries();
  }

    /**
      * Driver select event
      */
  async onDriverSelected(event: MatAutocompleteSelectedEvent) {  
    const driverId = event.option.value;
    this.driverId=driverId??0;
    this.driverFilter=this.filteredDrivers.find((res:any)=>driverId===res.id)?.name??'';  
    this.dieselForm.patchValue({driverFilter:this.driverFilter}) ;
}

 /**
   * Petro card select event
   */
async onPetroCardSelected(event: MatAutocompleteSelectedEvent) {   
    const cardId = event.option.value;
    this.petroCardId=cardId??0
    this.petroCardFilter=this.filteredPetroCardData.find((res:any)=>cardId===res.id)?.cardNumber??'';  
    this.dieselForm.patchValue({petroCardFilter:this.petroCardFilter}) ;
}



DeleteAll() {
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
            this.fuelStatementService
            .deleteFuelStatementEntry(this.data.refNo,this.data.id)
            .then(
                (success: any) => {
                    //  console.log(success);
                    if (success) {
                        // this.toasterService.showToaster(
                        //     'Record Deleted'
                        // );                                          
                        this.showLoader = false;
                        this.dialogRef.close();   
                    }
                },
                (err: any) => {
                    // this.toasterService.showToasterWithAction(
                    //     err.message
                    //         ? err.message
                    //         : 'Something went wrong',
                    //     'Ok'
                    // );
                    this.showLoader = false;
                   this.dialogRef.close();
                }
            );
          }
      });
  }


   /**
   * Delete unverified IOCL statments
   */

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
            //   console.log(
            //       'Selected pending records for delete :',
            //       selectedIds
            //   );

              ids = selectedIds.join(',');
            //   console.log(
            //       'Selected pending records id  for delete: ',
            //       ids
            //   );
              this.showLoader = true;
              this.fuelStatementService                  
                  .deletePendingVerificatioFuelStatements(this.selection.selected)
                  .then(
                      (success: any) => {
                          //  console.log(success);
                          if (success) {
                              this.toasterService.showToaster(
                                  'Record Deleted'
                              );
                              //  this.dialogRef.close();
                              this.loadData();
                              if(this.filteredEntries.data.length===0){
                                this.dialogRef.close();   
                              }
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


   /**
   * search event for petrol pump
   */
  applyFilterOnEnter(event: KeyboardEvent){
      if (event.key === 'Enter') {
       const value = (event.target as HTMLInputElement).value;
     // console.log(value);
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


  
   /**
   * get checkbox disabled flag
   */
  getAllCheckedFlag() {
    let chkFlag: boolean = false;
    let data = this.filteredEntries.data?.find(
      (res: any) =>
        res.IsVerified === true
    );

    if (data|| this.action==='view') {
      chkFlag = true;
    }

    return chkFlag;
  }
 
   /**
   * get all delete disabled flag
   */
    getDeleteFlag() {
      let deleteFlag: boolean = false;
      let data = this.filteredEntries.data?.find(
          (res: any) =>            
              res.IsVerified === true
      );
     // console.log(data);
      if (data || this.action ==='view'|| !this.rights?.canDelete || !this.rights?.all ) {
          deleteFlag = true;
      }

      return deleteFlag;
  }


      /**
   *get activity log for fuel statement 
   */
   openActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    DocId:string,
    Page: string
  ): void {
    const fuelStatementData=this.filteredEntries?.data??[];
   const  docids: any[]=[];
   fuelStatementData.forEach((entry) => docids.push(entry.id) )
   //console.log(docids);
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '80vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '90vh';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
        action: 'EntryPage',
        DocId: this.data.id,
        Page: 'fuelStatementEntry',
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

