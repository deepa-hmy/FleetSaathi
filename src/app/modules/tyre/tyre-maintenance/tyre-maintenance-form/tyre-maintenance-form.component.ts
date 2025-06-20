import { Component, ElementRef, EventEmitter, Inject, Input, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { Editor, Toolbar } from 'ngx-editor';
import { firstValueFrom, forkJoin } from 'rxjs';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreMaintenanceService } from '../tyre-maintenance.service';
import { TyreMaintenance } from 'src/app/shared/interfaces/tyre/tyre-maintenance';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { TyreEntryFormComponent } from '../../tyre-entry/tyre-entry-form/tyre-entry-form.component';
import { TyreRetreadingFormComponent } from '../../tyre-retreading/tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../../tyre-retreading/tyre-retreading.service';
import { TyreSizeService } from '../../tyre-size/tyre-size.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as moment from 'moment';

@Component({
  selector: 'app-tyre-maintenance-form',
  templateUrl: './tyre-maintenance-form.component.html',
  styleUrls: ['./tyre-maintenance-form.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class TyreMaintenanceFormComponent {
  action: string;
  showLoader = false;
  currentLife: any;
  selectedTyre: any;
  TyreMaintenanceForm: FormGroup;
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
  filteredServiceProvodes: any[]
  vendors: any[]
  filteredsentBy: any[];
  currentactivityObjData: any
  loggedInUserId: string | undefined = '';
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
  maintenanceType = [{ value: "Patching" }, { value: "Wheel alignment & balancing" }, { value: "Repairs" }, { value: "Others" }];
  allMaintenanceType = [{ value: "Patching" }, { value: "Wheel alignment & balancing" }, { value: "Repairs" }, { value: "Others" }];

  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    public dialog: MatDialog,
    public tyreRetreadingService: TyreRetreadingService,
    private validationService: ValidationService,
    public createFormDialogRef: MatDialogRef<TyreEntryFormComponent>,
    private tyreEntryService: TyreEntryService,
    private vendorMasterService: VendorMasterService,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    public authService: AuthService,
    private tyreMaintenanceSerice: TyreMaintenanceService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("data from parent", this.data);


    this.action = 'create';
    this.hasChange = false;
    this.TyreMaintenanceForm = this.fb.group({
      tyreId: [null, Validators.compose([Validators.required])],
      refId: [null, Validators.compose([])],
      maintenanceDate: [new Date(), Validators.compose([Validators.required])],
      maintenanceType: [null, Validators.compose([Validators.required])],
      serviceProviderId: [null, Validators.compose([Validators.required])],
      maintenanceCost: [0, Validators.compose([Validators.required])],
      notes: [null, Validators.compose([])],

      treadDepth: [null, [Validators.min(0)]],
      inflationPressure: [null, [Validators.min(0)]],
      beforeFix: [[], Validators.compose([])],
      afterFix: [[], Validators.compose([])]
    });
  }

  tyreSelected(event: any) {
    console.log("tyreSelected", event);
    this.selectedTyre = event
    this.TyreMaintenanceForm.controls['tyreId'].setValue(event.id)
  }

  tyreDeSelect(event: any) {
    console.log("tyreDeSelect", event);
    this.TyreMaintenanceForm.controls['tyreId'].setValue(null)
  }

  filterOptions(options: any[], value: string, field: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    return options.filter(option =>
      option[field].toLowerCase().includes(filterValue)
    );
  }

  ngOnInit(): void {
    this.initializeData()
    this.editor = new Editor();

    const tyreControl = this.TyreMaintenanceForm.get('tyreId');
    const driverControl = this.TyreMaintenanceForm.get('sentBy');
    const vendorControl = this.TyreMaintenanceForm.get('serviceProviderId');
    const maintenanceTypeControl = this.TyreMaintenanceForm.get('maintenanceType');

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
        this.filteredServiceProvodes = this.filterOptions(this.vendors, value, 'vendorName')
      })
    }
    if (maintenanceTypeControl) {
      maintenanceTypeControl.valueChanges.subscribe((value) => {
        if (value !== null || value !== undefined || value !== '')
          this.maintenanceType = this.filterOptions(this.allMaintenanceType, value, 'value')
        else
          this.maintenanceType = this.allMaintenanceType
      })
    }
  }

  async initializeData() {
    console.log('initialoizer called');
    forkJoin({
      locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize("Active")),
      // tyreEntry: firstValueFrom(this.tyreEntryService.getAllTyreEntry('Active')),
      tyreEntry: firstValueFrom(await this.tyreMaintenanceSerice.getFilteredTyres('Active')),
      // tyreEntry: this.tyreMaintenanceSerice.getFilteredTyres('Active'),
      // suppliers: this.vendorMasterService.getServiceCenterVendorMaster('garage', 'Active'),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('serviceCenter', 'Active'),
    }).subscribe(
      async (results) => {

        console.log("res123", results);


        this.locationMaster = results.locationMaster as LocationMaster[]
        this.tyreBrands = results.tyreBrands;
        this.tyreModals = results.tyreModals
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

        this.tyreEntry = itemArray as TyreEntry[]
        this.filteredTyreEntry = itemArray



        console.log("filteredTyreEntry", this.filteredTyreEntry);
        this.filteredServiceProvodes = results.suppliers
        this.vendors = results.suppliers


        console.log('res123', results);
        if (this.data.action === 'edit') {
          setTimeout(() => {
            this.currentactivityObjData = this.TyreMaintenanceForm.value
          }, 500);
          this.handlePatchData()
        } else if (this.data.action === 'view') {
          this.TyreMaintenanceForm.disable();
          this.handlePatchData()
        } else {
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
    this.tyreMaintenanceSerice
      .getTyreMaintenance(this.data.id)
      .then((TyreMaintenanceData: DocumentData | null) => {
        console.log("TyreMaintenanceData", TyreMaintenanceData);


        if (!TyreMaintenanceData) {
          this.toasterService.error('Tyre Retreading Entry not found');
        }
        this.formatDates(TyreMaintenanceData)
        this.TyreMaintenanceForm.patchValue(TyreMaintenanceData as any);
        this.selectedTyre = this.tyreEntry.find(
          (x: any) => x.id == TyreMaintenanceData!['tyreId']
        );
        const vendor = this.vendors?.find(
          (x: any) => x.id == TyreMaintenanceData!['serviceProviderId']
        )
        this.TyreMaintenanceForm.patchValue({ serviceProviderId: vendor?.vendorName });

        this.TyreMaintenanceForm.patchValue({ tyreId: this.selectedTyre.id });
        this.hasChange = false;
      });
  }

  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    if (this.data.action === 'create') {
      setTimeout(() => {

        this.autoInput1?.nativeElement.focus({ preventScroll: true });
      }, 200);
    }
    this.TyreMaintenanceForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  formatDates(tyreRetreading: any) {
    tyreRetreading!['maintenanceDate'] = tyreRetreading!['maintenanceDate'] && tyreRetreading!['maintenanceDate'] instanceof Timestamp
      ? tyreRetreading!['maintenanceDate'].toDate()
      : tyreRetreading!['maintenanceDate'],
      'dd/MM/yyyy',
      'en-US';
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  submitTyreRetreadingForm() {
    let newactivityObjData = this.TyreMaintenanceForm.value;

    const vendorName = this.TyreMaintenanceForm?.value?.serviceProviderId
    const vendor = this.vendors.find((x) => x.vendorName === vendorName)
    this.TyreMaintenanceForm?.controls['serviceProviderId'].setValue(vendor?.id)

    console.log("form", this.TyreMaintenanceForm.value);
    if (this.action === 'create') {
      this.createTyreRetreading();
    } else if (this.action === 'edit') {
      this.updateTyreRetreading(newactivityObjData);
    }
  }

  createTyreRetreading() {
    const payload: TyreMaintenance = this.TyreMaintenanceForm.value;
    payload.tyreId = this.selectedTyre?.id;

    this.convertMomentToDate(payload)
    this.tyreMaintenanceSerice
      .createTyreMaintenance(<TyreMaintenance>payload, this.selectedTyre?.tyreId)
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

  async updateTyreRetreading(newactivityObjData: any) {
    const payload: TyreMaintenance = this.TyreMaintenanceForm.value;
    payload.beforeFix = payload.beforeFix.map(String);
    payload.afterFix = payload.afterFix.map(String);


    console.log("beforeFix Type Check:", payload.beforeFix.map((item: any) => typeof item));
    console.log("afterFix Type Check:", payload.afterFix.map((item: any) => typeof item));

    console.log("payload", payload);
    this.showLoader = true;
    this.convertMomentToDate(payload)
    this.convertMomentToDate(newactivityObjData)
    this.tyreMaintenanceSerice
      .updateTyreMaintenance(this.data.id, this.selectedTyre!.tyreId, <TyreMaintenance>payload,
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
    this.TyreMaintenanceForm.reset();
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

  triggerFileUpload() {
    this.openUploadFileDialog('200ms', '100ms');
  }

  openUploadFileDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    console.log("this.TyreMaintenanceForm.value", this.TyreMaintenanceForm.value);
    console.log("this.TyreMaintenanceForm issueType", this.TyreMaintenanceForm.value.maintenanceType);

    const dialogConfig = new MatDialogConfig();
    dialogConfig.maxWidth = '60dvw';
    dialogConfig.maxHeight = '90dvh';
    dialogConfig.minWidth = '60dvw';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      object: {
        beforeFix: this.TyreMaintenanceForm.value.beforeFix,
        afterFix: this.TyreMaintenanceForm.value.afterFix,
      },
      data: {
        module: 'tyre',
        page: 'Tyre Maintenance',
        documentId: this.data && this.data.id ? this.data.id : null,
        vehicleId: this.TyreMaintenanceForm.value.tyreId,
        uploadedBy: this.loggedInUserId,
        action: this.action,
      },
      tags: [
        'Tyre Maintenance',

        this.selectedTyre.tyreId,
        this.TyreMaintenanceForm.value.maintenanceType ? this.TyreMaintenanceForm.value.maintenanceType : null,
        new Date(),
      ],
    };
    const dialogRef = this.dialog.open(NewFileManagerComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log("After closed FileManager", result);
      console.log("After closed TyreMaintenanceForm", this.TyreMaintenanceForm.value);

      this.TyreMaintenanceForm.patchValue({
        beforeFix: result.beforeFix ? result.beforeFix.map(String) : [],
      });
      this.TyreMaintenanceForm.patchValue({
        afterFix: result.afterFix ? result.afterFix.map(String) : [],
      });
      console.log("After closed patch TyreMaintenanceForm", this.TyreMaintenanceForm.value);
    });
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        if (obj[prop] instanceof moment) {
          obj[prop] = obj[prop].toDate();
        } else if (typeof obj[prop] === 'object') {
          this.convertMomentToDate(obj[prop]);
        }
      }
    }
  }
}
