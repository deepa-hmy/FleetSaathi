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
import { FasttagTransactionService } from '../fasttag-transaction.service';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom, forkJoin, take } from 'rxjs';
import { FastTagService } from '../../fast-tag/fast-tag.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';

@Component({
  selector: 'app-fasttag-transaction-form',
  templateUrl: './fasttag-transaction-form.component.html',
  styleUrls: ['./fasttag-transaction-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FasttagTransactionFormComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('filterValue1') filterValue1: any;

  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  currentAmount: any;
  showLoader = false;
  fastTagTransactionForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  vehicleData: any[] = [];
  fastTagMasterData: any = [];
  fastTagData: any = [];
  plazaData: any = [];
  allVehicleData: any = [];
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
  fastTagAccountId: any;
  tollplazaNameControl: FormControl;
  tollplazaCodeControl: FormControl;
  tempVehicleList: any;

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private fasttagTransactionService: FasttagTransactionService,
    private fastTagService: FastTagService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<FasttagTransactionFormComponent>,
    public dialog: MatDialog,
    public vehicleMasterService: VehicleRegisterService,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", this.data);
    // this.action = 'create';
    this.action = 'create';
    this.hasChange = false;
    //Create form based on service item interface
    this.fastTagTransactionForm = this.fb.group({
      transactionId: [null, Validators.compose([Validators.required])],
      transactionDate: [new Date(), Validators.compose([Validators.required])],
      vehicleId: [null, Validators.compose([Validators.required])],
      tollplazacode: [null, Validators.compose([Validators.required])],
      tollplazaName: [null, Validators.compose([Validators.required])],
      plazaId: [null,],
      tollAmount: [0, Validators.compose([Validators.required])],
      // status: ['Active', Validators.compose([Validators.required])],
      refId: [null,],
      refDate: [new Date(), Validators.compose([Validators.required])],
    });
    this.tollplazaNameControl = this.fastTagTransactionForm.get('tollplazaName') as FormControl;
    this.tollplazaCodeControl = this.fastTagTransactionForm.get('tollplazacode') as FormControl;

    this.fasttagTransactionService.getAllPlazaMaster().subscribe((data) => {
      this.plazaData = data;
    })
  }
// SAFE helpers — add inside the component class
toNumber(val: any): number {
  if (val === null || val === undefined || val === '') return 0;
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

safeDate(d: any): Date {
  if (!d) return new Date();
  const date = (typeof d === 'string' || typeof d === 'number') ? new Date(d) : d;
  return (date instanceof Date && !isNaN(date.getTime())) ? date : new Date();
}

safeText(val: any): string {
  return val === null || val === undefined ? '' : String(val);
}

  ngOnInit() {
    console.log("data", this.data);
    this.vehicleMasterService.getAllVehicleMaster().subscribe(data => {
      this.tempVehicleList = data;
    });
    this.initializeData()
    if (this.fastTagTransactionForm) {
      // const linkedBank = this.fastTagTransactionForm.get('linkedBank');
      // if (linkedBank) {
      //   linkedBank.valueChanges.subscribe(name => {
      //     this.bankData = this.filterOptions(this.allBankData, name, 'bank');
      //     console.log("this.bankData after", this.bankData);
      //   });
      // }
      // const vehicle = this.fastTagTransactionForm.get('vehicleId');
      // if (vehicle) {
      //   vehicle.valueChanges.subscribe(vehicle => {
      //     this.vehicleData = this.filterOptions(this.allVehicleData, vehicle, 'vehicle');
      //     console.log("this.vehicleData after", this.vehicleData);
      //   });
      // }
    }
  }

  initializeData() {
    forkJoin({
      vehicleData: firstValueFrom(this.fasttagTransactionService.getAllVehicleOfLoggedinUser()),
      fastTagMasterData: firstValueFrom(this.fastTagService.getAllFastTag()),
      fastTagData: firstValueFrom(this.fastTagService.getAllFastTagMaster()),
      plazaData: firstValueFrom(this.fasttagTransactionService.getAllPlazaMaster()),
    }).subscribe({
      next: ({ vehicleData, fastTagMasterData, fastTagData, plazaData }) => {
        console.log("vehicleData", vehicleData);
        this.fastTagMasterData = fastTagMasterData
        this.fastTagData = fastTagData;
        this.plazaData = plazaData

        const filteredVehicles = vehicleData.filter((vehicle: any) => {
          return fastTagMasterData.some((item: any) =>
            item?.vehicleId === vehicle?.id
          );
        });

        this.vehicleData = filteredVehicles;
        this.allVehicleData = filteredVehicles;

        if (this.data.action === 'edit') {
          this.handlePatchForm(vehicleData)
        }
        if (this.data.action === 'view') {
          this.fastTagTransactionForm.disable();
          this.handlePatchForm(vehicleData)
        }
        else {
          this.action = 'create';
        }
      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }

  onOptionSelectedCity(event: any) {
    const tempValue = event;
    console.log("tempValue", tempValue);
    this.fastTagTransactionForm.patchValue({ tollplazaName: tempValue });
    const obj: any = this.plazaData.find(
      (x: any) => tempValue === x.tollplazaName
    );
    this.fastTagTransactionForm.patchValue({ tollplazacode: obj.tollplazacode });
  }

  handlePatchForm(vehicleData: any) {
    this.action = this.data.action;
    this.fasttagTransactionService.getFastTagTransactionById(this.data.id)
      .then(async (scm: DocumentData | null) => {
        if (!scm) {
          this.toasterService.error('Petro card not found');
          return;
        }
        this.formatDates(scm);
        console.log("scm 196", scm);
        this.fastTagId = this.fastTagMasterData.find((x: any) => x.vehicleId == scm?.['vehicleId'])?.fastTagId;
        this.fastTagAccountId = this.fastTagMasterData.find((x: any) => x.vehicleId == scm?.['vehicleId'])?.linkedBank;
        this.fastTagTransactionForm.patchValue(scm as any);
        this.selectedVehicle = vehicleData.find((x: any) => x.id === scm?.['vehicleId']);
        let data = await this.fasttagTransactionService.getPlazaMasterById(scm?.['plazaId']);
        console.log("plaza master data", data);
        let fastTagData = this.fastTagMasterData.find((x: any) => x.vehicleId == scm?.['vehicleId']);
        console.log("fastTagData", fastTagData);
        this.fastTagId = fastTagData?.fastTagId;
        this.fastTagAccountId = fastTagData?.linkedBank;
        this.currentAmount = this.fastTagData.find((data: any) => data.id == this.fastTagAccountId)?.closingBalance ?? 0;
        // this.currentAmount = fastTagData?.closingBalance;
        this.fastTagTransactionForm.controls['tollplazacode'].setValue(data?.['tollplazacode'])
        this.fastTagTransactionForm.controls['tollplazaName'].setValue(data?.['tollplazaName'])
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
    if (element!['transactionDate']) {
      element!['transactionDate'] = element!['transactionDate'].toDate();
    }
    if (element!['refDate']) {
      element!['refDate'] = element!['refDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string, type: string) {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    // if (type == 'vehicle') {
    return options.filter(option =>
      option['numberPlate']?.toLowerCase()?.includes(filterValue)
    );
    // }
  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: any, type: string): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    const item = this.allVehicleData.find(
      (x: any) => x.id === tempValue
    );
    this.fastTagTransactionForm.controls['vehicleId'].setValue(
      item?.numberPlate
    ); // Use setValue to update
    this.fastTagId = this.fastTagMasterData.find((x: any) => x.vehicleId == tempValue)?.fastTagId;
    this.fastTagAccountId = this.fastTagMasterData.find((x: any) => x.vehicleId == tempValue)?.linkedBank;
    this.currentAmount = this.fastTagData.find((data: any) => data.id == this.fastTagAccountId)?.closingBalance ?? 0;
  }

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

     // ===== SAFE PATCH: ensure values are sane before any processing =====
  this.fastTagTransactionForm.patchValue({
    tollAmount: this.toNumber(this.fastTagTransactionForm.value?.tollAmount),
    transactionDate: this.safeDate(this.fastTagTransactionForm.value?.transactionDate),
    refDate: this.safeDate(this.fastTagTransactionForm.value?.refDate),
    // optional: ensure vehicleId is consistent (if you expect a number/id)
    vehicleId: this.safeText(this.fastTagTransactionForm.value?.vehicleId)
  });
  
    let newactivityObjData = this.fastTagTransactionForm.value;
    // this.setIdToValue();
    if (this.data.action === 'create') {
      this.plazaMaster('create', this.fastTagTransactionForm.value);
    } else if (this.data.action === 'edit') {
      this.plazaMaster('edit', this.fastTagTransactionForm.value, newactivityObjData);
    }
  }

  async plazaMaster(action: string, formData: any, newactivityObjData?: any) {
    if (action == 'create') {
      let query = [where('tollplazacode', '==', formData.tollplazacode), where('tollplazaName', '==', formData.tollplazaName)]
      let checkForDuplicate = await this.validationService.checkDuplication('plazaMaster', '', '', 'status', query)
      let documentId;
      console.log("checkForDuplicate", checkForDuplicate)
      if (Array.isArray(checkForDuplicate) && checkForDuplicate.length > 0) {
        documentId = checkForDuplicate[0]?.['id'];
        console.log("documentId", documentId)
        formData['plazaId'] = documentId;
        delete formData?.tollplazacode;
        delete formData?.tollplazaName;
        this.create();
      }
      else {
        let data = {
          tollplazacode: formData.tollplazacode,
          tollplazaName: formData.tollplazaName,
        }
        this.fasttagTransactionService.createPlazaMaster(data)
          .then((id: any) => {
            console.log("createPlazaMaster", id);
            if (data) {
              documentId = id;
              formData['plazaId'] = documentId;
              delete formData?.tollplazacode;
              delete formData?.tollplazaName;
              this.create();
            } else {
              return;
            }
          })
          .catch(() => {
            this.showLoader = false;
          });
      }
    }
    else {
      // let data = {
      //   tollplazacode: formData.tollplazacode,
      //   tollplazaName: formData.tollplazaName,
      // }
      // this.validationService.updateSpecificKeyDocumentOfVehicle('plazaMaster', formData?.plazaId, data).then((success) => {
      // })
      console.log("this.fastTagTransactionForm.value", this.fastTagTransactionForm.value, formData)
      let query = [where('tollplazacode', '==', formData.tollplazacode), where('tollplazaName', '==', formData.tollplazaName)]
      let checkForDuplicate = await this.validationService.checkDuplication('plazaMaster', '', '', 'status', query)
      let documentId;
      console.log("checkForDuplicate", checkForDuplicate)
      if (Array.isArray(checkForDuplicate) && checkForDuplicate.length > 0) {
        documentId = checkForDuplicate[0]?.['id'];
        console.log("documentId", documentId)
        formData['plazaId'] = documentId;
        this.update(newactivityObjData);
      }
    }
  }

  setIdToValue() {
    console.log("confirm", this.fastTagTransactionForm.value, this.data, this.action);

    let vehicleId = this.fastTagTransactionForm.value?.vehicleId;
    if (vehicleId) {
      let vechId = this.allVehicleData.find((item: any) => item.numberPlate == vehicleId)?.id
      this.fastTagTransactionForm.controls['vehicleId'].setValue(vechId)
    }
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
    this.fastTagTransactionForm.reset();
  }

  update(newactivityObjData: any) {
    this.convertMomentToDate(this.fastTagTransactionForm.value);
    this.convertMomentToDate(newactivityObjData);
    let formData: any = this.fastTagTransactionForm.value
    delete formData?.tollplazacode;
    delete formData?.tollplazaName;
    formData['fastTagAccountId'] = this.fastTagAccountId ?? null;
    this.fasttagTransactionService.updateFastTagTransaction(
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
    let formData = this.fastTagTransactionForm.value;
    this.convertMomentToDate(formData);
    formData['fastTagAccountId'] = this.fastTagAccountId ?? null;
    this.fasttagTransactionService.createFastTagTransaction(formData)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          //   let fastTag = this.fastTagMasterData.find((item:any)=>item.vehicleId == this.fastTagTransactionForm.value?.vehicleId)
          //   let currentBalance = fastTag?.openingBalance ?? 0;
          //   let tollAmount = this.fastTagTransactionForm.value?.tollAmount ?? 0;
          //   let closingBalance = currentBalance - tollAmount
          //   console.log("fastTag",fastTag,currentBalance,tollAmount,closingBalance);
          //   let updateData = {
          //     closingBalance : closingBalance
          //   }
          //   this.validationService.updateSpecificKeyDocumentOfVehicle('fastTagMaster',fastTag?.id,updateData).then((success)=>{
          //     console.log("fastag Opening Balance Updated");
          //   })
          // }
<<<<<<< Updated upstream
        let fastTag = this.fastTagMasterData.find(
  (item: any) => item.vehicleId == this.fastTagTransactionForm.value?.vehicleId
);

if (fastTag) {
 let currentClosing = Number(fastTag?.closingBalance ?? fastTag?.openingBalance ?? 0);
let tollAmount = Number(this.fastTagTransactionForm.value?.tollAmount ?? 0);

  // NEW closing balance
  let newClosing = currentClosing - tollAmount;

  // ⭐ NEW: Update Toll Payment column (totalUsedAmount)
  let usedAmount = fastTag?.totalUsedAmount ?? 0;
  let newUsedAmount = usedAmount + tollAmount;

  let updateData = {
    closingBalance: newClosing,
    totalUsedAmount: newUsedAmount
  };

  // IMPORTANT: Correct collection name
  this.validationService.updateSpecificKeyDocumentOfVehicle(
    'fastTagMaster',
    fastTag?.id,
    updateData
  ).then(() => {
    console.log("Closing balance & Toll Payment updated");
  });
}

=======
          let fastTag = this.fastTagMasterData.find((item: any) => item.vehicleId == this.fastTagTransactionForm.value?.vehicleId);

          if (fastTag) {
            let currentBalance = fastTag?.closingBalance ?? fastTag?.openingBalance ?? 0;
            let tollAmount = this.fastTagTransactionForm.value?.tollAmount ?? 0;
            let closingBalance = currentBalance - tollAmount;

            let updateData = { closingBalance: closingBalance };

            this.validationService.updateSpecificKeyDocumentOfVehicle(
              'fastTag',
              fastTag?.id,
              updateData
            ).then(() => {
              console.log("Closing balance updated");
            });
          }
>>>>>>> Stashed changes

          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }


  async validateTransactionId() {
    const transactionId = this.fastTagTransactionForm.controls['transactionId']?.value?.trim();
    if (transactionId) {
      console.log("transactionId", transactionId)

      // let query = [where('transactionId', '==', transactionId), where('status', '==', 'Delete')]
      // await this.validationService.validateAndRecover(
      //   'fastTagMaster',
      //   query,
      //   'status',
      //   this.fastTagTransactionForm.controls['transactionId'],
      //   FasttagTransactionFormComponent,
      //   this.data,
      //   this.dialogRef
      // );
      if (this.data.action === 'create') {
        const queries = [where('transactionId', '==', transactionId)]
        await this.validationService.checkDuplicationOnCreate(
          'fastTagTransaction',
          'transactionId',
          this.fastTagTransactionForm.controls['transactionId'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('transactionId', '==', transactionId), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'fastTagTransaction',
          'transactionId',
          this.fastTagTransactionForm.controls['transactionId'],
          queries
        );
      }
    }
  }

  selectVehicle(element: any) {
    this.selectedVehicle = element;
    this.fastTagTransactionForm.patchValue({
      vehicleId: this.selectedVehicle.id,
    });

    // const item = this.allVehicleData.find(
    //   (x: any) => x.id === this.selectedVehicle.id
    // );

    let fastTagData = this.fastTagMasterData.find((x: any) => x.vehicleId == this.selectedVehicle.id);
    console.log("fastTagData", fastTagData);
    this.fastTagId = fastTagData?.fastTagId;
    this.fastTagAccountId = fastTagData?.linkedBank;
    this.currentAmount = this.fastTagData.find((data: any) => data.id == this.fastTagAccountId)?.closingBalance ?? 0;
    this.tempVehicleList = [];
    if (this.filterValue1) {
      this.filterValue1.nativeElement.value = '';
    }
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.fastTagTransactionForm.patchValue({
      vehicleId: null,
    });
    this.tempVehicleList = this.allVehicleData;
    this.fastTagId = null;
    this.fastTagAccountId = null;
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
