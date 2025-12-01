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
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { FastTag, PetroCard } from 'src/app/shared/interfaces/petro-card';
import { FasttagCreationService } from '../fasttag-creation.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom, forkJoin, take, timestamp } from 'rxjs';

@Component({
  selector: 'app-fasttag-creation-form',
  templateUrl: './fasttag-creation-form.component.html',
  styleUrls: ['./fasttag-creation-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FasttagCreationFormComponent {

  @ViewChild('autoInput1') autoInput1: ElementRef;
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  fastTagCrationForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  bankData: any[] = [];
  allBankData: any[] = [];
  // bankData: any = [{
  //   id: '011',
  //   bankName: "HDFC"
  // }, {
  //   id: '022',
  //   bankName: "SBI"
  // }].sort((a, b) => a.bankName.localeCompare(b.bankName));
  limitSet = false;
  currentactivityObjData: any
  bankControl: FormControl;

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private fasttagCreationService: FasttagCreationService,
    private vendorMasterService: VendorMasterService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<FasttagCreationFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", this.data);
    // this.action = 'create';
    this.action = 'create';
    this.hasChange = false;
    this.fasttagCreationService.getAllBanksData().subscribe((data: any) => {
      this.bankData = data;
    })
    //Create form based on service item interface
    this.fastTagCrationForm = this.fb.group({
      accountNo: [null, Validators.compose([Validators.required])],
      bankName: [null, Validators.compose([Validators.required])],
      openingBalance: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      timestamp: [new Date(),]
    });

    this.bankControl = this.fastTagCrationForm.get('bankName') as FormControl;
  }

  ngOnInit() {
    console.log("data", this.data);

    this.initializeData();
    if (this.fastTagCrationForm) {
      const bankName = this.fastTagCrationForm.get('bankName');
      if (bankName) {
        bankName.valueChanges.subscribe(name => {
          this.fasttagCreationService.bankNamesData$.subscribe((data: any) => {
            this.bankData = this.filterOptions(data, name);
            console.log("filtered bank data", this.bankData);
          })
        });
      }
    }
  }

  async initializeData() {
    if (this.data.action === 'edit') {
      this.handlePatchForm()
    }
    if (this.data.action === 'view') {
      this.fastTagCrationForm.disable();
      this.handlePatchForm()
    }
    else {
      this.action = 'create';
    }
  }

  handlePatchForm() {
    this.action = this.data.action;
    this.fasttagCreationService.getFastTagById(this.data.id)
      .then((scm: DocumentData | null) => {
        if (!scm) {
          this.toasterService.error('Fast Tag Not Found');
          return;
        }
        // this.formatDates(scm);
        this.fastTagCrationForm.patchValue(scm as any);
        const item = this.bankData.find(
          (x: any) => x.id === scm['bankName']
        );
        this.fastTagCrationForm.controls['bankName'].setValue(
          item?.value
        );
        this.hasChange = false;
        setTimeout(() => {
          this.currentactivityObjData = this.fastTagCrationForm.value;
        }, 500);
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
    if (element!['expiryDate']) {
      element!['expiryDate'] = element!['expiryDate'].toDate();
    }
    if (element!['issuingDate']) {
      element!['issuingDate'] = element!['issuingDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    return options?.filter(option =>
      option['value']?.toLowerCase()?.includes(filterValue)
    );
  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const tempValue = event.option.value;
    const item = this.bankData.find(
      (x: any) => x.id === tempValue
    );
    this.fastTagCrationForm.controls['linkedBank'].setValue(
      item?.bankName
    ); // Use setValue to update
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
    let newactivityObjData = this.fastTagCrationForm.value
    let name = this.fastTagCrationForm.controls['bankName'].value;
    console.log("name", name)
    if (name) {
      const item = this.bankData.find(
        (x: any) => x.value == name
      );
      this.fastTagCrationForm.controls['bankName'].setValue(
        item?.id
      );
    }
    console.log("confirm", this.fastTagCrationForm.value, this.data, this.action);


    if (this.data.action === 'create') {
      this.create();
    } else if (this.data.action === 'edit') {
      this.update(newactivityObjData);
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
    this.fastTagCrationForm.reset();
  }

  update(newactivityObjData: any) {
    // this.convertMomentToDate(this.fastTagCrationForm.value);
    // this.convertMomentToDate(newactivityObjData);
    this.fasttagCreationService.updateFastTagCard(
      this.data.id,
      <FastTag>this.fastTagCrationForm.value,
      'update', newactivityObjData, this.currentactivityObjData
    )
      .then((success: any) => {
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
    this.convertMomentToDate(this.fastTagCrationForm.value);
    this.fasttagCreationService.createFastTag(<PetroCard>this.fastTagCrationForm.value)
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

  // async validateFastTagId() {
  //   const fastTagId = this.fastTagCrationForm.controls['fastTagId']?.value.toUpperCase().trim();

  //   console.log("fastTagId", fastTagId);


  //   // Check for duplication with 'status'
  //   const checkForOverWriteVehicle = await this.validationService.checkDuplication(
  //     'fastTagMaster',
  //     'fastTagId',
  //     fastTagId,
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
  //         message: 'This Fast tag Id already exists in the deleted records. Do you want to Recover it?',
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

  //       const dialogRef = this.dialog.open(fastTagCrationFormComponent, dialogConfig);
  //       dialogRef.afterClosed().subscribe(result => {
  //         console.log(`VehicleMasterForm Dialog result: ${result}`);
  //       });
  //       return false;
  //     } else {
  //       return await this.validationService.checkDuplication(
  //         'fastTagMaster',
  //         'fastTagId',
  //         fastTagId
  //       );
  //     }
  //   }

  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'fastTagMaster',
  //     'fastTagId',
  //     fastTagId
  //   );
  // }


  async validateFastTagId() {
    // const fastTagId = this.fastTagCrationForm.controls['fastTagId']?.value?.toUpperCase()?.trim();
    // if (fastTagId) {

    //   let query = [where('fastTagId', '==', fastTagId), where('status', '==', 'Delete')]
    //   await this.validationService.validateAndRecover(
    //     'fastTagMaster',
    //     query,
    //     'status',
    //     this.fastTagCrationForm.controls['fastTagId'],
    //     fastTagCrationFormComponent,
    //     this.data,
    //     this.dialogRef
    //   );
    //   if (this.data.action === 'create') {
    //     const queries = [where('fastTagId', '==', fastTagId)]
    //     await this.validationService.checkDuplicationOnCreate(
    //       'fastTagMaster',
    //       'fastTagId',
    //       this.fastTagCrationForm.controls['fastTagId'],
    //       queries
    //     );;
    //   }
    //   if (this.data.action === 'edit') {
    //     const queries = [where('fastTagId', '==', fastTagId), where(documentId(), '!=', this.data?.id)]
    //     await this.validationService.checkDuplicationWhileUpdate(
    //       'fastTagMaster',
    //       'fastTagId',
    //       this.fastTagCrationForm.controls['fastTagId'],
    //       queries
    //     );
    //   }
    // }
  }

  async validateForDuplication() {
    const accountNoValue = this.fastTagCrationForm.controls['accountNo']?.value;
    if (accountNoValue) {
      let query = [where('accountNo', '==', accountNoValue), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'fastTag',
        query,
        'status',
        this.fastTagCrationForm.controls['accountNo'],
        FasttagCreationFormComponent,
        this.data,
        this.dialogRef
      );

      if (this.data.action === 'create') {
        const queries = [where('accountNo', '==', accountNoValue)]
        await this.validationService.checkDuplicationOnCreate(
          'fastTag',
          'accountNo',
          this.fastTagCrationForm.controls['accountNo'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('accountNo', '==', accountNoValue), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'fastTag',
          'accountNo',
          this.fastTagCrationForm.controls['accountNo'],
          queries
        );
      }
    }
  }

}
