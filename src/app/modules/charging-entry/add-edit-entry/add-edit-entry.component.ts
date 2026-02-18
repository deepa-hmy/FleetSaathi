import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import {
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import * as moment from 'moment';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { v4 as uuidv4 } from 'uuid';
import { FormBuilder, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';


function endDateValidator(form: FormGroup): ValidationErrors | null {
  const start = form.get('chargingStartDate')?.value;
  const end = form.get('chargingEndDate')?.value;

  return start && end && new Date(end) < new Date(start)
    ? { endDateInvalid: true }
    : null;
}
@Component({
  selector: 'app-add-edit-entry',
  templateUrl: './add-edit-entry.component.html',
  styleUrls: ['./add-edit-entry.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class AddEditEntryComponent {

  getRecentRateByFuel(_t33: any) {
    // throw new Error('Method not implemented.');
  }
  // @ViewChild('chargingStation') chargingStation: any;
  // @ViewChild('vehicleNo') vehicleNo: any;
  // @ViewChild('driverName') driverName: any;
  // @ViewChild('chargingchargingStartDate') chargingchargingStartDate: ElementRef;
  // @ViewChild('chargingchargingStartTime') chargingchargingStartTime: ElementRef;
  // @ViewChild('chargingchargingEndDate') chargingchargingEndDate: ElementRef;
  // @ViewChild('chargingchargingEndTime') chargingchargingEndTime: ElementRef;
  // @ViewChild('odometerReading') odometerReading: ElementRef;
  // @ViewChild('totalEnergy') totalEnergy: ElementRef;
  // @ViewChild('price') price: ElementRef;
  // @ViewChild('energyCost') energyCost: ElementRef;
  // @ViewChild('paymentMode') paymentMode: any;
  // @ViewChild('remarks') remarks: ElementRef;
  // @ViewChild('receiptNumber') receiptNumber: ElementRef;
  action = 'create';
  minchargingEndDate: Date | null = null;
  val: any;
  form: any;
  driverList: any[] = [];
  allDrivers: any[] = [];
  petroCards: any[] = [];
  vehicleList: any[] = [];
  allVehicle: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];
  vendorData: any[] = [];
  fuelEntryForm: FormGroup;
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  today = new Date();
  vehicleFuelType: any = ''
  vehicleNumber: any;
  paymentModeList: any[];
  type = 'chargingStation';
  displayError = false;
  odometerReadingControl: FormControl;
  selectedVehicleId: any;
  petroCardAmount: any
  paymentModeError: boolean = false;


  constructor(
    public dialogRef: MatDialogRef<AddEditEntryComponent>,
    public toasterService: ToasterService,
    public dialog: MatDialog,
    public cdRef: ChangeDetectorRef,
    public vtmService: VehicleTypeMasterService,
    public petroCardService: PetroCardService,
    public vehicleRegisterService: VehicleRegisterService,
    public vendorMasterService: VendorMasterService,
    public employeeMasterService: EmployeeMasterService,
    private validationService: ValidationService,
    private fb: FormBuilder,
    private backendService: BackendService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.getFuelStation();
    this.getDriverList();
    this.getPetroCards();
    this.getVehicles();
    console.log('data', data);
    this.data.action === 'create'
      ? (this.action = 'create')
      : (this.action = 'edit');
    if (this.data && this.data.data) {
      this.val = this.data.data;
    }
    if (this.data && this.data.form) {
      this.form = this.data.form;
    }
    this.data.value === 'chargingStation'
      ? (this.type = 'chargingStation')
      : (this.type = 'vehicle');

    if (this.type === "chargingStation") {


      this.fuelEntryForm = this.fb.group({
        vehicleNo: [
          (this.val && this.val?.vehicleNo) ?? null,
          Validators.compose([Validators.required]),
        ],
        driverName: [
          (this.val && this.val?.driverName) ?? null,
          Validators.compose([Validators.required]),
        ],
        chargingStartDate: [
          (this.val && this.val?.chargingchargingStartDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        chargingEndDate: [
          (this.val && this.val?.chargingchargingEndDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        chargingStartTime: [
          (this.val && this.val?.chargingchargingStartTime) ?? moment().format('HH:mm'),
          Validators.compose([]),
        ],
        chargingEndTime: [
          (this.val && this.val?.chargingchargingEndTime) ?? moment().format('HH:mm'),
          Validators.compose([])
        ],
        odometerReading: [
          (this.val && this.val?.odometerReading) ?? null,
          Validators.compose([Validators.required]),
        ],
        price: [
          (this.val && this.val?.price) ?? null,
          Validators.compose([Validators.required]),
        ],
        totalEnergy: [
          (this.val && this.val?.totalEnergy) ?? null,
          Validators.compose([Validators.required]),
        ],
        energyCost: [
          (this.val && this.numberWithCommas(this.val?.energyCost)) ?? null,
          Validators.compose([Validators.required]),
        ],
        paymentMode: [
          (this.val && this.val?.paymentMode) ?? null,
          Validators.compose([]),
        ],
        receiptNumber: [
          (this.val && this.val?.receiptNumber) ?? null,
          Validators.compose([]),
        ],
        remarks: [
          (this.val && this.val?.remarks) ?? null,
          Validators.compose([]),
        ],
        uuid: [uuidv4(), Validators.compose([])],
      }, {
        validators: this.endDateValidator
      });



    } else {

      this.selectedVehicleId = this.data?.form?.vehicleNo ?? this.data?.form?.vehicleValue
      console.log("selectedVehicleId", this.selectedVehicleId);

      this.fuelEntryForm = this.fb.group({
        vehicleNo: [
          (this.form && this.selectedVehicleId) ?? null,
          Validators.compose([]),
        ],
        chargingStation: [
          (this.val && this.val?.chargingStation) ?? null,
          Validators.compose([Validators.required]),
        ],
        chargingStartDate: [
          (this.val && this.val?.chargingchargingStartDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        chargingEndDate: [
          (this.val && this.val?.chargingchargingEndDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        chargingStartTime: [
          (this.val && this.val?.chargingchargingStartTime) ?? moment().format('HH:mm'),
          Validators.compose([]),
        ],
        chargingEndTime: [
          (this.val && this.val?.chargingchargingEndTime) ?? moment().format('HH:mm'),
          Validators.compose([])
        ],
        odometerReading: [
          (this.val && this.val?.odometerReading) ?? null,
          Validators.compose([Validators.required]),
        ],
        price: [
          (this.val && this.val?.price) ?? null,
          Validators.compose([Validators.required]),
        ],
        totalEnergy: [
          (this.val && this.val?.totalEnergy) ?? null,
          Validators.compose([Validators.required]),
        ],
        energyCost: [
          (this.val && this.numberWithCommas(this.val?.energyCost)) ?? null,
          Validators.compose([Validators.required]),
        ],
        paymentMode: [
          (this.val && this.val?.paymentMode) ?? null,
          Validators.compose([]),
        ],
        receiptNumber: [
          (this.val && this.val?.receiptNumber) ?? null,
          Validators.compose([]),
        ],
        remarks: [
          (this.val && this.val?.remarks) ?? null,
          Validators.compose([]),
        ],
        uuid: [uuidv4(), Validators.compose([])],
      }, {
        validators: this.endDateValidator
      });


    }

    this.odometerReadingControl = this.fuelEntryForm.controls['odometerReading'] as FormControl;

  }


  ngOnInit() {
    this.fuelEntryForm.get('price')?.valueChanges.subscribe(() => {
      this.validatePaymentMode();
    });

    this.fuelEntryForm.get('totalEnergy')?.valueChanges.subscribe(() => {
      this.validatePaymentMode();
    });

    //===
    if (this.action === 'edit') {
    if (this.type === 'chargingStation') {
      // vehicle-based entry → lock vehicle & driver
      this.fuelEntryForm.get('vehicleNo')?.disable({ emitEvent: false });
      
    }

    if (this.type === 'vehicle') {
      // station-based entry → lock fuel station
      this.fuelEntryForm.get('chargingStation')?.disable({ emitEvent: false });
    }
  }
    //===

    if (this.fuelEntryForm) {
      const vehicleControl = this.fuelEntryForm.get('vehicleNo');
      const driverControl = this.fuelEntryForm.get('driverName');
      const fuelStationControl = this.fuelEntryForm.get('chargingStation');

      if (vehicleControl) {
        vehicleControl.valueChanges.subscribe(x => {
          this.vehicleList = this.filterOptions(this.allVehicle, x, 'vehicle');
        });
      }
      if (driverControl) {
        driverControl.valueChanges.subscribe(x => {
          this.driverList = this.filterOptions(this.allDrivers, x, 'driver');
        });
      }
      if (fuelStationControl) {
        fuelStationControl.valueChanges.subscribe(x => {
          this.fuelStationList = this.filterOptions(this.vendorData, x, 'vendor');
        });
      }
    }
    // this.fuelEntryForm.valueChanges.subscribe(() => {
    //   // console.log("Form Status:", this.fuelEntryForm.status);
    //   // console.log("Form Errors:", this.fuelEntryForm.errors);
    //   // console.log("Form Controls:", this.fuelEntryForm.controls);

    //   Object.keys(this.fuelEntryForm.controls).forEach((key) => {
    //     const control = this.fuelEntryForm.get(key);
    //     console.log(`Control: ${key}`);
    //     console.log(`   Status: ${control?.status}`); // VALID, INVALID, PENDING, DISABLED
    //     console.log(`   Errors:`, control?.errors);  // Print specific error details
    //   });
    // });
  }


  endDateValidator(form: FormGroup): ValidationErrors | null {

    const start = form.get('chargingStartDate')?.value;
    const end = form.get('chargingEndDate')?.value;

    // console.log("endDateValidator called", start, end);


    return start && end && new Date(end) < new Date(start)
      ? { endDateInvalid: true }
      : null;
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.action === 'edit') {
      // this.patchValues(this.data.data);
      this.fuelEntryForm.patchValue(this.data.data)
    }

    // this.totalEnergy.nativeElement.addEventListener('input', () => this.validatePaymentMode());
    // this.price.nativeElement.addEventListener('input', () => this.validatePaymentMode());
  }

  // patchValues(val: any) {
  //   console.log('val', val, this.action, this.type);
  //   if (this.type === 'chargingStation') {
  //     if (val?.vehicleNo) {
  //       this.vehicleNo.value = val?.vehicleNo;
  //     }
  //     if (val?.driverName) {
  //       this.driverName.value = val?.driverName;
  //     }

  //     console.log("vehicleNo", this.vehicleNo.value, this.driverName.value);

  //   } else {
  //     if (val?.chargingStation) {
  //       this.chargingStation.value = val?.chargingStation;
  //     }
  //   }

  //   this.chargingchargingStartDate.nativeElement.value = val?.chargingchargingStartDate
  //     ? moment(val?.chargingchargingStartDate).format('DD/MM/YYYY')
  //     : null;
  //   this.chargingchargingStartTime.nativeElement.value = val?.chargingchargingStartTime;
  //   this.chargingchargingEndDate.nativeElement.value = val?.chargingchargingEndDate
  //     ? moment(val?.chargingchargingEndDate).format('DD/MM/YYYY')
  //     : null;
  //   this.chargingchargingEndTime.nativeElement.value = val?.chargingchargingEndTime;

  //   this.odometerReading.nativeElement.value = val?.odometerReading;
  //   this.totalEnergy.nativeElement.value = val?.totalEnergy;
  //   this.price.nativeElement.value = val?.price;
  //   this.energyCost.nativeElement.value = val?.energyCost
  //     ? this.numberWithCommas(val?.energyCost)
  //     : '';
  //   this.paymentMode.value = val?.paymentMode;
  //   this.receiptNumber.nativeElement.value = val?.receiptNumber;
  //   this.remarks.nativeElement.value = val?.remarks;
  // }

  // onchargingStartDateChange(event: any): void {
  //   this.minchargingEndDate = new Date(event.value);
  //   console.log('this.minchargingEndDate', this.minchargingEndDate);
  //   this.chargingchargingEndDate.nativeElement.value = this.minchargingEndDate
  //     ? moment(this.minchargingEndDate).format('DD/MM/YYYY')
  //     : null;
  // }

  onchargingEndDateTimeChange() {
    this.displayError = false
  }

  getDriverList() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      this.driverList = data.filter(
        (element: any) =>
          element.status === 'Active' && element.type === 'driver'
      );
      this.allDrivers = this.driverList
      console.log('emp master active driver data', this.driverList);
    });
  }

  getPetroCards() {
    this.paymentModeList = this.statusList;
    this.petroCardService.getAllPetroCard().subscribe((data: any) => {
      this.petroCards = data;
    });
  }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel', "Active")
      .then((data: any) => {
        this.fuelStationList = data;
        this.vendorData = data;
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  onInputRate(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,2})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }

    const price = this.fuelEntryForm.controls['price']?.value
    const totalEnergy = this.fuelEntryForm.controls['totalEnergy']?.value

    if (totalEnergy) {
      const value =
        price * totalEnergy;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelEntryForm.controls['energyCost']?.setValue(formattedValue)
      this.validatePaymentMode()
      // this.energyCost.nativeElement.value = formattedValue.replace('.00', '');
    }
  }
  onPaymentSelect(e: any) {
    const card = this.petroCards?.find((x) => x.id === e?.value)
    console.log("e", card)
    this.petroCardAmount = card?.closingBalance
    console.log("petroCardAmount", this.petroCardAmount)

    this.validatePaymentMode()
  }

  validatePaymentMode() {
    // const totalEnergy = this.totalEnergy.nativeElement.value || 0;
    // const price = this.price.nativeElement.value || 0;

    const price = this.fuelEntryForm.controls['price']?.value
    const totalEnergy = this.fuelEntryForm.controls['totalEnergy']?.value


    // const fuelRate = this.fuelEntryForm.controls['fuelRate'].value || 0;
    const chargeAmt = totalEnergy * price;
    console.log("values", chargeAmt);

    if (chargeAmt > this.petroCardAmount) {
      this.paymentModeError = true; // ✅ Set error flag
      console.log("paymentModeError", this.paymentModeError);
      console.log("petroCardAmount", this.petroCardAmount);
      this.fuelEntryForm.controls['paymentMode'].setErrors({ maxAmountExceeded: true });
    } else {
      this.paymentModeError = false; // ✅ Reset error if valid
      console.log("paymentModeError", this.paymentModeError);
      console.log("petroCardAmount", this.petroCardAmount);
      this.fuelEntryForm.controls['paymentMode'].setErrors(null);
    }
  }

  onInputQty(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,3})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }

    const price = this.fuelEntryForm.controls['price']?.value
    const totalEnergy = this.fuelEntryForm.controls['totalEnergy']?.value

    if (price) {
      const value =
        price * totalEnergy;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelEntryForm.controls['energyCost']?.setValue(formattedValue)
      this.validatePaymentMode()
      // this.energyCost.nativeElement.value = formattedValue.replace('.00', '');
    }
  }

  async getVehicles() {
    await this.vtmService.getAllVehicleTypeMaster().subscribe(async (data1: any) => {
      // this.vehicleRegisterService
      //   .getAllVehicleMaster()
      await this.backendService.getAllVehicleMasterOfLoggedInUser("Active")
        .subscribe(async (data2: any) => {
          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          // if (this.form && this.form?.formType === 'vehicle') {
          //   const matchRecord = data2.find(
          //     (item: any) => item.id === this.form?.vehicleValue
          //   );
          //   if (matchRecord && matchRecord.odometerReading) {
          //     this.prevOdometerReading = matchRecord.odometerReading;
          //   }
          // }
          console.log("vehicles", data2, "vtms", data1);

          this.vehicleList = await data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return (
                vtm.id === vehicle.vehicleTypeMaster
                &&
                // vtm.fuelTypeId === this.getElectricId(this.data.fuelType)
                this.getNameById(vtm.fuelTypeId) === 'Electric'
              );
            });
          });

          this.allVehicle = this.vehicleList
          // this.vehicleList = await data2
          console.log("this.vehicleList", this.vehicleList);

        });
    });
  }

  // getElectricId(data: any) {

  //   let electricId = data?.find((name: any) => name?.value === 'Electric')
  //   // console.log("vehData",vehData?.value);
  //   console.log("electricId", electricId);
  //   return electricId?.id;
  // }

  getNameById(data: any) {
    let vehData = this?.data?.fuelType?.find((value: any) => value?.id === data)
    console.log("getNameById", data, vehData?.value)
    return vehData?.value;
  }

  close(status?: string) {
    if (this.action != 'view') {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe((result: any) => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  getFuelTypeByVehicle(vehicle: any) {
    console.log("vehicle", vehicle);
    this.selectedVehicleId = vehicle.id
    // const fuelType = this.vehicleTypeMasterData.find((vtm: any) => {
    //   // return data1.some((vtm: any) => {
    //   return (
    //     vtm.id === vehicle.vehicleTypeMaster &&
    //     vtm.fuelTypeId === this.getElectricId(this.data.fuelType)
    //   );
    //   // });
    // });

    // this.vehicleFuelType = fuelType
    // console.log("fuelType", fuelType);

    const vtm = this.vehicleTypeMasterData.find(
      e => e.id === vehicle.vehicleTypeMaster
    );

    // this.fuelType.nativeElement.value = vtm.fuelType;
    // this.fuelEntryForm.patchValue({
    //   fuelType: vtm.fuelType,
    // });

    // this.fuelTypeForRate = vtm.fuelType;
    // this.vtmService.getFuelTypes(vtm.fuelType);
    this.vtmService.fuelTypes$.subscribe((data: any) => {
      let filterFuel = data.filter((fuel: { id: any; }) => fuel.id === vtm.fuelTypeId);
      // this.fuelTypeId = filterFuel?.[0]?.id;
      // this.fuelEntryForm.patchValue({
      console.log("filterFuel", filterFuel[0]?.value);

      this.vehicleFuelType = filterFuel[0].value
      // });
    }  // }
    )


    this.paymentModeList = this.statusList;
    const pCards = this.petroCards.filter((e: any) =>
      e.assignVehicle.some((petroCardId: any) => petroCardId === vehicle.id)
    );

    if (pCards.length > 0) {
      const cardNames = [
        ...new Set(
          pCards.map(item => {
            return {
              value: item.id,
              key: `${item.cardName} - ${item.cardNumber}`,
            };
          })
        ),
      ];
      const cardName = pCards
        .filter(
          (item: any) =>
            !this.paymentModeList.some(
              (option: any) => option.value === item.id
            )
        )
        .map(item => ({
          value: item.id,
          key: `${item.cardName} - ${item.cardNumber}`,
        }));
      if (cardNames.length > 0) {
        this.paymentModeList = [...this.paymentModeList, ...cardName];
      }
    }
  }

  // saveItem() {
  //   let duration = 0;
  //   if (
  //     this.chargingchargingStartDate.nativeElement.value &&
  //     this.chargingchargingStartTime.nativeElement.value
  //   ) {
  //     const chargingStartDate = moment(
  //       `${this.chargingchargingStartDate.nativeElement.value} ${this.chargingchargingStartTime.nativeElement.value}`,
  //       'DD/MM/YYYY hh:mm A'
  //     );
  //     const chargingEndDate = moment(
  //       `${this.chargingchargingEndDate.nativeElement.value} ${this.chargingchargingEndTime.nativeElement.value}`,
  //       'DD/MM/YYYY hh:mm A'
  //     );
  //     duration = moment.duration(chargingEndDate.diff(chargingStartDate)).asMinutes();
  //     console.log('duration', duration, typeof (duration));
  //     if (duration < 0) {
  //       this.chargingchargingEndDate.nativeElement.value = null;
  //       this.chargingchargingEndTime.nativeElement.value = null;
  //       this.toasterService.error(
  //         'Charging end date/time should be greater than start date'
  //       );
  //       this.displayError = true
  //     }
  //     // else{
  //     //   return;
  //     // } 
  //   }
  //   let obj = {};
  //   if (this.type === 'vehicle') {
  //     console.log("inside the if")
  //     obj = {
  //       chargingStation: this.chargingStation.value,
  //       odometerReading: this.odometerReading.nativeElement.value,
  //       chargingchargingStartDate: this.chargingchargingStartDate.nativeElement.value
  //         ? moment(this.chargingchargingStartDate.nativeElement.value, 'DD/MM/YYYY')
  //         : null,
  //       chargingchargingStartTime: this.chargingchargingStartTime.nativeElement.value,
  //       chargingchargingEndDate:
  //         duration < 0 && !Number.isNaN(duration)
  //           ? null
  //           : this.chargingchargingEndDate.nativeElement.value
  //             ? moment(this.chargingchargingEndDate.nativeElement.value, 'DD/MM/YYYY')
  //             : null,
  //       chargingchargingEndTime:
  //         duration < 0 && !Number.isNaN(duration)
  //           ? null
  //           : this.chargingchargingEndTime.nativeElement.value,
  //       chargingDuration:
  //         duration < 0 && !Number.isNaN(duration) ? 0 : duration,
  //       totalEnergy: this.totalEnergy.nativeElement.value,
  //       price: this.price.nativeElement.value,
  //       energyCost:
  //         this.totalEnergy.nativeElement.value * this.price.nativeElement.value,
  //       paymentMode: this.paymentMode.value,
  //       receiptNumber: this.receiptNumber.nativeElement.value,
  //       remarks: this.remarks.nativeElement.value,
  //       uuid: uuidv4(),
  //     };
  //   } else {
  //     console.log("else part of charrging station");
  //     obj = {
  //       vehicleNo: this.vehicleNo.value,
  //       driverName: this.driverName.value,
  //       odometerReading: this.odometerReading.nativeElement.value,
  //       chargingchargingStartDate: this.chargingchargingStartDate.nativeElement.value
  //         ? moment(this.chargingchargingStartDate.nativeElement.value, 'DD/MM/YYYY')
  //         : null,
  //       chargingchargingStartTime: this.chargingchargingStartTime.nativeElement.value,
  //       chargingchargingEndDate:
  //         duration < 0 && !Number.isNaN(duration)
  //           ? null
  //           : this.chargingchargingEndDate.nativeElement.value
  //             ? moment(this.chargingchargingEndDate.nativeElement.value, 'DD/MM/YYYY')
  //             : null,
  //       chargingchargingEndTime:
  //         duration < 0 && !Number.isNaN(duration)
  //           ? null
  //           : this.chargingchargingEndTime.nativeElement.value,
  //       chargingDuration:
  //         duration < 0 && !Number.isNaN(duration) ? 0 : duration,
  //       totalEnergy: this.totalEnergy.nativeElement.value,
  //       price: this.price.nativeElement.value,
  //       energyCost:
  //         this.totalEnergy.nativeElement.value * this.price.nativeElement.value,
  //       paymentMode: this.paymentMode.value,
  //       receiptNumber: this.receiptNumber.nativeElement.value,
  //       remarks: this.remarks.nativeElement.value,
  //       uuid: uuidv4(),
  //     };
  //   }
  //   console.log("dailog Ref", obj)
  //   this.dialogRef.close(obj);
  //   this.paymentModeList = this.statusList;
  // }

  submitForm() {
    console.log('this.fuelEntryForm.value', this.fuelEntryForm.value);
    const price = this.fuelEntryForm.controls['price']?.value
    const totalEnergy = this.fuelEntryForm.controls['totalEnergy']?.value

    if (price) {
      const value =
        price * totalEnergy;
      this.fuelEntryForm.controls['energyCost']?.setValue(value)
    }
    // if (
    //   this.chargingchargingStartDate.nativeElement.value &&
    //   this.chargingchargingStartTime.nativeElement.value
    // ) {
    //   const chargingStartDate = moment(
    //     `${this.chargingchargingStartDate.nativeElement.value} ${this.chargingchargingStartTime.nativeElement.value}`,
    //     'DD/MM/YYYY hh:mm A'
    //   );
    //   const chargingEndDate = moment(
    //     `${this.chargingchargingEndDate.nativeElement.value} ${this.chargingchargingEndTime.nativeElement.value}`,
    //     'DD/MM/YYYY hh:mm A'
    //   );


    //   // else{
    //   //   return;
    //   // } 
    // }

    // const vehicleNo = this.fuelEntryForm?.value?.vehicleNo
    // const driverName = this.fuelEntryForm?.value?.driverName


    // if (vehicleNo && driverName) {
    //   const driver = this.allDrivers.find((x) => x.name === driverName)
    //   this.fuelEntryForm.value.driverName = driver?.id

    //   const vehicle = this.allVehicle.find((x) => x.numberPlate === vehicleNo)
    //   this.fuelEntryForm.value.vehicleNo = vehicle?.id
    // }

    // this.convertMomentToDate(this.fuelEntryForm.value)
    console.log('this.fuelEntryForm', this.fuelEntryForm.value);
    // if(this.odometerReading.nativeElement.value < this.lastOdometerreading) {
    //   console.log("less odomegter reading", this.odometerReading.nativeElement.value , this.lastOdometerreading);            
    //   this.odometerReading.nativeElement.value = null;
    //   return this.toasterService.showToasterWithAction(
    //     'Odometer reading should be greater than last odometer reading',
    //     'Ok'
    //   );

    // }
    // this.fuelEntryForm.value['fuelTypeId'] = this.fuelTypeId;
    // this.fuelEntryForm.value.fuelAmount =
    // this.price.nativeElement.value * this.fuelQty.nativeElement.value;
    if (this.action === 'create') {
      this.dialogRef.close(this.fuelEntryForm.value);
    } else if (this.action === 'edit') {
      this.dialogRef.close(this.fuelEntryForm.value);
    }
  }

  checkInvalidCategory(value: any, data: any) {
    if (value) {
      const isInvalid = this.validationService.checkInvalidData(value, data);
      if (isInvalid) {
        return true;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options", options);
    console.log("value", value);
    console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    // if (value === null && control === 'model') {
    //   console.log("copyModels", this.copyModels);
    //   return this.copyModels;
    // }
    if (value === null || value === '' || filterValue === null || filterValue === undefined || filterValue === '') {
      return options;
    }

    console.log("filterValue", filterValue);

    if (control === 'driver') {
      return options.filter((option: { [x: string]: string; }) =>
        option['name']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'vehicle') {
      return options.filter((option: { [x: string]: string; }) =>
        option['numberPlate']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'vendor') {
      return options.filter((option: { [x: string]: string; }) =>
        option['vendorName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    else return [];
  }
}
