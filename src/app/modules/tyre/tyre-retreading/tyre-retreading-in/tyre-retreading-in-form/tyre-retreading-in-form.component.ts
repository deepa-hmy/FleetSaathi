import { Component, ElementRef, EventEmitter, Inject, Input, Output, ViewChild } from '@angular/core';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { FormGroup, FormBuilder, Validators, ValidationErrors } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatDialogRef, MatDialog, MAT_DIALOG_DATA, MatDialogConfig } from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { forkJoin, firstValueFrom } from 'rxjs';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreRetreadingIn, TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { TyreEntryFormComponent } from '../../../tyre-entry/tyre-entry-form/tyre-entry-form.component';
import { TyreEntryService } from '../../../tyre-entry/tyre-entry.service';
import { TyreSizeService } from '../../../tyre-size/tyre-size.service';
import { TyreRetreadingFormComponent } from '../../tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../../tyre-retreading.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import * as moment from 'moment';

@Component({
  selector: 'app-tyre-retreading-in-form',
  templateUrl: './tyre-retreading-in-form.component.html',
  styleUrls: ['./tyre-retreading-in-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TyreRetreadingInFormComponent {
  action: string;
  showLoader = false;
  currentLife: any;
  selectedTyre: any;
  TyreRetreadingInForm: FormGroup;
  // TyreRetreadingOutForm: FormGroup;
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
  today = new Date();
  tyreEntry: TyreEntry[];
  allTyreEntry: TyreEntry[];
  filteredTyreEntry: TyreEntry[];
  empData: EmployeeMaster[];
  filteredRetreadManufacturer: any[]
  vendors: any[]
  filteredsentBy: any[];
  currentactivityObjData: any

  // tyreRetreadOutData: TyreRetreadingOut[]

  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vendorMaster: VendorMaster[] = [];
  tyreBrands: import("@angular/fire/firestore").DocumentData[];
  tyreModals: import("@angular/fire/firestore").DocumentData[];

  tyreRetreadOutData: any[];
  tyreRetreadOutEntry: any;

  @Input() inputData = '';
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;
  retreadingStatus = ["Completed", "Partially completed", "In-complete"];
  allRetreadingStatus = ["Completed", "Partially completed", "In-complete"];

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    public dialog: MatDialog,
    public tyreRetreadingService: TyreRetreadingService,
    private validationService: ValidationService,
    public createFormDialogRef: MatDialogRef<TyreEntryFormComponent>,
    private tyreEntryService: TyreEntryService,
    private employeeMasterService: EmployeeMasterService,
    private vendorMasterService: VendorMasterService,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    private backendService: BackendService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data from parent", this.data);
    //Create form based on VehicleTypeMaster interface
    this.TyreRetreadingInForm = this.fb.group({
      retreadingInDate: [new Date(), Validators.compose([Validators.required])],
      retreadingOutDate: [null, Validators.compose([Validators.required])],
      sentBy: [null, Validators.compose([Validators.required])],
      retreadvendorId: [null, Validators.compose([Validators.required])],
      treadDepth: [null, [Validators.required, Validators.min(0)]],
      tyreId: [null, Validators.compose([Validators.required])],
      lifeAfterRetread: [null, Validators.compose([Validators.required])],
      // estimatedLife: [null, Validators.compose([Validators.required, Validators.min(0)])],
      retreadCost: [null, Validators.compose([Validators.required])],
      notes: [null, Validators.compose([])],
      refId: [null, Validators.compose([])],

      retreadOutId: [null, Validators.compose([])],
      retreadOutNotes: [null, Validators.compose([])],
      retreadingStatus: ['Completed', Validators.compose([])],

      // retreadvendorId: [null, Validators.compose([Validators.required])],
      // sentBy: [null, Validators.compose([Validators.required])],
      // retreadingOutDate: [null, Validators.compose([Validators.required])],
      // locationId: [null, Validators.compose([Validators.required])],
    }, {
      validators: this.endDateValidator
    });

    if (this.data?.page === 'out' || this.data?.page === 'in') {
      this.TyreRetreadingInForm.get('retreadvendorId')?.disable();
      this.TyreRetreadingInForm.get('sentBy')?.disable();
      this.TyreRetreadingInForm.get('retreadingOutDate')?.disable();
      this.TyreRetreadingInForm.get('retreadOutNotes')?.disable();
    }
  }

  // initializeData() {
  //   console.log('initialoizer called');
  //   forkJoin({
  //     locationMaster: this.locationMasterService.getFilteredLocationMaster(),
  //     tyreBrands: this.tyreEntryService.getTyreBrands(),
  //     tyreModals: this.tyreEntryService.getModelsFromTyreEntry(),
  //     vehicleMaster: this.backendService.getAllVehicleMasterOfLoggedInUser(),
  //     tyreSizeData: this.tyreSizeService.getAllTyreSize("Active"),
  //     tyreEntry: this.tyreRetreadingService.getFilteredTyres()

  //   }).subscribe(
  //     (results) => {
  //       console.log("result called");

  //       this.locationMaster = results.locationMaster as LocationMaster[];
  //       this.tyreBrands = results.tyreBrands;
  //       this.tyreModals = results.tyreModals
  //       this.vehicleMaster = results.vehicleMaster as VehicleMaster[]
  //       this.tyreSizeData = results.tyreSizeData as TyreSize[]
  //       this.tyreEntry = results.tyreEntry as TyreEntry[];

  //       console.log('res123', results);
  //       // this.getDataSource();

  //       if (this.data.action === 'edit') {
  //         setTimeout(() => {
  //           this.currentactivityObjData = this.TyreRetreadingInForm.value
  //         }, 500);
  //         this.action = 'edit';
  //         this.tyreRetreadingService
  //           .getTyreRetreading(this.data.id)
  //           .then((TyreRetreadingOut: DocumentData | null) => {
  //             if (!TyreRetreadingOut) {
  //               this.toasterService.error('Tyre Retreading Entry not found');
  //             }

  //             this.formatDates(TyreRetreadingOut);
  //             this.TyreRetreadingInForm.patchValue(TyreRetreadingOut as any);
  //             const tyre = this.tyreEntry.find(
  //               (x: any) => x.id == TyreRetreadingOut!['tyre']
  //             )?.tyreId;
  //             this.TyreRetreadingInForm.patchValue({ tyre: tyre });
  //             this.hasChange = false;
  //           });
  //       } else if (this.data.action === 'view') {
  //         this.action = 'view';
  //         this.tyreRetreadingService
  //           .getTyreRetreading(this.data.id)
  //           .then((TyreRetreadingOut: DocumentData | null) => {
  //             if (!TyreRetreadingOut) {
  //               this.toasterService.error('Tyre Retreading Entry not found');
  //             }
  //             this.TyreRetreadingInForm.patchValue(TyreRetreadingOut as any);
  //             const tyre = this.tyreEntry.find(
  //               (x: any) => x.id == TyreRetreadingOut!['tyre']
  //             )?.tyreId;
  //             this.TyreRetreadingInForm.patchValue({ tyre: tyre });
  //             this.TyreRetreadingInForm.disable();
  //             this.hasChange = false;
  //           });
  //       }
  //     },
  //     (error) => {
  //       console.error('Error initializing data:', error);
  //     }
  //   );
  // }

isFormCompletelyValid(): boolean {
  const controls = this.TyreRetreadingInForm.controls;

  // Loop through every field in form
  return Object.keys(controls).every(key => {
    const control = controls[key];
    // ✅ Ignore disabled controls
    if (control.disabled) return true;
    // ✅ Required fields must have value & be valid
    return control.valid && control.value !== null && control.value !== '';
  });
}



  endDateValidator(form: FormGroup): ValidationErrors | null {
    const start = form.get('retreadingOutDate')?.value;
    const end = form.get('retreadingInDate')?.value;

    // console.log("endDateValidator called", start, end);

    if (start && end) {
      const startDate = new Date(start).setHours(0, 0, 0, 0); // Normalize to 00:00:00
      const endDate = new Date(end).setHours(0, 0, 0, 0); // Normalize to 00:00:00

      return endDate < startDate ? { endDateInvalid: true } : null;
    }

    return null;
  }

  tyreSelected(event: any) {
    console.log("tyreSelected", event);
    this.selectedTyre = event
    this.TyreRetreadingInForm.controls['tyreId'].setValue(event.id)


    const tyreData = this.tyreRetreadOutData?.find((x) => x.tyreId === this.selectedTyre?.id && !x.isRetreaded)
    this.tyreRetreadOutEntry = tyreData
    console.log("tyre", tyreData);
    this.formatDates(tyreData, 'retreadingOutDate')
    // const tyreRetreatOut = this.tyreRetreadingService.getTyreRetreadingOutByTyreId(tyre?.id)?.subscribe((data) => {
    //   return data
    // })


    this.currentLife = this.selectedTyre?.projectedLife
    const emp = this.empData?.find((x) => x['id'] === tyreData?.sentBy)
    const vendor = this.vendors?.find((x) => x?.['id'] === tyreData?.retreadvendorId)
    // const size = this.tyreSizeData?.find((x) => x?.['id'] === tyre?.size)
    // const location = this.locationMaster?.find((x) => x?.['id'] === tyre?.tyreLocation)


    // this.TyreRetreadingInForm.patchValue({ lifeAfterRetread: lifeAfterRetread });

    // const retreadvendorId = this.TyreRetreadingInForm?.get('retreadvendorId')
    // const sentBy = this.TyreRetreadingInForm?.get('sentBy')
    // const retreadingOutDate = this.TyreRetreadingInForm?.get('retreadingOutDate')
    // const locationId = this.TyreRetreadingInForm?.get('locationId')


    this.TyreRetreadingInForm.patchValue({ retreadvendorId: vendor?.['vendorName'] });
    // this.TyreRetreadingInForm.patchValue({ sentBy: modal?.['value'] });
    this.TyreRetreadingInForm.patchValue({ sentBy: emp?.['name'] });
    this.TyreRetreadingInForm.patchValue({ retreadingOutDate: tyreData?.retreadingOutDate });
    this.TyreRetreadingInForm.patchValue({ retreadOutId: tyreData?.id });
    this.TyreRetreadingInForm.patchValue({ retreadOutNotes: tyreData?.notes });

  }

  tyreDeSelect(event: any) {
    console.log("tyreDeSelect", event);
    this.TyreRetreadingInForm.controls['tyreId'].setValue(null)
    this.resetTyreRetreadingForm()


  }

  filterOptions(options: any[], value: string, field: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    return options.filter(option =>
      option[field].toLowerCase().includes(filterValue)
    );
  }

  ngOnInit(): void {
    // console.log('on init called');
    // this.locationMasterService.getFilteredLocationMaster().subscribe(
    //   (data) => console.log('LocationMaster data:', data),
    //   (error) => console.error('Error in LocationMaster:', error),
    //   () => console.log('LocationMaster completed')
    // );
    this.initializeData()
    this.editor = new Editor();

    const tyreControl = this.TyreRetreadingInForm.get('tyreId');
    const driverControl = this.TyreRetreadingInForm.get('sentBy');
    const vendorControl = this.TyreRetreadingInForm.get('retreadvendorId');
    const statusControl = this.TyreRetreadingInForm.get('retreadingStatus');

    if (tyreControl) {
      tyreControl.valueChanges.subscribe((value) => {
        this.filteredTyreEntry = this.filterOptions(this.tyreEntry, value, 'tyreId')
      })
    }
    if (driverControl) {
      driverControl.valueChanges.subscribe((value) => {
        this.filteredsentBy = this.filterOptions(this.empData, value, 'name')
      })
    }
    if (vendorControl) {
      vendorControl.valueChanges.subscribe((value) => {
        this.filteredRetreadManufacturer = this.filterOptions(this.vendors, value, 'vendorName')
      })
    }
    if (statusControl) {
      statusControl.valueChanges.subscribe((value) => {
        if (value !== null || value !== undefined || value !== '')
          this.retreadingStatus = this.allRetreadingStatus.filter((x) => x.toLowerCase()?.includes(value?.toLowerCase()))
        else
          this.retreadingStatus = this.allRetreadingStatus
      })
    }
  }

  initializeData() {
    console.log('initialoizer called');
    forkJoin({
      // locationMaster: this.locationMasterService.getFilteredLocationMaster(),
      // tyreBrands: this.tyreEntryService.getTyreBrands(),
      // tyreModals: this.tyreEntryService.getModelsFromTyreEntry(),
      // vehicleMaster: this.backendService.getAllVehicleMasterOfLoggedInUser(),
      // tyreSizeData: this.tyreSizeService.getAllTyreSize("Active"),
      // tyreEntry: this.tyreRetreadingService.getFilteredTyres()
      locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      // vehicleMaster: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize("Active")),
      tyreEntry: firstValueFrom(this.tyreRetreadingService.getFilteredTyres("Active")),
      empData: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster('Active', 'employee')),
      // suppliers: firstValueFrom(this.vendorMasterService.getFilteredVendorMaster()),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres', 'Active'),
      tyreRetreadOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned"))

    }).subscribe(
      async (results) => {

        console.log("res123", results);


        this.locationMaster = results.locationMaster as LocationMaster[]
        this.tyreBrands = results.tyreBrands;
        this.tyreModals = results.tyreModals
        // this.vehicleMaster = results.vehicleMaster as VehicleMaster[]
        this.tyreSizeData = results.tyreSizeData as TyreSize[]

        const itemArray = results.tyreEntry.map((item: any) => {
          const location = this.locationMaster.find((tyre: any) => tyre.id === item.tyreLocation);
          item['location'] = location ? location.locationName : null;

          const brand = this.tyreBrands.find((brand: any) => brand.id === item.brandId);
          item['brand'] = brand ? brand['value'] : null;

          const model = this.tyreModals.find((brand: any) => brand.id === item.modelId);
          item['model'] = model ? model['value'] : null;

          const size = this.tyreSizeData.find((size: any) => size.id === item.size);
          item['tyreSize'] = size ? size['sizeCode'] : null;

          return item;
        });

        this.tyreEntry = itemArray.filter((x) => {
          return results.tyreRetreadOut.some((y) => y['tyreId'] === x['id']);
        }) as TyreEntry[];
        this.allTyreEntry = itemArray as TyreEntry[];
        // this.filteredTyreEntry = itemArray.filter((x) => {
        //   let tyreData = results.tyreRetreadOut.some((y) => (
        //     y['tyreId'] !== x['id']
        //   ))
        //   return tyreData
        // }) as TyreEntry[];

        this.filteredTyreEntry = itemArray.filter((x) => {
          return results.tyreRetreadOut.some((y) => y['tyreId'] === x['id']);
        }) as TyreEntry[];



        console.log("filteredTyreEntry", this.filteredTyreEntry);


        this.empData = results.empData as EmployeeMaster[];
        this.filteredsentBy = results.empData as EmployeeMaster[];

        this.filteredRetreadManufacturer = results.suppliers
        this.vendors = results.suppliers

        this.tyreRetreadOutData = results.tyreRetreadOut
        // this.tyreRetreadOutData = results.tyreRetreadOut

        console.log('res123', results);
        // this.getDataSource();

        if (this.data.action === 'edit') {
          setTimeout(() => {
            this.currentactivityObjData = this.TyreRetreadingInForm.value
          }, 500);
          this.handlePatchData()
        } else if (this.data.action === 'view') {
          this.TyreRetreadingInForm.disable();
          this.handlePatchData()
        } else if (this.data.action === 'create') {
          this.action = 'create'; //  FIX: ensure action is set
          if (this.data?.selectedTyre) {
            const tyre = this.allTyreEntry.find((x) => x.id === this.data?.selectedTyre)
            this.tyreSelected(tyre)
          }
        }
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  handlePatchData() {
    this.action = this.data.action
    this.tyreRetreadingService
      .getTyreRetreadingIn(this.data.id)
      .then((TyreRetreadingOut: DocumentData | null) => {
        console.log("TyreRetreadingOut", TyreRetreadingOut);


        if (!TyreRetreadingOut) {
          this.toasterService.error('Tyre Retreading Entry not found');
        }
        this.formatDates(TyreRetreadingOut, 'retreadingInDate')
        this.TyreRetreadingInForm.patchValue(TyreRetreadingOut as any);


        this.TyreRetreadingInForm.patchValue({
          estimatedLife: TyreRetreadingOut?.['estimatedLife'] ?? TyreRetreadingOut?.['lifeAfterRetread'] ?? ''
        });

        this.selectedTyre = this.allTyreEntry.find(
          (x: any) => x.id == TyreRetreadingOut!['tyreId']
        );


        this.TyreRetreadingInForm.patchValue({ tyreId: this.selectedTyre.id });

        this.patchDisabledData()
        // this.TyreRetreadingInForm.patchValue({ retreadvendorId: vendor?.vendorName });
        this.hasChange = false;
      });
  }


  async patchDisabledData() {

    const retreadoutId = this.TyreRetreadingInForm?.controls['retreadOutId']?.value
    this.tyreRetreadingService.getTyreRetreadingOut(retreadoutId).then((data) => {
      console.log("out data", data);
      this.formatDates(data, 'retreadingOutDate')

      const driver = this.empData?.find(
        (x: any) => x.id == data!['sentBy']
      )

      const vendor = this.vendors?.find(
        (x: any) => x.id == data!['retreadvendorId']
      )

      // this.onOptionSelected(undefined, tyre)


      this.TyreRetreadingInForm.patchValue({ sentBy: driver?.name });
      this.TyreRetreadingInForm.patchValue({ retreadingOutDate: data?.['retreadingOutDate'] });
      this.TyreRetreadingInForm.patchValue({ retreadvendorId: vendor?.vendorName });
      this.TyreRetreadingInForm.patchValue({ retreadOutNotes: data?.['notes'] });
    })



  }

  // initializeData() {
  //   console.log('initializer called');

  //   const locationMaster$ = this.locationMasterService.getFilteredLocationMaster();
  //   const tyreBrands$ = this.tyreEntryService.getTyreBrands();
  //   const tyreModals$ = this.tyreEntryService.getModelsFromTyreEntry();
  //   const vehicleMaster$ = this.backendService.getAllVehicleMasterOfLoggedInUser();
  //   const tyreSizeData$ = this.tyreSizeService.getAllTyreSize("Active");
  //   const tyreEntry$ = this.tyreRetreadingService.getFilteredTyres();

  //   // Log before subscription
  //   console.log('Observables initialized:', {
  //     locationMaster$, tyreBrands$, tyreModals$, vehicleMaster$, tyreSizeData$, tyreEntry$
  //   });

  //   forkJoin({
  //     locationMaster: locationMaster$,
  //     tyreBrands: tyreBrands$,
  //     tyreModals: tyreModals$,
  //     vehicleMaster: vehicleMaster$,
  //     tyreSizeData: tyreSizeData$,
  //     tyreEntry: tyreEntry$
  //   }).subscribe(
  //     (results) => {
  //       console.log('ForkJoin successful:', results);
  //       this.locationMaster = results.locationMaster as LocationMaster[];
  //       this.tyreBrands = results.tyreBrands;
  //       this.tyreModals = results.tyreModals;
  //       this.vehicleMaster = results.vehicleMaster as VehicleMaster[];
  //       this.tyreSizeData = results.tyreSizeData as TyreSize[];
  //       this.tyreEntry = results.tyreEntry as TyreEntry[];
  //       this.filteredTyreEntry = results.tyreEntry as TyreEntry[];

  //       console.log('res123', results);
  //     },
  //     (error) => {
  //       console.error('Error in forkJoin:', error);
  //     }
  //   );
  // }


  // getTyreEntries() {
  //   this.tyreRetreadingService.getFilteredTyres().subscribe(data => {
  //     console.log("tyres", data);

  //     this.tyreEntry = data as TyreEntry[];
  //     this.filteredTyreEntry = data as TyreEntry[];

  //   });
  // }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.autoInput1?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.TyreRetreadingInForm.valueChanges.subscribe(value => {
      // this.hasChange = Object.keys(initialValue).some(key => this.form.value[key] !=
      //                   initialValue[key])
      this.hasChange = true;
    });
    //     setTimeout(() => {
    //   console.log(" Form Valid:", this.TyreRetreadingInForm.valid);
    //   console.log(" Form Errors:", this.TyreRetreadingInForm.errors);
    //   console.log(" Form Values:", this.TyreRetreadingInForm.value);
    // }, 1500);
    // console.log("🧩 Action Mode:", this.action);
    // console.log("🧩 Form Valid:", this.TyreRetreadingInForm.valid);
    console.log("🧩 Form Value:", this.TyreRetreadingInForm.value);
    // console.log("Form Valid:", this.TyreRetreadingInForm.valid);
    console.log("Action:", this.action);
    // console.log("Enabled Controls:", Object.keys(this.TyreRetreadingInForm.controls)
      // .filter(key => !this.TyreRetreadingInForm.get(key)?.disabled));

  }

  // formatDates(tyreRetreading: any) {
  //   tyreRetreading!['retreadingInDate'] = !!tyreRetreading!['retreadingInDate']
  //     ? tyreRetreading!['retreadingInDate'].toDate()
  //     : null;
  // }

  formatDates(tyreRetreading: any, field: string) {
    tyreRetreading![field] = tyreRetreading![field] && tyreRetreading![field] instanceof Timestamp
      ? tyreRetreading![field].toDate()
      : tyreRetreading![field],
      'dd/MM/yyyy',
      'en-US';
    // tyreRetreading!['retreadingInDate'] = tyreRetreading!['retreadingInDate'] && tyreRetreading!['retreadingInDate'] instanceof Timestamp
    //   ? tyreRetreading!['retreadingInDate'].toDate()
    //   : tyreRetreading!['retreadingInDate'],
    //   'dd/MM/yyyy',
    //   'en-US';
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  async onOptionSelected(
    event?: MatAutocompleteSelectedEvent,
    tyreId?: any
  ) {
    const tempValue = event?.option.value || tyreId;
    // if (controlName === 'tyreId') {

    const tyre = this.allTyreEntry.find((x: any) => x.tyreId == tempValue);


    // const lifeAfterRetread = this.tyreEntry.find((x: any) => x.id == tempValue)?.estimatedLife;
    // this.TyreRetreadingInForm.patchValue({ tyre: tyre });
    // if (this.tyreRetreadingService.getTyreRetreadingOutByTyreId(tyre?.id)) {
    //   const tyreData = await firstValueFrom(this.tyreRetreadingService.getTyreRetreadingOutByTyreId(tyre?.id)!);
    //   console.log("tyreRetreadOut", tyreData);
    // }

    const tyreData = this.tyreRetreadOutData.find((x) => x.tyreId === tyre?.id)
    this.tyreRetreadOutEntry = tyreData
    console.log("tyre", tempValue, tyre, tyreData);
    this.formatDates(tyreData, 'retreadingOutDate')
    // const tyreRetreatOut = this.tyreRetreadingService.getTyreRetreadingOutByTyreId(tyre?.id)?.subscribe((data) => {
    //   return data
    // })


    this.currentLife = tyre?.projectedLife
    const emp = this.empData?.find((x) => x['id'] === tyreData?.sentBy)
    const vendor = this.vendors?.find((x) => x?.['id'] === tyreData?.retreadvendorId)
    // const size = this.tyreSizeData?.find((x) => x?.['id'] === tyre?.size)
    // const location = this.locationMaster?.find((x) => x?.['id'] === tyre?.tyreLocation)


    // this.TyreRetreadingInForm.patchValue({ lifeAfterRetread: lifeAfterRetread });

    // const retreadvendorId = this.TyreRetreadingInForm?.get('retreadvendorId')
    // const sentBy = this.TyreRetreadingInForm?.get('sentBy')
    // const retreadingOutDate = this.TyreRetreadingInForm?.get('retreadingOutDate')
    // const locationId = this.TyreRetreadingInForm?.get('locationId')


    this.TyreRetreadingInForm.patchValue({ retreadvendorId: vendor?.['vendorName'] });
    // this.TyreRetreadingInForm.patchValue({ sentBy: modal?.['value'] });
    this.TyreRetreadingInForm.patchValue({ sentBy: emp?.['name'] });
    this.TyreRetreadingInForm.patchValue({ retreadingOutDate: tyreData?.retreadingOutDate });
    this.TyreRetreadingInForm.patchValue({ retreadOutId: tyreData?.id });

    // console.log("formData", this.TyreRetreadingInForm);

  }

  // public filterTyre(event: any) {
  //   if (event.target.value == null || event.target.value == undefined || event.target.value == '') {
  //     this.filteredTyreEntry = this.tyreEntry
  //   }

  //   const filterValue = event.target.value.toLowerCase();
  //   console.log("value", filterValue);

  //   // if (filterValue !== '' && filterValue !== null && filterValue !== undefined) {
  //   //   // this.filteredTyreEntry = this.tyreEntry.filter(option => option.id.toLowerCase().includes(filterValue));
  //   // }
  //   this.filteredTyreEntry = this.tyreEntry.filter(option => option.tyreId.toLowerCase().includes(filterValue));
  //   // this.filteredTyreEntry = this.tyreEntry;
  // }

  // public filtersentBy(event: any) {
  //   const filterValue = event.target.value.toLowerCase();
  // }

  // public filterRetreadManufacturer(event: any) {
  //   const filterValue = event.target.value.toLowerCase();
  //   console.log(filterValue);

  // }

  // async updateRetreadingAllForm() {
  //   console.log("formdata", this.TyreRetreadingInForm.value);

  //   let empName = this.TyreRetreadingInForm.value?.sentBy
  //   let empId = this.empData.find((x) => x.name === empName)?.id

  //   let vendorName = this.TyreRetreadingInForm.value?.retreadvendorId
  //   let vendor = this.vendors.find((x) => x.vendorName === vendorName)?.id

  //   let outId = this.TyreRetreadingInForm.controls['retreadOutId']?.value

  //   let outData = {
  //     'sentBy': empId,
  //     'retreadvendorId': vendor,
  //     'retreadingOutDate': this.TyreRetreadingInForm.controls['retreadingOutDate'].value,
  //   }

  //   let inData = {
  //     "retreadingInDate": this.TyreRetreadingInForm.controls['retreadingInDate'].value,
  //     "treadDepth": this.TyreRetreadingInForm.controls['treadDepth'].value,
  //     "lifeAfterRetread": this.TyreRetreadingInForm.controls['lifeAfterRetread'].value,
  //     "retreadCost": this.TyreRetreadingInForm.controls['retreadCost'].value,
  //     "notes": this.TyreRetreadingInForm.controls['notes'].value,
  //     "retreadOutId": "GyCmOD86hG8tDZcUbRej",
  //     "retreadingStatus": this.TyreRetreadingInForm.controls['retreadingStatus'].value
  //   }

  //   console.log("outData", outData);


  //   await this.backendService.updateSpecificKey('tyreRetreadingOut', outId, outData).then(() => {
  //     console.log("out data updated");
  //   })
  //   await this.backendService.updateSpecificKey('tyreRetreadingIn', this.data?.id, inData).then(() => {
  //     console.log("in data updated");
  //   })

  // }

  async updateRetreadingAllForm() {
    try {
      this.showLoader = true;
      console.log("Form Data:", this.TyreRetreadingInForm.value);

      const empName = this.TyreRetreadingInForm.value?.sentBy;
      const empId = this.empData.find((x) => x.name === empName)?.id;

      const vendorName = this.TyreRetreadingInForm.value?.retreadvendorId;
      const vendorId = this.vendors.find((x) => x.vendorName === vendorName)?.id;

      const outId = this.TyreRetreadingInForm.controls['retreadOutId']?.value;

      const outData = {
        sentBy: empId,
        retreadvendorId: vendorId,
        retreadingOutDate: this.TyreRetreadingInForm.controls['retreadingOutDate'].value,
        notes: this.TyreRetreadingInForm.controls['retreadOutNotes'].value,
      };

      const inData = {
        retreadingInDate: this.TyreRetreadingInForm.controls['retreadingInDate'].value,
        treadDepth: this.TyreRetreadingInForm.controls['treadDepth'].value,
        lifeAfterRetread: this.TyreRetreadingInForm.controls['lifeAfterRetread'].value,
        retreadCost: this.TyreRetreadingInForm.controls['retreadCost'].value,
        notes: this.TyreRetreadingInForm.controls['notes'].value,
        retreadOutId: outId, // Use the actual `outId` instead of a hardcoded value.
        retreadingStatus: this.TyreRetreadingInForm.controls['retreadingStatus'].value,
      };

      console.log("Out Data:", outData);
      console.log("In Data:", inData);

      await Promise.all([
        this.backendService.updateSpecificKey('tyreRetreadingOut', outId, outData),
        this.backendService.updateSpecificKey('tyreRetreadingIn', this.data?.id, inData),
      ]).then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreRetreadingForm();
          this.toasterService.success('Tyre Retread Updated');
          this.dialogRef.close();
        }
      })
        .catch(() => {
          this.showLoader = false;
        });;

      console.log("Both updates completed successfully!");
    } catch (error) {
      console.error("Error updating retreading data:", error);
    }
    //  console.log(" Update button clicked!");
    console.log("Form Valid:", this.TyreRetreadingInForm.valid);
    console.log("Form Errors:", this.TyreRetreadingInForm.errors);
    console.log("Form Values:", this.TyreRetreadingInForm.value);
  }

  checkFormFieldValidity(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);

      if (control) {
          if (control.disabled) {
        console.log(`⚙️ ${key} is disabled (ignored in validation)`);
        return;
      }
        if (control.valid) {
          console.log(`✅ ${key} is valid`);
        } else {
          console.warn(`❌ ${key} is invalid`, control.errors);
        }
      }
    });
  }


  submitTyreRetreadingForm() {
    // console.log("Submit button clicked!", this.TyreRetreadingInForm.getRawValue());
    this.checkFormFieldValidity(this.TyreRetreadingInForm);
    let newactivityObjData = JSON.parse(JSON.stringify(this.TyreRetreadingInForm.getRawValue()));
    this.showLoader = true;

    this.TyreRetreadingInForm.removeControl('retreadvendorId');
    this.TyreRetreadingInForm.removeControl('sentBy');
    this.TyreRetreadingInForm.removeControl('retreadingOutDate');
    this.TyreRetreadingInForm.removeControl('retreadOutNotes');



    // const driverName = this.TyreRetreadingInForm?.value?.sentBy
    // const driver = this.empData.find((x) => x.name === driverName)
    // this.TyreRetreadingInForm?.controls['sentBy'].setValue(driver?.id)

    // const vendorName = this.TyreRetreadingInForm?.value?.retreadvendorId
    // const vendor = this.vendors.find((x) => x.vendorName === vendorName)
    // this.TyreRetreadingInForm?.controls['retreadvendorId'].setValue(vendor?.id)


    // const tyreId = this.TyreRetreadingInForm?.value?.tyreId
    // const tyre = this.tyreEntry.find((x) => x.tyreId === tyreId)
    // this.TyreRetreadingInForm?.controls['tyreId'].setValue(tyre?.id)

    console.log("form", this.TyreRetreadingInForm.getRawValue);
    // const driverName = this.TyreRetreadingInForm?.value?.sendBy
    // const driver = this.empData.find((x) => x.name === driverName)
    // this.TyreRetreadingInForm?.controls['sendBy'].setValue(driver?.id)

    if (this.data.action === 'create') {
      this.createTyreRetreading();
    } else if (this.data.action === 'edit') {
      this.updateTyreRetreading(newactivityObjData);
    }
  }

  createTyreRetreading() {
    const payload: TyreRetreadingIn = this.TyreRetreadingInForm.getRawValue();
    // const tyre = this.allTyreEntry.find(
    //   (x: any) => x.tyreId == payload.tyreId
    // )
    payload.tyreId = this.selectedTyre?.id;
    this.convertMomentToDate(payload)
    console.log("payload", payload);

    this.tyreRetreadingService
      .createTyreRetreadingIn(<TyreRetreadingIn>payload, this.selectedTyre?.tyreId)
      .then(success => {
        this.showLoader = false;
        if (success) {

          this.tyreRetreadingService.changeIsRetreadStatusByTyreId(this.tyreRetreadOutEntry?.id, true)
          this.resetTyreRetreadingForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  async updateTyreRetreading(newactivityObjData: any) {
    const payload: TyreRetreadingOut = this.TyreRetreadingInForm.getRawValue();
    // const tyre = this.allTyreEntry.find(
    //   (x: any) => x.tyreId == payload.tyreId
    // )
    payload.tyreId = this.selectedTyre?.id;
    if (this.currentactivityObjData?.tyreId !== payload?.tyreId) {
      let updatedData = { 'status': 'RetreadOut' }
      await this.backendService.updateSpecificKey('tyreEntry', this.currentactivityObjData?.tyreId, updatedData)
    }
    this.showLoader = true;
    this.convertMomentToDate(payload)
    this.convertMomentToDate(newactivityObjData)

    this.tyreRetreadingService
      .updateTyreRetreadingIn(this.data.id, this.selectedTyre!.tyreId, <TyreRetreadingIn>this.TyreRetreadingInForm.getRawValue(),
        newactivityObjData, this.currentactivityObjData
      )
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetTyreRetreadingForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetTyreRetreadingForm() {
    this.TyreRetreadingInForm.reset();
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
}
