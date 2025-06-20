import { Component, ElementRef, EventEmitter, Inject, Input, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Editor, Toolbar } from 'ngx-editor';
import { ToasterService } from 'src/app/shared/services/toaster.service';
// import { TyreRetreadingService } from '../tyre-retreading.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { DocumentData, Timestamp } from '@angular/fire/firestore';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { TyreRetreadingFormComponent } from '../../tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../../tyre-retreading.service';
import { forkJoin, firstValueFrom } from 'rxjs';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { TyreEntryFormComponent } from '../../../tyre-entry/tyre-entry-form/tyre-entry-form.component';
import { TyreEntryService } from '../../../tyre-entry/tyre-entry.service';
import { TyreSizeService } from '../../../tyre-size/tyre-size.service';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { MatOptionSelectionChange } from '@angular/material/core';
import * as moment from 'moment';


@Component({
  selector: 'app-tyre-retreading-out-form',
  templateUrl: './tyre-retreading-out-form.component.html',
  styleUrls: ['./tyre-retreading-out-form.component.scss']
})
export class TyreRetreadingOutFormComponent {
  action: string;
  showLoader = false;
  currentLife: any;
  TyreRetreadingOutForm: FormGroup;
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
  employeeData: EmployeeMaster[];
  filteredRetreadManufacturer: any[]
  vendors: any[]
  filteredsentBy: any[];
  currentactivityObjData: any;
  selectedTyre: any;

  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vendorMaster: VendorMaster[] = [];
  tyreBrands: import("@angular/fire/firestore").DocumentData[];
  tyreModals: import("@angular/fire/firestore").DocumentData[];

  tyreRetreadOutData: any[];
  // selectedTyreEntry: TyreEntry
  emp: EmployeeMaster | null

  @Input() inputData = '';
  @Input() modelData: DocumentData;
  @Output() formData = new EventEmitter<any>();

  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  @ViewChild('firstInput') firstInput: ElementRef;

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

