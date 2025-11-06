import { ChangeDetectorRef, Component, EventEmitter, Inject, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormControl,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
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

import * as moment from 'moment';
import { MY_FORMATS } from 'src/app/modules/employee-master/employee-master.component';
import { PartMasterFormComponent } from 'src/app/modules/part-master/part-master-form/part-master-form.component';
import { PartMasterService } from 'src/app/modules/part-master/part-master.service';
import { StockInwardEntryService } from '../../inventory.service';
import { uuidv4 } from '@firebase/util';


@Component({
  selector: 'app-add-edit-po-parts',
  templateUrl: './add-edit-po-parts.component.html',
  styleUrls: ['./add-edit-po-parts.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class AddEditPoPartsComponent implements OnInit {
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
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  partsBreakUp: any;
  totalPartsQty: any;
  hide: boolean = true;
  constructor(
    public backendService: BackendService,
    public validationService: ValidationService,
    public partService: PartMasterService,
    public dialogRef: MatDialogRef<AddEditPoPartsComponent>,
    public inventoryService: StockInwardEntryService,
    public cdRef: ChangeDetectorRef,
    public toasterService: ToasterService,
    public dialog: MatDialog,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    //console.log('data', data);
    this.action = 'create';  
    this.hasChange = false;
    this.type = this.data?.type;
    this.partsForm = this.fb.group({
      poPartsEntryId:[uuidv4(), Validators.compose([])],
      part: [null, Validators.compose([Validators.required])],
      make: [null],
      model: [null],
      availableQty: [null],
      qtyTransferred: [null],
      qtyReceived: [null, Validators.compose([Validators.required])],
      unitPrice: [null, Validators.compose([Validators.required])],
      cost: [0, Validators.compose([Validators.required])],
      taxPer: [0, Validators.compose([Validators.required])],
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
    if (changes['partAction'] && changes['partType']  && changes['partHide']) {
      this.action = this.partAction;
      this.type = this.partType;
      this.hide = this.partHide;
      this.hide = this.partHide;
      this.warehouseId = this.warehouseId;
      // console.log("this.partAction", this.partAction);
      // console.log("this.action", this.action);
     
    }

    if (changes['partData']) {
      this.partData = this.partData;
    
    }

    if (changes['id']) {
      this.id = this.id;      
    }

  }

  async ngOnInit() {
    //console.log("this.partsForm.availableQty", this.partsForm.get('availableQty')?.value);
    // this.action = 'create';
    await Promise.all([
      this.getAvailableStock(this.data?.warehouse),
      this.getPartData(),
      // this.getVehicleMake(),
    ]);

    await this.partsForm.valueChanges.subscribe(values => {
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
    }

    if (this.data.action === 'edit') {
      this.action = 'edit';
      const val = this.data.data || {};
      await this.getPartsBreakUpById(val.data?.part);
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });     
      if (val && val?.data) {
        //console.log("getSidData val.data", val.data);
        this.makeAvailId = val.data?.make;
        this.modelAvailId = val.data?.model;
        await this.getSidData(val.data);
      }
      else {
        //console.log("getSidData val", val);
        this.makeAvailId = val?.make;
        this.modelAvailId = val?.model;
        await this.getSidData(val);
      }
      this.cdRef.detectChanges();
    } else if (this.data.action === 'view') {
      this.action = 'view';
      const val = this.data.data || {};
      await this.getPartsBreakUpById(val.data?.part);
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });  
      if (val && val?.data) {
        await this.getSidData(val.data);
        this.makeAvailId = val.data?.make;
        this.modelAvailId = val.data?.model;
      }
      else {
        await this.getSidData(val);
        this.makeAvailId = val?.make;
        this.modelAvailId = val?.model;
      }
      this.partsForm.disable();
      this.cdRef.detectChanges();
    }

    if (this.partAction == 'edit' && this.partData) {
      let val = this.partData;
      // console.log("this.partData", val);
      // console.log("this.partAction", this.partAction);
      this.formatDates(val);
      this.partsForm.patchValue({ ...val });
      this.partsForm.patchValue({ qtyReceived: val?.quantity });
      this.partsForm.patchValue({ unitPrice: val?.rate });  
      this.partsForm.get('totalValue')?.setValue(val?.cost?.toFixed(2));
      this.partsForm.get('cost')?.setValue(val?.rate);
      this.partsForm.get('taxAmt')?.setValue(val?.taxAmount);
      this.partsForm.get('unitPrice')?.setValue(val?.unitPrice);
      await this.getSidData(val);
    }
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
    const inWarrantyControl = this.partsForm.get('inWarranty')?.value;
    if (inWarrantyControl) {
      inWarrantyControl.valueChanges?.subscribe((checked: boolean) => {
        if (checked) {
          this.partsForm
            .get('warrantyPeriod')
            ?.addValidators(Validators.required);
          this.partsForm
            ?.get('warrantyPeriodType')
            ?.addValidators(Validators.required);
          this.partsForm
            ?.get('warrantyStartDate')
            ?.addValidators(Validators.required);
          this.partsForm
            ?.get('warrantyExpiryDate')
            ?.addValidators(Validators.required);
          this.partsForm?.get('remarks')?.addValidators(Validators.required);
        } else {
          this.partsForm.get('warrantyPeriod')?.clearValidators();
          this.partsForm.get('warrantyPeriodType')?.clearValidators();
          this.partsForm.get('warrantyStartDate')?.clearValidators();
          this.partsForm.get('warrantyExpiryDate')?.clearValidators();
          this.partsForm.get('remarks')?.clearValidators();
        }
        this.partsForm.updateValueAndValidity();
      });
    }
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
        this.partsForm.patchValue({
          part: data.part || this.partsForm.value.part,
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
    } else return [];
  }

  getAvailableStock(warehouseId: string) {
    this.inventoryService
      .getAvailableStock(warehouseId)
      .then((data: any) => {
        this.availableStock = data;
       // console.log('availableStock', this.availableStock);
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
    this.partId = event?.value;
   // console.log("partId", this.partId);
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

  getPartData() {
    this.partService.getAllPartMaterialMaster().subscribe(data => {
      this.partList = data;
    });
  }


  async getOptionId(event: any) {
    this.makeId = event;
    await this.getModel(event);
  }

  async getModelId(event: any) {
   // console.log("getModelId", event);
    this.modelId = event;
  }

  getPartsBreakUpById(partId: string) {
    this.totalPartsQty = 0;
    // console.log("getPartsBreakUpById",partId);
    // console.log("getPartsBreakUpById",this?.data?.warehouse);

    this.inventoryService.getPartsBreakUpById(partId, this?.data?.warehouse).subscribe((data: any) => {
     // console.log("partsBreakUpdata", data);
      this.totalPartsQty = data.reduce((x: any, y: any) => x + y.availableQty, 0);
      this.totalPartsQty = data.reduce((total: number, item: any) => {
        return item.availableQty > 0 ? total + item.availableQty : total;
      }, 0);
      //console.log("totalPartsQty", this.totalPartsQty);
      this.partsBreakUp = data;
    })
  }
  // console.log("this.make", this.makeId);
  // console.log("this.modelId", this.modelId);
  // console.log("this.partsForm.controls?.['part'].value", partId);
  getPartsBreakUpByMakeModel(type: string = ''): void {
    this.totalPartsQty = 0;
    let partId = this.partsForm.controls?.['part']?.value;
    // let makeId = this.partsForm.controls?.['make']?.value;
    // let modelId = this.partsForm.controls?.['model']?.value;

    // if(type === 'make')
    // {
    // let filterMake = this.makeList.find((x: any) => x.value === makeId);
    // makeId = filterMake?.id;
    // console.log("filterMake", filterMake);
    // }

    // console.log("partId", partId);
    // console.log("this.makeAvailId", this.makeAvailId);
    // console.log("this.modelAvailId", this.modelAvailId);

    if (!this.partsBreakUp || !partId) {
      return;
    }

    let filtered = this.partsBreakUp.filter((item: any) => item.part === partId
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
   // console.log('Total Available Quantity:', this.totalPartsQty);
  }

  touchModel(event: any) {
    this.modelAvailId = event;
   // console.log("touch.value this.modelAvailId", this.modelAvailId);
    this.getPartsBreakUpByMakeModel()
  }

  touchMake(event: any) {
    this.makeAvailId = event;
   // console.log("touch.value this.makeAvailId", this.makeAvailId);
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

 




  filterMatchingSerials(existingSerials: any[], formData: any): any[] {
    const fieldMap: any = {
      partId: 'part',
      makeId: 'make',
      modelId: 'model'
    };

    return existingSerials.filter(serial => {
      const serialFields = Object.keys(fieldMap).filter(key => key in serial); // e.g., ['partId', 'makeId']
      const formFields = Object.keys(formData); // e.g., ['part', 'make']

      // console.log("serialFields", serialFields)
      // console.log("formFields", formFields)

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
    // console.log(
    //   'this.partsForm.value',
    //   this.partsForm.value,
    //   this.partsForm.valid
    // );

    const { make, model, ...data } = this.partsForm.value;
    const makeObject = this.makeList.find(item => item.value === make);
    const modelObject = this.modelList.find(item => item.value === model);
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
    // console.log("data", data);
    let warehouse = this?.data?.warehouse ?? this.warehouseId;
    // console.log("this.data.warehouse", warehouse);
    let checkWhichFiledExistFormData = ['part', 'make', 'model'];
    let filteredFormData: { [key: string]: any } = {};

    checkWhichFiledExistFormData.forEach(field => {
      if (field in data) {
        filteredFormData[field] = data[field];
      }
    });
    if (this.data.action === 'create' || this.action === 'create') {
        this.sendData.emit(data);
        this.dialogRef.close({ data });
      
    }
    if (this.data.action === 'edit' || this.action === 'edit') {
      this.dialogRef.close({ data });
      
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

  add(event: MatChipInputEvent): void {
    // console.log("Event", event);
    const value = (event?.value || '')?.trim();   
    // console.log("value", value); 
    event.chipInput?.clear();
  }



 


  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '50vw';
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
    // console.log("period", period);
    // console.log("time", time);
    // console.log("warrantyStartDate", warrantyStartDate);
    // console.log("newDate", newDate);
    this.partsForm.get('warrantyExpiryDate')?.setValue(newDate.toDate())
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

   // console.log("Tax:", taxAmt, "Total:", totalAmt, "Unit:", unitPrice);
  }



}

