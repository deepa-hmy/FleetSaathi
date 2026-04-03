import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreEntryService } from '../tyre-entry.service';
import { DocumentData, Timestamp, where, documentId } from '@angular/fire/firestore';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import {
  Observable,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
} from 'rxjs';
import { MatSelectChange } from '@angular/material/select';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { CopyTyreDataComponent } from '../../copy-tyre-data/copy-tyre-data.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { preventDefault } from '@fullcalendar/core/internal';
import { COMMA, E, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';
import { TyreAxleConfigurationComponent } from '../../tyre-mount-unmount/tyre-axle-configuration/tyre-axle-configuration.component';
import { TyreMountUnmount, vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreMountUnmountService } from '../../tyre-mount-unmount/tyre-mount-unmount.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { MatTableDataSource } from '@angular/material/table';
import { cloneDeep } from 'lodash';
import { MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS } from '@angular/material-moment-adapter';
import { MY_FORMATS } from 'src/app/modules/vehicle-register/vehicle-form/vehicle-form.component';
import * as moment from 'moment';
import { doc } from 'prettier';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { BackendService } from 'src/app/shared/services/backend.service';

@Component({
  selector: 'app-tyre-entry-form',
  templateUrl: './tyre-entry-form.component.html',
  styleUrls: ['./tyre-entry-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TyreEntryFormComponent {
  allModal: any;
  previousItem: any[];
  removeId(i: any) {
    this.tyreIds = this.tyreIds.filter((id: any) => id !== i)
  }
  resetFilters() {
    throw new Error('Method not implemented.');
  }
  action: string;
  showLoader = false;
  tyreEntryForm: FormGroup;
  editor: Editor;
  html: '';
  currentactivityObjData: any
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
  tyreIds: string[] = []
  radioOptions: string;
  isChecked: any = false;
  locationType = 'warehouse';
  purchaseTypes = [
    { value: 'new', viewValue: 'New' },
    { value: 'used', viewValue: 'Used' },
    { value: 'retreaded', viewValue: 'Retreaded' },
  ];


  mountingType = 'mount';
  axleConfig: vehicleAxleConfiguration[];
  draggedItem!: any;
  unmountSuccess = false;
  selectedVehicleData: any;
  doEditTimeConfig = true;
  sparesTyreCount: number = 0;
  AxleTyresPosition: any
  // filteredBrands: any[] = [
  //   { value: 'apolloTyres', viewValue: 'Apollo Tyres' },
  //   { value: 'balkrishnaIndustries', viewValue: 'Balkrishna Industries' },
  //   { value: 'birlaTyres', viewValue: 'Birla Tyres' },
  //   { value: 'bridgestoneTuranzaAR20', viewValue: 'Bridgestone Turanza AR20' },
  //   { value: 'bridgestone', viewValue: 'Bridgestone' },
  //   { value: 'ceat', viewValue: 'CEAT' },
  //   { value: 'continental', viewValue: 'Continental' },
  //   { value: 'dunlop', viewValue: 'Dunlop' },
  //   { value: 'falken', viewValue: 'Falken' },
  //   { value: 'goodyear', viewValue: 'Goodyear' },
  //   { value: 'hankook', viewValue: 'Hankook' },
  //   { value: 'JKtyres', viewValue: 'J k tyres' },
  //   { value: 'JKULTIMAXP', viewValue: 'JK ULTIMA XP' },
  //   { value: 'maxxis', viewValue: 'Maxxis' },
  //   { value: 'metroTyres', viewValue: 'MetroTyres' },
  //   { value: 'metzeler', viewValue: 'Metzeler' },
  //   { value: 'michelin', viewValue: 'Michelin' },
  //   { value: 'MRF', viewValue: 'MRF' },
  //   { value: 'pirelli', viewValue: 'Pirelli' },
  //   { value: 'ralcoTyres', viewValue: 'Ralco tyres' },
  //   { value: 'TVSTyres', viewValue: 'TVS Tyres' },
  //   { value: 'yokohama', viewValue: 'Yokohama' },
  // ];

  tyreSizeData: TyreSize[];
  locationMaster: LocationMaster[];
  vendorMaster: VendorMaster[];
  vehicleMaster: VehicleMaster[];
  model: TyreEntry[];
  selectedVehicleId: any;
  mountTyreAxlePosition: any = [];
  tyreMountEntry: any;
  axleConfiguration: any = [];

  today = new Date();
  fiftyYearsAgo = new Date();
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('autoInput4') autoInput4: ElementRef;
  @ViewChild('autoInput5') autoInput5: ElementRef;
  @ViewChild('autoInput6') autoInput6: ElementRef;
  @ViewChild('autoInput7') autoInput7: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;

  allTyreBrands: any = []
  tyreBrands: any = [];
  tyreModals: any = [];
  locationData: any[];
  filteredSuppliers: any[];
  filteredLocations: Observable<any[]>;
  filteredSize: Observable<TyreSize[]>;
  filteredModel: TyreEntry[];
  copyTyreModals: any;
  brandIdControl: FormControl;
  modelIdControl: FormControl;
  tyreBrandId: string = '';
  entryType: string = 'single';
  addOnBlur = true;
  isLoading = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  tyreIdsForBulk: any[] = [];
  copyData: any[] = [];
  tyreEntryData: any[] = [];


  tyreMountUnmountData: any[] = []
  UnmountTyreData: any[] = [];
  selectedItem: any = [];


  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreEntryFormComponent>,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private cdRef: ChangeDetectorRef,
    private tyreEntryService: TyreEntryService,
    public validationService: ValidationService,
    private backendService: BackendService,
    private tyreMountUnmountservice: TyreMountUnmountService,
    public vtmService: VehicleTypeMasterService,
    private odometerService: OdometerService,
  ) {
    this.action = data?.action || 'create';
    this.hasChange = false;
    console.log("this.data", data);
    this.fiftyYearsAgo.setFullYear(this.today.getFullYear() - 50);

    //Create form based on VehicleTypeMaster interface
    this.tyreEntryForm = this.fb.group({
      tyreId: [null, Validators.compose([Validators.required, this.customValidator.bind(this)]),],
      tyreImg: [null],
      brandId: [null, Validators.compose([Validators.required])],
      modelId: [null, Validators.compose([Validators.required])],
      size: [null, Validators.compose([Validators.required])],
      locationType: ['warehouse', Validators.compose([Validators.required])],
      status: [null],
      tyreStatus: ['Active'],
      tyreLocation: [null, Validators.compose([Validators.required])],
      purchaseDate: [new Date()],
      supplier: [null, Validators.compose([Validators.required])],
      purchaseType: [null],
      cost: [null],
      purchaseMileage: [null],
      isRemouldable: [false],
      estimatedLife: [null],
      treadWarning: [null, [Validators.max(20), Validators.min(0)]],
      treadDepth: [null],
      inflationPressure: [null],
      notes: [null],
      projectedLife: [null, Validators.compose([Validators.required])],
      warrantyPeriod: [0],
      warrantyPeriodType: [null],
      warrantyKm: [null],
      receipt: [[], Validators.compose([])],
      warrantyPhoto: [[], Validators.compose([])],
      otherPhoto: [[], Validators.compose([])],
      entryType: ['single', Validators.compose([Validators.required])],
      axleTyresPosition: [[],],
      isRFIDAssign: [false],
    }, { validator: this.compareValues('estimatedLife', 'treadWarning') });

    this.entryType = 'single';
    this.brandIdControl = this.tyreEntryForm.controls['brandId'] as FormControl;
    this.modelIdControl = this.tyreEntryForm.controls['modelId'] as FormControl;

    this.tyreEntryService.getAllTyreEntry().subscribe(data => {
      console.log("data", data);
      this.tyreEntryData = data as TyreEntry[];
       this.tyreEntryForm.get('tyreId')?.updateValueAndValidity({ emitEvent: false });

    });

    this.vtmService.axleConfigurations$.subscribe((data: any) => {
      this.tyreMountUnmountservice.configuredAxleConfig = data;
      console.log(`axleConfiguration :`, this.tyreMountUnmountservice.configuredAxleConfig);
    });

    this.tyreEntryService.getAllTyreEntry().subscribe(data => {
      this.tyreMountUnmountservice.tyreEntry = data as TyreEntry[];
    });

    this.tyreEntryService.getTyreBrands().subscribe(data => {
      this.tyreMountUnmountservice.tyreBrands = data;
    });


    // this.tyreMountUnmountservice.getAllVehicleAxleConfiguartion().subscribe((data => {
    //   this.allAxleData = data;
    // }))



    // this.tyreSizeService.getAllTyreSize('').subscribe((data: any) => {
    //   this.tyreMountUnmountservice.tyreSizeDataList = data as TyreSize[];
    // });

  }

  compareValues(controlName1: string, controlName2: string) {
    return (formGroup: FormGroup) => {
      const control1 = formGroup.get(controlName1);
      const control2 = formGroup.get(controlName2);

      if (control2?.value > control1?.value) {
        control2?.setErrors({ 'valueComparison': true });
      } else {
        control2?.setErrors(null);
      }
    };
  }

  // onTyreIdChange(event:any){
  //   const tyreId = (event.value || '').trim();
  // let istyreIDExist= this.tyreEntryData?.find(tyre=>tyre.tyreId===tyreId)??[];
  // if(istyreIDExist.length>0){

  // }
  // }

  customValidator(control: FormControl): { [key: string]: boolean } | null {
     if (!this.tyreEntryData || this.tyreEntryData.length === 0) {
    return null; // skip validation until data loads
  }
    if (control.value?.trim() != undefined) {
      if (this.action === 'create') {
        // console.log(control.value);
        const tyreID = control.value?.trim();
        let istyreIDExist = this.tyreEntryData?.find(tyre => tyre.tyreId === tyreID.toUpperCase());
        istyreIDExist = istyreIDExist ? [istyreIDExist] : []
        if (istyreIDExist.length > 0) {
          return { invalidTyreId: true };
        }
      }
      else if (this.action === 'edit') {

        const tyreID = control.value?.trim();
        let currentTyreId = this.tyreEntryData?.find(tyre => tyre.id === this.data.id)?.tyreId ?? '';
        if (currentTyreId != tyreID) {
          let istyreIDExist = this.tyreEntryData?.find(tyre => tyre.tyreId === tyreID.toUpperCase());
          istyreIDExist = istyreIDExist ? [istyreIDExist] : []
          if (istyreIDExist.length > 0) {
            return { invalidTyreId: true };
          }
        }
      }
    }
    return null; // No errors
  }

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();

    // Split the input value by commas if there are multiple tyre IDs
    const tyreIds = value.split(',').map(tyre => tyre.trim().toUpperCase());


    tyreIds.forEach(tyreId => {
      // Check if the tyreId already exists in the tyreEntryData
      let isTyreIDExist = this.tyreEntryData?.find(tyre => tyre.tyreId === tyreId);
      isTyreIDExist = isTyreIDExist ? [isTyreIDExist] : [];

      if (isTyreIDExist.length > 0) {

        if (this.action === 'create') {
          this.tyreEntryForm.setErrors({ invalidTyreId: true });
        }
      } else {

        if (tyreId && !this.tyreIdsForBulk.includes(tyreId)) {
          this.tyreIdsForBulk.push(tyreId);
        }
      }
    });


    event.chipInput?.clear();

    // console.log(this.tyreIdsForBulk);
  }

  remove(tyreId: any): void {
    const index = this.tyreIdsForBulk.indexOf(tyreId);
    if (index >= 0) {
      this.tyreIdsForBulk.splice(index, 1);
    }
    console.log(this.tyreIdsForBulk);
  }

  edit(tyreId: any, event: any) {
    const value = event.value.trim();
    if (!value) {
      this.remove(tyreId);
      return;
    }
    let istyreIDExist = this.tyreEntryData?.find(tyre => tyre.tyreId === value.toUpperCase());
    istyreIDExist = istyreIDExist ? [istyreIDExist] : []
    if (istyreIDExist.length > 0) {
      if (this.action === 'create') {
        this.tyreEntryForm.setErrors({ invalidTyreId: true });
      }
    }
    else {
      const index = this.tyreIdsForBulk.indexOf(tyreId);
      if (index >= 0) {
        this.tyreIdsForBulk[index] = value.toUpperCase();
      }
    }
    console.log(this.tyreIdsForBulk);
  }

  ngOnInit(): void {
    // if (this.data?.action !== 'create') {
    //   this.validationService.showLoader = true;
    // }

    //this.copyData = [...this.data];
    //this.tyreIdsForBulk = [...this.copyData];
    this.cdRef.detectChanges();
    this.cdRef.markForCheck();
    this.isLoading = false;
    console.log('get data in model oninit', this.tyreIdsForBulk, this.isLoading);

    if (this.tyreEntryForm) {
      const brandIdControl = this.tyreEntryForm.get('brandId');
      const modelControl = this.tyreEntryForm.get('model');
      const tyreLocationControl = this.tyreEntryForm.get('tyreLocation');

      if (brandIdControl) {
        brandIdControl.valueChanges.subscribe(value => {
          this.tyreEntryService.tyreBrands$.subscribe(data => {
            this.tyreBrands = this.filterOptions(data, value, 'brandId');
          });
        });
      }

      if (modelControl) {
        modelControl.valueChanges.subscribe(value => {
          this.tyreEntryService.tyreModals$.subscribe(data => {
            this.tyreModals = this.filterOptions(data, value, 'model');
            console.log("this.tyreModels", data);

          });
        });
      }

      // if (tyreLocationControl) {
      //   tyreLocationControl.valueChanges.subscribe(value => {
      //     this.filteredLocations.subscribe((data: any) => {
      //       console.log("filteredLocations",data);
      //       const filteredData = this.filterOptions(data, value, 'tyreLocation');
      //       console.log("filteredDAta",filteredData);            
      //       this.filteredLocations = of(filteredData); // Convert the array back to an observable
      //       console.log("this.filteredLocations of",this.filteredLocations);

      //     });
      //   });
      // }


    }

    this.editor = new Editor();
    if (this.data.action === 'edit') {
      setTimeout(() => {
        this.currentactivityObjData = this.tyreEntryForm.value
      }, 500);
      // this.action = 'edit';
      this.tyreEntryService.getTyreEntry(this.data.id).then((tyreEntry: DocumentData | null) => {
        if (!tyreEntry) {
          this.toasterService.error('Vehicle Type Master not found');
        }
        console.log("tyreEntry", tyreEntry);
        this.UnmountTyreData = tyreEntry?.['axleTyresPosition'] ?? [];

        this.formatDates(tyreEntry);
        this.locationType = tyreEntry!['locationType'];
        this.filterLocationWarehouse(tyreEntry!['tyreLocation']);
        let tyreLocation;
        if (this.locationType == 'warehouse') {
          tyreLocation = this.data.locationMaster?.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.locationName || tyreEntry!['tyreLocation'];
          this.tyreEntryForm.get('axleTyresPosition')?.clearValidators();
        } else {
          tyreLocation = this.data.vehicleMaster?.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.numberPlate;
        }
        const size = this.tyreSizeData?.find((x: any) => x.id == tyreEntry!['size'])?.sizeCode as string;
        const supplier = this.data.vendorMaster?.find((x: any) => x.id == tyreEntry!['supplier'])?.vendorName as string;
        // const model = this.tyreSizeData.find((x: any) => x.id == tyreEntry!['mode'])?.sizeCode as string;
        // this.tyreEntryForm.patchValue(tyreEntry as any);
        // this.tyreEntryForm.patchValue({ tyreLocation: tyreLocation });
        // this.tyreEntryForm.patchValue({ supplier: supplier });
        // this.tyreEntryForm.patchValue({ size: size });
        // this.tyreEntryForm.patchValue({ axleTyresPosition: tyreEntry?.['axleTyresPosition'] ?? [] });
        this.tyreEntryForm.patchValue({
          ...tyreEntry,
          tyreLocation: tyreLocation,
          supplier: supplier,
          size: size,
          axleTyresPosition: tyreEntry?.['axleTyresPosition'] ?? []
        });
        let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
        let modelValue = this.tyreEntryForm.controls['modelId'].value || tyreEntry!['model'];


        if (brandIdValue) {
          console.log("brandIdId", brandIdValue);
          this.tyreEntryService.tyreBrands$.subscribe(data => {
            let tyreBrands = data?.filter((item: any) => item['id'] === brandIdValue);
            const brandIdId = tyreBrands[0]?.['value'];
            this.tyreEntryForm.controls['brandId'].setValue(brandIdId, { emitEvent: false }); // Use setValue to update
          })
        }
        if (modelValue) {
          console.log("modelId", modelValue);
          this.tyreEntryService.tyreModals$.subscribe(data => {
            let modelData = data?.filter((item: any) => item['id'] === modelValue);
            this.tyreModals = modelData;
            const modelId = modelData[0]?.['value'];
            this.tyreEntryForm.controls['modelId'].setValue(modelId, { emitEvent: false }); // Use setValue to update
          })
        }
        this.hasChange = false;
        this.validationService.showLoader = false;
      });
    } else if (this.data.action === 'view') {
      // this.action = 'view';
      this.tyreEntryService
        .getTyreEntry(this.data.id)
        .then((tyreEntry: DocumentData | null) => {
          if (!tyreEntry) {
            this.toasterService.error('Vehicle Type Master not found');
          }
          this.formatDates(tyreEntry);
          this.UnmountTyreData = tyreEntry?.['axleTyresPosition'] ?? [];
          this.locationType = tyreEntry!['locationType'];
          this.filterLocationWarehouse(tyreEntry!['tyreLocation']);
          let tyreLocation;
          if (this.locationType == 'warehouse') {
            tyreLocation = this.data?.locationMaster?.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.locationName;
            this.tyreEntryForm.get('axleTyresPosition')?.clearValidators();
          } else {
            tyreLocation = this.data?.vehicleMaster?.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.numberPlate;
          }
          const size = this.data?.tyreSizeData?.find((x: any) => x.id == tyreEntry!['size'])?.sizeCode as string;
          const supplier = this.data.vendorMaster?.find((x: any) => x.id == tyreEntry!['supplier'])?.vendorName as string;

          // this.tyreEntryForm.patchValue(tyreEntry as any);
          // this.tyreEntryForm.patchValue({ tyreLocation: tyreLocation });
          // this.tyreEntryForm.patchValue({ supplier: supplier });
          // this.tyreEntryForm.patchValue({ size: size });
          this.tyreEntryForm.patchValue({
            ...tyreEntry,
            tyreLocation: tyreLocation,
            supplier: supplier,
            size: size
          });
          let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
          let modelValue = this.tyreEntryForm.controls['modelId'].value || tyreEntry!['model'];


          if (brandIdValue) {
            console.log("brandIdId", brandIdValue);
            this.tyreEntryService.tyreBrands$.subscribe(data => {
              let tyreBrands = data?.filter((item: any) => item['id'] === brandIdValue);
              const brandIdId = tyreBrands[0]?.['value'];
              this.tyreEntryForm.controls['brandId'].setValue(brandIdId, { emitEvent: false }); // Use setValue to update
            })
          }
          if (modelValue) {
            console.log("modelId", modelValue);
            this.tyreEntryService.tyreModals$.subscribe(data => {
              let modelData = data?.filter((item: any) => item['id'] === modelValue);
              this.tyreModals = modelData;
              const modelId = modelData[0]?.['value'];
              this.tyreEntryForm.controls['modelId'].setValue(modelId, { emitEvent: false }); // Use setValue to update
            })
          }
          this.tyreEntryForm.disable();
          setTimeout(() => {
  this.tyreEntryForm.markAsPristine();
  this.tyreEntryForm.markAsUntouched();
  this.tyreEntryForm.updateValueAndValidity();

  this.hasChange = false;
  this.validationService.showLoader = false;
});
        });
      // } else if (this.data.action === 'create') {
      //   this.tyreMountUnmountservice
      //     .getTyreMountUnmount(this.data.id)
      //     .then(async (tyreMountUnmount: DocumentData | null) => {
      //       if (!tyreMountUnmount) {
      //         this.toasterService.error('Tyre Mount/Unmount not found');
      //       }

      //       // await this.selectedModel(tyreMountUnmount!['vehicleId']);
      //       // this.setAxleConfig(tyreMountUnmount!['axleConfiguration']);
      //       // this.formatDates(tyreMountUnmount);
      //       // this.tyreMountUnmountForm.patchValue(tyreMountUnmount as any);
      //       // const vehicle = this.vehicleMaster.find(
      //       //   (x: any) => x.id == tyreMountUnmount!['vehicleId']
      //       // )?.numberPlate as string;
      //       // const selectedVehicle = this.vehicleMaster.find(
      //       //   (x: any) => x.id == tyreMountUnmount!['vehicleId']
      //       // );
      //       // this.selectedVehicle = selectedVehicle

      //       // this.tyreMountUnmountForm.patchValue({ vehicle: vehicle });
      //       // this.tyreMountUnmountForm.patchValue({ vehicleId: this.selectedVehicle.id });
      //       // this.locationMaster=this.data.locationMaster;          //add vehicle  
      //       // const newLocationData=[{ id:selectedVehicle?.id,
      //       //   locationName:selectedVehicle?.numberPlate}]
      //       // this.locationMaster=[...newLocationData,... this.locationMaster];
      //       // this.tyreMountUnmountForm.patchValue({ tyreLocationId: selectedVehicle?.id});
      //       // const tyre = this.tyreEntry.find(
      //       //   (x: any) => x.id == tyreMountUnmount!['tyreId']
      //       // )?.tyreId as string;
      //       // this.tyreMountUnmountForm.patchValue({ tyreId: tyre });
      //       // this.axleConfig = this.tyreMountUnmountForm.value.axleConfiguration;
      //       // this.draggedItem = this.axleConfig;
      //       // tyreMountUnmount!['axleConfiguration'].forEach((el: any) => {
      //       //   this.filterTyres(el.tyreId);
      //       // });
      //       // this.hasChange = false;
      //       this.mountingType = tyreMountUnmount?.['tyreStatus'];
      //       // this.checkLatestStatusForTyre();
      //       // this.currentTyreMountUnmountData =this.tyreMountUnmountForm.value;
      //       // const tyremountunmountData = this.tyreMountUnmountForm.value;
      //       // this.currentTyreMountUnmountData = this.createActivityLog(tyremountunmountData);
      //       // console.log(this.currentTyreMountUnmountData)
      //       // console.log(this.tyreMountUnmountForm.value);
      //     });
    }
    else {
      this.validationService.showLoader = false;
    }


    console.log("this.data.vendorMaster", this.data.vendorMaster);
    this.tyreSizeData = this.data.tyreSizeData;
    this.locationMaster = this.data.locationMaster;
    this.vendorMaster = this.data.vendorMaster;
    this.filteredSuppliers = this.vendorMaster
    this.vehicleMaster = this.data.vehicleMaster;

    this.filteredLocations = this.tyreEntryForm.controls['tyreLocation'].valueChanges.pipe(
      startWith(''),
      map(value => this.filterLocationWarehouse(value))
    );

    console.log("filteredLocations", this.filteredLocations);


    // this.filteredLocations.subscribe(res=>{
    //   this.locationData = res;
    //   console.log("locationData",this.locationData);      
    // })

    this.filteredSize = this.tyreEntryForm.controls['size'].valueChanges.pipe(
      startWith(''),
      map(value => this.filterTyreSize(value))
    );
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


  isMoment(value: any): value is moment.Moment {
    return value instanceof moment;
  }
  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
    // Clear or reset the AxleTyresPosition data
    this.tyreMountUnmountservice.clearAxleTyresPosition();
    console.log('Component destroyed and data cleared.');
  }

  ngAfterViewInit() {

    this.tyreEntryService.tyreBrands$.subscribe(res => {
      this.tyreBrands = res;
      this.allTyreBrands = res
      console.log("this.tyreBrands", res);
    })

    this.tyreEntryService.getModelsFromTyreEntry().subscribe((data: any) => {
      this.allModal = data
    })

    this.tyreEntryForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });

    if (this.data.action === 'create') {

      setTimeout(() => {
        this.firstInput?.nativeElement?.focus({ preventScroll: true });
      }, 200);
    }
  }

  formatDates(tyreSize: any) {
    if (tyreSize!['purchaseDate'] && tyreSize!['purchaseDate'] instanceof Timestamp) {
      tyreSize!['purchaseDate'] = tyreSize!['purchaseDate'].toDate();
    }
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    if (value === null && control !== 'model' && value === undefined && value === '') { return options };
    if (value === null && control === 'model') { return this.copyTyreModals };

    const filterValue = value?.toLowerCase();
    if (control === 'brandId' || control === 'model')
      return options?.filter(option =>
        option['value']?.toLowerCase()?.includes(filterValue)
      );
    else if (control === 'tyreLocation')
      return options?.filter(option =>
        option['locationName']?.toLowerCase()?.includes(filterValue)
      );
    else return [];
  }

  submittyreEntryForm() {
    let newactivityObjData = this.tyreEntryForm.value
    this.showLoader = true;
    let purchaseDate = this.tyreEntryForm.controls['purchaseDate'].value
    let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
    let modelValue = this.tyreEntryForm.controls['modelId'].value;

    if (this.locationType === "warehouse") {
      this.tyreEntryForm.controls['status'].setValue('InStock');
    } else {
      this.tyreEntryForm.controls['status'].setValue('Mounted');
    }

    this.tyreEntryForm.controls['tyreId'].setValue(this.tyreEntryForm.controls['tyreId'].value.toUpperCase().trim());

    // if (moment.isMoment(purchaseDate)) {
    //   this.tyreEntryForm.controls['purchaseDate'].setValue(purchaseDate.toDate())
    // }

    this.convertMomentToDate(this.tyreEntryForm.value)



    if (brandIdValue) {
      let tyreBrands = this.tyreBrands.filter((item: any) => item['value'] === brandIdValue);
      const brandIdId = tyreBrands[0]?.['id'];
      console.log("brandIdId", brandIdId);
      this.tyreEntryForm.controls['brandId'].setValue(brandIdId); // Use setValue to update
    }
    if (modelValue) {
      let modelData = this.tyreModals.filter((item: any) => item['value'] === modelValue);
      const modelId = modelData[0]?.['id'];
      console.log("modelId", modelId);
      this.tyreEntryForm.controls['modelId'].setValue(modelId); // Use setValue to update
    }


    // console.log("formData", this.tyreEntryForm.value);

    if (this.action === 'create') {
      this.createTyreEntryForm();
    } else if (this.action === 'edit') {
      this.updateTyreEntryForm(newactivityObjData);
    }
  }


  // submittyreEntryForm() {
  //   let newactivityObjData = this.tyreEntryForm.value;
  //   this.showLoader = true;

  //   // Create a new `payload` object from the form value
  //   const payload: TyreEntry = { ...this.tyreEntryForm.value };  // Clone the form data

  //   if (this.locationType == 'warehouse') {
  //     payload.tyreLocation = this.locationMaster.find((x: any) => x.locationName == payload.tyreLocation)?.id as string;
  //   } else {
  //     payload.tyreLocation = this.vehicleMaster.find((x: any) => x.numberPlate == payload.tyreLocation)?.id as string;
  //   }

  //   payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;

  //   let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
  //   let modelValue = this.tyreEntryForm.controls['modelId'].value;

  //   let tyreBrands = this.tyreBrands.filter((item: any) => item['value'] === brandIdValue);
  //   const brandIdId = tyreBrands[0]?.['id'];
  //   console.log("brandIdId", brandIdId);
  //   payload.brandId = brandIdId;

  //   let modelData = this.tyreModals.filter((item: any) => item['value'] === modelValue);
  //   const modelId = modelData[0]?.['id'];
  //   console.log("modelId", modelId);
  //   payload.modelId = modelId;

  //   if (this.action === 'create') {
  //     if (this.tyreIds.length > 0) {
  //       this.tyreIds.forEach((id) => {
  //         // Create a fresh copy of the payload object for each iteration
  //         const tyrePayload = { ...payload };  // Clone the payload for the current ID
  //         tyrePayload.tyreId = id.toUpperCase();  // Assign the specific tyre ID

  //         console.log('Creating tyre with ID:', tyrePayload.tyreId);  // Debugging line

  //         // Call the createTyreEntryForm method with the new cloned payload
  //         this.createTyreEntryForm(tyrePayload);  // Pass the cloned payload
  //       });
  //     } else {
  //       payload.tyreId = payload.tyreId.toUpperCase()
  //       this.createTyreEntryForm(payload);  // Pass the cloned payload
  //     }
  //   } else if (this.action === 'edit') {
  //     this.updateTyreEntryForm(newactivityObjData);
  //   }
  // }


  // submittyreEntryForm() {
  //   let newactivityObjData = this.tyreEntryForm.value
  //   this.showLoader = true;
  //   let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
  //   let modelValue = this.tyreEntryForm.controls['modelId'].value;
  //   this.tyreEntryForm.controls['tyreId'].setValue(this.tyreEntryForm.controls['tyreId'].value.toUpperCase());

  //   if (brandIdValue) {
  //     let tyreBrands = this.tyreBrands.filter((item: any) => item['value'] === brandIdValue);
  //     const brandIdId = tyreBrands[0]?.['id'];
  //     console.log("brandIdId", brandIdId);
  //     this.tyreEntryForm.controls['brandId'].setValue(brandIdId); // Use setValue to update
  //   }
  //   if (modelValue) {
  //     let modelData = this.tyreModals.filter((item: any) => item['value'] === modelValue);
  //     const modelId = modelData[0]?.['id'];
  //     console.log("modelId", modelId);
  //     this.tyreEntryForm.controls['modelId'].setValue(modelId); // Use setValue to update
  //   }
  //   if (this.action === 'create') {

  //     this.tyreIds.map((id) => {
  //       this.tyreEntryForm.value.tyreId = id.toUpperCase()
  //       this.createTyreEntryForm()
  //     }
  //     )


  //   } else if (this.action === 'edit') {
  //     this.updateTyreEntryForm(newactivityObjData);
  //   }
  // }

  onChange($event: any) {
    console.log($event);
    console.log('value changed');
  }


  isSelectedPosition(item: any): boolean {
    let tyreId = ''; let tyreIdCount = 0;
    if (this.entryType == 'single') {
      tyreId = this.tyreEntryForm.controls['tyreId']?.value;
      if (tyreId) {
        tyreIdCount = 1;
      }

    }
    else {
      tyreIdCount = this.tyreIdsForBulk.length;
    }
    //console.log(this.tyreIdsForBulk);
    if (this.selectedItem.length >= tyreIdCount) {
      return !this.selectedItem.some((selected: any) => selected.axle === item.axle && selected.position === item.position);
    }

    return false;
  }

  mountTyre(selectedItem: MatSelectChange) {
    console.log("selectedItem", selectedItem.value);
    this.selectedItem = selectedItem.value;
    this.draggedItem = this.draggedItem.filter((item: any) => {
      const isDeselected = !selectedItem.value.some((element: any) => {
        item.tyreId === element.tyreId
          && item.treadPosition === element.position && item.axle === element.axle
      })
      return !isDeselected || item.id;
    });

    //tyreMountUnmount axleConfiguration
    this.axleConfiguration = this.axleConfiguration.filter((item: any) => {
      const isDeselected = !selectedItem.value.some((element: any) => {
        item.tyreId === element.tyreId
          && item.treadPosition === element.position && item.axle === element.axle
      })
      return !isDeselected;
    });
    // this.selectedItem=  selectedItem.value; 
    //console.log('selected Position', selectedItem.value);
    selectedItem.value.forEach((element: any) => {
      let obj1 = {
        vehicleId: this.selectedVehicleId ?? '',
        tyreId: '',
        axle: element.axle ?? '',
        treadPosition: element.position ?? '',
        status: 'mount',
        locationId: 'treadPosition',
        unmountLocationType: '',
        unmountReason: '',
        currentTime: this.convertToUnixTimestamp(new Date())
      };
      // console.log(obj1);
      const isAlreadySelected = this.draggedItem.some((item: any) => item.tyreId === obj1.tyreId
        && item.treadPosition === obj1.treadPosition && item.axle === obj1.axle);
      if (!isAlreadySelected) {
        this.draggedItem.push(obj1);
        this.axleConfiguration.push(obj1)

      }




      this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);
      this.previousItem = [...selectedItem.value];

    });


  }

  convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
    const seconds = Math.floor(date.getTime() / 1000);
    const nanoseconds = date.getMilliseconds() * 1_000_000;
    return { seconds, nanoseconds };
  }

  async createTyreEntryForm() {
    console.log("this.tyreEntryForm.value", this.tyreEntryForm.value);
    console.log("axleTyresPosition", this.tyreEntryForm.value.axleTyresPosition);
    this.tyreEntryForm.removeControl('entryType');
    // this.tyreEntryForm.removeControl('axleTyresPosition');
    const payload: TyreEntry = this.tyreEntryForm.value;
    if (this.locationType == 'warehouse') {
      payload.tyreLocation = this.locationMaster.find((x: any) => x.locationName == payload.tyreLocation)?.id as string;
    } else {
      payload.tyreLocation = this.vehicleMaster.find((x: any) => x.numberPlate == payload.tyreLocation)?.id as string;

    }
    payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;
    payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;
    // console.log("payload,this.tyreIdsForBulk", payload, this.tyreIdsForBulk);
    console.log("payload", payload);
    console.log("this.tyreIdsForBulk", this.tyreIdsForBulk);

    try {
      this.convertMomentToDate(payload)
      const documentId = await this.tyreEntryService
        .createTyreEntry(<TyreEntry>payload, this.tyreIdsForBulk)
      // .then((documentId: any) => {
      this.showLoader = false;
      // console.log('tyreid', documentId);
      if (documentId) {
        if (typeof documentId === 'string') {
          if (this.axleConfiguration) {
            this.axleConfiguration.forEach((axleconfig: any) => {
              axleconfig.tyreId = documentId;
            })
          }
        }
        else {
          if (this.axleConfiguration) {
            documentId.forEach((id: any) => {
              this.axleConfiguration.forEach((axleconfig: any) => {
                axleconfig.tyreId = id;
              })

            })
          }
        }
        if (this.axleConfiguration && this.locationType != 'warehouse') {
          const tyreMountUnmountEntryObj: TyreMountUnmount = {
            axleConfiguration: this.axleConfiguration,
            tyreStatus: 'mount',
            mountUnmountDate: new Date(),
            notes: '',
            technician: '',
            mileage: 0,
            labourCost: 0,
            vehicleId: this.selectedVehicleId ?? '',
            tyreId: '',
            vehicle: this.selectedVehicleId ?? '',
            tyre: '',
            treadPosition: '',
            id: ''
          }
          // console.log(tyreMountUnmountEntryObj);
          await this.tyreMountUnmountservice.createTyreMountUnmount(tyreMountUnmountEntryObj)
          const promises = this.axleConfiguration.map(async (tyre: any) => {
            // for(const tyre of this.unmountdataSource?.data)
            // {
            const tyreHistory = {
              activity: {
                moduleName: 'Tyre',
                pageName: 'Tyre Mount UnMount',
                action: 'create',
                date: tyreMountUnmountEntryObj.mountUnmountDate ?? new Date(),
                AxlePosition: tyre['axle'] ?? null,
                treadPosition: tyre['treadPosition'] ?? null,
                deadAxleKMs: 0,
                driveAxleKMs: 0,
                timestamp: new Date(),
              },
              vehicleId: tyreMountUnmountEntryObj.vehicleId ?? null,
              tyreId: tyre.tyreId ?? null,
            };

            await this.odometerService.manageVehicleTyreRunning(tyreHistory, 'MountRecord');
          });
          await Promise.all(promises);
        }
        this.resettyreEntryForm();
        this.dialogRef.close();
      }

      console.log("payload", payload);

    }
    catch {
      this.showLoader = false;
    }
  }





  // createTyreEntryForm() {
  //   const payload: TyreEntry = this.tyreEntryForm.value;
  //   if (this.locationType == 'warehouse') {
  //     payload.tyreLocation = this.locationMaster.find((x: any) => x.locationName == payload.tyreLocation)?.id as string;
  //   } else {
  //     payload.tyreLocation = this.vehicleMaster.find((x: any) => x.numberPlate == payload.tyreLocation)?.id as string;
  //   }
  //   payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;

  //   //payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;
  //   this.tyreEntryService
  //     .createTyreEntry(<TyreEntry>payload)
  //     .then((success: any) => {
  //       this.showLoader = false;
  //       if (success) {
  //         this.resettyreEntryForm();
  //         this.dialogRef.close();
  //       }
  //     })
  //     .catch(() => {
  //       this.showLoader = false;
  //     });
  // }

  updateTyreEntryForm(newactivityObjData: any) {
    this.tyreEntryForm.removeControl('entryType');
    // this.showLoader = true;
    const payload: TyreEntry = this.tyreEntryForm.value;
    if (this.locationType == 'warehouse') {
      payload.tyreLocation = this.locationMaster.find((x: any) => x.locationName == payload.tyreLocation)?.id as string;
    } else {
      payload.tyreLocation = this.vehicleMaster.find((x: any) => x.numberPlate == payload.tyreLocation)?.id as string;
    }
    payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;

    payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;


    // if (moment.isMoment(payload.purchaseDate)) {
    //   // this.tyreEntryForm.controls['purchaseDate'].setValue(purchaseDate.toDate())
    //   payload.purchaseDate = payload.purchaseDate.toDate()
    // }
    this.convertMomentToDate(payload)
    this.convertMomentToDate(newactivityObjData)

    this.tyreEntryService
      .updateTyreEntry(this.data.id, <TyreEntry>payload, newactivityObjData, this.currentactivityObjData)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.resettyreEntryForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resettyreEntryForm() {
    this.tyreEntryForm.addControl('entryType', new FormControl);
    this.tyreEntryForm.reset();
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
    if (event.target.files && event.target.files[0]) {
      const ctrl = this.tyreEntryForm.controls['tyreImg'];
      const name = 'tyreImg';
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

  onRadioButtonChange(event: any) {
    console.log('onRadioButtonChange()');
    console.log('event.source=' + event.source.id);
    console.log('event.value=' + event.value);
  }

  changeLocation(event: any) {
    this.locationType = event.value;
    this.tyreEntryForm.patchValue({ locationType: event.value });
    this.tyreEntryForm.patchValue({ status: this.locationType == 'warehouse' ? 'InStock' : 'Mounted' });
    this.tyreEntryForm.controls['tyreLocation'].reset();
  }


  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
    else if (control === 'autoInput4') this.autoInput4.nativeElement.select();
    else if (control === 'autoInput5') this.autoInput5.nativeElement.select();
    else if (control === 'autoInput6') this.autoInput6.nativeElement.select();
    else if (control === 'autoInput7') this.autoInput7.nativeElement.select();
  }

  // filtereBrands(event: any) {
  //   const input = event.target.value.toLowerCase();
  //   // this.filteredBrands = event
  //   //   ? this.brands.filter(
  //   //     b => b.value.toLowerCase().indexOf(input.toLowerCase()) > -1
  //   //   )
  //   //   : this.brands;
  //   this.filteredBrands = event
  //     ? this.filteredBrands.filter(
  //       b => b.value.toLowerCase().indexOf(input.toLowerCase()) > -1
  //     )
  //     : this.filteredBrands;
  // }

  filtereSuppliers(event: any) {
    const filterValue = event.target.value.toLowerCase();
    console.log("filterValue", filterValue);
    this.filteredSuppliers = event ? this.vendorMaster.filter(option => option.vendorName.toLowerCase().includes(filterValue)) : this.vendorMaster;
  }

  private filterLocationWarehouse(value: string): any[] {
    console.log("value", value);
    const filterValue = value?.toLowerCase();
    console.log("locationType", this.locationType);
    console.log("locationMaster", this.locationMaster);
    console.log("vehicleMaster", this.vehicleMaster);
    if (this.locationType == 'warehouse') {
      // const obj: any = this.locationMaster.find((x: any) => x.id == filterValue);
      // return this.locationMaster.filter(option => option.locationName?.toLowerCase().includes(!!filterValue ? obj?.locationName : filterValue));
      return this.locationMaster?.filter(option => option.locationName?.toLowerCase().includes(filterValue) && option.status === 'Active');
    } else {
      // const obj: any = this.vehicleMaster.find((x: any) => x.id == filterValue);
      // return this.vehicleMaster.filter(option => option.numberPlate.toLowerCase().includes(!!filterValue ? obj?.numberPlate : filterValue));
      return this.vehicleMaster?.filter(option => option.numberPlate?.toLowerCase().includes(filterValue) && option.status === 'Active');

    }
  }

  private filterTyreSize(value: string): any[] {
    const filterValue = value?.toLowerCase();
    return this.tyreSizeData.filter(option => option?.sizeCode?.toLowerCase()?.includes(filterValue));
  }

  public filterTyreModel(event: any) {
    const filterValue = event.target.value?.toLowerCase();
    this.filteredModel = this.model?.filter(option => option?.modelId?.toLowerCase()?.includes(filterValue));
  }

  // openCopyDataModal(enterAnimationDuration: string, exitAnimationDuration: string){
  //   const dialogConfig = new MatDialogConfig()
  //   dialogConfig.width = '58vw';
  //   dialogConfig.height = '52vh';
  //   dialogConfig.maxWidth = '58vw';
  //   dialogConfig.maxHeight = '52vh';
  //   dialogConfig.enterAnimationDuration = enterAnimationDuration;
  //   dialogConfig.exitAnimationDuration = exitAnimationDuration;
  //   dialogConfig.disableClose = true;
  //   // dialogConfig.data = {
  //     // };
  //    const dialogRef =  this.dialog.open(CopyTyreDataComponent,dialogConfig)
  //    dialogRef.afterClosed().subscribe(result => {
  //      let stringFyData = JSON.stringify(result)
  //      let copyData = JSON.parse(stringFyData)
  //     //  let copyDataArray = [{copyData}][0];
  //     //  console.log("copyDataArray",copyDataArray);
  //     // console.log("size",copyDataArray);
  //     this.tyreEntryForm.controls['tyreId']?.setValue(copyData?.tyreId)
  //     this.tyreEntryForm.controls['brandId']?.setValue(copyData.brandId)
  //     this.tyreEntryForm.controls['model']?.setValue(copyData?.model)
  //     this.tyreEntryForm.controls['size']?.setValue(copyData?.size)

  //     this.tyreEntryService.getTyreEntry(this.data.id).then((tyreEntry: DocumentData | null) => {
  //       if (!tyreEntry) {
  //         this.toasterService.error('Vehicle Type Master not found');
  //       }
  //       this.formatDates(tyreEntry);
  //       this.locationType = tyreEntry!['locationType'];
  //       this.filterLocationWarehouse(tyreEntry!['tyreLocation']);
  //       let tyreLocation;
  //       if (this.locationType == 'warehouse') {
  //         tyreLocation = this.locationMaster.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.locationName;
  //       } else {
  //         tyreLocation = this.vehicleMaster.find((x: any) => x.id == tyreEntry!['tyreLocation'])?.numberPlate;
  //       }
  //       const size = this.tyreSizeData.find((x: any) => x.id == tyreEntry!['size'])?.sizeCode as string;
  //       this.tyreEntryForm.patchValue(tyreEntry as any);
  //       this.tyreEntryForm.patchValue({ tyreLocation: tyreLocation });
  //       this.tyreEntryForm.patchValue({ size: size });
  //       this.hasChange = false;
  //     }),
  // }

  //   });

  // }

  openCopyDataModal(enterAnimationDuration: string, exitAnimationDuration: string) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '58vw';
    dialogConfig.height = '52vh';
    dialogConfig.maxWidth = '58vw';
    dialogConfig.maxHeight = '52vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;

    // Open the dialog
    const dialogRef = this.dialog.open(CopyTyreDataComponent, dialogConfig);

    // Handle dialog result
    dialogRef.afterClosed().subscribe(result => {
      // console.log("copyData", result);

      // this.tyreEntryForm.reset()
      if (result) {
        // Parse the result if needed
        let stringFyData = JSON.stringify(result)
        let copyData = JSON.parse(stringFyData)
        // let brandIdValue = this.tyreEntryForm.controls['brandId'].value;
        // let modelValue = this.tyreEntryForm.controls['modelId'].value

        console.log("copyData", copyData);
        this.locationType = copyData.locationType
        // Update form controls
        // this.tyreEntryForm.controls['brandId']?.setValue(copyData.brandId);
        // this.tyreEntryForm.controls['model']?.setValue(copyData.model);

        const size = this.tyreSizeData.find((x: any) => x.id == copyData!['size'])?.sizeCode as string;
        this.tyreEntryForm.patchValue(copyData);
        this.tyreEntryForm.controls['tyreId']?.setValue(null);
        this.tyreEntryForm.patchValue({ size: size });
        const brand = this.tyreBrands?.find((item: any) => item.id === copyData?.brandId)
        this.tyreEntryForm.controls['brandId'].setValue(brand?.value);
        console.log("brand", brand);


        const model = this.allModal?.find((item: any) => item.id === copyData?.modelId)
        this.tyreEntryForm.controls['modelId'].setValue(model?.value);

        console.log("model", model);
        console.log("tyreModals", this.allModal);

        // this.tyreEntryForm.patchValue({ modelId: model.value });

        if (copyData.locationType == 'warehouse') {
          const obj: any = this.locationMaster.find((x: any) => x.id == copyData?.tyreLocation);
          this.tyreEntryForm.controls['tyreLocation']?.setValue(obj?.locationName);
        } else {
          const obj: any = this.vehicleMaster.find((x: any) => x.id == copyData?.tyreLocation);
          this.tyreEntryForm.controls['tyreLocation']?.setValue(obj?.numberPlate);

        }





        // if (brandIdValue) {
        // console.log("brandIdId", brandIdValue);
        // this.tyreEntryService.tyreBrands$.subscribe(data => {
        //   let tyreBrands = data?.filter((item: any) => item['id'] === copyData.brandId);
        //   const brandIdId = tyreBrands[0]?.['value'];
        //   this.tyreEntryForm.controls['brandId'].setValue(brandIdId); // Use setValue to update
        // })
        // }
        // if (modelValue) {
        // console.log("modelId", modelValue);
        // this.tyreEntryService.tyreModals$.subscribe(data => {
        //   let modelData = data.filter((item: any) => item['id'] === copyData.modelId);
        //   this.tyreModals = modelData;
        //   const modelId = modelData[0]?.['value'];
        //   this.tyreEntryForm.controls['modelId'].setValue(modelId); // Use setValue to update
        // })
        // }
        // Fetch and process tyre entry data
        this.tyreEntryService.getTyreEntry(copyData.id).then((tyreEntry: DocumentData | null) => {
          if (!tyreEntry) {
            this.toasterService.error('Vehicle Type Master not found');
            return;
          }
          // Find size code
          const size = this.tyreSizeData.find((x: any) => x.id == tyreEntry!['size'])?.sizeCode as string;
          console.log("size", size);
          this.tyreEntryForm.patchValue({ size: size });
          this.hasChange = false;
        }).catch(error => {
          this.toasterService.error('Error fetching tyre entry data');
        });
      }
    });
  }


  // addToArray() {
  //   this.tyreIds.push(this.tyreEntryForm.value.tyreId)
  //   // this.tyreEntryForm.controls['tyreId'].setValue(null)
  //   // console.log("im working", this.tyreIds);

  // }

  addToArray() {
    const tyreId = this.tyreEntryForm.value.tyreId;

    if (this.tyreIds.includes(tyreId)) {
      this.toasterService.error('Tyre Addition Failed: Duplicate Tyre');
    } else {
      this.tyreIds.push(tyreId);
    }
  }
  onOptionSelected(
    event: any,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);

    if (controlName === 'supplier') {
      const supplier = this.vendorMaster.find((x: any) => x.id == tempValue)?.vendorName;
      this.tyreEntryForm.patchValue({ supplier: supplier });
    } else if (controlName === 'tyreLocation') {
      let obj;
      if (this.locationType == 'warehouse') {
        obj = this.locationMaster.find((x: any) => x.id == tempValue)?.locationName;
        this.tyreEntryForm.get('axleTyresPosition')?.clearValidators();
      } else {
        obj = this.vehicleMaster.find((x: any) => x.id == tempValue)?.numberPlate;
        // this.getVehicleAxleConfiguration(tempValue)
        this.selectedVehicleId = tempValue;
        this.selectedModel(tempValue)
        this.selectedItem = [];
        this.axleConfiguration = [];

      }
      this.tyreEntryForm.patchValue({ tyreLocation: obj });
    } else if (controlName === 'size') {
      const size = this.tyreSizeData.find((x: any) => x.id == tempValue)?.sizeCode;
      this.tyreEntryForm.patchValue({ size: size });
    }

  }

  async getVehicleAxleConfiguration(vehicleId: string) {
    console.log("getVehicleAxleConfiguration", vehicleId)
    await this.tyreMountUnmountservice
      .getVehicleAxleConfiguration(vehicleId)
      .subscribe(data => {
        this.axleConfig = data as vehicleAxleConfiguration[];
        this.draggedItem = [...this.axleConfig];
        this.tyreMountUnmountservice.clearAxleTyresPosition();
        if (this.selectedVehicleData?.length >= 2) {
          this.tyreMountUnmountservice.changeConfig(this.selectedVehicleData?.[1]?.axleConfiguration);
        }
        if (this?.draggedItem) {
          this.tyreMountUnmountservice.draggedItems = this.tyreMountUnmountservice.sortTyreDataByCurrentTime(this.draggedItem);
          this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);
        }
        this.tyreMountUnmountservice.getAxleTyreConfigForVehicle();
        let UnmountedTyreData = [...this.tyreMountUnmountservice.AxleTyresPosition];
        this.UnmountTyreData = UnmountedTyreData.filter((x: any) => x['status'] == "unmount");

      });
  }

  async selectedModel(vehicleId: string) {
    const selectedVM = this.vehicleMaster.find((item: any) => item.id == vehicleId);
    if (selectedVM) {
      this.selectedVehicleData = selectedVM;
      console.log("this.vehicleInfo[123]", this.selectedVehicleData);
      this.vtmService
        .getVehicleTypeMaster(this.selectedVehicleData.vehicleTypeMaster)
        .then((vtm: DocumentData | null) => {
          this.selectedVehicleData = [this.selectedVehicleData, vtm];
          this.tyreMountUnmountservice.vehicleInfos = this.selectedVehicleData;
          console.log("this.selectedVehicleData", this.selectedVehicleData);
          this.getVehicleAxleConfiguration(selectedVM!.id);
        });

    }
  }

  onOptionSelectedData(event: any, controlName: string) {
    if (controlName === 'brandId') {

      const brandId = typeof event === 'string' ? event : event?.id;

      this.tyreBrandId = brandId;          // ✅ ALWAYS ID
      this.fetchModels(brandId);           // ✅ ALWAYS ID

      const selectedBrand = this.tyreBrands.find(
        (item: any) => item.id === brandId
      );

      this.tyreEntryForm.controls['brandId'].setValue(selectedBrand?.value);
      this.tyreEntryForm.controls['modelId'].reset();   // clear model safely
    }
  }

  changePurchaseTyre(selectedItem: MatSelectChange) {
    if (selectedItem.value == "used") {
      // Make the email field required if username is visible
      this.tyreEntryForm.get('purchaseMileage')?.setValidators([Validators.required]);
    } else {
      // Remove the required validator if username is not visible
      this.tyreEntryForm.get('purchaseMileage')?.clearValidators();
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

  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    let tyreSize = this.tyreSizeData.find(
      (item: any) => item.id === this.tyreEntryForm.value.size
    )?.sizeCode;
    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        purchaseReceipt: this.tyreEntryForm.value.receipt,
        warrantyPhoto: this.tyreEntryForm.value.warrantyPhoto,
        other: this.tyreEntryForm.value.otherPhoto,
      },
      data: {
        module: 'tyre',
        page: 'tyreEntry',
        documentId: this.data && this.data.id ? this.data.id : null,
        action: this.action,
      },
      tags: [
        this.tyreEntryForm.value.tyreId,
        new Date(),
        this.tyreEntryForm.value.brandId,
        tyreSize
      ]
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      this.tyreEntryForm.patchValue({
        receipt: result.purchaseReceipt ? result.purchaseReceipt : [],
      });
      this.tyreEntryForm.patchValue({
        warrantyPhoto: result.warrantyPhoto ? result.warrantyPhoto : [],
      });
      this.tyreEntryForm.patchValue({
        otherPhoto: result.other ? result.other : [],
      });
    });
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

  fetchModels(tyreBrandId: string) {

    if (!tyreBrandId || typeof tyreBrandId !== 'string') {
      console.warn('Invalid tyreBrandId:', tyreBrandId);
      return;
    }

    this.tyreEntryService
      .getModelsFromTyreEntry(tyreBrandId)
      .subscribe(data => {
        this.tyreModals = data as TyreEntry[];
        this.copyTyreModals = this.tyreModals;
      });
  }


  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    let inputValue = inputElement.value;
    this.validationService.allowNumericWithTwoDecimal(inputElement, inputValue)
    // Remove all non-numeric characters except the decimal point
  }

  getCropImage(event: any) {
    this.tyreEntryForm.patchValue({ tyreImg: event });
  }


  // checkInvalidCategory(value: any, data: any) {
  //   // console.log("value",value);
  //   // console.log("data123",data);

  //   if (value && data) {
  //     const isInvalid = this.validationService.checkInvalidData(value, data);
  //     // console.log("isInvalid", isInvalid);

  //     if (isInvalid) {
  //       return true;
  //     } else {
  //       return false;
  //     }
  //   } else {
  //     return false;
  //   }
  // }
  checkInvalidCategory(value: any, data: any) {

  if (!value) return false;

  // skip validation until dropdown data loads
  if (!data || data.length === 0) {
    return false;
  }

  const isInvalid = this.validationService.checkInvalidData(value, data);
  return isInvalid;
}

  // on change of  entry type
  changeEntryType(event: any) {
    this.entryType = event.value;
    // this.tyreEntryForm.patchValue({ locationType: event.value });
    // this.tyreEntryForm.patchValue({ status: this.locationType == 'warehouse' ? 'InStock' : 'Mounted' });
    // this.tyreEntryForm.controls['tyreLocation'].reset();
  }
  openCurrentConfig(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '80vw';
    dialogConfig.height = '70vh';
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      mountingType: this.mountingType,
      axleConfig: this.axleConfig,
      draggedItem: this.draggedItem,
      unmountSuccess: this.unmountSuccess,
      vehicleInfo: this.selectedVehicleData,
      doEditTimeConfig: this.doEditTimeConfig,
    };

    const dialogRef = this.dialog.open(
      TyreAxleConfigurationComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
  }

  async ValidateTyreId() {
    const tyreId = this.tyreEntryForm.controls['tyreId']?.value?.toUpperCase()?.trim();
    // const make = this.tyreEntryForm.controls['makeId']?.value;
    // const model = this.tyreEntryForm.controls['modelId']?.value;
    if (tyreId) {
      // const catId = this.vehicleCategory.find((x: any) => x.value = category)
      // const makeId = this.vehicleMake.find((x: { value: any; }) => x.value = make)
      // const modelId = this.vehicleModel.find((x: { value: any; }) => x.value = model)
      // console.log("category && make && model456 && model", catId?.id, makeId?.id, model);
      let query = [where('tyreId', '==', tyreId), where('tyreStatus', '==', 'Delete')]
      // if (catId?.id && makeId?.id && modelId?.id) {

      if (this.data.action === 'create') {
        await this.validationService.validateAndRecover(
          'tyreEntry',
          query,
          'status',
          this.tyreEntryForm.controls['tyreId'],
          TyreEntryFormComponent,
          this.data,
          this.dialogRef
        );
      }

      // Condition For Check Duplicate While Create or Update the Document 
      if (this.data.action === 'create') {
        const queries = [where('tyreId', '==', tyreId)]
        await this.validationService.checkDuplicationOnCreate(
          'tyreEntry',
          'tyreId',
          this.tyreEntryForm.controls['tyreId'],
          queries
        );
      }
      if (this.data.action === 'edit') {
        const queries = [where('tyreId', '==', tyreId), where(documentId(), '!=', this.data?.id)]
        await this.validationService.checkDuplicationWhileUpdate(
          'tyreEntry',
          'tyreId',
          this.tyreEntryForm.controls['tyreId'],
          queries
        );
      }
      // }

    }
  }

}
