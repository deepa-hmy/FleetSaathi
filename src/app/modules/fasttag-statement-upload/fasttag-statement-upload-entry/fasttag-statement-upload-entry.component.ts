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
import { v4 as uuidv4 } from 'uuid';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';
import { BulkImportService } from 'src/app/shared/components/bulk-import/bulk-import.service';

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
  selector: 'app-fasttag-statement-upload-entry',
  templateUrl: './fasttag-statement-upload-entry.component.html',
  styleUrls: ['./fasttag-statement-upload-entry.component.scss'],
  providers: [
          {
              provide: DateAdapter,
              useClass: MomentDateAdapter,
              deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
          },
          { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
      ],
})
export class FasttagStatementUploadEntryComponent {
    @ViewChild(MatPaginator) paginator: MatPaginator;
    @ViewChild('fileInput') fileInput: ElementRef;
    @ViewChild('autoVehicle') autoVehicle: ElementRef;
    @ViewChild(MatSort) sort: MatSort;



    // Form setup
    fuelStatementEntryUploadForm: FormGroup;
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
        'OdometerReading',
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
    uploadType = [{ id: 'IOCL', value: 'IOCL' }];
    filteredUploadTypeData = this.uploadType;
    uploadTypeFilter: string;

    constructor(
        private fb: FormBuilder,
        public dialogRef: MatDialogRef<FasttagStatementUploadEntryComponent>,
        private dialog: MatDialog,
        private vehicleService: VehicleRegisterService,
        private toasterService: ToasterService,
        private fuelStatementService: FuelStatementUploadService,
        private petroCardsService: PetroCardService,
        public backendService: BackendService,
        private driverService: EmployeeMasterService,
        private vendorMasterService: VendorMasterService,
        public vtmService: VehicleTypeMasterService,
        private bulkimportService: BulkImportService,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        if (data) {
            this.action = this.data.action;
            this.rights = this.data.rights;
        }

    }

    async ngOnInit(): Promise<void> {
        this.initializeForm();
        this.loadInitialData();
        this.fuelStatementEntryUploadForm.patchValue({ uploadTypeFilter: 'IOCL' });
    }



    /**
     * Initializes the form controls
     */
    private initializeForm(): void {
        this.fuelStatementEntryUploadForm = this.fb.group({
            uploadTypeFilter: [''],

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
                const petroCardData = res.petroCards;
                const drivers = res.driverList;
                this.fuelType = res.fuelTypes;
                this.vehicleTypeMasterData = res.vehicleTypeMasterData;
                this.petrolPumpData = res.fuelStationList ?? [];
                //vehicle data
                this.vehicles = this.filteredVehicles = vehicles ? vehicles
                    //   .filter(
                    //           (res: any) =>
                    //               (res.ownerShipType === 'OWNED' ||
                    //                   res.ownerShipType === 'ATTACHED')                      
                    //       )
                    .sort((a: any, b: any) => {
                        return a.numberPlate.localeCompare(b.numberPlate);
                    }) : [];

                //petro card data
                this.petroCardData = petroCardData ? petroCardData
                    .sort((a: any, b: any) => {
                        return a.cardNumber.localeCompare(b.cardNumber);
                    }) : [];
                // drivers data
                this.filteredDrivers = this.drivers = drivers ? drivers
                    .sort((a: any, b: any) => {
                        return a.name.localeCompare(b.name);
                    }) : [];
            })

        } catch (err) {
            this.toasterService.error('Failed to load data');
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
                return this.petroCardData.find((res: any) => res.id === id)?.cardNumber ?? '';
            case 'fuelType':
                return this.fuelType.find((res: any) => res.id === id)?.value ?? '';
            default:
                return '';
        }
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
                    console.log("processedEntries", processedEntries);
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

