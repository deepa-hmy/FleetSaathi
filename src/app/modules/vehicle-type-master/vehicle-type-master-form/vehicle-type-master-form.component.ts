import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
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
import { VehicleTypeMaster } from 'src/app/shared/interfaces/vehicle-type-master';
import { VehicleTypeMasterService } from '../vehicle-type-master.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DocumentData, documentId, where } from '@angular/fire/firestore';
import { C, S, el } from '@fullcalendar/core/internal-common';
import { MatSelectChange } from '@angular/material/select';
import { AddOptionComponent } from 'src/app/shared/components/add-option/add-option.component';
import { firstValueFrom, forkJoin, Observable, Subscription, take } from 'rxjs';
import { result } from 'lodash';
import { MatOptionSelectionChange } from '@angular/material/core';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { TyreSizeService } from '../../tyre/tyre-size/tyre-size.service';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';

@Component({
  selector: 'app-vehicle-type-master-form',
  templateUrl: './vehicle-type-master-form.component.html',
  styleUrls: ['./vehicle-type-master-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VehicleTypeMasterFormComponent
  implements OnInit, AfterViewInit {
  action: string;
  // axleImage: string = 'assets/img/Axle-Image/ax001-reduce.png';
  axleImage: string | null = null;
  axleData: any;
  showLoader = false;
  vtmForm: FormGroup;
  disableAxle: boolean = false;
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
  categorycontrol: FormControl;
  modelcontrol: FormControl;
  makecontrol: FormControl;
  bodyTypecontrol: FormControl;
  engineTypecontrol: FormControl;
  transmissionTypecontrol: FormControl;
  emissionStandardcontrol: FormControl;
  fuelTypecontrol: FormControl;
  axleConfigurationcontrol: FormControl;
  @ViewChild('firstInput') firstInput: ElementRef;
  optionId: string = '';
  makeId: string = '';
  optionValue: string = '';
  vehicleFuelType: string = '';
  vehicleCategory: any = [];
  engineType: any = [];
  transmissionType: any = [];
  emissionStandard: any = [];
  axleConfiguration: any = [];
  fuelType: any = [];
  bodyTypes: any = []
  vehicleMake: any = []
  vehicleModel: any = [];

  private state: any = {
    vehicleCategory: null,
    engineType: [],
    transmissionType: [],
    emissionStandard: [],
    axleConfiguration: [],
    fuelType: [],
    vehicleMake: [],
    vehicleModel: [],
  };
  copyVehicleModelData: any;
  copybodyTypes: any;
  vtmPatchData: DocumentData | null;
  bodyTypeId: any;
  vehicleModelId: any;
  currentactivityObjData: any;
  tyreSizeDataList: any;

  // newactivityObjData: any;


  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<VehicleTypeMasterFormComponent>,
    public vtmService: VehicleTypeMasterService,
    public dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private validationService: ValidationService,
    private backendService: BackendService,
    private tyreSizeService: TyreSizeService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // this.vtmService.initialize();
    console.log("MAT DAilog data", this.data);
    this.action = 'create';
    this.hasChange = false;
    this.initializeData()

    // this.vtmService.vehicleCategories$.subscribe(data => {
    //   this.vehicleCategory = data;

    // })
    // this.vtmService.engineTypes$.subscribe(data => {
    //   this.engineType = data;
    // })
    // this.vtmService.transmissionTypes$.subscribe(data => {
    //   this.transmissionType = data;
    // })
    // this.vtmService.emissionStandards$.subscribe(data => {
    //   this.emissionStandard = data;
    // })
    // this.vtmService.axleConfigurations$.subscribe(data => {
    //   this.axleConfiguration = data;
    //   this.axleConfiguration.sort((a: { value: string; }, b: { value: any; }) => a.value.localeCompare(b.value));
    // })
    // this.vtmService.fuelTypes$.subscribe(data => {
    //   this.fuelType = data;
    //   console.log('getFuelTypes', data);

    // })
    // this.vtmService.vehicleMakes$.subscribe(data => {
    //   this.vehicleMake = data;

    //   console.log("Vehicle Make", this.vehicleMake);

    // })


    this.tyreSizeService.getAllTyreSize("Active").subscribe((data: any) => {
      this.tyreSizeDataList = data as TyreSize[];
    });

    // this.vtmService.vehicleMakes$.subscribe(data => {
    //   this.vehicleMake = this.filterOptions(data, value, 'modelId');
    //   console.log(`Filtered ${controlName}:`, this.vehicleMake);
    // });

    //Create form based on VehicleTypeMaster interface
    this.vtmForm = this.fb.group({
      categoryId: [null, Validators.compose([Validators.required])],
      // make: [null, Validators.compose([Validators.required])],
      // status: ['Active', Validators.compose([Validators.required])],
      makeId: ["", [Validators.required]],
      // status: ['Active', Validators.compose([Validators.required])],
      modelId: [null, Validators.compose([Validators.required])],
      status: ['Active', Validators.compose([Validators.required])],
      description: [null, Validators.compose([])],
      bodyTypeId: [null,],
      engineTypeId: [null, Validators.compose([])],
      fuelTypeId: [null, Validators.compose([Validators.required])],
      fuelCapacity: [null, Validators.compose([])],
      vehicleFuelType: [null, Validators.compose([])],
      fuelCapacityUnit: new FormControl('L'),
      // transmissionType: ['Manual', Validators.compose([Validators.required])],
      transmissionTypeId: [null, Validators.compose([Validators.required])],
      average: [null, Validators.compose([])],
      avgUnit: new FormControl('km/L'),
      emissionStandardId: [null, Validators.compose([])],
      seatingCapacity: [null, Validators.compose([])],
      loadingCapacity: [null, Validators.compose([])],
      loadingCapacityUnit: new FormControl('Tonne'),
      vehicleWeight: [null, Validators.compose([])],
      vehicleWeightyUnit: new FormControl('Tonne'),
      length: [null, Validators.compose([])],
      lengthUnit: new FormControl('ft'),
      width: [null, Validators.compose([])],
      widthUnit: new FormControl('ft'),
      height: [null, Validators.compose([])],
      heightUnit: new FormControl('ft'),
      axleConfiguration: [null, Validators.compose([Validators.required])],
      driverAxle: [null, Validators.compose([Validators.required])],
      spareCount: [null, Validators.compose([])],
      tyreSize: [null, Validators.compose([])]

    });

    this.categorycontrol = this.vtmForm.get('categoryId') as FormControl;
    this.bodyTypecontrol = this.vtmForm.get('bodyTypeId') as FormControl;
    this.engineTypecontrol = this.vtmForm.get('engineTypeId') as FormControl;
    this.transmissionTypecontrol = this.vtmForm.get('transmissionTypeId') as FormControl;
    this.emissionStandardcontrol = this.vtmForm.get('emissionStandardId') as FormControl;
    this.axleConfigurationcontrol = this.vtmForm.get('axleConfigurationId') as FormControl;
    this.fuelTypecontrol = this.vtmForm.get('fuelTypeId') as FormControl;
    this.makecontrol = this.vtmForm.get('makeId') as FormControl;
    this.modelcontrol = this.vtmForm.get('modelId') as FormControl;

  }

  ngOnDestroy() {
    // this.categorycontrol.reset()
    // this.bodyTypecontrol.reset()
    // this.vtmService.clearVehicleCategories();
    console.log("vtm Form invkoed destroy");

  }




  filterOptions(options: any[], value: string, control: string): any[] {
    console.log("options, value, control", options, value, control);

    // Ensure value is a string before calling `.toLowerCase()`
    const filterValue = (value ?? '').toLowerCase();
    console.log("filterValue", filterValue);

    // Return default lists if the value is empty
    if (!filterValue) {
      if (control === 'modelId') return this.copyVehicleModelData;
      if (control === 'bodyTypeId') return this.copybodyTypes;
      return options; // Return all options if value is empty
    }

    // Define valid controls that need filtering
    const filterableControls = [
      'categoryId', 'bodyTypeId', 'engineTypeId', 'transmissionTypeId',
      'emissionStandardId', 'axleConfiguration', 'fuelTypeId', 'makeId', 'modelId'
    ];

    // Perform filtering only if the control is valid
    if (filterableControls.includes(control)) {
      return options.filter(option => option['value']?.toLowerCase().includes(filterValue));
    }

    return options; // Return original options if control is unknown
  }



  subscribeToControlValueChanges(control: AbstractControl, controlName: string) {
    this.cdr.detectChanges();
    if (controlName == 'categoryId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.vehicleCategories$.subscribe(data => {
          // this.vtmForm.controls['categoryId'].markAsTouched();
          this.vehicleCategory = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.vehicleCategory);
          this.cdr.detectChanges();
          this.validateVehicleType()
        });
      });
    }
    // if (controlName == 'bodyTypeId') {
    //   control.valueChanges.subscribe(value => {
    //     this.vtmService.bodyTypes$.subscribe(data => {
    //       this.bodyTypes = this.filterOptions(data, value, controlName);
    //       console.log(`Filtered ${controlName}:`, this.bodyTypes);
    //     });
    //   });

    // }
    if (controlName == 'engineTypeId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.engineTypes$.subscribe(data => {
          // this.cdr.detectChanges(); 
          // this.vtmForm.controls['engineTypeId'].markAsTouched();
          this.engineType = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.engineType);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'transmissionTypeId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.transmissionTypes$.subscribe(data => {
          // this.vtmForm.controls['transmissionTypeId'].markAsTouched();
          this.transmissionType = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.transmissionType);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'emissionStandardId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.emissionStandards$.subscribe(data => {
          // this.vtmForm.controls['emissionStandardId'].markAsTouched();
          this.emissionStandard = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.emissionStandard);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'axleConfiguration') {
      control.valueChanges.subscribe(value => {
        this.vtmService.axleConfigurations$.subscribe(data => {
          // this.vtmForm.controls['axleConfiguration'].markAsTouched();
          this.axleConfiguration = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.axleConfiguration);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'fuelTypeId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.fuelTypes$.subscribe(data => {
          // this.vtmForm.controls['fuelTypeId'].markAsTouched();
          this.fuelType = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.fuelType);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'makeId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.vehicleMakes$.subscribe(data => {
          // this.vtmForm.controls['makeId'].markAsTouched();
          this.validateVehicleType()
          this.vehicleMake = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.vehicleMake);
          this.cdr.detectChanges();
        });
      });
    }
    if (controlName == 'modelId') {
      control.valueChanges.subscribe(value => {
        this.vtmService.vehicleModels$.subscribe(data => {
          // this.vtmForm.controls['modelId'].markAsTouched();
          this.vehicleModel = this.filterOptions(data, value, controlName);
          console.log(`Filtered ${controlName}:`, this.vehicleModel);
          this.cdr.detectChanges();
        });
      });
    }
  }

  // async validateVehicleType() {
  //   const category = this.vtmForm.controls['categoryId']?.value;
  //   const make = this.vtmForm.controls['makeId']?.value;
  //   const model = this.vtmForm.controls['modelId']?.value;
  //   // const numberPlateValue = this.vtmForm.controls['numberPlate']?.value;
  //   if (category && make && model) {
  //     let query = [where('makeId', '==', make), where('modelId', '==', model), where('categoryId', '==', category), where('status', '==', 'Delete')]
  //     await this.validationService.validateAndRecover(
  //       'vehicleTypeMaster',
  //       query,
  //       'status',
  //       this.vtmForm.controls['modelId'],
  //       VehicleTypeMasterFormComponent,
  //       this.data,
  //       this.dialogRef
  //     );
  //   }
  // }

  async validateVehicleType() {
    const category = this.vtmForm.controls['categoryId']?.value;
    const make = this.vtmForm.controls['makeId']?.value;
    const model = this.vtmForm.controls['modelId']?.value;
    if (category && make && model) {
      const catId = this.vehicleCategory.find((x: any) => x.value = category)
      const makeId = this.vehicleMake.find((x: { value: any; }) => x.value = make)
      const modelId = this.vehicleModel.find((x: { value: any; }) => x.value = model)
      console.log("category && make && model456 && model", catId?.id, makeId?.id, model);
      let query = [where('makeId', '==', makeId?.id), where('modelId', '==', modelId?.id), where('categoryId', '==', catId?.id), where('status', '==', 'Delete')]
      if (catId?.id && makeId?.id && modelId?.id) {

        if (this.data.action === 'create') {
          await this.validationService.validateAndRecover(
            'vehicleTypeMaster',
            query,
            'status',
            this.vtmForm.controls['modelId'],
            VehicleTypeMasterFormComponent,
            this.data,
            this.dialogRef
          );
        }

        // Condition For Check Duplicate While Create or Update the Document 
        if (this.data.action === 'create') {
          const queries = [where('makeId', '==', makeId?.id), where('modelId', '==', modelId?.id), where('categoryId', '==', catId?.id)]
          await this.validationService.checkDuplicationOnCreate(
            'vehicleTypeMaster',
            'Model',
            this.vtmForm.controls['modelId'],
            queries
          );;
        }
        if (this.data.action === 'edit') {
          const queries = [where('makeId', '==', makeId?.id), where('modelId', '==', modelId?.id), where('categoryId', '==', catId?.id), where(documentId(), '!=', this.data?.id)]
          await this.validationService.checkDuplicationWhileUpdate(
            'vehicleTypeMaster',
            'Model',
            this.vtmForm.controls['modelId'],
            queries
          );
        }
      }

    }
  }

  async initializeData() {
    console.log("inside the fork");

    forkJoin({
      vehicleCategories: this.vtmService.vehicleCategories$.pipe(take(1)),
      bodyTypes: this.vtmService.bodyTypes$.pipe(take(1)),
      engineTypes: this.vtmService.engineTypes$.pipe(take(1)),
      emissionStandards: this.vtmService.emissionStandards$.pipe(take(1)),
      transmissionTypes: this.vtmService.transmissionTypes$.pipe(take(1)),
      fuelTypes: this.vtmService.fuelTypes$.pipe(take(1)),
      vehicleMakes: this.vtmService.vehicleMakes$.pipe(take(1)),
      vehicleModels: this.vtmService.vehicleModels$.pipe(take(1))
    }).subscribe({
      next: (data) => {
        console.log("All Data Loaded:", data);
        this.vehicleCategory = data.vehicleCategories;
        this.bodyTypes = data.bodyTypes;
        this.engineType = data.engineTypes;
        this.emissionStandard = data.emissionStandards;
        this.transmissionType = data.transmissionTypes;
        this.fuelType = data.fuelTypes;
        this.vehicleMake = data.vehicleMakes;
        this.vehicleModel = data.vehicleModels;
        this.copyVehicleModelData = data.vehicleModels;
        this.cdr.detectChanges();

      },
      error: (err) => console.error("Error in forkJoin", err),
    });
  }

  ngOnInit(): void {
    console.log("onINit");
    this.editor = new Editor();
    this.vtmForm.controls['status'].setValue('Active')
    console.log("vtmForm on", this.vtmForm.value);

    if (this.vtmForm) {
      // Array of control names for easier management
      const controlNames = [
        'categoryId', 'bodyTypeId', 'engineTypeId',
        'transmissionTypeId', 'emissionStandardId',
        'axleConfiguration', 'fuelTypeId',
        'makeId', 'modelId'
      ];

      // Subscribe to value changes for each control
      controlNames.forEach(controlName => {
        const control = this.vtmForm.get(controlName);
        if (control) {
          this.subscribeToControlValueChanges(control, controlName);
        }
      });
    }



    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.vtmService
        .getVehicleTypeMaster(this.data.id)
        .then((vtm: DocumentData | null) => {
          if (!vtm) {
            this.toasterService.error('Vehicle Type Master not found');
          }
          this.vtmPatchData = vtm;
          console.log("vtm", vtm);
          this.vehicleFuelType = vtm?.['vehicleFuelType']
          this.vtmForm.patchValue(vtm as any);
          this.vtmForm.get('axleConfiguration')?.enable();
          // this.vtmService.bodyTypes$.subscribe(data => {
          //   console.log("381 bodyTypes", data);
          //   const categoryId = this.vtmPatchData?.['categoryId'];
          //   if (categoryId !== undefined) {
          //     this.bodyTypes = data.filter(item => item['vehicleCategoryId'] === categoryId);
          //     console.log("Filtered bodyTypes", this.bodyTypes);
          //   } else {
          //     this.bodyTypes = [];
          //   }
          // }, error => {
          //   console.error('Error fetching body types:', error);
          // });

          this.vtmService.vehicleModels$.subscribe(data => {
            console.log("385 vehicleModels", data);
            const vehicleModelId = this.vtmPatchData?.['modelId'];
            if (vehicleModelId !== undefined) {
              // this.vehicleModel = data.filter(item => item['makeId'] === vehicleModelId);
              this.vehicleModel = data.find(item => item['id'] === vehicleModelId);
              this.vtmForm.controls['modelId'].setValue(this.vehicleModel?.value);
              this.cdr.detectChanges(); // Ensure UI updates
              console.log("Filtered vehicleModels", this.vehicleModel);
            } else {
              this.vehicleModel = [];
            }
          }, error => {
            console.error('Error fetching body types:', error);
          });

          let engineTypeValue = this.vtmForm.controls['engineTypeId']?.value;
          let transmissionTypeValue = this.vtmForm.controls['transmissionTypeId']?.value;
          let emissionStandardValue = this.vtmForm.controls['emissionStandardId']?.value;
          let fuelTypeValue = this.vtmForm.controls['fuelTypeId']?.value;
          let vehicleCategoryValue = this.vtmForm.controls['categoryId']?.value;
          let vehicleBodyType = this.vtmForm.controls['bodyTypeId']?.value;
          let vehicleMakeValue = this.vtmForm.controls['makeId']?.value;
          let vehicleModelValue = this.vtmForm.controls['vehicleModelValueId']?.value;
          console.log("engineTypeValue", engineTypeValue);
          console.log("transmissionTypeValue", transmissionTypeValue);
          console.log("emissionStandardValue", emissionStandardValue);
          console.log("fuelTypeValue", fuelTypeValue);

          if (engineTypeValue) {
            this.vtmService.engineTypes$.subscribe(data => {
              let engineData = data.filter(item => item['id'] === engineTypeValue);
              const engineValue = engineData[0]?.['value'];
              console.log("engineId", engineValue);
              this.vtmForm.controls['engineTypeId'].setValue(engineValue); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (transmissionTypeValue) {
            this.vtmService.transmissionTypes$.subscribe(data => {
              let transmissionData = data.filter(item => item['id'] === transmissionTypeValue); // Corrected to use transmissionTypeValue
              const transmissionValue = transmissionData[0]?.['value']; // Removed extra index
              console.log("transmissionValue", transmissionValue);
              this.vtmForm.controls['transmissionTypeId'].setValue(transmissionValue); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (emissionStandardValue) {
            this.vtmService.emissionStandards$.subscribe((data: any) => {
              let emissionStandardData = data.filter((item: { [x: string]: any; }) => item['id'] === emissionStandardValue); // Corrected to use emissionStandardValue
              const emissionStandardValueId = emissionStandardData[0]?.['value']; // Removed extra index
              console.log("emissionStandardValue", emissionStandardValueId);
              this.vtmForm.controls['emissionStandardId'].setValue(emissionStandardValueId); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (fuelTypeValue) {
            this.vtmService.fuelTypes$.subscribe((data: any) => {
              console.log("this.fuelType", data);
              let fuelTypeData = data.filter((item: any) => item['id'] === fuelTypeValue); // Corrected to use fuelTypeValue
              const fuelTypeValueId = fuelTypeData[0]?.['value']; // Removed extra index
              console.log("fuelTypeValueId", fuelTypeValueId);
              this.vtmForm.controls['fuelTypeId'].setValue(fuelTypeValueId); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (vehicleCategoryValue) {
            this.vtmService.vehicleCategories$.subscribe((data: any) => {
              let vehicleCategoryData = data.filter((item: any) => item['id'] === vehicleCategoryValue); // Corrected to use vehicleCategoryValue
              const vehicleCategoryValueId = vehicleCategoryData[0]?.['value']; // Removed extra index
              console.log("vehicleCategoryValueId", vehicleCategoryValueId);
              this.vtmForm.controls['categoryId'].setValue(vehicleCategoryValueId); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (vehicleBodyType) {
            this.vtmService.bodyTypes$.subscribe((data: any) => {
              let vehicleBodyData = data.filter((item: any) => item['id'] === vehicleBodyType); // Corrected to use vehicleBodyValue
              const vehicleBodyValueId = vehicleBodyData[0]?.['value']; // Removed extra index
              console.log("vehicleBodyValueId", vehicleBodyValueId);
              this.vtmForm.controls['bodyTypeId'].setValue(vehicleBodyValueId); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          if (vehicleMakeValue) {
            this.vtmService.vehicleMakes$.subscribe((data: any) => {
              let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
              const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
              console.log("vehicleMakeValueId", vehicleMakeValueId);
              this.vtmForm.controls['makeId'].setValue(vehicleMakeValueId); // Use setValue to update
              this.cdr.detectChanges(); // Ensure UI updates

            });
          }

          // if (vehicleModelValue) {
          //   this.vtmService.vehicleModels$.subscribe((data:any) => {
          //     let vehicleModeleData = data.filter((item:any) => item['id'] === vehicleModelValue); // Corrected to use vehicleModeleValue
          //     const vehicleModeleValueId = vehicleModeleData[0]?.['value']; // Removed extra index
          //     console.log("vehicleModeleValueId", vehicleModeleValueId);
          //     this.vtmForm.controls['model'].setValue(vehicleModeleValueId); // Use setValue to update
          //   });
          // }
          setTimeout(() => {
            this.currentactivityObjData = this.vtmForm.value
            console.log("while patchValue getEmployeeMaster formatDates data", this.currentactivityObjData);
            this.cdr.detectChanges();
          }, 500);
          this.cdr.detectChanges();
          this.cdr.markForCheck();
          this.checkVehcileAssign()
          this.getAxleOPtion(this.vtmPatchData?.['axleConfiguration']?.toString().toLowerCase());
          // this.getAxleOPtion(this.vtmForm.controls['axleConfiguration'].value)
          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.vtmService
        .getVehicleTypeMaster(this.data.id)
        .then((vtm: DocumentData | null) => {
          if (!vtm) {
            this.toasterService.error('Vehicle Type Master not found');
          }
          this.vtmPatchData = vtm;
          console.log("vtm", vtm);
          this.vehicleFuelType = vtm?.['vehicleFuelType']
          this.vtmForm.patchValue(vtm as any);

          this.vtmService.bodyTypes$.subscribe(data => {
            console.log("381 bodyTypes", data);
            const categoryId = this.vtmPatchData?.['categoryId'];
            if (categoryId !== undefined) {
              this.bodyTypes = data.filter(item => item['vehicleCategoryId'] === categoryId);
              console.log("Filtered bodyTypes", this.bodyTypes);
            } else {
              this.bodyTypes = [];
            }
          }, error => {
            console.error('Error fetching body types:', error);
          });

          // this.vtmService.vehicleModels$.subscribe(data => {
          //   console.log("385 vehicleModels", data);
          //   const vehicleModelId = this.vtmPatchData?.['makeId'];
          //   if (vehicleModelId !== undefined) {
          //     this.vehicleModel = data.filter(item => item['makeId'] === vehicleModelId);
          //     this.vtmForm.controls['modelId'].setValue(this.vehicleModel[0]?.value);
          //     console.log("Filtered vehicleModels", this.vehicleModel);
          //   } else {
          //     this.vehicleModel = [];
          //   }
          // }, error => {
          //   console.error('Error fetching body types:', error);
          // });

          this.vtmService.vehicleModels$.subscribe(data => {
            console.log("385 vehicleModels", data);
            const vehicleModelId = this.vtmPatchData?.['modelId'];
            if (vehicleModelId !== undefined) {
              // this.vehicleModel = data.filter(item => item['makeId'] === vehicleModelId);
              this.vehicleModel = data.find(item => item['id'] === vehicleModelId);
              this.vtmForm.controls['modelId'].setValue(this.vehicleModel?.value);
              this.cdr.detectChanges(); // Ensure UI updates
              console.log("Filtered vehicleModels", this.vehicleModel);
            } else {
              this.vehicleModel = [];
            }
          }, error => {
            console.error('Error fetching body types:', error);
          });

          let engineTypeValue = this.vtmForm.controls['engineTypeId']?.value;
          let transmissionTypeValue = this.vtmForm.controls['transmissionTypeId']?.value;
          let emissionStandardValue = this.vtmForm.controls['emissionStandardId']?.value;
          let fuelTypeValue = this.vtmForm.controls['fuelTypeId']?.value;
          let vehicleCategoryValue = this.vtmForm.controls['categoryId']?.value;
          let vehicleBodyType = this.vtmForm.controls['bodyTypeId']?.value;
          let vehicleMakeValue = this.vtmForm.controls['makeId']?.value;
          let vehicleModelValue = this.vtmForm.controls['vehicleModelValueId']?.value;

          console.log("engineTypeValue", engineTypeValue);
          console.log("transmissionTypeValue", transmissionTypeValue);
          console.log("emissionStandardValue", emissionStandardValue);
          console.log("fuelTypeValue", fuelTypeValue);

          if (engineTypeValue) {
            this.vtmService.engineTypes$.subscribe(data => {
              let engineData = data.filter(item => item['id'] === engineTypeValue);
              const engineValue = engineData[0]?.['value'];
              console.log("engineId", engineValue);
              this.vtmForm.controls['engineTypeId'].setValue(engineValue); // Use setValue to update
            });
          }

          if (transmissionTypeValue) {
            this.vtmService.transmissionTypes$.subscribe(data => {
              let transmissionData = data.filter(item => item['id'] === transmissionTypeValue); // Corrected to use transmissionTypeValue
              const transmissionValue = transmissionData[0]?.['value']; // Removed extra index
              console.log("transmissionValue", transmissionValue);
              this.vtmForm.controls['transmissionTypeId'].setValue(transmissionValue); // Use setValue to update
            });
          }

          if (emissionStandardValue) {
            this.vtmService.emissionStandards$.subscribe((data: any) => {
              let emissionStandardData = data.filter((item: { [x: string]: any; }) => item['id'] === emissionStandardValue); // Corrected to use emissionStandardValue
              const emissionStandardValueId = emissionStandardData[0]?.['value']; // Removed extra index
              console.log("emissionStandardValue", emissionStandardValueId);
              this.vtmForm.controls['emissionStandardId'].setValue(emissionStandardValueId); // Use setValue to update
            });
          }

          if (fuelTypeValue) {
            this.vtmService.fuelTypes$.subscribe((data: any) => {
              console.log("this.fuelType", data);
              let fuelTypeData = data.filter((item: any) => item['id'] === fuelTypeValue); // Corrected to use fuelTypeValue
              const fuelTypeValueId = fuelTypeData[0]?.['value']; // Removed extra index
              console.log("fuelTypeValueId", fuelTypeValueId);
              this.vtmForm.controls['fuelTypeId'].setValue(fuelTypeValueId); // Use setValue to update
            });
          }

          if (vehicleCategoryValue) {
            this.vtmService.vehicleCategories$.subscribe((data: any) => {
              let vehicleCategoryData = data.filter((item: any) => item['id'] === vehicleCategoryValue); // Corrected to use vehicleCategoryValue
              const vehicleCategoryValueId = vehicleCategoryData[0]?.['value']; // Removed extra index
              console.log("vehicleCategoryValueId", vehicleCategoryValueId);
              this.vtmForm.controls['categoryId'].setValue(vehicleCategoryValueId); // Use setValue to update
            });
          }

          if (vehicleBodyType) {
            this.vtmService.bodyTypes$.subscribe((data: any) => {
              let vehicleBodyData = data.filter((item: any) => item['id'] === vehicleBodyType); // Corrected to use vehicleBodyValue
              const vehicleBodyValueId = vehicleBodyData[0]?.['value']; // Removed extra index
              console.log("vehicleBodyValueId", vehicleBodyValueId);
              this.vtmForm.controls['bodyTypeId'].setValue(vehicleBodyValueId); // Use setValue to update
            });
          }

          if (vehicleMakeValue) {
            this.vtmService.vehicleMakes$.subscribe((data: any) => {
              let vehicleMakeData = data.filter((item: any) => item['id'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
              const vehicleMakeValueId = vehicleMakeData[0]?.['value']; // Removed extra index
              console.log("vehicleMakeValueId", vehicleMakeValueId);
              this.vtmForm.controls['makeId'].setValue(vehicleMakeValueId); // Use setValue to update
            });
          }

          // if (vehicleModelValue) {
          //   this.vtmService.vehicleModels$.subscribe((data:any) => {
          //     let vehicleModeleData = data.filter((item:any) => item['id'] === vehicleModelValue); // Corrected to use vehicleModeleValue
          //     const vehicleModeleValueId = vehicleModeleData[0]?.['value']; // Removed extra index
          //     console.log("vehicleModeleValueId", vehicleModeleValueId);
          //     this.vtmForm.controls['model'].setValue(vehicleModeleValueId); // Use setValue to update
          //   });
          // }
          this.vtmForm.disable();
          this.cdr.markForCheck();
          this.checkVehcileAssign()
          this.getAxleOPtion(this.vtmForm.controls['axleConfiguration'].value?.toString().toLowerCase())
          this.hasChange = false;
          setTimeout(() => {
            this.cdr.detectChanges();
          }, 500);
        });
    }
    else if (this.data.action === 'create') {
      this.vtmForm.reset();
    }
  }


  // subscribeToControlValueChanges(control: AbstractControl, controlName: string) {
  //   const serviceMap : any = {
  //     'category': { observable: this.vtmService.vehicleCategories$, variable: 'vehicleCategory' },
  //     'engineType': { observable: this.vtmService.engineTypes$, variable: 'engineType' },
  //     'transmissionType': { observable: this.vtmService.transmissionTypes$, variable: 'transmissionType' },
  //     'emissionStandard': { observable: this.vtmService.emissionStandards$, variable: 'emissionStandard' },
  //     'axleConfiguration': { observable: this.vtmService.axleConfigurations$, variable: 'axleConfiguration' },
  //     'fuelType': { observable: this.vtmService.fuelTypes$, variable: 'fuelType' },
  //     'make': { observable: this.vtmService.vehicleMakes$, variable: 'vehicleMakes' },
  //     'model': { observable: this.vtmService.vehicleModels$, variable: 'vehicleModels' },
  //   };

  //   control.valueChanges.subscribe(value => {
  //     console.log("value",value);

  //     const { observable, variable } = serviceMap[controlName];
  //     if (observable) {
  //       observable.subscribe((data: any[]) => {
  //         this.state[variable] = this.filterOptions(data, value);
  //         console.log(`Filtered ${controlName}:`, this.state[variable]);
  //       });
  //     }
  //   });
  // }

  // filterOptions(options: any[], value: string): any[] {
  //   if (!value || value.trim() === '') return options; // Handle empty values

  //   const filterValue = value.toLowerCase();
  //   return options.filter(option => 
  //     option['value']?.toLowerCase().includes(filterValue)
  //   );
  // }

  // make sure to destory the editor

  ngAfterViewInit() {
    // if(this.data.action === 'edit' || this.data.action === 'view'  )
    // {
    //   // await this.getOptionId(value);
    //   // this.vtmService.bodyTypes$.subscribe(data => {
    //   //   this.bodyTypes = data.filter(data=>data['vehicleCategoryId'] == this.vtmPatchData?['category']);
    //   //   console.log("bodyTypes", this.bodyTypes);
    //   // })

    // }
    console.log("AtoZ", this.data.action);


    if (this.data.action === 'create') {
      setTimeout(() => {
        this.firstInput?.nativeElement?.focus({ preventScroll: true });
      }, 200);
    }
    this.vtmForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
    // this.vtmForm.controls['fuelType'].valueChanges.subscribe(value => {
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

    //   this.vtmForm.controls['fuelCapacityUnit'].setValue(fuelUnit);
    //   this.vtmForm.controls['avgUnit'].setValue(avgUnit);
    // });
  }

  unitChanged(event: Event) {
    // this.vtmForm.controls['lengthUnit'].setValue(event.value);
    // this.vtmForm.controls['widthUnit'].setValue(event.value);
    const selectedValue = (event.target as HTMLSelectElement).value;

    // Assuming 'lengthUnit' and 'widthUnit' are form control names
    this.vtmForm.controls['lengthUnit'].setValue(selectedValue);
    this.vtmForm.controls['widthUnit'].setValue(selectedValue);
  }

  // async submitVtmForm() {
  //   let newactivityObjData = this.vtmForm.value;
  //   // this.showLoader = true;
  //   // if (this.action === 'create') {
  //   //   let engineTypeValue = this.vtmForm.controls['engineType'].value
  //   //   let transmissionTypeValue = this.vtmForm.controls['transmissionType'].value
  //   //   let emissionStandardValue = this.vtmForm.controls['emissionStandard'].value
  //   //   let fuelTypeValue = this.vtmForm.controls['fuelType'].value
  //   //   if(engineTypeValue)
  //   //   this.vtmService.engineTypes$.subscribe(data=>{
  //   //   let engineData =   data.filter(item=>item['value'] == engineTypeValue)
  //   //   const engineId = engineData[0]?.['id'];
  //   //   console.log("engineId",engineId);
  //   //   this.vtmForm.value.engineType = engineId
  //   //   })
  //   //   if(transmissionTypeValue)
  //   //   this.vtmService.transmissionTypes$.subscribe(data=>{
  //   //   let transmissionData =   data.filter(item=>item['value'] == engineTypeValue)
  //   //   const transmissionId = transmissionData[0][0]?.['id'];
  //   //   console.log("transmissionId",transmissionId);
  //   //   this.vtmForm.value.transmissionType = transmissionId
  //   //   })
  //   //   if(emissionStandardValue)
  //   //   this.vtmService.emissionStandards$.subscribe(data=>{
  //   //   let emissionStandardData =   data.filter(item=>item['value'] == engineTypeValue)
  //   //   const emissionStandardId = emissionStandardData[0][0]?.['id'];
  //   //   console.log("emissionStandardId",emissionStandardId);
  //   //   this.vtmForm.value.emissionStandard = emissionStandardId
  //   //   })
  //   //   if(fuelTypeValue)
  //   //   this.vtmService.fuelTypes$.subscribe(data=>{
  //   //   let fuelTypeValueData =   data.filter(item=>item['value'] == engineTypeValue)
  //   //   const fuelTypeId = fuelTypeValueData[0][0]?.['id'];
  //   //   console.log("fuelTypeValueId",fuelTypeId);
  //   //   this.vtmForm.value.fuelType = fuelTypeId
  //   //   })

  //   //   this.vtmForm.value.category = this.optionId;
  //   //   this.vtmForm.value.bodyType = this.bodyTypeId;
  //   //   this.vtmForm.value.make = this.makeId;
  //   //   this.vtmForm.value.model = this.vehicleModelId;

  //   //   this.createVtmForm();
  //   // } 

  //   let engineTypeValue = this.vtmForm.controls['engineTypeId']?.value;
  //   let transmissionTypeValue = this.vtmForm.controls['transmissionTypeId']?.value;
  //   let emissionStandardValue = this.vtmForm.controls['emissionStandardId']?.value;
  //   let fuelTypeValue = this.vtmForm.controls['fuelTypeId']?.value;
  //   let vehicleCategoryValue = this.vtmForm.controls['categoryId']?.value;
  //   let vehicleBodyType = this.vtmForm.controls['bodyTypeId']?.value;
  //   let vehicleMakeValue = this.vtmForm.controls['makeId']?.value;
  //   let vehicleModelValue = this.vtmForm.controls['modelId']?.value;



  //   if (this.action === 'create') {

  //     if (engineTypeValue) {
  //       this.vtmService.engineTypes$.subscribe(data => {
  //         let engineData = data.filter(item => item['value'] === engineTypeValue);
  //         const engineId = engineData[0]?.['id'];
  //         console.log("engineId", engineId);
  //         this.vtmForm.controls['engineTypeId'].setValue(engineId); // Use setValue to update
  //       });
  //     }

  //     if (transmissionTypeValue) {
  //       this.vtmService.transmissionTypes$.subscribe(data => {
  //         let transmissionData = data.filter(item => item['value'] === transmissionTypeValue); // Corrected to use transmissionTypeValue
  //         const transmissionId = transmissionData[0]?.['id']; // Removed extra index
  //         console.log("transmissionId", transmissionId);
  //         this.vtmForm.controls['transmissionTypeId'].setValue(transmissionId); // Use setValue to update
  //       });
  //     }

  //     if (emissionStandardValue) {
  //       this.vtmService.emissionStandards$.subscribe(data => {
  //         let emissionStandardData = data.filter(item => item['value'] === emissionStandardValue); // Corrected to use emissionStandardValue
  //         const emissionStandardId = emissionStandardData[0]?.['id']; // Removed extra index
  //         console.log("emissionStandardId", emissionStandardId);
  //         this.vtmForm.controls['emissionStandardId'].setValue(emissionStandardId); // Use setValue to update
  //       });
  //     }

  //     if (fuelTypeValue) {
  //       this.vtmService.fuelTypes$.subscribe(data => {
  //         let fuelTypeData = data.filter(item => item['value'] === fuelTypeValue); // Corrected to use fuelTypeValue
  //         const fuelTypeId = fuelTypeData[0]?.['id']; // Removed extra index
  //         console.log("fuelTypeValueId", fuelTypeId);
  //         this.vtmForm.controls['fuelTypeId'].setValue(fuelTypeId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleCategoryValue) {
  //       this.vtmService.vehicleCategories$.subscribe((data: any) => {
  //         let vehicleCategoryData = data.filter((item: any) => item['value'] === vehicleCategoryValue); // Corrected to use vehicleCategoryValue
  //         const vehicleCategoryValueId = vehicleCategoryData[0]?.['id']; // Removed extra index
  //         console.log("vehicleCategoryValueId", vehicleCategoryValueId);
  //         this.vtmForm.controls['categoryId'].setValue(vehicleCategoryValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleBodyType) {
  //       this.vtmService.bodyTypes$.subscribe((data: any) => {
  //         let vehicleBodyData = data.filter((item: any) => item['value'] === vehicleBodyType); // Corrected to use vehicleBodyValue
  //         const vehicleBodyValueId = vehicleBodyData[0]?.['id']; // Removed extra index
  //         console.log("vehicleBodyValueId", vehicleBodyValueId);
  //         this.vtmForm.controls['bodyTypeId'].setValue(vehicleBodyValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleMakeValue) {
  //       this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //         let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //         const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //         console.log("vehicleMakeValueId", vehicleMakeValueId);
  //         this.vtmForm.controls['makeId'].setValue(vehicleMakeValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleModelValue) {
  //       this.vtmService.vehicleModels$.subscribe((data: any) => {
  //         let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //         const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //         console.log("vehicleModeleValueId", vehicleModeleValueId);
  //         this.vtmForm.controls['modelId'].setValue(vehicleModeleValueId); // Use setValue to update
  //       });
  //     }

  //     const makeModelExists = await this.backendService.checkMakeModelExists(
  //       this.vtmForm.controls['makeId'].value,
  //       this.vtmForm.controls['modelId'].value
  //     );
  //     if (makeModelExists) {
  //       this.toasterService.showToasterWithAction(
  //         'Vehicle Type Master Creation Failed. Make and Model already exists',
  //         'Ok'
  //       );
  //       return false;
  //     }
  //     else {
  //       this.createVtmForm();
  //     }
  //     // Set other fields directly
  //     // this.vtmForm.controls['category'].setValue(this.optionId);
  //     // this.vtmForm.controls['bodyType'].setValue(this.bodyTypeId);
  //     // this.vtmForm.controls['make'].setValue(this.makeId);
  //     // this.vtmForm.controls['model'].setValue(this.vehicleModelId);
  //   }

  //   else if (this.action === 'edit') {
  //     if (engineTypeValue) {
  //       this.vtmService.engineTypes$.subscribe(data => {
  //         let engineData = data.filter(item => item['value'] === engineTypeValue);
  //         const engineId = engineData[0]?.['id'];
  //         console.log("engineId", engineId);
  //         this.vtmForm.controls['engineTypeId'].setValue(engineId); // Use setValue to update
  //       });
  //     }

  //     if (transmissionTypeValue) {
  //       this.vtmService.transmissionTypes$.subscribe(data => {
  //         let transmissionData = data.filter(item => item['value'] === transmissionTypeValue); // Corrected to use transmissionTypeValue
  //         const transmissionId = transmissionData[0]?.['id']; // Removed extra index
  //         console.log("transmissionId", transmissionId);
  //         this.vtmForm.controls['transmissionTypeId'].setValue(transmissionId); // Use setValue to update
  //       });
  //     }

  //     if (emissionStandardValue) {
  //       this.vtmService.emissionStandards$.subscribe(data => {
  //         let emissionStandardData = data.filter(item => item['value'] === emissionStandardValue); // Corrected to use emissionStandardValue
  //         const emissionStandardId = emissionStandardData[0]?.['id']; // Removed extra index
  //         console.log("emissionStandardId", emissionStandardId);
  //         this.vtmForm.controls['emissionStandardId'].setValue(emissionStandardId); // Use setValue to update
  //       });
  //     }

  //     if (fuelTypeValue) {
  //       this.vtmService.fuelTypes$.subscribe(data => {
  //         let fuelTypeData = data.filter(item => item['value'] === fuelTypeValue); // Corrected to use fuelTypeValue
  //         const fuelTypeId = fuelTypeData[0]?.['id']; // Removed extra index
  //         console.log("fuelTypeValueId", fuelTypeId);
  //         this.vtmForm.controls['fuelTypeId'].setValue(fuelTypeId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleCategoryValue) {
  //       this.vtmService.vehicleCategories$.subscribe((data: any) => {
  //         let vehicleCategoryData = data.filter((item: any) => item['value'] === vehicleCategoryValue); // Corrected to use vehicleCategoryValue
  //         const vehicleCategoryValueId = vehicleCategoryData[0]?.['id']; // Removed extra index
  //         console.log("vehicleCategoryValueId", vehicleCategoryValueId);
  //         this.vtmForm.controls['categoryId'].setValue(vehicleCategoryValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleBodyType) {
  //       this.vtmService.bodyTypes$.subscribe((data: any) => {
  //         let vehicleBodyData = data.filter((item: any) => item['value'] === vehicleBodyType); // Corrected to use vehicleBodyValue
  //         const vehicleBodyValueId = vehicleBodyData[0]?.['id']; // Removed extra index
  //         console.log("vehicleBodyValueId", vehicleBodyValueId);
  //         this.vtmForm.controls['bodyTypeId'].setValue(vehicleBodyValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleMakeValue) {
  //       this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //         let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //         const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //         console.log("vehicleMakeValueId", vehicleMakeValueId);
  //         this.vtmForm.controls['makeId'].setValue(vehicleMakeValueId); // Use setValue to update
  //       });
  //     }

  //     if (vehicleModelValue) {
  //       this.vtmService.vehicleModels$.subscribe((data: any) => {
  //         let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //         const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //         console.log("vehicleModeleValueId", vehicleModeleValueId);
  //         this.vtmForm.controls['modelId'].setValue(vehicleModeleValueId); // Use setValue to update
  //       });
  //     }
  //     if (newactivityObjData.model === this.currentactivityObjData.model && newactivityObjData.make === this.currentactivityObjData.make) {
  //       this.updateVtmForm(newactivityObjData);
  //     }
  //     else {
  //       if (engineTypeValue) {
  //         this.vtmService.engineTypes$.subscribe(data => {
  //           let engineData = data.filter(item => item['value'] === engineTypeValue);
  //           const engineId = engineData[0]?.['id'];
  //           console.log("engineId", engineId);
  //           this.vtmForm.controls['engineTypeId'].setValue(engineId); // Use setValue to update
  //         });
  //       }

  //       if (transmissionTypeValue) {
  //         this.vtmService.transmissionTypes$.subscribe(data => {
  //           let transmissionData = data.filter(item => item['value'] === transmissionTypeValue); // Corrected to use transmissionTypeValue
  //           const transmissionId = transmissionData[0]?.['id']; // Removed extra index
  //           console.log("transmissionId", transmissionId);
  //           this.vtmForm.controls['transmissionTypeId'].setValue(transmissionId); // Use setValue to update
  //         });
  //       }

  //       if (emissionStandardValue) {
  //         this.vtmService.emissionStandards$.subscribe(data => {
  //           let emissionStandardData = data.filter(item => item['value'] === emissionStandardValue); // Corrected to use emissionStandardValue
  //           const emissionStandardId = emissionStandardData[0]?.['id']; // Removed extra index
  //           console.log("emissionStandardId", emissionStandardId);
  //           this.vtmForm.controls['emissionStandardId'].setValue(emissionStandardId); // Use setValue to update
  //         });
  //       }

  //       if (fuelTypeValue) {
  //         this.vtmService.fuelTypes$.subscribe(data => {
  //           let fuelTypeData = data.filter(item => item['value'] === fuelTypeValue); // Corrected to use fuelTypeValue
  //           const fuelTypeId = fuelTypeData[0]?.['id']; // Removed extra index
  //           console.log("fuelTypeValueId", fuelTypeId);
  //           this.vtmForm.controls['fuelTypeId'].setValue(fuelTypeId); // Use setValue to update
  //         });
  //       }

  //       if (vehicleCategoryValue) {
  //         this.vtmService.vehicleCategories$.subscribe((data: any) => {
  //           let vehicleCategoryData = data.filter((item: any) => item['value'] === vehicleCategoryValue); // Corrected to use vehicleCategoryValue
  //           const vehicleCategoryValueId = vehicleCategoryData[0]?.['id']; // Removed extra index
  //           console.log("vehicleCategoryValueId", vehicleCategoryValueId);
  //           this.vtmForm.controls['categoryId'].setValue(vehicleCategoryValueId); // Use setValue to update
  //         });
  //       }

  //       if (vehicleBodyType) {
  //         this.vtmService.bodyTypes$.subscribe((data: any) => {
  //           let vehicleBodyData = data.filter((item: any) => item['value'] === vehicleBodyType); // Corrected to use vehicleBodyValue
  //           const vehicleBodyValueId = vehicleBodyData[0]?.['id']; // Removed extra index
  //           console.log("vehicleBodyValueId", vehicleBodyValueId);
  //           this.vtmForm.controls['bodyTypeId'].setValue(vehicleBodyValueId); // Use setValue to update
  //         });
  //       }

  //       if (vehicleMakeValue) {
  //         this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //           let vehicleMakeData = data.filter((item: any) => item['value'] === vehicleMakeValue); // Corrected to use vehicleMakeValue
  //           const vehicleMakeValueId = vehicleMakeData[0]?.['id']; // Removed extra index
  //           console.log("vehicleMakeValueId", vehicleMakeValueId);
  //           this.vtmForm.controls['makeId'].setValue(vehicleMakeValueId); // Use setValue to update
  //         });
  //       }

  //       if (vehicleModelValue) {
  //         this.vtmService.vehicleModels$.subscribe((data: any) => {
  //           let vehicleModeleData = data.filter((item: any) => item['value'] === vehicleModelValue); // Corrected to use vehicleModeleValue
  //           const vehicleModeleValueId = vehicleModeleData[0]?.['id']; // Removed extra index
  //           console.log("vehicleModeleValueId", vehicleModeleValueId);
  //           this.vtmForm.controls['modelId'].setValue(vehicleModeleValueId); // Use setValue to update
  //         });
  //       }

  //       const makeModelExists = await this.backendService.checkMakeModelExists(
  //         this.vtmForm.controls['makeId'].value,
  //         this.vtmForm.controls['modelId'].value
  //       );
  //       if (makeModelExists) {
  //         this.toasterService.showToasterWithAction(
  //           'Vehicle Type Master Creation Failed. Make and Model already exists',
  //           'Ok'
  //         );
  //         return false;
  //       }
  //       else {
  //         this.updateVtmForm(newactivityObjData);
  //       }
  //     }
  //   }
  //   return;
  // }

  async submitVtmForm() {
    // newactivityObjData
    const formData = this.vtmForm.value;

    // const updateFieldWithId = async (field: string, service$: Observable<any>) => {
    //   const fieldValue = this.vtmForm.controls[field]?.value;
    //   if (fieldValue) {
    //     const data = await firstValueFrom(service$);
    //     const matchedItem = data.find((item: any) => item.value === fieldValue);
    //     if (matchedItem?.id) {
    //       this.vtmForm.controls[field].setValue(matchedItem.id);
    //     }
    //   }
    // };

    // const mappings = [
    //   { field: 'engineTypeId', service$: this.vtmService.engineTypes$ },
    //   { field: 'transmissionTypeId', service$: this.vtmService.transmissionTypes$ },
    //   { field: 'emissionStandardId', service$: this.vtmService.emissionStandards$ },
    //   { field: 'fuelTypeId', service$: this.vtmService.fuelTypes$ },
    //   { field: 'categoryId', service$: this.vtmService.vehicleCategories$ },
    //   { field: 'bodyTypeId', service$: this.vtmService.bodyTypes$ },
    //   { field: 'makeId', service$: this.vtmService.vehicleMakes$ },
    //   { field: 'modelId', service$: this.vtmService.vehicleModels$ }
    // ];

    // for (const { field, service$ } of mappings) {
    //   await updateFieldWithId(field, service$);
    // }

    if (this.action === 'create') {
      // Check if make and model combination already exists
      const makeId = this.vtmForm.controls['makeId'].value.toUpperCase().trim();
      const modelId = this.vtmForm.controls['modelId'].value.toUpperCase().trim();

      const updateFieldWithId = async (field: string, service$: Observable<any>) => {
        const fieldValue = this.vtmForm.controls[field]?.value;
        if (fieldValue) {
          const data = await firstValueFrom(service$);
          const matchedItem = data.find((item: any) => item.value === fieldValue);
          if (matchedItem?.id) {
            this.vtmForm.controls[field].setValue(matchedItem.id);
          }
        }
      };

      const mappings = [
        { field: 'engineTypeId', service$: this.vtmService.engineTypes$ },
        { field: 'transmissionTypeId', service$: this.vtmService.transmissionTypes$ },
        { field: 'emissionStandardId', service$: this.vtmService.emissionStandards$ },
        { field: 'fuelTypeId', service$: this.vtmService.fuelTypes$ },
        { field: 'categoryId', service$: this.vtmService.vehicleCategories$ },
        { field: 'bodyTypeId', service$: this.vtmService.bodyTypes$ },
        { field: 'makeId', service$: this.vtmService.vehicleMakes$ },
        { field: 'modelId', service$: this.vtmService.vehicleModels$ }
      ];

      for (const { field, service$ } of mappings) {
        await updateFieldWithId(field, service$);
      }
      this.createVtmForm(); // Call the create method


    } else if (this.action === 'edit') {
      if (formData.make === this.currentactivityObjData.make && formData.model === this.currentactivityObjData.model) {
        const updateFieldWithId = async (field: string, service$: Observable<any>) => {
          const fieldValue = this.vtmForm.controls[field]?.value;
          if (fieldValue) {
            const data = await firstValueFrom(service$);
            const matchedItem = data.find((item: any) => item.value === fieldValue);
            if (matchedItem?.id) {
              this.vtmForm.controls[field].setValue(matchedItem.id);
            }
          }
        };

        const mappings = [
          { field: 'engineTypeId', service$: this.vtmService.engineTypes$ },
          { field: 'transmissionTypeId', service$: this.vtmService.transmissionTypes$ },
          { field: 'emissionStandardId', service$: this.vtmService.emissionStandards$ },
          { field: 'fuelTypeId', service$: this.vtmService.fuelTypes$ },
          { field: 'categoryId', service$: this.vtmService.vehicleCategories$ },
          { field: 'bodyTypeId', service$: this.vtmService.bodyTypes$ },
          { field: 'makeId', service$: this.vtmService.vehicleMakes$ },
          { field: 'modelId', service$: this.vtmService.vehicleModels$ }
        ];

        for (const { field, service$ } of mappings) {
          await updateFieldWithId(field, service$);
        }
        this.updateVtmForm(formData); // Call the update method for editing
      }
      else {
        const makeId = this.vtmForm.controls['makeId'].value;
        const modelId = this.vtmForm.controls['modelId'].value;

        const makeModelExists = await this.backendService.checkMakeModelExists(makeId, modelId);
        if (makeModelExists) {
          this.toasterService.showToasterWithAction(
            'Vehicle Type Master Creation Failed. Make and Model already exists',
            'Ok'
          );
          return false;
        }
        else {
          const updateFieldWithId = async (field: string, service$: Observable<any>) => {
            const fieldValue = this.vtmForm.controls[field]?.value;
            if (fieldValue) {
              const data = await firstValueFrom(service$);
              const matchedItem = data.find((item: any) => item.value === fieldValue);
              if (matchedItem?.id) {
                this.vtmForm.controls[field].setValue(matchedItem.id);
              }
            }
          };

          const mappings = [
            { field: 'engineTypeId', service$: this.vtmService.engineTypes$ },
            { field: 'transmissionTypeId', service$: this.vtmService.transmissionTypes$ },
            { field: 'emissionStandardId', service$: this.vtmService.emissionStandards$ },
            { field: 'fuelTypeId', service$: this.vtmService.fuelTypes$ },
            { field: 'categoryId', service$: this.vtmService.vehicleCategories$ },
            { field: 'bodyTypeId', service$: this.vtmService.bodyTypes$ },
            { field: 'makeId', service$: this.vtmService.vehicleMakes$ },
            { field: 'modelId', service$: this.vtmService.vehicleModels$ }
          ];

          for (const { field, service$ } of mappings) {
            await updateFieldWithId(field, service$);
          }
          this.updateVtmForm(formData);
        }
      }
    }

    return true;
  }


  AddNewOption(e: any) {
    // console.log("event.target.value", e.target.value);
    const optionTitle = e.target.value;


  }

  appOptionForm(optionTitle: string, collectionName: string, showmodal: string, width: string, height: string, maxWidth: string, maxHeight: string) {
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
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
    }

    const dialogRef = this.dialog.open(
      AddOptionComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
      this.vtmService.getVehicleCategories();
      // this.vtmForm.controls['bodyType'].setValue(null)
    });
  }

  getOptionId(data: any) {
    console.log("vehicleCategoryId", data);
    this.optionId = data;
    this.vtmService.getBodyTypes(this.optionId)
    this.vtmService.bodyTypes$.subscribe(data => {
      // this.bodyTypes = data.filter(data=>data['id'] == this.optionId);
      this.bodyTypes = data;
      this.copybodyTypes = this.bodyTypes;
      this.bodyTypeId = this.bodyTypes[0]?.id;
      console.log("bodyType By Id Data", this.bodyTypes);

    })
  }

  getOptionIdModel(data: any) {
    console.log("getOptionIdModel", data);
    let filterData = this.vehicleModel.find((item: any) => {
      return item.id = data;
    })
    console.log("modleId By Id Data", filterData);
    this.vtmForm.patchValue({ modelId: filterData.value })
    this.validateVehicleType()

  }


  getOptionIdMake(data: any) {
    console.log("vehicleMakeId", data);
    this.makeId = data;
    this.vtmService.vehicleModels(this.makeId)
    this.vtmService.vehicleModels$.subscribe(data => {
      this.vehicleModel = data;
      this.copyVehicleModelData = this.vehicleModel;
      this.vehicleModelId = this.vehicleModel[0]?.id;
      console.log("vehicleModel", this.vehicleModel);
    })
  }

  getEngineType(data: any) {
    console.log("vehicleMakeId", data);
    this.getEngineType = data;
  }

  optionValueData(data: any) {
    console.log("vehicleCategoryId", data);
    this.optionValue = data;
  }

  // manageOptionForm(optionTitle: string, collectionName: string){
  //   const dialogConfig = new MatDialogConfig();
  //   // dialogConfig.scrollStrategy = this.scrollStrategy;
  //   dialogConfig.width = '50vw';
  //   dialogConfig.height = '80vh';
  //   dialogConfig.maxWidth = '50vw';
  //   dialogConfig.maxHeight = '80vh';
  //   dialogConfig.enterAnimationDuration = '225ms';
  //   dialogConfig.exitAnimationDuration = '225ms';
  //   dialogConfig.disableClose = true;
  //   dialogConfig.data = {
  //     title: optionTitle,
  //     collection: collectionName,
  //   };

  //   const dialogRef = this.dialog.open(
  //     AddOptionComponent,
  //     dialogConfig
  //   );

  //   dialogRef.afterClosed().subscribe(result => {
  //     console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
  //     this.vtmForm.controls['bodyType'].setValue(null)
  //   });
  // }


  createVtmForm() {
    console.log("this.vtmForm.value", this.vtmForm.value);
    this.vtmService
      .createVehicleTypeMaster(<VehicleTypeMaster>this.vtmForm.value, this.data)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetVtmForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  updateVtmForm(newactivityObjData: any) {
    console.log("this.vtmForm update.value", this.vtmForm.value);
    // let activityCompareData = {
    //   newactivityObjData:newactivityObjData,
    //   currentactivityObjData:this.currentactivityObjData
    // }
    this.vtmService
      .updateVehicleTypeMaster(
        this.data.id,
        <VehicleTypeMaster>this.vtmForm.value, newactivityObjData, this.currentactivityObjData
      )
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.resetVtmForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetVtmForm() {
    this.vtmForm.reset();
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
      this.vtmForm.reset()
    }
  }



  checkVehcileAssign() {
    let axleConfiguration = this.vtmForm.controls['axleConfiguration'].value;
    this.vtmService.getAllVehicleTypeMaster().subscribe((data) => {
      let filterData = data.find((x: any) => x.axleConfiguration === axleConfiguration);
      if (filterData) {
        this.vtmService.checkVehcileAssign(filterData['id']).then((data) => {
          this.disableAxle = data;
        })
      }
    })
  }

  async getAxleOPtion(event: any) {
    console.log("event getAxleImage", event);
    this.vtmService.getAxleImage(event).then((data: any) => {
      console.log("axle Data", data);
      this.axleData = data;
      this.axleImage = data?.image;
      console.log("axleImage", this.axleImage);
      if (event == '0x2') {
        this.vtmForm.controls['driverAxle'].setValidators(null);
      } else {
        this.vtmForm.controls['driverAxle'].setValidators(Validators.required);
      }
      this.vtmForm.controls['driverAxle'].updateValueAndValidity();

      this.cdr.detectChanges();
    })
  }

  onOptionSelected(event: any) {
    console.log("Fuel Type event", event);
    console.log("this.fuelType", this.fuelType);
    this.vtmService.fuelTypes$.subscribe(data => {
      let filterData = data.find(data => data['id'] == event)
      this.vtmForm.controls['fuelTypeId'].setValue(filterData!['value'])
      if (filterData!['value'] == "Diesel") {
        this.vehicleFuelType = "Ltr";
      }
      if (filterData!['value'] == "Petrol") {
        this.vehicleFuelType = "Ltr";
      }
      if (filterData!['value'] == "CNG") {
        this.vehicleFuelType = "Kg";
      }
      if (filterData!['value'] == "Electric") {
        this.vehicleFuelType = "Kw";
      }
      this.vtmForm.controls['vehicleFuelType'].setValue(this.vehicleFuelType)
    })
  }

  onOptionSelectedCat(catId: any) {
    console.log("catId", catId);
    let catName = this.vehicleCategory.find((item: any) => item.id === catId)?.value
    console.log("catName", catName);
    this.vtmForm.controls['categoryId'].setValue(catName)
  }

  // checkInvalidCategory(value: any, data: any) {
  //   // let val = value?.toUpperCase()?.trim()
  //   if (value) {
  //     const isInvalid = this.validationService.checkInvalidData(value, data);
  //     if (isInvalid) {
  //       return true;
  //     } else {
  //       return false;
  //     }
  //   } else {
  //     return false;
  //   }
  // }


  checkInvalidCategory(value: any, data: any, control: any) {
    if (value && data && control) {
      control?.markAsTouched();
      return this.validationService.checkInvalidData(value, data);
    }
    return false;
  }

}
