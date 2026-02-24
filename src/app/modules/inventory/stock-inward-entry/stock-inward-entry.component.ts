import {
  ChangeDetectorRef,
  Component,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { LocationMasterService } from '../../location-master/location-master.service';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { StockInwardEntryService } from '../inventory.service';
import { AddEditPartsComponent } from '../add-edit-parts/add-edit-parts.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatTableDataSource } from '@angular/material/table';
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
import { PartMasterService } from '../../part-master/part-master.service';
import { POService } from 'src/app/shared/services/po.service';
import { MatTab } from '@angular/material/tabs';
import { filter } from 'lodash';
import { firstValueFrom } from 'rxjs';
import { Timestamp } from 'firebase/firestore';

@Component({
  selector: 'app-stock-inward-entry',
  templateUrl: './stock-inward-entry.component.html',
  styleUrls: ['./stock-inward-entry.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class StockInwardEntryComponent implements OnInit {
  today = new Date();
  action: string;
  currentDataFormValue : any;
  showLoader = false;
  stockInwardForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  warehouseList: any[] = [];
  empList: any[] = [];
  supplierList: any[] = [];
  deletedParts: any[] = [];
  partData: any[] = [];
  displayedColumns: string[] = [
    'part',
    'make',
    'model',
    'qty',
    'price',
    'totalValue',
    'stockCondition',
    'warrenty',
    'action',
  ];
  partList: any[];
  makeList: any[];
  modelList: any[];
  stockTransferList: any[];
  formData: any;
  columnConfigs: ColumnConfig[] = [];
  dataSource = new MatTableDataSource<any>();
  POList :any=[];
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public inventoryService: StockInwardEntryService,
    public dialogRef: MatDialogRef<StockInwardEntryComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public partService: PartMasterService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public POService:POService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log('this.data', data);
    if (this.data) {
      this.action = this.data.action;
    } else {
      this.action = 'create';
    }
    this.hasChange = false;
    this.stockInwardForm = this.fb.group({
      refId: [null, Validators.compose([])],
      refDate: [new Date(), Validators.compose([Validators.required])],
      inwardDate: [new Date(), Validators.compose([Validators.required])],
      warehouse: [null, Validators.compose([Validators.required])],
      inwardType: ['supplierInward', Validators.compose([Validators.required])],
      receivedBy: [null, Validators.compose([Validators.required])],
      supplierName: [null, Validators.compose([Validators.required])],
      partyRefNumber: [null, Validators.compose([Validators.required])],
      partyRefDate: [new Date(), Validators.compose([Validators.required])],
      receivingByBranch: [null, Validators.compose([])],
      remarks: [null, Validators.compose([])],
      isPOChecked:[false],
      PO:[null]
    });
  
    this.columnConfigs = [
      {
        columnDef: 'part',
        header: 'Part',
        cell: (element: any) =>
          `${this.getPartName(element.part ?? element?.data?.part)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'make',
        header: 'Make',
        cell: (element: any) =>
          `${this.getMakeName(element?.make ?? element?.data?.make)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'model',
        header: 'Model',
        cell: (element: any) =>
          `${this.getModelName(element?.model ?? element?.data?.model)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'qty',
        header: 'Qty Received',
        cell: (element: any) => `${element.qtyReceived}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'price',
        header: 'Price',
        cell: (element: any) => `${element.unitPrice}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'totalValue',
        header: 'Total',
        cell: (element: any) => `${element.totalValue}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'stockCondition',
        header: 'Condition',
        cell: (element: any) => `${element.conditionOfStock}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'warrenty',
        header: 'Warranty',
        cell: (element: any) => (element.inWarranty ? 'Yes' : 'No'),
        sortable: true,
        filterable: true,
        width: '100px',
      },
      
 {
        columnDef: 'Inward Type',
        header: 'inwardType',
        cell: (element: any) => (element.inwardType ? 'Yes' : 'No'),
        sortable: true,
        filterable: true,
        width: '100px',
      },
       {
        columnDef: 'supplier Name',
        header: 'supplier Name',
        cell: (element: any) => (element.supplierName ? 'Yes' : 'No'),
        sortable: true,
        filterable: true,
        width: '100px',
      },

    ];
  }

  applyValidationAsPerInwardType(type:any){
    if (type === 'supplierInward') {
      this.stockInwardForm.controls['supplierName'].setValidators(Validators.required);
      this.stockInwardForm.controls['partyRefNumber'].setValidators(Validators.required);
      this.stockInwardForm.controls['partyRefDate'].setValidators(Validators.required);
    } else {
      this.stockInwardForm.controls['supplierName'].setValidators(null);  // Set null instead of just clearValidators()
      this.stockInwardForm.controls['partyRefNumber'].setValidators(null);
      this.stockInwardForm.controls['partyRefDate'].setValidators(null);
    }
  
    // Force validation update
    this.stockInwardForm.controls['supplierName'].updateValueAndValidity();
    this.stockInwardForm.controls['partyRefNumber'].updateValueAndValidity();
    this.stockInwardForm.controls['partyRefDate'].updateValueAndValidity();
  }

  onOptionSelected(event: any) {
    console.log("supplierInward onOptionSelected", event?.value);
  
    if (event?.value === 'supplierInward') {
      this.stockInwardForm.controls['supplierName'].setValidators(Validators.required);
      this.stockInwardForm.controls['partyRefNumber'].setValidators(Validators.required);
      this.stockInwardForm.controls['partyRefDate'].setValidators(Validators.required);
    } else {
      this.stockInwardForm.controls['supplierName'].setValidators(null);  // Set null instead of just clearValidators()
      this.stockInwardForm.controls['partyRefNumber'].setValidators(null);
      this.stockInwardForm.controls['partyRefDate'].setValidators(null);
    }
  
    // Force validation update
    this.stockInwardForm.controls['supplierName'].updateValueAndValidity();
    this.stockInwardForm.controls['partyRefNumber'].updateValueAndValidity();
    this.stockInwardForm.controls['partyRefDate'].updateValueAndValidity();
  }

  onSelectionChange(event: any) {
    console.log("onSelectionChange", event?.value);
    // let value = event?.value;
    // let filterreceivingByBranch = this.stockTransferList.find((item:any) => item.id == value)
    // console.log("filterreceivingByBranch", filterreceivingByBranch);
  }
  

  getTotalValue(column: any) {
    return this.dataSource.data.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
  }

  async ngOnInit(): Promise<void> {
    if (this.data.action === 'edit') {
      this.action = 'edit';
      this.inventoryService
        .getSidPopulateDocument(this.data.id)
        .then(async (data: any) => {
          this.currentDataFormValue = structuredClone(data); // store current data
          if (!data) {
            this.toasterService.error('Record not found');
            return;
          }
          const val = data;
          this.formatDates(val);
          if(data.isPOChecked){          
            this.POList =await firstValueFrom(this.POService.getPOEntryDataByID(data?.PO))??[];
            console.log(this.POList)
          }
          this.stockInwardForm.patchValue({ ...val });
          this.formData = this.stockInwardForm.value;
          this.stockInwardForm.get('warehouse')?.clearValidators();
          this.stockInwardForm.get('warehouse')?.updateValueAndValidity();
          this.stockInwardForm.get('warehouse')?.disable();
          this.stockInwardForm.get('inwardType')?.clearValidators();
          this.stockInwardForm.get('inwardType')?.updateValueAndValidity();
          this.stockInwardForm.get('inwardType')?.disable();        
          if(data.isPOChecked){
            this.stockInwardForm.get('PO')?.updateValueAndValidity();
             this.stockInwardForm.get('PO')?.disable();
            this.stockInwardForm.get('isPOChecked')?.disable();     
            this.stockInwardForm.get('supplierName')?.disable();   
          }
          this.getSidData(data.parts);        
          this.applyValidationAsPerInwardType(this.stockInwardForm.get('inwardType')?.value);
          this.cdRef.detectChanges();
          this.hasChange = false;
          // if (!this.stockInwardForm.valid) {
          //   const invalid = [];
          //   const controls = this.stockInwardForm.controls;
          //   for (const name in controls) {
          //     if (controls[name].invalid) {
          //       invalid.push(name);
          //     }
          //   }
           
          
          //   console.log('invalid controls', invalid);
          // }
        });
    } else if (this.data.action === 'view') {
      this.action = 'view';
      this.inventoryService
        .getSidPopulateDocument(this.data.id)
        .then(async (data: any) => {
          if (!data) {
            this.toasterService.error('Record not found');
            return;
          }
          const val = data;
          this.formatDates(val);
          this.stockInwardForm.patchValue({ ...val });
          if(data.isPOChecked){          
            this.POList =await firstValueFrom(this.POService.getPOEntryDataByID(data?.PO))??[];
            console.log(this.POList)
          }
          this.stockInwardForm.disable();
          this.getSidData(data.parts);
          this.applyValidationAsPerInwardType(this.stockInwardForm.get('inwardType')?.value);
        //  console.log('view',data.parts);
          this.cdRef.detectChanges();
          this.hasChange = false;
        });
    } else {
      this.action = 'create';
    }
    await Promise.all([
      this.geWarehousetLocation(),
      this.getEmployees(),
      this.getVendorData(),
      this.getPartData(),
      this.getMakeData(),
      this.getModelData(),
      this.getStockTransferData(),
    ]);
    this.stockInwardForm.get('supplierName')?.valueChanges.subscribe(supplierId => {
if(this.action==='create'){
      if (supplierId && this.stockInwardForm.get('isPOChecked')?.value) {
        this.getPOBySupplier(supplierId);
    
      } 
      const existingData=this.dataSource?.data??[];
      const filteredData = existingData.filter((res: any) => !res?.POId);
      this.partData=filteredData;
      this.dataSource = new MatTableDataSource(filteredData);    
      this.stockInwardForm.patchValue({ PO: null });
}
    });

    // this.stockInwardForm.get('PO')?.valueChanges.subscribe(selectedPO => {
    //   if (selectedPO && this.stockInwardForm.get('PO')?.value) {
    //  const selectedPOData=this.POList.find((res:any)=>res.id===selectedPO);
    //   if(selectedPOData && Array.isArray(selectedPOData.parts)){      
    //    // console.log(this.dataSource.data)
    //    const poPartsDataWithPOEntryID=selectedPOData.parts.filter(
    //     (item:any)=>item.isStockInEntryDone!==true
    //    ).map((res:any)=>({
    //     ...res,POId:selectedPO

    //   }));
    //     const existingData = this.dataSource?.data??[];
    //      const newPartsData=poPartsDataWithPOEntryID.filter((part:any)=>{
    //       return !existingData.some(res=>res.POId===selectedPO 
    //         && part.poPartsEntryId=== res.poPartsEntryId 
    //          ) 
    //      }
    //      );
    //      if(newPartsData.length === 0){ 
    //       this.toasterService.showToaster('All parts from this PO already added');
    //       return;
    //     }       
    //       let POItemData = [...existingData, ...newPartsData];
    //       console.log(POItemData,'POItemData')
    //       this.dataSource = new MatTableDataSource(POItemData);
    //       this.partData= POItemData ;       

          
     
    //     this.cdRef.detectChanges();
    //   }
      
     
     
    //   }
    // });
    this.stockInwardForm.get('PO')?.valueChanges.subscribe(selectedPO => {
      if(this.action==='create'){
      if (selectedPO) {
        const selectedPOData = this.POList.find((res: any) => res.id === selectedPO);
    
        if (selectedPOData && Array.isArray(selectedPOData.parts)) {
          // Get only parts not already entered
          const poPartsDataWithPOEntryID = selectedPOData.parts
            .filter((item: any) => item.isStockInEntryDone !== true)
            .map((res: any) => ({
              ...res,
              POId: selectedPO
            }));
    
          // Keep only manually added parts (parts without POId)
          const existingData = this.dataSource?.data ?? [];
          const manualParts = existingData.filter((res: any) => !res?.POId);
    
          // Filter out PO parts that are already added (avoid duplicates)
          const newPartsData = poPartsDataWithPOEntryID.filter((part: any) => {
            return !existingData.some(res =>
              res?.POId === selectedPO &&
              part?.poPartsEntryId === res?.poPartsEntryId
            );
          });
    
          if (newPartsData.length === 0) {
            this.toasterService.showToaster('All parts from this PO already added');
            return;
          }
    
          // Merge manual parts with the new PO parts
          const POItemData = [...manualParts, ...newPartsData];
          console.log(POItemData, 'POItemData');
    
          this.dataSource = new MatTableDataSource(POItemData);
          this.partData = POItemData;
    
          this.cdRef.detectChanges();
        }
      }
    }
    });
 
  }

  getSidData(data: any) {
    this.partData = data;
    this.dataSource.data = this.partData;
    this.cdRef.detectChanges();
  }

  formatDates(element: any) {
    if (element!['inwardDate']) {
      element!['inwardDate'] = element!['inwardDate'].toDate();
    }
    if (element!['refDate']) {
      element!['refDate'] = element!['refDate'].toDate();
    }
    if (element!['partyRefDate']) {
      element!['partyRefDate'] = element!['partyRefDate'].toDate();
    }
  }
//   formatDates(element: any) {
//   if (element && element.inwardDate?.toDate) {
//     element.inwardDate = element.inwardDate.toDate();
//   }
//   if (element && element.refDate?.toDate) {
//     element.refDate = element.refDate.toDate();
//   }
//   if (element && element.partyRefDate?.toDate) {
//     element.partyRefDate = element.partyRefDate.toDate();
//   }
// }



  getMakeName(id: any) {
    if (!id) {
      return '-';
    }
    return this.makeList?.find((x: any) => x.id === id)?.value;
  }

  getModelName(id: any) {
    if (!id) {
      return '-';
    }
    return this.modelList?.find((x: any) => x.id === id)?.value;
  }

  getPartName(id: any) {
    return this.partList?.find((x: any) => x.id === id)?.partName;
  }

  getPartData() {
    this.partService.getAllPartMaterialMaster().subscribe(data => {
      this.partList = data;
      
    });
  }

  getMakeData() {
    this.inventoryService.getAllMake().subscribe(data => {
      this.makeList = data;
    });
  }

  getModelData() {
    this.inventoryService.getModel().subscribe(data => {
      this.modelList = data;
    });
  }

  getStockTransferData() {
    this.inventoryService.getStockTransfer().subscribe(data => {
      this.stockTransferList = data;
      console.log("stockTransferList", this.stockTransferList);
    });
  }

  async geWarehousetLocation() {
    this.warehouseList =
      await this.locationMasterService.getGarageLocationMaster('Warehouse');
  }

  getEmployees() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(async data => {
      this.empList = await data.filter(x => x['type'] === 'employee');
    });
  }

  async getVendorData() {
    this.supplierList =
      await this.vendorMasterService.getServiceCenterVendorMaster('parts');
      this.supplierList.sort((a:any, b:any) =>
      a.vendorName.localeCompare(b.vendorName)
    );
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.stockInwardForm.valueChanges.subscribe(value => {
      this.hasChange = true;
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  resetForm() {
    this.stockInwardForm.reset();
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

  addEditParts(flag: string, index?: string, data?: any) {
    console.log('add entry');
    if (this.data.action === 'edit') {
      this.openCreateFormDialog(
        '200ms',
        '100ms',
        flag,
        index,
        data,
        this.data?.id
      );
    } else {
      this.openCreateFormDialog('200ms', '100ms', flag, index, data);
    }
  }

  // deleteParts(index: number) {
  //   this.deletedParts.push(this.partData[index]);
  //   this.partData.splice(index, 1);
  //   this.dataSource.data = this.partData;
  // }

  deleteParts(index: number) {
    const selectedPart = this.partData[index];
    const selectedPOId = selectedPart?.POId;
    if (selectedPOId) {
      const partsToDelete = this.partData.filter(p => p.POId === selectedPOId);
      this.deletedParts.push(...partsToDelete);
      this.partData = this.partData.filter(p => p.POId !== selectedPOId);
      this.stockInwardForm.patchValue({ PO: null });
      //this.stockInwardForm.patchValue({ isPOChecked: false });  
    } else {
      this.deletedParts.push(selectedPart);
      this.partData.splice(index, 1);
    }
    this.dataSource.data = this.partData;
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    flag: string,
    index?: any,
    data?: any,
    id?: any
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '60vw';
    dialogConfig.maxWidth = '60vw';
    dialogConfig.height = '75vh';
    dialogConfig.maxHeight = '75vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: flag,
      index: index ?? null,
      type: this.stockInwardForm.get('inwardType')?.getRawValue(),
      warehouse: this.stockInwardForm.get('warehouse')?.getRawValue(),
      data: data ?? null,
      id: id ?? null,
    };
    const dialogRef = this.dialog.open(AddEditPartsComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      if (result && result.data && flag === 'create') {
        console.log("result.data",result.data);
        this.partData.push(result.data);
        this.dataSource.data = this.partData;
        console.log("this.dataSource.data",this.dataSource.data);
      } else if (result && result.data && flag === 'edit') {
        this.partData[index] = result.data;
        this.dataSource.data = this.partData;
      }
    });
  }

  submitForm() {
    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update();
    }
  }

  create() {
 
    
    if (
      this.stockInwardForm.value.partyRefDate &&
      !(this.stockInwardForm.value.partyRefDate instanceof Date)
    )
      this.stockInwardForm.value.partyRefDate = Timestamp.fromDate(
        this.stockInwardForm.value.partyRefDate.toDate()
      );
    if (
      this.stockInwardForm.value.refDate &&
      !(this.stockInwardForm.value.refDate instanceof Date)
    )
      this.stockInwardForm.value.refDate = Timestamp.fromDate(
        this.stockInwardForm.value.refDate.toDate()
      );
      if (
        this.stockInwardForm.value.inwardDate &&
        !(this.stockInwardForm.value.inwardDate instanceof Date)
      )
        this.stockInwardForm.value.inwardDate = Timestamp.fromDate(
          this.stockInwardForm.value.inwardDate.toDate()
        );
          
    const data = this.stockInwardForm.value;
    // console.log("this.partData",this.partData);
    data['parts'] = this.partData;
    console.log("this.stockInwardForm.value",data);
    this.inventoryService
      .createInwardEntry(data)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  update() {
    const data = this.stockInwardForm.value;
    data['parts'] = this.partData;
    data['deletedParts'] = this.deletedParts;
    data['warehouse'] = this.formData.warehouse;
    data['inwardType'] = this.formData.inwardType;
    this.inventoryService
      .updateInwardEntry(this.data.id, data,this.currentDataFormValue)
      .then(success => {
        this.showLoader = false;
        if (success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }



  onPOCheckedChange() {
    if (this.stockInwardForm.get('isPOChecked')?.value) {
      const supplierName = this.stockInwardForm.get('supplierName')?.value;
      this.getPOBySupplier(supplierName);

    } else {     
      // PO checkbox is unchecked
      const existingData=this.dataSource?.data??[];
      const filteredData = existingData.filter((res: any) => !res?.POId);
      this.partData=filteredData;
      this.dataSource = new MatTableDataSource(filteredData);
      // Clear PO field
      this.stockInwardForm.patchValue({ PO: null });

    }

    }


    getPOBySupplier(supplierId: any) {
      this.POService.getPOEntryDataBySupplierId(supplierId).then((res: any) => {
        if (res) {
          this.POList = res;
        } else {
          this.toasterService.showToaster('No PO found');
        }
      })
    }
}