        excelData.forEach(async (row, index) => {
            try {
                const newDataArray: any = []; let fuelType: any = null; let fuelTypeValue: any = null; let fuelStationId: any = null;
                const mappedIds = [];
                // console.log(row);
                for (let key in row) {
                    const column = key.trim();
                    const columnValue = row[key];
                    newDataArray[column] = columnValue?.toString().includes("'") ? columnValue?.replace(/'/g, '') : columnValue;//replace extra special characters
                }
                // Validate required fields - adjust based on your Excel structure
                if (
                    !newDataArray['Vehicle No. (Card)']?.toString().trim() || //vehicle No
                    !newDataArray['Merchant Name']?.toString().trim() || //fuel station
                    !newDataArray['Quantity']?.toString().trim() ||// qty
                    !newDataArray['RSP']?.toString().trim() ||//rate
                    !newDataArray['Amount']?.toString().trim() ||// amount
                    !newDataArray['Txn Mode Value']?.toString().trim()// txn mode value
                ) {
                    //   console.warn(
                    //       `Skipping row ${index + 2} - missing required fields`
                    //   );
                    this.toasterService.showToaster(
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
                );

                if (!matchedPump && this.petrolPumpFieldCache.has(petrolPump?.toString()?.toLowerCase())) {
                    this.petrolPumpFieldCache.get(petrolPump?.toString()?.toLowerCase());
                }

                if (!matchedVehicle) {//|| !matchedPump
                    this.toasterService.showToaster(`Skipping row ${index + 2
                        } - Vehicle No. not found in master`);

                    return;
                }

                //get fuelType by vehicle              
                const vtm = this.vehicleTypeMasterData.find(
                    (e: any) => e.id === matchedVehicle?.vehicleTypeMaster
                );
                fuelType = vtm?.fuelTypeId ?? null;
                const fuelTypeInfo = this.fuelType.find((fuelData: any) => fuelData.id === vtm?.fuelTypeId);
                fuelTypeValue = fuelTypeInfo?.value ?? null;
                // Create entry object
                const entry: any = {
                    fuelDate: this.parseExcelDate(
                        newDataArray['Txn Date'] || new Date()
                    ),
                    vehicleId: matchedVehicle.id,
                    fuelStationId: matchedPump ? matchedPump.id : 0,
                    fuelStationName: petrolPump?.toString()?.toUpperCase(),
                    fuelTypeId: fuelType ?? null,
                    fuelTypeValue: fuelTypeValue ?? null,
                    fuelQty: parseFloat(newDataArray['Quantity']),
                    fuelRate: parseFloat(newDataArray['RSP']),
                    fuelAmount: parseFloat(newDataArray['Amount']),
                    IsVerified: false,
                    vehicleNo: newDataArray['Vehicle No. (Card)']
                        ?.toString()
                        .trim(),
                    //  paymentMode:this.petroCardId??null ,                 
                    paymentMode: newDataArray['Txn Mode'],
                    txnModeValue: newDataArray['Txn Mode Value'],
                    odometerReading: newDataArray['Odometer (User Entry)'] ? parseFloat(newDataArray['Odometer (User Entry)']) ?? 0 : 0,
                    fuelEntryID: null,
                    fileReference: 'IOCL Upload',
                };

                // Additional validation
                if (
                    isNaN(entry.fuelQty) ||
                    isNaN(entry.fuelRate) ||
                    isNaN(entry.fuelAmount)
                ) {
                    this.toasterService.showToaster(`Skipping row ${index + 2
                        } - invalid numeric values `);

                    return;
                }
                entries.push(entry);
            } catch (error) {
                console.error(`Error processing row ${index + 2}:`, error);
            }
        });
        // console.log('data',entries)
        return entries;

    }

    async getCachedId(value: string, collectionName: any) {
        const key = `${collectionName}:${value}`;
        if (this.idCache.has(key)) return this.idCache.get(key);

        const id = await this.petrolPumpData.find((res: any) => res.vendorName === value)?.id;
        this.idCache.set(key, id);
        return id;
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
                    //    console.log(date.toDate());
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

            console.log("Upload Type", this.fuelStatementEntryUploadForm.get('uploadTypeFilter')?.value,entries);
            this.showLoader = true;
            const savedEntries = [];
            const saveSuccess = await this.fuelStatementService.uploadFuelStatement(entries, this.fuelStatementEntryUploadForm.get('uploadTypeFilter')?.value);
            console.log('saveSuccess',saveSuccess)
            if (saveSuccess) {
                this.dialogRef.close();
                this.toasterService.success("Fuel Statement Uploaded Successfully");
                this.showLoader = false;
            } else {
                this.dialogRef.close();
                this.toasterService.showToaster("Error occurred while saving data");
                this.showLoader = false;
            }
            this.loadInitialData();




        } catch (err) {
            this.toasterService.error('Failed to save diesel entries');
            this.showLoader = false;
        } finally {
            this.showLoader = false;
        }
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

    submitfuelStatementEntryUploadForm() { }



    /**
     *Upload Type Input change event
     */
    onUploadTypeInputChange(event: Event): void {
        const input = (event.target as HTMLInputElement).value;
        this.uploadTypeFilter = input;
        const uploadTypeData = this.uploadType ?? [];

        if (this.uploadTypeFilter && this.uploadTypeFilter.trim()) {
            const filterText = this.uploadTypeFilter.trim().toLowerCase();
            this.filteredUploadTypeData = uploadTypeData.filter((i: any) =>
                i.value.toLowerCase().includes(filterText)
            );
        } else {
            this.filteredUploadTypeData = [...uploadTypeData];
        }
    }


    /**
       * Upload Selected show in highlighted
       */
    highlightuploadType(value: string): string {
        if (!this.uploadTypeFilter) return value;

        const escaped = this.uploadTypeFilter.replace(
            /[-\/\\^$*+?.()|[\]{}]/g,
            '\\$&'
        );
        const regex = new RegExp(`(${escaped})`, 'gi');
        return value.replace(regex, '<mark>$1</mark>');
    }

    truncateString(str: string, maxLength: number): string {
        return str.length > maxLength ? str.slice(0, maxLength) + '...' : str;
    }







    /**
      * Petro card select event
      */
    async onUploadTypeSelected(event: MatAutocompleteSelectedEvent) {
        const id = event.option.value;

        this.uploadTypeFilter = this.filteredUploadTypeData.find((res: any) => id === res.id)?.value ?? '';
        this.fuelStatementEntryUploadForm.patchValue({ uploadTypeFilter: this.uploadTypeFilter });
    }

}
