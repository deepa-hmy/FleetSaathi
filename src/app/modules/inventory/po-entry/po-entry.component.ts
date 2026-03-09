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
import { AddEditPoPartsComponent } from './add-edit-po-parts/add-edit-po-parts.component';
import { POService } from 'src/app/shared/services/po.service';
import { first, firstValueFrom } from 'rxjs';
import * as moment from 'moment';
import { ValidationService } from 'src/app/shared/services/validation.service';
@Component({
  selector: 'app-po-entry',
  templateUrl: './po-entry.component.html',
  styleUrls: ['./po-entry.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class PoEntryComponent implements OnInit {
  today = new Date();
  action: string;
  currentDataFormValue : any;
  showLoader = false;
  poEntryForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  warehouseList: any[] = [];
  empList: any[] = [];
  supplierList: any[] = [];
  tempSupplierList: any[] = [];
  deletedParts: any[] = [];
  partData: any[] = [];
  displayedColumns: string[] = [
    'part',
    'make',
    'model',
    'qty',
    'price',
    'totalValue', 
    'action',
  ];
  partList: any[];
  makeList: any[];
  modelList: any[];
  stockTransferList: any[];
  formData: any;
  columnConfigs: ColumnConfig[] = [];
  dataSource = new MatTableDataSource<any>();
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public inventoryService: StockInwardEntryService,
    public poService:POService,
    public dialogRef: MatDialogRef<PoEntryComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public partService: PartMasterService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    private validationService:ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // console.log('this.data', data);
    if (this.data) {
      this.supplierList=this.data.supplierList;
      this.tempSupplierList=this.data.supplierList;
      this.action = this.data.action;
    } else {
      this.action = 'create';
    }
  
    this.hasChange = false;
    this.poEntryForm = this.fb.group({
      refNo: [null, Validators.compose([])],
      refDate: [new Date(), Validators.compose([Validators.required])],
      expectedDeliveryDate: [new Date(), Validators.compose([Validators.required])],   
      supplierId: [null, Validators.compose([Validators.required])],
      partyRefNumber: [null, Validators.compose([Validators.required])],
      partyRefDate: [new Date(), Validators.compose([Validators.required])],     
      remarks: [null, Validators.compose([])],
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
       cell: (element: any) => `${Number(element.totalValue).toFixed(2)}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'stockCondition',
      //   header: 'Condition',
      //   cell: (element: any) => `${element.conditionOfStock}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'warrenty',
      //   header: 'Warranty',
      //   cell: (element: any) => (element.inWarranty ? 'Yes' : 'No'),
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
  }

  onOptionSelected(event: any) {  
      this.poEntryForm.controls['supplierId'].setValidators(Validators.required);
      this.poEntryForm.controls['partyRefNumber'].setValidators(Validators.required);
      this.poEntryForm.controls['partyRefDate'].setValidators(Validators.required);   
  
    // Force validation update
    this.poEntryForm.controls['supplierId'].updateValueAndValidity();
    this.poEntryForm.controls['partyRefNumber'].updateValueAndValidity();
    this.poEntryForm.controls['partyRefDate'].updateValueAndValidity();
  }

  

  getTotalValue(column: any) {
    return this.dataSource.data.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
  } 

  

  async ngOnInit(): Promise<void>
   {
    this.action = this.data.action !== 'action' ? this.data.action : 'create';
    try {
  
     
      const [poData=[]] : any = await Promise.all([
        this.action !== 'create'
          ? firstValueFrom(this.poService.getPOEntryDataByID(this.data.id))
          : Promise.resolve([]as any), 
       this.getEmployees(),
      //this.getVendorData(),
      this.getPartData(),
      this.getMakeData(),
      this.getModelData()
      ]);
   
    if (this.poEntryForm) {
        const supplierControl = this.poEntryForm.get('supplierId');  
        if (supplierControl) {
          supplierControl.valueChanges.subscribe(value => { 
            this.tempSupplierList = this.filterOptions(this.supplierList || [], value, 'supplier');           
          });
        }
      }
    
      if (poData && poData?.length >0) {
        const val:any = poData[0];
        if (!val) {
          this.toasterService.error('Record not found');
          return;
        }
  
        this.currentDataFormValue = structuredClone(val);
        // console.log(val, 'entry');
        this.formatDates(val);
        this.poEntryForm.patchValue({ ...val });      
        this.formData = this.poEntryForm.value;  
        const supplierName = this.supplierList.find(res => res.id === val.supplierId)?.vendorName ?? ''
        this.poEntryForm.patchValue({ supplierId: supplierName });   
        this.getPartItemData(val?.parts);
        this.hasChange = false;
        if (val.parts && val.parts.some((p: any) => p.isStockInEntryDone === true)) {
          this.poEntryForm.get('supplierId')?.disable();
        } else {
          this.poEntryForm.get('supplierId')?.enable();
        }      
  
        if (this.action === 'view') {
          this.poEntryForm.disable();
        }
      }
  
      this.cdRef.detectChanges();

      this.poEntryForm.get('expectedDeliveryDate')?.valueChanges.subscribe(res=>{
        if(moment.isMoment(res))
        this.poEntryForm.patchValue({'expectedDeliveryDate':res.toDate()})
      })

      this.poEntryForm.get('refDate')?.valueChanges.subscribe(res=>{
        if(moment.isMoment(res))
        this.poEntryForm.patchValue({'refDate':res.toDate()})
      })


      this.poEntryForm.get('partyRefDate')?.valueChanges.subscribe(res=>{
        if(moment.isMoment(res))
        this.poEntryForm.patchValue({'partyRefDate':res.toDate()})
      })
    } catch (error) {
      console.error('Error loading form data:', error);
      this.toasterService.error('Failed to load data.');
    }
  }

  getPartItemData(data: any) {
    this.partData = data;
    this.dataSource.data = this.partData;
    this.cdRef.detectChanges();
  }

  formatDates(element: any) {
    if (element!['expectedDeliveryDate']) {
      element!['expectedDeliveryDate'] = element!['expectedDeliveryDate'].toDate();
    }
    if (element!['refDate']) {
      element!['refDate'] = element!['refDate'].toDate();
    }
    if (element!['partyRefDate']) {
      element!['partyRefDate'] = element!['partyRefDate'].toDate();
    }
  }

  getMakeName(id: any) {
    if (!id) {
      return '-';
    }
    return this.makeList?.find((x: any) => x.id === id)?.value??'';
  }

  getModelName(id: any) {
    if (!id) {
      return '-';
    }
    return this.modelList?.find((x: any) => x.id === id)?.value??'';
  }

  getPartName(id: any) {
    return this.partList?.find((x: any) => x.id === id)?.partName??'';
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

  getEmployees() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(async data => {
      this.empList = await data.filter(x => x['type'] === 'employee');
    });
  }

  // async getVendorData() {
  //   this.supplierList =
  //     await this.vendorMasterService.getServiceCenterVendorMaster('parts');
  //     this.supplierList.sort((a, b) =>
  //     a.vendorName.localeCompare(b.vendorName)
  //   );
  // }

 
  ngAfterViewInit() {
    this.poEntryForm.valueChanges.subscribe(value => {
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
    this.poEntryForm.reset();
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
    // console.log('add entry');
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

  deleteParts(index: number) {
    this.deletedParts.push(this.partData[index]);
    this.partData.splice(index, 1);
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
      data: data ?? null,
      id: id ?? null,
    };
    const dialogRef = this.dialog.open(AddEditPoPartsComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      if (result && result.data && flag === 'create') {
        this.partData.push(result.data);
        this.dataSource.data = this.partData;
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
    const data = this.poEntryForm.value; 
    data['parts'] = this.partData;
    const supplierName=this.poEntryForm.get('supplierId')?.value 
    const supplierId = this.supplierList.find(res => res.vendorName.toString().trim().toLowerCase() === supplierName.toString().trim().toLowerCase() )?.id ?? null
    data['supplierId']=supplierId;
    // console.log("this.poEntryForm.value",data);
    this.poService.createPoEntry(data)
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
    const data = this.poEntryForm.value;
    const supplierName=this.poEntryForm.get('supplierId')?.value 
    const supplierId = this.supplierList.find(res => res.vendorName.toString().trim().toLowerCase() === supplierName.toString().trim().toLowerCase() )?.id ?? null
    data['supplierId']=supplierId;
    data['parts'] = this.partData;
    data['deletedParts'] = this.deletedParts; 
    // data['expectedDeliveryDate']=data.expectedDeliveryDate?.toDate() ??null;
    // data['refDate'] = data.refDate?.toDate()??null;
    // data['partyRefDate'] = data.partyRefDate?.toDate()??null;
  
    this.poService.updatePOEntry(this.data.id, data,this.currentDataFormValue)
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


  getEditAndDeleteFlag(element: any):boolean {
   // console.log(element)
    return this.action === 'view' || element?.isStockInEntryDone === true;
  }

  checkInvalid(value: any) {
    let Invalid = false;
    if (value) {
      const supplier = this.supplierList?.find((res:any) => res?.vendorName?.toString().trim().toLowerCase() === value?.toString().trim().toLowerCase()) ?? []
      if (supplier?.length ===0) {
        Invalid = true;
      }
    }
    return Invalid;
  }

  
  filterOptions(options: any[], value: string, control: string): any[] {
    const filterValue = value ? value?.toLowerCase() : null;
  
    if (value === null || value === '') {
      return options;
    }

    // console.log("filterValue", filterValue);

    if (control === 'supplier') {
      return options.filter((option: { [x: string]: string; }) =>
        option['vendorName']?.toLowerCase()?.includes(filterValue!.toLowerCase())
      );
    }

    else return [];
  }

 
 

    
 

}

