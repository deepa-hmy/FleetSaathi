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
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { FuelEntryService } from '../fuel-entry.service';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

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
  @ViewChild('fuelStation') fuelStation: any;
  @ViewChild('vehicleNo') vehicleNo: any;
  @ViewChild('driverName') driverName: any;
  @ViewChild('fuelDate') fuelDate: ElementRef;
  @ViewChild('fuelTime') fuelTime: ElementRef;
  @ViewChild('fuelType') fuelType: ElementRef;
  @ViewChild('odometerReading') odometerReading: ElementRef;
  @ViewChild('fuelQty') fuelQty: ElementRef;
  @ViewChild('fuelRate') fuelRate: ElementRef;
  @ViewChild('fuelAmount') fuelAmount: ElementRef;
  @ViewChild('paymentMode') paymentMode: any = null;
  @ViewChild('remarks') remarks: ElementRef;
  @ViewChild('receiptNumber') receiptNumber: ElementRef;
  action = 'create';
  minEndDate: Date | null = null;
  driverList: any[] = [];
  allDrivers: any[] = [];
  petroCards: any[] = [];
  vehicleList: any[] = [];
  allVehicle: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  fuelStationList: any[] = [];
  vendorData: any[] = [];
  selectedVehicleId: any;
  statusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  paymentModeList: any[];
  fuelTypeId: string;
  type = 'fuelStation';
  fuelEntryForm: FormGroup;
  val: any;
  form: any;
  fuelStationForRate: any;
  vehicleForRate: any;
  fuelTypeForRate: any;
  prevOdometerReading: any;
  hasChange: boolean;
  lastOdometerreading: any;
  odometerReadingControl: FormControl;

  petroCardAmount: any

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
    public odometerService: OdometerService,
    public fuelEntryService: FuelEntryService,
    private validationService: ValidationService,
    private fb: FormBuilder,
    private backendService: BackendService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("this.data->>", data);

    this.hasChange = false;
    this.getFuelStation();
    this.getDriverList();
    this.getPetroCards();
    this.getVehicles();
    console.log('data', data);
    this.data.action === 'create'
      ? (this.action = 'create')
      : (this.action = 'edit');
    this.data.value === 'fuelStation'
      ? (this.type = 'fuelStation')
      : (this.type = 'vehicle');

    if (this.data && this.data.data) {
      this.val = this.data.data;
    }
    if (this.data && this.data.form) {
      this.form = this.data.form;
    }

    if (this.type === 'fuelStation') {
      this.fuelEntryForm = this.fb.group({
        vehicleNo: [
          (this.val && this.val?.vehicleNo) ?? null,
          Validators.compose([Validators.required]),
        ],
        driverName: [
          (this.val && this.val?.driverName) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelType: [
          (this.val && this.val?.fuelType) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelDate: [
          (this.val && this.val?.fuelDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        fuelTime: [
          (this.val && this.val?.fuelTime) ?? moment().format('HH:mm'),
          Validators.compose([Validators.required]),
        ],
        odometerReading: [
          (this.val && this.val?.odometerReading) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelQty: [
          (this.val && this.val?.fuelQty) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelRate: [
          (this.val && this.val?.fuelRate) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelAmount: [
          (this.val && this.numberWithCommas(this.val?.fuelAmount)) ?? null,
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
      });

    } else {

      this.selectedVehicleId = this.data?.form?.vehicleNo ?? this.data?.form?.vehicleValue
      console.log("selectedVehicleId", this.selectedVehicleId);

      this.fuelEntryForm = this.fb.group({
        vehicleNo: [
          (this.form && this.form?.vehicleNo) ?? null,
          Validators.compose([]),
        ],
        fuelStation: [
          (this.val && this.val?.fuelStation) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelDate: [
          (this.val && this.val?.fuelDate) ?? new Date(),
          Validators.compose([Validators.required]),
        ],
        fuelTime: [
          (this.val && this.val?.fuelTime) ?? moment().format('HH:mm'),
          Validators.compose([]),
        ],
        odometerReading: [
          (this.val && this.val?.odometerReading) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelQty: [
          (this.val && this.val?.fuelQty) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelRate: [
          (this.val && this.val?.fuelRate) ?? null,
          Validators.compose([Validators.required]),
        ],
        fuelAmount: [
          (this.val && this.numberWithCommas(this.val?.fuelAmount)) ?? null,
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
      });
    }

    this.odometerReadingControl = this.fuelEntryForm.controls['odometerReading'] as FormControl;
  }

  ngOnInit() {
    this.fuelEntryForm.get('fuelQty')?.valueChanges.subscribe(() => {
      this.validatePaymentMode();
    });

    this.fuelEntryForm.get('fuelRate')?.valueChanges.subscribe(() => {
      this.validatePaymentMode();
    });

    if (this.fuelEntryForm) {
      const vehicleControl = this.fuelEntryForm.get('vehicleNo');
      const driverControl = this.fuelEntryForm.get('driverName');
      const fuelStationControl = this.fuelEntryForm.get('fuelStation');

      // if (vehicleControl) {
      //   vehicleControl.valueChanges.subscribe(x => {
      //     this.vehicleList = this.filterOptions(this.allVehicle, x, 'vehicle');
      //   });
      // }
      if (vehicleControl) {
        vehicleControl.valueChanges.subscribe(x => {
          // keep existing filtering behaviour
          this.vehicleList = this.filterOptions(this.allVehicle, x, 'vehicle');

          // If user typed/selected exact numberPlate, find full vehicle object
          // (x could be string numberPlate or the full vehicle object depending on UI)
          let selectedVehicle: any = null;

          if (typeof x === 'string') {
            selectedVehicle = this.allVehicle?.find(v => v.numberPlate === x);
          } else if (x && typeof x === 'object') {
            // if UI provides object directly
            selectedVehicle = x;
          }

          if (selectedVehicle) {
            // set selectedVehicleId so other logic can use it
            this.selectedVehicleId = selectedVehicle.id;

            // store last odometer reading for validation/display
            this.lastOdometerreading = selectedVehicle.odometerReading ?? this.lastOdometerreading;

            // call existing method to set fuel type, payment cards, recent rate etc.
            // this method expects a vehicle object (you already use it elsewhere)
            this.getFuelTypeByVehicle(selectedVehicle);
          }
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

  validatePaymentMode() {
    const fuelQty = this.fuelEntryForm.controls['fuelQty'].value || 0;
    const fuelRate = this.fuelEntryForm.controls['fuelRate'].value || 0;
    const fuelAmount = fuelQty * fuelRate;

    if (fuelAmount > this.petroCardAmount) {
      this.fuelEntryForm.controls['paymentMode'].setErrors({ maxAmountExceeded: true });
    } else {
      this.fuelEntryForm.controls['paymentMode'].setErrors(null);
    }
  }
  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    // if (this.action === 'edit') this.patchValues(this.data.data);
    this.fuelEntryForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  patchValues(val: any) {
    console.log('val', val, this.action, this.type);
    // this.
    // if (this.type === 'fuelStation') {
    //   if (val?.vehicleNo) {
    //     this.vehicleNo.value = val?.vehicleNo;
    //   }
    //   if (val?.driverName) {
    //     this.driverName.value = val?.driverName;
    //   }
    // } else {
    //   if (val?.fuelStation) {
    //     this.fuelStation.value = val?.fuelStation;
    //   }
    // }
    // this.fuelDate.nativeElement.value = val?.fuelDate
    //   ? moment(val?.fuelDate).format('DD/MM/YYYY')
    //   : null;
    // this.fuelTime.nativeElement.value = val?.fuelTime;
    // // this.fuelType.nativeElement.value = val?.fuelType;
    // this.odometerReading.nativeElement.value = val?.odometerReading;
    // this.fuelQty.nativeElement.value = val?.fuelQty;
    // this.fuelRate.nativeElement.value = val?.fuelRate;
    // this.fuelAmount.nativeElement.value = val?.fuelAmount
    //   ? this.numberWithCommas(val?.fuelAmount)
    //   : '';
    // this.paymentMode.value = val?.paymentMode;
    // this.remarks.nativeElement.value = val?.remarks;
    // this.receiptNumber.nativeElement.value = val?.receiptNumber;
  }

  specifiedValue(values: any) {
    console.log('values', values);
    if (values && values?.fuelValue === 'fuelStation') {
      const fuelStation = this.fuelStationList.find(
        (x: any) => x.vendorName == values.fuelStation
      );
      this.fuelStationForRate = fuelStation?.id ?? null;
    } else {
      this.vehicleForRate = values.vehicleValue;
      this.fuelTypeForRate = values.fuelType;
    }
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

  onStartDateChange(event: any): void {
    this.minEndDate = new Date(event.value);
  }

  getDriverList() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(data => {
      console.log("getAllEmployeeMaster", data);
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
    this.petroCardService.getAllPetroCard("Active").subscribe(async (data: any) => {
      this.petroCards = await data;
      console.log('this.petroCards in getPetroCards', this.petroCards);
      if (this.val && this.action === 'edit') {
        const pCards = this.petroCards.filter((e: any) =>
          e.assignVehicle.some(
            (petroCardId: any) => petroCardId === this.val.vehicleNo
          )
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
            this.cdRef.detectChanges();
          }
        }
      }
      if (this.form && this.form.vehicleValue) {
        const pCards = this.petroCards.filter((e: any) =>
          e.assignVehicle.some(
            (petroCardId: any) => petroCardId === this.form.vehicleValue
          )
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
            console.log('this.paymentModeList', this.paymentModeList);
            this.cdRef.detectChanges();
          }
        }
      }
    });
  }

  onPaymentSelect(e: any) {
    const card = this.petroCards?.find((x) => x.id === e.value)

    const cardEntries = this.data?.itemList?.filter((x: any) => x.paymentMode === card.id)

    if (cardEntries) {
      console.log("card2", cardEntries)
      const totalFuelAmount = cardEntries?.reduce((sum: any, entry: { fuelAmount: any; }) => sum + entry?.fuelAmount, 0);
      console.log("fuel amt", totalFuelAmount);
      this.petroCardAmount = card?.closingBalance - totalFuelAmount

    } else {
      console.log("e", card)
      this.petroCardAmount = card?.closingBalance
      console.log("petroCardAmount", this.petroCardAmount)
    }


    this.validatePaymentMode()
  }

  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel', 'Active')
      .then((data: any) => {
        this.fuelStationList = data.sort((a: any, b: any) => a.vendorName.localeCompare(b.vendorName));
        this.vendorData = data;
        console.log("this.fuelStationList", this.fuelStationList);
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  // getOdometerReading(): string {
  //   console.log("vehicleList",this.vehicleList);

  //   const matchItem = this.vehicleList.find(item =>
  //     this.form?.formType === 'vehicle'
  //       ? item.id === this.form?.vehicleValue
  //       : item.id === this.fuelEntryForm?.value.vehicleNo
  //   );
  //   this.lastOdometerreading = matchItem?.odometerReading;
  //   return matchItem?.odometerReading
  //     ? `Last odometer reading: ${matchItem?.odometerReading}`
  //     : '';
  // }

  // async checkOdometerReading(event: any) {
  //   let odometerValue = event.target.value;
  //   let date = this.fuelEntryForm?.controls['fuelDate'].value;
  //   let vehicleId = this.fuelEntryForm?.controls['vehicleNo'].value;
  //   console.log("odometerValue", odometerValue);
  //   console.log("vehicleId", vehicleId);
  //   console.log("date", date);
  //   let checkOdometer = await this.odometerService.checkOdoMeterValue(odometerValue, date, vehicleId, this.lastOdometerreading)
  //   console.log("checkOdometer", checkOdometer);

  // }

  getVehicles() {
    this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
      // this.vehicleRegisterService
      //   .getAllVehicleMaster()
      this.backendService.getAllVehicleMasterOfLoggedInUser('Active')

        .subscribe(async (data2: any) => {


          const vehicle = data2.find((x: any) => x.id === this.val?.vehicleNo)
          // this.fuelEntryForm.controls['vehicleNo']?.setValue(vehicle?.numberPlate)
          if (vehicle) {
            // set displayed value AND emit the valueChanges event so selection logic runs
            this.fuelEntryForm.controls['vehicleNo']?.setValue(vehicle.numberPlate, { emitEvent: true });

            // also call selection handler directly to be safe (no logic broken)
            this.selectedVehicleId = vehicle.id;
            this.lastOdometerreading = vehicle.odometerReading ?? this.lastOdometerreading;
            this.getFuelTypeByVehicle(vehicle);
          }

          const driver = this.allDrivers.find((x) => x.id === this.val?.driverName)
          this.fuelEntryForm.controls['driverName']?.setValue(driver?.name)

          console.log("vehicle", vehicle, this.allVehicle);

          this.vehicleTypeMasterData = data1;
          if (!data2) {
            this.vehicleList = [];
            this.tempVehicleList = [];
            return;
          }
          if (this.form && this.form?.formType === 'vehicle') {
            const matchRecord = data2.find(
              (item: any) => item.id === this.form?.vehicleValue
            );
            if (matchRecord && matchRecord.odometerReading) {
              this.prevOdometerReading = matchRecord.odometerReading;
            }
          }
          this.vehicleList = await data2.filter((vehicle: any) => {
            return data1.some((vtm: any) => {
              return (
                vtm.id === vehicle.vehicleTypeMaster &&
                this.getNameById(vtm.fuelTypeId) !== 'Electric'
              );
            });
          });

          // this.allVehicle = this.vehicleList
          // console.log(" this.vehicleList 506", this.vehicleList)
          // if (this.data?.action == 'create' && this.data?.vehicle) {
          //   this.fuelEntryForm.controls['vehicleNo'].setValue(this.data?.vehicle.numberPlate)
          // }

          // if (this.data?.action == 'create' && this.data?.driver) {
          //   this.fuelEntryForm.controls['driverName'].setValue(this.data?.driver.name)
          // }
          this.allVehicle = this.vehicleList;
          console.log(" this.vehicleList 506", this.vehicleList);

          if (this.data?.action === 'create' && this.data?.vehicle) {

            // Set value + trigger valueChanges
            this.fuelEntryForm.controls['vehicleNo']
              .setValue(this.data.vehicle.numberPlate, { emitEvent: true });

            // Find full vehicle object
            const vehicleObj = this.allVehicle?.find(
              v => v.numberPlate === this.data.vehicle.numberPlate
            );

            // Apply selection logic once
            if (vehicleObj) {
              this.selectedVehicleId = vehicleObj.id;
              this.lastOdometerreading = vehicleObj.odometerReading ?? this.lastOdometerreading;
              this.getFuelTypeByVehicle(vehicleObj);  // <-- Required by your logic
            }
          }

          if (this.data?.action === 'create' && this.data?.driver) {
            this.fuelEntryForm.controls['driverName']
              .setValue(this.data.driver.name, { emitEvent: true });
          }

        });
    });
    console.log(" this.vehicleList 509", this.vehicleList)
  }

  getNameById(data: any) {
    console.log("getNameById", data)
    let vehData = this?.data?.fuelData?.find((value: any) => value?.id === data)
    return vehData?.value;
  }

  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Remove ',
          message: 'Are you sure?',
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

  async getRecentRate() {
    if (this.form && this.form.formType === 'fuelStation') {
      const fuelStation = this.fuelStationList.find(
        (x: any) => x.vendorName == this.form.fuelValue
      );
      this.fuelStationForRate = fuelStation?.id ?? null;
    } else {
      this.fuelTypeForRate = this.form.fuelType;
    }

    this.fuelEntryService
      .getRecentRate(this.fuelStationForRate, this.fuelTypeForRate)
      .then((data: any) => {
        if (data)
          console.log("data852", data);

        this.fuelEntryForm.patchValue({
          fuelRate: data,
        });
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  getRecentRateByFuel(fuel: any) {
    const fuelStation = this.fuelStationList.find(
      (x: any) => x.vendorName == fuel.vendorName
    );
    this.fuelStationForRate = fuelStation?.id ?? null;
    this.getRecentRate();
  }

  getFuelTypeByVehicle(vehicle: any) {
    console.log("vehicle", vehicle);

    this.fuelEntryForm.patchValue({
      fuelRate: null,
    });
    this.paymentModeList = this.statusList;
    const vtm = this.vehicleTypeMasterData.find(
      e => e.id === vehicle.vehicleTypeMaster
    );

    this.selectedVehicleId = vehicle.id


    // this.fuelType.nativeElement.value = vtm.fuelType;
    // this.fuelEntryForm.patchValue({
    //   fuelType: vtm.fuelType,
    // });

    this.fuelTypeForRate = vtm?.fuelType ?? vtm?.fuelTypeId;
    // this.vtmService.getFuelTypes(vtm.fuelType);
    this.vtmService.fuelTypes$.subscribe((data: any) => {
      let filterFuel = data.filter((fuel: { id: any; }) => fuel.id === vtm.fuelTypeId);
      this.fuelTypeId = filterFuel?.[0]?.id;
      this.fuelEntryForm.patchValue({
        fuelType: filterFuel[0].value,
      });

      const fuelStation = this.fuelStationList.find(
        (x: any) => x.vendorName == this.form?.fuelValue
      );


      // this.fuelStationForRate = fuelStation?.id ?? null;
      // this.getRecentRate();
      // const fuelPrice = this.data?.fuelList?.find((x: any) => x?.fuelTypeValue === filterFuel[0].value)

      // this.fuelEntryForm.patchValue({ fuelAmount: fuelPrice?.fuelAmount })
    })

    this.getRecentRate();

    // this.fuelItemList[i].fuelType = vtm.fuelType;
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

  onInputQty(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,3})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }
    if (this.fuelRate.nativeElement.value) {
      const value =
        this.fuelRate.nativeElement.value * this.fuelQty.nativeElement.value;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelAmount.nativeElement.value = formattedValue.replace('.00', '');
      this.fuelEntryForm.patchValue({
        fuelAmount: formattedValue.replace('.00', '') ?? null,
      });
    }
  }

  onInputRate(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    const regExp = /^\d*(\.\d{0,2})?$/;
    if (!regExp.test(value)) {
      inputElement.value = value.slice(0, -1);
    }

    if (this.fuelQty.nativeElement.value) {
      const value =
        this.fuelRate.nativeElement.value * this.fuelQty.nativeElement.value;

      const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const formattedValue = indianCurrencyFormatter.format(value);
      this.fuelAmount.nativeElement.value = formattedValue.replace('.00', '');
      this.fuelEntryForm.patchValue({
        fuelAmount: formattedValue.replace('.00', '') ?? null,
      });
    }
  }

  saveItem() {
    let obj = {};
    if (this.type === 'vehicle') {
      obj = {
        fuelStation: this.fuelStation.value,
        odometerReading: this.odometerReading.nativeElement.value,
        fuelDate: this.fuelDate.nativeElement.value
          ? moment(this.fuelDate.nativeElement.value, 'DD/MM/YYYY')
          : null,
        fuelTime: this.fuelTime.nativeElement.value,
        // fuelType: this.fuelType.nativeElement.value,
        fuelQty: this.fuelQty.nativeElement.value,
        fuelRate: this.fuelRate.nativeElement.value,
        fuelAmount:
          this.fuelQty.nativeElement.value * this.fuelRate.nativeElement.value,
        paymentMode: this.paymentMode.value,
        remarks: this.remarks.nativeElement.value,
        receiptNumber: this.receiptNumber.nativeElement.value,
        uuid: uuidv4(),
      };
    } else {
      obj = {
        vehicleNo: this.vehicleNo.value,
        driverName: this.driverName.value,
        odometerReading: this.odometerReading.nativeElement.value,
        fuelDate: this.fuelDate.nativeElement.value
          ? moment(this.fuelDate.nativeElement.value, 'DD/MM/YYYY')
          : null,
        fuelTime: this.fuelTime.nativeElement.value,
        fuelType: this.fuelType.nativeElement.value,
        fuelQty: this.fuelQty.nativeElement.value,
        fuelRate: this.fuelRate.nativeElement.value,
        fuelAmount:
          this.fuelQty.nativeElement.value * this.fuelRate.nativeElement.value,
        paymentMode: this.paymentMode.value,
        remarks: this.remarks.nativeElement.value,
        receiptNumber: this.receiptNumber.nativeElement.value,
        uuid: uuidv4(),
      };
    }
    this.dialogRef.close(obj);
    this.paymentModeList = this.statusList;
  }

  submitForm() {
    console.log('this.fuelEntryForm.value', this.fuelEntryForm.value);

    const vehicleNo = this.fuelEntryForm?.value?.vehicleNo
    const driverName = this.fuelEntryForm?.value?.driverName


    if (vehicleNo && driverName) {
      const driver = this.allDrivers.find((x) => x.name === driverName)
      this.fuelEntryForm.value.driverName = driver?.id

      const vehicle = this.allVehicle.find((x) => x.numberPlate === vehicleNo)
      this.fuelEntryForm.value.vehicleNo = vehicle?.id
    }

    this.convertMomentToDate(this.fuelEntryForm.value)
    console.log('this.fuelEntryForm', this.fuelEntryForm.value);
    // if(this.odometerReading.nativeElement.value < this.lastOdometerreading) {
    //   console.log("less odomegter reading", this.odometerReading.nativeElement.value , this.lastOdometerreading);            
    //   this.odometerReading.nativeElement.value = null;
    //   return this.toasterService.showToasterWithAction(
    //     'Odometer reading should be greater than last odometer reading',
    //     'Ok'
    //   );

    // }
    this.fuelEntryForm.value['fuelTypeId'] = this.fuelTypeId;
    this.fuelEntryForm.value.fuelAmount =
      this.fuelRate.nativeElement.value * this.fuelQty.nativeElement.value;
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

  convertMomentToDate(obj: any) {
    if (obj === null || obj === undefined) {
      return;
    }

    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        const value = obj[prop];
        if (this.isMoment(value)) {
          obj[prop] = value.toDate();
        } else if (typeof value === 'object') {
          this.convertMomentToDate(value);
        }
      }
    }
  }

  isMoment(value: any): value is moment.Moment {
    return value instanceof moment;
  }
}