    this.action = 'create';
    this.hasChange = false;
    this.TyreRetreadingOutForm = this.fb.group({
      retreadingOutDate: [new Date(), Validators.compose([Validators.required])],
      tyreId: [null, Validators.compose([Validators.required])],
      retreadvendorId: [null, Validators.compose([Validators.required])],
      sentBy: [null, Validators.compose([Validators.required])],
      notes: [null, Validators.compose([])],
      isRetreaded: [false, Validators.compose([])],
      refId: [false, Validators.compose([])]
    });
  }

  filterOptions(options: any[], value: string, field: string): any[] {
    if (value === null) return options;
    const filterValue = value?.toLowerCase();
    return options.filter(option =>
      option[field].toLowerCase().includes(filterValue)
    );
  }

  ngOnInit(): void {
    this.initializeData();
    this.editor = new Editor();

    this.setupValueChangeSubscriptions();
  }

  setupValueChangeSubscriptions(): void {
    const controls = {
      tyreId: this.TyreRetreadingOutForm.get('tyreId'),
      sentBy: this.TyreRetreadingOutForm.get('sentBy'),
      retreadvendorId: this.TyreRetreadingOutForm.get('retreadvendorId'),
    };

    if (controls.tyreId) {
      controls.tyreId.valueChanges.subscribe(value => {
        this.filteredTyreEntry = this.filterOptions(this.tyreEntry, value, 'tyreId');
      });
    }

    if (controls.sentBy) {
      controls.sentBy.valueChanges.subscribe(value => {
        this.filteredsentBy = this.filterOptions(this.employeeData, value, 'name');
      });
    }

    if (controls.retreadvendorId) {
      controls.retreadvendorId.valueChanges.subscribe(value => {
        this.filteredRetreadManufacturer = this.filterOptions(this.vendors, value, 'vendorName');
        console.log("filteredRetreadManufacturer", this.filteredRetreadManufacturer);

      });
    }
  }


  initializeData() {
    forkJoin({
      locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize()),
      tyreEntry: firstValueFrom(this.tyreRetreadingService.getFilteredTyres("Active")),
      employeeData: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster('Active', 'employee')),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres', 'Active'),
      tyreRetreadOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned"))
    }).subscribe(
      (results) => {
        console.log("Initialization Results:", results);

        this.locationMaster = results.locationMaster as LocationMaster[];
        this.tyreBrands = results.tyreBrands;
        this.tyreModals = results.tyreModals;
        this.tyreSizeData = results.tyreSizeData as TyreSize[];
        this.employeeData = results.employeeData as EmployeeMaster[];
        this.filteredsentBy = results.employeeData;
        this.filteredRetreadManufacturer = results.suppliers;

        console.log("filteredRetreadManufacturer", this.filteredRetreadManufacturer);

        this.vendors = results.suppliers;
        this.tyreRetreadOutData = results.tyreRetreadOut;

        const itemArray = results.tyreEntry.map((item: any) => ({
          ...item,
          location: this.locationMaster.find((tyre) => tyre.id === item.tyreLocation)?.locationName || null,
          brand: this.tyreBrands.find((brand) => brand['id'] === item.brandId)?.['value'] || null,
          model: this.tyreModals.find((model) => model['id'] === item.modelId)?.['value'] || null,
          tyreSize: this.tyreSizeData.find((size) => size.id === item.size)?.sizeCode || null
        }));

        const isNotRetreaded = (x: any) => !results.tyreRetreadOut.some((y) => y['tyreId'] === x.id);
        this.tyreEntry = itemArray.filter(isNotRetreaded);
        this.allTyreEntry = itemArray;
        this.filteredTyreEntry = this.tyreEntry;

        console.log("Filtered Tyre Entry:", this.filteredTyreEntry);

        if (this.data.action === 'edit' || this.data.action === 'view') {
          setTimeout(() => {
            this.currentactivityObjData = this.TyreRetreadingOutForm.value;
          }, 500);
          this.handlePatchData();
          if (this.data.action === 'view') {
            this.TyreRetreadingOutForm.disable();
          }
        }
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }


  handlePatchData() {
    this.action = this.data.action;

    this.tyreRetreadingService.getTyreRetreadingOut(this.data.id).then((TyreRetreading: DocumentData | null) => {
      console.log("TyreRetreading:", TyreRetreading);

      if (!TyreRetreading) {
        this.toasterService.error('Tyre Retreading Entry not found');
        return;
      }

      this.formatDates(TyreRetreading);

      this.TyreRetreadingOutForm.patchValue({
        ...TyreRetreading,
        tyreId: TyreRetreading['tyreId'],
        sentBy: this.employeeData?.find((emp) => emp.id === TyreRetreading['sentBy'])?.name || null,
        retreadvendorId: this.vendors?.find((vendor) => vendor.id === TyreRetreading['retreadvendorId'])?.vendorName || null
      });

      this.selectedTyre = this.allTyreEntry.find((x) => x.id === TyreRetreading['tyreId']) || null;
      this.emp = this.employeeData?.find((x) => x.id === TyreRetreading['sentBy']) || null;

      this.onOptionSelected(undefined, this.selectedTyre?.id);

      this.hasChange = false;

      console.log("Form after patching:", this.TyreRetreadingOutForm.value);
    }).catch((error) => {
      console.error("Error fetching Tyre Retreading data:", error);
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
    this.TyreRetreadingOutForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  formatDates(tyreRetreading: any) {
    tyreRetreading!['retreadingOutDate'] = tyreRetreading!['retreadingOutDate'] && tyreRetreading!['retreadingOutDate'] instanceof Timestamp
      ? tyreRetreading!['retreadingOutDate'].toDate()
      : tyreRetreading!['retreadingOutDate'],
      'dd/MM/yyyy',
      'en-US';
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  onOptionSelected(event?: MatAutocompleteSelectedEvent, tyreId?: any): void {
    const tempValue = event?.option.value || tyreId;
    const tyre = this.allTyreEntry.find((x: any) => x.tyreId === tempValue);

    if (!tyre) {
      console.warn("Tyre not found:", tempValue);
      return;
    }

    this.currentLife = tyre.projectedLife;
    console.log("Selected Tyre:", tempValue, tyre, this.currentLife);

    const brand = this.tyreBrands?.find((x) => x['id'] === tyre.brandId)?.['value'] || null;
    const modal = this.tyreModals?.find((x) => x['id'] === tyre.modelId && x['tyreBrandId'] === tyre.brandId)?.['value'] || null;
    const size = this.tyreSizeData?.find((x) => x.id === tyre.size)?.sizeCode || null;
    const location = this.locationMaster?.find((x) => x.id === tyre.tyreLocation)?.locationName || null;

    this.TyreRetreadingOutForm.patchValue({
      brandId: brand,
      modalId: modal,
      sizeId: size,
      locationId: location
    });
  }

  onEmpSelected(emp: EmployeeMaster, event: MatOptionSelectionChange) {
    if (event.isUserInput) {
      this.emp = emp;
      console.log("Selected Employee:", this.emp);
    }
  }



  tyreSelected(event: any) {
    console.log("tyreSelected", event);
    this.selectedTyre = event
    this.TyreRetreadingOutForm.controls['tyreId'].setValue(event.id)

  }

  tyreDeSelect(event: any) {
    console.log("tyreDeSelect", event);
    this.TyreRetreadingOutForm.controls['tyreId'].setValue(null)


  }

  submitTyreRetreadingForm() {
    this.showLoader = true;

    const formData = { ...this.TyreRetreadingOutForm.value };

    formData.sentBy = this.emp?.id || null;

    const vendor = this.vendors.find((x) => x.vendorName === formData.retreadvendorId);
    formData.retreadvendorId = vendor?.id || null;

    this.TyreRetreadingOutForm.patchValue({
      sentBy: formData.sentBy,
      retreadvendorId: formData.retreadvendorId
    });

    console.log("Submitting Form:", formData);

    this.action === 'create' ? this.createTyreRetreading() : this.updateTyreRetreading(formData);
  }


  createTyreRetreading() {
    const payload: TyreRetreadingOut = this.TyreRetreadingOutForm.value;
    payload.tyreId = this.selectedTyre?.id || null;
    console.log("formData", payload);
    this.convertMomentToDate(payload);
    this.tyreRetreadingService
      .createTyreRetreadingOut(<TyreRetreadingOut>payload, this.selectedTyre.tyreId)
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



    const payload: TyreRetreadingOut = this.TyreRetreadingOutForm.value;
    payload.tyreId = this.selectedTyre?.id || null;
    console.log("data", this.currentactivityObjData, payload);

    if (this.currentactivityObjData?.tyreId !== payload?.tyreId) {
      let updatedData = { 'status': 'InStock' }
      await this.backendService.updateSpecificKey('tyreEntry', this.currentactivityObjData?.tyreId, updatedData)
    }


    this.showLoader = true;
    this.tyreRetreadingService
      .updateTyreRetreadingOut(this.data.id, this.selectedTyre?.tyreId, <TyreRetreadingOut>this.TyreRetreadingOutForm.value,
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
    this.TyreRetreadingOutForm.reset();
  }

  close(status?: string) {
    if (this.hasChange) {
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
