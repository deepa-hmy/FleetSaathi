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
import { FastTagService } from '../fast-tag.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { firstValueFrom, forkJoin, take } from 'rxjs';

@Component({
  selector: 'app-fasttag-form',
  templateUrl: './fasttag-form.component.html',
  styleUrls: ['./fasttag-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class FasttagFormComponent {

  @ViewChild('autoInput1') autoInput1: ElementRef;
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;

  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  fastTagForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  today = new Date();
  bankData: any[] = [];
  vehicleData: any[] = [];
  allBankData: any = [];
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
  linkedBankControl: FormControl;

  constructor(
    private fb: FormBuilder,
    private cdRef: ChangeDetectorRef,
    private fastTagService: FastTagService,
    private vendorMasterService: VendorMasterService,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<FasttagFormComponent>,
    public dialog: MatDialog,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data", this.data);
    // this.action = 'create';
    this.action = 'create';
    this.hasChange = false;
    //Create form based on service item interface
    this.fastTagForm = this.fb.group({
      fastTagId: [null, Validators.compose([Validators.required])],
      linkedBank: [null, Validators.compose([Validators.required])],
      vehicleId: [null,],
      openingBalance: [0, Validators.compose([Validators.required])],
      // status: ['Active', Validators.compose([Validators.required])],
    });

    this.linkedBankControl = this.fastTagForm.get('linkedBank') as FormControl;
  }

  ngOnInit() {
    console.log("data", this.data);

    this.initializeData()
    if (this.fastTagForm) {
      const linkedBank = this.fastTagForm.get('linkedBank');
      if (linkedBank) {
        linkedBank.valueChanges.subscribe(name => {
          this.bankData = this.filterOptions(this.allBankData, name, 'bank');
          console.log("this.bankData after", this.bankData);
        });
      }
      // const vehicle = this.fastTagForm.get('vehicleId');
      // if (vehicle) {
      //   vehicle.valueChanges.subscribe(vehicle => {
      //     this.vehicleData = this.filterOptions(this.allVehicleData, vehicle, 'vehicle');
      //     console.log("this.vehicleData after", this.vehicleData);
      //   });
      // }
      const vehicle = this.fastTagForm.get('vehicleId');
      if (vehicle) {
        vehicle.valueChanges.subscribe(val => {
          if (!val) {
            // If empty or null, show full list
            this.vehicleData = [...this.allVehicleData];
            return;
          }

          this.vehicleData = this.filterOptions(this.allVehicleData, val, 'vehicle');
        });
      }
    }
  }

  initializeData() {
    forkJoin({
      banks: firstValueFrom(this.fastTagService.getAllBanksData()),
      bankName: firstValueFrom(this.fastTagService.getAllBankName()),
      vehicleData: firstValueFrom(this.fastTagService.getAllVehicleData()),
      fastTagMasterData: firstValueFrom(this.fastTagService.getAllFastTag()),
    }).subscribe({
      next: ({ banks, bankName, vehicleData, fastTagMasterData }) => {
        console.log("banks", banks);
        console.log("bankName", bankName);
        console.log("vehicleData", vehicleData);

        banks.forEach((item: any) => {
          const bank = bankName.find((x: any) => x.id === item.bankName);
          item['bank'] = bank ? bank?.['value'] : null
        })

        // const filteredVehiclesByAssign = vehicleData.filter((vehicle: any) => {
        //   return !banks.some((bank: any) => bank?.assignVehicle?.includes(vehicle?.id));
        // });

        // const filteredVehicles = vehicleData.filter((vehicle: any) => {
        //   return !fastTagMasterData.some((item: any) =>
        //     item?.vehicleId === vehicle?.id && item?.status === 'Active'
        //   );
        // });


        // console.log("filteredVehicles", filteredVehicles);


        // this.vehicleData = filteredVehicles;
        // this.allVehicleData = filteredVehicles;
        // this.vehicleData = this.vehicleData.filter((v: any) => v && v.numberPlate);
        // this.allVehicleData = this.allVehicleData.filter((v: any) => v && v.numberPlate);
//-----------------------------------------------------------------------------------------------------------------------
        // STEP 1: all used vehicles except deleted ones
        const usedVehicleIds = fastTagMasterData
          .filter((x: any) => x['vehicleId'] && x['status'] !== 'Delete')
          .map((x: any) => x['vehicleId']);

        // STEP 2: allow current vehicle in edit mode
        let allowedVehicleId: string | null = null;

        if (this.data.action === 'edit') {
          const editItem = fastTagMasterData.find((x: any) => x['id'] === this.data.id);
          allowedVehicleId = editItem ? editItem['vehicleId'] : null;
        }

        // STEP 3: filter only unused vehicles
        const filteredVehicles = vehicleData.filter((vehicle: any) => {
          // allow selected vehicle in edit mode
          if (vehicle['id'] === allowedVehicleId) return true;

          // hide used vehicles
          return !usedVehicleIds.includes(vehicle['id']);
        });

        console.log("filteredVehicles", filteredVehicles);

        // STEP 4: final cleaned list
        this.vehicleData = filteredVehicles.filter((v: any) => v && v['numberPlate']);
        this.allVehicleData = [...this.vehicleData];

        this.bankData = banks
        this.allBankData = banks

        if (this.data.action === 'edit') {
          this.handlePatchForm(banks, bankName, vehicleData)
        }
        if (this.data.action === 'view') {
          this.fastTagForm.disable();
          this.handlePatchForm(banks, bankName, vehicleData)
        }
        else {
          this.action = 'create';
        }
      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }

  handlePatchForm(banks: any, bankNameData: any, vehicleData: any) {
    this.action = this.data.action;
    this.fastTagService.getFastTag(this.data.id)
      .then((scm: DocumentData | null) => {
        if (!scm) {
          this.toasterService.error('Fast Tag card not found');
          return;
        }
        // this.formatDates(scm);
        console.log("scm 196", scm);
        this.fastTagForm.patchValue(scm as any);

        const bank = banks.find((x: any) => x.id === scm?.['linkedBank']);
        console.log("bank filter", bank)
        const bankName = bankNameData.find((item: any) => item?.['id'] == bank?.bankName)?.['value'];
        console.log("bankName filter", bankName)
        this.fastTagForm.controls['linkedBank'].setValue(bankName);

        const vehicle = vehicleData.find((x: any) => x.id === scm?.['vehicleId']);
        if (vehicle && vehicle.numberPlate) {
          this.vehicleData.push(vehicle);
          this.allVehicleData.push(vehicle);
        }
        this.vehicleData = this.vehicleData.filter((v: any) => v && v.numberPlate);
        this.allVehicleData = this.allVehicleData.filter((v: any) => v && v.numberPlate);
        this.fastTagForm.controls['vehicleId'].setValue(vehicle?.['numberPlate'])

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
    if (element!['expiryDate']) {
      element!['expiryDate'] = element!['expiryDate'].toDate();
    }
    if (element!['issuingDate']) {
      element!['issuingDate'] = element!['issuingDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string, type: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    if (type == 'vehicle') {
      return options.filter(option =>
        option['numberPlate']?.toLowerCase()?.includes(filterValue)
      );
    }
    return options.filter(option =>
      option?.bank?.toLowerCase()?.includes(filterValue) ||
      option?.accountNo?.toLowerCase()?.includes(filterValue)
    );
  }
  // replace existing displayVehicle
  displayVehicle = (val: string): string => {
    if (!val) return '';
    // try id lookup first
    const byId = this.allVehicleData.find((v: any) => v.id === val);
    if (byId) return byId.numberPlate;
    // fallback: maybe val is already the numberPlate (what you store on the control)
    const byPlate = this.allVehicleData.find((v: any) => v.numberPlate === val);
    if (byPlate) return byPlate.numberPlate;
    // final fallback: return val so the control shows something
    return val;
  };


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
  }

  onOptionSelected(event: any, type: string): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (type == 'bank') {
      const item = this.allBankData.find(
        (x: any) => x.id === tempValue
      );
      this.fastTagForm.controls['linkedBank'].setValue(
        item?.bank
      ); // Use setValue to update
    }
    else {
      const item = this.allVehicleData.find(
        (x: any) => x.id === tempValue
      );
      this.fastTagForm.controls['vehicleId'].setValue(
        item?.numberPlate
      ); // Use setValue to update
    }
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
    let newactivityObjData = this.fastTagForm.value;
    this.fastTagForm.controls['fastTagId'].setValue(this.fastTagForm.controls['fastTagId'].value.toUpperCase().trim())
    let linkedBankControl = this.fastTagForm.controls['linkedBank'].value.toUpperCase().trim();
    // let vehicleControl = this.fastTagForm.controls['vehicleId'].value.trim();
    let vehicleControl = this.fastTagForm.controls['vehicleId'].value?.trim() || null;

    if (linkedBankControl) {
      console.log("linkedBankControl", linkedBankControl)
      const item = this.allBankData.find(
        (x: any) => x.bank === linkedBankControl
      );
      this.fastTagForm.controls['linkedBank'].setValue(
        item?.id
      ); // Use setValue to update
    }

    // if (vehicleControl) {
    //   const item = this.allVehicleData.find(
    //     (x: any) => x?.numberPlate === vehicleControl
    //   );
    //   this.fastTagForm.controls['vehicleId'].setValue(
    //     item?.id
    //   ); // Use setValue to update
    // }
    if (vehicleControl) {
      const item = this.allVehicleData.find(
        (x: any) => x?.numberPlate === vehicleControl
      );
      this.fastTagForm.controls['vehicleId'].setValue(item?.id || null);
    } else {
      this.fastTagForm.controls['vehicleId'].setValue(null);
    }

    console.log("confirm", this.fastTagForm.value, this.data, this.action);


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
    this.fastTagForm.reset();
  }

  update(newactivityObjData: any) {
    this.convertMomentToDate(this.fastTagForm.value);
    this.convertMomentToDate(newactivityObjData);
    this.fastTagService.updateFastTagCard(
      this.data.id,
      <FastTag>this.fastTagForm.value,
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
    this.convertMomentToDate(this.fastTagForm.value);
    this.fastTagService.createFastTag(this.fastTagForm.value)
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
  //   const fastTagId = this.fastTagForm.controls['fastTagId']?.value.toUpperCase().trim();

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

  //       const dialogRef = this.dialog.open(FasttagFormComponent, dialogConfig);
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
    const fastTagId = this.fastTagForm.controls['fastTagId']?.value?.toUpperCase()?.trim();
    if (fastTagId) {

      let query = [where('fastTagId', '==', fastTagId), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'fastTagMaster',
        query,
        'status',
        this.fastTagForm.controls['fastTagId'],
        FasttagFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('fastTagId', '==', fastTagId)]
        await this.validationService.checkDuplicationOnCreate(
          'fastTagMaster',
          'fastTagId',
          this.fastTagForm.controls['fastTagId'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('fastTagId', '==', fastTagId), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'fastTagMaster',
          'fastTagId',
          this.fastTagForm.controls['fastTagId'],
          queries
        );
      }
    }
  }
}
