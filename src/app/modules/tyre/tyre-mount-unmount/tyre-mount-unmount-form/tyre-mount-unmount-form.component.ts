import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Inject,
  Output,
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
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { TyreMountUnmountService } from '../tyre-mount-unmount.service';
import {
  TyreMountUnmount,
  vehicleAxleConfiguration,
} from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { DocumentData } from '@angular/fire/firestore';
import { MatSelectChange } from '@angular/material/select';
import { TyreAxleConfigurationComponent } from '../tyre-axle-configuration/tyre-axle-configuration.component';
import { throwDialogContentAlreadyAttachedError } from '@angular/cdk/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { values } from 'lodash';
import { combineLatest, firstValueFrom } from 'rxjs';
import { object } from '@angular/fire/database';
import { OdometerService } from 'src/app/shared/services/odometer.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
} from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import * as moment from 'moment';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-tyre-mount-unmount-form',
  templateUrl: './tyre-mount-unmount-form.component.html',
  styleUrls: ['./tyre-mount-unmount-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TyreMountUnmountFormComponent {
  action: string;
  showLoader = false;
  tyreMountUnmountForm: FormGroup;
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
  vehicleMaster: VehicleMaster[];
  filteredVehicle: VehicleMaster[];
  tyreEntry: TyreEntry[];
  filteredTyreEntry: TyreEntry[];
  searchedTyreEntry: TyreEntry[];
  enableCreateButton = true;
  filesToUpload: { [k: string]: any } = {};
  today = new Date();
  treadPositions = [
    { id: 1, title: 'Axle 1 - front-left' },
    { id: 2, title: 'Axle 1 - front-right' },
    { id: 3, title: 'Axle 2 - rear-left' },
    { id: 4, title: 'Axle 3 - rear-right' },
  ];
  mountingType = 'mount';
  locationMaster: any;
  tyreMount = 'assets/img/tyre/mount.png';
  tyreUnmount = 'assets/img/tyre/unmount.png';
  mountedItem = [
    {
      tyre: 'assets/img/tyre/unmount.png',
      status: 'mount',
      tyreId: '',
    },
  ];

  unmountedTyre = [
    {

      status: 'unmount',
      position: 'R1',
      tyreId: '',
    },
  ];

  spareTyres = [{
    id: '',
    status: 'unmount',
    position: '',
    tyreId: '',
    spareId: ''
  }];

  sparesTyreCount: number = 0;
  dragTyre: any;
  draggedItem!: any;
  draggedItemTemp!: any;
  selectedVehicle: any;
  selectedVehicleData: any;
  axleConfig: vehicleAxleConfiguration[];
  unmountAxleConfig: vehicleAxleConfiguration[] = [];
  dataSourceTemp: any;
  @ViewChild(TyreAxleConfigurationComponent)
  tyreAxleConfigurationComponent: TyreAxleConfigurationComponent;
  unmountSuccess = false;
  doEditTimeConfig = true;
  isLocationReqiured = false;
  @ViewChild('filterValue1') filterValue1: any;
  @ViewChild('filterValue2') filterValue2: any;
  tempVehicleList: any[] = [];
  tempTyreList: any[] = [];
  isDraggedItem: any = [];
  selectedTyre: any;

  mountdisplayedColumns: string[] = [

    'axle',
    'treadPosition',
    'tyreSN',
    'make',
    'tyreSize',
    'remove',
  ];
  unmountdisplayedColumns: string[] = [
    'axle',
    'treadPosition',
    'tyreSN',
    'location',
    'make',
    'tyreSize',
    'remove',
  ];
  tyreBrands: import("@angular/fire/firestore").DocumentData[];
  tyreModals: import("@angular/fire/firestore").DocumentData[];
  mountdataSource: MatTableDataSource<vehicleAxleConfiguration>;
  unmountdataSource: MatTableDataSource<vehicleAxleConfiguration>;
  @ViewChild(TyreAxleConfigurationComponent)
  axleConfigComponent: TyreAxleConfigurationComponent;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('tyreLocation') tyreLocationInput: ElementRef;
  vehicleMake: any;
  vehicleModel: any;
  currentTyreMountUnmountData: any;
  newTyreMountUmnountData: any;
  unMountReason: any[] = [
    { key: 'Repair', value: 'Repair' },
    { key: 'Retread', value: 'Retread' },
    { key: 'Replace', value: 'Replace' }
  ];
  vehicleTypeMaster: any;
  isUnmountTyre: boolean = false;
  isUnmountReasonSelected: boolean = false;
  latestTyreActions: { [key: string]: any } = {};
  axleConfigData: any;
  latestUnmountTyre: { [key: string]: any } = {};
  vehicleTypeMasterData: any;
  deleteAxleConfigArray: any;
  isDragging = false;
  tyreSizeData: any;
  activetyreSizeData: any
  pageName = "TyreMountUnmount";
  axelConfigurationAllData: any;
  odometerReadingControl: FormControl = new FormControl();
  isOdometerMatch = false;

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreMountUnmountFormComponent>,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private cdRef: ChangeDetectorRef,
    private tyreMountUnmountservice: TyreMountUnmountService,
    public vtmService: VehicleTypeMasterService,
    private tyreEntryService: TyreEntryService,
    private odometerService: OdometerService,
    private validationService: ValidationService,
    private locationMasterService: LocationMasterService,
  ) {

    console.log("this.data", this.data);
    combineLatest({
      tyreBrands: this.tyreEntryService.getTyreBrands(),
      // tyreModels:  this.tyreEntryService.getModelsFromTyreEntry(),
      vehicleMake: this.vtmService.vehicleMakes$,
      vehicleModel: this.vtmService.vehicleModels$,
      vehicleTypeMaster: this.vtmService.vehicleTypeMaster$

    }).subscribe(({ tyreBrands,
      // tyreModels,
      vehicleMake, vehicleModel, vehicleTypeMaster }) => {
      this.tyreBrands = tyreBrands;
      // this.tyreModals = tyreModels;
      this.vehicleMake = vehicleMake;
      this.vehicleModel = vehicleModel;
      this.vehicleTypeMasterData = vehicleTypeMaster;


    })


    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    this.tyreMountUnmountForm = this.fb.group({
      tyreStatus: [''], //both
      vehicleId: [null, Validators.compose([Validators.required])], //both
      odometerReading: [null, Validators.compose([Validators.required])], //both
      mountUnmountDate: [new Date(), Validators.compose([Validators.required])], //mount   
      axleConfiguration: [null], //both   
      tyreLocationId: [null], //unmount
      tyreId: [''], //mount,
      tyre: [''],
      technician: [null,], //both
      labourCost: [null], //both
      notes: [null], //both
      tyreSN: [''], //unmount
      unmountReason: [''],
      // unmountDate: [null, Validators.compose([Validators.required])], //unmount

    });

    this.odometerReadingControl = this.tyreMountUnmountForm.controls['odometerReading'] as FormControl;
  }

  ngOnInit(): void {
    this.vehicleTypeMaster = this.data.vehicleTypeMaster;
    this.vehicleMaster = this.data.vehicleMaster;
    this.tyreEntry = this.data.tyreEntry;
    this.axleConfigData = this.data.axleConfigurationData;
    this.axelConfigurationAllData = this.data.axelConfigurationAllData;
    this.tyreSizeData = this.data.tyreSizeData;
    this.activetyreSizeData = this.data.tyreSizeData?.filter((size: any) => size?.status === 'Active')
    //tyre location =warehouse
    if (this.data.tyreEntry && this.activetyreSizeData) {
      let tyreSizesData: any = []
      let tyreArray: any = [];
      //check  active size tyre data 
      this.activetyreSizeData.forEach((y: any) => {
        tyreSizesData = this.data.tyreEntry.filter((x: any) => x.size.includes(y.id))
        if (tyreSizesData.length > 0) {
          tyreArray.push(...tyreSizesData);
        }
      });

      this.filteredTyreEntry = tyreArray.filter((tyre: any) => tyre.locationType === 'warehouse') ?? [];
    }
    else {
      this.filteredTyreEntry = [];
    }


    // this.locationMaster = this.data.locationMaster.sort((a: any, b: any) =>
    //   a.locationName.localeCompare(b.locationName)
    // );;
    this.tyreMountUnmountservice.getFilteredTyreLocation("Active").subscribe(data => {
      this.locationMaster = data as LocationMaster[];

      console.log("location Data", data);

    });

    // this.sparesTyreCount=4 
    this.editor = new Editor();
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.pageName = "TyreMountUnmount";
      // this.tyreMountUnmountservice
      //   .getTyreMountUnmount(this.data.id)
      //   .then(async (tyreMountUnmount: DocumentData | null) => {
      //     if (!tyreMountUnmount) {
      //       this.toasterService.error('Tyre Mount/Unmount not found');
      //     }

      //     await this.selectedModel(tyreMountUnmount!['vehicleId']);
      //     this.setAxleConfig(tyreMountUnmount!['axleConfiguration']);
      //     this.formatDates(tyreMountUnmount);
      //     this.tyreMountUnmountForm.patchValue(tyreMountUnmount as any);
      //     const vehicle = this.vehicleMaster.find(
      //       (x: any) => x.id == tyreMountUnmount!['vehicleId']
      //     )?.numberPlate as string;
      //     const selectedVehicle = this.vehicleMaster.find(
      //       (x: any) => x.id == tyreMountUnmount!['vehicleId']
      //     );
      //     this.selectedVehicle = selectedVehicle

      //     // this.tyreMountUnmountForm.patchValue({ vehicle: vehicle });
      //     this.tyreMountUnmountForm.patchValue({ vehicleId: this.selectedVehicle.id });
      //     // this.locationMaster=this.data.locationMaster;          //add vehicle  
      //     // const newLocationData=[{ id:selectedVehicle?.id,
      //     //   locationName:selectedVehicle?.numberPlate}]
      //     // this.locationMaster=[...newLocationData,... this.locationMaster];
      //     // this.tyreMountUnmountForm.patchValue({ tyreLocationId: selectedVehicle?.id});
      //     const tyre = this.tyreEntry.find(
      //       (x: any) => x.id == tyreMountUnmount!['tyreId']
      //     )?.tyreId as string;
      //     this.tyreMountUnmountForm.patchValue({ tyreId: tyre });
      //     // this.axleConfig = this.tyreMountUnmountForm.value.axleConfiguration;
      //     // this.draggedItem = this.axleConfig;
      //     tyreMountUnmount!['axleConfiguration'].forEach((el: any) => {
      //       this.filterTyres(el.tyreId);
      //     });
      //     this.hasChange = false;
      //     this.mountingType = tyreMountUnmount?.['tyreStatus'];
      //     this.checkLatestStatusForTyre();
      this.currentTyreMountUnmountData = this.tyreMountUnmountForm.value;
      //     const tyremountunmountData = this.tyreMountUnmountForm.value;
      //     this.currentTyreMountUnmountData = this.createActivityLog(tyremountunmountData);
      //     // console.log(this.currentTyreMountUnmountData)
      //     // console.log(this.tyreMountUnmountForm.value);
      //   });
      this.handlePatchData()
      // console.log("currenttyreMountUnmountData",this.tyreMountUnmountForm.value);
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.pageName = "TyreMountUnmount";
      this.tyreMountUnmountForm.disable();
      this.handlePatchData()
      this.tyreMountUnmountForm.disable();
    }
    //console.log("this data", this.data);
    // this.handlePatchData()

  }
  // handlePatchData() {
  //   this.tyreMountUnmountservice
  //     .getTyreMountUnmount(this.data.id)
  //     .then(async (tyreMountUnmount: DocumentData | null) => {
  //       if (!tyreMountUnmount) {
  //         this.toasterService.error('Tyre Mount/Unmount not found');
  //       }
  //       await this.selectedModel(tyreMountUnmount!['vehicleId']);
  //       this.isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(tyreMountUnmount?.['odometerReading'], tyreMountUnmount?.['vehicleId']));
  //       console.log("isOdometerMatch", this.isOdometerMatch);
  //       this.setAxleConfig(tyreMountUnmount!['axleConfiguration']);
  //       this.formatDates(tyreMountUnmount);
  //       this.tyreMountUnmountForm.patchValue(tyreMountUnmount as any);
  //       const vehicle = this.vehicleMaster.find(
  //         (x: any) => x.id == tyreMountUnmount!['vehicleId']
  //       )?.numberPlate as string;
  //       const selectedVehicle = this.vehicleMaster.find(
  //         (x: any) => x.id == tyreMountUnmount!['vehicleId']
  //       );
  //       this.selectedVehicle = selectedVehicle
  //       this.tyreMountUnmountForm.patchValue({ vehicleId: this.selectedVehicle.id });
  //       // this.locationMaster=this.data.locationMaster;          //add vehicle  
  //       // const newLocationData=[{ id:selectedVehicle?.id,
  //       //   locationName:selectedVehicle?.numberPlate}]
  //       // this.locationMaster=[...newLocationData,... this.locationMaster];
  //       // this.tyreMountUnmountForm.patchValue({ tyreLocationId: selectedVehicle?.id});
  //       // this.tyreMountUnmountForm.patchValue({ vehicle: vehicle });
  //       const tyre = this.tyreEntry.find(
  //         (x: any) => x.id == tyreMountUnmount!['tyreId']
  //       )?.tyreId as string;
  //       this.tyreMountUnmountForm.patchValue({ tyre: tyre });
  //       this.tyreMountUnmountForm.patchValue({ tyreId: tyreMountUnmount!['tyreId'] });
  //       // this.axleConfig = this.tyreMountUnmountForm.value.axleConfiguration;
  //       // this.draggedItem = this.axleConfig;
  //       tyreMountUnmount!['axleConfiguration'].forEach((el: any) => {
  //         this.filterTyres(el.tyreId);
  //       });

  //       this.hasChange = false;
  //       this.mountingType = tyreMountUnmount?.['tyreStatus'];
  //       this.checkLatestStatusForTyre();
  //     });
  // }
 async handlePatchData() {
  this.tyreMountUnmountservice
    .getTyreMountUnmount(this.data.id)
    .then(async (doc: DocumentData | null) => {

      if (!doc) {
        this.toasterService.error("Tyre Mount/Unmount not found");
        return;
      }

      console.log("RAW DB DATA:", doc);

      // ---------------------------------------------------
      // 1. FIX VEHICLE DROPDOWN → PATCH VEHICLE FIRST
      // ---------------------------------------------------
      const selectedVehicle = this.vehicleMaster.find(v => v.id === doc["vehicleId"]);
      if (!selectedVehicle) {
        console.warn("Vehicle not found in master list");
      }

      this.tyreMountUnmountForm.patchValue({ vehicleId: doc["vehicleId"] });
      this.selectedVehicle = selectedVehicle;

      // ---------------------------------------------------
      // 2. LOAD VEHICLE MODEL AFTER PATCHED VEHICLE
      // ---------------------------------------------------
      await this.selectedModel(doc["vehicleId"]);

      // ---------------------------------------------------
      // 3. APPLY AXLE CONFIGURATION
      // ---------------------------------------------------
      this.setAxleConfig(doc["axleConfiguration"]);

      // ---------------------------------------------------
      // 4. FORMAT DATE FIELDS
      // ---------------------------------------------------
      this.formatDates(doc);

      // ---------------------------------------------------
      // 5. RESOLVE ODOMETER BEFORE PATCHING FULL FORM
      // ---------------------------------------------------
      let odo = doc["odometerReading"];

      // Fallback: some old records stored odometer inside axleConfiguration
      if (!odo && Array.isArray(doc["axleConfiguration"])) {
        const mountRow = doc["axleConfiguration"][0];
        if (mountRow?.odometerReading) {
          odo = mountRow.odometerReading;
        }
      }

      console.log("RESOLVED ODOMETER:", odo);

      // ---------------------------------------------------
      // 6. WAIT FOR FORM TO RENDER DROPDOWNS
      // ---------------------------------------------------
      await new Promise(res => setTimeout(res, 150));

      // ---------------------------------------------------
      // 7. PATCH MAIN FORM VALUES
      // ---------------------------------------------------
      console.log("Patching full form:", doc);
      this.tyreMountUnmountForm.patchValue(doc);
      this.cdRef.detectChanges();

      // ---------------------------------------------------
      // 8. RE-PATCH ODOMETER (Angular overwrites this)
      // ---------------------------------------------------
      this.tyreMountUnmountForm.patchValue({ odometerReading: odo });

      // ---------------------------------------------------
      // 9. PATCH TYRE SN + ID
      // ---------------------------------------------------
      const tyreSN = this.tyreEntry.find(t => t.id === doc["tyreId"])?.tyreId;
      this.tyreMountUnmountForm.patchValue({
        tyre: tyreSN,
        tyreId: doc["tyreId"],
      });

      // ---------------------------------------------------
      // 10. PATCH UNMOUNT REASON
      // ---------------------------------------------------
      let savedReason = doc["unmountReason"];

      if (!savedReason) {
        const unmountRow = doc["axleConfiguration"]?.find((x:any) => x.status === "unmount");
        savedReason = unmountRow?.unmountReason;
      }

      if (savedReason) {
        this.tyreMountUnmountForm.patchValue({ unmountReason: savedReason });
      }

      // ---------------------------------------------------
      // 11. DEBUG FINAL
      // ---------------------------------------------------
      setTimeout(() => {
        console.log("FINAL PATCHED FORM:", this.tyreMountUnmountForm.value);
      }, 300);

    });
}


  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.tyreMountUnmountForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
    if (!this.tyreMountUnmountForm.get('vehicleId')?.value) {
      this.tyreMountUnmountForm.get('tyre')?.disable();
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

  submitTyreMountForm() {
    // this.showLoader = true;
    this.convertMomentToDate(this.tyreMountUnmountForm.value);
    if (this.action === 'create') {
      this.createTyreMountUnmount();
    } else if (this.action === 'edit') {
      this.updateTyreMountForm();
    }
  }

  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    // console.log("tempValue", tempValue);
    if (controlName === 'tyre') {
      const tyre = this.tyreEntry.find((x: any) => x.id == tempValue)?.tyreId;
      this.tyreMountUnmountForm.patchValue({ tyre: tyre });
      this.tyreMountUnmountForm.patchValue({ tyreId: tempValue });

      //   console.log(this.searchedTyreEntry);
      this.enableTyreMount(tempValue);
    }
    if (controlName === 'vehicle') {
      //  console.log("this.vehicleMaster", this.vehicleMaster);
      const vehicle = this.vehicleMaster.find(
        (x: any) => x.id == tempValue
      )?.numberPlate;
      this.tyreMountUnmountForm.patchValue({ vehicleId: vehicle });
      this.tyreMountUnmountForm.get('tyre')?.enable();
      this.selectedModel(tempValue as string);
    }
    // if(controlName==='tyrelocation'){
    //   const locationName = this.locationMaster.find(
    //     (x: any) => x.id == tempValue
    //   )?.locationName;
    //   this.tyreMountUnmountForm.controls['tyreLocationId'].setValue(locationName);  
    // }

  }

  selectVehicle(selectedVehicle: any) {
    this.selectedVehicle = selectedVehicle;
    // console.log("this.selectedVehicle",this.selectedVehicle);
    // console.log("this.vehicleMaster",this.vehicleMaster);

    // console.log("this.vehicleMaster", this.vehicleMaster);
    const vehicle = this.vehicleMaster.find(
      (x: any) => x.id == selectedVehicle.id
    )?.numberPlate;
    //console.log("vehicle filter this.vehicleMaster",vehicle);
    this.tyreMountUnmountForm.patchValue({ vehicleId: this.selectedVehicle.id });
    this.tyreMountUnmountForm.get('tyre')?.enable();
    const tyreEntry = this.filteredTyreEntry;
    // if( tyreEntry.length>0)  {   
    // this.filteredTyreEntry=this.searchedTyreEntry =  tyreEntry.filter((tyre:any)=> tyre.locationType==='warehouse');  
    // }
    // this.locationMaster=this.data.locationMaster;
    // //add vehicle  
    // const newLocationData=[{ id:selectedVehicle.id,
    //   locationName:selectedVehicle.numberPlate}]
    // this.locationMaster=[...newLocationData,... this.locationMaster];
    // this.tyreMountUnmountForm.patchValue({ tyreLocationId: selectedVehicle.id});
    this.selectedModel(this.selectedVehicle.id as string);



  }

  selectAllText(control: string) {
    if (control === 'autoInput1') {
      this.searchedTyreEntry = this.filteredTyreEntry;
      this.autoInput1.nativeElement.select();
    }
    if (control === 'autoInput2') {
      this.filteredVehicle = this.vehicleMaster;
      this.autoInput2.nativeElement.select();
    }


  }


  public filterTyre(event: any) {
    const filterValue = event.target.value;
    this.tempTyreList = this.filteredTyreEntry.filter(option => option.id.includes(filterValue));
    this.deSelectTyre(filterValue);



  }

  public filterTyreVehicle(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredVehicle = this.vehicleMaster.filter(option =>
      option.numberPlate.toLowerCase().includes(filterValue)
    );
  }


  formatDates(tyreMountUnmount: any) {
    tyreMountUnmount!['mountUnmountDate'] = !!tyreMountUnmount!['mountUnmountDate']
      ? tyreMountUnmount!['mountUnmountDate'].toDate()
      : null;

  }

  async createTyreMountUnmount() {
    try {
      this.tyreMountUnmountForm.removeControl('tyre');
      this.tyreMountUnmountForm.removeControl('tyreSN');
      this.tyreMountUnmountForm.removeControl('unmountReason');
      this.setRemainingFormValue();
      const tyreStatus = this.axleConfig.filter((item: any) => !item.id).length && this.unmountAxleConfig.filter((item: any) => !item.id).length ? ['mount', 'unmount'] :
        this.axleConfig.filter((item: any) => !item.id).length && !this.unmountAxleConfig.filter((item: any) => !item.id).length ? ['mount'] :
          !this.axleConfig.filter((item: any) => !item.id).length && this.unmountAxleConfig.filter((item: any) => !item.id).length ? ['unmount'] : [];
      this.tyreMountUnmountForm.patchValue({ tyreStatus: tyreStatus });
      this.setRemainingFormValue();
      // await this.saveAxleConfig(this.tyreMountUnmountForm.get('axleConfiguration')?.value); 
      const payload: TyreMountUnmount = this.tyreMountUnmountForm.value;
      payload.tyreId = this.tyreEntry.find((x: any) => x.id == payload.tyreId)?.id as string || null;
      payload.vehicleId = this.vehicleMaster.find(
        (x: any) => x.id == payload.vehicleId
      )?.id as string;

      let mountedData: any = [];
      if (this.mountdataSource?.data.length > 0) {
        mountedData = [...this.mountdataSource?.data]
      }
      console.log("this.mountdataSource?.data", mountedData);
      console.log("payload For Tyre Mount Unmount Form", payload);
      this.convertMomentToDate(payload);
      const success = await this.tyreMountUnmountservice.createTyreMountUnmount(
        <TyreMountUnmount>payload
      );
      // If createTyreMountUnmount is successful, perform necessary actions
      if (success) {
        console.log("success this.mountdataSource?.data", mountedData);
        if (mountedData && mountedData.length > 0) {
          const promises = mountedData.map(async (tyre: any) => {
            // for(const tyre of this.unmountdataSource?.data)
            // {
            const tyreHistory = {
              activity: {
                moduleName: 'Tyre',
                pageName: 'Tyre Mount UnMount',
                action: 'create',
                date: payload.mountUnmountDate ?? new Date(),
                AxlePosition: tyre['axle'] ?? null,
                treadPosition: tyre['treadPosition'] ?? null,
                deadAxleKMs: 0,
                driveAxleKMs: 0,
                timestamp: new Date(),
              },
              vehicleId: payload.vehicleId ?? null,
              tyreId: tyre['tyreId'] ?? null,
            };

            await this.odometerService.manageVehicleTyreRunning(tyreHistory, 'MountRecord');
          });
          await Promise.all(promises);
        }

        this.showLoader = false;
        this.resettyreMountForm();
        this.dialogRef.close();
      }
    } catch (error) {
      // Handle any errors that may occur during the process
      console.error('Error:', error);
      this.showLoader = false;
    }
  }

  // setRemainingFormValue() {
  //   let tyre: string[] = [];
  //   const config = [...this.axleConfig.filter((item: any) => !item.id), ...this.unmountAxleConfig.filter((item: any) => !item.id)]
  //   config.forEach(e => {
  //     tyre.push(e.tyreId);
  //   });
  //   console.log('mount',this.axleConfig);
  //   console.log('unmount',this.unmountAxleConfig);

  //   this.tyreMountUnmountForm.patchValue({ tyreId: tyre });
  //   this.tyreMountUnmountForm.patchValue({
  //     axleConfiguration: [...this.axleConfig.filter((item: any) => !item.id), ...this.unmountAxleConfig.filter((item: any) => !item.id)],
  //   });
  //   console.log('Final axle Configuration',this.tyreMountUnmountForm.get('axleConfiguration')?.value)
  // }

  setRemainingFormValue() {
    let tyre: string[] = [];
    // Combining axle and unmount configurations
    if (this.action === 'create') {
      const config = [
        ...this.axleConfig.filter((item: any) => !item.id),
        ...this.unmountAxleConfig.filter((item: any) => !item.id)
      ];
      // Ensure unique tyreId by checking for duplicates
      config.forEach(e => {
        if (!tyre.includes(e.tyreId)) {  // Only push unique tyreId
          tyre.push(e.tyreId);
        }
      });
      // console.log('mount', this.axleConfig);
      //console.log('unmount', this.unmountAxleConfig);

      this.tyreMountUnmountForm.patchValue({ tyreId: tyre });

      // Ensure unique axle configurations by filtering based on tyreId, treadPosition, status, and axleId
      const uniqueAxleConfig = [
        ...this.axleConfig.filter((item: any) => !item.id),
        ...this.unmountAxleConfig.filter((item: any) => !item.id),
      ];

      // Use filter to remove duplicates based on tyreId, treadPosition, status, and axleId
      const uniqueAxleConfiguration = uniqueAxleConfig.filter((value, index, self) =>
        index === self.findIndex((t) => (
          t.tyreId === value.tyreId &&  // Ensure unique by tyreId
          t.treadPosition === value.treadPosition &&  // Ensure unique by treadPosition
          t.status === value.status &&  // Ensure unique by status
          t.axle === value.axle    // Ensure unique by axleId
        ))
      );

      this.tyreMountUnmountForm.patchValue({
        axleConfiguration: uniqueAxleConfiguration,
      });
    } else if (this.action === 'edit') {
      console.log(this.tyreMountUnmountForm.get('axleConfiguration')?.value);
      const editConfigAxle = this.tyreMountUnmountForm.get('axleConfiguration')?.value || [];
      const config = [
        ...this.axleConfig,
        ...this.unmountAxleConfig
      ];
      // Ensure unique tyreId by checking for duplicates
      config.forEach(e => {
        if (!tyre.includes(e.tyreId)) {  // Only push unique tyreId
          tyre.push(e.tyreId);
        }
      });
      // console.log('mount', this.axleConfig);
      // console.log('unmount', this.unmountAxleConfig);

      this.tyreMountUnmountForm.patchValue({ tyreId: tyre });

      // Ensure unique axle configurations by filtering based on tyreId, treadPosition, status, and axleId
      const uniqueAxleConfig = [
        ...this.axleConfig,
        ...this.unmountAxleConfig,
      ];

      // Use filter to remove duplicates based on tyreId, treadPosition, status, and axleId
      const uniqueAxleConfiguration = uniqueAxleConfig.filter((value, index, self) =>
        index === self.findIndex((t) => (
          t.tyreId === value.tyreId &&  // Ensure unique by tyreId
          t.treadPosition === value.treadPosition &&  // Ensure unique by treadPosition
          t.status === value.status &&  // Ensure unique by status
          t.axle === value.axle    // Ensure unique by axleId
        ))
      );
      const updatedAxleConfig = editConfigAxle.filter((item: any) => uniqueAxleConfiguration.some((config: any) => config.id === item.id));

      this.tyreMountUnmountForm.patchValue({
        axleConfiguration: updatedAxleConfig,
      });

    }

    console.log('Final axle Configuration', this.tyreMountUnmountForm.get('axleConfiguration')?.value);
  }

  saveAxleConfig(axleConfig: vehicleAxleConfiguration[]) {
    this.showLoader = true; // Assuming you have a loader to show while the API calls are being made
    // Iterate over each element in axleConfig array
    for (let config of axleConfig) {
      // Assuming createVehicleTreadPosition returns a Promise
      this.tyreMountUnmountservice
        .createVehicleAxleConfiguartion(<vehicleAxleConfiguration>config)
        .then((success: any) => {
          // API call success
          if (success) {
            // Update the form with the value
            // this.tyreMountUnmountForm.patchValue({
            //   axleConfiguration: [axleConfig],
            // });
          }
        })
        .catch(() => {
          // Handle error if any
        })
        .finally(() => {
          // Hide loader once API call is completed
          this.showLoader = false;
        });
    }
  }

  async updateTyreMountForm() {
    try {
      this.tyreMountUnmountForm.removeControl('tyre');
      this.tyreMountUnmountForm.removeControl('tyreSN');
      this.tyreMountUnmountForm.removeControl('unmountReason');
      this.setRemainingFormValue();
      const updatedAxleConfig = this.tyreMountUnmountForm.get('axleConfiguration')?.value || []
      const tyreStatus = updatedAxleConfig.filter((tyre: any) => tyre.status === 'mount').length && updatedAxleConfig.filter((tyre: any) => tyre.status === 'unmount').length ? ['mount', 'unmount'] :
        updatedAxleConfig.filter((tyre: any) => tyre.status === 'mount').length && !updatedAxleConfig.filter((tyre: any) => tyre.status === 'unmount').length ? ['mount'] :
          !updatedAxleConfig.filter((tyre: any) => tyre.status === 'mount').length && updatedAxleConfig.filter((tyre: any) => tyre.status === 'unmount').length ? ['unmount'] : [];
      this.tyreMountUnmountForm.patchValue({ tyreStatus: tyreStatus });
      const payload: TyreMountUnmount = this.tyreMountUnmountForm.value;
      payload.tyreId = this.tyreEntry.find((x: any) => x.tyreId == payload.tyreId)?.id as string || null;
      payload.vehicleId = this.vehicleMaster.find(
        (x: any) => x.id == payload.vehicleId
      )?.id as string;
      const updatedData = this.tyreMountUnmountForm.value;
      this.newTyreMountUmnountData = this.createActivityLog(updatedData);
      //console.log(this.newTyreMountUmnountData);

      let activityCompareData = {
        newactivityObjData: this.newTyreMountUmnountData,
        currentactivityObjData: this.currentTyreMountUnmountData
      }
      this.convertMomentToDate(this.tyreMountUnmountForm.value);

      if (this.isOdometerMatch) {
        const activityObj = {
          module: 'tyre',
          page: 'Tyre Mount Unmount',
          action: 'update',
          title: 'odometer reading',
        };
        const success = await this.tyreMountUnmountservice.updateTyreMountUnmount(
          this.data.id,
          <TyreMountUnmount>this.tyreMountUnmountForm.value,
          this.deleteAxleConfigArray,
          activityCompareData
        );
        console.log("updateMaintenanceServiceEntry", success);
        // || item?.itemType === "Unschedule"
        this.validationService.updateAndRecalculate(this.newTyreMountUmnountData?.vehicleId, this.newTyreMountUmnountData?.odometerReading, activityObj);
        this.resettyreMountForm();
        this.dialogRef.close();
      }
      else {
        const success = await this.tyreMountUnmountservice.updateTyreMountUnmount(
          this.data.id,
          <TyreMountUnmount>this.tyreMountUnmountForm.value,
          this.deleteAxleConfigArray,
          activityCompareData
        );
        this.resettyreMountForm();
        this.dialogRef.close();
      }

      // const success = await this.tyreMountUnmountservice.updateTyreMountUnmount(
      //   this.data.id,
      //   <TyreMountUnmount>this.tyreMountUnmountForm.value,
      //   this.deleteAxleConfigArray,
      //   activityCompareData
      // );
      // If createTyreMountUnmount is successful, perform necessary actions
      // if (success) {
      //   this.showLoader = false;
      //   this.resettyreMountForm();
      //   this.dialogRef.close();
      // }
    } catch (error) {
      // Handle any errors that may occur during the process
      console.error('Error:', error);
      this.showLoader = false;
    }
  }

  resettyreMountForm() {
    this.tyreMountUnmountForm.reset();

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
        // console.log(`Dialog result: ${result}`);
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
      const ctrl = this.tyreMountUnmountForm.controls['tyreImg'];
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


  onDragOver(event: any) {
    event.preventDefault();
    // const droppableArea = event.target as HTMLElement;
    // droppableArea.classList.add('droppable-hover'); // Add dotted border to the droppable area

  }

  async unmountTyre(event: any) {
    if (this.draggedItemTemp?.spareId) {
      this.unmountedTyre[0].tyreId = this.draggedItemTemp.tyreId;
      this.unmountedTyre[0].position = this.draggedItemTemp.spareId;
      this.unmountedTyre[0].status = this.draggedItemTemp.status;
      this.tyreMountUnmountForm.patchValue({
        tyreId: this.unmountedTyre[0].tyreId,
      });
      let tyreSN = this.tyreEntry.find(
        (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
      this.tyreMountUnmountForm.patchValue({
        tyreSN: tyreSN
      });
      const obj = {
        id: '',
        vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
        tyreId: this.draggedItemTemp.tyreId,
        axle: "",
        treadPosition: this.draggedItemTemp.spareId,
        locationId: this.locationMaster.find(
          (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
        )?.id as string,
        status: 'unmount',
        unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
        unmountReason: this.tyreMountUnmountForm.get('unmountReason')?.value,
        currentTime: this.convertToUnixTimestamp(new Date())
      };
      // console.log(this.draggedItem.find((x: any) => x.tyreId === this.draggedItemTemp.tyreId && x.treadPosition === this.draggedItemTemp.position))
      const index = this.draggedItem.findIndex((x: any) => x.tyreId === this.draggedItemTemp.tyreId && x.treadPosition === this.draggedItemTemp.position);
      if (index !== -1) {
        this.draggedItem[index] = obj;
      }

      this.unmountAxleConfig.push(obj);
      this.isDraggedItem.push(obj);



    }
    else {
      // this.unmountedTyre[0].tyreId= this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].tyreId;
      // this.unmountedTyre[0].position = this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].position;
      // this.unmountedTyre[0].status = this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].status;

      this.unmountedTyre[0].tyreId = this.draggedItemTemp!.unmountTyre.tyreId;
      this.unmountedTyre[0].position = this.draggedItemTemp!.unmountTyre.position;
      this.unmountedTyre[0].status = this.draggedItemTemp!.unmountTyre.status;


      this.tyreMountUnmountForm.patchValue({
        tyreId: this.unmountedTyre[0].tyreId,
      });

      let tyreSN = this.tyreEntry.find(
        (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
      this.tyreMountUnmountForm.patchValue({
        tyreSN: tyreSN
      });

      const obj = {
        id: '',
        vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
        tyreId: this.tyreMountUnmountForm.get('tyreId')?.value,
        axle: this.draggedItemTemp.axle,
        treadPosition: this.unmountedTyre[0].position,
        locationId: this.locationMaster.find(
          (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
        )?.id as string,
        status: 'unmount',
        unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
        unmountReason: this.tyreMountUnmountForm.get('unmountReason')?.value,
        currentTime: this.convertToUnixTimestamp(new Date())
      };
      // console.log( this.draggedItem.find((x: any) => x.tyreId === this.tyreMountUnmountForm.get('tyreId')?.value));

      const index = this.draggedItem.findIndex((x: any) => x.tyreId === this.tyreMountUnmountForm.get('tyreId')?.value);
      if (index !== -1) {
        this.draggedItem[index] = obj;
      }



      // console.log(this.draggedItem)
      this.unmountAxleConfig.push(obj);
      this.isDraggedItem.push(obj);
    }
    //console.log(this.unmountAxleConfig);
    // this.axleConfig = this.axleConfig.filter((item : any) => item.tyreSN !== obj.tyreSN);
    this.unmountdataSource = new MatTableDataSource(this.unmountAxleConfig);
    await this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);

    this.unmountedTyre = [
      {
        status: 'unmount',
        position: 'R1',
        tyreId: '',
      },
    ];
    this.draggedItemTemp = null;
    this.isUnmountTyre = false;

    this.tyreAxleConfigurationComponent.setTyreUnmountMountStatusStyle(this.isDraggedItem);
    this.removeTyreValidators();
    this.removeUnmountReasonValidators();
    this.cdRef.detectChanges();
    this.tyreAxleConfigurationComponent.onDragStart(event, '', '');

    return;

  }

  async onDrop(event: DragEvent, location: 'inside' | 'outside' | 'spares', unmountType: any) {
    //console.log(this.unmountedTyre);

    // console.log("dragSpareStart2",this.draggedItem)
    // console.log("dragSpareStartTemp1",this.draggedItemTemp)
    this.tyreMountUnmountForm.get('tyreId')?.setValidators([Validators.required]);
    if (!this.tyreMountUnmountForm.get('tyreLocationId')?.value && unmountType != 'swap') {
      this.tyreMountUnmountForm.get('tyreLocationId')?.setValidators([Validators.required]);
      this.isLocationReqiured = true;
    }
    if (!this.tyreMountUnmountForm.get('unmountReason')?.value && unmountType != 'swap') {
      this.tyreMountUnmountForm.get('unmountReason')?.setValidators([Validators.required]);
      this.isUnmountReasonSelected = true;

    }
    if (unmountType !== 'swap') {
      if (this.draggedItemTemp?.spareId) {
        this.unmountedTyre[0].tyreId = this.draggedItemTemp.tyreId;
        this.unmountedTyre[0].position = this.draggedItemTemp.spareId;
        this.unmountedTyre[0].status = this.draggedItemTemp.status;
        this.tyreMountUnmountForm.patchValue({
          tyreId: this.unmountedTyre[0].tyreId,
        });
        let tyreSN = this.tyreEntry.find(
          (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
        this.tyreMountUnmountForm.patchValue({
          tyreSN: tyreSN
        });
        // console.log(this.unmountedTyre);
        this.isUnmountTyre = true;
      }
      else {
        this.unmountedTyre[0].tyreId = this.draggedItemTemp!.unmountTyre.tyreId;
        this.unmountedTyre[0].position = this.draggedItemTemp!.unmountTyre.position;
        this.unmountedTyre[0].status = this.draggedItemTemp!.unmountTyre.status;

        this.tyreMountUnmountForm.patchValue({
          tyreId: this.unmountedTyre[0].tyreId,
        });

        let tyreSN = this.tyreEntry.find(
          (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
        this.tyreMountUnmountForm.patchValue({
          tyreSN: tyreSN
        });
        // console.log(this.unmountedTyre);
        this.isUnmountTyre = true;


      }

    }
    if (unmountType === 'swap') {
      //console.log("this.draggedItemTemp",this.draggedItemTemp);
      if (this.draggedItemTemp?.spareId) {
        // console.log(this.draggedItemTemp.tyreId)
        this.unmountedTyre[0].tyreId = this.draggedItemTemp.tyreId;
        this.unmountedTyre[0].position = this.draggedItemTemp.spareId;
        this.unmountedTyre[0].status = this.draggedItemTemp.status;
        this.tyreMountUnmountForm.patchValue({
          tyreId: this.unmountedTyre[0].tyreId,
        });
        let tyreSN = this.tyreEntry.find(
          (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
        // this.tyreMountUnmountForm.patchValue({
        //   tyreSN:tyreSN
        // });
        const obj = {
          id: '',
          vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
          tyreId: this.draggedItemTemp.tyreId,
          axle: "",
          treadPosition: this.draggedItemTemp.spareId,
          locationId: unmountType === 'swap' ? '' : this.locationMaster.find(
            (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
          )?.id as string,
          status: 'unmount',
          unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
          unmountReason: unmountType === 'swap' ? 'Replace' : this.tyreMountUnmountForm.get('unmountReason')?.value,
          currentTime: this.convertToUnixTimestamp(new Date())
        };
        // console.log(this.draggedItem.find((x: any) => x.tyreId === this.draggedItemTemp.tyreId && x.treadPosition === this.draggedItemTemp.position))
        const index = this.draggedItem.findIndex((x: any) => x.tyreId === this.draggedItemTemp.tyreId && x.treadPosition === this.draggedItemTemp.position);
        if (index !== -1) {
          this.draggedItem[index] = obj;
        }

        this.unmountAxleConfig.push(obj);
        this.isDraggedItem.push(obj);
        // console.log('spares',this.isDraggedItem);

      }
      else {
        // this.unmountedTyre[0].tyreId= this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].tyreId;
        // this.unmountedTyre[0].position = this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].position;
        // this.unmountedTyre[0].status = this.draggedItemTemp!.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'mount')].status;
        console.log(this.draggedItemTemp!.unmountTyre.tyreId)
        this.unmountedTyre[0].tyreId = this.draggedItemTemp!.unmountTyre.tyreId;
        this.unmountedTyre[0].position = this.draggedItemTemp!.unmountTyre.position;
        this.unmountedTyre[0].status = this.draggedItemTemp!.unmountTyre.status;


        this.tyreMountUnmountForm.patchValue({
          tyreId: this.unmountedTyre[0].tyreId,
        });

        let tyreSN = this.tyreEntry.find(
          (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
        // this.tyreMountUnmountForm.patchValue({
        //   tyreSN:tyreSN
        // });

        const obj = {
          id: '',
          vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
          tyreId: this.unmountedTyre[0].tyreId,
          axle: this.draggedItemTemp.axle,
          treadPosition: this.unmountedTyre[0].position,
          locationId: unmountType === 'swap' ? '' : this.locationMaster.find(
            (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
          )?.id as string,
          status: 'unmount',
          unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
          unmountReason: unmountType === 'swap' ? 'Replace' : this.tyreMountUnmountForm.get('unmountReason')?.value,
          currentTime: this.convertToUnixTimestamp(new Date())
        };
        //  console.log( this.draggedItem.find((x: any) => x.tyreId === this.tyreMountUnmountForm.get('tyreId')?.value));

        const index = this.draggedItem.findIndex((x: any) => x.tyreId === this.unmountedTyre[0].tyreId && x.treadPosition === this.unmountedTyre[0].position && x.axle === this.draggedItemTemp.axle && x.status === 'mount');
        if (index !== -1) {
          this.draggedItem[index] = obj;
        }



        this.unmountAxleConfig.push(obj);
        this.isDraggedItem.push(obj);
        //  console.log('tyreAxle',this.isDraggedItem);
      }
      // console.log(this.unmountAxleConfig);
      // this.axleConfig = this.axleConfig.filter((item : any) => item.tyreSN !== obj.tyreSN);
      // console.log(this.draggedItem)
      this.unmountdataSource = new MatTableDataSource(this.unmountAxleConfig);
      await this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);

      this.unmountedTyre = [
        {
          status: 'unmount',
          position: 'R1',
          tyreId: '',
        },
      ];
      this.tyreAxleConfigurationComponent.setTyreUnmountMountStatusStyle(this.isDraggedItem);
      // this.tyreAxleConfigurationComponent.onDragStart(event,'',''); 
      this.removeTyreValidators();
      event.preventDefault();
      this.cdRef.detectChanges();
    }



    this.tyreAxleConfigurationComponent.onDragStart(event, '', '');
    return;

  }

  onTyreLocationChange(event: any): void {
    let obj: any;
    if (this.draggedItemTemp?.spareId) {
      obj = {
        id: '',
        vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
        tyreId: this.tyreMountUnmountForm.get('tyreId')?.value,
        axle: this.draggedItemTemp?.axle,
        treadPosition: this.draggedItemTemp.spareId,
        locationId: this.locationMaster.find(
          (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
        )?.id as string,
        status: 'unmount',
        unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
        unmountReason: this.tyreMountUnmountForm.get('unmountReason')?.value,
        currentTime: this.convertToUnixTimestamp(new Date())
      };
    }
    else {
      obj = {
        id: '',
        vehicleId: this.tyreMountUnmountForm.get('vehicleId')?.value,
        tyreId: this.tyreMountUnmountForm.get('tyreId')?.value,
        axle: this.draggedItemTemp?.axle,
        treadPosition: this.draggedItemTemp?.tyres[this.draggedItemTemp!.tyres.findIndex((x: any) => x.status == 'unmount')]?.position,
        locationId: this.locationMaster.find(
          (x: any) => x.id == this.tyreMountUnmountForm.get('tyreLocationId')?.value
        )?.id as string,
        status: 'unmount',
        unmountLocationType: this.tyreMountUnmountForm.get('vehicleId')?.value === this.tyreMountUnmountForm.get('tyreLocationId')?.value ? 'vehicle' : 'warehouse',
        unmountReason: this.tyreMountUnmountForm.get('unmountReason')?.value,
        currentTime: this.convertToUnixTimestamp(new Date())
      };
    }

    const data = this.unmountdataSource.data;
    const index = this.unmountdataSource.data.findIndex((x: any) => x.tyreId == obj.tyreId)
    data[index] = obj;
    this.unmountdataSource.data = data;
    if (index !== -1) {
      this.unmountAxleConfig[index] = obj;
    }
    this.isLocationReqiured = false;

    this.removeTyreValidators();
  }


  onUnmountReasonChange(event: any): void {
    this.isUnmountReasonSelected = false;
    this.removeUnmountReasonValidators();
  }

  onDragStart(event: DragEvent, item: any) {
    if (this.tyreMountUnmountForm.get('tyreId')!.value) {
      item.tyreId = this.tyreMountUnmountForm.get('tyreId')!.value;
      // item.isDragging=true; 
      this.dragTyre = item.tyreId;
      this.draggedItem.push(item);
      // console.log("onDragStart",item)
      const dragImage = this.createDragImage(item); // Create the drag image using canvas

      event.dataTransfer?.setDragImage(dragImage, 20, 20);  // Set the drag image

      event.dataTransfer?.setData('text', item.tyreId.toString());

    }
  }

  createDragImage(tyre: any): HTMLImageElement {
    // Create an image element for the drag image
    const img = new Image();
    img.src = tyre.tyre

    // Create a canvas element to render the image and apply styles
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');  // Get the 2D context

    // Ensure that the context is available
    if (ctx) {
      // Wait for the image to load before proceeding with drawing it to the canvas
      // img.onload = () => {
      const width = 35;
      const aspectRatio = img.height / img.width;  // Get the aspect ratio of the original image
      const height = width * aspectRatio;         // Calculate the height based on the aspect ratio

      // Set the canvas dimensions
      canvas.width = width;
      canvas.height = height;

      // Draw the image on the canvas with the new dimensions
      ctx.drawImage(img, 0, 0, width, height);

      // Apply the border style (dotted) on the canvas
      ctx.strokeStyle = 'red';  // Blue border color
      ctx.lineWidth = 2;            // Border thickness
      ctx.setLineDash([5, 3]);      // Dotted line style
      ctx.strokeRect(0, 0, canvas.width, canvas.height); // Draw the border

      // Convert the canvas to an image URL (data URL)
      const dragImage = new Image();
      dragImage.src = canvas.toDataURL(); // Convert canvas to a base64 data URL

      // // Once the drag image is fully loaded, set it as the drag image
      // dragImage.onload = () => {
      //   console.log('Custom drag image is ready!');
      // };

      // Return the image element to use it as the drag image
      return dragImage;
    };
    // } else {
    //   console.error('Failed to get 2D context for canvas');
    //   return img;  // Return a plain image if the context creation fails
    // }

    // Return the image element, but it will load asynchronously
    return img;
  }


  tyreDragStop(event: DragEvent, item: any) {
    this.dragTyre = null;
    //console.log('tyreDragstop',item);
    this.mountedItem[
      this.mountedItem.length - 1
    ].tyre = `assets/img/tyre/unmount.png`;
    this.filterTyres(this.tyreMountUnmountForm.get('tyreId')!.value);
    this.tyreMountUnmountForm.get('tyreId')!.setValue(null);
    this.tyreMountUnmountForm.get('tyre')!.setValue(null);
    this.removeTyreValidators();







  }
  replaceTyre(event: { event: DragEvent, item: any, location: any, unmountTyre: any, type: any }, item: any) {

    // console.log("execute", this.draggedItemTemp);
    if (this.draggedItemTemp && event.type === 'spareToTyre') {
      if (event.location === 'spares' && this.draggedItemTemp.status === 'mount') {
        this.onDrop(event.event, 'spares', 'swap');
      }
      else if (event.unmountTyre && event.location !== 'spares') {
        this.tyreDropStop(event.unmountTyre);
        this.onDrop(event.event, event.location, 'swap');
      }

    }
    else {
      if (event.location === 'spares' && event.unmountTyre) {
        this.tyreDropStop(event.unmountTyre);
        this.onDrop(event.event, 'spares', 'swap');
      }
      else if (event.location !== 'spares') {

        this.onDrop(event.event, event.location, 'swap');
      }
    }

  }


  sortTyreDataByCurrentTime(draggedItems: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
    draggedItems?.sort((a: any, b: any) => {
      const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
      const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
      return timeA - timeB;
    });
    return draggedItems;
  }


  removeTyreValidators(): void {

    const tyreIdControl = this.tyreMountUnmountForm.get('tyreId');
    if (tyreIdControl) {
      tyreIdControl.clearValidators();
      tyreIdControl.updateValueAndValidity();
    }
    const tyreControl = this.tyreMountUnmountForm.get('tyre');
    if (tyreControl) {
      tyreControl.clearValidators();
      tyreControl.updateValueAndValidity();
    }

  }

  removeUnmountReasonValidators(): void {
    const unmountReasonControl = this.tyreMountUnmountForm.get('unmountReason');
    if (unmountReasonControl) {
      unmountReasonControl.clearValidators();
      unmountReasonControl.updateValueAndValidity();
    }
  }

  tyreDropStop(item: any) {
    this.draggedItemTemp = item;

    //console.log("dragstop1", this.draggedItemTemp); 
  }

  filterTyres(selectedTyre: string) {
    this.filteredTyreEntry = this.filteredTyreEntry.filter(
      obj => obj.id !== selectedTyre
    );
    this.tempTyreList = this.filteredTyreEntry;
    this.deSelectTyre(selectedTyre);
    //console.log("filterType",this.searchedTyreEntry )
  }

  async selectedModel(vehicleId: string) {
    // console.log("selectModel vehicleId",vehicleId);
    // console.log("selectModel this.vehicleMaster",this.vehicleMaster);
    // fetch vehicleTypeMaster based on make and model
    const selectedVM = this.vehicleMaster.find((item: any) => item.id == vehicleId);
    // console.log("this.vehicleMaster filter selectedVm",selectedVM);
    this.tyreMountUnmountForm.get('tyre')?.setValidators([Validators.required]);
    // console.log('vtmId', selectedVM);
    if (selectedVM) {
      console.log("selectedVM", selectedVM)
      console.log("this.vehicleTypeMaster", this.vehicleTypeMaster)
      this.selectedVehicleData = selectedVM;
      let vtmdata = this.vehicleTypeMaster?.find((x: any) => x.id === selectedVM?.vehicleTypeMaster);

      // if(this.action==='create'){
      if (vtmdata?.tyreSize) {
        this.tempTyreList = this.filteredTyreEntry = this.filteredTyreEntry.filter(tyre => vtmdata.tyreSize.includes(tyre.size));
      }
      else {
        this.tempTyreList = this.filteredTyreEntry = [];
      }
      // console.log(this.tempTyreList)
      //console.log(this.filteredTyreEntry)
      // }
      this.vtmService
        .getVehicleTypeMaster(this.selectedVehicleData.vehicleTypeMaster)
        .then((vtm: DocumentData | null) => {
          this.selectedVehicleData = [this.selectedVehicleData, vtm];
          this.tyreMountUnmountservice.vehicleInfos = this.selectedVehicleData;
          console.log(this.selectedVehicleData);
          this.getVehicleAxleConfiguration(selectedVM!.id);

        });

      console.log(this.tyreMountUnmountservice.vehicleInfos);

    }
  }

  async getVehicleAxleConfiguration(vehicleId: string) {
    // console.log("getVehicleAxleConfiguration",vehicleId)
    await this.tyreMountUnmountservice
      .getVehicleAxleConfiguration(vehicleId)
      .subscribe(data => {

        this.axleConfig = data as vehicleAxleConfiguration[];
        console.log("getVehicleAxleConfiguration", data);

        this.draggedItem = [...this.axleConfig];
        this.tyreMountUnmountservice.clearAxleTyresPosition();
        if (this.selectedVehicleData?.length >= 2) {
          console.log("this.selectedVehicleData 1121", this.tyreMountUnmountservice.vehicleInfos)
          this.tyreMountUnmountservice.changeConfig(this.selectedVehicleData?.[1]?.axleConfiguration);
        }
        if (this?.draggedItem) {
          this.tyreMountUnmountservice.draggedItems = this.tyreMountUnmountservice.sortTyreDataByCurrentTime(this.draggedItem);
          console.log("sortTyreDataByCurrentTime this.tyreMountUnmountService.draggedItems", this.tyreMountUnmountservice.draggedItems)
          this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);
        }

      });
  }



  setAxleConfig(axleConfig: vehicleAxleConfiguration[]) {

    this.axleConfig = [];
    this.axleConfig.push(...axleConfig);
    //console.log(this.axleConfig);

    if (this.data.action === "edit" || this.data.action === "view") {
      this.unmountdataSource = new MatTableDataSource(this.axleConfig.filter((x: any) => x.status === 'unmount'));
      this.mountdataSource = new MatTableDataSource(
        this.axleConfig.filter((x: any) => x.status === 'mount')
      );
    } else {
      // console.log("setaxlecnfig",this.axleConfig);
      this.mountdataSource = new MatTableDataSource(
        this.axleConfig.filter((x: any) => x.status === 'mount' && !x.id && !x.position)
      );
      //console.log( this.axleConfig.filter((x: any) => x.status === 'mount' && !x.id && !x.position))
      // console.log("mount",  this.mountdataSource.data )
      //console.log("unmountdata",this.unmountAxleConfig);
      if (this.unmountAxleConfig) {
        this.unmountdataSource = new MatTableDataSource(this.unmountAxleConfig.filter((x: any) => x.status === 'unmount' && !x.id && !x.position));
      }
    }
    this.mountdataSource._updateChangeSubscription();
    this.unmountdataSource._updateChangeSubscription(); // This line is required to refresh the MatTable


  }


  enableTyreMount(event: MatSelectChange) {
    if (!!event)
      this.mountedItem[
        this.mountedItem.length - 1
      ].tyre = `assets/img/tyre/mount.png`;
  }

  resetAxleConfig(element: any) {

    const isSpareTyre = this.mountdataSource.data.find(ele => ele.tyreId == element.tyreId)?.tyreId;
    //  let status='';
    //  if(this.axleConfigData){
    //  let axleConfig = this.fetchLatestAxle(this.axleConfigData?.filter((x: any) =>x.tyreId===element.tyreId &&  x.axle===element.axle && x.treadPosition === element.treadPosition)) as any;
    //  if(axleConfig.length>0){
    //  status= axleConfig?.sort(((a:any,b:any)=>a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds-b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds))[0].status;
    //  }

    if (!isSpareTyre) {
      this.tempTyreList.push(
        this.tyreEntry.find(obj => obj.id === element.tyreId) as TyreEntry
      );
    }
  }

  deleteMountRecord(element: vehicleAxleConfiguration) {
    this.removeRow(element, 'mount');
    this.axleConfigComponent.removeTyre(element);
    this.resetAxleConfig(element);

  }

  deleteUnmountRecord(element: vehicleAxleConfiguration) {
    this.removeRow(element, 'unmount');
    //this.axleConfigComponent.removeTyre(element);
    this.unmountedTyre = [
      {
        status: 'unmount',
        position: 'R1',
        tyreId: '',
      }];
    this.tyreMountUnmountForm.get('tyreId')?.reset();
    // this.tyreMountUnmountForm.get('tyre')?.reset();
    this.tyreMountUnmountForm.patchValue({
      tyreSN: ''
    });
    // if(element.treadPosition.startsWith("S")){
    // const data= this.draggedItem.find((x:any)=> x.tyreId==element.tyreId  && x.treadPosition==element.treadPosition)
    // if(data){ 
    // this.spareTyres.find(ele => ele.spareId  ==data.treadPosition)!.tyreId=element.tyreId; 
    //   this.spareTyres.find(ele => ele.spareId == data.treadPosition)!.status="mount"; 
    // }
    // else{
    //   this.spareTyres.find(ele => ele.spareId  == element.treadPosition)!.tyreId=""; 
    //   this.spareTyres.find(ele => ele.spareId == element.treadPosition)!.status="unmount"; 
    // }      

    // }

  }

  removeRow(row: any, type: string) {

    const data = type.toLowerCase() == 'mount' ? this.mountdataSource.data : this.unmountdataSource.data;
    // console.log('removerow', row);
    const index = data.indexOf(row);
    if (index > -1) {
      data.splice(index, 1);
      type.toLowerCase() === 'mount' ?
        this.mountdataSource._updateChangeSubscription() :
        this.unmountdataSource._updateChangeSubscription(); // This line is required to refresh the MatTable
      if (type.toLowerCase() === 'mount' || this.action === 'edit') { this.axleConfig = this.axleConfig.filter((item: any) => item.tyreId !== row.tyreId && !item.position); }
      else {
        this.unmountAxleConfig = this.unmountAxleConfig.filter((item: any) => item.tyreId !== row.tyreId && !item.position);
      }
    }
    if (type.toLowerCase() === 'mount' || this.action === 'edit') {
      const index1 = this.draggedItem.findIndex((x: any) => x.tyreId === row.tyreId && !x.id);
      let updatedAxleConfig = this.fetchLatestAxle(this.axleConfig.filter((x: any) => x.tyreId === row.tyreId)) as any;
      if (index1 !== -1) {
        if (!!this.draggedItem[index1].id) {
          this.draggedItem[index1] = updatedAxleConfig[updatedAxleConfig.length - 1];
        } else {
          this.draggedItem.splice(index1, 1);
        }
      }

    }
    else {
      // const index1 = this.draggedItem.findIndex((x: any) => x.tyreId === row.tyreId && x.axle===row.axle && x.treadPosition && row.treadPosition && x.status === "unmount");
      const index1 = this.draggedItem.findIndex((x: any) => x.tyreId === row.tyreId && !x.id && x.axle === row.axle && x.treadPosition && row.treadPosition && x.status === "unmount");
      let axleConfig = this.fetchLatestAxle(this.axleConfig.filter((x: any) => x.tyreId === row.tyreId && x.axle === row.axle && x.treadPosition === row.treadPosition)) as any;
      this.draggedItem[index1] = axleConfig[axleConfig.findIndex((x: any) => x.id || x.status == 'mount')];
      this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);
    }
    this.setRemainingFormValue();
    type.toLowerCase() == 'mount' ? this.mountdataSource.data = data : this.unmountdataSource.data = data;
    if (row.id) {
      if (this.deleteAxleConfigArray) {
        this.deleteAxleConfigArray.push(row);
      } else {
        this.deleteAxleConfigArray = [row];
      }


      //console.log(this.deleteAxleConfigArray)
    }
    if (this.action === 'create' && row.status === 'unmount') {
      const newMountRow = row;
      newMountRow.status = '';
      this.isDraggedItem.push(newMountRow);
      this.tyreAxleConfigurationComponent.setTyreUnmountMountStatusStyle(this.isDraggedItem);

    }

    // if (!!row.id) {
    //   this.deleteVehicleAxleConfiguartion(row.id, row.vehicleId);
    // }


  }

  fetchLatestAxle(axleConfig: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
    if (axleConfig) {
      axleConfig.sort((a: any, b: any) => {
        const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
        const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
        return timeA - timeB;
      });
      return axleConfig;
    }
    return []
  }

  deleteVehicleAxleConfiguartion(id: string, numberPlate: string) {
    this.tyreMountUnmountservice.deleteVehicleAxleConfiguartion(id, numberPlate);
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

    console.log("dialogConfig.data", dialogConfig.data);


    const dialogRef = this.dialog.open(
      TyreAxleConfigurationComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
    });
  }

  convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
    const seconds = Math.floor(date.getTime() / 1000);
    const nanoseconds = date.getMilliseconds() * 1_000_000;
    return { seconds, nanoseconds };
  }


  applyFilter(flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleMaster.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }

    else if (flag === 'filterValue2') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempTyreList = this.filteredTyreEntry.filter((x: any) => {
        return (
          x?.tyreId?.trim().toLowerCase().includes(filterText) ||
          x?.brandId?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.size?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleMaster;
    }
    if (flag === 'filterValue2') {
      this.tempTyreList = this.filteredTyreEntry;
    }

  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      if (this.filterValue1) {
        this.filterValue1.nativeElement.value = '';
      }
    }
    if (flag === 'filterValue2') {
      if (this.filterValue2) {
        this.filterValue2.nativeElement.value = '';
      }
    }
  }


  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.selectedTyre = null;
    this.tyreMountUnmountForm.patchValue({ vehicleId: undefined });
    this.tyreMountUnmountForm.patchValue({ tyreId: undefined });
    this.tyreMountUnmountForm.patchValue({ tyre: undefined });
    this.tyreMountUnmountForm.get('tyre')?.disable();
    this.mountedItem[
      this.mountedItem.length - 1
    ].tyre = `assets/img/tyre/unmount.png`;
    this.tyreMountUnmountForm.get('tyreId')!.setValue(null);
    this.tyreMountUnmountForm.get('tyre')!.setValue(null);
    this.tempVehicleList = this.vehicleMaster;
    this.unmountdataSource.data = [];
    this.mountdataSource.data = [];
    this.sparesTyreCount = 0;
    this.unmountAxleConfig = [];
    this.isDraggedItem = [];
    const locationIndex = this.locationMaster.findIndex((x: any) => x.id === element.id);
    if (locationIndex > -1) {
      this.locationMaster.splice(locationIndex, 1);
    }
    this.removeTyreValidators();
    // on desselect bind all tyresdata 
    //tyre location =warehouse
    if (this.tyreEntry && this.activetyreSizeData) {
      let tyreSizesData: any = []
      let tyreArray: any = [];
      //check  active size tyre data 
      this.activetyreSizeData.forEach((y: any) => {
        tyreSizesData = this.tyreEntry.filter((x: any) => x?.size.includes(y?.id))
        if (tyreSizesData.length > 0) {
          tyreArray.push(...tyreSizesData);
        }
      });

      this.tempTyreList = this.filteredTyreEntry = tyreArray?.filter((tyre: any) => tyre?.locationType === 'warehouse') ?? [];
    }
    else {
      this.tempTyreList = this.filteredTyreEntry = [];
    }

  }




  getTyreMakeAndModel(tyreId: any, type: string) {
    let value = "";
    if (type === 'make') {
      const brandId = this.tyreEntry.find(tyre => tyre.id === tyreId)?.brandId
      value = this.tyreBrands.find(tyreBrand => tyreBrand['id'] === brandId)?.['value'];

    } else if (type === 'model') {
      const modelId = this.tyreEntry.find(tyre => tyre.id === tyreId)?.model
      value = this.tyreModals.find(tyreModals => tyreModals['id'] === modelId)?.['value'];
    }
    return value;
  }

  getValueById(id: any, type: string, element: any) {
    let value = "";
    if (type === 'tyreMake') {
      const brandId = this.tyreEntry.find(tyre => tyre.id === id)?.brandId
      value = this.tyreBrands.find(tyreBrand => tyreBrand['id'] === brandId)?.['value'];

    } else if (type === 'tyreModel') {
      const modelId = this.tyreEntry.find(tyre => tyre.id === id)?.model
      value = this.tyreModals.find(tyreModals => tyreModals['id'] === modelId)?.['value'];
    }
    else if (type === 'tyreSN') {
      value = this.tyreEntry.find((x: any) => x.id === id)?.tyreId as string;
    }
    else if (type === 'location') {
      if (element.unmountLocationType === 'vehicle') {
        value = this.vehicleMaster.find((x: any) => x.id === id)?.numberPlate as string;
      }
      else {
        value = this.locationMaster.find((x: any) => x.id === id)?.locationName as string;
      }

    }
    else if (type === 'vehicleMake') {
      value = this.vehicleMake.find((vehicleMake: any) => vehicleMake.id === id)?.value ?? '';
    }
    else if (type === 'vehicleModel') {
      value = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === id)?.value ?? '';
    }
    else if (type === 'vehicleTypeMaster') {
      value = this.vehicleModel.find((vehicleModel: any) => vehicleModel.id === id)?.value ?? '';
      // console.log("this.vehicleType123",this.vehicleType);

    }
    else if (type === 'tyreSize') {
      const sizeId = this.tyreEntry.find(tyre => tyre.id === id)?.size;
      value = this.tyreSizeData.find((size: any) => size.id === sizeId)?.sizeCode ?? '';
    }

    return value;
  }

  getArrayOfTyres(count: number): any[] {
    return new Array(count);

  }

  createSpareTyre(spareCount: number) {
    this.spareTyres = [];
    for (let i = 0; i < spareCount; i++) {
      const newSpareTyres = {
        id: '',
        status: 'unmount',
        position: `S${i + 1}`,
        tyreId: '',
        spareId: `S${i + 1}`
      }

      this.spareTyres.push(newSpareTyres);

    }

    return this.spareTyres;

  }

  checkLatestStatusForTyre() {
    // const latestTyreActions: { [key: string]: any } = {};
    // Iterate through the axleConfig and find the latest action for each tyre
    this.axleConfigData.forEach((entry: any) => {
      const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
      const existingAction = this.latestTyreActions[entry.tyreId];

      // If there's no action for the tyreId, or the current action is more recent
      if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
        this.latestTyreActions[entry.tyreId] = entry;// Store the most recent action
      }
    });
  }

  // Utility function to create a timestamp from seconds and nanoseconds
  createTimestamp(seconds: number, nanoseconds: number): number {
    return seconds * 1000 + nanoseconds / 1000000;  // Convert to milliseconds
  }

  checkIfDeleteable(element: any, tableType: any): boolean {

    const latestTyreStaus = this.latestTyreActions[element.tyreId];
    if (!latestTyreStaus) {
      return true;
    }
    if (tableType === 'mount') {
      return latestTyreStaus.vehicleId === element.vehicleId
        && latestTyreStaus.axle === element.axle
        && latestTyreStaus.treadPosition === element.treadPosition
        && latestTyreStaus.status === element.status
    }
    //check if tyre in warehouse and axle position is free then row is deletable
    else if (tableType === 'unmount') {
      //console.log(this.filteredTyreEntry)
      let tyreInStock = this.tyreEntry.find(tyre => tyre.id === element.tyreId)

      //console.log(tyreInStock);
      const data = this.fetchLatestAxle(this.draggedItem);
      data.filter(tyre => {
        tyre.axle === element.axle && tyre.treadPosition === element.treadPosition
      })
      // console.log(data);

      data.forEach((entry: any) => {
        const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
        const existingAction = this.latestUnmountTyre[entry.axle && entry.treadPosition];

        // If there's no action for the tyreId, or the current action is more recent
        if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
          this.latestUnmountTyre[entry.axle && entry.treadPosition] = entry;// Store the most recent action
        }
      });
      //console.log( this.latestUnmountTyre[element.axle && element.treadPosition])
      const positionData = this.latestUnmountTyre[element.axle && element.treadPosition];
      // console.log(this.latestUnmountTyre);

      return tyreInStock?.locationType === 'warehouse' && positionData?.['status'] !== 'mount'


    }
    return true;
  }



  cancelUnmount(event: any) {
    this.tyreMountUnmountForm.patchValue({
      tyreId: '',
    });
    let tyreSN = this.tyreEntry.find(
      (x: any) => x.id === this.unmountedTyre[0].tyreId)?.tyreId as string;
    this.tyreMountUnmountForm.patchValue({
      tyreSN: ''
    });
    this.unmountedTyre = [
      {
        status: 'unmount',
        position: 'R1',
        tyreId: '',
      },
    ];
    this.draggedItemTemp = null;
    this.isUnmountTyre = false;
    this.isLocationReqiured = false;
    this.isUnmountReasonSelected = false;


    this.removeTyreValidators();
    this.removeUnmountReasonValidators();
    this.cdRef.detectChanges();

    this.tyreAxleConfigurationComponent.onDragStart(event, '', '');

  }


  createActivityLog(data: any) {// Function to replace IDs in place at both top level and inside the `axleConfiguration` array

    return [data].map((activityData: any) => {
      const activity = { ...activityData };
      // 1. Replace IDs at the outer level
      if (activity.vehicleId) {
        activity.vehicleId = this.vehicleMaster.find(vehicle => vehicle.id === activity.vehicleId)?.numberPlate ?? "";
      }
      else {
        activity.vehicleId = "";
      }

      if (activity.tyreId) {
        activity.tyreId = this.tyreEntry.find(tyre => tyre.id === activity.tyreId)?.tyreId ?? "";
      }
      else {
        activity.tyreId = "";
      }

      if (activity.locationId) {
        activity.locationId = this.locationMaster.find((location: any) => location.id === activity.locationId)?.locationName ?? "";
      }
      else {
        activity.locationId = "";
      }
      // 2. Replace IDs inside the `axleConfiguration` array
      if (activity.axleConfiguration && Array.isArray(activity.axleConfiguration)) {
        activity.axleConfiguration = activity.axleConfiguration.map((axleConfigData: any) => {
          const axleConfig = { ...axleConfigData };
          // Replace IDs inside each object in the axleConfiguration array
          if (axleConfig.vehicleId) {
            axleConfig.vehicleId = this.vehicleMaster.find(vehicle => vehicle.id === axleConfig.vehicleId)?.numberPlate ?? "";
          }
          else {
            axleConfig.vehicleId = "";
          }

          if (axleConfig.tyreId) {
            axleConfig.tyreId = this.tyreEntry.find(tyre => tyre.id === axleConfig.tyreId)?.tyreId ?? "";
          }
          else {
            axleConfig.tyreId = "";
          }

          if (axleConfig.locationId) {
            axleConfig.locationId = this.locationMaster.find((location: any) => location.id === axleConfig.locationId)?.locationName ?? "";
          }
          else {
            axleConfig.locationId = "";
          }

          return axleConfig;
        });
      }
      //console.log(activity);
      // Return the updated activity object
      return activity;
    });
  };



  deSelectTyre(element: any) {
    this.selectedTyre = null;
    this.tempTyreList = this.filteredTyreEntry;
    this.tyreMountUnmountForm.patchValue({ tyreId: undefined });
    this.tyreMountUnmountForm.patchValue({ tyre: undefined });
    this.tyreMountUnmountForm.get('tyre')?.disable();
    this.mountedItem[
      this.mountedItem.length - 1
    ].tyre = `assets/img/tyre/unmount.png`;
    this.tyreMountUnmountForm.get('tyreId')!.setValue(null);
    this.tyreMountUnmountForm.get('tyre')!.setValue(null);
  }

  selectTyre(selectedTyre: any) {
    this.selectedTyre = selectedTyre;
    const tyre = this.tyreEntry.find((x: any) => x.id == selectedTyre.id)?.tyreId;
    this.tyreMountUnmountForm.patchValue({ tyre: tyre });
    this.tyreMountUnmountForm.patchValue({ tyreId: selectedTyre.id });
    this.enableTyreMount(selectedTyre.id);

  }
}

