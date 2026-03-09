import { ChangeDetectorRef, Component, EventEmitter, Inject, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormControl,
  AbstractControl
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { PartMasterFormComponent } from '../../part-master/part-master-form/part-master-form.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { PartMasterService } from '../../part-master/part-master.service';
import { StockInwardEntryService } from '../inventory.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { COMMA, E, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { take } from 'rxjs';
import { Timestamp } from '@angular/fire/firestore';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { log } from 'console';
import { CommonComponent } from 'src/app/shared/components/common/common.component';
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
import * as moment from 'moment';


@Component({
  selector: 'app-add-edit-parts',
  templateUrl: './add-edit-parts.component.html',
  styleUrls: ['./add-edit-parts.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class AddEditPartsComponent implements OnInit {
  makeList: any[] = [];
  modelList: any[] = [];
  copyModelList: any[] = [];
  copyMakeList: any[] = [];
  partId: string = '';
  availableStock: any[] = [];
  stockCondition = ['Good', 'Damaged', 'Faulty'];
  action: any;
  hasChange = false;
  showLoader = false;
  partsForm: FormGroup;
  partList: any[] = [];
  copyPartList: any[] = [];
  type: any;
  makeControl = new FormControl();
  modelControl = new FormControl();
  makeId: string = '';
  modelId: string = '';
  modelAvailId: any;
  makeAvailId: any;
  serialNumbers: any[] = [];
  existingArray: any[] = [];
  addOnBlur = true;
  hasSerailNumber: boolean = false;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  partsBreakUp: any;
  totalPartsQty: any;
  hide: boolean = true;
  constructor(
    public backendService: BackendService,
    public validationService: ValidationService,
    public partService: PartMasterService,
    public dialogRef: MatDialogRef<AddEditPartsComponent>,
    public inventoryService: StockInwardEntryService,
    public cdRef: ChangeDetectorRef,
    public toasterService: ToasterService,
    public dialog: MatDialog,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('data', data);
    this.action = 'create';
    if (this.data.action == 'edit' && this.data?.id && this.data?.data?.partSerialNumber?.length > 0) {
      this.hasSerailNumber = true;
    }
    this.hasChange = false;
    this.type = this.data?.type;
    this.partsForm = this.fb.group({   
      part: [null, Validators.compose([Validators.required, (control: AbstractControl) => this.validatePartSelection(control),])],
      make: [null],
      model: [null],
      availableQty: [null],
      qtyTransferred: [null],
      cost: [0, Validators.compose([Validators.required])],
      taxPer: [0, Validators.compose([Validators.required])],
      qtyReceived: [0, Validators.compose([Validators.required])],
      unitPrice: [null,],
      taxAmt: [null,],
      totalValue: [null],
      conditionOfStock: ['Good'],
      partNumber: [null],
      partSerialNumber: [null],
      inWarranty: [false],
      warrantyPeriod: [null],
      warrantyPeriodType: [null],
      warrantyStartDate: [null],
      warrantyExpiryDate: [null],
      remarks: [null],
      isStockInEntryDone : [false], 
      POId:[null]  ,
      poPartsEntryId:[null], 
    });

    this.makeControl = this.partsForm.controls['make'] as FormControl;
    this.modelControl = this.partsForm.controls['model'] as FormControl;
  }
  // [ngClass]="{'disabled-input': !data.hasAuthortiyToUpdate}" 


  @Input() partAction: any;
  @Input() partData: any;
  @Input() partType: string;
  @Input() warehouseId: string;
  @Input() id: string = '';
  @Input() partHide: boolean = true;
  @Output() sendData = new EventEmitter<any>();
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['partAction'] && changes['partType'] && changes['warehouseId'] && changes['partHide']) {
      this.action = this.partAction;
      this.type = this.partType;
      this.hide = this.partHide;
      this.hide = this.partHide;
      this.warehouseId = this.warehouseId;
      console.log("this.partAction", this.partAction);
      console.log("this.action", this.action);

      // this.getAvailableStock(this.partWarehouse);
    }

    if (changes['partData']) {
      this.partData = this.partData;
      // this.getAvailableStock(this.partWarehouse);
    }

    if (changes['id']) {
      this.id = this.id;
      // this.getAvailableStock(this.partWarehouse);
    }

  }

  async ngOnInit() {
    console.log("this.partsForm.availableQty", this.partsForm.get('availableQty')?.value);
    // this.action = 'create';
    await Promise.all([
      this.getAvailableStock(this.data?.warehouse),
      this.getPartData(),
      // this.getVehicleMake(),
    ]);

    await this.partsForm.valueChanges.subscribe(values => {
      console.log("this.partsForm.valueChanges 172", values)
      const makeId = this.copyMakeList.find(
        item => item.value === values.make
      )?.id;
      const modelId = this.copyModelList.find(
        item => item.value === values.model
      )?.id;
      const matchedItem = this.availableStock.find(
        item =>
          item.part === values.part &&
          item.make === makeId &&
          item.model === modelId
      );

      const availableQty = matchedItem ? matchedItem.availableQty : null;

      this.partsForm
        .get('availableQty')
        ?.setValue(availableQty, { emitEvent: false });
    });

    if (this?.partsForm) {
      const makeControl = this.partsForm.get('make');
      if (makeControl) {
        makeControl.valueChanges.subscribe(make => {
          this.inventoryService.partMake$.subscribe(data => {
            this.makeList = this.filterOptions(data, make, 'make');
          });
        });
      }
      const modelControl = this.partsForm.get('model');
      if (modelControl) {
        modelControl.valueChanges.subscribe(model => {
          this.inventoryService.partModel$?.subscribe(data => {
            this.modelList = this.filterOptions(data, model, 'model');
          });
        });
      }
      const partControl = this.partsForm.get('part');
      if (partControl) {
        partControl.valueChanges.subscribe(part => {
          this.partList = this.filterOptions(this.copyPartList, part, 'part');
        });
      }
    }

    if (this.data.action === 'edit') {
      this.action = 'edit';
      ///  console.log('edit',this.data.data??[])
      const val = this.data.data || {};
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });
      this.serialNumbers = this.partsForm.value?.partSerialNumber ?? [];
      if (val && val?.data) {
        await this.getPartsBreakUpById(val?.data?.part);
        console.log("getSidData val.data", val.data);
        this.makeAvailId = val.data?.make;
        this.modelAvailId = val.data?.model;
        this.partId = val.data?.part;
        await this.getSidData(val.data);
      }
      else {
        await this.getPartsBreakUpById(val?.part);
        console.log("getSidData val", val);
        this.makeAvailId = val?.make;
        this.modelAvailId = val?.model;
        this.partId = val?.part;
        await this.getSidData(val);
      }
      this.cdRef.detectChanges();
    } else if (this.data.action === 'view') {
      this.action = 'view';
      const val = this.data.data || {};
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });
      this.serialNumbers = this.partsForm.value?.partSerialNumber;
      if (val && val?.data) {
        await this.getPartsBreakUpById(val?.data?.part);
        await this.getSidData(val.data);
        this.makeAvailId = val.data?.make;
        this.modelAvailId = val.data?.model;
      }
      else {
        await this.getPartsBreakUpById(val?.part);
        await this.getSidData(val);
        this.makeAvailId = val?.make;
        this.modelAvailId = val?.model;
      }
      this.partsForm.disable();
      this.cdRef.detectChanges();
    }

    if (this.partAction == 'edit' && this.partData) {
      let val = this.partData;
      console.log("this.partData", val);
      console.log("this.partAction", this.partAction);
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });
      this.partsForm.patchValue({ qtyReceived: val?.quantity });
     this.partsForm.patchValue({ unitPrice: val?.rate });
      this.serialNumbers = val?.partSerialNumber;
      this.partsForm.get('totalValue')?.setValue(val?.cost?.toFixed(2));
      this.partsForm.get('cost')?.setValue(val?.rate);
      this.partsForm.get('taxAmt')?.setValue(val?.taxAmount);
      this.partsForm.get('unitPrice')?.setValue(val?.unitPrice);
      await this.getSidData(val);
    }
  }
  validatePartSelection(control: AbstractControl) {
  if (!control.value) return null;

  const exists = this.copyPartList.some(
    (part: any) =>
      part.partName?.toLowerCase() === control.value?.toLowerCase()
  );

  return exists ? null : { invalidPart: true };
}
  formatDates(element: any) {
    if (element!['warrantyStartDate']) {
      element!['warrantyStartDate'] =
        element!['warrantyStartDate'] instanceof Timestamp
          ? element!['warrantyStartDate'].toDate()
          : element!['warrantyStartDate'];
    }
    if (element!['warrantyExpiryDate']) {
      element!['warrantyExpiryDate'] =
        element!['warrantyExpiryDate'] instanceof Timestamp
          ? element!['warrantyExpiryDate'].toDate()
          : element!['warrantyExpiryDate'];
    }
  }

  onWarrantyChange() {
    const inWarrantyControl = this.partsForm.get('inWarranty');

    inWarrantyControl?.valueChanges.subscribe((checked: boolean) => {
      if (checked) {
        this.partsForm.get('warrantyPeriod')?.setValidators([Validators.required]);
        this.partsForm.get('warrantyPeriodType')?.setValidators([Validators.required]);
        this.partsForm.get('warrantyStartDate')?.setValidators([Validators.required]);
        this.partsForm.get('warrantyExpiryDate')?.setValidators([Validators.required]);
        this.partsForm.get('partSerialNumber')?.setValidators([Validators.required]);
      } else {
        this.partsForm.get('warrantyPeriod')?.clearValidators();
        this.partsForm.get('warrantyPeriodType')?.clearValidators();
        this.partsForm.get('warrantyStartDate')?.clearValidators();
        this.partsForm.get('warrantyExpiryDate')?.clearValidators();
        this.partsForm.get('partSerialNumber')?.clearValidators();
      }

      // Always update controls after changing validators
      this.partsForm.get('warrantyPeriod')?.updateValueAndValidity();
      this.partsForm.get('warrantyPeriodType')?.updateValueAndValidity();
      this.partsForm.get('warrantyStartDate')?.updateValueAndValidity();
      this.partsForm.get('warrantyExpiryDate')?.updateValueAndValidity();
      this.partsForm.get('partSerialNumber')?.updateValueAndValidity();
      // this.partsForm.get('remarks')?.updateValueAndValidity();
    });
  }


  calculateTaxAmt(): void {
    const cost = parseFloat(this.partsForm.controls['cost'].value) || 0;
    const percentage = parseFloat(this.partsForm.controls['taxPer'].value) || 0;
    const qtyReceived = parseFloat(this.partsForm.controls['qtyReceived'].value) || 0;

    const taxAmt = ((cost * qtyReceived) * (percentage / 100));

    const totalAmt = (cost * qtyReceived) + taxAmt;

    const unitPrice = qtyReceived > 0 ? (totalAmt / qtyReceived) : 0;

    this.partsForm.patchValue({
      taxAmt: taxAmt.toFixed(2),
      totalValue: totalAmt.toFixed(2),
      unitPrice: unitPrice.toFixed(2),
    });

    console.log("Tax:", taxAmt, "Total:", totalAmt, "Unit:", unitPrice);
  }


  getSidData(data: any) {
    this.inventoryService.getAllMake().subscribe((data1: any) => {
      this.inventoryService.getModel(data?.make).subscribe((data2: any) => {
        const make = data?.make
          ? data1.find((x: any) => x.id === data?.make)?.value
          : this.partsForm.value.make;
        const model = data?.model
          ? data2.find((x: any) => x.id === data?.model)?.value
          : this.partsForm.value.model;
        const part = data?.part
          ? this.copyPartList.find((x: any) => x.id === data?.part)?.partName
          : null;
        this.partsForm.patchValue({
          part,
          make,
          model,
        });
        this.getPartsBreakUpByMakeModel();
      });
    });
  }

  filterOptions(options: any[], value: string, control: string): any[] {
    const filterValue = value ? value?.toLowerCase() : null;
    if (filterValue === null && control === 'model') {
      return this.copyModelList;
    } else if (filterValue === null) {
      return options;
    }
    if (control === 'make') {
      return options.filter((option: { [x: string]: string }) =>
        option['value']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    }
    if (control === 'model') {
      return options.filter((option: { [x: string]: string }) =>
        option['value']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    }
    if (control === 'part') {
      return options.filter((option: { [x: string]: string }) =>
        option['partName']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    }
    else return [];
  }

  getAvailableStock(warehouseId: string) {
    this.inventoryService
      .getAvailableStock(warehouseId)
      .then((data: any) => {
        this.availableStock = data;
        console.log('availableStock', this.availableStock);
      })
      .catch((err: any) => {
        console.log('err', err);
        this.toasterService.showToaster('Something went wrong');
      });
  }

  getAllMake(partId: any) {
    this.inventoryService.getAllMake(partId).subscribe(async (data: any) => {
      this.makeList = await data;
      this.copyMakeList = await data;
    });
  }

  getModel(makeId: string) {
    this.inventoryService.getModel(makeId).subscribe(async (data: any) => {
      this.modelList = await data;
      this.copyModelList = await data;
    });
  }

  async onPartSelect(event: any) {
    this.partId = event?.option?.value;
    console.log("partId", this.partId);
    let part = this.copyPartList?.find(x => x.id == this.partId);
    console.log("partName", part);
    this.partsForm.patchValue({ part: part?.partName });
    this.partsForm.patchValue({ inWarranty: part?.warranty });
    this.partsForm.patchValue({ inWarranty: part?.warranty });
    this.partsForm.patchValue({ warrantyPeriod: part?.warrantyPeriod });
    this.partsForm.patchValue({ warrantyPeriodType: part?.warrantyPeriodType });
    if (
      this.partsForm.value.make ||
      this.partsForm.value.model ||
      this.partsForm.value.availableQty
    ) {
      this.partsForm.patchValue({ make: '', model: '', availableQty: '' });
    }
    await this.getAllMake(this.partId);
    await this.getPartsBreakUpById(this.partId)
  }

  async getPartData() {
    this.partService.getAllPartMaterialMaster().subscribe(data => {
      this.partList = data;
      this.copyPartList = JSON.parse(JSON.stringify(this.partList));
    });
  }


  async getOptionId(event: any) {
    this.makeId = event;
    await this.getModel(event);
  }

  async getModelId(event: any) {
    console.log("getModelId", event);
    this.modelId = event;
  }

  getPartsBreakUpById(partId: string) {
    this.totalPartsQty = 0;
    // console.log("getPartsBreakUpById",partId);
    // console.log("getPartsBreakUpById",this?.data?.warehouse);

    this.inventoryService.getPartsBreakUpById(partId, this?.data?.warehouse).subscribe((data: any) => {
      console.log("partsBreakUpdata", data);
      this.totalPartsQty = data.reduce((x: any, y: any) => x + y.availableQty, 0);
      this.totalPartsQty = data.reduce((total: number, item: any) => {
        return item.availableQty > 0 ? total + item.availableQty : total;
      }, 0);
      console.log("totalPartsQty", this.totalPartsQty);
      this.partsBreakUp = data;
    })
  }
  // console.log("this.make", this.makeId);
  // console.log("this.modelId", this.modelId);
  // console.log("this.partsForm.controls?.['part'].value", partId);
  getPartsBreakUpByMakeModel(type: string = ''): void {
    this.totalPartsQty = 0;
    // let partId = this.partsForm.controls?.['part']?.value;
    // let makeId = this.partsForm.controls?.['make']?.value;
    // let modelId = this.partsForm.controls?.['model']?.value;

    // if(type === 'make')
    // {
    // let filterMake = this.makeList.find((x: any) => x.value === makeId);
    // makeId = filterMake?.id;
    // console.log("filterMake", filterMake);
    // }

    console.log("partId", this.partId);
    console.log("this.makeAvailId", this.makeAvailId);
    console.log("this.modelAvailId", this.modelAvailId);

    if (!this.partsBreakUp || !this.partId) {
      return;
    }

    let filtered = this.partsBreakUp.filter((item: any) => item.part === this.partId
    );


    if (this.makeAvailId) {
      filtered = this.partsBreakUp.filter((item: any) => item.make === this.makeAvailId
      );
    }


    // Further filter by modelId if present
    if (this.modelAvailId) {
      filtered = filtered.filter((item: any) => item.model === this.modelAvailId);
    }

    // Update filtered result and total quantity
    // this.partsBreakUp = filtered;
    this.totalPartsQty = filtered.reduce(
      (total: number, item: any) => total + (item.availableQty > 0 ? item.availableQty : 0),
      0
    );

    // console.log('Filtered Parts:', this.partsBreakUp);
    console.log('Total Available Quantity:', this.totalPartsQty);
  }

  touchModel(event: any) {
    this.modelAvailId = event;
    console.log("touch.value this.modelAvailId", this.modelAvailId);
    this.getPartsBreakUpByMakeModel()
  }

  touchMake(event: any) {
    this.makeAvailId = event;
    console.log("touch.value this.makeAvailId", this.makeAvailId);
    // let makeId = this.partsForm.controls?.['make']?.value;
    if (!this.makeAvailId) {
      this.partsForm.controls?.['model']?.setValue(null);
      this.modelAvailId = null;
    }
    this.getPartsBreakUpByMakeModel()
  }



  close(status?: string) {
    if (this.action != 'view' && this.hasChange === true) {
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

  // fieldMap: any = {
  //   warehouse: 'warehouse',
  //   partId: 'part',
  //   makeId: 'make',
  //   modelId: 'model',
  //   serialNumber: 'serialNumber'
  // };

  filterMatchingSerials(existingSerials: any[], formData: any): any[] {
    const fieldMap: any = {
      partId: 'part',
      makeId: 'make',
      modelId: 'model'
    };

    return existingSerials.filter(serial => {
      const serialFields = Object.keys(fieldMap).filter(key => key in serial); // e.g., ['partId', 'makeId']
      const formFields = Object.keys(formData); // e.g., ['part', 'make']

      console.log("serialFields", serialFields)
      console.log("formFields", formFields)

      // Map serialFields to expected form fields
      const mappedSerialFields = serialFields.map(key => fieldMap[key]);

      // Check if formFields exactly match mappedSerialFields (order doesn't matter)
      const sameKeys =
        mappedSerialFields.length === formFields.length &&
        mappedSerialFields.every(field => formFields.includes(field));

      if (!sameKeys) return false;

      // Now compare values
      return serialFields.every(key => {
        const formKey = fieldMap[key];
        return formData[formKey] === serial[key];
      });
    });
  }



  async submitForm() {
    let warrantyExpiryDate = this.partsForm.controls?.['warrantyExpiryDate'].value
    let warrantyStartDate = this.partsForm.controls?.['warrantyStartDate'].value
    if (moment.isMoment(warrantyExpiryDate)) {
      this.partsForm.controls?.['warrantyExpiryDate'].setValue(warrantyExpiryDate.toDate())
    }
    if (moment.isMoment(warrantyStartDate)) {
      this.partsForm.controls?.['warrantyStartDate'].setValue(warrantyStartDate.toDate())
    }
    console.log('this.serialNumbers', this.serialNumbers);
    console.log(
      'this.partsForm.value',
      this.partsForm.value,
      this.partsForm.valid
    );

    const { make, model, part, ...data } = this.partsForm.value;
    const makeObject = this.makeList.find(item => item.value === make);
    const modelObject = this.modelList.find(item => item.value === model);
    console.log("part", part);
    console.log("this.copyPartList", this.copyPartList);

    const partId = this.copyPartList.find(item => item.partName === part)?.id ?? null;
    console.log("partId", partId);
    data.part = partId;
    if (makeObject) {
      data.make = makeObject.id;
    }
    if (modelObject) {
      data.model = modelObject.id;
    }

    this.partsForm
      .get('totalValue')
      ?.setValue(
        this.partsForm.get('qtyReceived')?.value *
        this.partsForm.get('unitPrice')?.value || '0'
      );
    data.totalValue = this.partsForm.get('totalValue')?.value || '0';
    console.log("data", data);
    let warehouse = this?.data?.warehouse ?? this.warehouseId;
    console.log("this.data.warehouse", warehouse);
    let checkWhichFiledExistFormData = ['part', 'make', 'model'];
    let filteredFormData: { [key: string]: any } = {};

    checkWhichFiledExistFormData.forEach(field => {
      if (field in data) {
        filteredFormData[field] = data[field];
      }
    });
    if (this.data.action === 'create' || this.action === 'create') {
      if (this.serialNumbers && this.serialNumbers.length > 0) {
        data.partSerialNumber = this.serialNumbers;
        this.inventoryService
          .checkSerialNumberByDynamic(this.serialNumbers, warehouse, data?.part, data?.make, data?.model)
          .subscribe(existingSerials => {
            console.log("existingSerials", existingSerials);

            // let checkWhichFiledExist = ['partId', 'makeId', 'modelId'];
            console.log('Filtered Form Data:', filteredFormData);

            if (!existingSerials) return
            const result = this.filterMatchingSerials(existingSerials, filteredFormData);
            console.log("filterMatchingSerials", result);


            // 1) first check which field exist in existingSerials from checkWhichFiledExist array
            // let existData = existingSerials?.

            this.existingArray = (result ?? []).map(
              (item: any) => item?.serialNumber
            );
            if (
              this.partsForm.value.inWarranty &&
              this.partsForm.value.qtyReceived !== this.serialNumbers.length &&
              this.existingArray.length === 0
            ) {
              this.toasterService.showToasterWithAction(
                'Serial numbers length should be equal to quantity received',
                'Ok'
              );
            } else if (this.existingArray.length > 0) {
              this.toasterService.showToasterWithAction(
                'Some serial numbers already exist',
                'Ok'
              );
            } else {
              this.sendData.emit(data);
              this.dialogRef.close({ data });
              existingSerials = [];
            }
          });
      } else {
        this.sendData.emit(data);
        this.dialogRef.close({ data });
      }
    }
    if (this.data.action === 'edit' || this.action === 'edit') {
      if (this.serialNumbers && this.serialNumbers.length > 0) {
        let collectionName = this.hide ? 'stockInwardEntry' : 'maintenanceServiceEntry';
        let id = this.data?.id ?? this.id;
        console.log('id', id, collectionName);
        this.inventoryService.checkSerialNumbersInExisting(id, collectionName).pipe(take(1))
          .subscribe(existingSerials => {
            if (this.hide == false) {
              existingSerials = existingSerials[0]?.['serviceList'];
            }
            console.log('existingSerials', existingSerials);

            const existingSerialNumbers = existingSerials?.flatMap(entry =>
              this.hide ? entry?.['parts'] ?? [] : entry?.['partDetails']?.flatMap((part: any) => part?.partSerialNumber) ?? []
            );

            console.log("existingSerialNumbers", existingSerialNumbers);

            const unmatchedSerials = this.serialNumbers?.filter(
              serial => !existingSerialNumbers?.includes(serial)
            );
            console.log('unmatchedSerials', unmatchedSerials);
            if (
              this.serialNumbers.length &&
              this.partsForm.value.qtyReceived &&
              this.serialNumbers.length !== this.partsForm.value.qtyReceived
            ) {
              console.log(
                'this.partsForm.value.qtyReceived',
                this.partsForm.value.qtyReceived,
                this.serialNumbers.length
              );
              this.toasterService.showToasterWithAction(
                'Serial numbers length should be equal to quantity received',
                'Ok'
              );
              // this.serialNumbers = [];
              existingSerials = [];
              return;
            }
            if (unmatchedSerials.length > 0) {
              console.log('Unmatched Serial Numbers:', unmatchedSerials);
              // this.inventoryService.checkSerialNumbers(unmatchedSerials).pipe(take(1)).subscribe(existingSerials => {
              this.inventoryService.checkSerialNumberByDynamic(unmatchedSerials, warehouse, data?.part, data?.make, data?.model).pipe(take(1))
                .subscribe(existingSerials => {
                  console.log('this.serialNumbers', this.serialNumbers);
                  console.log(
                    'existingSerials',
                    this.partsForm.value.qtyReceived
                  );
                  console.log('existingSerials', existingSerials);

                  if (!existingSerials) return
                  const result = this.filterMatchingSerials(existingSerials, filteredFormData);
                  console.log("filterMatchingSerials", result);

                  this.existingArray = (result ?? []).map(
                    (item: any) => item?.serialNumber
                  );

                  console.log("existingArray", this.existingArray);
                  if (
                    this.partsForm.value.inWarranty &&
                    this.partsForm.value.qtyReceived !==
                    this.serialNumbers.length &&
                    this.existingArray.length === 0
                  ) {
                    this.toasterService.showToasterWithAction(
                      'Serial numbers length should be equal to quantity received',
                      'Ok'
                    );
                  } else if (this.existingArray.length > 0) {
                    this.toasterService.showToasterWithAction(
                      'Some serial numbers already exist',
                      'Ok'
                    );
                  } else {
                    this.dialogRef.close({ data });
                    existingSerials = [];
                  }
                });
            } else {
              this.dialogRef.close({ data });
            }
          });
      } else {
        this.dialogRef.close({ data });
      }
    }
  }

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

  // checkQtyAndSerialNumber() {
  //   let qtyReceived = this.partsForm.controls['qtyReceived']?.value ?? 0;
  //   let serial = this.serialNumbers?.length ?? 0;
  //   if (qtyReceived != serial) {
  //     this.partsForm.controls['partSerialNumber']
  //     return true;
  //   }
  //   else {
  //     return false;
  //   }
  // }

  checkQtyAndSerialNumber() {
    const qtyReceived = this.partsForm.controls['qtyReceived']?.value ?? 0;
    const serial = this.serialNumbers?.length ?? 0;
    const control = this.partsForm.get('partSerialNumber');

    if (qtyReceived !== serial) {
      control?.setErrors({ serialsMismatch: true });
      return true;
    } else {
      // only clear error if no other errors exist
      if (control?.hasError('serialsMismatch')) {
        control.setErrors(null);
      }
      return false;
    }
  }


  add(event: MatChipInputEvent): void {
    console.log("Event", event);
    const value = (event?.value || '')?.trim();
    console.log("this?.serialNumbers", this?.serialNumbers);
    console.log("value", value);
    console.log("!this?.serialNumbers?.includes(value?.toLowerCase()", !this?.serialNumbers?.includes(value?.toLowerCase()));
    if (value && !this?.serialNumbers?.includes(value?.toLowerCase())) {
      this?.serialNumbers?.push(value);
    }
    event.chipInput?.clear();
  }

  remove(tag: any): void {
    const index = this.serialNumbers.indexOf(tag);
    if (index >= 0) {
      this.serialNumbers.splice(index, 1);
    }
  }

  edit(tag: any, event: MatChipEditedEvent) {
    const value = event.value.trim();
    if (!value) {
      this.remove(tag);
      return;
    }
    const index = this.serialNumbers.indexOf(tag);
    if (index >= 0) {
      this.serialNumbers[index] = value;
    }
  }


  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '60vw';
    dialogConfig.maxWidth = '60vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create'
    };
    const dialogRef = this.dialog.open(PartMasterFormComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardForm Dialog result: ${result}`);
      if (result) {
        this.getPartData();
      }
    })
  }

  openPartsBreakUpModal(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '45vw';
    dialogConfig.maxWidth = '45vw';
    dialogConfig.height = '60vh';
    dialogConfig.maxHeight = '60vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      type: 'available-quantity',
      parts: this.partsBreakUp,
    };
    const dialogRef = this.dialog.open(CommonComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`CommonComponent Dialog result: ${result}`);
    })
  }

  selectedRenewalDate() {
    let period = this.partsForm.get('warrantyPeriodType')?.value as string;
    let time = this.partsForm.get('warrantyPeriod')?.value ?? 1;
    let warrantyStartDate = this.partsForm.get('warrantyStartDate')?.value
    let newDate = moment(warrantyStartDate).add(time, period)
    console.log("period", period);
    console.log("time", time);
    console.log("warrantyStartDate", warrantyStartDate);
    console.log("newDate", newDate);
    this.partsForm.get('warrantyExpiryDate')?.setValue(newDate.toDate())
  }



}
