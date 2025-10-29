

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
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { Timestamp, where } from '@angular/fire/firestore';
import { v4 as uuidv4 } from 'uuid';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { BulkImportService } from 'src/app/shared/components/bulk-import/bulk-import.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { FasttagStatementUploadService } from '../fasttag-statement-upload.service';
import { FasttagTransactionService } from '../../fasttag-transaction/fasttag-transaction.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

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
  selector: 'app-fasttag-statement-verify-entry',
  templateUrl: './fasttag-statement-verify-entry.component.html',
  styleUrls: ['./fasttag-statement-verify-entry.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FasttagStatementVerifyEntryComponent {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild('fileInput') fileInput: ElementRef;
  @ViewChild('autoVehicle') autoVehicle: ElementRef;
  @ViewChild(MatSort) sort: MatSort;
  // Form setup
  fastTagForm: FormGroup;
  showLoader = false;

  hasChange = false;
  // Table setup
  displayedColumns: string[] = [
    'select',
    'VehicleNo',
    'TollPlazaName',
    'TollPlazaCode',
    'Amount',
    'RefDate',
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
  fuelType: any = [];
  private petrolPumpFieldCache: Map<string, any> = new Map();
  private processingCustomFields: Map<string, Promise<any>> = new Map();
  private idCache = new Map();

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<FasttagStatementVerifyEntryComponent>,
    private dialog: MatDialog,
    private toasterService: ToasterService,
    private fasttagStatementUploadService: FasttagStatementUploadService,
    private fasttagTransactionService: FasttagTransactionService,
    private validationService: ValidationService,
    public backendService: BackendService,
    public vtmService: VehicleTypeMasterService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("this.data",this.data)
    if (data) {
      this.action = this.data.action;
      this.rights = this.data.rights;
      this.startDate = this.data.currentFinancialYear
        ? new Date(this.data.currentFinancialYear.StartingPeriod)
        : new Date(this.currentDate);
      this.endDate = new Date(this.currentDate);
    }

  }

  async ngOnInit(): Promise<void> {
    this.initializeForm();
    this.loadInitialData();
  }



  /**
   * Initializes the form controls
   */
  private initializeForm(): void {
    this.fastTagForm = this.fb.group({
      vehicleFilter: [''],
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
        vehicleTypeMasterData: firstValueFrom(this.vtmService.getAllVehicleTypeMaster())

      }).subscribe((res) => {
        const vehicles = res.vehicleList;
        this.vehicleTypeMasterData = res.vehicleTypeMasterData;
        //vehicle data
        this.vehicles = this.filteredVehicles = vehicles ? vehicles
          .sort((a: any, b: any) => {
            return a.numberPlate.localeCompare(b.numberPlate);
          }) : [];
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
  async loadData(): Promise<void> {
    if (this.data.action === 'create') {
      await this.loadPendingForVerificationEntries();
    } else {
      await this.loadFastTagSatementEntryData();
    }
  }


  /**
   * Loads fuel entry data from the service
   */
  async loadFastTagSatementEntryData() {
    try {
      this.showLoader = true;
      this.fastTagForm.patchValue({ refDate: moment.utc(this.data.refDate) });
      this.fastTagForm.patchValue({ refNo: this.data.refNo });
      let entries: any = await firstValueFrom(
        this.fasttagStatementUploadService.getFastTagStatementById(this.data.id
        )
      );

      console.log("entries",entries)

      const fastTagData = entries ? entries.sort((a: any, b: any) => {
        return (
          new Date(a.transactionDate).getTime() -
          new Date(b.transactionDate).getTime()
        );
      })
        : [];

      this.filteredEntries = new MatTableDataSource(fastTagData);
      setTimeout(() => {
        this.filteredEntries.paginator = this.paginator;
        this.filteredEntries.sort = this.sort;
        this.filteredEntries.sortingDataAccessor = (item, property) => {
          switch (property) {
            case 'RefDate': return (item.transactionDate as Timestamp).toDate().getTime();// new Date((item.transactionDate as Timestamp).toDate());
            default: return item[property];
          }
        };
      });
    }
    catch (err: any) {
      this.toasterService.error('Failed to load FastTag statement entries');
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

      let entries: any = [] = await firstValueFrom(
        this.fasttagStatementUploadService.getPendingForVerificationEntries(
          startMoment,
          endMoment, this.vehicleFilter ? this.vehicleId : 0
        )
      );

      const fastTagData = entries ? entries.sort((a: any, b: any) => {
        return (
          new Date(a.transactionDate).getTime() -
          new Date(b.transactionDate).getTime()
        );
      })
        : [];

      this.filteredEntries = new MatTableDataSource(fastTagData);
      setTimeout(() => {
        this.filteredEntries.paginator = this.paginator;
        this.filteredEntries.sort = this.sort;
        this.filteredEntries.sortingDataAccessor = (item, property) => {
          switch (property) {
            case 'RefDate': return (item.transactionDate as Timestamp).toDate().getTime();//new Date((item.transactionDate as Timestamp).toDate());
            default: return item[property];
          }
        };
      });

    } catch (err: any) {
      this.toasterService.error('Failed to load pending FastTag entries');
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
          case 'RefDate': return (item.transactionDate as Timestamp).toDate().getTime(); // new Date((item.transactionDate as Timestamp).toDate()); 
          default: return item[property];
        }
      };
    }
  }

  /**
   * Filters entries based on form controls
   */
  filterEntries(): void {
    const { vehicleFilter, startDate, endDate } = this.fastTagForm.value;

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


  async getCachedId(value: string, collectionName: any) {
    const key = `${collectionName}:${value}`;
    if (this.idCache.has(key)) return this.idCache.get(key);

    const id = await this.petrolPumpData.find((res: any) => res.vendorName === value)?.id;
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
        console.log("result", result)
        const selectedIds = this.selection.selected
          .map((entry) => entry.id)
          .filter((id) => !!id);
        console.log("selectedIds", selectedIds)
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

        if (!matchedVehicle) {//|| !matchedPump
          this.toasterService.showToaster("Vehicle No. not selected");
          return;
        }

        console.log("this.selection.selected", this.selection.selected);

        //create itemList for fuel entry 
        const itemList = this.selection.selected.map((Item, index) => ({
          id: Item.id ?? null,
          tollAmount: Number(Item.tollAmount) ?? 0,
          transactionId: Item.transactionId ?? null,
          refDate: new Date(),
          transactionDate: Item.transactionDate ?? null,
          tollplazaName: Item.tollplazaName ?? null,
          tollplazacode: Item.tollplazacode ?? null,
          uuid: uuidv4(),
          vehicleId: this.vehicleId ?? null,
          status: 'Active',
        })
        )as any[]; ;

        for (const item of itemList) {
          const query = [
            where('tollplazacode', '==', item.tollplazacode),
            where('tollplazaName', '==', item.tollplazaName)
          ];

          const checkForDuplicate = await this.validationService.checkDuplication(
            'plazaMaster', '', '', 'status', query
          );

          let documentId;

          if (Array.isArray(checkForDuplicate) && checkForDuplicate.length > 0) {
            documentId = checkForDuplicate[0]?.id;
            item.plazaId = documentId;
            delete item.tollplazacode;
            delete item.tollplazaName;
          } else {
            const data = {
              tollplazacode: item.tollplazacode,
              tollplazaName: item.tollplazaName,
            };

            try {
              const id = await this.fasttagTransactionService.createPlazaMaster(data);
              documentId = id;
              item.plazaId = documentId;
              delete item.tollplazacode;
              delete item.tollplazaName;
            } catch (error) {
              this.showLoader = false;
              console.error("Error creating plaza:", error);
            }
          }
        }


        console.log("itemList", itemList)
        //tollplazacode tollplazaName -> if not then create the record in plaza master collection and get plazaId 
        this.showLoader = true;
        const saveSuccess = await this.fasttagStatementUploadService.saveFastTagEntries(itemList, selectedIds);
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
  getFormatedDate(date: any) {
    let newdate = new Date((date as Timestamp).toDate());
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
      (sum, entry) => sum + parseFloat(entry.tollAmount),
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

  submitDieselForm() { }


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
    const petroCardData = this.petroCardData.filter((res: any) => res.assignVehicle.includes(this.vehicleId)) ?? [];

    if (this.petroCardFilter && this.petroCardFilter.trim()) {
      const filterText = this.petroCardFilter.trim().toLowerCase();
      this.filteredPetroCardData = petroCardData.filter((petroCard: any) =>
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
      this.fastTagForm.patchValue({ startDate: this.startDate });
      this.fastTagForm.patchValue({ endDate: this.endDate });
      //   console.log(this.fastTagForm.value);
      await this.loadPendingForVerificationEntries();
    }
  }



  /**
   * Vehicle select event
   */
  async onVehicleSelected(event: MatAutocompleteSelectedEvent) {
    const vehicleId = event.option.value;
    this.vehicleId = vehicleId ?? 0
    this.vehicleFilter = this.filteredVehicles.find((res: any) => vehicleId === res.id)?.numberPlate ?? '';
    this.fastTagForm.patchValue({ vehicleFilter: this.vehicleFilter });
    this.fastTagForm.get('petroCardFilter')?.enable();
    this.filteredPetroCardData = this.petroCardData.filter((res: any) => res.assignVehicle.includes(vehicleId)) ?? [];
    await this.loadPendingForVerificationEntries();
  }

  /**
    * Driver select event
    */
  async onDriverSelected(event: MatAutocompleteSelectedEvent) {
    const driverId = event.option.value;
    this.driverId = driverId ?? 0;
    this.driverFilter = this.filteredDrivers.find((res: any) => driverId === res.id)?.name ?? '';
    this.fastTagForm.patchValue({ driverFilter: this.driverFilter });
  }

  /**
    * Petro card select event
    */
  async onPetroCardSelected(event: MatAutocompleteSelectedEvent) {
    const cardId = event.option.value;
    this.petroCardId = cardId ?? 0
    this.petroCardFilter = this.filteredPetroCardData.find((res: any) => cardId === res.id)?.cardNumber ?? '';
    this.fastTagForm.patchValue({ petroCardFilter: this.petroCardFilter });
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
        this.fasttagStatementUploadService
          .deleteFastTagStatementEntry(this.data.refNo, this.data.id)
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
        this.fasttagStatementUploadService
          .deletePendingVerificatioFastTagStatements(this.selection.selected)
          .then(
            (success: any) => {
              //  console.log(success);
              if (success) {
                this.toasterService.showToaster(
                  'Record Deleted'
                );
                //  this.dialogRef.close();
                this.loadData();
                if (this.filteredEntries.data.length === 0) {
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
  applyFilterOnEnter(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      const value = (event.target as HTMLInputElement).value;
      // console.log(value);
      const filterValue = this.petrolPumpData.find((res: any) => res.vendorName.toString().toLowerCase() === value.trim().toLowerCase())?.id;
      if (filterValue) {
        this.filteredEntries.filter = filterValue;
        this.filteredEntries.filterPredicate = (
          data: any,
          filter: any
        ): boolean => data.fuelStationId?.includes(filter);
      }
      else {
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

    if (data || this.action === 'view') {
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
    if (data || this.action === 'view' || !this.rights?.canDelete || !this.rights?.all) {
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
    DocId: string,
    Page: string
  ): void {
    const fuelStatementData = this.filteredEntries?.data ?? [];
    const docids: any[] = [];
    fuelStatementData.forEach((entry) => docids.push(entry.id))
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
