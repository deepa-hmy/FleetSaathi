import {
  animate,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  Renderer2,
  ViewChild,
} from '@angular/core';
import {
  MatDialog,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { CommonModelComponent } from '../common-model/common-model.component';
import { ToasterService } from '../../../shared/services/toaster.service';
import { FormControl } from '@angular/forms';
import { VehicleServiceEntryService } from '../vehicle-service-entry.service';
import { ReportIssueEntryFormComponent } from '../../report-issue-entry/report-issue-entry-form/report-issue-entry-form.component';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { EditPartLabourComponent } from '../edit-part-labour/edit-part-labour.component';
import { firstValueFrom } from 'rxjs';
import { timeStamp } from 'console';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { MatCheckboxChange } from '@angular/material/checkbox';

@Component({
  selector: 'app-service-issues-details',
  templateUrl: './service-issues-details.component.html',
  styleUrls: ['./service-issues-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  animations: [
    trigger('detailExpand', [
      state('collapsed', style({ height: '0px', minHeight: '0' })),
      state('expanded', style({ height: '*' })),
      transition(
        'expanded <=> collapsed',
        animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')
      ),
    ]),
  ],
})
export class ServiceIssuesDetailsComponent {
  @Input() vehicleId: any;
  @Input() odometerReading: any;
  @Input() serviceData: any;
  @Input() seDocId: string = '';
  @Input() action: any;
  @Input() setDocumentData: any = {};
  @Output() scrollParentToTop = new EventEmitter<void>();
  @Output() deleteServiceList = new EventEmitter<void>();

  // @Output() serviceList = new EventEmitter<any>();
  dialogConfig = new MatDialogConfig();
  @ViewChild('description') description: ElementRef;
  @ViewChild('labourCost') labourCost: ElementRef;
  @ViewChild('estimationTime') estimationTime: ElementRef;
  @ViewChild('labourCostTax') labourCostTax: ElementRef;
  @ViewChild('taxPer') taxPer: ElementRef;
  @ViewChild('quantity') quantity: ElementRef;
  @ViewChild('rate') rate: ElementRef;
  panelOpenState = false;
  columnsToDisplayService = ['desc', 'labour', 'parts', 'total', 'isResolved','action'];
  columnsToDisplay = ['desc', 'labour', 'parts', 'total','isResolved','action'];

  columnsToLabourDisplay = [
    'jobName',
    'description',
    'estimationTime',
    'rate',
    'taxPer',
    'taxAmount',
    'labourCost',
    'action',
  ];
  columnsToPartDisplay = [
    'part',
    'make',
    'model',
    'description',
    'rate',
    'quantity',
    'taxPer',
    'taxAmount',
    'cost',
    'action',
  ];
  displayedLabourTabColumns = [
    'item',
    'labour',
    'desc',
    'time',
    'cost',
    'taxPer',
    'taxAmt',
    'labourCost'
  ];
  displayedPartTabColumns = [
    'item',
    'part',
    'rate',
    'qty',
    'taxPer',
    'taxAmt',
    'cost',
    'action'
  ];
  dataSource: FormControl = new FormControl();
  categoryData: any[] = [];
  faultData: any[] = [];
  labourDataSource: any = [];
  partDataSource: any = [];
  // expandedElement: any;
  expandedElement: any | null = null;
  expandedInnerElement: any | null = null;
  dynamicStyles: any = {
    color: '#fff',
    background: '#fff',
  };
  taxAmount: number;
  taxAmountPart: number;
  totalPartTaxAmt: any;
  totalPartCost: any;
  totalPartRate: any;
  itemDataList: any;
  warehouseId: string = '';
  partMaster: any;
  partMake: any;
  partModel: any;
  isResolved:boolean=true ;
  partSubTotal: any;

  constructor(
    public cdRef: ChangeDetectorRef,
    public toasterService: ToasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public vehicleServiceEntryService: VehicleServiceEntryService,
    public dialog: MatDialog,
    public serviceItemMasterService: ServiceItemMasterService,
    public vehicleIssueEntryService: ReportIssueEntryService,
    public createFormDialogRef: MatDialogRef<ServiceIssuesDetailsComponent>
  ) {

    this.dataSource.setValue(null)
  }


  async ngOnInit() {
    this.vehicleServiceEntryService.dataChange.subscribe((res: any) => {
      this.dataSource.patchValue(res);
    
      console.log("existingArray3", res);
      console.log("this.dataSource.value", this.dataSource.value);
    });

    let locationMaster = await firstValueFrom(this.vehicleServiceEntryService.getAllLocationData())
    this.partMaster = await firstValueFrom(this.vehicleServiceEntryService.getPartMaster())
    this.partMake = await firstValueFrom(this.vehicleServiceEntryService.getPartMake())
    this.partModel = await firstValueFrom(this.vehicleServiceEntryService.getPartModel())

    this.warehouseId = locationMaster[0]?.['id'];
    console.log("warehouseId", this.warehouseId);

    this.serviceItemMasterService.getAllItemMaster().subscribe(data => {
      console.log('itemDataList', data);
      // const newData = this.data.data ? this.data.data : [];
      // if (newData && newData.length)
      //   data = data.filter(
      //     (x: any) => !newData.some((y: any) => y.id === x.id)
      //   );
      this.itemDataList = data;
    });

    if (this?.setDocumentData) {
      console.log("this.setDocumentData", this.setDocumentData);

      this.maintenanceScheduleData();
    }

    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  }

  async refreshData() {
    console.log("called");
    this.partMaster = await firstValueFrom(this.vehicleServiceEntryService.getPartMaster())
    this.partMake = await firstValueFrom(this.vehicleServiceEntryService.getPartMake())
    this.partModel = await firstValueFrom(this.vehicleServiceEntryService.getPartModel())
  }
getTotalCost(part: any): number {
  const rate = Number(part?.rate ?? 0);
  const qty = Number(part?.quantity ?? 0);
  return rate * qty;
}
  async maintenanceScheduleData() {
    let data: any = {
      id: this.setDocumentData.id,
      frequencyInTime: this.setDocumentData.frequencyInTime,
      frequencyInTimeType: this.setDocumentData.frequencyInTimeType,
      lastPerformedDate: this.setDocumentData.lastPerformedDate,
      lastPerformedKms: this.setDocumentData.lastPerformedKms,
      nextDueDate: this.setDocumentData.nextDueDate,
      nextDueKms: this.setDocumentData.nextDueKms,
      status: this.setDocumentData.status ?? 'Active',
      frequencyInKm: this.setDocumentData?.frequencyInKm,
      priorityLevel: this.setDocumentData?.priorityLevel,
      desc: this.setDocumentData?.itemName ?? null,
      itemName: this.setDocumentData?.itemName ?? null,
      module: 'serviceItemMaster',
      itemType: 'Schedule',
      labour: 0,
      parts: 0,
      total: 0,
      labourDetails: [],
      partDetails: [],
      labourCostTaxValue: 0,
    };

    const existingArray: any[] = Array.isArray(this.dataSource.value)
      ? [...this.dataSource.value]
      : [];
    existingArray.push(data);
    await this.dataSource.setValue(existingArray);
    console.log("existingArray5", existingArray);

    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  }


  getPartSubTotalValue(element: any, column: string, page?: number): any {
    // console.log("element Labour Part", element, column, page);
    this.totalPartTaxAmt = element.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = Number(curr['rate']) ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = Number(curr.taxPer) ?? 0; // Get the tax percentage, default to 0
      const taxAmount = Number(columnValue * (taxPercentage / 100)); // Calculate the tax amount
      // console.log("totalvalue1", acc + taxAmount);

      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);

    this.totalPartRate = element.reduce((acc: number, curr: any) => {
      // console.log("totalvalue2", acc + (curr.rate ?? 0));
      return acc + Number(curr.rate ?? 0);
    }, 0);

    // this.cdRef.detectChanges();

    element.totalPartTaxAmt = Number(this.totalPartTaxAmt);
    element.totalPartRate = Number(this.totalPartRate);
  
    // console.log("totalvalue3", element.reduce(
    //   (acc: any, curr: any) => acc + (curr[column] ?? 0),
    //   0
    // ));
    this.partSubTotal = element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
  
   
    return this.partSubTotal
  }
  getTotalLabourPartValue(element: any, column: string, page?: number): any {
    // console.log("element Labour Part", element, column, page);
    this.totalPartTaxAmt = element.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = Number(curr['rate']) ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = Number(curr.taxPer) ?? 0; // Get the tax percentage, default to 0
      const taxAmount = Number(columnValue * (taxPercentage / 100)); // Calculate the tax amount
      // console.log("totalvalue1", acc + taxAmount);

      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);

    this.totalPartRate = element.reduce((acc: number, curr: any) => {
      // console.log("totalvalue2", acc + (curr.rate ?? 0));
      return acc + Number(curr.rate ?? 0);
    }, 0);

    // this.cdRef.detectChanges();

    element.totalPartTaxAmt = Number(this.totalPartTaxAmt);
    element.totalPartRate = Number(this.totalPartRate);
    // console.log("totalvalue3", element.reduce(
    //   (acc: any, curr: any) => acc + (curr[column] ?? 0),
    //   0
    // ));
    const totalPartCost = element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
  
    this.totalPartCost=Number(totalPartCost)+Number(element.partRoundingOff??0);
    return this.totalPartCost
  }
  getTotalPartValue(element: any, column: string, page: any): any {
    // console.log("getTotalPartValue", element, column, page);
    this.totalPartTaxAmt = element.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = Number(curr['rate']) ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = Number(curr.taxPer) ?? 0; // Get the tax percentage, default to 0
      const taxAmount = Number(columnValue * (taxPercentage / 100)); // Calculate the tax amount
      console.log("totalvalue1", acc + taxAmount);

      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);

    this.totalPartRate = element.reduce((acc: number, curr: any) => {
      console.log("totalvalue2", acc + Number(curr.rate ?? 0));
      return acc + Number(curr.rate ?? 0);
    }, 0);

    // this.cdRef.detectChanges();

    page['totalPartTaxAmt'] = Number(this.totalPartTaxAmt);
    page['totalPartRate'] = Number(this.totalPartRate);
    console.log("totalvalue3", element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    ));
    const totalPartCost = element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
   
    this.totalPartCost=Number(totalPartCost)+Number(page.partRoundingOff??0);   
    return Number(this.totalPartCost)
  }

  getPartSubTotal(element: any, column: string, page: any): any {
    // console.log("getTotalPartValue", element, column, page);
    this.totalPartTaxAmt = element.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = Number(curr['rate']) ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = Number(curr.taxPer) ?? 0; // Get the tax percentage, default to 0
      const taxAmount = Number(columnValue * (taxPercentage / 100)); // Calculate the tax amount
      console.log("totalvalue1", acc + taxAmount);

      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);

    this.totalPartRate = element.reduce((acc: number, curr: any) => {
      console.log("totalvalue2", acc + Number(curr.rate ?? 0));
      return acc + Number(curr.rate ?? 0);
    }, 0);

    // this.cdRef.detectChanges();

    page['totalPartTaxAmt'] = Number(this.totalPartTaxAmt);
    page['totalPartRate'] = Number(this.totalPartRate);
    console.log("totalvalue3", element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    ));
    this.partSubTotal = element.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
    return Number(this.partSubTotal)
  }

  getTotalValueByFlag(data: any, type: any = null, field: any = null) {
    if (type == 'parts') {
      // let tableDataValue = this.dataSource.value?.[0];
      // let partsData = tableDataValue?.['partDetails'];
      // console.log("element.partDetails",partsData);
      if (data && data?.length > 0) {
        if (field === 'taxAmt') {
          // Calculate total tax amount from the array of objects
          return data.reduce((acc: number, curr: any) => {
            const { quantity, rate, taxPer } = curr;
            const taxAmount = (quantity * rate * (taxPer || 0)) / 100;
            return acc + taxAmount;
          }, 0);
        }
        if (field === 'totalAmount') {
          // Calculate total amount including tax
          return data.reduce((acc: number, curr: any) => {
            const { quantity, rate, taxPer } = curr;
            const taxAmount = (quantity * rate * (taxPer || 0)) / 100;
            const totalAmount = (quantity * rate) + taxAmount;
            return acc + totalAmount;
          }, 0);
        }

      }


    }

  }

  ngOnDestroy() {
    this.dataSource.setValue(null)
    this.vehicleServiceEntryService.changeServiceData(null); // 10/2/25
    this.vehicleId = null
  }

  getTotalValue(column: string): any {
    // console.log("this.dataSource.value",this.dataSource.value);

    return this.dataSource.value?.reduce(
      (acc: any, curr: any) => {
        return acc + curr?.selectedObjs?.reduce(
          (acc1: any, curr1: any) => acc1 + (curr1[column] ?? 0),
          0
        )
      }, 0)
  }

  // getTotalLabourTaxWithRoundingOffValue(subElement: any, column: string, element: any): any {
  //   console.log("subElement",subElement);
  //   console.log("column",column);
  //   console.log("element",element);

  //   element.isEdited = false;
  //   const val = subElement.reduce(
  //     (acc: any, curr: any) => acc + (curr[column] ?? 0),
  //     0
  //   );
  //   const taxInputElement =
  //     this.labourCostTax?.nativeElement?.value ?? element.labourCostTaxValue;
  //   const tax = Number(taxInputElement) ?? 0;
  //   element.labourCostTaxValue = tax;
  //   element.labour = val + val * (tax / 100);
  //   this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  //   return element.labour;
  // }

  getTotalLabourTaxValue(subElement: any, column: string, element: any): any {
    // Log the input values for debugging purposes
    // console.log("subElement", subElement);
    // console.log("column", column);
    // console.log("element", element);
    element.isEdited = false;

    // Calculate the total value from the specified column in subElement
    const val = subElement.reduce(
      (acc: any, curr: any) => {
        const columnValue = curr[column] ?? 0;
        const taxPercentage = curr.taxPer ?? 0;
        return acc + columnValue + (columnValue * (taxPercentage / 100));
      },
      0
    );

    const rate = subElement.reduce(
      (acc: any, curr: any) => acc + (curr[column] ?? 0),
      0
    );

    const totalTaxAmt: any = subElement.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = curr[column] ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = curr.taxPer ?? 0; // Get the tax percentage, default to 0
      const taxAmount = columnValue * (taxPercentage / 100); // Calculate the tax amount
      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);


    // console.log("val rate totalTaxAmt", val, rate, totalTaxAmt);

    const taxInputElement =
      this.labourCostTax?.nativeElement?.value ?? element.labourCostTaxValue;
    console.log("taxInputElement", taxInputElement);
    const tax = Number(taxInputElement) ?? 0;
    console.log("tax", tax);
    element.labourCostTaxValue = tax;

    const taxPercentage = element.taxPer ?? 0; // Get the tax percentage from the item
    const totalTax = (val + val * (taxPercentage / 100));
    element.labourSubTotal = totalTax;
    element.totalLabourRate = rate;
    element.totalTaxAmt = totalTaxAmt;
    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    return element.labourSubTotal; // Return the total labour cost including both taxes
  }

  getTotalLabourTaxWithRoundingOffValue(subElement: any, column: string, element: any): any {
    // Log the input values for debugging purposes
    // console.log("subElement", subElement);
    // console.log("column", column);
    // console.log("element", element);
    element.isEdited = false;

    // Calculate the total value from the specified column in subElement
    const val = subElement.reduce(
      (acc: any, curr: any) => {
        const columnValue = curr[column] ?? 0;
        const taxPercentage = curr.taxPer ?? 0;
        return acc + columnValue + (columnValue * (taxPercentage / 100));
      },
      0
    );

    const rate = subElement.reduce(
      (acc: any, curr: any) => acc + (curr[column] ?? 0),
      0
    );

    const totalTaxAmt: any = subElement.reduce((acc: number, curr: { [x: string]: number; taxPer: number; }) => {
      const columnValue = curr[column] ?? 0; // Get the value of the specified column, default to 0
      const taxPercentage = curr.taxPer ?? 0; // Get the tax percentage, default to 0
      const taxAmount = columnValue * (taxPercentage / 100); // Calculate the tax amount
      return acc + taxAmount; // Accumulate the total tax amount
    }, 0);


    // console.log("val rate totalTaxAmt", val, rate, totalTaxAmt);

    const taxInputElement =
      this.labourCostTax?.nativeElement?.value ?? element.labourCostTaxValue;
    console.log("taxInputElement", taxInputElement);
    const tax = Number(taxInputElement) ?? 0;
    console.log("tax", tax);
    element.labourCostTaxValue = tax;

    const taxPercentage = element.taxPer ?? 0; // Get the tax percentage from the item
    const totalTax = (val + val * (taxPercentage / 100));
    const labourRoundingOff=element.labourRoundingOff??0;
    element.labour = Number(totalTax) + Number(labourRoundingOff);
    element.totalLabourRate = rate;
    element.totalTaxAmt = totalTaxAmt;
    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    return element.labour; // Return the total labour cost including both taxes
  }

  getProviderLabourTotal(element: any) {
    return element?.selectedObjs?.reduce(
      (acc: any, curr: any) => acc + (curr.labour ?? 0),
      0
    );
  }

  getProviderPartsTotal(element: any) {
    let getProviderPartsTotal = element?.selectedObjs?.reduce(
      (acc: any, curr: any) => acc + (curr.parts ?? 0),
      0
    );
    return getProviderPartsTotal;
  }

  getProviderFinalTotal(element: any) {
    return element?.selectedObjs?.reduce(
      (acc: any, curr: any) => acc + (curr.total ?? 0),
      0
    );
  }

  getAllProviderLabourTotal() {
    return this.dataSource?.value.reduce(
      (acc: any, curr: any) => {
        const labourTotal = curr?.selectedObjs?.reduce((itemAcc: any, item: any) => {
          return itemAcc + (item?.labour ?? 0);
        }, 0);
        return acc + labourTotal;
      }, 0);
  }

  getAllProviderPartsTotal() {
    return this.dataSource?.value.reduce(
      (acc: any, curr: any) => {
        const partsTotal = curr?.selectedObjs?.reduce((itemAcc: any, item: any) => {
          return itemAcc + (item?.parts ?? 0);
        }, 0);
        return acc + partsTotal;
      }, 0);
  }

  getAllProviderFinalTotal() {
    return this.dataSource?.value.reduce(
      (acc: any, curr: any) => {
        const finalTotal = curr?.selectedObjs?.reduce((itemAcc: any, item: any) => {
          return itemAcc + (item?.total ?? 0);
        }, 0);
        return acc + finalTotal;
      }, 0);
  }


  //   return this.dataSource.value.reduce(
  //   (acc: any, curr: any) => acc + (curr.labour ?? 0),
  //   0
  // );


  taxEdit(element: any) {
    element.isEdited = true;
    element.labourCostTaxValue ?? 0;
  }

  getLabourPart(element: any) {
    // console.log("getLabourPart", element);
    element.total = element.parts + element.labour;
    return element.total;
  }

  getBadgeColor(cellValue: string) {
    // console.log("cellValue", cellValue);
    if (cellValue === 'maintenanceSchedule' || cellValue === 'Schedule') {
      this.dynamicStyles.color = '#000';
      // this.dynamicStyles.background = '#dfe1fb';
      this.dynamicStyles.background = '#5f6bec';
    }
    else if (cellValue === 'serviceItemMaster' || cellValue === 'Unschedule') {
      this.dynamicStyles.color = '#ffff';
      // this.dynamicStyles.background = '#606aed';
      this.dynamicStyles.background = '#5f6bec';
    }
    else if (cellValue === 'vehicleIssueEntry' || cellValue === 'Faults') {
      this.dynamicStyles.color = '#000';
      // this.dynamicStyles.background = '#efddf3';
      this.dynamicStyles.background = '#ec5fbd';
    }
    else {
      this.dynamicStyles.color = '#ffff';
      this.dynamicStyles.background = '#b157c1';
    }
    return this.dynamicStyles;
  }

  // getBadgeClass(cellValue: string): string {
  //   console.log("cellValue",cellValue);

  //   if (cellValue === 'maintenanceSchedule' || cellValue === 'Schedule') {
  //     return 'badge-schedule';
  //   } else if (cellValue === 'serviceItemMaster' || cellValue === 'Unschedule') {
  //     return 'badge-unschedule';
  //   } else if (cellValue === 'vehicleIssueEntry' || cellValue === 'Faults') {
  //     return 'badge-faults';
  //   } else {
  //     return 'badge-default';
  //   }
  // }


  truncateTitle(title: string | null, maxLength: number = 20): string {
    if (title && title.length > maxLength) {
      return title.substring(0, maxLength) + '...'; // Truncate and append '...'
    }
    return title ?? ''; // Return an empty string if title is null
  }


  calculateTax(item: any) {
    // if (this.taxPer && this.taxPer.nativeElement) {
    // let taxValue = Number(this.taxPer.nativeElement.value)
    let labourCostValue = item?.labourCost || 0;
    let taxValue = item?.taxPer || 0;
    this.taxAmount = Number((labourCostValue * taxValue) / 100);
    return this.taxAmount.toFixed(2);
    // }
    // else if (this.labourCost && this.labourCost.nativeElement) {
    //   let labourCostValue = Number(this.labourCost.nativeElement.value)
    //   let taxValue = Number(this.taxPer.nativeElement.value)
    //   console.log("taxValue labour", taxValue,labourCostValue);
    //   console.log("taxValue labourCost", (labourCostValue * taxValue) / 100);
    //   this.taxAmount = (labourCostValue * taxValue) / 100;
    //   return this.taxAmount;
    // }
    // return 0; // Return 0 if taxPer is not defined
  }

  calculateTaxForPart(item: any) {
    // console.log("calculateTotalAmtForPart", item);
    // let partCostValue = item.rate || 0;
    // let taxValue = item.taxPer || 0;
    this.taxAmountPart = (item.quantity * item.rate * (item.taxPer || 0)) / 100;
    return this.taxAmountPart;
  }

  calculateTotalAmt(item: any) {
    let labourCostValue = item.labourCost || 0;
    return this.taxAmount + labourCostValue

    // let taxValue = item.taxPer || 0;
    // item.labourCost = this.taxAmount + labourCostValue;
  }

  calculateTotalFromListAmt(item: any) {
    let labourCostValue = item.labourCost || 0;
    let taxPer = item.taxPer || 0;
    // first calculate total Tax Amount 
    let taxAmount = (labourCostValue * taxPer) / 100;
    return taxAmount + labourCostValue;
  }

  calculateTotalAmtForPart(item: any) {
    console.log("calculateTotalAmtForPart", item);

    const taxAmount = (item.quantity * item.rate * (item.taxPer || 0)) / 100;
    const totalAmount = (item.quantity * item.rate) + taxAmount;
    return totalAmount
    // let partCostValue = item.rate || 0;
    // return this.taxAmountPart + partCostValue
    // let taxValue = item.taxPer || 0;
    // item.labourCost = this.taxAmount + labourCostValue;
  }

  getTotalLabourCost(labourCost: any) {

  }

  // updateTax(item: any, labourCostValue: string) {
  //   const taxValue = this.taxPer && this.taxPer.nativeElement ? parseFloat(this.taxPer.nativeElement.value) || 0 : 0;
  //   const labourCost = parseFloat(labourCostValue) || 0; // Default to 0 if conversion fails

  //   console.log("taxValue", taxValue);
  //   console.log("labourCost", labourCost);

  //   const calculatedTax = (labourCost * taxValue) / 100;
  //   console.log("Calculated Tax", calculatedTax);

  //   // Store the calculated tax in your taxAmounts object using a unique key
  //   this.taxAmounts[item.id] = calculatedTax; // Assuming `item` has an `id` property
  // }


  openCommonModel(flag: string, data: any, vehicle: any = null, serviceData: any = null, parentFormData: any = null) {
    this.dialogConfig = new MatDialogConfig();
    this.dialogConfig.maxWidth = '80vw';
    this.dialogConfig.maxHeight = '100vh';
    this.dialogConfig.minWidth = '30vw';
    this.dialogConfig.minHeight = '30vh';
    this.dialogConfig.enterAnimationDuration = '200ms';
    this.dialogConfig.exitAnimationDuration = '100ms';
    this.dialogConfig.disableClose = true;
    this.dialogConfig.data = {
      module: flag,
      vehicleId: this.vehicleId,
      odometerReading: this.odometerReading,
      data: data,
      vehicle: vehicle ?? null,
      serviceData: serviceData ?? [],
      parentFormData: parentFormData ?? [],
    };
    if (flag === 'partMaterialMaster') {
      this.dialogConfig.data['warehouseId'] = this.warehouseId ?? null;
      this.dialogConfig.data['action'] = 'create';
      this.dialogConfig.data['selectPartToggle'] = 'Purchased';
    }
  }

  addSubDataModel(element: any, flag: string) {
    this.openCommonModel(
      flag,
      flag === 'partMaterialMaster'
        ? element.partDetails
        : element.labourDetails
    );
    const dialogRef = this.dialog.open(CommonModelComponent, this.dialogConfig);
    dialogRef.afterClosed().subscribe(async result => {
      console.log('Dialog result:', result);
      if (!result) return;
      // small delay so DOM updates

      if (flag === 'labourJobMaster') {
        const tempArray = await Promise.all(
          result.map(async (item: any) => {
            return {
              jobName: item.jobName,
              labourCost: item.labourCost ?? 0,
              description: item.description,
              estimationTime: item.estimationTime ?? 0,
              id: item.id,
            };
          })
        );
        element.labourDetails = [...element.labourDetails, ...tempArray];
        // element.labourDetails = tempArray;
        // element.labourCostTaxValue =
        //   element.labourCostTaxValue ??
        //   Number(this.labourCostTax?.nativeElement?.innerHTML);
      //  console.log(element.roundingOff,'roundingOff');
      if(element.labourRoundingOff===undefined || element.labourRoundingOff===null||element.labourRoundingOff===0){
        element.labourRoundingOff = 0; 
      }
    
      element.labourSubTotal = this.getTotalLabourTaxValue(
        element.labourDetails,
        'labourCost',
        element
      );      
      element.labour = this.getTotalLabourTaxWithRoundingOffValue(
        element.labourDetails,
        'labourCost',
        element
      );
        // this.labourMaster = [...this.labourMaster, element.labourDetails];
        // console.log('this.labourMaster', this.labourMaster);
        this.vehicleServiceEntryService.changeServiceData(
          this.dataSource.value
        );
      } else if (flag === 'partMaterialMaster') {
        await this.refreshData();//refresh part make model
        console.log("after called");
        const rawData = Array.isArray(result) ? result : result?.data ? [result.data] : [];
        console.log('result of rawData', rawData);
        const tempArray = await Promise.all(
          rawData.map(async (item: any) => {
            console.log("result of part", item);
            if (item.type == 'stockIssue') {
              return {
                id: item?.id ?? null,
                part: item?.part ?? null,
                make: item?.make ?? null,
                model: item?.model ?? null,
                rate: 0,
                quantity: Number(item?.issuedQty) ?? 0,
                issuedQty: Number(item?.issuedQty) ?? 0,
                usedIussedQty: item?.usedIussedQty ? Number(item?.usedIussedQty) : 0,
                partSerialNumber: item?.partSerialNumber,
                partSerialNumberIds: item?.partSerialNumberIds,
                sid: item?.sid,
                taxPer: 0,
                taxAmount: 0,
                cost: 0,
                type: item?.type ?? null,
                soeRefId: item.soeRefId ?? null
              }
            }
            else if (item.type == 'stockOutwardIssue') {
              return {
                id: item?.id ?? null,
                part: item?.part ?? null,
                make: item?.make ?? null,
                model: item?.model ?? null,
                availableQty: Number(item?.availableQty) ?? 0,
                rate: 0,
                quantity: Number(item?.issuedQty) ?? 0,
                partSerialNumber: item?.partSerialNumber ?? [],
                sid: item?.sid,
                taxPer: 0,
                warehouseId: item?.warehouseId ?? null,
                partSerialNumberIds: item?.partSerialNumberIds ?? [],
                taxAmount: 0,
                cost: 0,
                type: item?.type ?? null,
                remarks: item?.remarks ?? null,
              }
            }
            return {
              // partName: item.partName,
              // rate: item.rate ?? 0,
              // quantity: item.type == 'Issued' ? item?.issuedQty : item.quantity ?? 1,
              // taxPer: item.gstPercentage ?? 0,
              // taxAmount: item.taxAmount ?? 0,
              // cost: item.cost ?? 0,
              // // issuedQty: item.issuedQty,
              // soeRefId: item.soeRefId ?? null,
              // type: item.type ?? 'Purchased',
              // id: item.id,

              part: item?.part ?? null,
              make: item?.make ?? null,
              model: item?.model ?? null,
              rate: Number(item?.cost) ?? 0,
              unitPrice: Number(item?.unitPrice) ?? 0,
              quantity: Number(item?.qtyReceived) ?? 1,
              taxPer: Number(item?.taxPer) ?? 0,
              taxAmount: Number(item?.taxAmt) ?? 0,
              cost: Number(item?.totalValue) ?? 0,
              type: 'Purchased',
              inWarranty: item?.inWarranty ?? false,
              warrantyPeriod: item?.warrantyPeriod ?? null,
              warrantyPeriodType: item?.warrantyPeriodType ?? null,
              warrantyStartDate: new Date(item?.warrantyStartDate) ?? null,
              warrantyExpiryDate: new Date(item?.warrantyExpiryDate) ?? null,
              availableQty: Number(item?.availableQty) ?? 0,
              conditionOfStock: item?.conditionOfStock ?? 'Good',
              remarks: item?.remarks ?? null,
              partSerialNumber: item?.partSerialNumber ?? null,
              partNumber: item?.partNumber ?? null,
            };
          })
        );
        // element.partDetails = tempArray;
        // element.partDetails = [...element.partDetails, ...tempArray];

        element.partDetails = tempArray && tempArray.length > 0
          ? [...element.partDetails, ...tempArray]
          : [];


          if(element.partRoundingOff===undefined || element.partRoundingOff===null||element.partRoundingOff===0){
            element.partRoundingOff = 0; 
          }

        element.partSubTotal = this.getPartSubTotal(
            element.partDetails,
            'cost',
            element
          )
          console.log(this.partSubTotal);
        element.parts = this.getTotalPartValue(
          element.partDetails,
          'cost',
          element
        )
        
      
        const partMap = new Map(this.partMaster.map((m: any) => [m.id, m.partName]));
        const makeMap = new Map(this.partMake.map((m: any) => [m.id, m.value]));
        const modelMap = new Map(this.partModel.map((m: any) => [m.id, m.value]));

        // Map over items and assign values
        element.partDetails.forEach((item: any) => {
          item.partName = partMap.get(item.part) ?? null;
          item.makeName = makeMap.get(item.make) ?? null;
          item.modelName = modelMap.get(item.model) ?? null;
        });

        element.warehouseId = this.warehouseId ?? rawData[0]?.warehouseId ?? null;
        this.vehicleServiceEntryService.changeServiceData(
          this.dataSource.value
        );
        console.log("this.dataSource.value 522", this.dataSource.value);
      }
    });
    console.log("this.dataSource.value 527", this.dataSource.value);
  }

  // editSubDataModel(item: any, flag: string, action: string, warehouseId: string, index: number, element: any, serviceProviderId: any) {
  //   console.log("editSubDataModel", item);
  //   console.log("editSubDataModel element", element);
  //   console.log("serviceProviderId ", serviceProviderId);
  //   if (item.type == 'stockIssue') {
  //     this.openEditPartLabourFormDialog(item, '200ms', '100ms', element, 'part');
  //     return;
  //   }
  //   console.log("index", index);
  //   this.dialogConfig = new MatDialogConfig();
  //   this.dialogConfig.maxWidth = '80vw';
  //   this.dialogConfig.maxHeight = '90vh';
  //   this.dialogConfig.minWidth = '30vw';
  //   this.dialogConfig.minHeight = '30vh';
  //   this.dialogConfig.enterAnimationDuration = '200ms';
  //   this.dialogConfig.exitAnimationDuration = '100ms';
  //   this.dialogConfig.disableClose = true;
  //   this.dialogConfig.data = {
  //     module: flag,
  //     action: action,
  //     vehicleId: this.vehicleId,
  //     odometerReading: this.odometerReading,
  //     data: item,
  //     warehouseId: warehouseId ?? null,
  //     seDocId: this.seDocId
  //   };
  //   const dialogRef = this.dialog.open(CommonModelComponent, this.dialogConfig);
  //   dialogRef.afterClosed().subscribe(async result => {
  //     console.log('Dialog result:', result);
  //     if (!result) return;
  //     if (flag === 'partMaterialMaster') {
  //       const rawData = Array.isArray(result) ? result : result?.data ? result.data : null;
  //       console.log('result of rawData', rawData);
  //       rawData['rate'] = rawData?.cost ?? 0;
  //       rawData['quantity'] = rawData?.qtyReceived ?? 1;
  //       rawData['cost'] = rawData?.totalValue ?? 0;
  //       rawData['taxPer'] = rawData?.taxPer ?? 0;
  //       rawData['taxAmount'] = rawData?.taxAmt ?? 0;

  //       const updatedData = [...this.dataSource.value]; // clone array
  //       const serviceProviderUpdatedData = updatedData.find((item: any) => item.serviceProvider === serviceProviderId);
  //       console.log("serviceProviderUpdatedData", serviceProviderUpdatedData)
  //       const selectedObjs = [...serviceProviderUpdatedData?.selectedObjs]; // clone nested array
  //       const partDetails = selectedObjs?.find((item:any)=>item?.itemName == element?.itemName)?.partDetails; // clone nested array
  //       partDetails[index] = rawData; // update part
  //       console.log("rawData", rawData)

  //       const partMap = new Map(this.partMaster.map((m: any) => [m.id, m.partName]));
  //       const makeMap = new Map(this.partMake.map((m: any) => [m.id, m.value]));
  //       const modelMap = new Map(this.partModel.map((m: any) => [m.id, m.value]));

  //       // Map over items and assign values
  //        partDetails.forEach((item: any) => {
  //         item.partName = partMap.get(item.part) ?? null;
  //         item.makeName = makeMap.get(item.make) ?? null;
  //         item.modelName = modelMap.get(item.model) ?? null;
  //       });

  //       updatedData[0] = {
  //         ...updatedData[0],
  //         partDetails: partDetails // assign new partDetails array
  //       };

  //       this.dataSource.setValue(updatedData); // update FormControl
  //       this.vehicleServiceEntryService.changeServiceData(
  //         updatedData
  //       );
  //       console.log("this.dataSource.value 522", this.dataSource.value);
  //     }
  //   });
  //   console.log("this.dataSource.value 527", this.dataSource.value);
  // }

  editSubDataModel(
    item: any,
    flag: string,
    action: string,
    warehouseId: string,
    index: number,
    element: any,
    serviceProviderId: any
  ) {
    console.log("editSubDataModel", item);
    console.log("editSubDataModel element", element);
    console.log("serviceProviderId ", serviceProviderId);

    if (item.type == 'stockIssue') {
      this.openEditPartLabourFormDialog(item, '200ms', '100ms', element, 'part');
      return;
    }

    console.log("index", index);

    this.dialogConfig = new MatDialogConfig();
    this.dialogConfig.maxWidth = '80vw';
    this.dialogConfig.maxHeight = '90vh';
    this.dialogConfig.minWidth = '30vw';
    this.dialogConfig.minHeight = '30vh';
    this.dialogConfig.enterAnimationDuration = '200ms';
    this.dialogConfig.exitAnimationDuration = '100ms';
    this.dialogConfig.disableClose = true;
    this.dialogConfig.data = {
      module: flag,
      action: action,
      vehicleId: this.vehicleId,
      odometerReading: this.odometerReading,
      data: item,
      selectPartToggle: item.type == "Purchased" ? "Purchased" : 'From Inventory',
      // warehouseId: warehouseId ?? null,
      seDocId: this.seDocId
    };

    if (item.type == "stockOutwardIssue") {
      this.dialogConfig.data['warehouseId'] = item.warehouseId ?? null;
    }
    else {
      this.dialogConfig.data['warehouseId'] = warehouseId ?? null;
    }
    const dialogRef = this.dialog.open(CommonModelComponent, this.dialogConfig);

    dialogRef.afterClosed().subscribe(async result => {
      console.log('Dialog result:', result);
      if (!result) return;

      if (flag === 'partMaterialMaster') {
        const rawData = Array.isArray(result)
          ? result
          : result?.data
            ? result.data
            : null;

        if (!rawData) return;

        if (item.type == "stockOutwardIssue") {
          rawData['quantity'] = rawData?.issuedQty ? Number(rawData?.issuedQty) : 1;
        }
        else {
          rawData['quantity'] = rawData?.qtyReceived ? Number(rawData?.qtyReceived) : 1;
        }
        rawData['rate'] = rawData?.cost ? Number(rawData?.cost) : 0;
        // rawData['quantity'] = rawData?.qtyReceived ? Number(rawData?.qtyReceived) : 1;
        rawData['cost'] = rawData?.totalValue ? Number(rawData?.totalValue) : 0;
        rawData['taxPer'] = rawData?.taxPer ? Number(rawData?.taxPer) : 0;
        rawData['taxAmount'] = rawData?.taxAmt ? Number(rawData?.taxAmt) : 0;

        console.log("rawData", rawData);

        // ✅ Create new array so Angular change detection sees it
        const updatedPartDetails = [...element.partDetails];
        updatedPartDetails[index] = {
          ...updatedPartDetails[index], // keep old values
          ...rawData                     // overwrite with new ones
        };

        element.partDetails = updatedPartDetails; // reassign array

        
        if(element.partRoundingOff===undefined || element.partRoundingOff===null){
          element.partRoundingOff = 0; 
        }

        element.partSubTotal = this.getPartSubTotal(
          element.partDetails,
          'cost',
          element
        );
        element.parts = this.getTotalPartValue(
          element.partDetails,
          'cost',
          element
        );

        const partMap = new Map(this.partMaster.map((m: any) => [m.id, m.partName]));
        const makeMap = new Map(this.partMake.map((m: any) => [m.id, m.value]));
        const modelMap = new Map(this.partModel.map((m: any) => [m.id, m.value]));

        element.partDetails = element.partDetails.map((p: any) => ({
          ...p,
          partName: partMap.get(p.part) ?? null,
          makeName: makeMap.get(p.make) ?? null,
          modelName: modelMap.get(p.model) ?? null
        }));

        this.vehicleServiceEntryService.changeServiceData(
          this.dataSource.value
        );
        console.log("this.dataSource.value 522", this.dataSource.value);
      }
    });

    console.log("this.dataSource.value 527", this.dataSource.value);
  }


  async addServiceModel(flag: string, vehicle: any = null, serviceData: any = null, parentFormData: any = null) {
    console.log("Flag", flag);

    if (!this.vehicleId) {
      this.toasterService.success('No vehicle data found.');
      return;
    }
    this.categoryData = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster());
    this.faultData = await firstValueFrom(this.vehicleIssueEntryService.getFaultTypes())


    if (flag === 'maintenanceSchedule') {
      // this.addNewServiceItem();
      //  } 
      // else {
      console.log("openCommonModel dataSource.Value", this.dataSource.value);
      this.openCommonModel(flag, this.dataSource.value, vehicle, serviceData, parentFormData);
      const dialogRef = this.dialog.open(
        CommonModelComponent,
        this.dialogConfig
      );
      // dialogRef.afterClosed().subscribe(async result => {
      //   console.log('Dialog result:', result);
      //   if (result && result.length && flag === 'maintenanceSchedule') {
      //     const tempArray = await Promise.all(
      //       result.map(async (item: any) => {
      //         console.log("item",item);

      //         return {
      //           id: item.id,
      //           desc: item.itemName ? item.itemName : null,
      //           module: 'serviceItemMaster',
      //           itemType: 'Schedule',
      //           labour: 0,
      //           parts: 0,
      //           total: 0,
      //           labourDetails: [],
      //           partDetails: [],
      //           labourCostTaxValue: 0,
      //         };
      //       })
      //     );
      //     const existingArray: any[] = Array.isArray(this.dataSource.value)
      //       ? [...this.dataSource.value]
      //       : [];
      //     existingArray.push(...tempArray);
      //     this.dataSource.setValue(existingArray);
      //     this.vehicleServiceEntryService.changeServiceData(
      //       this.dataSource.value
      //     );
      //   } else if (result && result.length && flag === 'vehicleIssueEntry') {
      //     const tempArray = await Promise.all(
      //       result.map(async (item: any) => {
      //         console.log("this.categoryData",this.categoryData);
      //         console.log("item.issueType",item);
      //         const category = this.categoryData.filter( 
      //           (x: any) =>
      //             x.id === item.issueType
      //         );
      //         //&& (item.status === 'Open' || item.status === 'Inprogress')
      //         console.log("category",category);

      //         return {
      //           id: item.id,
      //           desc: category[0]?.categoryName ? category[0]?.categoryName : null,
      //           module: 'vehicleIssueEntry',
      //           itemType: 'Faults',
      //           labour: 0,
      //           parts: 0,
      //           total: 0,
      //           labourDetails: [],
      //           partDetails: [],
      //           labourCostTaxValue: 0,
      //         };
      //       })
      //     );
      //     const existingArray: any[] = Array.isArray(this.dataSource.value)
      //       ? [...this.dataSource.value]
      //       : [];
      //     existingArray.push(...tempArray);
      //     this.dataSource.setValue(existingArray);
      //     this.vehicleServiceEntryService.changeServiceData(
      //       this.dataSource.value
      //     );
      //   } else if (result && result.length && result.some((item: any) => item.flag === 'serviceItemMaster')) {
      //     console.log('result', result);
      //     const tempArray = await Promise.all(
      //       result.map(async (item: any) => {
      //         console.log("item",item);
      //         return {
      //           id: item.id,
      //           desc: item.itemName ? item.itemName : null ,
      //           module: 'serviceItemMaster',
      //           itemType: 'Unschedule',
      //           labour: 0,
      //           parts: 0,
      //           total: 0,
      //           labourDetails: [],
      //           partDetails: [],
      //           labourCostTaxValue: 0,
      //         };
      //       })
      //     );
      //     const existingArray: any[] = Array.isArray(this.dataSource.value)
      //       ? [...this.dataSource.value]
      //       : [];
      //     existingArray.push(...tempArray);
      //     this.dataSource.setValue(existingArray);
      //     this.vehicleServiceEntryService.changeServiceData(
      //       this.dataSource.value
      //     );
      //   }
      // });

      dialogRef.afterClosed().subscribe(async (result: any[]) => {
        console.log('Dialog result:', result);

        if (!result || !result.length) {
          return; // Exit early if result is empty
        }

        setTimeout(() => {
          this.scrollParentToTop.emit();
        }, 500)

        const existingArray: any[] = Array.isArray(this.dataSource.value)
          ? [...this.dataSource.value]
          : [];

        const tempArray: any[] = result.map((item: any, index: number) => {
          // Collect all selectedObjs for this item
          const selectedObjs = item?.selectedObjs?.map((obj: any) => {
            if (obj.flag === 'maintenanceSchedule') {
              return {
                id: obj.id,
                frequencyInTime: obj.frequencyInTime,
                frequencyInTimeType: obj.frequencyInTimeType,
                lastPerformedDate: obj.lastPerformedDate,
                lastPerformedKms: obj.lastPerformedKms,
                nextDueDate: obj.nextDueDate,
                nextDueKms: obj.nextDueKms,
                status: obj.status ?? 'Active',
                frequencyInKm: obj?.frequencyInKm,
                priorityLevel: obj?.priorityLevel,
                desc: obj.selectedItems?.[0]?.itemName ?? obj.itemName ?? null,
                itemName: obj.itemName ?? null,
                module: 'serviceItemMaster',
                itemType: 'Schedule',
                labour: 0,
                parts: 0,
                total: 0,
                labourDetails: [],
                partDetails: [],
                labourCostTaxValue: 0,
              };
            }
            else if (
              obj.flag === 'maintenanceunSchedule' ||
              obj.flag === 'serviceItemMaster'
            ) {
              return {
                id: obj.id,
                desc: obj?.itemName ?? null,
                itemName: obj?.itemName ?? null,
                // module: 'serviceItemMaster',
                module: 'maintenanceunSchedule',
                itemType: 'Unschedule',
                labour: 0,
                parts: 0,
                total: 0,
                labourDetails: [],
                partDetails: [],
                labourCostTaxValue: 0,
              };
            }
            return null;
          })
            .filter(Boolean); // remove nulls

          // Return one combined object per parent
          return {
            contactName: item?.contactName,
            contactNumber: item?.contactNumber,
            jobInvoiceNumber: item?.jobInvoiceNumber,
            jobInvoiceDate: item?.jobInvoiceDate,
            partInvoiceDate: item?.partInvoiceDate,
            partInvoiceNumber: item?.partInvoiceNumber,
            sameAsPastRecord: item?.sameAsPastRecord,
            serviceProvider: item?.serviceProvider,
            id: item?.serviceProvider,
            selectedObjs
          };
        });

        console.log("tempArray", tempArray);

        let matchForData = tempArray[0];
        console.log("matchForData", matchForData);
        const matchIndex = existingArray.findIndex(
          (item: any) =>
            item.serviceProvider === matchForData.serviceProvider &&
            item.jobInvoiceNumber?.trim() === matchForData.jobInvoiceNumber?.trim() &&
            item.partInvoiceNumber?.trim() === matchForData.partInvoiceNumber?.trim()
        );

        console.log("matchIndex", matchIndex);

        if (matchIndex !== -1) {
          // Merge selectedObjs if found
          existingArray[matchIndex].selectedObjs = [
            ...existingArray[matchIndex].selectedObjs,
            ...(matchForData?.selectedObjs || [])
          ];
          // Auto expand updated row
          this.expandedElement = existingArray[matchIndex];
          // Auto-expand first child (if exists)
          if (matchForData?.selectedObjs?.length) {
            this.expandedInnerElement = matchForData.selectedObjs[0];
          }
        } else {
          // Push new if not found
          existingArray.unshift(matchForData);

          // Auto expand new row
          this.expandedElement = existingArray[0];
          // Auto-expand first child (if exists)
          if (matchForData?.selectedObjs?.length) {
            this.expandedInnerElement = matchForData.selectedObjs[0];
          }
        }


        // Filter out null entries (if any)
        // const filteredTempArray = tempArray.filter((entry) => entry !== null);

        // Append new entries to the existing array
        // existingArray.push(...filteredTempArray);
        this.dataSource.setValue(existingArray);
        console.log("existingArray2", existingArray);


        // Notify the service about updated data
        this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
      });
    }
    else if (flag !== 'serviceItem') {
      console.log("openCommonModel dataSource.Value", this.dataSource.value);
      this.openCommonModel(flag, this.dataSource.value, vehicle, serviceData, parentFormData);
      const dialogRef = this.dialog.open(
        CommonModelComponent,
        this.dialogConfig
      );

      dialogRef.afterClosed().subscribe(async (result: any[]) => {
        console.log('Dialog result:', result);

        if (!result || !result.length) {
          return; // Exit early if result is empty
        }

        const existingArray: any[] = Array.isArray(this.dataSource.value)
          ? [...this.dataSource.value]
          : [];

        const tempArray: any[] = result.map((item: any, index: number) => {
          // Collect all selectedObjs for this item
          const selectedObjs = item?.selectedObjs?.map((obj: any) => {
            if (obj.flag === 'vehicleIssueEntry') {
              // const category = this.categoryData.find(
              //   (x: any) => x.id === obj.issueType
              // );
              const fault = this.faultData.find(
                (x: any) => x.id === obj.faultType
              );
              console.log("faultData", fault);
              return {
                id: obj?.id ?? null,
                // desc: category?.categoryName ?? null,
                // itemName: obj?.issueType ?? null,
                desc: fault?.faultType ?? null,
                itemName: obj?.faultType ?? null,
                module: 'vehicleIssueEntry',
                itemType: 'Faults',
                labour: 0,
                parts: 0,
                total: 0,
                labourDetails: [],
                partDetails: [],
                labourCostTaxValue: 0,
                isResolved:true
              };
            }
            return null;
          }).filter(Boolean); // remove nulls
          // Return one combined object per parent
          return {
            contactName: item?.contactName,
            contactNumber: item?.contactNumber,
            jobInvoiceNumber: item?.jobInvoiceNumber,
            jobInvoiceDate: item?.jobInvoiceDate,
            partInvoiceDate: item?.partInvoiceDate,
            partInvoiceNumber: item?.partInvoiceNumber,
            sameAsPastRecord: item?.sameAsPastRecord,
            serviceProvider: item?.serviceProvider,
            id: item?.serviceProvider,
            selectedObjs
          };
        });

        console.log("tempArray", tempArray);

        let matchForData = tempArray[0];
        console.log("matchForData", matchForData);
        const matchIndex = existingArray.findIndex(
          (item: any) =>
            item.serviceProvider === matchForData.serviceProvider &&
            item.jobInvoiceNumber?.trim() === matchForData.jobInvoiceNumber?.trim() &&
            item.partInvoiceNumber?.trim() === matchForData.partInvoiceNumber?.trim()
        );

        console.log("matchIndex", matchIndex);

        if (matchIndex !== -1) {
          // Merge selectedObjs if found
          existingArray[matchIndex].selectedObjs = [
            ...existingArray[matchIndex].selectedObjs,
            ...(matchForData?.selectedObjs || [])
          ];
          // Auto expand updated row
          this.expandedElement = existingArray[matchIndex];
          // Auto-expand first child (if exists)
          if (matchForData?.selectedObjs?.length) {
            this.expandedInnerElement = matchForData.selectedObjs[0];
          }
        } else {
          // Push new if not found
          existingArray.unshift(matchForData);

          // Auto expand new row
          this.expandedElement = existingArray[0];
          // Auto-expand first child (if exists)
          if (matchForData?.selectedObjs?.length) {
            this.expandedInnerElement = matchForData.selectedObjs[0];
          }
        }

        this.dataSource.setValue(existingArray);
        console.log("existingArray2", existingArray);

        // Notify the service about updated data
        this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
      });
    }
  }


  //   else if (item.flag === 'serviceItem') {
  //   const category = this.categoryData.filter(
  //     (x: any) => x.id === item.issueType
  //   );
  //   console.log("category else if", category);
  //   const tempArray = [
  //     {
  //       id: item.id,
  //       desc: category[0]?.categoryName ? category[0]?.categoryName : null,
  //       itemName: category[0]?.categoryName ? category[0]?.categoryName : null,
  //       module: 'serviceItemMaster',
  //       itemType: 'New Issue',
  //       labour: 0,
  //       parts: 0,
  //       total: 0,
  //       labourDetails: [],
  //       partDetails: [],
  //       labourCostTaxValue: 0,
  //     },
  //   ];
  //   const existingArray: any[] = Array.isArray(this.dataSource.value)
  //     ? [...this.dataSource.value]
  //     : [];
  //   existingArray.push(...tempArray);
  //   console.log("existingArray1", existingArray);

  //   await this.dataSource.setValue(existingArray);
  //   this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);


  // }

  // addNewServiceItem() {
  //   this.dialogConfig = new MatDialogConfig();
  //   this.dialogConfig.maxWidth = '70vw';
  //   this.dialogConfig.maxHeight = '90vh';
  //   this.dialogConfig.enterAnimationDuration = '200ms';
  //   this.dialogConfig.exitAnimationDuration = '100ms';
  //   this.dialogConfig.disableClose = true;
  //   this.dialogConfig.data = {
  //     action: 'create',
  //     selectedVehicle: this.vehicleId,
  //     isDisable: true,
  //   };
  //   const dialogRef = this.dialog.open(
  //     ReportIssueEntryFormComponent,
  //     this.dialogConfig
  //   );
  //   dialogRef.afterClosed().subscribe(async result => {
  //     console.log('Dialog result:', result);
  //     if (!result) {
  //       return;
  //     }
  //     const category = this.categoryData.filter(
  //       (x: any) => x.id === result.issueType
  //     );
  //     const tempArray = [
  //       {
  //         id: result.id,
  //         desc: category[0]?.categoryName ? category[0]?.categoryName : null,
  //         module: 'serviceItemMaster',
  //         itemType: 'New Issue',
  //         labour: 0,
  //         parts: 0,
  //         total: 0,
  //         labourDetails: [],
  //         partDetails: [],
  //         labourCostTaxValue: 0,
  //       },
  //     ];
  //     const existingArray: any[] = Array.isArray(this.dataSource.value)
  //       ? [...this.dataSource.value]
  //       : [];
  //     existingArray.push(...tempArray);
  //     this.dataSource.setValue(existingArray);
  //     this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  //   });
  // }

  removeServiceProvider(element: any) {
    console.log("element", element);

    const updatedData = this.dataSource.value.filter((x: any) => element.id !== x.id);
    console.log('delete dataSource', updatedData);
    this.vehicleServiceEntryService.changeServiceData(updatedData);
    this.deleteServiceList.emit(element);

    // Update the BehaviorSubject
    // this.dataSource.next(updatedData); // if using BehaviorSubject
    // or
    // this.dataSource.setValue(updatedData); // if using Angular FormArray/FormControl
  }

  removeItem(element: any) {
    this.dataSource.setValue(
      this.dataSource.value.filter((x: any) => element.id !== x.id)
    );
    console.log('delete dataSource', this.dataSource);
    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  }

  removeItems(item: any, element: any) {
    console.log("element", element);

    if (!element.deletedSelectedObjs) {
      element.deletedSelectedObjs = [];
    }
    element.deletedSelectedObjs.push(item);

    element.selectedObjs = element?.selectedObjs?.filter((x: any) => x !== item)
    this.dataSource.setValue([...this.dataSource.value]);
    console.log('delete dataSource', this.dataSource.value);
    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  }

  actionLabour(item: any, flag: string, element: any, name: string) {
    if (flag === 'edit') item.isEdited = true;
    else if (flag === 'save' && name === 'labourDetails') {
      item.isEdited = false;
      item.description = this.description.nativeElement.value;
      item.labourCost = Number(this.labourCost.nativeElement.value);
      item.estimationTime = this.estimationTime.nativeElement.value;
      element.labourCostTaxValue =
        element.labourCostTaxValue ??
        Number(this.labourCostTax?.nativeElement?.value);
      element.labour = this.getTotalLabourTaxWithRoundingOffValue(
        element.labourDetails,
        'labourCost',
        element
      );
      this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    } else if (flag === 'delete' && name === 'labourDetails') {
      if(element.labourDetails.length===1){
        element.labourRoundingOff = 0; 
      }
      element.labourDetails = element.labourDetails.filter(
        (x: any) => item.id !== x.id
      );
 
        if(element.labourRoundingOff===undefined || element.labourRoundingOff===null||element.labourRoundingOff===0){
          element.labourRoundingOff = 0; 
        }
      
        element.labourSubTotal = this.getTotalLabourTaxValue(
          element.labourDetails,
          'labourCost',
          element
        );      
        element.labour = this.getTotalLabourTaxWithRoundingOffValue(
          element.labourDetails,
          'labourCost',
          element
        );
    

      this.getTotalLabourTaxWithRoundingOffValue(element.labourDetails, 'labourCost', element)

      this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    } else if (flag === 'save' && name === 'partDetails') {
      item.isEdited = false;
      item.rate = Number(this.rate.nativeElement.value);
      item.quantity = Number(this.quantity.nativeElement.value);
      item.taxPer = Number(this.taxPer.nativeElement.value);
      item.taxAmount = item.rate * (item.taxPer / 100);
      item.cost = (item.rate + item.taxAmount) * item.quantity;
      if(element.partRoundingOff===undefined || element.partRoundingOff===null){
        element.partRoundingOff = 0; 
      }
      element.partSubTotal = this.getPartSubTotalValue(element.partDetails, 'cost');
      element.parts = this.getTotalLabourPartValue(element.partDetails, 'cost');
      this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    } else if (flag === 'delete' && name === 'partDetails') {
      // 2. Add to local deletedParts array in the current element
      if (!element.deletedParts) {
        element.deletedParts = [];
      }
      element.deletedParts.push(item);

      if(element.partDetails.length===1){
        element.partRoundingOff = 0; 
      }
    
      element.partDetails = element.partDetails.filter(
        (x: any) => x !== item
      );
      if(element.partRoundingOff===undefined || element.partRoundingOff===null){
        element.partRoundingOff = 0; 
      }
      element.partSubTotal = this.getPartSubTotalValue(element.partDetails, 'cost');
      element.parts = this.getTotalLabourPartValue(element.partDetails, 'cost');
      this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
      console.log("this.deletedParts", this.dataSource.value);
    }
  }

  getValueFromId(id: string, type: string) {
    if (type === "item") {
      let item = this?.itemDataList?.find((x: any) => x.id === id)
      return item ? `${item.itemName}` : id
    }
    if (type === "serviceProvider") {
      const item = this?.serviceData.find(
        (element: any) => element.id === id
      );
      return item ? `${item?.locationName ?? item?.vendorName}` : id
    }
    return id
  }

  openEditPartLabourFormDialog(
    item: any,
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    element: any,
    flag: string
  ): void {
    // Configure the dialog properties
    const dialogConfig: MatDialogConfig = {
      width: '80vw',
      maxWidth: '40vw',
      maxHeight: '95vh',
      enterAnimationDuration,
      exitAnimationDuration,
      disableClose: true,
      data: {
        action: 'create',
        element: item,
        flag
      }
    };

    // Open the dialog
    const dialogRef = this.dialog.open(EditPartLabourComponent, dialogConfig);

    // Handle the dialog close event
    dialogRef.afterClosed().subscribe((result) => {
      if (!result) {
        console.warn('Edit dialog was closed without saving changes.');
        return;
      }

      console.log(`Dialog result:`, result);

      // Update item based on flag type
      item.isEdited = false;

      if (flag === 'part') {
        this.updatePartDetails(item, result, element);
      } else if (flag === 'labour') {
        this.updateLabourDetails(item, result, element);
      }

      console.log('Updated Item:', item);
    });
  }

  // Helper method to update part details
  private updatePartDetails(item: any, result: any, element: any): void {
    item.partName = result.partName || item.partName;
    item.description = result.description || item.description || '';
    item.rate = Number(result.cost) || 0;
    item.quantity = Number(result.qty) || 0;
    item.taxPer = Number(result.tax) || 0;
    item.taxAmount = item.rate * (item.taxPer / 100);
    item.cost = (item.rate + item.taxAmount) * item.quantity;

    if (item?.partSerialNumber && item?.partSerialNumberIds?.length > 0) {
      const qty = Number(result.qty) || 0;

      item['partSerialNumber'] = item.partSerialNumber.slice(0, qty);
      item['partSerialNumberIds'] = item.partSerialNumberIds.slice(0, qty);
    }

    // Update total part value
    if(element.partRoundingOff===undefined || element.partRoundingOff===null){
      element.partRoundingOff = 0; 
    }
    element.partSubTotal = this.getPartSubTotalValue(element.partDetails, 'cost');
    element.parts = this.getTotalLabourPartValue(element.partDetails, 'cost');   

    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
  }

  // Helper method to update labour details
  private updateLabourDetails(item: any, result: any, element: any): void {
    item.description = result.description || item.description || '';
    item.labourCost = Number(result.cost) || 0;
    item.taxPer = Number(result.tax) || 0;
    item.estimationTime = result.time || 0;

    // Ensure labour cost tax value is available
    element.labourCostTaxValue =
      element.labourCostTaxValue ?? (Number(this.labourCostTax?.nativeElement?.value) || 0);

    // Update total labour cost
  
    if(element.labourRoundingOff===undefined || element.labourRoundingOff===null){
      element.labourRoundingOff = 0; 
    }
  
    element.labourSubTotal = this.getTotalLabourTaxValue(
      element.labourDetails,
      'labourCost',
      element
    );      
    element.labour = this.getTotalLabourTaxWithRoundingOffValue(
      element.labourDetails,
      'labourCost',
      element
    );

    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);

  }
  getTaxPer(item: any): string {
    let taxPer = Number(item.taxPer);
    return isNaN(taxPer) ? '0.00' : taxPer.toFixed(2);
  }

  getPartName(part: any) {
    console.log("part123", part);

  }

  // calculateTotalAmtForLabour(item: any, table?: string) {
  //   if (table === 'part') {
  //     console.log("item", item)
  //   }
  //   // const taxPer = item?.taxPer || 0
  //   const cost = Number(item?.labourCost)
  //   // const taxAmt = (taxPer * cost) / 100
  //   // console.log("labourDetails", taxAmt + cost, "item", item, "taxPer", taxPer, "taxAmt", taxAmt, "cost", cost, "item?.labourCost", item?.labourCost)

  //   return (cost)?.toFixed(2) || 0

  // }

  calculateTotalAmtForLabour(item: any, table?: string) {
    return item.reduce((acc: any, curr: any) => acc + curr.labour, 0);
  }

  toggleParentRow(element: any) {
    if (this.expandedElement === element) {
      // collapsing parent → also collapse child
      this.expandedElement = null;
      this.expandedInnerElement = null;
    } else {
      // expanding parent
      this.expandedElement = element;
      // (optionally reset child too so no old expansion remains)
      this.expandedInnerElement = null;
    }
  }

  
  isResolvedCheck(element: any, event: MatCheckboxChange) {

    this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);

  }

  updateLabourRoundingOff(obj:any){
    const labourRoundingOff=obj.labourRoundingOff??0;
    const labourSubTotal=obj.labourSubTotal ?? obj.labour;
    obj.labourSubTotal=Number(labourSubTotal);
    obj.labour= Number(labourRoundingOff) + Number(labourSubTotal);

  }
  updatePartRoundingOff (obj:any){ 
    const partRoundingOff=obj.partRoundingOff??0;
    const partSubTotal=obj.partSubTotal ?? obj.parts;  
    obj.partSubTotal=Number(partSubTotal);
    obj.parts= Number(partSubTotal) + Number(partRoundingOff);

  }

}
