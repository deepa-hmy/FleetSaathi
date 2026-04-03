//Common Imports
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Inject,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { Editor, Toolbar } from 'ngx-editor';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData, documentId, Timestamp, where } from '@angular/fire/firestore';

import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import * as moment from 'moment';
import { Moment } from 'moment';
import { MatDatepicker } from '@angular/material/datepicker';
import { getDownloadURL, getStorage, ref, Storage, uploadBytesResumable } from '@angular/fire/storage';
// export const MY_FORMATS = {
//   parse: {
//     dateInput: 'LL',
//   },
//   display: {
//     dateInput: 'LL', // this is the format showing on the input element
//     monthYearLabel: 'MMM YYYY', // this is showing on the calendar
//   },
// };

export const MY_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
  },
};

//Module Imports
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VehicleRegisterService } from '../vehicle-register.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { firstValueFrom, forkJoin, Subscription } from 'rxjs';
import { Model } from 'echarts';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { MatInput } from '@angular/material/input';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { LocationMasterService } from '../../location-master/location-master.service';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { AuthService } from 'src/app/shared/services/auth.service';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';

function dateRangeValidator(startDateControl: string, endDateControl: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    console.log("start and end date", startDateControl, endDateControl);

    const startDate = control.get(startDateControl);
    const endDate = control.get(endDateControl);

    if (startDate?.value && !endDate?.value) {
      // console.log("formdat);

      control.get(endDateControl)?.setErrors({ required: true });
      return { dateRange: 'End date is required when start date is selected.' };
    }
    if (!startDate?.value && endDate?.value) {
      control.get(startDateControl)?.setErrors({ required: true });
      return { dateRange: 'Start date is required when end date is selected.' };
    }

    return null;
  };
}
@Component({
  selector: 'app-vehicle-form',
  templateUrl: './vehicle-form.component.html',
  styleUrls: ['./vehicle-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class VehicleFormComponent implements OnInit, AfterViewInit, OnDestroy {
  // panelOpenState = signal(false);
  panelOpenState = true;
  insuranceProviderControl: FormControl<any>;
  financeProviderControl: FormControl<any>;
  locationMaster: DocumentData[];
  currentactivityObjData: any;
  vehicleTypeMaster: DocumentData | undefined;
  locationsList: DocumentData[];
  // Function to toggle the signal state
  //  togglePanel() {
  //   this.panelOpenState.update((state: any) => !state);
  // }
  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }
  action: string;
  showLoader = false;
  vehicleForm: FormGroup;
  editor: Editor;
  html: '';
  toolbar: Toolbar = [
    // default value
    ['bold', 'italic'],
    ['underline', 'strike'],
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear'],
  ];

  hasChange: boolean;

  filesToUpload: { [k: string]: any } = {};
  enableCreateButton = true;
  today = new Date();
  fiftyYearsAgo = new Date();
  panelOpen = false;
  insuranceProviders: any;
  financeProviders: any;
  selectedFile: any;
  ownershipTypes = [
    { value: 'OWNED', viewValue: 'Owned' },
    { value: 'ATTACHED', viewValue: 'Attached' },
    { value: 'RENTED', viewValue: 'Rented' },
  ];
  @ViewChild('firstInput') firstInput!: ElementRef;
  @Output() formData = new EventEmitter<any>();
  // insuranceProviders = [
  //   { value: 'BAJAJ FINANCE', viewValue: 'Bajaj Finance' },
  //   { value: 'HDFC ERGO', viewValue: 'HDFC Ergo' },
  //   { value: 'KOTAK', viewValue: 'Kotak' },
  // ];

  models: any[] = [];
  modelData: any[] = [];
  copyModels: any[] = [];
  modelsList: any[] = [];
  vehicleCategory: any[];
  vehicleModel: any[];
  vtmData: any[];
  makeList: any;
  vehicleMake: any;
  makeListData: any;
  vehicleTypeMasterList: any;
  activeVehicleList: any;
  accounts: any;
  vehicleLimit: number;
  VehiclePreviousStatus: any;
  vehicleCategorieData: any;
  loggedInUserId: string | undefined = '';
  allDocumentTitles: any = [];


  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<VehicleFormComponent>,
    public vehicleService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private authService: AuthService,
    public validationService: ValidationService,
    private locationMasterService: LocationMasterService,
    public storage: Storage,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("this.data", this.data)
    this.action = 'create';
    this.hasChange = false;
    console.log("this.vehicleMakes$", this.vtmService.vehicleMakes$);

    // this.locationMasterService.getAllLocationMaster("Office").subscribe(data => {
    //   console.log("LocaitonMasterData", data);
    //   this.locationMaster = data as LocationMaster[];
    // });


    //Create form based on VehicleMaster interface
    this.vehicleForm = this.fb.group({
      numberPlate: [null, Validators.compose([Validators.required])],
      vehicleStatus: ['Idle'],
      status: ['Active', Validators.compose([Validators.required])],
      makeListId: [null, Validators.compose([Validators.required])],
      modelListId: [null, Validators.compose([Validators.required])],
      locationId: [null, Validators.compose([Validators.required])],
      yearOfManufacture: [null, Validators.compose([Validators.required])],
      vehicleTypeMaster: [
        { value: null, disabled: false }
      ],
      vehicleTypeMasterCategory: [
        { value: null, disabled: false },
        Validators.compose([Validators.required]),
      ],
      color: [null],
      engineNum: [null],
      chasisNum: [null],
      fastTagNum: [null],
      vehicleImg: [null],
      registrationNum: [null],
      registrationDate: [null],
      registrationEndDate: [null],
      rtoAuth: [null],
      distAtAcquisition: [null],
      ownershipType: ['OWNED', Validators.compose([Validators.required])],
      ownerName: [null],
      ownerContactNum: [null],
      ownerAddr: [null],
      insuranceProvider: [null],
      policyNum: [null],
      policyStartDate: [null],
      policyEndDate: [null, [this.endDateValidator.bind(this)]],
      policyPremium: [null],
      insuranceAgent: [null],
      insuranceAgentNum: [null],
      financeProvider: [null],
      financeStartDate: [null],
      financeEndDate: [null],
      purchaseCost: [null],
      financeCost: [null],
      downPayment: [null],
      interestRate: [null],
      installmentCount: [null],
      installmentAmt: [null],
      installmentDate: [null],
      reminderSentTo: [[]],
      insuranceFile: [],
      rcBook: [],
      hypothicationFile: [],
      currentTripId: [null],
      currentDriverId: [null]
    },
      {
        validators: dateRangeValidator('policyStartDate', 'policyEndDate')
      });

    this.insuranceProviderControl = this.vehicleForm.controls['insuranceProvider'] as FormControl;
    this.financeProviderControl = this.vehicleForm.controls['financeProvider'] as FormControl;
    this.loggedInUserId = this.authService.userSubject.getValue()?.uid;
  }


  async ngOnInit() {
    if (this.data?.ownershipType && this.data.action === 'create') {
    this.vehicleForm.patchValue({
      ownershipType: this.data.ownershipType
    });
  }
    // if (this.data?.action !== 'create') {
    //   this.validationService.showLoader = true;
    // }
    // this.vehicleForm.valueChanges.subscribe(() => {
    //   console.log("Form Status:", this.vehicleForm.status);
    //   console.log("Form Errors:", this.vehicleForm.errors);
    //   console.log("Form Controls:", this.vehicleForm.controls);

    //   Object.keys(this.vehicleForm.controls).forEach((key) => {
    //     const control = this.vehicleForm.get(key);
    //     console.log(`Control: ${key}`);
    //     console.log(`   Status: ${control?.status}`); // VALID, INVALID, PENDING, DISABLED
    //     console.log(`   Errors:`, control?.errors);  // Print specific error details
    //   });
    // });

    // this.vtmService.getAllVehicleTypeMaster().subscribe(data => {
    //   this.vtmData = data;
    //   const key = 'makeId';
    //   this.makeListData = [...new Map(data?.map(item =>
    //     [item[key]?.toUpperCase(), item]))?.values()];
    //   // console.log(this.makeList);
    //   console.log("makeList", this.makeList);


    //   // Now subscribe to vehicleMakes$ to get vehicleMakesListData
    //   this.vtmService.vehicleMakes$.subscribe(vehicleMakesListData => {
    //     console.log("vehicleMakesListData", vehicleMakesListData);
    //     console.log("makeListData", this.makeListData);

    //     this.makeList = vehicleMakesListData.filter((vehicleMake: any) => {
    //       // Find if there's a match between makeId and id
    //       return this.makeListData.some((make: any) => make[key] === vehicleMake['id']);
    //     });

    //     console.log("Filtered Data", this.makeList);
    //   });

    //   this.vtmService.vehicleModels$.subscribe(data => {
    //     this.vehicleModel = data;
    //   })


    // });



    // //getcategory
    // this.vtmService.vehicleTypeMaster$.subscribe(item => {
    //   const n = item;
    //   this.vehicleCategory = Array.from(new Set(n.map(x => x['category'])));
    //   console.log(this.vehicleCategory)
    // })

    // this.vtmService.vehicleTypeMaster$.subscribe(item => {
    //   this.vehicleTypeMasterList = item;

    // })

    // this.vtmService.vehicleCategories$.subscribe((data: any) => {
    //   console.log("vehicleCategories", data);
    //   this.vehicleCategorieData = data;
    // })

    // this.vehicleService.getAllVehicleMaster().subscribe(data => {
    //   const activeVehicle = data.filter(x => {
    //     // return x['status'] === 'Active';
    //     return x['status'] === 'Active';
    //   });
    //   this.activeVehicleList = activeVehicle;
    //   //console.log('activevehicle',this.activeVehicleList.length)

    // })

    // this.vehicleService?.getAccounts()?.subscribe(data => {
    //   this.accounts = data;
    //   this.vehicleLimit = this.accounts.map((doc: any) => doc['vehicleLimit']);
    //   /// console.log('this.vehicleLimit',parseFloat(this.vehicleLimit.toString()));


    // })

    // this.vehicleService.getInsuranceProvider().subscribe((data => {
    //   this.insuranceProviders = data;
    // }))

    // this.vehicleService.geFinanceProviders().subscribe((data => {
    //   this.financeProviders = data;
    // }))

    let data1 = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    this.vtmData = data1;
    const key = 'makeId';
    this.makeListData = [...new Map(data1?.map(item =>
      [item[key]?.toUpperCase(), item]))?.values()];
    // console.log(this.makeList);
    console.log("makeList", this.makeList);


    // Now subscribe to vehicleMakes$ to get vehicleMakesListData
    let vehicleMakesListData = await firstValueFrom(this.vtmService.vehicleMakes())
    console.log("vehicleMakesListData", vehicleMakesListData);
    console.log("makeListData", this.makeListData);

    this.makeList = vehicleMakesListData.filter((vehicleMake: any) => {
      // Find if there's a match between makeId and id
      return this.makeListData.some((make: any) => make[key] === vehicleMake['id']);
    });

    console.log("Filtered Data", this.makeList);

    this.vehicleModel = await firstValueFrom(this.vtmService.vehicleModels());

    //getcategory
    let item = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster())
    const n = item;
    this.vehicleCategory = Array.from(new Set(n.map(x => x['category'])));
    console.log(this.vehicleCategory)

    this.vehicleTypeMasterList = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster())

    this.vehicleCategorieData = await firstValueFrom(this.vtmService.getVehicleCategories());

    let data2 = await firstValueFrom(this.vehicleService.getAllVehicleMaster())
    const activeVehicle = data2.filter(x => {
      // return x['status'] === 'Active';
      return x['status'] === 'Active';
    });
    this.activeVehicleList = activeVehicle;

    let data3 = await firstValueFrom(this.vehicleService?.getAccounts());
    this.accounts = data3;
    this.vehicleLimit = this.accounts.map((doc: any) => doc['vehicleLimit']);

    this.insuranceProviders = await firstValueFrom(this.vehicleService.getInsuranceProvider())

    this.financeProviders = await firstValueFrom(this.vehicleService.geFinanceProviders());

    this.allDocumentTitles = await firstValueFrom(this.vehicleService.getAllDocumentMaster())
    console.log("allDocumentTitles", this.allDocumentTitles)

    this.initializeData();

    // this.vtmService.vehicleMakes$.subscribe((data: any) => {
    //   // let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
    //   // const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
    //   // console.log("vehicleMakeValueId", vehicleMakeValueId);
    //   // this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
    //   this.makeList = data
    // })
    // this.vtmService.vehicleModels$.subscribe((data: any) => {
    //   // let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
    //   // const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
    //   // console.log("vehicleMakeValueId", vehicleMakeValueId);
    //   // this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
    //   this.modelsList = data
    // })
    // this.locationMasterService.getAllLocationMaster().subscribe((data) => {
    //   this.locationsList = data
    // })

    if (this.vehicleForm) {
      const makeControl = this.vehicleForm.get('makeListId');
      const modelControl = this.vehicleForm.get('modelListId');
      const locationControl = this.vehicleForm.get('locationId');
      const insuranceProviderControl = this.vehicleForm.get('insuranceProvider');
      const financeProviderControl = this.vehicleForm.get('financeProvider');
      if (makeControl) {
        makeControl.valueChanges.subscribe(make => {
          this.vtmService.vehicleMakes$.subscribe(data => {
            this.makeList = this.filterOptions(data, make, 'make');
            console.log("filter  this.makeList", this.makeList);

          });
        });
      }
      if (locationControl) {
        locationControl.valueChanges.subscribe(make => {
          // this.locationMasterService.locationMaster$.subscribe(data => {
          this.locationMasterService.getAllLocationMaster("Office").subscribe(data => {
            this.locationMaster = this.filterOptions(data, make, 'location');
            console.log("filter  this.locationMaster", this.locationMaster);

          });
        });
      }
      if (modelControl) {
        // modelControl.valueChanges.subscribe(model => {
        //   console.log("model", model);
        //   console.log("this.models", this.models);
        //   // console.log("modelList",this.modelsList);
        //   this.models = this.filterOptions(this.models, model, 'model');
        //   console.log("this.models", this.models);
        //   if (this.models) {
        //     this.selectedModel(model)
        //   }
        // });
        modelControl.valueChanges.subscribe(model => {
          // this.vtmService.vehicleModels$.subscribe(data => {
          this.modelData = this.filterOptions(this.modelData, model, 'model');
          console.log("filter  this.modelData", this.modelData);
          // });
        });
      }
      if (insuranceProviderControl) {
        insuranceProviderControl.valueChanges.subscribe(insuranceProvider => {
          this.vehicleService.insuranceProvider$.subscribe(data => {
            this.insuranceProviders = this.filterOptions(data, insuranceProvider, 'insuranceProviders');
            // console.log("filter citycontrol1",this.options);
            console.log("this.insuranceProviders", this.insuranceProviders);
          });

        });
      }
      if (financeProviderControl) {
        financeProviderControl.valueChanges.subscribe(financeProvider => {
          this.vehicleService.financeProviders$.subscribe(data => {
            this.financeProviders = this.filterOptions(data, financeProvider, 'financeProvider');
            // console.log("filter citycontrol1",this.options);
            console.log("this.financeProviders", this.financeProviders);
          });

        });
      }
    }
    this.editor = new Editor();
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);


    const data = {
      numberPlate: 'MH 02 1234',
      make: 'Honda',
      model: 'City',
      yearOfManufacture: 2019,
      chasisNum: 'DAS312123',
      engineNum: '987123DCAWE',
      fastTagNum: 'VDGC12321CS24',
      vehicleTypeMaster: 'NyewJEodFqMI27MnGn48',
      vehicleStatus: 'Active',
      status: 'Active',
      vehicleImg: 'assets/img/gallery/gallery1.jpg',
      registrationNum: '123456789',
      registrationDate: new Date('2022-03-25'),
      registrationEndDate: new Date('2022-03-25'),
      rtoAuth: 'Pune',
      distAtAcquisition: 12400,
      ownershipType: 'Self',
      color: 'White',
      ownerName: 'Rahul',
      ownerContactNum: 1234567890,
      ownerAddr: 'Pune',
      insuranceProvider: 'Bajaj',
      policyNum: '123456789',
      policyStartDate: new Date('2022-03-25'),
      policyEndDate: new Date('2022-03-25'),
      policyPremium: 10000,
      insuranceAgent: 'Rahul',
      insuranceAgentNum: 1234567890,
      financeProvider: 'Bajaj',
      financeStartDate: new Date('2022-03-25'),
      financeEndDate: new Date('2022-03-25'),
      purchaseCost: 100000,
      financeCost: 100000,
      downPayment: 10000,
      interestRate: 10,
      installmentCount: 10,
      installmentAmt: 1000,
      installmentDate: new Date('2022-03-25'),
      reminderSendTo: [],
    };

    // this.vehicleForm.patchValue(data);


  }


  initializeData() {
    forkJoin({
      vehicleCategories: firstValueFrom(this.vehicleService.getVehicleCategories()),
      vehicleMakes: firstValueFrom(this.vehicleService.vehicleMakes()),
      vehicleModels: firstValueFrom(this.vehicleService.vehicleModels()),
      vehicleTypeMaster: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      locations: firstValueFrom(this.locationMasterService.getAllLocationMaster('Office'))
    }).subscribe(
      (results) => {
        this.vehicleCategorieData = results.vehicleCategories;
        this.vehicleMake = results.vehicleMakes;
        this.vehicleModel = results.vehicleModels;
        this.locationMaster = results.locations
        // this.vehicleTypeMasterData = results.vehicleTypeMaster;

        console.log('All data initialized:', results);
        if (this.data.action === 'edit') {
          this.action = 'edit';
          this.vehicleService
            .getVehicleMaster(this.data.id)
            .then((vtm: DocumentData | null) => {
              if (!vtm) {
                this.toasterService.error('Vehicle not found');
                return;
              }
              console.log("vtm edit data", vtm);

              const formData = this.formatDates(vtm);
              this.vehicleForm.patchValue(formData as any);
              // Assume you are patching the value
              let date = new Date(formData.registrationDate)
              console.log("formData.registrationDate", date)

              this.vehicleForm.controls['registrationDate'].setValue(date);
              // To immediately trigger validation for the patched value
              this.vehicleForm.get('registrationDate')!.updateValueAndValidity();

              // this.vtmService.vehicleModels$.subscribe(data => {
              //   console.log("385 vehicleModels", data);
              //   const vehicleModelId = this.vehicleForm.controls['makeListId'].value;
              //   if (vehicleModelId !== undefined) {
              //     this.modelData = data.filter(item => item['makeId'] === vehicleModelId);
              //     this.vehicleForm.controls['modelListId'].setValue(this.modelData[0]?.value);
              //     console.log("Filtered vehicleModels", this.modelData);
              //   } else {
              //     this.modelData = [];
              //   }
              // }, error => {
              //   console.error('Error fetching body types:', error);
              // });

              let vehicleMakeValue = this.vehicleForm.controls['makeListId']?.value;
              // const make = this.makeList.find((x: any) => x.id === vehicleMakeValue)
              // this.vehicleForm.controls['makeListId']?.setValue(make?.value)

              let vehicleModelValue = this.vehicleForm.controls['modelListId']?.value;
              // const model = this.modelsList.find((x: any) => x.id === vehicleModelValue)
              // this.vehicleForm.controls['modelListId']?.setValue(model?.value)

              // let vehicleModelValue = this.vehicleForm.controls['modelListId']?.value;
              let locationNameValue = this.vehicleForm.controls['locationId']?.value;
              // console.log("vehicleMakeValue", vehicleMakeValue);
              // console.log("vehicleModelValue", vehicleModelValue);
              // console.log("locationNameValue", locationNameValue);

              if (vehicleMakeValue) {
                // this.vtmService.vehiclelocationMasterMakes$.subscribe((data: any) => {
                let vehicleMakeData = this.vehicleMake?.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
                const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
                console.log("vehicleMakeValueId", vehicleMakeValue, vehicleMakeData, vehicleMakeValueId, this.makeList);
                this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
                // });
                // this.vtmService.vehicleMakes$.subscribe((data: any) => {
                //   let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
                //   const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
                //   console.log("vehicleMakeValueId", vehicleMakeValueId);
                //   this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
                // });
              }

              if (vehicleModelValue) {
                // this.vtmService.vehicleModels$.subscribe((data: any) => {
                let vehicleModelData = this.vehicleModel.filter((item: any) => item['id'] === vehicleModelValue); // Corrected to use vehicleMakeValue
                this.modelData = vehicleModelData;
                const vehicleModelValueId = vehicleModelData[0]?.['value']; // Removed extra index
                console.log("vehicleModelValueId", vehicleModelValueId);
                this.vehicleForm.controls['modelListId'].setValue(vehicleModelValueId); // Use setValue to update
                // });
              }

              if (locationNameValue) {
                // this.locationMasterService.locationMaster$.subscribe((data: any) => {
                // console.log("locationMaster data", data);
                let vehicleLocationData = this.locationMaster.filter((item: any) => item['id'] === locationNameValue); // Corrected to use vehicleMakeValue
                const vehicleLcationValueId = vehicleLocationData[0]?.['locationName']; // Removed extra index
                console.log("vehicleModelValueId", vehicleLcationValueId);
                this.vehicleForm.controls['locationId'].setValue(vehicleLcationValueId); // Use setValue to update
                // });
              }

              // this.selectedMake({ id: vtm!['makeId'], make: vtm!['make'] });
              // this.selectedModel(vtm['modelListId']);
              this.selectedModel(vtm);
              this.VehiclePreviousStatus = vtm['status'];
              // console.log(this.VehiclePreviousStatus);
              // this.selectedMake({ id: vtm!['makeId'], make: vtm!['make'] });
              this.hasChange = false;
              setTimeout(() => {
                this.currentactivityObjData = structuredClone(this.vehicleForm.value)
              }, 500);
              this.validationService.showLoader = false
            });
        } else if (this.data.action === 'view') {
          this.action = 'view';
          this.enableCreateButton = false;
          this.vehicleService
            .getVehicleMaster(this.data.id)
            .then((vtm: DocumentData | null) => {
              if (!vtm) {
                this.toasterService.error('Vehicle not found');
                return;
              }
              this.formatDates(vtm);
              this.vehicleForm.patchValue(vtm as any);

              // this.vtmService.vehicleModels$.subscribe(data => {
              //   console.log("385 vehicleModels", data);
              //   const vehicleModelId = this.vehicleForm.controls['makeListId'].value;
              //   if (vehicleModelId !== undefined) {
              //     this.modelData = data.filter(item => item['makeId'] === vehicleModelId);
              //     this.vehicleForm.controls['modelListId'].setValue(this.modelData[0]?.value);
              //     console.log("Filtered vehicleModels", this.modelData);
              //   } else {
              //     this.modelData = [];
              //   }
              // }, error => {
              //   console.error('Error fetching body types:', error);
              // });

              let vehicleMakeValue = this.vehicleForm.controls['makeListId']?.value;
              let vehicleModelValue = this.vehicleForm.controls['modelListId']?.value;
              let locationNameValue = this.vehicleForm.controls['locationId']?.value;
              console.log("vehicleMakeValue", vehicleMakeValue);
              console.log("vehicleModelValue", vehicleModelValue);
              console.log("locationNameValue", locationNameValue);

              if (vehicleMakeValue) {
                // this.vtmService.vehicleMakes$.subscribe((data: any) => {
                let vehicleMakeData = this.data.vehicleMake?.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
                const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
                console.log("vehicleMakeValueId", vehicleMakeValueId);
                this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
                // });
                // this.vtmService.vehicleMakes$.subscribe((data: any) => {
                //   let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
                //   const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
                //   console.log("vehicleMakeValueId", vehicleMakeValueId);
                //   this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update
                // });
              }

              if (vehicleModelValue) {
                // this.vtmService.vehicleModels$.subscribe((data: any) => {
                let vehicleModelData = this.data.vehicleModel.filter((item: any) => item['id'] === vehicleModelValue && item['makeId'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
                const vehicleModelValueId = vehicleModelData[0]?.['value']; // Removed extra index
                console.log("vehicleModelValueId", vehicleModelValueId);
                this.vehicleForm.controls['modelListId'].setValue(vehicleModelValueId); // Use setValue to update
                // });
              }

              if (locationNameValue) {
                // this.locationMasterService.locationMaster$.subscribe((data: any) => {
                // console.log("locationMaster data", data);
                let vehicleLocationData = this.data.locations.filter((item: any) => item['id'] === locationNameValue); // Corrected to use vehicleMakeValue
                const vehicleLcationValueId = vehicleLocationData[0]?.['locationName']; // Removed extra index
                console.log("vehicleModelValueId", vehicleLcationValueId);
                this.vehicleForm.controls['locationId'].setValue(vehicleLcationValueId); // Use setValue to update
                // });
              }

              // this.selectedMake({ id: vtm!['makeId'], make: vtm!['make'] });
              this.selectedModel(vtm);
              this.vehicleForm.disable();
              this.hasChange = false;
              this.validationService.showLoader = false
            });
        } else {
          this.validationService.showLoader = false
        }

      },
      (error) => {
        console.error('Error initializing data:', error);
        this.validationService.showLoader = false
      }
    );
  }

  endDateValidator(control: AbstractControl): ValidationErrors | null {
    const startDate = this.vehicleForm?.get('policyStartDate')?.value;
    const endDate = control.value;

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      return { invalidDate: 'End date cannot be earlier than start date' };
    }

    return null;
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options", options);
    console.log("value", value);
    console.log("control", control);
    const filterValue = value ? value?.toLowerCase() : null;

    // Check if value is null and control is 'model'
    if (value === null && control === 'model') {
      console.log("copyModels", this.copyModels);
      return this.copyModels;
    }
    if (value === null || value === '') {
      return options;
    }

    console.log("filterValue", filterValue);

    if (control === 'make') {
      return options.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    if (control === 'location') {
      return options.filter((option: { [x: string]: string; }) =>
        option['locationName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    if (control === 'model') {
      console.log("inside modle", options);
      return options.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue) // Ensure filterValue is also normalized
      );
    }
    if (control === 'insuranceProviders') {
      return options.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    if (control === 'financeProvider') {
      return options.filter((option: { [x: string]: string; }) =>
        option['value']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }
    else return [];
  }


  compareFn(f1: any, f2: any): boolean {
    return f1 && f2 && f1.make === f2;
  }

  async selectedModel(vehicle: any) {
    console.log("vehicle", vehicle);
    console.log("makeList", this.makeList);

    let makeValue = this.vehicleForm.value['makeListId'];
    // this.vtmService.vehicleMakes$.subscribe(async (makeData: any) => {
    // let data = makeData.filter((item: any) => item.value === makeValue)
    let data = this.data.vehicleMake.filter((item: any) => item.value === makeValue)
    let makeListId = data[0]?.id;
    console.log("makeListId", makeListId);
    // fetch vehicleTypeMaster based on make and model
    // const vtm = await this.vtmService.getVtmByMakeModel(
    //   makeListId,
    //   model
    // );
    await this.vtmService.getVehicleTypeMasterFromCollection(
      vehicle.vehicleTypeMaster
    ).subscribe((data: any) => {
      const vtm = data?.[0];
      console.log('vtmId', vtm);
      const vehicleTypeControl = this.vehicleForm.controls['vehicleTypeMasterCategory'];
      if (vtm) {
        console.log("this.vehicleTypeMasterList", this.vehicleCategorieData);
        console.log("vtm", vtm);
        const vehiclecategory = this.vehicleCategorieData.filter(
          (item: { id: any; }) => item.id === (vtm as any).categoryId
        );
        console.log("vehiclecategory", vehiclecategory);
        this.vehicleForm.controls['vehicleTypeMaster'].setValue(vtm['id']);
        this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue(vehiclecategory[0]?.value);
        // this.vehicleForm.controls['makeId'].setValue(vtm['id']);
      }
    });
    // })

  }


  selectedMake(make: any) {
    console.log('event', make);
    //set form value make to string value of make
    // this.vehicleForm.controls['makeId'].setValue(make.id);
    // this.vehicleForm.controls['make'].setValue(make);
    //fetch models based on make
    // this.vtmService
    //  .getVehicleModels(make.id)
    //   .then(models => {
    //     console.log('models', models);
    //     this.models = models;
    //   })
    //   .catch(err => {
    //     console.log('Error fetching models', err);
    //   });
    if (make != null || make != undefined || make != '') {
      this.vtmService.vehicleTypeMaster$.subscribe(data => {
        this.models = data.filter(x => {
          return x['makeId'] === (make?.toUpperCase()) || x['makeId'] === (make?.toLowerCase()) || x['makeId'] === make;
        });
        this.copyModels = this?.models;
      });
    }
    this.vehicleForm.controls['vehicleTypeMaster'].setValue('');
    this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue('');
  }

  async selectedModelToVehicleTypeMasterCategory(model: string) {
    console.log("model", model);
    console.log("makeList", this.makeList);

    let makeValue = this.vehicleForm.value['makeListId'];
    this.vtmService.vehicleMakes$.subscribe(async (makeData: any) => {
      let data = makeData.filter((item: any) => item.value === makeValue)
      let makeListId = data[0]?.id;
      console.log("makeListId", makeListId);
      // fetch vehicleTypeMaster based on make and model
      const vtm = await this.vtmService.getVtmByMakeModel(
        makeListId,
        model
      );
      console.log('vtmId', vtm);
      const vehicleTypeControl = this.vehicleForm.controls['vehicleTypeMasterCategory'];
      if (vtm) {
        // vehicleTypeControl.setErrors({
        //   invalidVehicleType: false,
        // });
        console.log("this.vehicleTypeMasterList", this.vehicleCategorieData);
        console.log("vtm", vtm);
        const vehiclecategory = await this.vehicleCategorieData.filter(
          (item: { id: any; }) => item.id === (vtm as any).categoryId
        );
        console.log("vehiclecategory", vehiclecategory);
        this.vehicleForm.controls['vehicleTypeMaster'].setValue(vtm.id);
        this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue(vehiclecategory[0]?.value);
        // this.vehicleForm.controls['makeId'].setValue(vtm.id);
      }
      else {
        console.log("inside else");

        this.vehicleForm.controls['makeListId'].setValue(null)
        this.vehicleForm.controls['modelListId'].setValue(null)
        if (vehicleTypeControl) {
          // Only proceed if vehicleTypeControl is not null
          vehicleTypeControl.setErrors({
            invalidVehicleType: true,
            message: 'Vehicle Type is not created In Master'
          });
        }

        // // Set custom error message
        // vehicleTypeControl.setErrors({
        //   invalidVehicleType: true
        // });

        // // Optionally, you can also add a custom error message in the form control's errors object
        // vehicleTypeControl?.setErrors({
        //   ...vehicleTypeControl.errors,
        //   message: 'Vehicle Type is not created In Master'
        // });
      }
    })

  }

  // formatDates(vtm: any) {
  //   if (vtm!['registrationDate']) {
  //     vtm!['registrationDate'] = vtm!['registrationDate'].toDate();
  //   }
  //   if (vtm!['registrationEndDate']) {
  //     vtm!['registrationEndDate'] = vtm!['registrationEndDate'].toDate();
  //   }
  //   if (vtm!['policyStartDate']) {
  //     vtm!['policyStartDate'] = vtm!['policyStartDate'].toDate();
  //   }
  //   if (vtm!['policyEndDate']) {
  //     vtm!['policyEndDate'] = vtm!['policyEndDate'].toDate();
  //   }
  //   if (vtm!['financeStartDate']) {
  //     vtm!['financeStartDate'] = vtm!['financeStartDate'].toDate();
  //   }
  //   if (vtm!['financeEndDate']) {
  //     vtm!['financeEndDate'] = vtm!['financeEndDate'].toDate();
  //   }
  //   if (vtm!['installmentDate']) {
  //     vtm!['installmentDate'] = vtm!['installmentDate'].toDate();
  //   }
  // }

  formatDates(cm: any) {
    const convertedData: any = { ...cm };
    console.log("cm", cm);

    // Convert Firestore Timestamps to Date objects

    if (convertedData?.registrationDate instanceof Timestamp) {
      convertedData.registrationDate = convertedData.registrationDate.toDate();
    }
    else {
      convertedData.registrationDate = new Date(convertedData?.registrationDate);
    }

    if (convertedData.registrationEndDate instanceof Timestamp) {
      convertedData.registrationEndDate = convertedData.registrationEndDate.toDate();
    }

    if (convertedData.policyStartDate instanceof Timestamp) {
      convertedData.policyStartDate = convertedData.policyStartDate.toDate();
    }

    if (convertedData.policyEndDate instanceof Timestamp) {
      convertedData.policyEndDate = convertedData.policyEndDate.toDate();
    }

    if (convertedData.financeStartDate instanceof Timestamp) {
      convertedData.financeStartDate = convertedData.financeStartDate.toDate();
    }

    if (convertedData.financeEndDate instanceof Timestamp) {
      convertedData.financeEndDate = convertedData.financeEndDate.toDate();
    }

    if (convertedData.installmentDate instanceof Timestamp) {
      convertedData.installmentDate = convertedData.installmentDate.toDate();
    }

    // Format Date objects to 'dd/mm/yyyy' format

    if (convertedData.registrationDate instanceof Date) {
      convertedData.registrationDate = this.formatDate(convertedData.registrationDate);
    }

    if (convertedData.registrationEndDate instanceof Date) {
      convertedData.registrationEndDate = this.formatDate(convertedData.registrationEndDate);
    }

    if (convertedData.policyStartDate instanceof Date) {
      convertedData.policyStartDate = this.formatDate(convertedData.policyStartDate);
    }

    if (convertedData.policyEndDate instanceof Date) {
      convertedData.policyEndDate = this.formatDate(convertedData.policyEndDate);
    }

    if (convertedData.financeStartDate instanceof Date) {
      convertedData.financeStartDate = this.formatDate(convertedData.financeStartDate);
    }

    if (convertedData.financeEndDate instanceof Date) {
      convertedData.financeEndDate = this.formatDate(convertedData.financeEndDate);
    }

    if (convertedData.installmentDate instanceof Date) {
      convertedData.installmentDate = this.formatDate(convertedData.installmentDate);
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

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.vehicleForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    // this.vehicleForm.controls['fuelType'].valueChanges.subscribe(value => {
    //   let fuelUnit = '';
    //   let avgUnit = '';
    //   switch (value) {
    //     case 'Petrol':
    //       fuelUnit = 'L';
    //       avgUnit = 'km/L';
    //       break;
    //     case 'Diesel':
    //       fuelUnit = 'L';
    //       avgUnit = 'km/L';
    //       break;
    //     case 'CNG':
    //       fuelUnit = 'Kg';
    //       avgUnit = 'km/kg';
    //       break;
    //     case 'Electric':
    //       fuelUnit = 'kWh';
    //       avgUnit = 'km/kWh';
    //       break;
    //     default:
    //       fuelUnit = 'L';
    //       avgUnit = 'km/L';
    //       break;
    //   }

    //   this.vehicleForm.controls['fuelCapacityUnit'].setValue(fuelUnit);
    //   this.vehicleForm.controls['avgUnit'].setValue(avgUnit);
    // });

  }

  // async submitVehicleForm() {
  //   let newactivityObjData = this.vehicleForm.value
  //   this.vehicleForm.removeControl('vehicleTypeMasterCategory');
  //   // this.showLoader = true;
  //   let locationValue = this.vehicleForm.controls['locationId'].value;
  //   console.log('Submit valid', this.findInvalidControls());
  //   console.log('Submit clicked', this.action);

  //   // this.formatDates(this.vehicleForm.value);
  //   // this.convertMomentToTimestamp(this.vehicleForm.value)

  //   let vehicleMakeValue = this.vehicleForm.controls['makeListId']?.value;
  //   let vehicleModelValue = this.vehicleForm.controls['modelListId']?.value;
  //   console.log("vehicleMakeValue", vehicleMakeValue);
  //   console.log("vehicleModelValue", vehicleModelValue);

  //   // Check each form control for Moment objects and update them as Date objects
  //   if (moment.isMoment(this.vehicleForm.controls['registrationDate'].value)) {
  //     this.vehicleForm.controls['registrationDate'].setValue(this.vehicleForm.controls['registrationDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['registrationEndDate'].value)) {
  //     this.vehicleForm.controls['registrationEndDate'].setValue(this.vehicleForm.controls['registrationEndDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['policyStartDate'].value)) {
  //     this.vehicleForm.controls['policyStartDate'].setValue(this.vehicleForm.controls['policyStartDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['policyEndDate'].value)) {
  //     this.vehicleForm.controls['policyEndDate'].setValue(this.vehicleForm.controls['policyEndDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['financeStartDate'].value)) {
  //     this.vehicleForm.controls['financeStartDate'].setValue(this.vehicleForm.controls['financeStartDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['financeEndDate'].value)) {
  //     this.vehicleForm.controls['financeEndDate'].setValue(this.vehicleForm.controls['financeEndDate'].value.toDate());
  //   }

  //   if (moment.isMoment(this.vehicleForm.controls['installmentDate'].value)) {
  //     this.vehicleForm.controls['installmentDate'].setValue(this.vehicleForm.controls['installmentDate'].value.toDate());
  //   }



  //   this.vehicleForm.controls['numberPlate'].setValue(this.vehicleForm.controls['numberPlate']?.value?.toUpperCase())


  //   if (this.action === 'create') {
  //     if (parseFloat(this.vehicleLimit.toString()) > (this.activeVehicleList.length)) {
  //       const noNoPlateExists = await this.validationService.checkDuplication(
  //         'vehicleMaster',
  //         'numberPlate',
  //         this.vehicleForm.controls['numberPlate']?.value
  //       )
  //       if (noNoPlateExists) {
  //         if (vehicleMakeValue) {
  //           // this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //           //   let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //           //   const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //           //   console.log("vehicleMakeValueId", vehicleMakeValueId);
  //           //   this.vehicleForm.controls['makeList'].setValue(vehicleMakeValueId); // Use setValue to update
  //           // });
  //           console.log("this.makeList", this.makeList);
  //           let vehicleMakeData = this.makeList.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //           const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //           console.log("vehicleMakeValueId", vehicleMakeValueId);
  //           this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update

  //         }

  //         if (vehicleModelValue) {
  //           // this.vtmService.vehicleModels$.subscribe((data: any) => {
  //           //   let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //           //   const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //           //   console.log("vehicleModeleValueId", vehicleModeleValueId);
  //           //   this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //           // });

  //           let vehicleModeleData = this.modelData.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //           const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //           console.log("vehicleModeleValueId", vehicleModeleValueId);
  //           this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //         }

  //         let filterLocationData = this.locationMaster.filter(item => item.locationName == locationValue)
  //         console.log("filterLocationData", filterLocationData);
  //         this.vehicleForm.controls['locationId'].setValue(filterLocationData[0]?.id)

  //         this.createVehicleForm();
  //       }
  //       // console.log("this.vehicleform.value",this.vehicleForm.value);
  //     }
  //     else {
  //       this.toasterService.showToasterWithAction('Active vehicle count Should not exceed vehicle limit in accounts that is ' + parseFloat(this.vehicleLimit.toString()), 'Ok');
  //     }

  //   } else if (this.action === 'edit') {

  //     const VehicleStatus = this.vehicleForm.controls['status'].value;
  //     let ActiveVehicleCount = this.activeVehicleList.length;
  //     if (this.VehiclePreviousStatus === "Active") {
  //       ActiveVehicleCount = this.activeVehicleList.length;
  //     }
  //     else {
  //       if (VehicleStatus === "Active") {
  //         ActiveVehicleCount = this.activeVehicleList.length + 1;
  //       }
  //     }

  //     if (parseFloat(this.vehicleLimit.toString()) >= ActiveVehicleCount) {

  //       if (newactivityObjData.numberPlate === this.currentactivityObjData.numberPlate) {

  //         if (vehicleMakeValue) {
  //           // this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //           //   let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //           //   const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //           //   console.log("vehicleMakeValueId", vehicleMakeValueId);
  //           //   this.vehicleForm.controls['makeList'].setValue(vehicleMakeValueId); // Use setValue to update
  //           // });
  //           console.log("this.makeList", this.makeList);
  //           let vehicleMakeData = this.makeList.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //           const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //           console.log("vehicleMakeValueId", vehicleMakeValueId);
  //           this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update

  //         }

  //         if (vehicleModelValue) {
  //           // this.vtmService.vehicleModels$.subscribe((data: any) => {
  //           //   let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //           //   const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //           //   console.log("vehicleModeleValueId", vehicleModeleValueId);
  //           //   this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //           // });

  //           let vehicleModeleData = this.modelData.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //           const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //           console.log("vehicleModeleValueId", vehicleModeleValueId);
  //           this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //         }

  //         let filterLocationData = this.locationMaster.filter(item => item.locationName == locationValue)
  //         console.log("filterLocationData", filterLocationData);
  //         this.vehicleForm.controls['locationId'].setValue(filterLocationData[0]?.id)


  //         this.updateVehicleForm(this.vehicleForm.value, newactivityObjData);
  //       } else {
  //         const noNoPlateExists = await this.validationService.checkDuplication(
  //           'vehicleMaster',
  //           'numberPlate',
  //           this.vehicleForm.controls['numberPlate']?.value
  //         )
  //         if (noNoPlateExists) {

  //           if (vehicleMakeValue) {
  //             // this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //             //   let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //             //   const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //             //   console.log("vehicleMakeValueId", vehicleMakeValueId);
  //             //   this.vehicleForm.controls['makeList'].setValue(vehicleMakeValueId); // Use setValue to update
  //             // });
  //             console.log("this.makeList", this.makeList);
  //             let vehicleMakeData = this.makeList.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //             const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //             console.log("vehicleMakeValueId", vehicleMakeValueId);
  //             this.vehicleForm.controls['makeListId'].setValue(vehicleMakeValueId); // Use setValue to update

  //           }

  //           if (vehicleModelValue) {
  //             // this.vtmService.vehicleModels$.subscribe((data: any) => {
  //             //   let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //             //   const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //             //   console.log("vehicleModeleValueId", vehicleModeleValueId);
  //             //   this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //             // });

  //             let vehicleModeleData = this.modelData.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //             const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //             console.log("vehicleModeleValueId", vehicleModeleValueId);
  //             this.vehicleForm.controls['modelListId'].setValue(vehicleModeleValueId); // Use setValue to update
  //           }

  //           let filterLocationData = this.locationMaster.filter(item => item.locationName == locationValue)
  //           console.log("filterLocationData", filterLocationData);
  //           this.vehicleForm.controls['locationId'].setValue(filterLocationData[0]?.id)


  //           this.updateVehicleForm(this.vehicleForm.value, newactivityObjData);
  //         }
  //       }

  //     }
  //     else {
  //       this.toasterService.showToasterWithAction('Active vehicle count Should not exceed vehicle limit in accounts that is ' + parseFloat(this.vehicleLimit.toString()), 'Ok');
  //     }
  //   }
  // }


  async uploadImageAndGetUrl(): Promise<string | null> {
    if (!this.selectedFile) return null;

    const storage = getStorage();
    const aid = localStorage.getItem('AID');
    const date = new Date();
    const timestamp = Date.now()

    const formattedDate = date
      .toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, " ");

    const filePath = `vehicleMasterImage/${aid}/_${formattedDate}_${timestamp}_${this.selectedFile.name}`;
    const storageRef = ref(storage, filePath);

    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, this.selectedFile);

      uploadTask.on(
        "state_changed",
        (snapshot: any) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log(`Upload is ${progress}% done for ${this.selectedFile.name}`);
        },
        (error: any) => {
          console.error(`Error while uploading ${this.selectedFile.name}:`, error);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            console.log(`File ${this.selectedFile.name} available at`, downloadURL);

            this.vehicleForm.patchValue({ vehicleImg: downloadURL });

            // 🔥 Optionally save immediately to Firestore
            // await this.firestore.collection('vehicleMaster').doc(aid).update({ vehicleImg: downloadURL });

            resolve(downloadURL);
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  }


  async submitVehicleForm() {
    let imageUrl = null;
    if (this?.selectedFile) {
      imageUrl = await this.uploadImageAndGetUrl(); // ⏳ waits here until done
      this.vehicleForm.patchValue({ vehicleImg: imageUrl });
    }

    // if (!this.vehicleForm.valid) {
    //   console.log("this.vehicleForm.value", this.vehicleForm.value);

    //   // Iterate over form controls to find invalid ones
    //   Object.keys(this.vehicleForm.controls).forEach(key => {
    //     const control = this.vehicleForm.get(key);
    //     if (control && control.invalid) {
    //       console.log('Invalid control:', key);
    //       console.log('Errors:', control.errors);
    //     }
    //   });

    //   return;
    // }
    const formValue = this.vehicleForm.value;
    const actionType = this.action;
    const vehicleLimit = parseFloat(this.vehicleLimit.toString());
    const activeVehicleCount = this.getActiveVehicleCount();

    // Utility to handle Moment date conversion
    // this.convertMomentDatesToJS();
    // this.convertMomentToDate()

    // Utility to convert numberPlate to uppercase
    this.convertNumberPlateToUppercase();

    const vehicleMakeValue = formValue['makeListId'];
    const vehicleModelValue = formValue['modelListId'];
    const locationValue = formValue['locationId'];

    // Create vehicle scenario
    if (actionType === 'create') {
      // if (activeVehicleCount < vehicleLimit) {
      // const isDuplicate = await this.validateNumberPlate();
      // if (isDuplicate) {
      this.populateFormDropdownValues(vehicleMakeValue, vehicleModelValue, locationValue);
      this.createVehicleForm();
      // }
      // } else {
      //   this.showVehicleLimitExceededMessage();
      // }
      return;
    }

    // Edit vehicle scenario
    if (actionType === 'edit') {
      const isStatusChangeAllowed = this.isStatusChangeValid(formValue['status']);
      // if (isStatusChangeAllowed && activeVehicleCount <= vehicleLimit) {
      // const isNumberPlateChanged = formValue['numberPlate'] !== this.currentactivityObjData.numberPlate;
      // const isDuplicate = isNumberPlateChanged ? await this.validateNumberPlate() : true;

      // if (isDuplicate) {
      this.populateFormDropdownValues(vehicleMakeValue, vehicleModelValue, locationValue);
      // this.updateVehicleForm(this.vehicleForm.value, formValue);
      this.convertMomentToDate(this.vehicleForm.value)
      this.convertMomentToDate(formValue)
      this.convertMomentToDate(this.vehicleForm.value,)
      console.log("this.vehicleForm.value", this.vehicleForm.value);
      this.vehicleService
        .updateVehicleMaster(this.data.id, <VehicleMaster>this.vehicleForm.value, formValue, this.currentactivityObjData)
        .then(success => {
          this.validationService.showLoader = false;
          if (success) {
            this.resetvehicleForm();
            this.dialogRef.close();
          }
        })
        .catch(() => {
          this.validationService.showLoader = false;
        });
      // // }
      // // } else {
      // //   this.showVehicleLimitExceededMessage();
      // // }
    }
  }

  /**
   * Helper method to convert Moment.js dates to JS Date objects.
   */
  convertMomentDatesToJS() {
    const dateFields = [
      'registrationDate',
      'registrationEndDate',
      'policyStartDate',
      'policyEndDate',
      'financeStartDate',
      'financeEndDate',
      'installmentDate',
    ];
    dateFields.forEach((field) => {
      if (moment.isMoment(this.vehicleForm.controls[field]?.value)) {
        this.vehicleForm.controls[field].setValue(this.vehicleForm.controls[field].value.toDate());
      }
    });
  }

  /**
   * Converts the numberPlate field to uppercase.
   */
  convertNumberPlateToUppercase() {
    const numberPlate = this.vehicleForm.controls['numberPlate']?.value;
    this.vehicleForm.controls['numberPlate'].setValue(numberPlate?.toUpperCase());
  }

  /**
   * Validates the numberPlate for duplication.
   */
  // async validateNumberPlate() {
  //   const numberPlateValue = this.vehicleForm.controls['numberPlate']?.value;
  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'vehicleMaster',
  //     'numberPlate',
  //     numberPlateValue
  //   );
  // }

  async validateForDuplication() {
    const numberPlateValue = this.vehicleForm.controls['numberPlate']?.value;
    if (numberPlateValue) {
      let query = [where('numberPlate', '==', numberPlateValue), where('status', '==', 'Delete')]
      await this.validationService.validateAndRecover(
        'vehicleMaster',
        query,
        'status',
        this.vehicleForm.controls['numberPlate'],
        VehicleFormComponent,
        this.data,
        this.dialogRef
      );

      if (this.data.action === 'create') {
        const queries = [where('numberPlate', '==', numberPlateValue)]
        await this.validationService.checkDuplicationOnCreate(
          'vehicleMaster',
          'numberPlate',
          this.vehicleForm.controls['numberPlate'],
          queries
        );;
      }
      if (this.data.action === 'edit') {
        const queries = [where('numberPlate', '==', numberPlateValue), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'vehicleMaster',
          'numberPlate',
          this.vehicleForm.controls['numberPlate'],
          queries
        );
      }
    }
  }


  // async validateNumberPlate() {
  //   const numberPlateValue = this.vehicleForm.controls['numberPlate']?.value;

  //   // Check for duplication with 'status'
  //   const checkForOverWriteVehicle = await this.validationService.checkDuplication(
  //     'vehicleMaster',
  //     'numberPlate',
  //     numberPlateValue,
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

  //       const dialogRef = this.dialog.open(VehicleFormComponent, dialogConfig);
  //       dialogRef.afterClosed().subscribe(result => {
  //         console.log(`VehicleMasterForm Dialog result: ${result}`);
  //       });
  //     } else {
  //       this.vehicleForm.controls['numberPlate'].setValue(null);
  //     }
  //   }

  //   // Second duplication check (different logic)
  //   return await this.validationService.checkDuplication(
  //     'vehicleMaster',
  //     'numberPlate',
  //     numberPlateValue
  //   );
  // }

  overWriteVehicleData(documentId: string, formValue: any) {
    this.vehicleService.deleteVehicleMasterrWithStatusFlag(documentId, formValue, 'overWriteVehicle');
    this.dialogRef.close();
  }

  /**
   * Populates dropdown values like vehicle make, model, and location.
   */
  populateFormDropdownValues(vehicleMakeValue: any, vehicleModelValue: any, locationValue: any) {
    if (vehicleMakeValue) {
      const makeData = this.makeList.find((item: { [x: string]: any; }) => item['value'] === vehicleMakeValue);
      this.vehicleForm.controls['makeListId'].setValue(makeData?.id);
    }

    if (vehicleModelValue) {
      const modelData = this.vehicleModel.find((item) => item['value'] === vehicleModelValue);
      this.vehicleForm.controls['modelListId'].setValue(modelData?.id);
    }

    const locationData = this.locationMaster.find((item) => item['locationName'] === locationValue);
    this.vehicleForm.controls['locationId'].setValue(locationData?.['id']);
  }

  /**
   * Calculates the active vehicle count based on the current status.
   */
  getActiveVehicleCount(): number {
    let count = this.activeVehicleList.length;
    if (this.VehiclePreviousStatus !== 'Active' && this.vehicleForm.controls['status'].value === 'Active') {
      count += 1;
    }
    return count;
  }

  /**
   * Checks if a status change is valid based on the previous status.
   */
  isStatusChangeValid(newStatus: string): boolean {
    if (this.VehiclePreviousStatus === 'Active' || newStatus === 'Active') {
      return true;
    }
    return false;
  }

  /**
   * Displays a toaster message when the vehicle limit is exceeded.
   */
  showVehicleLimitExceededMessage() {
    this.toasterService.showToasterWithAction(
      `Active vehicle count should not exceed the vehicle limit in accounts, which is ${this.vehicleLimit}.`,
      'Ok'
    );
  }




  findInvalidControls() {
    const invalid = [];
    const controls = this.vehicleForm.controls;
    for (const name in controls) {
      if (controls[name].invalid) {
        invalid.push(name);
      }
    }
    return invalid;
  }

  createVehicleForm() {
    this.convertMomentToDate(this.vehicleForm.value)
    this.vehicleService
      .createVehicleMaster(<VehicleMaster>this.vehicleForm.value)
      .then(success => {
        this.validationService.showLoader = false;
        if (success) {
          this.resetvehicleForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.validationService.showLoader = false;
      });
  }

  resetvehicleForm() {
    this.vehicleForm.reset();
  }

  close(status?: string) {
    if (this.hasChange) {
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
        console.log(`Dialog result: ${result}`);
        if (result) {
          this.dialogRef.close(status);
        }
      });
    } else {
      this.dialogRef.close(status);
    }
  }

  uploadImage(event: any, key: string) {
    console.log('event img', key);
    // let ctrl: AbstractControl;
    // let name;
    // switch (key) {
    //   case 'vehicleImg':
    //     ctrl = this.vehicleForm.controls['vehicleImg']
    //     name = 'signature'
    //     break;

    //   default:
    //     break;
    // }
    if (event.target.files && event.target.files[0]) {
      // const mimeType = files[0].type;
      // if (mimeType.match(/image\/*/) == null) {
      //     this.message = "Only images are supported.";
      //     return;
      // }

      const ctrl = this.vehicleForm.controls['vehicleImg'];
      const name = 'vehicleImg';
      const file: File = event.target.files[0];
      this.filesToUpload[name] = { name: name, file: file };
      const myReader: FileReader = new FileReader();

      myReader.readAsDataURL(file);

      myReader.onload = e => {
        // this.featuredImage = myReader.result;
        // console.log('Image', e);
        ctrl.setValue(myReader.result);
        // this.quizForm.controls.questions['controls'][this.questionIdx]['controls']['options']['controls'][i]['controls'].newImage.setValue(myReader.result);
        this.cdRef.detectChanges();
      };
    }
  }

  triggerFile(fileInput: HTMLElement) {
    // do something
    fileInput.click();
  }

  chosenYearHandler(normalizedYear: Moment, field: string) {
    let ctrl: AbstractControl;
    if (field == 'registrationDate') {
      ctrl = this.vehicleForm.controls['registrationDate'];
    } else if (field == 'registrationEndDate') {
      ctrl = this.vehicleForm.controls['registrationEndDate'];
    } else {
      return;
    }
    const ctrlValue = ctrl.value;
    ctrlValue.year(normalizedYear.year());
    ctrl.setValue(ctrlValue);
  }

  chosenMonthHandler(
    normalizedMonth: Moment,
    datepicker: MatDatepicker<Moment>,
    field: string
  ) {
    let ctrl: AbstractControl;
    if (field == 'registrationDate') {
      ctrl = this.vehicleForm.controls['registrationDate'];
    } else if (field == 'registrationEndDate') {
      ctrl = this.vehicleForm.controls['registrationEndDate'];
    } else {
      return;
    }
    const ctrlValue = ctrl.value;
    ctrlValue.month(normalizedMonth.month());
    ctrl.setValue(ctrlValue);
    datepicker.close();
  }

  // convertMomentToDate(obj: any) {
  //   for (const prop in obj) {
  //     if (Object.prototype.hasOwnProperty.call(obj, prop)) {
  //       if (obj[prop] instanceof moment) {
  //         obj[prop] = obj[prop].toDate();
  //       } else if (typeof obj[prop] === 'object') {
  //         this.convertMomentToDate(obj[prop]);
  //       }
  //     }
  //   }
  // }


  // convertMomentToDate(obj: any) {
  //   for (const prop in obj) {
  //     if (Object.prototype.hasOwnProperty.call(obj, prop)) {
  //       if (moment.isMoment(obj[prop])) {
  //         // Convert the Moment object to a Date object
  //         obj[prop] = obj[prop].toDate();
  //       } else if (typeof obj[prop] === 'object' && obj[prop] !== null) {
  //         // Recursively call the function if the property is an object
  //         this.convertMomentToDate(obj[prop]);
  //       }
  //     }
  //   }
  // }



  isMoment(value: any): value is moment.Moment {
    return value instanceof moment;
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


  convertMomentToTimestamp(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        // Check if the property is a Moment object and convert it to timestamp
        if (moment.isMoment(obj[prop])) {
          // Convert the Moment object to a timestamp (milliseconds since Unix epoch)
          obj[prop] = obj[prop].valueOf();  // This converts the Moment object to a timestamp (number)
        } else if (typeof obj[prop] === 'object' && obj[prop] !== null) {
          // If the property is an object (including nested objects), recursively convert
          this.convertMomentToTimestamp(obj[prop]);
        }
      }
    }
  }



  triggerFileUpload(type: string) {
    this.openUploadFileDialog('200ms', '100ms', type);
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    type: string = ''
  ): void {
    let vehicleMakeValue = this.vehicleForm.controls['makeListId']?.value ?? '';
    let vehicleModelValue = this.vehicleForm.controls['modelListId']?.value ?? '';
    let docName = type === 'insuranceFile'
      ? 'Insurance'
      : type === 'rcBook'
        ? 'Vehicle Registration'
        : 'Hypothication';

    console.log("docName", docName);
    const makeId = this.makeList?.find((item: { [x: string]: any; }) => item['value'] === vehicleMakeValue)?.id;
    const modelId = this.modelData?.find((item: any) => item['value'] === vehicleModelValue)?.id;
    const numberPlate = this.vehicleForm.value.numberPlate;
    // let documentId = this.allDocumentTitles?.find((item:any) => item?.title?.toLowerCase() === docName?.toLowerCase())?.id;
    // console.log("documentId", documentId);
    let date = type == 'rcBook' ? this.vehicleForm.get('registrationEndDate')?.value : type == 'insuranceFile' ? this.vehicleForm.get('policyEndDate')?.value : this.vehicleForm.get('financeEndDate')?.value;
    if (moment.isMoment(date)) {
      date = date.toDate();
    }
    if (typeof date === "string") {
      date = new Date(date)
    }
    if (!date) {
      this.toasterService.showToaster(`Please Fill ${docName} Details`);
    }
    console.log("date", date)
    let fileName = this.getFileName(type, numberPlate, date);
    console.log("fileName", fileName);
    console.log("this.vehicleForm.value.vehicleId", this.vehicleForm.value?.vehicleId);
    console.log("this.vehicleForm.value.docMasterId", this.vehicleForm.getRawValue()?.docMasterId);
    if (!makeId && !modelId && !numberPlate) {
      this.toasterService.showToaster("Please Select And Fill Vehicle Details");
      return;
    }
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        [type]: this.vehicleForm.value?.[type] ?? [],
      },
      data: {
        module: 'vehicle',
        page: 'vehicleForm',
        numberPlate: numberPlate,
        fileName: fileName,
        // makeListId: makeId,
        // modelListId: modelId,
        action: this.data.action,
        uploadedBy: this.loggedInUserId
      },
      tags: [
        'Vehicle Form',
        docName,
        numberPlate,
        new Date(),
      ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      this.vehicleForm.patchValue({
        [type]: result[type] ?? []
      });
    });
  }

  getFileName(docName: string, vehicleNumber: string, expiryDate: any): string {
    let fileName = docName == 'rcBook' ? 'Rc Book' : docName == 'hypothicationFile' ? 'Hypothication File' : 'Insurance File';
    let date = expiryDate instanceof Timestamp ? expiryDate.toDate() : expiryDate;
    const formattedDate = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return fileName + '_' + vehicleNumber + '_' + formattedDate;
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

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    let inputValue = inputElement.value;
    this.validationService.allowNumericWithTwoDecimal(inputElement, inputValue)
    // Remove all non-numeric characters except the decimal point
  }

  onlyNumericInputAllow(event: any): void {
    const inputElement = event.target;
    let inputValue = inputElement.value;
    this.validationService.allowNumericAllow(inputElement, inputValue)
    // Remove all non-numeric characters except the decimal point
  }


  removeWhiteSpaces(event: any): void {
    const inputElement = event.target;
    let inputValue = inputElement.value;
    this.validationService.allowNumbersAndCharacters(inputElement, inputValue)
    // Remove all non-numeric characters except the decimal point
  }


  getCropImage(event: any) {
    console.log("event", event);
    this.vehicleForm.patchValue({ vehicleImg: event });
  }


  getImageFile(event: any) {
    console.log("event", event);
    this.selectedFile = event.target.files[0] ?? null;
    console.log("this.selectedFile", this.selectedFile);
  }


  registrationDateLessThan() {
    const registrationDate = this.vehicleForm.controls['registrationDate'].value;
    if (registrationDate > this.today) {
      return true
    }
    else {
      return false
    }

  }

  registrationDateGreater(): boolean {
    const registrationDate = this.vehicleForm.controls['registrationDate'].value;
    const registrationEndDate = this.vehicleForm.controls['registrationEndDate'].value;

    if (registrationEndDate <= registrationDate) {
      return true
    }
    else {
      return false
    }
  }


  async onOptionSelected(event: any, controlName: string) {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);

    if (controlName === 'make') {
      this.vehicleForm.controls['modelListId'].setValue(null)
      // this.vtmService.vehicleTypeMaster$.subscribe(data => {
      //   console.log("filterOptions",data);
      //   this.makeList = this.filterOptions(data, tempValue, 'make');
      //   // console.log("filter citycontrol1",this.options);
      // });
      console.log("inside make", this.makeList);

      // this.vtmService.vehicleTypeMaster$.subscribe((data) => {
      //   let entry = data.find((item) => item['makeId'] === tempValue)
      //   // console.log("entry", entry);
      //   this.vehicleTypeMaster = entry
      // })
      this.vtmService.vehicleMakes$.subscribe(async data => {
        console.log("data", data);
        let filterMakeListData = await data.filter((item: any) => item.id === tempValue)

        console.log("filterMakeListData", filterMakeListData);
        this.vehicleForm.controls['makeListId'].setValue(filterMakeListData[0]?.['value'])
      })



      // await this.vtmService.vehicleModels(tempValue)

      // this.modelData = data;
      console.log("vehicleModel", this.vehicleModel);
      let filterModelsData = this.vtmData.filter(item => item.makeId === tempValue && item.status == "Active");
      console.log("filterModelsData", filterModelsData);

      this.modelData = this.vehicleModel.filter(vehicle =>
        filterModelsData.some(model => vehicle.id === model.modelId)
      );
      this.copyModels = [...this.modelData];





      //     this.modelData = this.vehicleTypeMaster?.filter((item:any) => item.makeId === tempValue);
      // this.copyModels = this.modelData;
      // this.vtmService.vehicleModels$.subscribe(data => {
      //   })
      // this.selectedMake(tempValue)
    }

    if (controlName === 'model') {
      this.vehicleForm.controls['vehicleTypeMasterCategory'].setValue(null)
      console.log("this.modelData", this.modelData);
      this.selectedModelToVehicleTypeMasterCategory(tempValue)
      // let data = this.modelData.filter(item => item.id === tempValue)
      let data = this.vehicleModel.filter(item => item.id === tempValue)
      console.log("modelData", data);
      this.vehicleForm.controls['modelListId'].setValue(data[0]?.value)
    }

    if (controlName === 'vehicleLocation') {
      let filterLocationData = this.locationMaster.filter(item => item['id'] == tempValue)
      console.log("filterLocationData", filterLocationData);
      this.vehicleForm.controls['locationId'].patchValue(filterLocationData[0]?.['locationName'])
    }
  }

  // (input)="onInput($event, 'make')"

  // onInput(event:any, controlName: string)
  // {
  //   const value = event.target.value;
  //   console.log("event",value);

  //   if(controlName === 'make')
  //     {
  //       this.vtmService.vehicleTypeMaster$.subscribe(data => {
  //         this.makeList = this.filterOptions(data, value, 'make');
  //         console.log("['make'].value",this.vehicleForm.controls['make'].value);
  //         if(!this.vehicleForm.controls['make'].value)
  //         {
  //           this.modelsList = [];
  //         }
  //         console.log("filter makeList",this.makeList);
  //       });
  //     }

  //   if(controlName === 'model')
  //     {
  //         this.modelsList = this.filterOptions(this.modelsList, value, 'model');
  //         console.log("filter this.modelsList",this.modelsList);
  //     }

  // }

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


}

