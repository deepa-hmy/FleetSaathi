import { M } from '@angular/cdk/keycodes';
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
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { PetroCard } from 'src/app/shared/interfaces/petro-card';
import { PetroCardService } from '../petro-card.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { DocumentData, where, documentId } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-petro-card-form',
  templateUrl: './petro-card-form.component.html',
  styleUrls: ['./petro-card-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class PetroCardFormComponent {
  @ViewChild('autoInput1') autoInput1: ElementRef;
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  itemMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  vendorData: any = [];
  allVendorData: any = [];
  filteredVendors: any[] = [];
  limitSet = false;
  currentactivityObjData: any

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private petroCardService: PetroCardService,
    private vendorMasterService: VendorMasterService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<PetroCardFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    //  this.action = data.action;   
    // this.action = 'create';
    this.action = data?.action ?? 'create';
    this.hasChange = false;
    // this.getIssuingCompany();
    //Create form based on service item interface
    this.itemMasterForm = this.fb.group({
      cardNumber: [null, Validators.compose([Validators.required])],
      cardName: [null, Validators.compose([Validators.required])],
      issuingCompany: [null, Validators.compose([Validators.required])],
      openingBalance: [0, Validators.compose([Validators.required])],
      closingBalance: [0],
      totalRechargeAmount: [0],
      totalUsedAmount: [0],
      cardStatus: ['active'],
      status: ['Active', Validators.compose([Validators.required])],
      expiryDate: [
        null,
        Validators.compose([this.customDateValidator.bind(this), Validators.required]),
      ],
      setLimit: [false],
      dailyLimit: [null],
      weeklyLimit: [null],
      monthlyLimit: [null],
      assignVehicle: [[]],
    });
  }

  ngOnInit() {
    this.initializeData();

    const issuingCompany = this.itemMasterForm.get('issuingCompany');

    if (issuingCompany) {
      issuingCompany.valueChanges.subscribe(value => {
        this.filteredVendors = this.filterOptions(this.vendorData, value);
        console.log("COMPONENT ACTION:", this.action);
      });
    }
  }



  // initializeData() {
  //   forkJoin({
  //     vendorData: this.vendorMasterService.getServiceCenterVendorMaster('fuel', 'Active')
  //   }).subscribe(({ vendorData }) => {
  //     console.log("res123", vendorData);

  //     this.vendorData = vendorData.sort((a: any, b: any) => a?.vendorName?.localeCompare(b?.vendorName))
  //     this.allVendorData = vendorData.sort((a: any, b: any) => a?.vendorName?.localeCompare(b?.vendorName))
  //     if (this.data.action === 'edit') {
  //       setTimeout(() => {
  //         this.currentactivityObjData = this.itemMasterForm.value
  //       }, 500);
  //       this.action = 'edit';
  //       this.handlePatchData()
  // this.petroCardService
  //   .getPetroCard(this.data.id)
  //   .then((scm: DocumentData | any) => {
  //     if (!scm) {
  //       this.toasterService.error('Petro card not found');
  //       return;
  //     }
  //     this.formatDates(scm);
  //     this.vendorMasterService
  //       .getServiceCenterVendorMaster('fuel')
  //       .then(async data => {
  //         if (data) {
  //           const list = (await data) as any[];
  //           const item = list.find(
  //             (x: any) => x.id === scm['issuingCompany']
  //           );
  //           this.itemMasterForm.controls['issuingCompany'].setValue(
  //             item?.vendorName
  //           );
  //           this.cdRef.markForCheck();
  //         }
  //       });
  //     this.itemMasterForm.patchValue(scm as any);
  //     if (this.itemMasterForm.value.setLimit === true) {
  //       this.limitSet = true;
  //     }
  //     this.hasChange = false;
  //   });
  //     } else if (this.data.action === 'view') {
  //       this.action = 'view';

  //       this.itemMasterForm.disable();
  //       this.handlePatchData()
  //     } else {
  //       this.action = 'create';
  //     }
  //   })
  // }
  initializeData() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel', 'Active')
      .then((vendorData: any[]) => {

        this.vendorData = vendorData.sort((a, b) =>
          a.vendorName.localeCompare(b.vendorName)
        );

        // Now vendorData is 100% loaded — safe to patch
        if (this.data.action === 'edit' || this.data.action === 'view') {
          setTimeout(() => {
            this.handlePatchData();
          }, 50);
        }
      });
  }



  // handlePatchData() {
  //   this.petroCardService
  //     .getPetroCard(this.data.id)
  //     .then((scm: DocumentData | null) => {
  //       if (!scm) {
  //         this.toasterService.error('Petro card not found');
  //         return;
  //       }
  //       this.formatDates(scm);
  //       this.itemMasterForm.patchValue(scm as any);
  //       if (this.itemMasterForm.value.setLimit === true) {
  //         this.limitSet = true;
  //       }

  // this.vendorMasterService
  //   .getServiceCenterVendorMaster('fuel')
  //   .then(async data => {
  //     if (data) {
  // const list = (await data) as any[];
  //       const item = this.vendorData?.find(
  //         (x: any) => x.id === scm['issuingCompany']
  //       );
  //       this.itemMasterForm.controls['issuingCompany'].setValue(
  //         item?.vendorName
  //       );
  //       this.cdRef.markForCheck();
  //       // }
  //       // });
  //       this.hasChange = false;
  //     });
  // }

  handlePatchData() {
    this.petroCardService.getPetroCard(this.data.id)
      .then((scm: any) => {
        if (!scm) {
          this.toasterService.error('Petro card not found');
          return;
        }

        this.formatDates(scm);
        const vendor = this.vendorData.find((v: any) => {
          const firestoreValue = scm['issuingCompany']?.toString().trim().toLowerCase();
          return (
            v.id === scm['issuingCompany'] ||
            v.vendorName?.trim().toLowerCase() === firestoreValue
          );
        });


        this.itemMasterForm.patchValue({
          ...scm,
          // issuingCompany: vendor ? vendor.vendorName : scm['issuingCompany']
          issuingCompany: vendor ? vendor.id : scm['issuingCompany']
        });



        this.limitSet = scm['setLimit'] === true;

        if (this.data.action === 'view') {
          this.itemMasterForm.disable();
        }

        this.hasChange = false;
        this.cdRef.markForCheck();
        console.log("FIRESTORE DATA:", scm);
        console.log("VENDORS:", this.vendorData);
        console.log("MATCHED VENDOR:", vendor);

      });
  }



  ngAfterViewInit() {
    if (this.action === 'create') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
  }

  formatDates(element: any) {
    if (element!['expiryDate']) {
      element!['expiryDate'] = element!['expiryDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    return options.filter(option =>
      option['vendorName'].toLowerCase().includes(filterValue)
    );
  }

  getIssuingCompany() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel', 'Active')
      .then((data: any) => {
        this.vendorData = data.sort((a: { vendorName: string; }, b: { vendorName: string; }) => a.vendorName.localeCompare(b.vendorName));
        console.log("vendorData", data);
      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const vendor = this.vendorData.find((x: any) => x.id === event.option.value);
    this.itemMasterForm.patchValue({ issuingCompany: vendor?.id });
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

  isSetLimit(event: any) {
    if (event.target.checked) {
      this.limitSet = true;
      this.itemMasterForm.patchValue({ dailyLimit: 10000 });
      this.itemMasterForm.patchValue({ weeklyLimit: 10000 });
      this.itemMasterForm.patchValue({ monthlyLimit: 10000 });
    } else {
      this.limitSet = false;
      this.itemMasterForm.patchValue({ dailyLimit: null });
      this.itemMasterForm.patchValue({ weeklyLimit: null });
      this.itemMasterForm.patchValue({ monthlyLimit: null });
    }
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
    let newactivityObjData = this.itemMasterForm.value
    this.itemMasterForm.controls['cardNumber'].setValue(this.itemMasterForm.controls['cardNumber'].value.toUpperCase().trim())
    this.itemMasterForm.controls['cardName'].setValue(this.itemMasterForm.controls['cardName'].value.toUpperCase().trim())
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then(async data => {
        const selectedCategory = this.vendorData.find(
          (x: any) => x.id === this.itemMasterForm.value.issuingCompany
        );


        this.itemMasterForm.value.issuingCompany = await selectedCategory?.id;
        if (this.action === 'create') {
          this.create();
        } else if (this.action === 'edit') {
          this.update(newactivityObjData);
        }
      });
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
    this.itemMasterForm.reset();
  }

  update(newactivityObjData: any) {
    this.convertMomentToDate(this.itemMasterForm.value);
    this.convertMomentToDate(newactivityObjData);
    this.petroCardService
      .updatePetroCard(
        this.data.id,
        <PetroCard>this.itemMasterForm.value,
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
    if (this.itemMasterForm.valid) {
      if (this.itemMasterForm.value.setLimit === true) {
        const dailyLimit = this.itemMasterForm.value.dailyLimit;
        const weeklyLimit = this.itemMasterForm.value.weeklyLimit;
        const monthlyLimit = this.itemMasterForm.value.monthlyLimit;
        if (
          (dailyLimit == null || dailyLimit === 0) &&
          (weeklyLimit == null || weeklyLimit === 0) &&
          (monthlyLimit == null || monthlyLimit === 0)
        ) {
          this.toasterService.error('At least one limit must have a value');
          return;
        }
      }
      console.log("this.itemMasterForm.value", this.itemMasterForm.value);
      this.itemMasterForm.patchValue({ closingBalance: this.itemMasterForm?.value?.openingBalance });
      console.log("this.itemMasterForm.value", this.itemMasterForm.value);
      this.convertMomentToDate(this.itemMasterForm.value);
      this.petroCardService
        .createPetroCard(<PetroCard>this.itemMasterForm.value)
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

  // async validatePetroCard() {
  //   const cardNumber = this.itemMasterForm.controls['cardNumber']?.value.toUpperCase().trim();

  //   // Check for duplication with 'status'
  //   const checkForOverWriteVehicle = await this.validationService.checkDuplication(
  //     'petroCardMaster',
  //     'cardNumber',
  //     cardNumber,
  //     'status'
  //   );

  //   console.log("checkForOverWriteVehicle", checkForOverWriteVehicle);
  //   if (Array.isArray(checkForOverWriteVehicle) && checkForOverWriteVehicle?.length > 0) {
  //     let documentId = checkForOverWriteVehicle[0]?.['id'];
  //     const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
  //       width: '350px',
  //       enterAnimationDuration: '225ms',
  //       exitAnimationDuration: '225ms',
  //       data: {
  //         title: 'Are you sure?',
  //         message: 'This vehicle number already exists in the deleted records. Do you want to Recover it?',
  //         confirmButtonText: 'Yes',
  //         cancelButtonText: 'No',
  //       },
  //     });

  //     const dialogResult = await dialogRef.afterClosed().toPromise(); // Wait for dialog result

  //     if (dialogResult) {
  //       this.dialogRef.close();
  //       console.log("this.data dailog", this.data);
  //       const dialogConfig = new MatDialogConfig();
  //       dialogConfig.width = '90vw';
  //       dialogConfig.height = '85vh';
  //       dialogConfig.maxWidth = '85vw';
  //       dialogConfig.maxHeight = '90vh';
  //       dialogConfig.enterAnimationDuration = '225ms';
  //       dialogConfig.exitAnimationDuration = '225ms';
  //       dialogConfig.disableClose = true;
  //       dialogConfig.data = {
  //         action: 'edit',
  //         id: checkForOverWriteVehicle[0]?.['id'],
  //         canDelete: this.data?.canDelete
  //       };

  //       const dialogRef = this.dialog.open(PetroCardFormComponent, dialogConfig);
  //       dialogRef.afterClosed().subscribe(result => {
  //         console.log(`VehicleMasterForm Dialog result: ${result}`);
  //       });
  //       // const formValue = this.vehicleForm.value;
  //       // const vehicleMakeValue = formValue['makeListId'];
  //       // const vehicleModelValue = formValue['modelListId'];
  //       // const locationValue = formValue['locationId'];
  //       // console.log(`Dialog result: ${dialogResult}`);
  //       // await this.populateFormDropdownValues(vehicleMakeValue, vehicleModelValue, locationValue)
  //       // this.overWriteVehicleData(documentId,this.vehicleForm.value);
  //       // Perform any necessary actions, e.g., update vehicle master
  //       return false;
  //     } else {
  //       return await this.validationService.checkDuplication(
  //         'vehicleMaster',
  //         'numberPlate',
  //         cardNumber
  //       );
  //     }
  //   }

  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'vehicleMaster',
  //     'numberPlate',
  //     cardNumber
  //   );
  // }
  isValidVendor(value: any): boolean {
  if (!value || !this.vendorData) return false;
  return this.vendorData.some((v:any) => v.id === value);
}

  displayVendor = (value: any): string => {
    if (!value) return '';

    // If value is vendor ID
    if (typeof value === 'string') {
      const vendor = this.vendorData?.find((v: any) => v.id === value);
      return vendor?.vendorName ?? '';
    }

    // If value is a vendor object
    if (typeof value === 'object') {
      return value.vendorName ?? '';
    }

    return '';
  };

  async validatePetroCard() {
    const cardNumber = this.itemMasterForm.controls['cardNumber']?.value?.toUpperCase()?.trim();
    const cardName = this.itemMasterForm.controls['cardName']?.value?.toUpperCase()?.trim();
    if (cardNumber && cardName) {

      let query = [where('cardName', '==', cardName), where('cardNumber', '==', cardNumber), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'petroCardMaster',
        query,
        'status',
        this.itemMasterForm.controls['cardName'],
        PetroCardFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.action === 'create') {
        const queries = [where('cardNumber', '==', cardNumber), where('cardName', '==', cardName)]
        await this.validationService.checkDuplicationOnCreate(
          'petroCardMaster',
          'cardName',
          this.itemMasterForm.controls['cardName'],
          queries
        );;
      }
      if (this.action === 'edit') {
        const queries = [where('cardNumber', '==', cardNumber), where('cardName', '==', cardName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'petroCardMaster',
          'cardName',
          this.itemMasterForm.controls['cardName'],
          queries
        );
      }
    }
  }
}
