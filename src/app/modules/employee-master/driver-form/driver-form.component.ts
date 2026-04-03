import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Inject,
  Input,
  NgZone,
  Output,
  ViewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormGroup, FormBuilder, Validators, ValidationErrors, AbstractControl, FormControl } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { EmployeeMasterService } from '../employee-master.service';
import { DocumentData, documentId, Timestamp, where } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmployeeMasterFormComponent } from '../employee-master-form/employee-master-form.component';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { Observable } from 'rxjs';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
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
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { MatInput } from '@angular/material/input';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { BackendService } from 'src/app/shared/services/backend.service';
@Component({
  selector: 'app-driver-form',
  templateUrl: './driver-form.component.html',
  styleUrls: ['./driver-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class DriverFormComponent {
  currentactivityObjData: any;
  showCreateLogin: boolean;
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  @Input() inputData = '';
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();
  action: string;
  showLoader = false;
  driverForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  filesToUpload: { [k: string]: any } = {};
  today = new Date();
  locationData: any;
  formType = 'employee';
  displayResignDate = true;
  filteredOptions1: Observable<EmployeeMaster[]>;
  options: any = [];
  classOption: any = [];
  iaOption: any = [];
  sameAddress = true;
  issuingAuthoritycontrol: FormControl;
  cityControl: FormControl;
  classOfVehiclecontrol: FormControl;
  accessCode:any=null;
  deviceId:null;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<EmployeeMasterFormComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private ngZone: NgZone,
    private backendService: BackendService,
    private validationService: ValidationService,

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.locationMasterService.cityStateLists$.subscribe(async data => {
      this.options = await data;
    });
    this.employeeMasterService.employeeIssueAuthority$.subscribe(async data => {
      this.iaOption = await data;
    });
    this.employeeMasterService.vehicleClass$.subscribe(data => {
      this.classOption = data;
    });
    this.action = 'create';
    this.hasChange = false;
    //Create form based on EmployeeMaster interface
    this.driverForm = this.fb.group({
      name: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      employeeCode: [null],
      referralName: [
        null,
        Validators.compose([Validators.maxLength(50)]),
      ],
      profileImg: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      referralContact: [
        null,
        Validators.compose([
          Validators.pattern(/^\d{10,}$/),
        ]),
      ],
      licenceNo: [
        null,
        Validators.compose([
          Validators.required,
          // Validators.pattern(/^(([A-Z]{2}[0-9]{2})( )|([A-Z]{2}-[0-9]{2}))((19|20)[0-9][0-9])[0-9]{7}$/),
          Validators.pattern(/^[A-Z]{2}[-\s]?[0-9]{2}[A-Z]?[-\s]?[0-9]{4}?[-\s]?[0-9]{6,8}$/)
        ]),
      ],
      issueDate: [null, Validators.compose([Validators.required])],
      validTill: [null, Validators.compose([Validators.required])],
      classOfVehicleId: [null, Validators.compose([Validators.required])],
      // classOfVehicle: [
      //   null,
      //   Validators.compose([
      //     Validators.required,
      //     this.validateClass.bind(this),
      //   ]),
      // ],
      issuingAuthorityId: [
        null,
        Validators.compose([
          Validators.required,
        ]),
      ],
      // this.validateAuthority.bind(this),
      differentAddress: [true, Validators.compose([Validators.required])],

      birthDate: [null, Validators.compose([Validators.required])],
      joinDate: [null, Validators.compose([Validators.required])],
      permanentAddress: [null, Validators.compose([Validators.maxLength(200)])],
      correspondenceAddress: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(200)]),
      ],
      city1: [
        null,
        Validators.compose([Validators.required, this.validateCity.bind(this)]),
      ],

      state1: [null, Validators.compose([Validators.required])],
      pincode1: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{6}$/),
        ]),
      ],
      city2: [
        null,
        Validators.compose([Validators.required, this.validateCity.bind(this)]),
      ],
      state2: [null, Validators.compose([Validators.required])],
      pincode2: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{6}$/),
        ]),
      ],
      contactNumber1: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^\d{10,}$/),
        ]),
      ],
      contactNumber2: [
        null,
        Validators.compose([Validators.pattern(/^\d{10,}$/)]),
      ],
      emailId: [
        null,
        Validators.compose([
          Validators.required,
          Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
        ]),
      ],
      kinName: [null, Validators.compose([Validators.maxLength(50)])],
      kinRelation: [null, Validators.compose([Validators.maxLength(50)])],
      kinContact: [null, Validators.compose([Validators.pattern(/^\d{10,}$/)])],
      salaryPerDay: [
        null,
        Validators.compose([Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
      ],
      localTripIncentive: [null, Validators.compose([])],
      directTripIncentive: [null, Validators.compose([])],
      allowancePerDay: [null, Validators.compose([])],
      createLoginAccount: [false,],
      currentTripId:[null],
      currentVehicleId:[null],
      uid: [''],
      accessCode:[null],
      isGeneratedAccessCode:[false],
      accessCodeId:[null],
    });

    this.issuingAuthoritycontrol = this.driverForm.controls['issuingAuthorityId'] as FormControl;
    this.classOfVehiclecontrol = this.driverForm.controls['classOfVehicleId'] as FormControl;
    this.cityControl = this.driverForm.get('city1') as FormControl;
  }



  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.driverForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    this.locationMasterService.getAllLocationMaster("Active").subscribe(data => {
      this.locationData = data;
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit(): Promise<void> {
    if (this.driverForm) {
      const cAddr = this.driverForm.get('correspondenceAddress');
      const pincode1 = this.driverForm.get('pincode1');
      const city1Control = this.driverForm.get('city1');
      const city2Control = this.driverForm.get('city2');
      const classControl = this.driverForm.get('classOfVehicleId');
      const authorityControl = this.driverForm.get('issuingAuthorityId');
      if (authorityControl) {
        authorityControl.valueChanges.subscribe(dept => {
          this.employeeMasterService.employeeIssueAuthority$.subscribe(data => {
            this.iaOption = this.filterOptions(data, dept, 'issuingAuthority');
          });
        });
      }
      if (classControl) {
        classControl.valueChanges.subscribe(dept => {
          this.employeeMasterService.vehicleClass$.subscribe(data => {
            this.classOption = this.filterOptions(data, dept, 'classOfVehicle');
          });
        });
      }
      if (city1Control) {
        console.log("city1Control", city1Control);
        city1Control.valueChanges.subscribe(city => {
          this.locationMasterService.cityStateLists$.subscribe(data => {
            this.options = this.filterOptions(data, city, 'city1');
          });
        });
        // city1Control.valueChanges.subscribe(city => {
        //   this.onSelectCityChange1(city);
        // });
        if (this.sameAddress) {
          this.driverForm.get('city2')?.disable();
          this.driverForm.get('state2')?.disable();
        }
      }
      if (cAddr && this.sameAddress === true) {
        cAddr.valueChanges.subscribe((addr: any) => {
          this.sameAddress
            ? this.driverForm.patchValue({ permanentAddress: addr })
            : '';
        });
        this.driverForm.get('permanentAddress')?.disable();
      }
      if (pincode1 && this.sameAddress === true) {
        pincode1.valueChanges.subscribe((code: any) => {
          this.sameAddress
            ? this.driverForm.patchValue({ pincode2: code })
            : '';
        });
        this.driverForm.get('pincode2')?.disable();
      }
      if (city2Control) {
        city2Control.valueChanges.subscribe(city => {
          this.locationMasterService.cityStateLists$.subscribe(data => {
            this.options = this.filterOptions(data, city, 'city2');
          });
        });
        // city2Control.valueChanges.subscribe(city => {
        //   this.onSelectCityChange2(city);
        // });
      }
    }
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.employeeMasterService
        .getEmployeeMaster(this.data.id)
        .then(async (cm: DocumentData | null) => {
          if (!cm) {
            this.toasterService.error('Driver data not found');
            return;
          }
          const convertData = this.formatDates(cm);
          this.driverForm.patchValue(convertData as any);
          console.log("patchValue", cm);
          let issuingAuthorityValue = this.driverForm.controls['issuingAuthorityId'].value;
          let classOfVehicleValue = this.driverForm.controls['classOfVehicleId'].value;

          if (issuingAuthorityValue) {
            this.employeeMasterService.employeeIssueAuthority$.subscribe(async data => {
              let issuingAuthorityData = data.filter((item: any) => item.id === issuingAuthorityValue);
              const issuingAuthorityId = issuingAuthorityData[0]?.['value'];
              console.log("issuingAuthorityId", issuingAuthorityId);
              this.driverForm.controls['issuingAuthorityId'].setValue(issuingAuthorityId); // Use setValue to update
            })
          }

          if (classOfVehicleValue) {
            this.employeeMasterService.vehicleClass$.subscribe(data => {
              let classOfVehicleData = data.filter((item: any) => item.id === classOfVehicleValue);
              const classOfVehicleId = classOfVehicleData[0]?.['value'];
              console.log("classOfVehicleId", classOfVehicleId);
              this.driverForm.controls['classOfVehicleId'].setValue(classOfVehicleId); // Use setValue to update
            })
          }
          this.driverForm.controls['isGeneratedAccessCode'].setValue(convertData?.isGeneratedAccessCode??false);

        let accessCodeData:any= await this.employeeMasterService.getAccessCodeByUserId(convertData?.uid);
        if(accessCodeData){        
          this.driverForm.controls['accessCode'].setValue(accessCodeData?.accessCode??null);  
          this.deviceId  =accessCodeData?.deviceId;
          this.driverForm.controls['accessCodeId'].setValue(accessCodeData?.id??null); 
        }else{
          this.deviceId=null;
          this.driverForm.controls['accessCode'].setValue(null);  
          this.deviceId  =accessCodeData?.deviceId;
          this.driverForm.controls['accessCodeId'].setValue(null); 
        }        
          if(this.driverForm.controls['isGeneratedAccessCode']?.value===false ||
          this.driverForm.controls['isGeneratedAccessCode']?.value===undefined){
          this.accessCode=await this.employeeMasterService.getUniqueAccessCode('PERSISTANT');
         // this.driverForm.controls['accessCode'].setValue( this.accessCode);    
        }else{
          this.accessCode=this.driverForm.controls['accessCode'].value;
        }   
          setTimeout(() => {
            this.currentactivityObjData = this.driverForm.value
            console.log("while patchValue getEmployeeMaster formatDates data", this.currentactivityObjData);
          }, 500);
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.employeeMasterService
        .getEmployeeMaster(this.data.id)
        .then(async(cm: DocumentData | null) => {
          if (!cm) {
            this.toasterService.error('Driver data not found');
            return;
          }
          const convertData = this.formatDates(cm);
          this.driverForm.patchValue(convertData as any);
          this.driverForm.disable();
          this.hasChange = false;
          let issuingAuthorityValue = this.driverForm.controls['issuingAuthorityId'].value;
          let classOfVehicleValue = this.driverForm.controls['classOfVehicleId'].value;

          if (issuingAuthorityValue) {
            this.employeeMasterService.employeeIssueAuthority$.subscribe(async data => {
              let issuingAuthorityData = data.filter((item: any) => item.id === issuingAuthorityValue);
              const issuingAuthorityId = issuingAuthorityData[0]?.['value'];
              console.log("issuingAuthorityId", issuingAuthorityId);
              this.driverForm.controls['issuingAuthorityId'].setValue(issuingAuthorityId); // Use setValue to update
            })
          }

          if (classOfVehicleValue) {
            this.employeeMasterService.vehicleClass$.subscribe(data => {
              let classOfVehicleData = data.filter((item: any) => item.id === classOfVehicleValue);
              const classOfVehicleId = classOfVehicleData[0]?.['value'];
              console.log("classOfVehicleId", classOfVehicleId);
              this.driverForm.controls['classOfVehicleId'].setValue(classOfVehicleId); // Use setValue to update
            })
          }



            let accessCodeData:any= await this.employeeMasterService.getAccessCodeByUserId(convertData.uid)
        if(accessCodeData){        
          this.driverForm.controls['accessCode'].setValue(accessCodeData?.accessCode??null);  
          this.deviceId  =accessCodeData?.deviceId;
          this.driverForm.controls['accessCodeId'].setValue(accessCodeData?.id??null); 
        }else{
          this.deviceId=null;
          this.driverForm.controls['accessCode'].setValue(null);  
          this.deviceId  =accessCodeData?.deviceId;
          this.driverForm.controls['accessCodeId'].setValue(null); 
        }  
        });
    }

 if(this.data.action==='create'){
  if(this.driverForm.controls['isGeneratedAccessCode']?.value===false ||
  this.driverForm.controls['isGeneratedAccessCode']?.value===undefined){
  this.accessCode=await this.employeeMasterService.getUniqueAccessCode('PERSISTANT');
  // this.driverForm.controls['accessCode'].setValue( this.accessCode);    
}else{
  this.accessCode=this.driverForm.controls['accessCode'].value??null;
}
 }


  }



  getIssuingAuthority(event: any) {
    console.log("event", event);
    let filterIssuingData = this.iaOption.find((data: any) => data.id == event)
    console.log("filterIssuingData", filterIssuingData);
    this.driverForm.controls['licenceNo'].setValue(filterIssuingData.value);
  }

  triggerFile(fileInput: HTMLElement) {
    // do something
    fileInput.click();
  }

  joinDateLessThan() {
    const bDate = this.driverForm.controls['birthDate'].value;
    const jDate = this.driverForm.controls['joinDate'].value;
    if (jDate < bDate) {
      return true
    }
    else {
      return false
    }

  }

  joinDateGreater(): boolean {
    const birthDate = new Date(this.driverForm.controls['birthDate'].value);
    const joinDate = new Date(this.driverForm.controls['joinDate'].value);
    const minJoinDate = new Date(birthDate);
    minJoinDate.setFullYear(birthDate.getFullYear() + 18);
    const result = joinDate >= minJoinDate;
    console.log("result", result);
    result ? this.driverForm.controls['joinDate'].setErrors(null) : this.driverForm.controls['joinDate'].setErrors({ invalidJoinDate: true });
    return result;
    //  this.driverForm.controls['joinDate'].setErrors({ invalidJoinDate: true });
  }

  joinDateGreaterThanCurrent(): boolean {
    const currDate = new Date();
    const joinDate = new Date(this.driverForm.controls['joinDate'].value);
    const result = joinDate > currDate;
    return result;
  }


  // onlyNumericInput(event: any): void {
  //   const inputElement = event.target;
  //   const inputValue = inputElement.value;
  //   const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
  //   inputElement.value = numericValue;
  // }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    let inputValue = inputElement.value;
    this.validationService.allowNumericWithTwoDecimal(inputElement, inputValue)
    // Remove all non-numeric characters except the decimal point
  }


  preventSpecialCharacter(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^a-zA-Z0-9 -]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    if (control === 'city1' || control === 'city2')
      return options.filter(option =>
        option['city']?.toLowerCase().includes(filterValue)
      );
    // else if (control === 'city2')
    //   return options.filter(option =>
    //     option['value'].toLowerCase().includes(filterValue)
    //   );
    else if (control === 'type')
      return options?.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue)
      );
    else if (control === 'classOfVehicle' || control === 'issuingAuthority')
      return options?.filter(option =>
        option['value'].toLowerCase()?.includes(filterValue)
      );
    else return [];
  }

  validateCity(control: any) {
    if (control['value'] != null) {
      this.locationMasterService.cityStateLists$.subscribe(async data => {
        this.options = await data;
        console.log("option in validatecity", this.options);
        console.log("control", control['value']);

        // if (this.options.includes(control['value'])) {
        //   return null;
        // }

        const matchingOption = this.options.find(
          (option: any) => option['city'] === control['value']
        );
        console.log("matchingOption", matchingOption, control, this.options);
        if (matchingOption === null || matchingOption === undefined)
          return { invalidCity: true };
        else return { invalidCity: false };

        // return matchingOption ? null||undefined : { invalidCity: true };
      });
    }
    return null;
  }

  // validateCity(control: { value: any }) {
  //   if (this.options.includes(control.value)) {
  //     return null;
  //   }
  //   const matchingOption = this.options.find(
  //     (option: any) => option['city'] === control.value
  //   );
  //   return matchingOption ? null : { invalidCity: false };
  // }

  validateAuthority(control: { value: any }) {
    if (this.iaOption.includes(control.value)) {
      return null;
    }
    const matchingOption = this.iaOption.find(
      (option: any) => option['value'] === control.value
    );
    return matchingOption ? null : { invalidAuthority: true };
  }

  validateClass(control: { value: any }) {
    if (this.classOption.includes(control.value)) {
      return null;
    }
    const matchingOption = this.classOption.find(
      (option: any) => option['value'] === control.value
    );
    return matchingOption ? null : { invalidClass: true };
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue, controlName);
    if (controlName === 'city1') {
      this.driverForm.patchValue({ city1: tempValue });
      const obj: any = this.options.find(
        (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
      );
      console.log(':obj:', obj);
      this.driverForm.patchValue({ state1: obj.state });
      if (this.sameAddress) {
        this.driverForm.patchValue({ city2: tempValue });
        this.driverForm.patchValue({ state2: obj.state });
      }
    } else if (controlName === 'city2') {
      this.driverForm.patchValue({ city2: tempValue });
      const obj: any = this.options.find(
        (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
      );
      this.driverForm.patchValue({ state2: obj.state });
      // this.driverForm.patchValue({ locationType: tempValue });
      // const obj: any = this.options.find(
      //   (x: any) => tempValue.toLowerCase() === x.locationType.toLowerCase()
      // );
    } else if (controlName === 'vehicleClass')
      this.driverForm.patchValue({ classOfVehicle: tempValue });
    else if (controlName === 'issuingAuthority')
      this.driverForm.patchValue({ issuingAuthority: tempValue });
  }

  onSelectCityChange1(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async result => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toLowerCase() === x.city.toLowerCase()
            );
            this.driverForm.patchValue({ state1: obj.state });
            if (this.sameAddress === true) {
              this.driverForm.patchValue({ city2: event });
              this.driverForm.patchValue({ state2: obj.state });
            }
          }
        },
        err => {
          console.log('err', err);
        }
      );
    }
  }

  async onBlur() {
    const emailValue = this.driverForm.get('emailId')?.value;
    console.log(emailValue);
    const userExists: any = await this.backendService.checkUserExists(
      emailValue
    );

    if (userExists) {
      console.log("userExists", userExists);
      console.log("userExists", userExists.id);
      console.log("userExists", userExists.AID);
      this.driverForm.controls['createLoginAccount'].setValue(userExists)
      this.showCreateLogin = true
      console.log("showCreateLogin", this.showCreateLogin);

    }
    else {
      this.driverForm.controls['createLoginAccount'].setValue(userExists)
      this.showCreateLogin = userExists
      console.log("showCreateLogin", this.showCreateLogin);
    }
  }

  isBackendUserCreated(event: MatCheckboxChange) {
    if (event.checked === true) {
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Create login account?',
          message: `Do you want to create login account for ${this.driverForm.value.name} and send email invite?`,
          confirmButtonText: 'Yes',
          cancelButtonText: 'NO',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        console.log("result", result);

        if (result) {
          this.driverForm.controls['createLoginAccount'].setValue(result)

        }
        else {
          this.driverForm.controls['createLoginAccount'].setValue(result)
        }
      });
    }
  }

  onSelectCityChange2(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async result => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toLowerCase() === x.city.toLowerCase()
            );
            this.driverForm.patchValue({ state2: obj.state });
          }
        },
        err => {
          console.log('err', err);
        }
      );
    }
  }

  issueDateChange(event: any) {
    console.log("event.target.value", event.target.value);
    if (event && event.target.value) {
      if (
        this.driverForm.value &&
        this.driverForm.value.validTill &&
        this.driverForm.value.validTill !== null
      ) {
        if (event.value > this.driverForm.value.validTill) {
          this.driverForm.controls['validTill'].setValue(null);
        }
      }
    }
  }

  // formatDate(event: Event) {
  //   const inputElement = event.target as HTMLInputElement;
  //   const selectedDate = new Date(inputElement.value);

  //   // Convert the date to yyyy-MM-dd format
  //   const formattedDate = `${selectedDate.getFullYear()}-${this.pad(selectedDate.getMonth() + 1, 2)}-${this.pad(selectedDate.getDate(), 2)}`;

  //   this.driverForm.get('validTill')?.setValue(formattedDate);
  // }

  // MatDatepickerInputEvent<Date>
  onDateSelected(event: any) {
    const inputElement = event.target as HTMLInputElement;
    const selectedDate = inputElement.value; // This will be in 'yyyy-mm-dd' format

    // Parse the date in 'yyyy-mm-dd' format
    const [year, month, day] = selectedDate.split('-').map(Number);
    const formattedDate = new Date(year, month - 1, day);

    // Format the date as desired
    const formattedString = formattedDate.toString();

  }






  // onDateSelected(event:any) {
  //   const enteredDate = event.target.value;
  //   // Parse enteredDate using DatePipe (replace with date-fns if preferred)
  //   const parsedDate = this.datePipe.transform(enteredDate, 'dd/MM/yyyy');
  //   if (parsedDate) { // Validation for valid format
  //     // Update your form control with the parsedDate
  //     this.driverForm.get('validTill')!.setValue(parsedDate);
  //   } else {
  //     // Handle invalid format (optional: show error message)
  //   }
  // }



  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select;
    else this.autoInput3.nativeElement.select();
  }

  isDifferentAddress(event: MatCheckboxChange) {
    if (!event.checked) {
      this.sameAddress = false;
      this.driverForm.get('permanentAddress')?.enable();
      this.driverForm.get('city2')?.enable();
      this.driverForm.get('state2')?.enable();
      this.driverForm.get('pincode2')?.enable();
    } else {
      this.sameAddress = true;
      this.driverForm.get('permanentAddress')?.disable();
      this.driverForm.get('city2')?.disable();
      this.driverForm.get('state2')?.disable();
      this.driverForm.get('pincode2')?.disable();
      this.driverForm.patchValue({
        permanentAddress: this.driverForm.value.correspondenceAddress,
        city2: this.driverForm.value.city1,
        state2: this.driverForm.value.state1,
        pincode2: this.driverForm.value.pincode1,
      });
    }
  }

  formatDates(cm: any) {
    const convertedData: any = { ...cm };
    console.log("cm", cm);

    // Convert Firestore Timestamps to Date objects
    if (convertedData.birthDate instanceof Timestamp) {
      convertedData.birthDate = convertedData.birthDate.toDate();
      console.log("convertedData.birthDate1", convertedData.birthDate);
    }
    if (convertedData.joinDate instanceof Timestamp) {
      convertedData.joinDate = convertedData.joinDate.toDate();
    }
    if (convertedData.validTill instanceof Timestamp) {
      convertedData.validTill = convertedData.validTill.toDate();
    }
    if (convertedData.issueDate instanceof Timestamp) {
      convertedData.issueDate = convertedData.issueDate.toDate();
    }

    // Format Date objects to 'dd/mm/yyyy' format
    if (convertedData.birthDate instanceof Date) {
      convertedData.birthDate = this.formatDate(convertedData.birthDate);
      console.log("convertedData.birthDate2", convertedData.birthDate);
    }
    if (convertedData.joinDate instanceof Date) {
      convertedData.joinDate = this.formatDate(convertedData.joinDate);
    }
    if (convertedData.validTill instanceof Date) {
      convertedData.validTill = this.formatDate(convertedData.validTill);
    }
    if (convertedData.issueDate instanceof Date) {
      convertedData.issueDate = this.formatDate(convertedData.issueDate);
    }

    return convertedData;

  }

  private formatDate(date: Date): string {
    console.log("convertedData.birthDate3", date);
    // Format date as 'yyyy-MM-dd' for input type date
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2); // Adding 1 because getMonth() returns 0-based index
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  //  private convertTimestampToDate(timestamp: Timestamp): Date {
  //   return timestamp.toDate(); // Convert Firestore Timestamp to Date
  // }

  async submitForm() {
    // console.log("sangetta calling");

    let newactivityObjData = this.driverForm.value;
    this.driverForm.controls['name']?.setValue(this.driverForm.controls['name']?.value?.toUpperCase())
    this.driverForm.controls['employeeCode']?.setValue(this.driverForm.controls['employeeCode']?.value?.toUpperCase() ?? '');


    if (this.data.action === 'create') {

      let data = await this.validationService.checkDuplication(
        'employeeMaster',
        'licenceNo',
        this.driverForm.controls['licenceNo'].value.toUpperCase()
      )

      let empCode = await this.validationService.checkDuplication(
        'employeeMaster',
        'employeeCode',
        this.driverForm.controls['employeeCode'].value.toUpperCase()
      )

      if (data && empCode) {
        this.create(newactivityObjData)
      }
    }

    if (this.data.action === 'edit') {
      console.log("this.data.id", this.data.id);

      if (newactivityObjData.licenceNo === this.currentactivityObjData.licenceNo
        && newactivityObjData.employeeCode === this.currentactivityObjData.employeeCode
      ) {
        this.create(newactivityObjData)
      }
      else {

        let result = await this.validationService.checkDuplicationOnUpdate(
          'employeeMaster',
          'licenceNo',
          this.driverForm.controls['licenceNo'].value.toUpperCase(),
          this.data.id
        )

        let empCode = await this.validationService.checkDuplicationOnUpdate(
          'employeeMaster',
          'employeeCode',
          this.driverForm.controls['employeeCode'].value.toUpperCase(),
          this.data.id
        )
        if (result && empCode) {
          this.create(newactivityObjData)
        }
      }
    }

  }
  create(newactivityObjData: any) {
    let issuingAuthorityValue = this.driverForm.controls['issuingAuthorityId'].value;
    let classOfVehicleValue = this.driverForm.controls['classOfVehicleId'].value;
    if (issuingAuthorityValue) {
      // this.employeeMasterService.employeeDepartment$.subscribe(data => {
      let issuingAuthorityData = this.iaOption.filter((item: { [x: string]: any; }) => item['value'] === issuingAuthorityValue);
      const issuingAuthorityId = issuingAuthorityData[0]?.['id'];
      console.log("issuingAuthorityId", issuingAuthorityId);
      this.driverForm.controls['issuingAuthorityId'].setValue(issuingAuthorityId); // Use setValue to update
      // });
    }

    if (classOfVehicleValue) {
      // this.employeeMasterService.employeeDepartment$.subscribe(data => {
      let classOfVehicleData = this.classOption.filter((item: { [x: string]: any; }) => item['value'] === classOfVehicleValue);
      const classOfVehicleId = classOfVehicleData[0]?.['id'];
      console.log("classOfVehicleId", classOfVehicleId);
      this.driverForm.controls['classOfVehicleId'].setValue(classOfVehicleId); // Use setValue to update
      // });
    }


    if (this.sameAddress) {
      this.driverForm.value.permanentAddress =
        this.driverForm.value.correspondenceAddress;
      this.driverForm.value.city2 = this.driverForm.value.city1;
      this.driverForm.value.state2 = this.driverForm.value.state1;
      this.driverForm.value.pincode2 = this.driverForm.value.pincode1;
    }
    this.logFormValues(newactivityObjData);

  }


  logFormValues(newactivityObjData: any) {
    // console.log("this.driverForm.value",this.driverForm.value);
    this.formData.emit({ data: this.driverForm.value, action: this.action, newactivityObjData: newactivityObjData, currentactivityObjData: this.currentactivityObjData });
  }


  isResignChange(event: MatCheckboxChange) {
    if (!event.checked) {
      this.displayResignDate = false;
    } else {
      this.displayResignDate = true;
    }
  }

  resetForm() {
    this.driverForm.reset();
  }

  getCropImage(event: any) {
    this.driverForm.patchValue({ profileImg: event });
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
      consfirmDialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }


  checkInvalidDepartment(value: any, data: any) {
    // let value = this.driverForm.controls['department'].value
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

  async validateEmpMaster() {
    const licenceNo = this.driverForm.controls['licenceNo']?.value?.toUpperCase()?.trim();
    const employeeCode = this.driverForm.controls['employeeCode']?.value?.toUpperCase()?.trim();
    if (licenceNo && employeeCode) {


      let query = [where('licenceNo', '==', licenceNo), where('employeeCode', '==', employeeCode), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'employeeMaster',
        query,
        'status',
        this.driverForm.controls['employeeCode'],
        EmployeeMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('licenceNo', '==', licenceNo), where('employeeCode', '==', employeeCode)]
        await this.validationService.checkDuplicationOnCreate(
          'employeeMaster',
          'employeeCode',
          this.driverForm.controls['employeeCode'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('licenceNo', '==', licenceNo), where('employeeCode', '==', employeeCode), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'employeeMaster',
          'employeeCode',
          this.driverForm.controls['employeeCode'],
          queries
        );
      }
    }
  }


  onOptionSelectedCity(event: any) {
    const tempValue = event;
    console.log("tempValue", tempValue);
    this.driverForm.patchValue({ city1: tempValue, city2: tempValue });
    const obj: any = this.options.find(
      (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    );
    this.driverForm.patchValue({ state1: obj.state, state2: obj.state });
  }


  // generateAccessCode(event: MatCheckboxChange) {
  //   if (event.checked === true) {
  //      this.driverForm.controls['accessCode'].setValue(this.accessCode); 
  //      this.driverForm.controls['isGeneratedAccessCode'].setValue(event.checked);      
     
  //   }else{
  //     this.driverForm.controls['accessCode'].setValue(null); 
  //     this.driverForm.controls['isGeneratedAccessCode'].setValue(false);         
  //   }
  // }

  generateAccessCode() {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Generate Access Code?',
        message: `Do you want to generate access code for ${this.driverForm.value.name}?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'NO',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async result => {
      console.log("result", result);

      if (result) {
        this.driverForm.controls['accessCode'].setValue(this.accessCode); 
      this.driverForm.controls['isGeneratedAccessCode'].setValue(true); 
      }   else{
        this.driverForm.controls['accessCode'].setValue(null); 
        this.driverForm.controls['isGeneratedAccessCode'].setValue(false); 
      }    
    });
  }  

 

  unlinkedDevice(){ 
   
      //show confirmation dialog
      const enterAnimationDuration = '225ms';
      const exitAnimationDuration = '225ms';
      const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
        width: '350px',
        enterAnimationDuration,
        exitAnimationDuration,
        data: {
          title: 'Unmapped Device?',
          message: `Do you want to unmapped device for ${this.driverForm.value.name}?`,
          confirmButtonText: 'Yes',
          cancelButtonText: 'NO',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(async result => {
        console.log("result", result);

        if (result) {
          let isUnmapedDeviceId=result;      
          let accessCodeId=  this.driverForm.controls['accessCodeId'].value??null;
          if(isUnmapedDeviceId===true && accessCodeId!=null){
            await this.backendService.updateSpecificKey('accessCode',accessCodeId,{deviceId:null}).then((res:any) => {
             if(res){
              this.deviceId=null;
              this.toasterService.success('Unlinked device successfully');
             }else{
              this.toasterService.success('Failed to unlikned  device');
             }
             
            })        
            }
  
        }       
      });
    }  
     
  
}
