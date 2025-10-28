import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Inject,
  ViewChild,
} from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
  FormControl,
} from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData } from '@angular/fire/firestore';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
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
import { Timestamp, where, documentId } from 'firebase/firestore';
import { MatInput } from '@angular/material/input';
import { UtilityService } from 'src/app/shared/services/utility.service';
import * as moment from 'moment';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-location-master-form',
  templateUrl: './location-master-form.component.html',
  styleUrls: ['./location-master-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class LocationMasterFormComponent {
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  action: string;
  showLoader = false;
  locationMasterForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  options: any = [];
  locationTypeOptions: any[] = [];
  locationTypecontrol: FormControl;
  cityControl: FormControl;
  stateControl: FormControl;
  currentactivityObjData: any
  locationTypes: string[] = []

  //set table columns
  locationType: string[] = ['Office', 'Warehouse ', 'Garage'];
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<LocationMasterFormComponent>,
    public locationMasterService: LocationMasterService,
    public utilityService: UtilityService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private validationService: ValidationService,

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.locationMasterService.locationTypes$.subscribe(data => {
      this.locationTypeOptions = data;
    });
    this.locationMasterService.cityStateLists$.subscribe(data => {
      this.options = data;
      console.log("options", this.options);

    });
    this.action = 'create';
    this.hasChange = false;
    //Create form based on LocationMaster interface
    this.locationMasterForm = this.fb.group({
      locationName: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      locationType: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      address: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(200)]),
      ],
      state: [null, Validators.compose([Validators.required])],
      city: [
        null,
        Validators.compose([Validators.required]),
      ],
      pincode: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{6}$/),
        ]),
      ],
      primaryContactNumber: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{10,}$/),
        ]),
      ],
      alternateContactNumber: [
        null,
        Validators.compose([Validators.pattern(/^\d{10,}$/)]),
      ],
      primaryEmailId: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
        ]),
      ],
      alternateEmailId: [
        null,
        Validators.compose([Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]),
      ],
      gstNumber: [
        null,
        Validators.compose([
          Validators.pattern(
            /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
          ),
        ]),
      ],
      gstWEF: [null, this.customDateValidator.bind(this)],
    });
    this.locationTypecontrol = this.locationMasterForm.get('locationType') as FormControl; // Assign department control
    this.cityControl = this.locationMasterForm.get('city') as FormControl; // Assign department control
    this.stateControl = this.locationMasterForm.get('state') as FormControl; // Assign department control
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.locationMasterForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngOnInit(): void {
    if (this.locationMasterForm) {
      const cityControl = this.locationMasterForm.get('city');
      const locationTypeControl = this.locationMasterForm.get('locationType');
      if (cityControl) {
        cityControl.valueChanges.subscribe(city => {
          this.locationMasterService.cityStateLists$.subscribe(data => {
            this.options = this.filterOptions(data, city, 'city');
          });
        });
      }
      if (locationTypeControl) {
        locationTypeControl.valueChanges.subscribe(type => {
          this.locationMasterService.locationTypes$.subscribe(data => {
            // this.locationTypeOptions = this.filterOptions(data, type, 'type');
          });
        });
      }
    }
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.locationMasterService
      .getLocationMaster(this.data.id)
      .then((lm: DocumentData | null) => {
        if (!lm) {
          this.toasterService.error('Location not found');
          return;
        }
        this.formatDates(lm);
        if (!Array.isArray(lm['locationType'])) {
          lm['locationType'] = lm['locationType'] ? [lm['locationType']] : []; 
        }
        this.locationMasterForm.patchValue(lm as any);
        this.locationMasterForm.controls['locationName'].setValue(lm['locationName'].toUpperCase())
        this.hasChange = false;
        setTimeout(() => {
          this.currentactivityObjData = this.locationMasterForm.value
        }, 500);
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.locationMasterService
        .getLocationMaster(this.data.id)
        .then((lm: DocumentData | null) => {
          if (!lm) {
            this.toasterService.error('Location not found');
            return;
          }
          this.formatDates(lm);
          this.locationMasterForm.patchValue(lm as any);
          this.locationMasterForm.disable();
          this.hasChange = false;
        });
    }
  }

  customDateValidator = (control: AbstractControl): ValidationErrors | null => {
    const DATE_FORMAT = 'D/M/YYYY';
    const inputValue = control.value;
    if (!inputValue) return null;
    const isValid = moment(inputValue, DATE_FORMAT, true).isValid();
    console.log('controlValue', inputValue, isValid);
    return isValid ? null : { invalidDate: { value: inputValue } };
  };

  formatDates(lm: any) {
    if (lm!['gstWEF']) {
      lm!['gstWEF'] = lm!['gstWEF'].toDate();
    }
  }

  submitForm() {
    let newactivityObjData = this.locationMasterForm.value
    this.locationMasterForm.controls['locationName']?.setValue(this.locationMasterForm.controls['locationName']?.value.toUpperCase().trim())
    if (
      this.locationMasterForm.value.gstWEF &&
      !(this.locationMasterForm.value.gstWEF instanceof Date)
    )
      this.locationMasterForm.value.gstWEF = Timestamp.fromDate(
        this.locationMasterForm.value.gstWEF.toDate()
      );
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update(newactivityObjData);
    }
  }

  async create() {
    this.locationMasterService
      .createLocationMaster(<LocationMaster>this.locationMasterForm.value)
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

  async update(newactivityObjData: any) {
    this.locationMasterService
      .updateLocationMaster(
        this.data.id,
        <LocationMaster>this.locationMasterForm.value, newactivityObjData,
        this.currentactivityObjData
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


  resetForm() {
    this.locationMasterForm.reset();
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  preventSpecialCharacter(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^a-zA-Z0-9 ]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  validateCity(control: { value: any }) {
    if (this.options.includes(control.value)) {
      return null;
    }
    const matchingOption = this.options.find(
      (option:any) => option['city'] === control.value
    );
    return matchingOption ? null : { invalidCity: true };
  }

  validateType(control: { value: any }) {
    if (this.options.includes(control.value)) {
      return null;
    }
    const matchingOption = this.locationTypeOptions.find(
      option => option['value'] === control.value
    );
    return matchingOption ? null : { invalidType: true };
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else this.autoInput2.nativeElement.select();
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    console.log("value", value);

    const filterValue = value.toLowerCase();
    // const filterValue = Array.isArray(value) ? value.join(" ").toLowerCase() : value.toLowerCase();
    // const filterValue = (typeof value === "string") ? value.toLowerCase() : value;
    if (control === 'city')
      return options.filter(option =>
        option['city'].toLowerCase().includes(filterValue)
      );
    else if (control === 'type')
      return options.filter(option =>
        option['value'].toLowerCase().includes(filterValue)
      );
    else return [];
  }

  // onOptionSelected(
  //   event: MatAutocompleteSelectedEvent,
  //   controlName: string
  // ): void {
  //   const tempValue = event.option.value;
  //   if (controlName === 'city') {
  //     this.locationMasterForm.patchValue({ city: tempValue });
  //     const obj: any = this.options.find(
  //       (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
  //     );
  //     this.locationMasterForm.patchValue({ state: obj.state });
  //   } else {
  //     this.locationMasterForm.patchValue({ locationType: tempValue });
  //     // const obj: any = this.options.find(
  //     //   (x: any) => tempValue.toLowerCase() === x.locationType.toLowerCase()
  //     // );
  //   }
  // }

  onOptionSelectedOption(event:any){
    const tempValue = event;
    console.log("tempValue", tempValue);
    this.locationMasterForm.patchValue({ city: tempValue });
    const obj: any = this.options.find(
      (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    );
    this.locationMasterForm.patchValue({ state: obj.state });
  }


  onOptionSelected(
    event: any,
    controlName: string
  ): void {
    console.log("event", event);


    // this.locationTypes = event.value


    if (controlName === 'city') {
      const tempValue = event.option.value;
      console.log("tempValue", tempValue);
      this.locationMasterForm.patchValue({ city: tempValue });
      const obj: any = this.options.find(
        (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
      );
      this.locationMasterForm.patchValue({ state: obj.state });
    } else {
      const tempValue = event.value;
      console.log("tempValue", tempValue);
      // this.locationMasterForm.patchValue({ locationType: tempValue });
      this.locationMasterForm.patchValue({ locationType: tempValue });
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


  OpenActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    Page: string
  ): void {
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
      Page: Page,
    };
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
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

  // async validateLocationMaster() {
  //   const locationName = this.locationMasterForm.controls['locationName']?.value.toUpperCase().trim();

  //   console.log("locationName", locationName);


  //   // Check for duplication with 'status'
  //   const checkForOverWriteVehicle = await this.validationService.checkDuplication(
  //     'locationMaster',
  //     'locationName',
  //     locationName,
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

  //       const dialogRef = this.dialog.open(LocationMasterFormComponent, dialogConfig);
  //       dialogRef.afterClosed().subscribe(result => {
  //         console.log(`VehicleMasterForm Dialog result: ${result}`);
  //       });
  //       return false;
  //     } else {
  //       return await this.validationService.checkDuplication(
  //         'locationMaster',
  //         'locationName',
  //         locationName
  //       );
  //     }
  //   }

  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'locationMaster',
  //     'locationName',
  //     locationName
  //   );
  // }

  async validateLocationMaster() {
    const locationName = this.locationMasterForm.controls['locationName']?.value?.toUpperCase()?.trim();
    if (locationName) {

      let query = [where('locationName', '==', locationName), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'locationMaster',
        query,
        'status',
        this.locationMasterForm.controls['locationName'],
        LocationMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('locationName', '==', locationName)]
        await this.validationService.checkDuplicationOnCreate(
          'locationMaster',
          'locationName',
          this.locationMasterForm.controls['locationName'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('locationName', '==', locationName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'locationMaster',
          'locationName',
          this.locationMasterForm.controls['locationName'],
          queries
        );
      }
    }

  }

}
