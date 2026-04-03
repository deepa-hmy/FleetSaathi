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
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { DocumentData } from '@angular/fire/firestore';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import {
  Observable,
  debounceTime,
  distinctUntilChanged,
  map,
  startWith,
} from 'rxjs';
import { MatSelectChange } from '@angular/material/select';
import { NewFileManagerComponent } from 'src/app/shared/components/file-manager/file-manager.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreInspectionService } from '../tyre-inspection.service';
import { TyreInspection } from 'src/app/shared/interfaces/tyre/tyre-inspection';
import { TyreEntryService } from '../../tyre-entry/tyre-entry.service';

@Component({
  selector: 'app-tyre-inspection-form',
  templateUrl: './tyre-inspection-form.component.html',
  styleUrls: ['./tyre-inspection-form.component.scss']
})
export class TyreInspectionFormComponent {

  action: string;
  showLoader = false;
  tyreInspectionForm: FormGroup;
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
  radioOptions: string;
  isChecked: any = false;
  locationType = 'warehouse';
  purchaseTypes = [
    { value: 'new', viewValue: 'New' },
    { value: 'used', viewValue: 'Used' },
    { value: 'retreaded', viewValue: 'Retreaded' },
  ];

  brands: TyreEntry[];
  tyreSizeData: TyreSize[];
  locationMaster: LocationMaster[];
  vendorMaster: VendorMaster[];
  vehicleMaster: VehicleMaster[];
  model: TyreEntry[];
  tyreEntry: TyreEntry[];
  filteredTyreEntry: TyreEntry[];
  tyreBrands: any[] = [];
  tyreModals: any[] = [];
  allModal: any[] = [];

  brandIdControl: FormControl;
  modelIdControl: FormControl;

  tyreBrandId: string = '';

  today = new Date();
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput4') autoInput4: ElementRef;
  @ViewChild('autoInput5') autoInput5: ElementRef;
  @ViewChild('autoInput6') autoInput6: ElementRef;

