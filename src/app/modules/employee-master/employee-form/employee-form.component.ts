import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Inject,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import {
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogConfig,
} from '@angular/material/dialog';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { EmployeeMasterService } from '../employee-master.service';
import { DocumentData, documentId, Timestamp, where } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmployeeMasterFormComponent } from '../employee-master-form/employee-master-form.component';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { firstValueFrom, forkJoin, Observable } from 'rxjs';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { UserProfileService } from '../../user-profile/user-profile.service';
import { UserProfile } from 'src/app/shared/interfaces/user-profile';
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
import { MatInput } from '@angular/material/input';
import { UtilityService } from 'src/app/shared/services/utility.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { AddOptionComponent } from 'src/app/shared/components/add-option/add-option.component';
import { MatDatepicker, MatDatepickerInputEvent, MatDateSelectionModel } from '@angular/material/datepicker';
import { BackendService } from 'src/app/shared/services/backend.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-employee-form',
  templateUrl: './employee-form.component.html',
  styleUrls: ['./employee-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class EmployeeFormComponent {
  showCreateLogin: boolean = false;
  currentactivityObjData: any;
  allDesiOptions: any[];
  AllDeptOptions: any[];
  AllOptions: any[];
  AllLocationData: any[];
  // dropdownOpen: boolean = true;
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  }
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('autoInput4') autoInput4: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  // @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  @Input() inputData = '';
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();
  action: string;
  showLoader = false;
  employeeForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  isStateDisable = true;
  filesToUpload: { [k: string]: any } = {};
  today = new Date();
  locationData: any;
  formType = 'employee';
  displayResignDate = false;
  filteredOptions1: Observable<EmployeeMaster[]>;
  options: any = [];
  deptOptions: any = [];
  desiOptions: any = [];
  sendDateTochild: any = [];
  sameAddress = true;
  designationcontrol: FormControl;
  cityControl: FormControl;
  departmentcontrol: FormControl;
  accessCode:any=null;
  deviceId:any=null;
  @Output() messageEvent = new EventEmitter<string>();
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<EmployeeMasterFormComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public utilityService: UtilityService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    public profileService: UserProfileService,
    public backendService: BackendService,
    private validationService: ValidationService,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // this.locationMasterService.cityStateLists$.subscribe(data => {
    //   this.options = data;
    //   console.log("options", this.options);
    // });
    // this.employeeMasterService.employeeDepartment$.subscribe(data => {
    //   this.deptOptions = data;
    //   console.log("employee option", this.deptOptions);
    //   console.log("employee option", this.deptOptions.length);

    // });
    // this.employeeMasterService.employeeDesignation$.subscribe(data => {
    //   this.desiOptions = data;
    // });
    this.hasChange = false;
    //Create form based on EmployeeMaster interface
    this.employeeForm = this.fb.group({
      name: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(50)]),
      ],
      employeeCode: [null],
      locationId: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      //this.validateDept.bind(this)
      departmentId: [
        null,
        Validators.compose([Validators.required])
      ],
      // this.validateDesig.bind(this),
      designationId: [
        null,
        Validators.compose([
          Validators.required
        ]),
      ],
      profileImg: [null, Validators.compose([Validators.required])],
      birthDate: [
        null,
        Validators.compose([
          Validators.required
        ]),
      ],
      // birthDate: ['', [Validators.required, Validators.pattern(/^\d{2}\/\d{2}\/\d{4}$/)]],
      // this.utilityService.dateValidator.bind(this),
      joinDate: [
        null,
        Validators.compose([
          Validators.required
        ]),
      ],
      // isResigned: [false, Validators.compose([Validators.required])],
      // resignDate: [null, Validators.compose([])],cmd
      permanentAddress: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(200)]),
      ],
      correspondenceAddress: [
        null,
        Validators.compose([Validators.required, Validators.maxLength(200)]),
      ],
      differentAddress: [true, Validators.compose([Validators.required])],
      // this.validateCity.bind(this)
      city1: [
        null,
        Validators.compose([Validators.required]),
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
        Validators.compose([Validators.required]),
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
      createLoginAccount: [false,],
      uid: [''],
      accessCode:[null],
      accessCodeId:[null],
      isGeneratedAccessCode:[false]
    });
    this.departmentcontrol = this.employeeForm.get('departmentId') as FormControl; // Assign department control
    this.designationcontrol = this.employeeForm.get('designationId') as FormControl;
    this.cityControl = this.employeeForm.get('city1') as FormControl; // Assign department control

  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.employeeForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
    // this.locationMasterService.getAllLocationMaster("Active").subscribe(data => {
    //   this.locationData = data;
    //   console.log("Active locations", this.locationData);
    // });
    // this.validateInitialDepartment();
  }


  // Method to validate the initial department value
  // private validateInitialDepartment() {
  //   const control = this.employeeForm.get('department');
  //   const currentValue = control?.value;
  //   console.log("control?.value",control?.value);

  //   // Call validateDept with the current value
  //   const validationResult = this.validateDept({ value: currentValue });

  //   // Set the errors on the control if invalid
  //   if (validationResult) {
  //     control?.setErrors(validationResult); // Set the validation error
  //   } else {
  //     control?.setErrors(null); // Clear any previous errors
  //   }
  // }


  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  async ngOnInit() {
    await this.initializeData()

    if (this.employeeForm) {
      const cAddr = this.employeeForm.get('correspondenceAddress');
      const pincode1 = this.employeeForm.get('pincode1');
      const city1Control = this.employeeForm.get('city1');
      const city2Control = this.employeeForm.get('city2');
      const deptControl = this.employeeForm.get('departmentId');
      const desigControl = this.employeeForm.get('designationId');
      const locationControl = this.employeeForm.get('locationId');
      if (desigControl) {
        desigControl.valueChanges.subscribe(dept => {
          this.employeeMasterService.employeeDesignation$.subscribe(data => {
          this.desiOptions = this.filterOptions(data, dept, 'designation');
          console.log("this.desiOptions", this.desiOptions)
          });
        });
      }
      if (deptControl) {
        deptControl.valueChanges.subscribe(dept => {
          this.employeeMasterService.employeeDepartment$.subscribe(data => {//this.AllDeptOptions
          this.deptOptions = this.filterOptions(data, dept, 'department');
          console.log("this.desiOptions", this.desiOptions)
          });
        });
      }
      if (locationControl) {
        locationControl.valueChanges.subscribe(location => {
          this.locationMasterService.locationMaster$.subscribe(data => {
            this.locationData = this.filterOptions(data, location, 'location');
            console.log("this.locationData", this.locationData)
          });
        });
      }
      if (city1Control) {
        city1Control.valueChanges.subscribe(city => {
          this.locationMasterService.cityStateLists$.subscribe(data => {
          this.options = this.filterOptions(data, city, 'city1');
          console.log("filter citycontrol1", this.options);
          });
        });
        // city1Control.valueChanges.subscribe(city => {
        //   this.onSelectCityChange1(city);
        // });
        if (this.sameAddress) {
          this.employeeForm.get('city2')?.disable();
          this.employeeForm.get('state2')?.disable();
        }
      }
      if (cAddr && this.sameAddress) {
        cAddr.valueChanges.subscribe(addr => {
          this.sameAddress
            ? this.employeeForm.patchValue({ permanentAddress: addr })
            : '';
        });
        this.employeeForm.get('permanentAddress')?.disable();
      }
      if (pincode1 && this.sameAddress) {
        pincode1.valueChanges.subscribe(code => {
          this.sameAddress
            ? this.employeeForm.patchValue({ pincode2: code })
            : '';
        });
        this.employeeForm.get('pincode2')?.disable();
      }
      if (city2Control) {
        city2Control.valueChanges.subscribe(city => {
          console.log("valueChanges.subscribe(city", city);
          this.locationMasterService.cityStateLists$.subscribe(data => {
            this.options = this.filterOptions(data, city, 'city2');
            console.log("options fiilters", this.options);

          });
        });
        // city2Control.valueChanges.subscribe(city => {
        //   this.onSelectCityChange2(city);
        // });
      }
    }

  }

  async initializeData() {
    this.deptOptions = await firstValueFrom(this.employeeMasterService.getEmployeeDepartment());
    this.desiOptions = await firstValueFrom(this.employeeMasterService.getEmployeeDesignation());
    this.locationData = await firstValueFrom(this.locationMasterService.getAllLocationMaster("Active"));
    this.options = await firstValueFrom(this.locationMasterService.getCityStateLists());
  
    // )
    // locationMaster: firstValueFrom(this.locationMasterService.locationMaster$),
    this.allDesiOptions = [...this.desiOptions]
    this.AllDeptOptions = [...this.deptOptions]
    this.AllOptions = [...this.options]
    this.AllLocationData = [...this.locationData]


    // console.log("this.desiOptions", this.desiOptions, "this.deptOptions", this.deptOptions, "this.options", this.options);
    console.log("locationData", this.locationData)

    if (this.data.action === 'edit') {
      this.action = 'edit';
     await this.handlePatchData()
    }
    else if (this.data.action === 'view') {
      this.action = 'view';
      this.enableCreateButton = false;
      this.employeeForm.disable();
     await this.handlePatchData()
    } else {
      this.action = 'create';
    }
   
    if(this.employeeForm.controls['isGeneratedAccessCode']?.value===false ||
    this.employeeForm.controls['isGeneratedAccessCode']?.value===undefined){
    this.accessCode=await this.employeeMasterService.getUniqueAccessCode('PERSISTANT');
   // this.employeeForm.controls['accessCode'].setValue( this.accessCode);
    
  }else{
    this.accessCode=this.employeeForm.controls['accessCode'].value??null;
  }

  }

  async handlePatchData() {
   await  this.employeeMasterService
      .getEmployeeMaster(this.data.id)
      .then(async(cm: DocumentData | null) => {
        if (!cm) {
          this.toasterService.error('Employee data not found');
          return;
        }
        const formData = this.formatDates(cm);
        this.employeeForm.patchValue(formData as any);
        let departmentValue = this.employeeForm.controls['departmentId'].value;
        let designationValue = this.employeeForm.controls['designationId'].value;
        let locationValue = this.employeeForm.controls['locationId'].value;

        if (departmentValue) {
          // this.employeeMasterService.employeeDepartment$.subscribe(data => {
          let departmentData = this.AllDeptOptions.filter(item => item['id'] === departmentValue);
          const departmentId = departmentData[0]?.['value'];
          console.log("departmentId", departmentId);
          this.employeeForm.controls['departmentId'].setValue(departmentId); // Use setValue to update
          // });
        }

        if (designationValue) {
          // this.employeeMasterService.employeeDesignation$.subscribe(data => {
          let designationData = this.allDesiOptions.filter(item => item['id'] === designationValue); // Corrected to use transmissionTypeValue
          const designationDataId = designationData[0]?.['value']; // Removed extra index
          console.log("designationDataId", designationDataId);
          this.employeeForm.controls['designationId'].setValue(designationDataId); // Use setValue to update
          // });
        }

        // if (locationValue) {
        //   // this.employeeMasterService.employeeDesignation$.subscribe(data => {
        //   let locationData = this.locationData.filter((item: any) => item['id'] === locationValue);
        //   const locationDataId = locationData[0]?.['locationName'];
        //   console.log("locationDataId", locationDataId);
        //   this.employeeForm.controls['locationId'].setValue(locationDataId); // Use setValue to update
        //   // });
        // }

        if (locationValue) {
          // this.locationMasterService.locationMaster$.subscribe(data => {
          let locationData = this.AllLocationData.filter((item: any) => item['id'] === locationValue);
          const locationDataId = locationData[0]?.['locationName'];
          console.log("locationDataId", locationDataId);
          this.employeeForm.controls['locationId'].setValue(locationDataId); // Use setValue to update
          // });
        }
        this.employeeForm.controls['isGeneratedAccessCode']?.setValue(formData?.isGeneratedAccessCode??false);
        let accessCodeData:any= await this.employeeMasterService.getAccessCodeByUserId(formData?.uid);
        if(accessCodeData){        
          this.employeeForm.controls['accessCode']?.setValue(accessCodeData?.accessCode??null); 
          this.deviceId  =accessCodeData?.deviceId;        
          this.employeeForm.controls['accessCodeId']?.setValue(accessCodeData?.id??null); 
        }else{
          this.deviceId=null;
          this.employeeForm.controls['accessCode']?.setValue(null);  
          this.deviceId  =accessCodeData?.deviceId;
          this.employeeForm.controls['accessCodeId']?.setValue(null); 
        } 


        if (this.employeeForm.value.resignDate !== null)
           this.displayResignDate = true;
           this.hasChange = false;
           
           setTimeout(()=>{
            this.currentactivityObjData = this.employeeForm?.value;
           },500)
      });
  }

  triggerFile(fileInput: HTMLElement) {
    // do something
    fileInput.click();
  }

  onSelectCityChange1(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async result => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toUpperCase() === x.city.toUpperCase()
            );
            this.employeeForm.patchValue({ state1: obj.state });
            if (this.sameAddress) {
              this.employeeForm.patchValue({ city2: event });
              this.employeeForm.patchValue({ state2: obj.state });
            }
          }
        },
        err => {
          console.log('err', err);
        }
      );
    }
  }
  onSelectCityChange2(event: any) {
    if (typeof event === 'string') {
      this.locationMasterService.cityStateLists$.subscribe(
        async result => {
          if (result && result.length) {
            const obj: any = await result.find(
              (x: any) => event.toUpperCase() === x.city.toUpperCase()
            );
            this.employeeForm.patchValue({ state2: obj.state });
          }
        },
        err => {
          console.log('err', err);
        }
      );
    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options", options);
    console.log("value", value);
    console.log("control", control);

    if (value === null) return options;
    const filterValue = value?.toUpperCase();
    console.log("filterValue", filterValue);

    if (control === 'city1' || control === 'city2')
      return options.filter(option =>
        option['city']?.toUpperCase()?.includes(filterValue)
      );
    else if (control === 'type')
      return options.filter(option =>
        option['value'].toUpperCase()?.includes(filterValue)
      );
    else if (control === 'location')
      return options.filter(option =>
        option['locationName'].toUpperCase()?.includes(filterValue)
      );
    else if (control === 'department' || control === 'designation') {
      console.log("inside department");
      return options.filter(option =>
        option['value'].toUpperCase()?.includes(filterValue)
      );
    }
    else return [];
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
    else this.autoInput4.nativeElement.select();
  }

  validateCity(control: { value: any }) {
    if (this.options.includes(control.value)) {
      return null;
    }
    const matchingOption = this.options.find(
      (option: any) => option['city'] === control.value
    );
    return matchingOption ? null : { invalidCity: true };
  }

  validateDept(control: { value: any }) {

    console.log("control.value", control.value);
    if (this.deptOptions.includes(control.value)) {
      return null;
    }
    const matchingOption = this.deptOptions.find(
      (option: any) => option['value'] === control.value
    );
    return matchingOption ? null : { invalidDept: true };

  }

  validateDesig(control: { value: any }) {
    if (this.desiOptions.includes(control.value)) {
      return true;
    }
    const matchingOption = this.desiOptions.find(
      (option: any) => option['value'] === control.value
    );
    return matchingOption ? true : false;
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

  formatDates(cm: any) {
    const convertedData: any = { ...cm };
    console.log("cm", cm);

    // Convert Firestore Timestamps to Date objects
    if (convertedData.birthDate instanceof Timestamp) {
      convertedData.birthDate = convertedData.birthDate.toDate();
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
    // Format date as 'yyyy-MM-dd' for input type date
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2); // Adding 1 because getMonth() returns 0-based index
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  // convertDateToTimeStampDate(data: EmployeeMaster | undefined) {
  //   if (!data) {
  //     return undefined;
  //   }
  //   const convertedData: EmployeeMaster = { ...data };
  //   // if (convertedData.validTill instanceof Timestamp) {
  //   //   convertedData.validTill = this.convertTimestampToDate(convertedData.validTill);
  //   // } 

  //   // // Convert issueDate if present
  //   if (typeof convertedData.issueDate === 'string') {
  //     convertedData.issueDate = new Date(convertedData.issueDate);
  //   }
  //    if (typeof convertedData.validTill === 'string') {
  //     convertedData.validTill = new Date(convertedData.validTill);
  //     console.log(" convertedData.validTill sring", convertedData.validTill);
  //   }
  //   if (typeof convertedData.birthDate === 'string') {
  //     convertedData.birthDate = new Date(convertedData.birthDate);
  //   }
  //   if (typeof convertedData.joinDate === 'string') {
  //     convertedData.joinDate = new Date(convertedData.joinDate);
  //   }
  //   return convertedData;
  // }


  // private convertTimestampToDate(timestamp: Timestamp): Date {
  //   return timestamp.toDate(); // Convert Firestore Timestamp to Date
  // }


  async submitForm() {
    let newactivityObjData = this.employeeForm.value;
    this.employeeForm.controls['name']?.setValue(this.employeeForm.controls['name']?.value?.toUpperCase())
    this.employeeForm.controls['employeeCode']?.setValue(this.employeeForm.controls['employeeCode']?.value?.toUpperCase() ?? '');

    if (this.data.action === 'create' && this.data.type === 'driver') {
      alert("create driver")

      let data = await this.validationService.checkDuplication(
        'employeeMaster',
        'licenceNo',
        this.employeeForm.controls['licenceNo'].value.toUpperCase()
      )

      let empCode = await this.validationService.checkDuplicationOnUpdate(
        'employeeMaster',
        'employeeCode',
        this.employeeForm.controls['employeeCode'].value.toUpperCase(),
        this.data.id
      )

      if (data && empCode) {
        this.create(newactivityObjData)
      }
    }

    if (this.data.action === 'create' && this.data.type !== 'driver') {
      if (this.employeeForm.controls['employeeCode'].value !== null || undefined) {
        let data = await this.validationService.checkDuplication(
          'employeeMaster',
          'employeeCode',
          this.employeeForm.controls['employeeCode'].value.toUpperCase()
        )
        console.log("validation data", data)
        if (data) {
          this.create(newactivityObjData)
        }
      }
    }



    // if (this.data.type !== 'driver') {


    // }


    // if ( && this.data.action == 'create') {



    // }
    if (this.data.action === 'edit' && this.data.type === 'driver') {
      console.log("running the driver update");

      console.log("this.data.id", this.data.id);

      // if (newactivityObjData.licenceNo === this.currentactivityObjData.licenceNo) {
      // this.create(newactivityObjData)
      // }
      let result = await this.validationService.checkDuplicationOnUpdate(
        'employeeMaster',
        'licenceNo',
        this.employeeForm.controls['licenceNo'].value.toUpperCase(),
        this.data.id
      )

      let empCode = await this.validationService.checkDuplicationOnUpdate(
        'employeeMaster',
        'employeeCode',
        this.employeeForm.controls['employeeCode'].value.toUpperCase(),
        this.data.id
      )
      if (result && empCode) {
        this.create(newactivityObjData)
      }
    }

    if (this.data.action == 'edit' && this.data.type !== 'driver') {

      if (newactivityObjData?.employeeCode === this?.currentactivityObjData?.employeeCode) {
        this.create(newactivityObjData)
      }
      if (this.employeeForm.controls['employeeCode']?.value !== null || undefined) {
        let result = await this.validationService.checkDuplicationOnUpdate(
          'employeeMaster',
          'employeeCode',
          this.employeeForm.controls['employeeCode'].value.toUpperCase(),
          this.data.id
        )
        console.log("validation data", result)
        if (result) {
          this.create(newactivityObjData)
        }
      }
    }


    // if (this.data.type === 'driver' && this.data.action == 'edit') {

    //   let data = await this.validationService.checkDuplication(
    //     'employeeMaster',
    //     'employeeCode',
    //     this.employeeForm.controls['licenceNo'].value
    //   )

    //   if (data) {
    //     this.create(newactivityObjData)
    //   }

    // }

    // return null


  }

  create(newactivityObjData: any) {
    console.log("this.employeeForm.value newactivityObjData before setValue", newactivityObjData);
    let departmentValue = this.employeeForm.controls['departmentId'].value;
    let designationValue = this.employeeForm.controls['designationId'].value;
    let locationValue = this.employeeForm.controls['locationId'].value;

    if (departmentValue) {
      // this.employeeMasterService.employeeDepartment$.subscribe(data => {
      let departmentData = this.deptOptions.filter((item: { [x: string]: any; }) => item['value'] === departmentValue);
      const departmentId = departmentData[0]?.['id'];
      console.log("departmentId", departmentId);
      this.employeeForm.controls['departmentId'].setValue(departmentId); // Use setValue to update
      // });
    }

    if (designationValue) {
      // this.employeeMasterService.employeeDesignation$.subscribe(data => {
      let designationData = this.desiOptions.filter((item: { [x: string]: any; }) => item['value'] === designationValue);
      const designationDataId = designationData[0]?.['id'];
      console.log("designationDataId", designationDataId);
      this.employeeForm.controls['designationId'].setValue(designationDataId); // Use setValue to update
      // });
    }

    if (locationValue) {
      // this.employeeMasterService.employeeDesignation$.subscribe(data => {
      let locationData = this.locationData.filter((item: any) => item['locationName'] === locationValue);
      const locationDataId = locationData[0]?.['id'];
      console.log("locationDataId", locationDataId);
      this.employeeForm.controls['locationId'].setValue(locationDataId); // Use setValue to update
      // });
    }


    if (this.sameAddress) {
      this.employeeForm.value.permanentAddress = this.employeeForm.value.correspondenceAddress;
      this.employeeForm.value.city2 = this.employeeForm.value.city1;
      this.employeeForm.value.state2 = this.employeeForm.value.state1;
      this.employeeForm.value.pincode2 = this.employeeForm.value.pincode1;
    }

    this.logFormValues(newactivityObjData);
  }


  logFormValues(activityObjData: any) {
    // console.log("this.employeeForm.value", this.employeeForm.value);
    this.formData.emit({ data: this.employeeForm.value, action: this.action, newactivityObjData: activityObjData, currentactivityObjData: this.currentactivityObjData });
  }


  isResignChange(event: MatCheckboxChange) {
    if (event.checked) {
      this.displayResignDate = true;
      this.employeeForm.patchValue({ isResigned: true });
      this.employeeForm.get('resignDate')?.setValidators(Validators.required);
    } else {
      this.displayResignDate = false;
      this.employeeForm.patchValue({ isResigned: false });
      this.employeeForm.get('resignDate')?.clearValidators();
    }
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  isDifferentAddress(event: MatCheckboxChange) {
    if (!event.checked) {
      this.sameAddress = false;
      this.employeeForm.get('permanentAddress')?.enable();
      this.employeeForm.get('city2')?.enable();
      this.employeeForm.get('state2')?.enable();
      this.employeeForm.get('pincode2')?.enable();
    } else {
      this.sameAddress = true;
      this.employeeForm.get('permanentAddress')?.disable();
      this.employeeForm.get('city2')?.disable();
      this.employeeForm.get('state2')?.disable();
      this.employeeForm.get('pincode2')?.disable();
      this.employeeForm.patchValue({
        permanentAddress: this.employeeForm.value.correspondenceAddress,
        city2: this.employeeForm.value.city1,
        state2: this.employeeForm.value.state1,
        pincode2: this.employeeForm.value.pincode1,
      });
    }
  }

  joinDateLessThan() {
    const bDate = this.employeeForm.controls['birthDate'].value;
    const jDate = this.employeeForm.controls['joinDate'].value;

    if (jDate < bDate) {
      return true
    }
    else {
      return false
    }

  }

  joinDateGreater(): boolean {
    const birthDate = new Date(this.employeeForm.controls['birthDate'].value);
    const joinDate = new Date(this.employeeForm.controls['joinDate'].value);
    const minJoinDate = new Date(birthDate);
    minJoinDate.setFullYear(birthDate.getFullYear() + 18);
    const result = joinDate >= minJoinDate;
    return result;
  }
  joinDateGreaterThanCurrent(): boolean {
    const currDate = new Date();
    const joinDate = new Date(this.employeeForm.controls['joinDate'].value);
    const result = joinDate > currDate;
    return result;
  }

  resetForm() {
    this.employeeForm.reset();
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

  getCropImage(event: any) {
    this.employeeForm.patchValue({ profileImg: event });
  }

  onOptionSelectedLocation(event: any): void {
    // this.employeeForm.get(controlName)!.setValue(event);
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    let filterData = this.locationData.find((item: any) => item.id == tempValue)
    console.log("filterData", filterData);
    this.employeeForm.controls['locationId'].setValue(filterData?.locationName)
  }

  onOptionSelectedOption(event: any, controlName: string): void {
    // this.employeeForm.get(controlName)!.setValue(event);
    const tempValue = event;
    console.log("tempValue", tempValue);
    if (controlName === 'department') {
      this.employeeForm.patchValue({ departmentId: tempValue });
    }
    if (controlName === 'designation') {
      this.employeeForm.patchValue({ designationId: tempValue });
    }
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent, controlName: string): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (controlName === 'city1') {
      this.employeeForm.patchValue({ city1: tempValue });
      // console.log("this.options",this.options);
      // console.log("event",tempValue);
      const obj: any = this.options.find(
        (x: any) => tempValue.toUpperCase() === x.city.toUpperCase()
      );
      // console.log(':obj:', obj);
      this.employeeForm.patchValue({ state1: obj.state });
      if (this.sameAddress) {
        this.employeeForm.patchValue({ city2: tempValue });
        this.employeeForm.patchValue({ state2: obj.state });
      }
    }
    else if (controlName === 'city2') {
      this.employeeForm.patchValue({ city2: tempValue });
      const obj: any = this.options.find(
        (x: any) => tempValue.toUpperCase() === x.city.toUpperCase()
      );
      // console.log(':obj:', obj);
      this.employeeForm.patchValue({ state2: obj.state });
      // this.employeeForm.patchValue({ locationType: tempValue });
      // const obj: any = this.options.find(
      //   (x: any) => tempValue.toUpperCase() === x.locationType.toUpperCase()
      // );
    } else if (controlName === 'department') {
      this.employeeForm.patchValue({ department: tempValue });
    } else if (controlName === 'designation') {
      this.employeeForm.patchValue({ designation: tempValue });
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
          message: `Do you want to create login account for ${this.employeeForm.value.name} and send email invite?`,
          confirmButtonText: 'Yes',
          cancelButtonText: 'NO',
        },
      });
      consfirmDialogRef.afterClosed().subscribe(result => {
        console.log("result", result);

        if (result) {
          //   const obj: UserProfile = {
          //     email: this.employeeForm.value.emailId,
          //     fullName: this.employeeForm.value.name,
          //     mobile: this.employeeForm.value.contactNumber1,
          //     role: 'Manager',
          //     status: false,
          //     empId: ''
          //   };
          //   this.profileService
          //     .createUserProfile(<UserProfile>obj)
          //     .then(success => {
          //       this.showLoader = false;
          //     })
          //     .catch(() => {
          //       this.showLoader = false;
          //     });
          //   this.dialogRef.close(status);
          this.employeeForm.controls['createLoginAccount'].setValue(result)

        }
        else {
          this.employeeForm.controls['createLoginAccount'].setValue(result)
        }
      });
    }
  }

  onDateChange(event: any): void {
    let value = event.target.value;
    console.log("value", value);
    // Remove all non-numeric and non-slash characters
    // value = value.replace(/[^0-9\/]/g, '');
    // Format the input value
    const cleanedValue = value.replace(/\D/g, '');

    // Format the cleaned value
    value = cleanedValue;
    if (value.length > 2 && value[2] !== '/') {
      value = value.slice(0, 2) + '/' + value.slice(2);
    }
    if (value.length > 5 && value[5] !== '/') {
      value = value.slice(0, 5) + '/' + value.slice(5);
    }
    this.employeeForm.get('birthDate')?.setValue(value, { emitEvent: false });
  }


  AddNewOption(selectedValue: string) {
    console.log("event.target.value", selectedValue);
    const optionTitle = selectedValue;
    if (selectedValue == 'Department') {
      this.appOptionForm(optionTitle, 'employeeDepartment', 'showAdd', '35vw', '40vh', '35vw', '40vh')
    }
    if (selectedValue == 'Manage Department Type') {
      this.appOptionForm(optionTitle, 'employeeDepartment', 'showTable', '50vw', '80vh', '50vw', '80vh')
    }
    if (selectedValue == 'Designation') {
      this.appOptionForm(optionTitle, 'employeeDesignation', 'showAdd', '35vw', '40vh', '35vw', '40vh')
    }
    if (selectedValue == 'Manage Designation Type') {
      this.appOptionForm(optionTitle, 'employeeDesignation', 'showTable', '50vw', '80vh', '50vw', '80vh')
    }
  }

  appOptionForm(optionTitle: string, collectionName: string, showmodal: string, width: string, height: string, maxWidth: string, maxHeight: string) {
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    console.log("width", width);
    console.log("width", height);
    console.log("width", maxWidth);
    console.log("width", maxHeight);

    dialogConfig.width = width;
    dialogConfig.height = height;
    dialogConfig.maxWidth = maxWidth;
    dialogConfig.maxHeight = maxHeight;
    dialogConfig.enterAnimationDuration = '225ms';
    dialogConfig.exitAnimationDuration = '225ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      title: optionTitle,
      collection: collectionName,
      showModal: showmodal,
      confirmButtonText: 'Add',
      cancelButtonText: 'Cancel',
    };

    const dialogRef = this.dialog.open(
      AddOptionComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Dialog result: ${result}`);
      // this.vtmForm.controls['bodyType'].setValue(null)
    });
  }


  // toggleDropdown() {
  //   this.dropdownOpen = !this.dropdownOpen;
  // }

  // closeDropdown() {
  //   this.dropdownOpen = false;
  // }

  async checkUserExistOrNot() {
    let user = this.employeeForm.controls['emailId'].value;
    // console.log("userExist",user);

    const userExists = await this.backendService.checkUserExists(user);
    if (userExists) {
      return true;
    }
    else {
      return false
    }
  }

  async onBlur() {
    const emailValue = this.employeeForm.get('emailId')?.value;
    console.log(emailValue);
    const userExists: any = await this.backendService.checkUserExists(
      emailValue
    );

    if (userExists) {
      console.log("userExists", userExists);
      console.log("userExists", userExists.id);
      console.log("userExists", userExists.AID);
      this.employeeForm.controls['createLoginAccount'].setValue(userExists)
      this.showCreateLogin = true
      console.log("showCreateLogin", this.showCreateLogin);

    }
    else {
      this.employeeForm.controls['createLoginAccount'].setValue(userExists)
      this.showCreateLogin = userExists
      console.log("showCreateLogin", this.showCreateLogin);
    }
  }

  async validateEmpMaster() {
    const employeeCode = this.employeeForm.controls['employeeCode']?.value?.toUpperCase()?.trim();
    // const employeeName = this.employeeForm.controls['name']?.value?.toUpperCase()?.trim();
    console.log("employeeCode", employeeCode);
    if (employeeCode) {
      let query = [where('employeeCode', '==', employeeCode), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'employeeMaster',
        query,
        'status',
        this.employeeForm.controls['employeeCode'],
        EmployeeMasterFormComponent,
        this.data,
        this.dialogRef
      );
      if (this.data.action === 'create') {
        const queries = [where('employeeCode', '==', employeeCode)]
        // let q = [where('name', '==', employeeName)]
        await this.validationService.checkDuplicationOnCreate(
          'employeeMaster',
          'employeeCode',
          this.employeeForm.controls['employeeCode'],
          queries
        );;
        // await this.validationService.checkDuplicationOnCreate(
        //   'employeeMaster',
        //   'employeeName',
        //   this.employeeForm.controls['name'],
        //   q
        // );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('employeeCode', '==', employeeCode), where(documentId(), '!=', this.data?.id)]
        // let q = [where('name', '==', employeeName), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'employeeMaster',
          'employeeCode',
          this.employeeForm.controls['employeeCode'],
          queries
        );
        // await this.validationService.checkDuplicationWhileUpdate(
        //   'employeeMaster',
        //   'employeeName',
        //   this.employeeForm.controls['name'],
        //   q
        // );
      }
    }
  }

  onOptionSelectedCity(event: any) {
    const tempValue = event;
    console.log("tempValue", tempValue);
    this.employeeForm.patchValue({ city1: tempValue, city2: tempValue });
    const obj: any = this.options.find(
      (x: any) => tempValue.toLowerCase() === x.city.toLowerCase()
    );
    this.employeeForm.patchValue({ state1: obj.state, state2: obj.state });
  }

  // generateAccessCode(event: MatCheckboxChange) {
  //   if (event.checked === true) {
  //      this.employeeForm.controls['accessCode'].setValue(this.accessCode); 
  //      this.employeeForm.controls['isGeneratedAccessCode'].setValue(event.checked);      
     
  //   }else{
  //     this.employeeForm.controls['accessCode'].setValue(null); 
  //     this.employeeForm.controls['isGeneratedAccessCode'].setValue(false);         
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
        message: `Do you want to generate access code for ${this.employeeForm.value.name}?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'NO',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async result => {
      console.log("result", result);

      if (result) {
        this.employeeForm.controls['accessCode'].setValue(this.accessCode); 
      this.employeeForm.controls['isGeneratedAccessCode'].setValue(true); 
      }   else{
        this.employeeForm.controls['accessCode'].setValue(null); 
        this.employeeForm.controls['isGeneratedAccessCode'].setValue(false); 
      }    
    });
  }  

  unlinkedDevice() {
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Unmapped Device?',
        message: `Do you want to unmapped device for ${this.employeeForm.value.name}?`,
        confirmButtonText: 'Yes',
        cancelButtonText: 'NO',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(async result => {
      console.log("result", result);

      if (result) {
        let isUnmapedDeviceId=result;      
        let accessCodeId=  this.employeeForm.controls['accessCodeId'].value??null;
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
