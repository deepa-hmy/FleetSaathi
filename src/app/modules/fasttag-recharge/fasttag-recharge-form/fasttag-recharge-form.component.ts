import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import * as moment from 'moment';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom, forkJoin, take } from 'rxjs';
import { FastTagService } from '../../fast-tag/fast-tag.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { FasttagRechargeService } from '../fasttag-recharge.service';

@Component({
  selector: 'app-fasttag-recharge-form',
  templateUrl: './fasttag-recharge-form.component.html',
  styleUrls: ['./fasttag-recharge-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})

export class FasttagRechargeFormComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;

  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  fastTagRechargeForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  vehicleData: any[] = [];
  fastTagMasterData: any = [];
  plazaData: any = [];
  statusList: string[] = ['Cash', 'Card', 'UPI', 'Net Banking', 'Credit Card']
  allVehicleData: any = [];
  allBankData: any = [];
  bankData: any = [];
  // bankData: any = [{
  //   id: '011',
  //   bankName: "HDFC"
  // }, {
  //   id: '022',
  //   bankName: "SBI"
  // }].sort((a, b) => a.bankName.localeCompare(b.bankName));
  limitSet = false;
  currentactivityObjData: any
  selectedVehicle: any;
  linkedBankControl: FormControl;
  fastTagId: any;
  currentAmount: any;
  tempVehicleList: any;

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private fasttagRechargeService: FasttagRechargeService,
    private fastTagService: FastTagService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<FasttagRechargeFormComponent>,
    public dialog: MatDialog,
    public vehicleMasterService: VehicleRegisterService,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", this.data);
    // this.action = 'create';
    // this.action = 'create';
    this.action = this.data?.action;
    this.hasChange = false;
    //Create form based on service item interface
    this.fastTagRechargeForm = this.fb.group({
      linkedBank: [null, Validators.compose([Validators.required])],
      amount: [0, Validators.compose([Validators.required])],
      paymentMode: [
        null,
        Validators.compose([
          Validators.required,
          // this.validatePaymentMode.bind(this),
        ]),
      ],
      // status: ['Active', Validators.compose([Validators.required])],
      referenceNumber: [null,],
      referenceDate: [new Date(), Validators.compose([Validators.required])],
      rechargeDate: [
        new Date(),
        Validators.compose([Validators.required]),
      ]
    });

    // this.fasttagRechargeService.getAllPlazaMaster().subscribe((data) => {
    //   this.plazaData = data;
    // })
  }

  ngOnInit() {
    console.log("data", this.data);
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.tempVehicleList = data;
    });
    this.initializeData()
    if (this.fastTagRechargeForm) {
      // const linkedBank = this.fastTagRechargeForm.get('linkedBank');
      // const vehicle = this.fastTagRechargeForm.get('vehicleId');
      // if (vehicle) {
      //   vehicle.valueChanges.subscribe(vehicle => {
      //     this.vehicleData = this.filterOptions(this.allVehicleData, vehicle, 'vehicle');
      //     console.log("this.vehicleData after", this.vehicleData);
      //   });
      // }
      const linkedBank = this.fastTagRechargeForm.get('linkedBank');
      if (linkedBank) {
        linkedBank.valueChanges.subscribe(name => {
          const isId = this.allBankData.some((x: any) => x.id === name);

          if (isId) {
            this.bankData = this.allBankData;  // prevents [] and removes invalid error
            return;
          }

          this.bankData = this.filterOptions(this.allBankData, name, 'bank');


          console.log("this.bankData after", this.bankData);
        });
        setInterval(() => {
          console.log("Form Valid:", this.fastTagRechargeForm.valid);
          console.log("linkedBank:", this.fastTagRechargeForm.controls['linkedBank'].value);
          console.log("linkedBank Errors:", this.fastTagRechargeForm.controls['linkedBank'].errors);
        }, 1500);

      }
    }
  }

  initializeData() {
    forkJoin({
      banks: firstValueFrom(this.fastTagService.getAllBanksData()),
      bankName: firstValueFrom(this.fastTagService.getAllBankName()),
      vehicleData: firstValueFrom(this.fasttagRechargeService.getAllVehicleOfLoggedinUser()),
      fastTagMasterData: firstValueFrom(this.fastTagService.getAllFastTag()),
    }).subscribe({
      next: ({ banks, bankName, vehicleData, fastTagMasterData }) => {
        console.log("vehicleData", vehicleData);
        this.fastTagMasterData = fastTagMasterData

        // banks.forEach((item: any) => {
        //   const bank = bankName.find((x: any) => x.id === item.bankName);
        //   item['bank'] = bank ? bank?.['value'] : null
        // })
        banks.forEach((item: any) => {
          const bankItem = bankName.find(
            (x: any) =>
              x.id == item.bankNameId ||
              x.id == item.bankName ||
              x.id == item.bank
          );

          item.bank = bankItem ? bankItem['value'] : '';   // NEVER null
        });



        const filteredVehicles = vehicleData.filter((vehicle: any) => {
          return fastTagMasterData.some((item: any) =>
            item?.vehicleId === vehicle?.id && item?.status === 'Active'
          );
        });

        this.vehicleData = filteredVehicles;
        this.allVehicleData = filteredVehicles;

        this.bankData = banks
        this.allBankData = banks

        if (this.data.action === 'edit') {
          this.action = 'edit';
          this.handlePatchForm(vehicleData);
        }
        else if (this.data.action === 'view') {
          this.action = 'view';
          this.fastTagRechargeForm.disable();
          this.handlePatchForm(vehicleData);
        }
        else {
          this.action = 'create';
        }

      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }

<<<<<<< Updated upstream
 handlePatchForm(vehicleData: any) {
=======
  // handlePatchForm(vehicleData: any) {
  //   this.action = this.data.action;
  //   this.fasttagRechargeService.getFastTagRechargeById(this.data.id)
  //     .then(async (scm: DocumentData | null) => {
  //       if (!scm) {
  //         this.toasterService.error('Petro card not found');
  //         return;
  //       }
  //       this.formatDates(scm);
  //       console.log("scm 196", scm);
  //       let fastTagData = this.fastTagMasterData.find((x: any) => x.vehicleId == scm?.['vehicleId']);
  //       console.log("fastTagData", fastTagData);
  //       this.fastTagId = fastTagData?.fastTagId;
  //       this.currentAmount = this.allBankData.find((data: any) => data.id = scm?.['linkedBank'])?.closingBalance;
  //       // this.currentAmount = fastTagData?.closingBalance;
  //       this.fastTagRechargeForm.patchValue(scm as any);
  //       let linkedBankId = this.fastTagRechargeForm.controls['linkedBank'].value.toUpperCase().trim();
  //       if (linkedBankId) {
  //         console.log("linkedBankId", linkedBankId)
  //         const item = this.allBankData.find(
  //           (x: any) => x.id == scm?.['linkedBank']
  //         );
  //         // this.fastTagRechargeForm.controls['linkedBank'].setValue(
  //         //   item ? `${item.bank} - ${item.accountNo}` : ''
  //         // ); // Use setValue to update
  //         if (item) {
  //           const displayValue = `${item.bank || ''} - ${item.accountNo || ''}`.trim();
  //           this.fastTagRechargeForm.controls['linkedBank'].setValue(displayValue);
  //           const item = this.allBankData.find(
  //             (x: any) => x.id == scm['linkedBank']
  //           );

  //           if (item) {
  //             const bankName = item.bank || '';     // protect against null
  //             const accNo = item.accountNo || '';
  //             this.fastTagRechargeForm.controls['linkedBank'].setValue(
  //               `${bankName} - ${accNo}`
  //             );
  //           }

  //         }

  //       }
  //       // this.selectedVehicle = vehicleData.find((x: any) => x.id === scm?.['vehicleId']);
  //       this.hasChange = false;
  //     });
  // }
  handlePatchForm(vehicleData: any) {
>>>>>>> Stashed changes
  this.action = this.data.action;

  this.fasttagRechargeService.getFastTagRechargeById(this.data.id)
    .then(async (scm: DocumentData | null) => {
<<<<<<< Updated upstream

      if (!scm) {
        this.toasterService.error('Petro card not found');
        return;
      }

      this.formatDates(scm);
      console.log("scm 196", scm);

      let fastTagData = this.fastTagMasterData.find(
        (x: any) => x.vehicleId == scm?.['vehicleId']
      );

      console.log("fastTagData", fastTagData);

      this.fastTagId = fastTagData?.fastTagId;

      this.currentAmount = this.allBankData.find(
        (data: any) => data.id == scm?.['linkedBank']
      )?.closingBalance;

      // ---------------------------------------
      // 🔥 IMPORTANT: Disable linkedBank before patching
      // ---------------------------------------
      if (this.action === 'edit') {
        this.fastTagRechargeForm.controls['linkedBank'].disable({ emitEvent: false });
      }

      // ---------------------------------------
      // 1️⃣ PATCH VALUE FIRST
      // ---------------------------------------
      this.fastTagRechargeForm.patchValue(scm as any);

      // ---------------------------------------
      // 2️⃣ Find correct bank object
      // ---------------------------------------
      const item = this.allBankData.find(
        (x: any) => x.id == scm?.['linkedBank']
      );

      // ---------------------------------------
      // 3️⃣ Set correct ID in form
      // ---------------------------------------
      this.fastTagRechargeForm.controls['linkedBank']
        .setValue(item?.id, { emitEvent: false });

      // ---------------------------------------
      // 4️⃣ Prevent autocomplete filtering
      // ---------------------------------------
      this.bankData = [...this.allBankData];

      // ---------------------------------------
      // 5️⃣ FORCE final correction after UI initializes
      // ---------------------------------------
      setTimeout(() => {
        this.fastTagRechargeForm.controls['linkedBank']
          .setValue(item?.id, { emitEvent: false });

        this.bankData = [...this.allBankData];

        // ---------------------------------------
        // Re-enable and validate cleanly
        // ---------------------------------------
        if (this.action === 'edit') {
          this.fastTagRechargeForm.controls['linkedBank'].enable({ emitEvent: false });
          this.fastTagRechargeForm.controls['linkedBank'].setErrors(null);
          this.fastTagRechargeForm.updateValueAndValidity({ emitEvent: false });
        }
      }, 0);

      // ---------------------------------------
      // 6️⃣ Extra safety: clear validation errors again
      // ---------------------------------------
      if (this.action === 'edit') {
        this.fastTagRechargeForm.controls['linkedBank'].setErrors(null);
        this.fastTagRechargeForm.controls['linkedBank']
          .updateValueAndValidity({ emitEvent: false });
=======
      if (!scm) {
        this.toasterService.error('FastTag recharge not found');
        return;
      }

      // Convert Firestore timestamps
      this.formatDates(scm);

      // Find fasttag info
      const fastTagData = this.fastTagMasterData.find(
        (x: any) => x.vehicleId == scm['vehicleId']
      );

      this.fastTagId = fastTagData?.fastTagId;

      // ❌ FIX THIS: you used = instead of ===
      this.currentAmount = this.allBankData.find(
        (b: any) => b.id === scm['linkedBank']
      )?.closingBalance;

      // Patch all data
      this.fastTagRechargeForm.patchValue(scm);

      // ---- FIXED LINKED BANK DISPLAY ----
      const bankItem = this.allBankData.find(
        (x: any) => x.id === scm['linkedBank']
      );

      if (bankItem) {
        const displayValue = `${bankItem.bank || ''} - ${bankItem.accountNo || ''}`;
        this.fastTagRechargeForm.controls['linkedBank'].setValue(displayValue);
>>>>>>> Stashed changes
      }

      this.hasChange = false;
    });
}


  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }

  formatDates(element: any) {
    if (element!['rechargeDate']) {
      element!['rechargeDate'] = element!['rechargeDate'].toDate();
    }
    if (element!['referenceDate']) {
      element!['referenceDate'] = element!['referenceDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string, type: string) {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    // if (type == 'vehicle') {
    if (type == 'bank') {
      return options.filter(option =>
        option?.bank?.toLowerCase()?.includes(filterValue) ||
        option?.accountNo?.toLowerCase()?.includes(filterValue)
      );
    }
    return options.filter(option =>
      option['numberPlate']?.toLowerCase()?.includes(filterValue)
    );
    // }
  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: any, type: string): void {
<<<<<<< Updated upstream
    const selectedId = event.option.value;

    if (type === 'bank') {
      const item = this.allBankData.find((x: any) => x.id === selectedId);

      // Set the bank ID properly
      this.fastTagRechargeForm.controls['linkedBank'].setValue(item?.id);

      // 🔥 FIX — Completely clear errors & mark field as valid
      this.fastTagRechargeForm.controls['linkedBank'].setErrors(null);
      this.fastTagRechargeForm.controls['linkedBank'].updateValueAndValidity({ emitEvent: false });
    }

    this.currentAmount = this.allBankData.find((b: any) => b.id === selectedId)?.closingBalance;
=======
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (type == 'bank') {
      const item = this.allBankData.find(
        (x: any) => x.id === tempValue
      );
      this.fastTagRechargeForm.controls['linkedBank'].setValue(
        item ? `${item.bank} - ${item.accountNo}` : ''
      ); // Use setValue to update
    }
    this.currentAmount = this.allBankData.find((data: any) => data.id === tempValue)?.closingBalance;
    // const item = this.allVehicleData.find(
    //   (x: any) => x.id === tempValue
    // );
    // this.fastTagRechargeForm.controls['vehicleId'].setValue(
    //   item?.numberPlate
    // ); // Use setValue to update
    // this.fastTagId = this.fastTagMasterData.find((x: any) => x.vehicleId == tempValue)?.fastTagId;
>>>>>>> Stashed changes
  }



  // const item = this.allVehicleData.find(
  //   (x: any) => x.id === tempValue
  // );
  // this.fastTagRechargeForm.controls['vehicleId'].setValue(
  //   item?.numberPlate
  // ); // Use setValue to update
  // this.fastTagId = this.fastTagMasterData.find((x: any) => x.vehicleId == tempValue)?.fastTagId;
  // }

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  customDateValidator = (control: AbstractControl): ValidationErrors | null => {
    console.log('control', control);
    const DATE_FORMAT = 'D/M/YYYY';
    const inputValue = control.value;
    if (!inputValue) return null;
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    console.log('controlValue', inputValue, isValid);
    return isValid ? null : { invalidDate: { value: inputValue } };
  };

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
          title: 'Are you sure?',
          message: 'Do you want to discard the changes?',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  submitForm() {
    let newactivityObjData = this.fastTagRechargeForm.value;
    this.setIdToValue();
    if (this.data.action === 'create') {
      this.create();
    } else if (this.data.action === 'edit') {
      this.update(newactivityObjData);
    }
  }
  displayBank = (id: any) => {
    if (!id) return '';

<<<<<<< Updated upstream
    const item = this.allBankData.find((x: any) => x.id === id);

    if (item) return `${item.bank} - ${item.accountNo}`;

    // CRITICAL: If Angular can't map display text → it auto-selects first option.
    // Returning the raw id prevents this.
    return id;
  };


  // setIdToValue() {
  //   console.log("confirm", this.fastTagRechargeForm.value, this.data, this.action);

  //   // let vehicleId = this.fastTagRechargeForm.value?.vehicleId;
  //   // if (vehicleId) {
  //   //   let vechId = this.allVehicleData.find((item: any) => item.numberPlate == vehicleId)?.id
  //   //   this.fastTagRechargeForm.controls['vehicleId'].setValue(vechId)
  //   // }

  //   let linkedBankId = this.fastTagRechargeForm.controls['linkedBank'].value.toUpperCase().trim();
  //   if (linkedBankId) {
  //     console.log("linkedBankId", linkedBankId)
  //     let linkedBankValue = this.fastTagRechargeForm.controls['linkedBank'].value;

  //     const item = this.allBankData.find(
  //       (x: any) => x.id === linkedBankValue || x.bank === linkedBankValue
  //     );

  //     if (item) {
  //       this.fastTagRechargeForm.controls['linkedBank'].setValue(item.id);
  //     }
  //     // Use setValue to update
  //   }
  // }
 setIdToValue() {
  // 🚫 Do NOT modify linkedBank during edit mode
  if (this.action === 'edit') return;

  let linkedBankValue = this.fastTagRechargeForm.controls['linkedBank'].value;

  if (linkedBankValue) {
    const normalizedValue = linkedBankValue.toString().toUpperCase().trim();

    const item = this.allBankData.find(
      (x: any) =>
        x.id.toString().toUpperCase().trim() === normalizedValue ||
        x.bank.toString().toUpperCase().trim() === normalizedValue
    );

    if (item) {
      this.fastTagRechargeForm.controls['linkedBank'].setValue(item.id);
    }
=======
  // setIdToValue() {
  //   console.log("confirm", this.fastTagRechargeForm.value, this.data, this.action);

  // let vehicleId = this.fastTagRechargeForm.value?.vehicleId;
  // if (vehicleId) {
  //   let vechId = this.allVehicleData.find((item: any) => item.numberPlate == vehicleId)?.id
  //   this.fastTagRechargeForm.controls['vehicleId'].setValue(vechId)
  // }

  //   let linkedBankId = this.fastTagRechargeForm.controls['linkedBank'].value.toUpperCase().trim();
  //   if (linkedBankId) {
  //     console.log("linkedBankId", linkedBankId)
  //     const item = this.allBankData.find(
  //       (x: any) => x.bank === linkedBankId
  //     );
  //     this.fastTagRechargeForm.controls['linkedBank'].setValue(
  //       item?.id
  //     ); // Use setValue to update
  //   }
  // }

 setIdToValue() {
  const linkedBankDisplay = this.fastTagRechargeForm.controls['linkedBank'].value;
  if (!linkedBankDisplay || typeof linkedBankDisplay !== 'string') return;

  // If already an ID (no "-"), do nothing
  if (!linkedBankDisplay.includes('-')) return;

  const parts = linkedBankDisplay.split('-').map(p => p.trim());
  const bankNameOnly = parts[0]?.toUpperCase();
  const accNo = parts[1]?.toLowerCase();

  if (!bankNameOnly) return;

  // Prefer exact match on bank + accountNo, fallback to bank only
  let item = this.allBankData.find((x: any) =>
    x.bank?.toUpperCase() === bankNameOnly &&
    (accNo ? (x.accountNo?.toLowerCase() === accNo) : true)
  );

  if (!item) {
    item = this.allBankData.find((x: any) =>
      x.bank?.toUpperCase() === bankNameOnly
    );
>>>>>>> Stashed changes
  }
}


  if (item) {
    this.fastTagRechargeForm.controls['linkedBank'].setValue(item.id);
  }
}

getBankDisplayList() {
  return this.bankData.map((b: any) => `${b.bank} - ${b.accountNo}`);
}


  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  resetForm() {
    this.fastTagRechargeForm.reset();
  }

  update(newactivityObjData: any) {
    this.convertMomentToDate(this.fastTagRechargeForm.value);
    this.convertMomentToDate(newactivityObjData);
    let formData: any = this.fastTagRechargeForm.value;
    this.fasttagRechargeService.updateFastTagRecharge(
      this.data.id, formData,
      'update', newactivityObjData, this.currentactivityObjData
    )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  create() {
    this.convertMomentToDate(this.fastTagRechargeForm.value);
    this.fasttagRechargeService.createFastTagRecharge(this.fastTagRechargeForm.value)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  async validateTransactionId() {
    const transactionId = this.fastTagRechargeForm.controls['transactionId']?.value?.trim();
    if (transactionId) {
      console.log("transactionId", transactionId)

      // let query = [where('transactionId', '==', transactionId), where('status', '==', 'Delete')]
      // await this.validationService.validateAndRecover(
      //   'fastTagMaster',
      //   query,
      //   'status',
      //   this.fastTagRechargeForm.controls['transactionId'],
      //   fastTagRechargeFormComponent,
      //   this.data,
      //   this.dialogRef
      // );
      if (this.data.action === 'create') {
        const queries = [where('transactionId', '==', transactionId)]
        await this.validationService.checkDuplicationOnCreate(
          'fastTagTransaction',
          'transactionId',
          this.fastTagRechargeForm.controls['transactionId'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('transactionId', '==', transactionId), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'fastTagTransaction',
          'transactionId',
          this.fastTagRechargeForm.controls['transactionId'],
          queries
        );
      }
    }
  }

  selectVehicle(element: any) {
    console.log("selectVehicle", element);
    this.selectedVehicle = element;
    this.fastTagRechargeForm.patchValue({
      vehicleId: this.selectedVehicle.id,
    });

    // const item = this.allVehicleData.find(
    //   (x: any) => x.id === this.selectedVehicle.id
    // );

    let fastTagData = this.fastTagMasterData.find((x: any) => x.vehicleId == this.selectedVehicle.id);
    console.log("fastTagData", fastTagData);
    this.fastTagId = fastTagData?.fastTagId;
    this.currentAmount = fastTagData?.closingBalance;

    this.tempVehicleList = [];
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.fastTagRechargeForm.patchValue({
      vehicleId: null,
    });
    this.tempVehicleList = this.allVehicleData;
    this.fastTagId = null;
    this.currentAmount = null;
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.allVehicleData;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      if (this.filterValue1) {
        this.filterValue1.nativeElement.value = '';
      }
    }
  }

  onFilterApplied(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();

      this.tempVehicleList = this.allVehicleData.filter(
        (x: any) =>
          (x.yearOfManufacture &&
            x.yearOfManufacture
              .toString()
              .trim()
              .toLowerCase()
              .includes(filterText)) ||
          x.make.trim().toLowerCase().includes(filterText) ||
          x.model.trim().toLowerCase().includes(filterText) ||
          x.numberPlate.trim().toLowerCase().includes(filterText) ||
          x.vehicleTypeMaster.trim().toLowerCase().includes(filterText)
      );
    }
  }

  validatePaymentMode(control: { value: any }) {
    if (this.statusList.includes(control.value)) {
      return null;
    }
    const matchingOption = this.statusList.find(
      (option: any) => option === control.value
    );
    return matchingOption ? null : { invalidPaymentMode: true };
  }

  checkInvalidDepartment(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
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
  isInvalidBank(): boolean {
    // FIX: In edit mode, do not validate bank input
    if (this.action === 'edit') return false;

    const value = this.fastTagRechargeForm.controls['linkedBank'].value;
    if (!value) return false;

    // If value is a valid ID → valid
    if (this.allBankData.some((x: any) => x.id === value)) return false;

    // If matches a bank name → valid
    if (this.allBankData.some((x: any) =>
      x.bank.toLowerCase() === value.toString().toLowerCase()
    )) return false;

    return true;
  }

  checkInvalidPlazaName(value: any, data: any) {
    // let value = this.employeeForm.controls['department'].value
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

}