  filteredBrands: any[];
  filteredSuppliers: any[];
  filteredLocations: Observable<any[]>;
  filteredSize: Observable<TyreSize[]>;
  filteredModel: TyreEntry[];
  selectedServiceProviderId: any;
  currentTyreInspection: any;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public dialogRef: MatDialogRef<TyreInspectionFormComponent>,
    public dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private cdRef: ChangeDetectorRef,
    private tyreInspectionService: TyreInspectionService,
    public tyreEntryService: TyreEntryService
  ) {

    console.log("data from parent", this.data);


    this.action = 'create';
    this.hasChange = false;
    //Create form based on VehicleTypeMaster interface
    // this.tyreInspectionForm = this.fb.group({
    //   brand: [null, Validators.compose([Validators.required])],
    //   model: [null, Validators.compose([Validators.required])],
    //   size: [null, Validators.compose([Validators.required])],
    //   tyre: [null, Validators.compose([Validators.required])],
    //   inspectionDate: [new Date(), Validators.compose([Validators.required])],
    //   inspectionType: [null, Validators.compose([Validators.required])],
    //   make: [null, Validators.compose([Validators.required])],
    //   year: [null, Validators.compose([Validators.required])],
    //   inspectorName: [null, Validators.compose([Validators.required])],
    //   tyrePosition: [null, Validators.compose([Validators.required])],
    //   treadDepth: [0, Validators.compose([Validators.required])],
    //   inflationPressure: [null, Validators.compose([Validators.required])],
    //   wearPatterns: [null, Validators.compose([Validators.required])],
    //   notes: [null, Validators.compose([Validators.required])],
    //   serviceProvider: [null, Validators.compose([])],
    //   cost: [null, Validators.compose([])],
    //   tyrePhoto: [null]
    // });

    this.tyreInspectionForm = this.fb.group({
      brandId: [null, Validators.required],
      modelId: [null, Validators.required],
      size: [null, Validators.required],

      tyre: [null, Validators.required],
      inspectionDate: [new Date(), Validators.required],
      inspectionType: [null],
      make: [null],
      year: [null],
      inspectorName: [null],
      tyrePosition: [null],
      treadDepth: [null],
      inflationPressure: [null, Validators.required],
      wearPatterns: [null],
      notes: [null],
      serviceProvider: [null, Validators.required],
      cost: [null],
      tyrePhoto: [null],
    });

    this.brandIdControl = this.tyreInspectionForm.controls['brandId'] as FormControl;
    this.modelIdControl = this.tyreInspectionForm.controls['modelId'] as FormControl;




    this.tyreEntryService.getModelsFromTyreEntry().subscribe((data: any) => {
      this.allModal = data;
    });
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

  ngOnInit(): void {
    this.tyreEntry = this.data.tyreEntry;
    this.filteredTyreEntry = this.data.tyreEntry;
    this.editor = new Editor();
    this.tyreSizeData = this.data.tyreSizeData;
    this.vendorMaster = this.data.vendorMaster;
    this.vehicleMaster = this.data.vehicleMaster;
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.tyreInspectionService
        .getTyreInspection(this.data.id)
        .then((TyreInspection: DocumentData | null) => {
          this.currentTyreInspection = TyreInspection;
          if (!TyreInspection) {
            this.toasterService.error('Tyre not found');
          }
          this.formatDates(TyreInspection);
          const size =
            this.tyreSizeData?.find((x: any) => x.id == TyreInspection!['size'])?.sizeCode
            ?? null;
          console.log("Firestore size ID:", TyreInspection!['size']);
          console.log("Matched tyreSizeData:", this.tyreSizeData);
          console.log("Resolved sizeCode:", size);
          // this.tyreInspectionForm.patchValue(TyreInspection as any);
          this.tyreBrandId = TyreInspection!['brand'];



          console.log("FINAL FORM VALUE:", this.tyreInspectionForm.value);
          const sp = this.vendorMaster?.find(
            (x: any) => x.id === TyreInspection!['serviceProvider']
          ) || this.vendorMaster?.find(
            (x: any) => x.vendorName === TyreInspection!['serviceProvider']
          );

          // convert brand name to ID if needed
          let brandId = TyreInspection!['brand'];

          if (!this.tyreBrands.find(x => x.id === brandId)) {
            const brandObj = this.tyreBrands.find(
              x => x.value === TyreInspection!['brand']
            );
            brandId = brandObj?.id || brandId;
          }

          // convert model name to ID if needed
          let modelId = TyreInspection!['model'];

          if (!this.allModal.find(x => x.id === modelId)) {
            const modelObj = this.allModal.find(
              x => x.value === TyreInspection!['model']
            );
            modelId = modelObj?.id || modelId;
          }

          const brandObj = this.tyreBrands.find(
            (x: any) => x.id === brandId
          );

          const modelObj = this.allModal.find(
            (x: any) => x.id === modelId
          );

          this.tyreInspectionForm.patchValue({
            brandId: brandObj?.value ?? brandId,
            modelId: modelObj?.value ?? modelId,
            tyre: TyreInspection!['tyre'],
            inspectionDate: TyreInspection!['inspectionDate']?.toDate?.() ?? TyreInspection!['inspectionDate'],
            inspectionType: TyreInspection!['inspectionType'],
            treadDepth: TyreInspection!['treadDepth'],
            inflationPressure: TyreInspection!['inflationPressure'],
            wearPatterns: TyreInspection!['wearPatterns'],
            notes: TyreInspection!['notes'],
            cost: TyreInspection!['cost'],
            serviceProvider: sp?.vendorName ?? TyreInspection!['serviceProvider']
          });

          // ✅ PATCH SIZE HERE
          if (size) {
            this.tyreInspectionForm.get('size')?.setValue(size);
          }
          console.log("Form size value after set:", this.tyreInspectionForm.get('size')?.value);
          this.fetchModels(TyreInspection!['brand']);



          this.hasChange = false;
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';

      this.tyreInspectionService
        .getTyreInspection(this.data.id)
        .then((TyreInspection: DocumentData | null) => {

          this.currentTyreInspection = TyreInspection;

          if (!TyreInspection) {
            this.toasterService.error('Vehicle Type Master not found');
          }

          this.formatDates(TyreInspection);

          const size =
            this.tyreSizeData?.find(
              (x: any) => x.id == TyreInspection!['size']
            )?.sizeCode ?? null;

          const sp =
            this.vendorMaster?.find(
              (x: any) => x.id === TyreInspection!['serviceProvider']
            ) ||
            this.vendorMaster?.find(
              (x: any) => x.vendorName === TyreInspection!['serviceProvider']
            );

          const brandObj = this.tyreBrands.find(
            (x: any) => x.id === TyreInspection!['brand']
          );

          const modelObj = this.allModal.find(
            (x: any) => x.id === TyreInspection!['model']
          );

          this.tyreInspectionForm.patchValue({
            brandId: brandObj?.value ?? TyreInspection!['brand'],
            modelId: modelObj?.value ?? TyreInspection!['model'],
            size: size,
            tyre: TyreInspection!['tyre'],
            inspectionDate:
              TyreInspection!['inspectionDate']?.toDate?.() ??
              TyreInspection!['inspectionDate'],
            inflationPressure: TyreInspection!['inflationPressure'],
            treadDepth: TyreInspection!['treadDepth'],
            wearPatterns: TyreInspection!['wearPatterns'],
            notes: TyreInspection!['notes'],
            cost: TyreInspection!['cost'],
            serviceProvider: sp?.vendorName ?? TyreInspection!['serviceProvider']
          });

          this.tyreInspectionForm.disable();
          this.hasChange = false;
        });
    }
  }

  // make sure to destory the editor
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  ngAfterViewInit() {
    this.tyreEntryService.getTyreBrands().subscribe((res: any) => {
      this.tyreBrands = res || [];

      if (this.currentTyreInspection) {
        const brandObj = this.tyreBrands.find(
          (x: any) => x.id === this.currentTyreInspection.brand
        );

        if (brandObj) {
          this.tyreInspectionForm.patchValue({
            brandId: brandObj.id
          });
        }
      }
    });
    this.tyreInspectionForm.valueChanges
      .pipe(debounceTime(150))
      .subscribe(() => {
        this.hasChange = true;
      });
  }

  formatDates(tyreSize: any) {
    if (tyreSize!['purchaseDate']) {
      tyreSize!['purchaseDate'] = tyreSize!['purchaseDate'].toDate();
    }
  }

  public filterTyre(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredTyreEntry = this.tyreEntry.filter(option =>
      option.id.toLowerCase().includes(filterValue)
    );
  }

  submitTyreInspectionForm() {
    if (this.action === 'create') {
      this.createTyreInspectionForm();
    } else if (this.action === 'edit') {
      this.updateTyreInspectionForm();
    }
  }

  onChange($event: any) {
    console.log($event);
    console.log('value changed');
  }

  // createTyreInspectionForm() {
  //   const payload: TyreInspection = this.tyreInspectionForm.value;
  //   payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;
  //   //payload.supplier = this.vendorMaster.find((x: any) => x.vendorName == payload.supplier)?.id as string;
  //   this.tyreInspectionService
  //     .createTyreInspection(<TyreInspection>payload)
  //     .then((success: any) => {
  //       this.showLoader = false;
  //       if (success) {
  //         this.resetTyreInspectionForm();
  //         this.dialogRef.close();
  //       }
  //     })
  //     .catch(() => {
  //       this.showLoader = false;
  //     });
  // }

  createTyreInspectionForm() {
    this.showLoader = true;
    const formValue = this.tyreInspectionForm.value;
    if (!this.selectedServiceProviderId) {
      this.showLoader = false;
      this.toasterService.error('Please select Service Provider from list');
      return;
    }

    const payload: TyreInspection = {
      ...formValue,
      brand: formValue.brandId,
      model: formValue.modelId,
      size: this.tyreSizeData.find(
        x => x.sizeCode === formValue.size
      )?.id as string,
      serviceProvider: this.selectedServiceProviderId
    };

    delete (payload as any).brandId;
    delete (payload as any).modelId;

    Object.keys(payload).forEach(
      key => (payload as any)[key] === undefined && delete (payload as any)[key]
    );

    console.log(' FINAL PAYLOAD:', payload);

    this.tyreInspectionService.createTyreInspection(payload)
      .then(() => {
        this.showLoader = false;
        this.dialogRef.close(true);
      })
      .catch(err => {
        console.error('Firestore Error:', err);
        this.showLoader = false;
        this.toasterService.error('Failed to create Tyre Inspection');
      });
  }


  updateTyreInspectionForm() {
    // this.showLoader = true;
    const formValue = this.tyreInspectionForm.value;

    const payload: TyreInspection = {
      ...formValue,
      brand: formValue.brandId,
      model: formValue.modelId,
      size: this.tyreSizeData.find(x => x.sizeCode === formValue.size)?.id as string
    };


    delete (payload as any).brandId;
    delete (payload as any).modelId;

    // payload.size = this.tyreSizeData.find((x: any) => x.sizeCode == payload.size)?.id as string;
    this.tyreInspectionService
      .updateTyreInspection(this.data.id, <TyreInspection>payload)
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.resetTyreInspectionForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  resetTyreInspectionForm() {
    this.tyreInspectionForm.reset();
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
      const ctrl = this.tyreInspectionForm.controls['tyrePhoto'];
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
    this.tyreInspectionForm.patchValue({ locationType: event.value });
    this.tyreInspectionForm.patchValue({ status: this.locationType == 'warehouse' ? 'InStock' : 'Mounted' });
    this.tyreInspectionForm.controls['tyreLocation'].reset();
  }

  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    else if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    else if (control === 'autoInput4') this.autoInput4.nativeElement.select();
    else if (control === 'autoInput5') this.autoInput5.nativeElement.select();
    else if (control === 'autoInput6') this.autoInput6.nativeElement.select();
  }

  filtereBrands(event: any) {
    const input = event.target.value.toLowerCase();
    // this.filteredBrands = event
    //   ? this.brands.filter(
    //     b => b.value.toLowerCase().indexOf(input.toLowerCase()) > -1
    //   )
    //   : this.brands;
  }

  filtereSuppliers(event: any) {
    const filterValue = event.target.value.toLowerCase();
    this.filteredSuppliers = event ? this.vendorMaster.filter(option => option.vendorName.toLowerCase().includes(filterValue)) : this.vendorMaster;

  }

  private filterLocationWarehouse(value: string): any[] {
    const filterValue = value.toLowerCase();
    if (this.locationType == 'warehouse') {
      const obj: any = this.locationMaster.find((x: any) => x.id == filterValue);
      return this.locationMaster.filter(option => option.locationName.toLowerCase().includes(!!filterValue ? obj?.locationName : filterValue));
    } else {
      const obj: any = this.vehicleMaster.find((x: any) => x.id == filterValue);
      return this.vehicleMaster.filter(option => option.numberPlate.toLowerCase().includes(!!filterValue ? obj?.numberPlate : filterValue));
    }
  }

  private filterTyreSize(value: string): any[] {
    const filterValue = value.toLowerCase();
    return this.tyreSizeData?.filter(option =>
      option.sizeCode.toLowerCase().includes(filterValue)
    ) || [];

  }

  public filterTyreModel(event: any) {
    const filterValue = event.target.value.toLowerCase();
    if (!this.model) return;

    this.filteredModel = this.model.filter(option =>
      option.model.toLowerCase().includes(filterValue)
    );

  }

  // onOptionSelectedData(event: string, controlName: string) {

  //   if (controlName === 'brandId') {

  //     // event = BRAND ID
  //     this.tyreBrandId = event;

  //     const selectedBrand = this.tyreBrands.find(
  //       (item: any) => item.id === event
  //     );

  //     // ✅ store DISPLAY VALUE in form
  //     this.tyreInspectionForm.controls['brandId']
  //       .setValue(selectedBrand?.value);

  //     // reset model
  //     this.tyreInspectionForm.controls['modelId'].reset();

  //     // ✅ fetch models using ID
  //     this.fetchModels(event);
  //   }
  // }
  onOptionSelectedData(event: string, controlName: string) {

    if (controlName === 'brandId') {

      this.tyreBrandId = event;

      // const selectedBrand = this.tyreBrands.find(
      //   (item: any) => item.id === event
      // );

      this.tyreInspectionForm.controls['brandId']
        .setValue(event);   // store ID instead of value

      this.tyreInspectionForm.controls['modelId'].reset(null);

      this.fetchModels(event);
    }

    if (controlName === 'modelId') {

      // const selectedModel = this.tyreModals.find(
      //   (item: any) => item.id === event
      // );

      this.tyreInspectionForm.controls['modelId']
        .setValue(event);   // store ID instead of value
    }
    // this.tyreInspectionForm.statusChanges.subscribe(s =>
    //   console.log('FORM STATUS:', s, this.tyreInspectionForm.value)
    // );

  }



  onOptionSelected(
    event: MatAutocompleteSelectedEvent,
    controlName: string
  ): void {
    const tempValue = event.option.value;
    if (controlName === 'brandId') {
      this.tyreInspectionForm.patchValue({ brandId: tempValue });
      this.fetchModels(tempValue);
    } else if (controlName === 'supplier') {
      const supplier = this.vendorMaster.find((x: any) => x.id == tempValue)?.vendorName;
      this.tyreInspectionForm.patchValue({ supplier: supplier });
    } else if (controlName === 'tyreLocation') {
      let obj;
      if (this.locationType == 'warehouse') {
        obj = this.locationMaster.find((x: any) => x.id == tempValue)?.locationName;
      } else {
        obj = this.vehicleMaster.find((x: any) => x.id == tempValue)?.numberPlate;
      }
      this.tyreInspectionForm.patchValue({ tyreLocation: obj });
    } else if (controlName === 'serviceProvider') {
      this.selectedServiceProviderId = tempValue.id;

      this.tyreInspectionForm.patchValue({
        serviceProvider: tempValue.vendorName
      });

      // console.log('Form value AFTER patch:', this.tyreInspectionForm.value);
      // console.log('Stored selectedServiceProviderId:', this.selectedServiceProviderId);
    } else if (controlName === 'size') {

      this.tyreInspectionForm.patchValue({
        size: tempValue
      });

    } else if (controlName === 'model') {
      const size = this.model.find((x: any) => x.id == tempValue);
      this.tyreInspectionForm.patchValue({ size: size });
    }
  }

  changePurchaseTyre(selectedItem: MatSelectChange) {
    if (selectedItem.value == "used") {
      // Make the email field required if username is visible
      this.tyreInspectionForm.get('purchaseMileage')?.setValidators([Validators.required]);
    } else {
      // Remove the required validator if username is not visible
      this.tyreInspectionForm.get('purchaseMileage')?.clearValidators();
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
    exitAnimationDuration: string): void {
    const tyreSize = this.tyreSizeData?.find(
      item => item.sizeCode === this.tyreInspectionForm.value.size
    )?.sizeCode ?? null;

    const dialogRef = this.dialog.open(NewFileManagerComponent, {
      maxWidth: '60dvw',
      maxHeight: '90dvh',
      minWidth: '60dvw',
      enterAnimationDuration: enterAnimationDuration,
      exitAnimationDuration: exitAnimationDuration,
      disableClose: true,
      data: {
        object: {
          purchaseReceipt: this.tyreInspectionForm.value.receipt ?? [],
          warrantyPhoto: this.tyreInspectionForm.value.warrantyPhoto ?? [],
          other: this.tyreInspectionForm.value.otherPhoto ?? [],
        },
        data: {
          module: 'tyre',
          page: 'TyreInspection',
          documentId: this.data?.id ?? null,
          action: this.action,
        },
        tags: [
          this.tyreInspectionForm.value.tyreId,
          new Date(),
          this.tyreInspectionForm.value.brandId,
          tyreSize
        ]
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;

      this.tyreInspectionForm.patchValue({
        receipt: result.purchaseReceipt ?? [],
        warrantyPhoto: result.warrantyPhoto ?? [],
        otherPhoto: result.other ?? [],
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

  //  fetchModels(brand: string) {
  //      this.tyreEntryService.getModelsFromTyreEntry(brand).subscribe(data => {
  //       this.model = data as TyreEntry[];
  //     });
  //   }

  fetchModels(tyreBrandId: string) {
    if (!tyreBrandId || typeof tyreBrandId !== 'string') return;

    this.tyreEntryService.getModelsFromTyreEntry(tyreBrandId).subscribe((data: any) => {

      this.tyreModals = data;
      this.model = data;

      if (this.action === 'edit' || this.action === 'view') {

        const modelId = this.currentTyreInspection?.model;

        if (modelId) {

          const modelObj = this.tyreModals.find(
            (x: any) => x.id === modelId
          );

          this.tyreInspectionForm.patchValue({
            modelId: modelObj?.value ?? modelId
          });

        }

      }

    });
  }

}

