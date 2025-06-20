import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { DocumentData } from '@angular/fire/firestore';
import {
  FormGroup,
  FormBuilder,
  AbstractControl,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { MatInput } from '@angular/material/input';
import * as moment from 'moment';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { PetroCardRecharge } from 'src/app/shared/interfaces/petro-card';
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
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { PetroCardFormComponent } from '../../petro-card/petro-card-form/petro-card-form.component';
import { PetroCardService } from '../../petro-card/petro-card.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { PetroCardRechargeService } from '../petro-card-recharge.service';
import { firstValueFrom, forkJoin, switchMap, take } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-petro-card-recharge-form',
  templateUrl: './petro-card-recharge-form.component.html',
  styleUrls: ['./petro-card-recharge-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class PetroCardRechargeFormComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  action: string;
  showLoader = false;
  itemMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  petroCardData: any = [];
  allPetroCards: any = [];
  limitSet = false;
  currentactivityObjData: any
  statusList: string[] = ['Cash', 'Card', 'UPI', 'Net Banking', 'Credit Card']
    .sort((a, b) => a.localeCompare(b));

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private petroCardService: PetroCardService,
    private petroCardRechargeService: PetroCardRechargeService,
    private vendorMasterService: VendorMasterService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<PetroCardFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.action = 'create';
    this.hasChange = false;
    // this.getPetroCardMasterList();
    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      referenceNumber: [null, Validators.compose([])],
      referenceDate: [
        new Date(),
        // Validators.compose([this.customDateValidator.bind(this)]),
        Validators.compose([]),
      ],
      rechargeDate: [
        new Date(),
        Validators.compose([this.customDateValidator.bind(this)]),
      ],
      petroCardNumber: [
        null,
        Validators.compose([
          Validators.required,
          this.validatePetroCard.bind(this),
        ]),
      ],
      paymentMode: [
        null,
        Validators.compose([
          Validators.required,
          this.validatePaymentMode.bind(this),
        ]),
      ],
      amount: [0, Validators.compose([Validators.required])],
      remarks: [null],
      status: ['Active', Validators.compose([Validators.required])],
    });
  }

  initializeData() {
    forkJoin({
      petroCardData: firstValueFrom(this.petroCardService.getAllPetroCard("Active"))
    }).subscribe((res) => {
      this.petroCardData = res.petroCardData
      this.allPetroCards = res.petroCardData
    })
    if (this.data.action === 'edit') {
      setTimeout(() => {
        this.currentactivityObjData = this.itemMasterForm.value
      }, 500);
      this.action = 'edit';
      this.handlePatchData()
    } else if (this.data.action === 'view') {

      this.action = 'view';
      this.itemMasterForm.disable();
      this.handlePatchData()
    } else {
      this.action = 'create';
    }
  }

  ngOnInit() {
    this.initializeData()
    if (this.itemMasterForm) {
      const petroCardNumber = this.itemMasterForm.get('petroCardNumber');
      if (petroCardNumber) {
        petroCardNumber.valueChanges.subscribe(number => {
          // this.petroCardService.getAllPetroCard("Active").pipe(take(1)).subscribe((data: any) => {
          this.petroCardData = this.filterOptions(
            this.allPetroCards,
            number,
            'petroCardNumber'
          );
          // });
        });
      }

      const paymentMode = this.itemMasterForm.get('paymentMode');
      if (paymentMode) {
        const list = ['Cash', 'Card', 'UPI', 'Net Banking', 'Credit Card'];
        paymentMode.valueChanges.subscribe(type => {
          console.log('type', type);
          this.statusList = this.filterOptions(list, type, 'paymentMode');
        });
      }
    }

  }

  handlePatchData() {
    this.petroCardRechargeService
      .getPetroCardRecharge(this.data.id)
      .then((scm: DocumentData | null) => {
        if (!scm) {
          this.toasterService.error('Report fault entry data not found');
          return;
        }
        console.log("formData", scm);
        this.formatDates(scm);
        this.itemMasterForm.patchValue(scm as any);
        // if (this.itemMasterForm.value.setLimit === true) {
        //   this.limitSet = true;
        // }
        this.petroCardService.getAllPetroCard().pipe(take(1)).subscribe(async data => {
          if (data) {
            const list = (await data) as any[];
            const item = list.find(
              (x: any) => x.id === scm['petroCardNumber']
            );
            this.itemMasterForm.controls['petroCardNumber'].setValue(
              item?.cardNumber
            );
            this.cdRef.markForCheck();
          }
        });
        this.hasChange = false;
      });
  }

  // ngOnInit() {
  //   if (this.itemMasterForm) {
  //     this.setupPetroCardListener();
  //     this.setupPaymentModeListener();
  //   }

  //   switch (this.data.action) {
  //     case 'edit':
  //       this.action = 'edit';
  //       setTimeout(() => {
  //         this.currentactivityObjData = this.itemMasterForm.value;
  //       }, 500);
  //       this.loadPetroCardRechargeData();
  //       break;

  //     case 'view':
  //       this.action = 'view';
  //       this.loadPetroCardRechargeData(true);
  //       break;

  //     default:
  //       this.action = 'create';
  //   }
  // }

  // private setupPetroCardListener() {
  //   const petroCardNumber = this.itemMasterForm.get('petroCardNumber');
  //   if (petroCardNumber) {
  //     petroCardNumber.valueChanges
  //       .pipe(switchMap(number => this.petroCardService.getAllPetroCard("active").pipe(take(1))))
  //       .subscribe((data: any) => {
  //         this.petroCardData = this.filterOptions(data, petroCardNumber.value, 'petroCardNumber');
  //       });
  //   }
  // }

  // private setupPaymentModeListener() {
  //   const paymentMode = this.itemMasterForm.get('paymentMode');
  //   if (paymentMode) {
  //     const list = ['Cash', 'Card', 'UPI', 'Net Banking', 'Credit Card'];
  //     paymentMode.valueChanges.subscribe(type => {
  //       this.statusList = this.filterOptions(list, type, 'paymentMode');
  //     });
  //   }
  // }

  // private loadPetroCardRechargeData(disableForm: boolean = false) {
  //   this.petroCardRechargeService.getPetroCardRecharge(this.data.id)
  //     .then((scm: DocumentData | null) => {
  //       if (!scm) {
  //         this.toasterService.error(disableForm ? 'Report fault entry data not found' : 'Petro card recharge not found');
  //         return;
  //       }

  //       console.log("formData", scm);
  //       this.formatDates(scm);
  //       this.itemMasterForm.patchValue(scm as any);

  //       if (disableForm) {
  //         this.itemMasterForm.disable();
  //       }

  //       this.loadPetroCardDetails(scm['petroCardNumber']);
  //       this.hasChange = false;
  //     });
  // }

  // private loadPetroCardDetails(petroCardId: string) {
  //   this.petroCardService.getAllPetroCard().pipe(take(1)).subscribe(async data => {
  //     if (data) {
  //       const list = (await data) as any[];
  //       const item = list.find((x: any) => x.id === petroCardId);
  //       this.itemMasterForm.controls['petroCardNumber'].setValue(item?.cardNumber);
  //       this.cdRef.markForCheck();
  //     }
  //   });
  // }

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.autoInput1?.nativeElement.focus({ preventScroll: true });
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

  filterOptions(options: any[], value: string, control: string): any[any] {
    console.log('options', options, value);
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    if (control === 'petroCardNumber') {
      return options.filter(option =>
        option['cardNumber']?.toLowerCase().includes(filterValue)
      );
    }
    if (control === 'paymentMode') {
      return options.filter(option =>
        option.toLowerCase().includes(filterValue)
      );
    }
  }

  // filterOptions(options: any[], value: any, control: string): any{
  //   console.log('options', options, value);

  //   if (value === null || value === undefined) return options;

  //   // Ensure value is a string before calling toLowerCase
  //   const filterValue = typeof value === 'string' ? value.toLowerCase() : '';

  //   if (control === 'petroCardNumber') {
  //     return options.filter(option => {
  //       const cardNumber = option['cardNumber'];
  //       return typeof cardNumber === 'string' && cardNumber.toLowerCase().includes(filterValue);
  //     });
  //   }

  //   if (control === 'paymentMode') {
  //     return options.filter(option => {
  //       return typeof option === 'string' && option.toLowerCase().includes(filterValue);
  //     });
  //   }

  // }



  validatePetroCard(control: { value: any }) {
    if (this.petroCardData.includes(control.value)) {
      return null;
    }
    const matchingOption = this.petroCardData.find(
      (option: any) => option['cardNumber'] === control.value
    );
    return matchingOption ? null : { invalidCardNumber: true };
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

  onKeyPress(event: any) {
    const input = event.target;
    const value = input.value + event.key;
    const pattern = /^\d+(\.\d{0,2})?$/;
    if (!pattern.test(value)) {
      event.preventDefault();
    }
  }

  getPetroCardMasterList() {
    this.petroCardService.getAllPetroCard("Active").pipe(take(1)).subscribe((data: any) => {
      this.petroCardData = data;
      console.log("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");

    });
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: any, control: string): void {
    const tempValue = event.option.value;
    if (control === 'petroCardNumber') {
      this.itemMasterForm.patchValue({ petroCardNumber: tempValue });
    }
    if (control === 'paymentMode') {
      this.itemMasterForm.patchValue({ paymentMode: tempValue });
    }
  }

  customDateValidator = (control: AbstractControl): ValidationErrors | null => {
    const DATE_FORMAT = 'D/M/YYYY';
    const inputValue = control.value;
    if (!inputValue) return null;
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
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
    // let newactivityObjData = structuredClone(this.itemMasterForm.value);
    let newactivityObjData = this.itemMasterForm.value;
    console.log("this.itemMasterForm.value", newactivityObjData, this.currentactivityObjData);

    const petroCardNumbers = Array.isArray(this.itemMasterForm.value.petroCardNumber)
      ? this.itemMasterForm.value.petroCardNumber
      : [this.itemMasterForm.value.petroCardNumber];

    this.petroCardService.getAllPetroCard().subscribe(async data => {
      const selectedCategory: any = data.find((x: any) =>
        petroCardNumbers.includes(x?.cardNumber)
      );
      this.itemMasterForm.value.petroCardNumber = await selectedCategory?.id;
      if (this.action === 'create') {
        this.convertMomentToDate(this.itemMasterForm.value)
        this.create();
      } else if (this.action === 'edit') {
        this.convertMomentToDate(this.itemMasterForm.value)
        this.update(newactivityObjData);
      }
    });
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }

  resetForm() {
    this.itemMasterForm.reset();
  }

  update(newactivityObjData: any) {
    if (this.isCreating) return;
    this.isCreating = true;
    console.log("data", newactivityObjData,
      this.currentactivityObjData);

    this.petroCardRechargeService
      .updatePetroCardRecharge(
        this.data.id,
        <PetroCardRecharge>this.itemMasterForm.value,
        newactivityObjData,
        this.currentactivityObjData
      )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.isCreating = true;
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  private isCreating = false;


  create() {
    if (this.isCreating) return;
    this.isCreating = true;
    console.log("calleddddddddddd..................");
    this.convertMomentToDate(this.itemMasterForm.value);
    this.petroCardRechargeService
      .createPetroCardRecharge(<PetroCardRecharge>this.itemMasterForm.value)
      .then((success: any) => {
        console.log("calling..................");
        this.showLoader = false;
        if (success) {
          this.isCreating = true;
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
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
}
