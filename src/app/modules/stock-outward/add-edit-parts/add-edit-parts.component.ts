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
import { PartMasterService } from '../../part-master/part-master.service';
import { StockOutwardEntryService } from '../inventory.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { MatChipEditedEvent, MatChipInputEvent } from '@angular/material/chips';
import { ToasterService } from 'src/app/shared/services/toaster.service';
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
import { firstValueFrom, take } from 'rxjs';
import { log } from 'console';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { CommonComponent } from 'src/app/shared/components/common/common.component';
import { rest } from 'lodash';

@Component({
  selector: 'app-add-edit-parts-outward',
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
// export class AddEditPartsComponent implements OnInit {
export class AddEditPartsOutwardComponent implements OnInit {
  makeList: any[] = [];
  modelList: any[] = [];
  copyModelList: any = [];
  copyMakeList: any = [];
  availableStock: any[] = [];
  stockCondition = ['Good', 'Damaged', 'Faulty'];
  action: any;
  hasChange = false;
  showLoader = false;
  partsForm: FormGroup;
  partList: any = [];
  makeAvailId: any;
  modelAvailId: any;
  partAvailId: any;
  serialNumberData: any;
  copyPartList: any = [];
  totalPartsQty: any;
  partsBreakUp: any = []
  type: any;
  makeControl = new FormControl();
  modelControl = new FormControl();
  makeId: any;
  serialNumbers: any[] = [];
  addOnBlur = true;
  existingArray: any[] = [];
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  constructor(
    public backendService: BackendService,
    private validationService: ValidationService,
    public partService: PartMasterService,
    public dialogRef: MatDialogRef<AddEditPartsOutwardComponent>,
    public toasterService: ToasterService,
    public inventoryService: StockOutwardEntryService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('data', data);
    this.action = 'create';
    this.hasChange = false;
    this.type = this.data?.type;
    this.partsForm = this.fb.group({
      part: [null, Validators.compose([Validators.required])],
      make: [null],
      model: [null],
      availableQty: [null],
      issuedQty: [null, Validators.compose([Validators.required])],
      // unitPrice: [null, Validators.compose([Validators.required])],
      // totalValue: [null],
      // conditionOfStock: ['Good'],
      // partNumber: [null],
      partSerialNumber: [null],
      // inWarranty: [false],
      // warrantyPeriod: [null],
      // warrantyPeriodType: [null],
      // warrantyStartDate: [null],
      // warrantyExpiryDate: [null],
      remarks: [null],
    });

    this.makeControl = this.partsForm.controls['make'] as FormControl;
    this.modelControl = this.partsForm.controls['model'] as FormControl;
  }
  hide: boolean = true;
  @Input() partAction: any;
  @Input() partData: any;
  @Input() partType: string;
  @Input() id: string = '';
  @Input() warehouseId: string = '';
  @Input() partHide: boolean = true;
  @Output() sendData = new EventEmitter<any>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['partHide']) {
      this.partHide = this.partHide;
      this.hide = this.partHide;
      console.log("partHide", this.hide)
    }

    if (changes['partAction']) {
      this.partAction = this.partAction;
      console.log("partAction", this.partAction)
    }

    if (changes['partType']) {
      this.partType = this.partType;
      this.type = this.partType;
      console.log("partType", this.type)
    }

    if (changes['id']) {
      this.id = this.id;
      console.log("partiD", this.id)
    }

    if (changes['partData']) {
      this.partData = this.partData;
      console.log("partData", this.partData)
    }

    if (changes['warehouseId']) {
      this.warehouseId = this.warehouseId;
      console.log("warehouseId", this.warehouseId)
      if (this.warehouseId) {
        this.partsForm.controls['part'].setValue(null);
        this.getAvailableStock(this.warehouseId);
      }
    }
  }

  // await Promise.all([
  //   // this.getAvailableStock(),
  //   this.getPartData(),
  //   // this.getVehicleMake(),
  // ]);
  // async ngOnInit() {
  //   if (this.data && this.data.warehouse) {
  //     await this.getAvailableStock(this.data?.warehouse);
  //   }

  //   if (this.data.action === 'edit') {
  //     this.action = 'edit';
  //     const val = this.data.data || {};
  //     this.serialNumbers = this.partsForm.value.partSerialNumber;
  //     if (val && val.data) {
  //       this.partsForm.patchValue({ ...val.data });
  //       await this.getSidData(val.data);
  //     } else {
  //       this.partsForm.patchValue({ ...val });
  //       await this.getSidData(val);
  //     }
  //     // this.cdRef.detectChanges();
  //   } else if (this.data.action === 'view') {
  //     this.action = 'view';
  //     const val = this.data.data || {};
  //     this.partsForm.patchValue({ ...val });
  //     this.serialNumbers = this.partsForm.value.partSerialNumber;
  //     if (val && val.data) this.getSidData(val.data);
  //     else this.getSidData(val);
  //     this.partsForm.disable();
  //   } else {
  //     this.action = 'create';
  //   }

  //   console.log("this.partsForm.value",this.partsForm?.getRawValue());

  //   if (this?.partsForm) {
  //     this.partsForm.valueChanges.subscribe(values => {
  //       const makeId = this.copyMakeList.find(
  //         item => item.value === values.make
  //       )?.id;
  //       const modelId = this.copyModelList.find(
  //         item => item.value === values.model
  //       )?.id;
  //       const matchedItem = this.availableStock.find(
  //         item =>
  //           item.part === values.part &&
  //           item.make === makeId &&
  //           item.model === modelId
  //       );

  //       const availableQty = matchedItem ? matchedItem.availableQty : null;
  //       this.partsForm
  //         .get('availableQty')
  //         ?.setValue(availableQty, { emitEvent: false });
  //     });
  //     const makeControl = this.partsForm.get('make');
  //     const modelControl = this.partsForm.get('model');
  //     const partControl = this.partsForm.get('part');
  //     if (partControl) {
  //       partControl.valueChanges.subscribe(part => {
  //         console.log("part valucchanges",part);
  //           this.partList = this.filterOptions(this.copyPartList, part , 'part');
  //       });
  //     }
  //   }
  // }

  async ngOnInit() {
    if ((this.data && this.data?.warehouse) || this.warehouseId) {
      let id = this.data?.warehouse ?? this.warehouseId ?? null;
      console.log("this.data?.warehouse", id);
      await this.getAvailableStock(id);

      if (this?.partData) {
        let val = this.partData;
        console.log("this.partData", val);
        console.log("this.partAction", this.partAction);
        this.partsForm.patchValue({ ...val });
        this.partsForm.get('issuedQty')?.setValue(val?.quantity);
        this.partsForm.get('availableQty')?.setValue(val?.availableQty);
        this.serialNumbers = val?.partSerialNumber;
        this.partAvailId = val.part;
        this.makeAvailId = val.make;
        this.modelAvailId = val.model;
        await this.getPartsBreakUpById(val?.part)
        await this.getSidData(val);
        this.touchPart();
        this.partsForm.patchValue({ partSerialNumber: val?.partSerialNumber });
      }

    }

    if (this.data.action === 'edit') {
      this.action = 'edit';
      const val = this.data.data || {};
      if (val && val.data) {
        console.log('val.data', val);
        this.partsForm.patchValue({ ...val.data });
        this.partsForm.patchValue({ issuedQty: val.issuedQty });
        this.partsForm.patchValue({ partSerialNumber: val.partSerialNumber });
        this.partsForm.patchValue({ remarks: val.remarks });
        this.serialNumbers = this.partsForm.value.partSerialNumber;
        this.partAvailId = val.data.part;
        this.makeAvailId = val.data.make;
        this.modelAvailId = val.data.model;
        await this.getPartsBreakUpById(val.data?.part)
        await this.getSidData(val.data);
        await this.getSerialNumberByPartMakeModel();
        console.log("after getSerialNumberByPartMakeModel", this.serialNumberData);
        this.partsForm.patchValue({ partSerialNumber: val?.partSerialNumber });
      } else {
        this.partsForm.patchValue({ ...val });
        this.serialNumbers = this.partsForm.value.partSerialNumber;
        this.partAvailId = val.part;
        this.makeAvailId = val.make;
        this.modelAvailId = val.model;
        await this.getPartsBreakUpById(val?.part)
        await this.getSidData(val);
        await this.getSerialNumberByPartMakeModel();
        this.partsForm.patchValue({ partSerialNumber: val?.partSerialNumber });
      }
    } else if (this.data.action === 'view') {
      this.action = 'view';
      const val = this.data.data || {};
      this.partsForm.patchValue({ ...val });
      this.serialNumbers = this.partsForm.value.partSerialNumber;

      if (val && val.data) {
        this.partAvailId = val.data.part;
        this.makeAvailId = val.data.make;
        this.modelAvailId = val.data.model;
        await this.getPartsBreakUpById(val?.data?.part)
        await this.getSidData(val.data);
        await this.getSerialNumberByPartMakeModel();
        this.partsForm.patchValue({ partSerialNumber: val.data?.partSerialNumber });
      }
      else {
        this.partAvailId = val.part;
        this.makeAvailId = val.make;
        this.modelAvailId = val.model;
        await this.getPartsBreakUpById(val.data?.part ?? val?.part)
        await this.getSidData(val);
        await this.getSerialNumberByPartMakeModel();
        this.partsForm.patchValue({ partSerialNumber: val?.partSerialNumber });
        this.partsForm.disable();
      }
    }
    this.cdRef.detectChanges();
    // if (this.data.action === 'edit') {
    //   this.action = 'edit';
    //   const val = this.data.data || {};
    //   console.log('vaaaaaaaaaaaaaal', val);
    //   this.partsForm.patchValue({ ...val });
    //   this.serialNumbers = this.partsForm.value.partSerialNumber;
    //   if (val && val.data) this.getSidData(val.data);
    //   else this.getSidData(val);
    //   this.cdRef.detectChanges();
    // } else if (this.data.action === 'view') {
    //   this.action = 'view';
    //   const val = this.data.data || {};
    //   this.partsForm.patchValue({ ...val });
    //   this.serialNumbers = this.partsForm.value.partSerialNumber;
    //   if (val && val.data) this.getSidData(val.data);
    //   else this.getSidData(val);
    //   this.partsForm.disable();
    //   this.cdRef.detectChanges();
    // } else {
    //   this.action = 'create';
    // }

    console.log('this.partsForm.value', this.partsForm?.getRawValue());

    if (this?.partsForm) {
      this.partsForm.valueChanges.subscribe(values => {
        const partvalue = this.partsForm.getRawValue()?.part;
        const partId = this.partList.find(
          (x: any) => x.partName === partvalue
        )?.id;
        console.log("partId", partId);
        
        const makeId = this.copyMakeList.find(
          (item: any) => item.value === values.make
        )?.id;
        console.log("makeId", makeId);

        const modelId = this.copyModelList.find(
          (item: any) => item.value === values.model
        )?.id;
        console.log("modelId", modelId);


        const matchedItem = this.availableStock.find(
          item =>
            item.part === partId &&
            item.make === makeId &&
            item.model === modelId
        );
        console.log("matchedItem", matchedItem);

        const availableQty = matchedItem ? matchedItem.availableQty : null;
        this.partsForm
          .get('availableQty')
          ?.setValue(availableQty, { emitEvent: false });
      });

      const partControl = this.partsForm.get('part');
      const makeControl = this.partsForm.get('make');
      const modelControl = this.partsForm.get('model');
      if (partControl) {
        partControl.valueChanges.subscribe(part => {
          console.log('part valueChanges', part, this.copyPartList);
          this.partList = this.filterOptions(this.copyPartList, part, 'part');
        });
      }
      if (makeControl) {
        makeControl.valueChanges.subscribe(make => {
          if (modelControl?.value) {
            modelControl.setValue(null);
          }
          this.inventoryService.partMake$?.subscribe(data => {
            const partvalue = this.partsForm.getRawValue()?.part;
            const filterpart = this.partList.find(
              (x: any) => x.partName === partvalue
            );
            const makes = filterpart?.id
              ? data.filter((item: any) =>
                this.availableStock.some(
                  stock =>
                    stock?.make === item?.id && stock?.part === filterpart.id
                )
              )
              : [];
            this.makeList = this.filterOptions(makes, make, 'make');
            console.log('this.makeList', this.makeList);
          });
        });
      }
      if (modelControl) {
        console.log(
          'makeObject',
          this.makeControl,
          this.partsForm.getRawValue()?.make
        );
        modelControl.valueChanges.subscribe(model => {
          this.inventoryService.partModel$?.subscribe(data => {
            const makeObject = this.makeList.find(
              item => item.value === this.makeControl.value
            );
            const partvalue = this.partsForm.getRawValue()?.part;
            const filterpart = this.partList.find(
              (x: any) => x.partName === partvalue
            );
            const models = data.filter((item: any) =>
              this.availableStock.some(
                stock =>
                  stock?.model === item?.id &&
                  stock?.make === makeObject?.id &&
                  stock?.part === filterpart.id
              )
            );
            if (!models.length) {
              this.modelList = [];
            } else {
              this.modelList = this.filterOptions(models, model, 'model');
              console.log('this.modelList', this.modelList);
            }
          });
        });
      }
    }
  }

  validateQty(event: any) {
    // const makeValue = this.partsForm.get('make')?.value;
    // const modelValue = this.partsForm.get('model')?.value;
    // const availableQty = this.partsForm.get('availableQty')?.value;
    // const issuedQty = event.target.value;
    // if (makeValue && modelValue && availableQty < issuedQty) {
    //   this.toasterService.error(
    //     'Issued quantity should not exceed available quantity.'
    //   );
    //   this.partsForm.get('issuedQty')?.setErrors({ invalid: true });
    // }
    // const availableQty = this.partsForm.get('availableQty')?.value;
    const issuedQty = event.target.value;
    console.log("availableQty", this.totalPartsQty);
    console.log("issuedQty", issuedQty);


    if (issuedQty > this.totalPartsQty) {
      this.toasterService.error(
        'Issued quantity should not exceed available quantity.'
      );
      this.partsForm.get('issuedQty')?.setErrors({ invalid: true });
    }
  }

  // async getSidData(data: any) {
  //   await console.log("getSidData",data)
  //   this.inventoryService.getAllMake().subscribe(async(data1: any) => {
  //     await this.inventoryService.getModel(data?.make).subscribe((data2: any) => {
  //       if(data1 && data2)
  //       {
  //         console.log("data1",data1)
  //         console.log("data2",data2)
  //         const make = data?.make
  //           ? data1.find((x: any) => x.id === data?.make)?.value
  //           : this.partsForm.value.make;
  //         const model = data?.model
  //           ? data2.find((x: any) => x.id === data?.model)?.value
  //           : this.partsForm.value.model;
  //           console.log("data.part",data.part);
  //           console.log("make",make);
  //           console.log("model",model);

  //         this.partsForm.patchValue({
  //           part: data.part || this.partsForm.value.part,
  //           make,
  //           model,
  //         });
  //       }
  //     });
  //   });
  // }

  // async getSidData(data: any) {
  //   console.log("getSidData", data)
  //   await this.inventoryService.getAllMake().subscribe(async (data1: any) => {
  //     this.copyMakeList = await data1;
  //     console.log("this.availableStock", this.availableStock)
  //     console.log("this.partsForm.getRawValue()?.part",)
  //     this.makeList = this.partsForm.getRawValue()?.part
  //       ? data1.filter((item: any) =>
  //         this.availableStock.some(
  //           stock =>
  //             stock?.make === item?.id &&
  //             stock?.part === this.partsForm.getRawValue()?.part
  //         )
  //       )
  //       : [];
  //     console.log("this.makeList 275", this.makeList);
  //     const make = this.makeList.find((x: any) => x.id === data?.make)?.value;
  //     this.partsForm.patchValue({
  //       make: make,
  //     });
  //     await this.inventoryService.getModel(data?.make).pipe(take(1)).subscribe(async (data2: any) => {
  //       // this.modelList = await data;
  //       this.copyModelList = await data2;
  //       const makeObject = this.copyMakeList.find(
  //         item => item.value === this.partsForm.getRawValue()?.make
  //       );
  //       this.modelList = data2.filter((item: any) =>
  //         this.availableStock.some(
  //           stock =>
  //             stock?.model === item?.id &&
  //             stock?.make === makeObject?.id &&
  //             stock?.part === this.partsForm.getRawValue()?.part
  //         )
  //       );
  //       console.log("this.modelList 306", this.modelList)
  //       const model = this.modelList.find((x: any) => x.id === data?.model)?.value;
  //       this.partsForm.patchValue({
  //         model: model,
  //       });

  //       this.partsForm.controls['part'].setValue(this.partList[0]?.partName);

  //     });
  //   });
  // }

  // async getSidData(data: any) {
  //   console.log("getSidData", data);

  //   await this.inventoryService.getAllMake().pipe(take(1)).subscribe(async (data1: any) => {
  //     this.copyMakeList = data1;

  //     this.makeList = this.filterStockData(data1, 'make');
  //     console.log("this.makeList 275", this.makeList);

  //     const make = this.getValueFromList(this.makeList, data?.make);
  //     this.partsForm.patchValue({ make });

  //     await this.inventoryService.getModel(data?.make).pipe(take(1)).subscribe(async (data2: any) => {
  //       this.copyModelList = data2;

  //       const makeObject = this.copyMakeList.find(
  //         item => item.value === this.partsForm.getRawValue()?.make
  //       );

  //       this.modelList = this.filterStockData(data2, 'model', makeObject);
  //       console.log("this.modelList 306", this.modelList);

  //       const model = this.getValueFromList(this.modelList, data?.model);
  //       this.partsForm.patchValue({
  //         model,
  //       });
  //       this.partsForm.controls['part'].setValue(this.partList?.[0]?.partName)
  //       console.log("this.partList[0]?.partName", this.partList?.[0]?.partName);
  //       console.log("this.partsForm.value", this.partsForm.value);
  //       console.log("this.partsForm.getRawValue()", this.partsForm.getRawValue());
  //     });
  //   });
  // }

  async getSidData(data: any): Promise<void> {
    console.log('getSidData', data);

    const data1: any = await this.inventoryService
      .getAllMake()
      .pipe(take(1))
      .toPromise();
    this.copyMakeList = data1;
    console.log('getAllMake', data1);

    this.makeList = await this.filterStockData(data1, 'make');
    console.log('this.makeList', this.makeList);

    const make = this.getValueFromList(this.makeList, data?.make);

    this.partsForm.patchValue({ make });

    const data2: any = await this.inventoryService
      .getModel(data?.make)
      .pipe(take(1))
      .toPromise();
    this.copyModelList = data2;

    const makeObject = this.copyMakeList.find(
      (item: any) => item.value === this.partsForm.getRawValue()?.make
    );

    this.modelList = this.filterStockData(data2, 'model', makeObject);
    console.log('this.modelList', this.modelList);

    const model = this.getValueFromList(this.modelList, data?.model);
    this.partsForm.patchValue({
      model,
    });

    const part = this.partList.find((x: any) => x.id === data?.part)?.partName;
    this.partsForm.patchValue({ part });

    const makeValue = this.makeList.find(
      (x: any) => x.id === data?.make
    )?.value;
    this.partsForm.patchValue({ makeValue });

    const modelValue = this.modelList.find(
      (x: any) => x.id === data?.model
    )?.value;
    this.partsForm.patchValue({ modelValue });

    // this.partsForm.controls['part'].setValue(this.partList?.[0]?.partName);
    // console.log("this.partList[0]?.partName", this.partList?.[0]?.partName);
    console.log('this.partsForm.value', this.partsForm.value);
    console.log('this.partsForm.getRawValue()', this.partsForm.getRawValue());
    this.getPartsBreakUpByMakeModel()
  }

  // filterStockData(data: any[], type: string, makeObject: any = null): any[] {
  //   console.log('this.availableStock', this.availableStock);
  //   console.log('filterStockData 499', data, type, makeObject);

  //   return data.filter((item: any) =>
  //     this.availableStock.some(
  //       stock =>
  //         stock[type] === item?.id &&
  //         (makeObject == null || stock?.make === makeObject?.id) &&
  //         stock?.part === c
  //     )
  //   );
  // }

  filterStockData(data: any[], type: string, makeObject: any = null): any[] {
    console.log('this.availableStock', this.availableStock);
    console.log(
      'this.partsForm.getRawValue()?.part',
      this.partsForm.getRawValue()?.part
    );

    return data.filter((item: any) => {
      return this.availableStock.some(stock => {
        console.log(`Stock Comparison for item ID: ${item?.id}`);

        return (
          stock[type] === item?.id &&
          (makeObject == null || stock?.make === makeObject?.id) &&
          stock?.part === this.partsForm.getRawValue()?.part
        );
      });
    });
  }

  getValueFromList(list: any[], id: any): string | undefined {
    return list.find((x: any) => x.id === id)?.value;
  }

  // filterOptions(options: any[], value: string, control: string): any[] {
  //     const filterValue = value?.toLowerCase() || '';
  //     const keyMap = { make: 'value', part: 'partName', model: 'value' };

  //     return options.filter((option: { [x: string]: string }) =>
  //         option[keyMap[control]]?.toLowerCase()?.includes(filterValue)
  //     );
  // }

  filterOptions(options: any, value: string, control: string): any[] {
    const filterValue = value ? value?.toLowerCase() : null;
    // if (filterValue === null && control === 'model') {
    //   return this.copyModelList;
    // } else
    console.log('filterValue', filterValue);
    if (filterValue === null && control == 'part') {
      console.log('inside part', this.copyPartList);
      return this.copyPartList;
    } else if (filterValue === null || filterValue == '') {
      return options;
    }

    if (control === 'make') {
      return options.filter((option: { [x: string]: string }) =>
        option['value']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    }
    if (control === 'part') {
      return options.filter((option: { [x: string]: string }) =>
        option['partName']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    }
    if (control === 'model') {
      return options.filter((option: { [x: string]: string }) =>
        option['value']?.toLowerCase()?.includes(filterValue?.toLowerCase())
      );
    } else return [];
  }

  /*************  ✨ Codeium Command ⭐  *************/
  /**
   * getAvailableStock
   * @param warehouseId
   * This function retrieves the available stock by making a call to the
   * inventory service and then filters the part list with the available stock.
   * It then sets the part list and copy of part list. If the part list is empty
   * it shows a toaster that the stock is not available. If the action is edit or
   * view it sets the values of the form and disables the form for view action.
   */
  // /******  59c0a4e7-399c-4f8f-8e8c-b58b5e85a2ea  *******/  getAvailableStock(warehouseId: any) {
  //     this.inventoryService
  //       .getAvailableStock(warehouseId)
  //       .then(async (data: any) => {
  //         this.availableStock = data;
  //         console.log('availableStock', this.availableStock, this.partList);
  //         this.partService.getAllPartMaterialMaster().subscribe(data => {
  //           this.partList = data.filter(item =>
  //             this.availableStock.some(
  //               stock => stock.part === item['id'] && stock.availableQty > 0
  //             )
  //           );
  //           if (this.partList && !this.partList.length) {
  //             this.toasterService.showToaster('Stock not available');
  //           }
  //           this.copyPartList = [...this.partList];
  //           console.log('partList', this.partList, this.makeList, this.modelList);

  //         });
  //       })
  //       .catch((err: any) => {
  //         console.log('err', err);
  //         this.toasterService.showToaster('Something went wrong');
  //       });
  //   }

  async getAvailableStock(warehouseId: any): Promise<void> {
    try {
      const data = await this.inventoryService.getAvailableStock(warehouseId);
      this.availableStock = data;
      console.log('availableStock', this.availableStock);

      const partData = await this.partService
        .getAllPartMaterialMaster()
        .pipe(take(1))
        .toPromise();
      console.log('partData', partData);

      this.partList = partData?.filter(item =>
        this.availableStock.some(
          stock => stock.part === item['id'] && stock.availableQty >= 0
        )
      );

      console.log('this.partList', this.partList);

      if (!this.partList.length) {
        this.toasterService.showToaster('Stock not available');
      }

      this.copyPartList = [...this.partList];
      console.log('partList:', this.partList);
      console.log('makeList:', this.makeList);
      console.log('modelList:', this.modelList);
    } catch (err) {
      console.error('Error in getAvailableStock:', err);
      this.toasterService.showToaster('Something went wrong');
    }
  }

  getAllMake() {
    this.inventoryService.getAllMake().subscribe(async (data: any) => {
      // this.makeList = await data;
      this.copyMakeList = await data;
      const partvalue = this.partsForm.value?.part;
      const filterpart = this.partList.find(
        (x: any) => x.partName === partvalue
      );
      const part = filterpart.id;
      // if (filterpart) {
      //   this.partsForm.patchValue({ part: filterpart.id });
      // }
      this.makeList = part
        ? data.filter((item: any) =>
          this.availableStock.some(
            stock => stock?.make === item?.id && stock?.part === part
          )
        )
        : [];
    });
  }

  async getModel(makeId: string) {
    let data = await firstValueFrom(this.inventoryService.getModel(makeId))
    console.log("getModel", data);
    console.log("availableStock", this.availableStock);
    //  .subscribe(async (data: any) => {
    // this.modelList = await data;
    this.copyModelList = data;
    const filterpart = this.partList.find(
      (x: any) => x.partName === this.partsForm.value?.part
    );
    const makeObject = this.copyMakeList.find(
      (item: any) => item.value === this.partsForm.value?.make
    );
    console.log("filterpart", filterpart);
    console.log("makeObject", makeObject);

    this.modelList = data.filter((item: any) =>
      this.availableStock.some(
        stock =>
          stock?.part === filterpart.id ||
          stock?.make === makeObject?.id ||
          stock?.model === item?.id
      )
    );
    console.log("this.modelList", this.modelList);

    // });
  }

  // onPartSelect(event: any) {
  //   console.log('event', event);
  //   this.getAllMake();
  // }

  async onOptionSelected(event: any) {
    console.log('event', event);
    const partvalue = event.option?.value;
    console.log('partValue', partvalue);
    this.partsForm.patchValue({ part: partvalue });
    this.cdRef.detectChanges();
    const filterpart = this.partList.find((x: any) => x.partName == partvalue);
    console.log('filterpart', filterpart);
    console.log('partList', this.partList);

    // this.partsForm.patchValue({ part: partvalue });
    await this.getPartsBreakUpById(filterpart?.id)
    this.getAllMake();
  }

  getPartData() {
    this.partService.getAllPartMaterialMaster().subscribe(data => {
      this.partList = data;
    });
  }

  async touchMake(event: any) {
    // const modelObject = this.modelList.find(item => item.value === model);
    let make = event?.target?.value;
    this.makeAvailId = this.makeList.find(item => item.value === make)?.id;
    console.log("touch.value this.makeAvailId", this.makeAvailId);
    if (!this.makeAvailId) {
      this.partsForm.controls?.['model']?.setValue(null);
      this.modelAvailId = null;
    }
    await this.getPartsBreakUpByMakeModel()
    await this.getSerialNumberByPartMakeModel()
  }

  async touchModel(event: any) {
    // const modelObject = this.modelList.find(item => item.value === model);
    let model = event?.target?.value;
    this.modelAvailId = this.modelList.find(item => item.value === model)?.id;
    console.log("touch.value this.modelAvailId", this.modelAvailId);
    await this.getPartsBreakUpByMakeModel()
    await this.getSerialNumberByPartMakeModel()
  }

  async touchPart(event: any = null) {
    // const modelObject = this.modelList.find(item => item.value === model);
    const part = this.partsForm?.get('part')?.value?.trim();
    console.log("touchPart", part);
    console.log("partList", this.partList);
    this.partAvailId = this.partList.find((item: any) => item.partName === part)?.id;
    console.log("touch.value this.partAvailId", this.partAvailId);
    if (!this.partAvailId) {
      this.partsForm.controls?.['make']?.setValue(null);
      this.partsForm.controls?.['model']?.setValue(null);
      this.makeAvailId = null;
      this.modelAvailId = null;
    }
    await this.getPartsBreakUpByMakeModel()
    await this.getSerialNumberByPartMakeModel()
  }


  getPartsBreakUpByMakeModel() {
    this.totalPartsQty = 0;

    console.log("this.partAvailId", this.partAvailId);
    console.log("this.makeAvailId", this.makeAvailId);
    console.log("this.modelAvailId", this.modelAvailId);
    console.log("this.partsBreakUp", this.partsBreakUp);

    if (!this.partsBreakUp || !this.partAvailId) {
      return;
    }

    let filtered = this.partsBreakUp.filter((item: any) => item.part === this.partAvailId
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

  // async getSerialNumberByPartMakeModel() {
  //   this.serialNumberData = [];
  //   console.log("this.partAvailId", this.partAvailId);
  //   console.log("this.makeAvailId", this.makeAvailId);
  //   console.log("this.modelAvailId", this.modelAvailId);
  //   let rawData: any = {
  //     part: this.partAvailId,
  //     make: this.makeAvailId,
  //     model: this.modelAvailId
  //   };

  //   let data: any = {};
  //   for (const key in rawData) {
  //     if (rawData[key] !== null && rawData[key] !== undefined) {
  //       data[key] = rawData[key];
  //     }
  //   }

  //   let warehouse = this.data.warehouse;
  //   let serialNumber = await firstValueFrom(this.inventoryService.getSerialNumberByDynamic(warehouse, this.partAvailId, this.makeAvailId, this.modelAvailId))
  //   console.log("serialNumber", serialNumber);
  //   console.log("this?.data?.data?.data", this?.data?.data?.data);
  //   console.log("this?.data?.data?.partSerialNumber", this?.data?.data?.partSerialNumber);
  //   if (!serialNumber) return
  //   let result = this.filterMatchingSerials(serialNumber, data);
  //   // if (this.data.action == 'edit') {
  //   //   let existingSerial = this?.data?.data?.partSerialNumber ?? this.data?.data?.partSerialNumber;
  //   //   if (existingSerial) {
  //   //     let existSrData = result.filter((item: any) => item.outwardEntryRefId == this.data?.id);
  //   //     console.log("existSrData", existSrData);
  //   //     let newSrData = result.filter((item: any) => !item.outwardEntryRefId);
  //   //     console.log("newSrData", newSrData);
  //   //     this.serialNumberData = [...existSrData, ...newSrData];
  //   //   }
  //   // } else {
  //   //   this.serialNumberData = result.filter((item: any) => !item.outwardEntryRefId);
  //   //   console.log("!item.outwardEntryRefId", result);
  //   // }
  //   let existingSerial = this?.data?.data?.partSerialNumber ?? this.data?.data?.partSerialNumber;
  //   let existSrData = result?.filter((item: any) => existingSerial?.includes(item?.serialNumber));
  //   console.log("existSrData", existSrData);
  //   let newSrData = result.filter((item: any) => !item?.outwardEntryRefId && !existingSerial?.includes(item?.serialNumber));
  //   console.log("newSrData", newSrData);
  //   result = [...existSrData, ...newSrData];
  //   this.serialNumberData = result;
  //   console.log("filterMatchingSerials", this.serialNumberData);
  //   this.partsForm.controls?.['partSerialNumber']?.setValue(null);
  // }

  async getSerialNumberByPartMakeModel() {
    this.serialNumberData = [];

    let rawData: any = {
      part: this.partAvailId,
      make: this.makeAvailId,
      model: this.modelAvailId
    };

    let data: any = {};
    for (const key in rawData) {
      if (rawData[key] !== null && rawData[key] !== undefined) {
        data[key] = rawData[key];
      }
    }

    const warehouse = this.data.warehouse ?? this.warehouseId;

    // Fetch all matching serials (used and unused)
    let serialNumber = await firstValueFrom(
      this.inventoryService.getSerialNumberByDynamic(
        warehouse,
        this.partAvailId,
        this.makeAvailId,
        this.modelAvailId
      )
    );

    console.log("serialNumber", serialNumber);

    if (!serialNumber) return
    let result = this.filterMatchingSerials(serialNumber, data);

    this.serialNumberData = result;

    console.log("getSerialNumberByDynamic", result);


    // Preserve selected serials (during edit)
    if (this.data.action === 'edit' && this?.data?.data?.data?.partSerialNumber || this.data?.data?.partSerialNumber) {
      const existingSerials = this.data?.data?.data?.partSerialNumber ?? this.data?.data?.partSerialNumber ?? [];

      console.log("existingSerials", existingSerials);

      const selectedSerials = result?.filter(item =>
        existingSerials.includes(item?.['serialNumber'])
      );

      console.log("selectedSerials", selectedSerials);

      const availableSerials = result?.filter(
        (item: any) =>
          !item?.outwardEntryRefId &&
          !existingSerials?.includes(item?.serialNumber)
      );

      console.log("availableSerials", availableSerials);


      // Merge both: selected ones (even if used) + available ones
      this.serialNumberData = [
        ...(selectedSerials ?? []),
        ...(availableSerials ?? [])
      ];

    } else {
      // If not in edit mode, show only available serials
      this.serialNumberData = result?.filter((item: any) => !item?.outwardEntryRefId);
    }

    console.log("Final serialNumberData:", this.serialNumberData);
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



  //  async getPartsBreakUpById(partId: string): Promise<any>{
  //     this.inventoryService.getPartsBreakUpById(partId, this?.data?.warehouse).subscribe(async(data: any) => {
  //       // this.totalPartsQty = data.reduce((x: any, y: any) => x + y.availableQty, 0);
  //       // this.totalPartsQty = data.reduce((total: number, item: any) => {
  //       //   return item.availableQty > 0 ? total + item.availableQty : total;
  //       // }, 0);
  //       // console.log("totalPartsQty", this.totalPartsQty);
  //       this.partsBreakUp = await data;
  //       console.log("partsBreakUpdata", data);
  //     })
  //   }

  async getPartsBreakUpById(partId: string): Promise<any> {
    let id = this?.data?.warehouse ?? this.warehouseId;
    const data: any = await this.inventoryService
      .getPartsBreakUpById(partId, id)
      .pipe(take(1))
      .toPromise();

    this.partsBreakUp = data;
    console.log("partsBreakUpdata", data);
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


  async getOptionId(event: any, type: string) {
    console.log('event', event.option.value);
    if (type == 'make') {
      let make = event?.option?.value;
      this.makeId = this.makeList.find(item => item.value === make)?.id;
      console.log("touch.value this.makeAvailId", this.makeId);
      await this.getModel(this.makeId)
    }
    // if (type == 'model') {
    // const part = this.partList.find(
    //   (x: any) => x.partName === this.partsForm.getRawValue()?.part
    // );
    // const make = this.makeList.find(
    //   (x: any) => x.value === this.partsForm.getRawValue()?.make
    // );
    // const model = this.modelList.find(
    //   (x: any) => x.value === this.partsForm.getRawValue()?.model
    // );
    // const matchedItem = this.availableStock.find(
    //   item =>
    //     item.part === part.id &&
    //     item.make === make.id &&
    //     item.model === model.id
    // );
    // const availableQty = matchedItem ? matchedItem.availableQty : null;
    // this.partsForm
    //   .get('availableQty')
    //   ?.setValue(availableQty, { emitEvent: false });
    // }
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

  async submitForm() {
    this.existingArray = [];
    const { part, make, model, ...data } = this.partsForm.value;
    if (this.partType) {
      data['type'] = this.partType;
    }
    if (this.warehouseId) {
      data['warehouseId'] = this.warehouseId;
    }
    const serialNumbers = this.partsForm.value.partSerialNumber;
    console.log("serialNumbers", serialNumbers);
    console.log("this.partsForm.value", this.partsForm.value);

    const partObject = this.partList.find(
      (item: any) => item.partName === part
    );
    const makeObject = this.makeList.find(item => item.value === make);
    const modelObject = this.modelList.find(item => item.value === model);
    if (makeObject) {
      data.make = makeObject.id;
    }
    if (modelObject) {
      data.model = modelObject.id;
    }
    if (partObject) {
      data.part = partObject.id;
    }
    if (serialNumbers && serialNumbers.length > 0) {
      data.partSerialNumber = serialNumbers;
      console.log("serialNumbers", serialNumbers);
      let existingSerials = await firstValueFrom(this.inventoryService.checkSerialNumbers(serialNumbers))
      // this.inventoryService
      //   .checkSerialNumbers(serialNumbers)
      //   .subscribe(existingSerials => {
      console.log('existingSerials', existingSerials);

      this.existingArray = serialNumbers.filter((serialNumber: any) =>
        !(existingSerials ?? []).some(
          (item: any) => item.serialNumber === serialNumber
        )
      )
        .map((serialNumber: any) => serialNumber);
      console.log('existingArray', this.existingArray);
      // if (
      //   this.partsForm.value.issuedQty !== serialNumbers &&
      //   this.existingArray.length === 0
      // ) {
      if (
        this.partsForm.value.issuedQty !== serialNumbers.length
      ) {
        this.toasterService.showToasterWithAction(
          'Serial numbers length should be equal to quantity issued',
          'Ok'
        );
      } else if (this.existingArray.length > 0) {
        this.toasterService.showToasterWithAction(
          'Some serial numbers not found',
          'Ok'
        );
      }
      else {
        // let serialNumber = this.partsForm.value.partSerialNumber; //output get array of string
        const freshSerialNumberData = [...this.serialNumberData]; // shallow clone
        let partSerialNumberIds = freshSerialNumberData.filter((item: any) => serialNumbers.includes(item.serialNumber)).map((item: any) => item.id);
        console.log("partSerialNumberIds", partSerialNumberIds);
        data['partSerialNumberIds'] = partSerialNumberIds;
        this.dialogRef.close({ data });
        this.partsForm.reset();
        console.log("this.partsForm.value", this.partsForm.value);
      }
      // });
    }
    else {
      this.dialogRef.close({ data });
      this.sendData.emit(data);
      this.partsForm.reset();
    }
    console.log("data", data);

    this.dialogRef.close({ data });
    this.sendData.emit(data);
    this.partsForm.reset();
  }
  // else {
  //   this.inventoryService
  //     .getAvailableStockSid(
  //       this.data.warehouse,
  //       this.partAvailId,
  //       this.makeAvailId,
  //       this.modelAvailId
  //     )
  //     .then(async stockSid => {
  //       console.log(
  //         'stockSid',
  //         stockSid,
  //         existingSerials,
  //         this.existingArray
  //       );

  //       const unmatchedSerials = (existingSerials ?? []).filter(
  //         (item: any) => {
  //           console.log('item', item);
  //           return item.sid !== stockSid;
  //         }
  //       );

  //       console.log('unmatchedSerials', unmatchedSerials);

  //       if (unmatchedSerials?.length > 0) {
  //         this.toasterService.showToasterWithAction(
  //           `Serial number not found in stock sid`,
  //           'Ok'
  //         );
  //       } else {
  //         this.dialogRef.close({ data });
  //       }
  //     });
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

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value && !this.serialNumbers.includes(value.toLowerCase())) {
      this.serialNumbers.push(value);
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
}
