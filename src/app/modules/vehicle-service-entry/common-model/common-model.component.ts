import { ChangeDetectorRef, Component, ElementRef, Inject, ViewChild } from '@angular/core';
import {
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogConfig,
} from '@angular/material/dialog';
import { MaintenanceScheduleService } from '../../maintenance-schedule/maintenance-schedule.service';
import { SelectionModel } from '@angular/cdk/collections';
import { MaintenanceSchedule } from '../../../shared/interfaces/maintenance-schedule';
import { LabourJobMasterService } from '../../labour-job-master/labour-job-master.service';
import { PartMasterService } from '../../part-master/part-master.service';
import { ReportIssueEntryService } from '../../report-issue-entry/report-issue-entry.service';
import { MY_FORMATS } from '../../employee-master/employee-master.component';
import {
  MomentDateAdapter,
  MAT_MOMENT_DATE_ADAPTER_OPTIONS,
} from '@angular/material-moment-adapter';
import {
  MAT_DATE_LOCALE,
  MAT_DATE_FORMATS,
  DateAdapter,
} from '@angular/material/core';
import { EmployeeMasterService } from '../../employee-master/employee-master.service';
import { ServiceCategoryMasterService } from '../../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../../service-item-master/service-item-master.service';
import { MaintenanceScheduleFormComponent } from '../../maintenance-schedule/maintenance-schedule-form/maintenance-schedule-form.component';
import { ReportIssueEntryFormComponent } from '../../report-issue-entry/report-issue-entry-form/report-issue-entry-form.component';
import { LabourJobMasterFormComponent } from '../../labour-job-master/labour-job-master-form/labour-job-master-form.component';
import { PartMasterFormComponent } from '../../part-master/part-master-form/part-master-form.component';
import { MaintenanceServiceFormComponent } from '../../maintenance-schedule/maintenance-service-form/maintenance-service-form.component';
import { ServiceItemMasterFormComponent } from '../../service-item-master/service-item-master-form/service-item-master-form.component';
import { StockOutwardEntryService } from '../../stock-outward/inventory.service';
import { AddEditPartsComponent } from '../../inventory/add-edit-parts/add-edit-parts.component';
import { VehicleServiceEntryService } from '../vehicle-service-entry.service';
import { firstValueFrom } from 'rxjs';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSelectChange } from '@angular/material/select';
import { Timestamp } from '@angular/fire/firestore';
import * as moment from 'moment';
import { includes } from 'lodash';
import { J } from '@fullcalendar/core/internal-common';
@Component({
  selector: 'app-common-model',
  templateUrl: './common-model.component.html',
  styleUrls: ['./common-model.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class CommonModelComponent {
  // @Output() selectedData = new EventEmitter<any>();
  itemData: any = [];
  vehicleIssuedData: any = [];
  originalItemData: any = [];
  serviceItemData: any = [];
  originalServiceItemData: any = [];
  partData: any = [];
  stockIssueData: any = [];
  issueditemData: any = [];
  originalData: any = [];
  locationData: any = [];
  copyLocationData: any = [];
  warehouseId: string;
  locationName: string = '';
  sameAsPastRecord: boolean = false;
  selectedRole: string = 'scheduled';
  selection = new SelectionModel<any>(true, []);
  selection1 = new SelectionModel<any>(true, []);
  selectedElements: any = [];
  selectedElements2: any = [];
  columnsToDisplay = ['checkbox', 'itemName', 'priority', 'lastPerformedDate', 'lastPerformedKms', 'nextDueKms', 'nextDueDate', 'remaningDays', 'remainingKms'];
  columnsToIssueEntryDisplay = [
    'checkbox',
    'referenceId',
    'issueType',
    'faultType',
    'issueDescription',
    'priorityLevel',
    'dateReported',
    'reportedBy',
  ];
  columnsToLabourDisplay = [
    'checkbox',
    'jobName',
    'description',
    'estimationTime',
    'labourCost',
  ];
  // columnsToPartDisplay = [
  //   'checkbox',
  //   'partName',
  //   'manufacturerName',
  //   'modelNo',
  //   'partNo',
  //   'issuedQty'
  // ];
  columnsToPartDisplay = [
    'checkbox',
    'part',
    'make',
    'model',
    'warehouse',
    'issuedQty',
  ];

  //   'description',
  //   'rate',
  //   'quantity',
  //   'taxPer',
  //   'taxAmount',
  //   'cost',
  //   'action',
  columnsToServiceItemDisplay = [
    'checkbox',
    'serviceItem',
    'frequencyInTime',
    'frequencyInKm',
  ];
  dataSource: any = [];
  serviceProviderData: any = [];
  cloneSameAsPastRecord: any = [];
  originalServiceProviderData: any = [];
  labourDataSource: any = [];
  partDataSource: any = [];
  searchValue: any;
  serviceItemSearch: string = '';
  categoryData: any[] = [];
  faultData: any[] = [];
  empList: any = [];
  maintenanceServiceData: any = [];
  availableStockData: any = [];
  selectPartMaster = 'Purchased';
  itemDataList: any
  latestData: any
  dialogConfig = new MatDialogConfig();
  partTypesMaster: any = [{ name: 'New Purchased', type: 'Purchased' }, { name: 'From Alloted', type: 'Issued' }];
  //  {name:'From Inventory',type:'From Inventory'}];
  serviceInformation: FormGroup;
  @ViewChild('firstInput') firstInput!: ElementRef;
  maintenanceServiceEntryData: any = [];

  constructor(
    public partMasterService: PartMasterService,
    public maintenanceScheduleService: MaintenanceScheduleService,
    public labourJobMasterService: LabourJobMasterService,
    public vehicleIssueEntryService: ReportIssueEntryService,
    public categoryMasterService: ServiceCategoryMasterService,
    public empMasterService: EmployeeMasterService,
    public serviceItemMasterService: ServiceItemMasterService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public fb: FormBuilder,
    public dialogRef: MatDialogRef<CommonModelComponent>,
    private stockOutwardEntryService: StockOutwardEntryService,
    private vehicleServiceEntryService: VehicleServiceEntryService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    console.log("Dialog Data :", this.data);
console.log("Odometer Received:", this.data?.odometerReading);
    // this.serviceProviderData = [...data?.serviceData];
    // this.originalServiceProviderData = [this.serviceProviderData];
    if (data?.parentFormData) {
      this.maintenanceServiceData = data?.parentFormData ?? null;
    }
    if (data?.serviceData) {
      console.log('data.parentFormData', data.parentFormData);
      this.serviceProviderData = JSON.parse(JSON.stringify(data?.serviceData));
      this.originalServiceProviderData = JSON.parse(JSON.stringify(data?.serviceData));
    }

    console.log("this.data", data);
    console.log('data in common model', data);
    this.selectPartMaster = this.data?.selectPartToggle;
    // if (this.selectPartMaster == 'From Inventory') {
    //   this.warehouseId = this.data.warehouseId;
    // }
    this.serviceInformation = this.fb.group({
      serviceProvider: [null, Validators.compose([Validators.required])],
      contactName: [null, Validators.compose([])],
      contactNumber: [null, Validators.compose([])],
      jobInvoiceNumber: [null, Validators.compose([])],
      jobInvoiceDate: [null, Validators.compose([])],
      partInvoiceNumber: [null, Validators.compose([])],
      partInvoiceDate: [null, Validators.compose([])],
      sameAsPastRecord: [false, Validators.compose([])],
    });
  }

  async getData() {
    console.log('data', this.data);
    if (this.data && !this.data.vehicleId) {
      console.log('There is no vehicle selected');
    } else {
      const maintenanceServiceEntryData = await this.vehicleServiceEntryService.getMaintenanceEntryByVehicleId(this.data.vehicleId)
      console.log(maintenanceServiceEntryData);
      this.maintenanceServiceEntryData = maintenanceServiceEntryData;
      if (this.data && this.data.module === 'maintenanceSchedule') {
        await this.getMaintenanceScheduleData();
        await this.getServiceItemData();
        if (this.data?.data?.length && this.data?.action === 'edit' && this.maintenanceServiceData?.serviceList?.length > 0) {
          // Collect all itemNames from ALL serviceList[].selectedObjs[]
          const exclude = new Set(
            this.maintenanceServiceData.serviceList
              .flatMap((service: any) => service.selectedObjs || []) // flatten selectedObjs
              .map((obj: any) => obj.itemName) // take only itemName
          );

          console.log("exclude set", exclude);

          // filter serviceItemData based on x.id
          this.serviceItemData = this.originalServiceItemData?.filter(
            (x: any) => !exclude.has(x?.id)
          );
          console.log("this.serviceItemData filter", this.serviceItemData);

          // filter itemData based on x.itemName
          this.itemData = this.originalItemData?.filter(
            (x: any) => !exclude.has(x?.itemName)
          );
          console.log("this.itemData", this.itemData);
        }

        // let data = await firstValueFrom(this.vehicleServiceEntryService.getAllVehicleServiceEntry())
        // console.log("this.maintenanceServiceData data", data);
        // this.maintenanceServiceData = data?.sort((a: any, b: any) => {
        //   let aDate = a?.serviceDate instanceof Timestamp ? a?.serviceDate.toDate() : a?.serviceDate;
        //   let bDate = b?.serviceDate instanceof Timestamp ? b?.serviceDate.toDate() : b?.serviceDate;
        //   return bDate - aDate;
        // })
        // console.log("this.maintenanceServiceData", this.maintenanceServiceData);
      } else if (this.data && this.data.module === 'labourJobMaster') {
        await this.getLabourJobData();
      } else if (this.data && this.data.module === 'partMaterialMaster') {
        await this.getPartData();
      } else if (this.data && this.data.module === 'vehicleIssueEntry') {
        await this.getVehicleIssueEntry();
      }
      // else if (this.data && this.data.module === 'serviceItemMaster') { // this condition is removed by calling button of unScheduled
      //   this.getServiceItemData();
      // }
    }
  }

  async ngOnInit() {
    this.selectedElements = [];
    this.selectedElements2 = [];
    this.selection.clear();
    this.selection1.clear();
    this.itemDataList = await firstValueFrom(this.serviceItemMasterService.getAllItemMaster('Active'))
    console.log('itemDataList', this.itemDataList);
    await this.getData();
    // if (this.selectPartMaster == 'From Inventory' && this.data.action == 'edit') {
    //   this.getLocationWiseData(this.warehouseId);
    // }
  }

  getRemainingKms(element: any) {

    const dueKm = Number(element?.nextDueKms) || 0;
    const currentOdo = Number(this.data?.vehicle?.odometerReading) || 0;
    const lastPerformedKm = Number(element?.lastPerformedKms) || 0;

    console.log("Due KM:", dueKm);
    console.log("Current Odometer:", currentOdo);
    console.log("Last Performed KM:", lastPerformedKm);

    return currentOdo > 0
      ? dueKm - currentOdo
      : dueKm - lastPerformedKm;
  }
  getRemainingKmColor(element: any) {

    const remainingKm = this.getRemainingKms(element);

    if (remainingKm < 0) {
      return 'text-danger';
    }
    else if (remainingKm < 2000) {
      return 'text-warning';
    }
    else {
      return 'text-success';
    }

  }
  onServiceProviderChange(event: any) {
    // console.log('event', event);
    // const newData = this.data.data ? this.data.data : [];

    // if (newData && newData.length)
    //   data = data.filter(
    //     (x: any) => !newData.some((y: any) => y.id === x.id)
    //   );
    const tempValue = event?.option?.value;
    console.log("tempValue", tempValue);
    console.log("this.maintenanceServiceData", this.maintenanceServiceData);
    console.log("this.itemData", this.itemData);

    if (tempValue) {
      if (tempValue && this.sameAsPastRecord) {
        this.latestData = this.maintenanceServiceData?.serviceList.find((x: any) => x.serviceProvider === tempValue);
        this.latestData['sameAsPastRecord'] = this.sameAsPastRecord;
        this.latestData['partInvoiceDate'] = this.latestData.partInvoiceDate instanceof Timestamp ? this.latestData.partInvoiceDate.toDate() : this.latestData.partInvoiceDate;
        this.latestData['jobInvoiceDate'] = this.latestData.jobInvoiceDate instanceof Timestamp ? this.latestData.jobInvoiceDate.toDate() : this.latestData.partInvoiceDate;
        this.serviceInformation.patchValue(this.latestData);
        const foundElement = this.cloneSameAsPastRecord.find(
          (element: any) => element.id === this.latestData['serviceProvider']
        );
        console.log("foundElement", foundElement)
        this.serviceInformation.patchValue({ serviceProvider: foundElement.locationName ?? foundElement.vendorName });
      }
      else {
        const foundElement = this.originalServiceProviderData.find(
          (element: any) => element.id === tempValue
        );
        console.log("foundElement", foundElement)
        this.serviceInformation.patchValue({ serviceProvider: foundElement.locationName ?? foundElement.vendorName });

        if (foundElement.locationName) {
          this.serviceInformation.patchValue({
            contactNumber: foundElement.primaryContactNumber,
          });
          this.serviceInformation.patchValue({
            contactName: null,
          });
        } else {
          this.serviceInformation.patchValue({
            contactNumber: foundElement.primaryContactNumber,
          });
          this.serviceInformation.patchValue({
            contactName: foundElement.contactPerson,
          });
        }
        setTimeout(() => {
          this.firstInput?.nativeElement.focus({ preventScroll: true });
        }, 200);
      }
    }
  }

  onInput(event: any) {
    let tempValue1 = event?.target?.value;
    console.log('event1', tempValue1);

    if (tempValue1 == '' || tempValue1 == null) {
      this.serviceProviderData = this.originalServiceProviderData;
    } else {
      this.serviceProviderData = this.originalServiceProviderData.filter((x: any) => x.locationName?.toLowerCase().includes(tempValue1.toLowerCase()) || x.vendorName?.toLowerCase().includes(tempValue1.toLowerCase()));
    }
  }

  onInput1(event: any) {
    let tempValue1 = event?.target?.value;
    console.log('event1', tempValue1);
    // deep clone of this.serviceProviderData
    if (tempValue1 == '' || tempValue1 == null) {
      this.serviceProviderData = this.cloneSameAsPastRecord;
    } else {
      this.serviceProviderData = this.cloneSameAsPastRecord.filter((x: any) => x.locationName?.toLowerCase().includes(tempValue1.toLowerCase()) || x.vendorName?.toLowerCase().includes(tempValue1.toLowerCase()));
    }
  }

  onJobInvoiceDateChange(event: any) {
    console.log('event', event?.value);
    if (event?.value) {
      let tempDate = event?.value;
      if (moment?.isMoment(tempDate)) {
        tempDate = tempDate.toDate();
        this.serviceInformation.patchValue({ partInvoiceDate: tempDate });
      } else {
        this.serviceInformation.patchValue({ partInvoiceDate: event?.value });
      }
    }
  }

  onlyNumericInput(event: any): void {
    const inputElement = event.target;
    const inputValue = inputElement.value;
    const numericValue = inputValue.replace(/[^0-9.]/g, ''); // Remove non-numeric characters
    inputElement.value = numericValue;
  }

  async getVehicleIssueEntry() {
    this.categoryData = await firstValueFrom(this.categoryMasterService.getAllCategoryMaster());
    this.faultData = await firstValueFrom(this.vehicleIssueEntryService.getFaultTypes())
    this.empList = await firstValueFrom(this.empMasterService.getAllEmployeeMaster())
    let data = await firstValueFrom(this.vehicleIssueEntryService.getAllReportIssueEntry())
    const newData = this.data.data ? this.data.data : [];
    if (newData && newData.length) {
      data = data.filter(
        (item: any) =>
          item.selectedVehicle === this.data.vehicleId &&
          !newData.some((y: any) => y.id === item.id)
      );
      this.vehicleIssuedData = data;
      console.log('vehicleIssuedData', this.vehicleIssuedData);
    } else {
      data = data.filter(
        (item: any) => item.selectedVehicle === this.data.vehicleId && item.refId !== null && item.refId !== undefined
      ).sort((a: any, b: any) => b?.refId?.localeCompare(a?.refId));
      this.vehicleIssuedData = data;
      console.log('vehicleIssuedData', this.vehicleIssuedData);
    }
  }

  getIssueType(id: any) {
    const matchingType = this.categoryData.find((x: any) => x.id === id);
    return matchingType ? matchingType.categoryName : '';
  }

  getFaultType(id: any) {
    const matchingType = this.faultData.find((x: any) => x.id === id);
    return matchingType ? matchingType.faultType : '';
  }

  getEmpName(value: any) {
    const matchEmp = this.empList.find((x: any) => x.id === value);
    return matchEmp ? matchEmp.name : '';
  }

  async getServiceItemData() {
    let data = await firstValueFrom(this.serviceItemMasterService.getAllItemMaster("Active"))
    // console.log('data service item master', data);
    this.serviceItemData = data;
    this.originalServiceItemData = JSON.parse(JSON.stringify(data));
  }

  onCheckboxChange(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.sameAsPastRecord = isChecked; // Update component property if using two-way binding or managing state manually
    console.log('this.sameAsPastRecord', this.sameAsPastRecord);

    if (this.maintenanceServiceData && this.maintenanceServiceData?.serviceList?.length > 0 && this.sameAsPastRecord) {
      // patch Logic Here and feild Disable
      this.latestData = this.maintenanceServiceData?.serviceList[0];
      this.latestData['sameAsPastRecord'] = this.sameAsPastRecord;
      this.latestData['partInvoiceDate'] = this.latestData.partInvoiceDate instanceof Timestamp ? this.latestData.partInvoiceDate.toDate() : this.latestData.partInvoiceDate;
      this.latestData['jobInvoiceDate'] = this.latestData.jobInvoiceDate instanceof Timestamp ? this.latestData.jobInvoiceDate.toDate() : this.latestData.partInvoiceDate;
      this.serviceInformation.patchValue(this.latestData);
      const foundElement = this.originalServiceProviderData.find(
        (element: any) => element?.id === this.latestData?.['serviceProvider']
      );
      console.log("foundElement", foundElement)
      this.serviceInformation.patchValue({ serviceProvider: foundElement?.locationName ?? foundElement?.vendorName });

      let filterServiceProviderData = this.serviceProviderData.filter((x: any) => {
        return this.maintenanceServiceData?.serviceList.find((y: any) => y.serviceProvider === x.id)
      });
      console.log("filterServiceProviderData", filterServiceProviderData)
      this.serviceProviderData = filterServiceProviderData ?? [];
      //deep clone
      this.cloneSameAsPastRecord = JSON.parse(JSON.stringify(this.serviceProviderData));
    }
    else {
      // now clear the form
      this.serviceInformation.reset();
      this.serviceProviderData = this.originalServiceProviderData ?? [];
    }

  }

  // getMaintenanceScheduleData() {
  //   this.maintenanceScheduleService
  //     // .getAllMaintenanceSchedule('Active')
  //     .getMaintenanceScheduleWithVehicleId(this.data.vehicleId, "Active")
  //     .subscribe(data => {
  //       console.log('data maintenance', data);
  //       data
  //         // .filter((item: any) => item.selectedVehicle === this.data.vehicleId)
  //         // ?
  //         .map((item: any) => {
  //           item.selectedItems.map((childItem: any) => {
  //             const itemName = this.itemDataList?.find((x: any) => x?.id === childItem?.itemName)
  //             childItem['itemValue'] = itemName?.itemName


  //             const nextDueDateMillis =
  //               childItem.nextDueDate && childItem.nextDueDate.seconds * 1000;
  //             const daysDifference = Math.floor(
  //               (nextDueDateMillis - Date.now()) / (1000 * 60 * 60 * 24)
  //             );
  //             const condition1 = daysDifference < 60;
  //             const condition2 =
  //               childItem.nextDueKms &&
  //               this.data.odometerReading &&
  //               Math.abs(this.data.odometerReading - childItem.nextDueKms) <
  //               2000;
  //             const condition3 =
  //               this.data.data && this.data.data.length ? this.data.data : [];

  //             if (
  //               (condition1 || condition2) &&
  //               !condition3.some((item: any) => item.id === childItem.id)
  //             ) {
  //               childItem['id'] = item.id;
  //               console.log("childItem 217", childItem);
  //               this.itemData.push(childItem);
  //               this.itemData = this.itemData.sort((a: any, b: any) => a?.itemValue?.localeCompare(b?.itemValue))
  //               console.log('myArray : ', this.itemData);
  //             }
  //           });
  //         });
  //     });


  // }


  // async getMaintenanceScheduleData() {
  //   this.itemData = [];
  //   this.originalItemData = [];

  //   let data = await firstValueFrom(this.maintenanceScheduleService.getMaintenanceScheduleWithVehicleId(this.data.vehicleId, "Active"))
  //   console.log('Raw data from API:', data);
  //   // data?.map((item: any) => {
  //   //   item?.selectedItems.map((childItem: any) => {
  //   //     const itemName = this.itemDataList?.find((x: any) => x?.id === childItem?.itemName);
  //   //     childItem['itemValue'] = itemName?.itemName;
  //   //     childItem.lastPerformedDate = childItem.lastPerformedDate instanceof Timestamp ? childItem.lastPerformedDate.toDate() : childItem.lastPerformedDate;
  //   //     childItem.nextDueDate = childItem.nextDueDate instanceof Timestamp ? childItem.nextDueDate.toDate() : childItem.nextDueDate;

  //   //     const nextDueDateMillis =
  //   //       childItem.nextDueDate && childItem.nextDueDate.seconds * 1000;
  //   //     const daysDifference = Math.floor(
  //   //       (nextDueDateMillis - Date.now()) / (1000 * 60 * 60 * 24)
  //   //     );

  //   //     const condition1 = daysDifference < 60;
  //   //     // const condition2 =
  //   //     //   childItem.nextDueKms &&
  //   //     //   this.data.odometerReading &&
  //   //     //   Math.abs(this.data.odometerReading - childItem.nextDueKms) < 2000;
  //   //     const condition3 =
  //   //       this.data.data && this.data.data?.length ? this.data.data : [];

  //   //     if (
  //   //       (condition1) &&
  //   //       !condition3.some((item: any) => item.id === childItem.id)
  //   //     ) {
  //   //       childItem['id'] = item.id;
  //   //       this.itemData.push(childItem);
  //   //     }
  //   //   });
  //   // });
  //   data?.map((item: any) => {
  //     item?.selectedItems.map((childItem: any) => {
  //       const itemName = this.itemDataList?.find(
  //         (x: any) => x?.id === childItem?.itemName
  //       );
  //       childItem['itemValue'] = itemName?.itemName;

  //       // Normalize Firestore Timestamp → JS Date
  //       if (childItem.lastPerformedDate) {
  //         childItem.lastPerformedDate =
  //           childItem.lastPerformedDate instanceof Timestamp
  //             ? childItem.lastPerformedDate.toDate()
  //             : new Date(childItem.lastPerformedDate.seconds * 1000);
  //       }

  //       if (childItem.nextDueDate) {
  //         childItem.nextDueDate =
  //           childItem.nextDueDate instanceof Timestamp
  //             ? childItem.nextDueDate.toDate()
  //             : new Date(childItem.nextDueDate.seconds * 1000);
  //       }

  //       // ✅ Safe day difference calculation
  //       let daysDifference: number | null = null;
  //       if (childItem.nextDueDate instanceof Date && !isNaN(childItem.nextDueDate.getTime())) {
  //         const today = new Date();
  //         daysDifference = Math.floor(
  //           (childItem.nextDueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  //         );
  //       }

  //       const condition1 = daysDifference !== null && daysDifference < 60;

  //       const condition3 =
  //         this.data.data && this.data.data?.length ? this.data.data : [];

  //       if (condition1 && !condition3.some((d: any) => d.id === childItem.id)) {
  //         childItem['id'] = item.id;
  //         this.itemData.push(childItem);
  //       }
  //     });
  //   });

  //   // Sort the final itemData
  //   this.itemData = this.itemData.sort((a: any, b: any) =>
  //     a?.itemValue?.localeCompare(b?.itemValue)
  //   );

  //   // deep clone 
  //   this.originalItemData = JSON.parse(JSON.stringify(this.itemData));
  //   // Final log of the complete processed itemData
  //   console.log('Final itemData:', this.itemData);
  // }

async getMaintenanceScheduleData() {

  this.itemData = [];
  this.originalItemData = [];

  const data = await firstValueFrom(
    this.maintenanceScheduleService.getMaintenanceScheduleWithVehicleId(
      this.data.vehicleId,
      "Active"
    )
  );

  console.log("Raw data from API:", data);

  data?.forEach((item: any) => {

    item?.selectedItems?.forEach((childItem: any) => {

      const itemName = this.itemDataList?.find(
        (x: any) => x?.id === childItem?.itemName
      );

      childItem["itemValue"] = itemName?.itemName;

      // Convert Timestamp → Date
      if (childItem.lastPerformedDate) {
        childItem.lastPerformedDate =
          childItem.lastPerformedDate instanceof Timestamp
            ? childItem.lastPerformedDate.toDate()
            : new Date(childItem.lastPerformedDate.seconds * 1000);
      }

      if (childItem.nextDueDate) {
        childItem.nextDueDate =
          childItem.nextDueDate instanceof Timestamp
            ? childItem.nextDueDate.toDate()
            : new Date(childItem.nextDueDate.seconds * 1000);
      }

      // assign parent schedule id
      childItem["id"] = item.id;

      // prevent duplicates
      const alreadyAdded =
        this.data?.data?.some(
          (d: any) =>
            d?.itemName === childItem?.itemName &&
            d?.id === item?.id
        ) ?? false;

      if (!alreadyAdded) {
        this.itemData.push(childItem);
      }

    });

  });

  // sort by due date
  this.itemData.sort(
    (a: any, b: any) =>
      new Date(a.nextDueDate).getTime() -
      new Date(b.nextDueDate).getTime()
  );

  this.originalItemData = JSON.parse(JSON.stringify(this.itemData));

  console.log("Final itemData:", this.itemData);
}

  getLabourJobData() {
    this.labourJobMasterService.getAllLabourJobMaster("Active").subscribe(data => {
      const newData = this.data.data ? this.data.data : [];
      if (newData && newData?.length)
        data = data.filter(
          (x: any) => !newData.some((y: any) => y.id === x.id)
        );
      this.itemData = data;
      this.originalData = data
      console.log("labour data", data);

    });
  }

  async getPartData() {
    // await this.partMasterService.getAllPartMaterialMaster("Active").subscribe(async (data) => {
    //   const newData = this.data.data ? this.data.data : [];
    //   if (newData && newData.length)
    //     data = data.filter(
    //       (x: any) => !newData.some((y: any) => y.id === x.id)
    //     );
    //   this.partData = data;
    //   await this.stockOutwardEntryService.getAllStockOutward(this.data.vehicleId).subscribe(async (stock) => {
    //     console.log("stockIssueData", stock)
    //     this.stockIssueData = [...stock];
    //     stock.forEach(async (item: any) => {
    //       let sid = item?.['parts']?.[0]?.sid
    //       console.log("stock item", sid)
    //       console.log("item?.['warehouse']", item?.['warehouse']);

    //       await this.stockOutwardEntryService.getAvailableStock(item?.['warehouse']).then(async (stockOut) => {
    //         console.log("warehouse Data", stockOut)
    //         let filterPartId = stockOut?.find((item) => item.id == sid);
    //         console.log("filterPartId", filterPartId)
    //         // this.issueditemData = this.partData?.filter((x: any) => x.id === filterPartId?.part);
    //         // this.issueditemData[0]['issuedQty'] = stock[0]?.['parts']?.[0]?.issuedQty
    //         const matchedPart = this.partData?.find((x: any) => x.id === filterPartId?.part);
    //         if (matchedPart) {
    //           const clonedPart = { ...matchedPart }; // clone the object
    //           clonedPart['issuedQty'] = item?.['parts']?.[0]?.issuedQty;
    //           clonedPart['soeRefId'] = item?.id;
    //           clonedPart['type'] = 'Issued';
    //           this.issueditemData.push(clonedPart);
    //         }
    //         console.log("this.issueditemData", this?.issueditemData)
    //       })
    //     });
    //   })
    //   this.itemData = this.partData;
    //   this.originalData = this.partData;
    // });

    // await this.partMasterService.getAllPartMaterialMaster("Active").subscribe((data) => {

    // })

    let partMaster = await firstValueFrom(this.vehicleServiceEntryService.getPartMaster())
    let partMake = await firstValueFrom(this.vehicleServiceEntryService.getPartMake())
    let partModel = await firstValueFrom(this.vehicleServiceEntryService.getPartModel())
    this.locationData = await firstValueFrom(this.vehicleServiceEntryService.getAllLocationData());
    this.copyLocationData = JSON.parse(JSON.stringify(this.locationData));
    let locationIds = this.locationData.map((data: any) => data.id);
    console.log("locationIds", locationIds);

    for (const warehouseId of locationIds) {
      const availableStockData = await firstValueFrom(this.vehicleServiceEntryService.getAvailableStockData(warehouseId));
      // console.log("availableStockData", availableStockData);

      if (availableStockData?.length > 0) {
        this.availableStockData.push(...availableStockData);
      }
    }
    // console.log("this.availableStockData", this.availableStockData)
    let issueditemData = await firstValueFrom(this.partMasterService.getStockIssueByVehicle(this.data?.vehicleId));
    console.log("issueditemData", issueditemData);

    const serviceEntryDoneForStockOutward: any = [];
    this.maintenanceServiceEntryData?.forEach((item: any) => {
      if (item?.serviceList?.length > 0) {
        for (let i = 0; i < item.serviceList?.length; i++) {
          const selectedObjs = item.serviceList[i]?.selectedObjs || [];
          for (let j = 0; j < selectedObjs.length; j++) {
            const partDetails = selectedObjs[j]?.partDetails || [];
            for (let k = 0; k < partDetails.length; k++) {
              const part = partDetails[k];
              if (part.soeRefId !== null && part.soeRefId !== undefined) {
                serviceEntryDoneForStockOutward.push(part.soeRefId);
              }
            }

          }
        }

      }
    });

    let uniqueId = 0;
    const updateissueditemData = issueditemData.flatMap((item: any) => {
      //check if stock owtward part alreasy assign in service if assign then dont allow to add again       

      return item?.parts
        ?.filter((part: any) => part?.issuedQty > 0 && !serviceEntryDoneForStockOutward.includes(item.id))
        ?.map((part: any) => {
          const matchSidData = this.availableStockData?.find((x: any) => x.id === part?.sid);
          if (!matchSidData) return [];

          const partName = partMaster?.find((x: any) => x.id === matchSidData?.part)?.['partName'] ?? null;
          const makeName = partMake?.find((x: any) => x.id === matchSidData?.make)?.['value'] ?? null;
          const modelName = partModel?.find((x: any) => x.id === matchSidData?.model)?.['value'] ?? null;
          const warehouseName = this.locationData?.find((x: any) => x.id === item?.warehouse)?.['locationName'] ?? null;

          return {
            id: uniqueId++,
            soeRefId: item?.id ?? null,
            warehouse: item?.warehouse ?? null,
            type: item?.outwardType ?? null,
            warehouseName,
            partName,
            makeName,
            modelName,
            part: matchSidData?.part ?? null,
            make: matchSidData?.make ?? null,
            model: matchSidData?.model ?? null,
            sid: part?.sid ?? null,
            issuedQty: part?.issuedQty ?? null,
            partSerialNumber: part?.partSerialNumber ?? null,
            partSerialNumberIds: part?.partSerialNumberIds ?? null,
          };
        }) ?? [];
    });
    console.log("updateissueditemData", updateissueditemData)
    this.issueditemData = updateissueditemData;
  }


  getLocationWiseData(event: any) {
    console.log("event", event);
    this.warehouseId = event;
    this.locationName = this.copyLocationData.find((x: any) => x.id == event)?.locationName;
    console.log("this.locationName", this.locationName);
  }

  filterWareHouse(event: any) {
    let tempValue = event?.target?.value;
    console.log("event", tempValue)
    if (tempValue) {
      this.locationData = this.copyLocationData?.filter((x: any) =>
        x?.locationName?.toLowerCase().includes(tempValue.toLowerCase())
      );
    }
    else {
      this.locationData = this.copyLocationData;
    }
    console.log("locationData", this.locationData)
  }


  onSelectionChange(event: any): void {
    // this.selectedType = event.value;
    console.log('Selected Part Type:', event.value);
    let partType = event.value
    if (partType == 'Purchased') {
      this.itemData = this.partData;
      this.originalData = this.partData;
    }
    if (partType == 'Issued') {
      this.itemData = this.issueditemData;
      this.originalData = this.issueditemData;
    }
    // if (partType == 'From Inventory') {
    //   this.itemData = null;
    //   this.originalData = null;
    // }
    // You can now use `this.selectedType` as needed
  }


  getPartsData(data: any) {
    console.log("part Data is ", data);
  }

  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    if (cellValue === 'Open' || cellValue === 'High') {
      return 'text-soft-danger';
    } else if (cellValue === 'Medium' || cellValue === 'Inprogress') {
      return 'text-soft-warning';
    } else if (cellValue === 'Low' || cellValue === 'Resolved') {
      return 'text-soft-success';
    } else {
      return 'text-soft-dark';
    }
  }

  addToList(row: any, event: any, flag: any = null) {
    console.log("row", row);
    console.log("event", event);
    console.log("flag", flag);

    this.selection.toggle(row);
    if (event.checked === true) {
      console.log("selectedElements", this.selectedElements);

      // this.selectedElements = this.selectedElements.filter(
      //   (item: any) => item.itemName !== row.itemName || item.id !== row.id
      // );
      this.selectedElements = this.selectedElements.filter(
        (item: any) => item?.id !== row?.id
      );

      if (flag === "maintenanceSchedule") {
        const updatedRow = { ...row, flag: flag };
        this.selectedElements2.push(updatedRow);
        console.log("selectedElements2", this.selectedElements2);

        return;
      }
      if (flag === 'maintenanceunSchedule') { // now we serviceItemMaster replace to maintenanceunSchedule
        const updatedRow = { ...row, flag: flag };
        updatedRow['itemName'] = row.id;
        console.log("updatedRow", updatedRow);
        this.selectedElements.push(updatedRow);

        return;
      }
      if (flag) {
        const updatedRow = { ...row, flag: flag };
        this.selectedElements.push(updatedRow);
      }
      else {
        // If flag is null or falsy, just push the raw row
        const updatedRow = { ...row, flag: null };
        this.selectedElements.push(updatedRow);
      }
      // Add a new field 'flag' with the value 'serviceItemMaster' to the row object

    } else if (event.checked === false) {
      this.selectedElements = this.selectedElements.filter(
        (item: any) => item.id !== row.id
      );
    }
    if (this.data.module === "maintenanceSchedule") {
      this.selectedElements2 = this.selectedElements2.filter(
        (item: any) => item.id !== row.id
      );
      console.log("Updated selectedElements2 after removal:", this.selectedElements2);
    }
  }

  // addToList(row: MaintenanceSchedule, event: any, flag: any = null) {
  //   this.selection.toggle(row);

  //   if (event.checked === true) {
  //     console.log("selectedElements", this.selectedElements);

  //     const existingIndex = this.selectedElements.findIndex(
  //       (item: any) => item.itemName === row.itemName
  //     );

  //     const updatedRow = flag ? { ...row, flag: flag } : row;

  //     if (existingIndex === -1) {
  //       this.selectedElements.push(updatedRow);
  //     } else {
  //       this.selectedElements[existingIndex] = updatedRow;
  //     }
  //   }
  //   else if (event.checked === false) {
  //     this.selectedElements = this.selectedElements.filter(
  //       (item: any) => item.id !== row.id
  //     );
  //   }
  // }


  formatDates(element: any) {
    if (element!['dateReported']) {
      return element!['dateReported'].toDate();
    }
  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month?.length < 2) month = '0' + month;
    if (day?.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  isAllSelected() {
    const numSelected = this.selection.selected?.length;
    const numRows = this.itemData && this.itemData?.length;
    return numSelected === numRows;
  }

  isAllSelectedUnSchedule() {
    const numSelected = this.selection1.selected?.length;
    const numRows = this.serviceItemData && this.serviceItemData?.length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  // toggleAllRows(flag?: string) {
  //   if (this.isAllSelected()) {
  //     this.selection.clear();
  //     this.selectedElements = [];
  //     // console.log("this.selection", this.selection);
  //   } else {

  //     if (flag) {
  //       this.selection.select(...this.itemData);
  //       if (flag === "maintenanceSchedule") {
  //         const updatedRow = this.itemData.map((item: any) => ({ ...item, flag }));
  //         this.selectedElements2.push(updatedRow);
  //         // return;
  //       } else {
  //         let updatedRows = this.itemData.map((item: any) => ({ ...item, flag }))
  //         this.selectedElements = updatedRows;
  //         // this.selection.select(...updatedRows);
  //       }
  //     } else {
  //       this.selectedElements = this.itemData.slice();
  //     }
  //     // this.selectedElements = this.itemData.slice();
  //   }
  //   console.log("this.selection", this.selectedElements);
  // }

  toggleAllRows(flag?: string) {
    console.log("this.isAllSelected()", this.isAllSelected());
    if (this.isAllSelected()) {
      this.selection.clear();
      this.selectedElements2 = [];
      // console.log("this.selection", this.selection);
    } else {
      if (flag) {
        this.selection.select(...this.itemData);
        if (flag === "maintenanceSchedule") {
          const updatedRows = this.itemData.map((item: any) => ({ ...item, flag }));
          this.selectedElements2.push(...updatedRows); // Use spread operator here
          console.log("this.selection456", this.selectedElements2);
          // return;
        }
        else {
          // let updatedRows = this.itemData.map((item: any) => ({ ...item, flag }))
          let updatedRows = this.itemData.map((item: any) => {

            return { ...item, flag, itemName: item.id }
          })
          this.selectedElements = updatedRows;
          console.log("this.selection123", this.selectedElements);
          // this.selection.select(...updatedRows);
        }
      } else {
        this.selectedElements = this.itemData?.slice();
        console.log("this.selection", this.selectedElements);
      }
      // this.selectedElements = this.itemData.slice();
    }
  }

  toggleAllUnScheduleRows(flag?: string) {
    console.log("this.isAllSelected() unschedule", this.isAllSelectedUnSchedule());
    if (this.isAllSelectedUnSchedule()) {
      this.selection1.clear();
      this.selectedElements = [];
      // console.log("this.selection", this.selection);
    } else {
      if (flag) {
        this.selection1.select(...this.serviceItemData);
        let updatedRows = this.serviceItemData.map((item: any) => {
          return { ...item, flag, itemName: item.id }
        })
        this.selectedElements = updatedRows;
        console.log("this.selection123", this.selectedElements);
        // this.selection.select(...updatedRows);
      }
    }
  }

  // saveData() {
  //   const selectedObjs = [...this?.selectedElements, ...this?.selectedElements2]
  //   console.log('data xyz', selectedObjs);
  //   this.dialogRef.close(selectedObjs)
  //   // this.selectedElements = []
  //   // this.selectedElements2 = []

  //   // this.selectedData.emit(this.selectedElements);
  // }

  saveData() {
    const selectedElements = Array.isArray(this.selectedElements) ? this.selectedElements : [];
    const selectedElements2 = Array.isArray(this.selectedElements2) ? this.selectedElements2 : [];
    const selectedObjs = [...selectedElements, ...selectedElements2];

    if (this.data.module === 'maintenanceSchedule' || this.data.module === 'vehicleIssueEntry') {
      let formData = this.serviceInformation.value;
      console.log('this.serviceInformation.value...', formData);
      const foundElement = this.originalServiceProviderData.find(
        (element: any) =>
          element?.locationName === formData.serviceProvider ||
          element?.vendorName === formData.serviceProvider
      );

      console.log("foundElement", foundElement);

      if (foundElement?.id) {
        this.serviceInformation.patchValue({ serviceProvider: foundElement.id });
        formData.serviceProvider = foundElement.id;
      }

      this.convertMomentToDate(formData);
      formData['selectedObjs'] = selectedObjs;
      const formDataArray = [formData];
      console.log('data xyz maintenanceSchedule', formDataArray);
      this.dialogRef?.close(formDataArray);
    }
    else {
      console.log('data xyz', selectedObjs);
      this.dialogRef?.close(selectedObjs);
    }
  }

  convertMomentToDate(obj: any) {
    for (const prop in obj) {
      console.log("obj", obj);
      console.log("prop", prop);
      if (Object.prototype.hasOwnProperty.call(obj, prop)) {
        console.log("obj[prop]", obj[prop]);
        if (moment.isMoment(obj[prop])) {
          obj[prop] = obj[prop]?.toDate();
        }
        // else if (typeof obj[prop] === 'object') {
        //   this.convertMomentToDate(obj[prop]);
        // }
      }
    }
  }


  close(status?: string) {
    // this code comment for testing purpose on cancel not do anything 

    // if (this.data.module === 'maintenanceSchedule') {
    //   this.dialogRef?.close(status);
    // }
    // else {
    //   const selectedElements = Array.isArray(this.selectedElements) ? this.selectedElements : [];
    //   const selectedElements2 = Array.isArray(this.selectedElements2) ? this.selectedElements2 : [];

    //   const selectedObjs = [...selectedElements, ...selectedElements2];

    //   console.log('data xyz', selectedObjs);
    //   this.dialogRef?.close(selectedObjs);
    // }
    this.dialogRef?.close(status)
  }

  closeBox() {
    this.dialogRef?.close()
  }

  // if (dayDifference < 0) {
  //   return 'Over Due Date';
  // } else if (dayDifference <= 7) {
  //   return `${dayDifference} day(s) remaining`;
  // } else {
  //   return `Next Renewal Day is in ${dayDifference} day(s)`;
  // }
  getMessage(date: Date | null, time: string, timeType: string): string {
    if (!date) return 'No Due Date';

    const currentDate = new Date();
    const dueDate = new Date(date);
    // Parse the time as a number
    const timeValue = parseInt(time, 10);

    let totalDays = 0;
    // Calculate total days based on timeType
    if (timeType === "Days") {
      totalDays = timeValue;
    } else if (timeType === "Months") {
      totalDays = timeValue * 30;
    } else if (timeType === "Years") {
      totalDays = timeValue * 365;
    }
    // console.log("totalDays", totalDays);
    // Calculate 10% of total days
    const tenPercentDays = Math.ceil(totalDays * 0.1);
    // console.log("tenPercentDays", tenPercentDays);

    const timeDifference = dueDate.getTime() - currentDate.getTime();
    const dayDifference = Math.ceil(timeDifference / (1000 * 3600 * 24));
    // Return dayDifference as string
    return `${dayDifference}`;
  }

  getTextColor(date: Date | null, time: string, timeType: string): string {
    const dayDifferenceString = this.getMessage(date, time, timeType);
    const dayDifference = parseInt(dayDifferenceString, 10);

    if (dayDifference < 0) {
      return 'text-danger'; // Red for overdue
    } else {
      // Calculate totalDays again to get tenPercentDays
      let totalDays = 0;
      if (timeType === "Days") {
        totalDays = parseInt(time, 10);
      } else if (timeType === "Months") {
        totalDays = parseInt(time, 10) * 30;
      } else if (timeType === "Years") {
        totalDays = parseInt(time, 10) * 365;
      }

      const tenPercentDays = Math.ceil(totalDays * 0.1);

      if (dayDifference <= tenPercentDays) {
        return 'text-warning'; // Orange for within 10% of due date
      } else {
        return 'text-success'; // Green for more than 10%
      }
    }
  }



  getTextColorForKms(nextDuekMS: any, lastDuekMS: any) {
    const tenPercentlastKms = Math.ceil(lastDuekMS * 0.1);
    if (tenPercentlastKms < 0) {
      return 'text-danger'; // Red for overdue
    }
    else if (tenPercentlastKms <= nextDuekMS) {
      return 'text-warning'; // Orange for within 10% of due date
    } else {
      return 'text-success'; // Green for more than 10%
    }
  }

  addUnServiceModel(flag: string) {

    this.openCommonModel(flag, this.dataSource.value);
    const dialogRef = this.dialog.open(
      CommonModelComponent,
      this.dialogConfig
    );

    dialogRef.afterClosed().subscribe(async result => {
      console.log('Dialog result:', result);
      this.selectedElements = result;
      // this.
    });

    // console.log('addUnServiceModel data', this.selectedElements);
    // this.dialogRef.close(this.selectedElements);
  }
  openCommonModel(flag: string, data: any) {
    this.dialogConfig = new MatDialogConfig();
    this.dialogConfig.maxWidth = '80vw';
    this.dialogConfig.maxHeight = '80vh';
    this.dialogConfig.minWidth = '30vw';
    this.dialogConfig.minHeight = '30vh';
    this.dialogConfig.enterAnimationDuration = '200ms';
    this.dialogConfig.exitAnimationDuration = '100ms';
    this.dialogConfig.disableClose = true;
    this.dialogConfig.data = {
      module: flag,
      vehicleId: this.data.vehicleId,
      odometerReading: this.data.odometerReading,
      data: data,
      vehicle: this.data.vehicle
    };
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open maintenance template form dialog
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vehicle: this.data.vehicle,
    };
    const dialogRef = this.dialog.open(
      // MaintenanceScheduleFormComponent,
      MaintenanceServiceFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`MaintenanceTemplateForm Dialog result: ${result}`);
    });
  }

  openCreateServiceItem(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ) {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      // canDelete: this.getAccessRole.canDelete
    };
    const dialogRef = this.dialog.open(
      ServiceItemMasterFormComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ItemMasterForm Dialog result: ${result}`);
    });
  }

  addNewLabourJob() {
    this.dialogConfig = new MatDialogConfig();
    this.dialogConfig.maxWidth = '50vw';
    this.dialogConfig.maxHeight = '90vh';
    this.dialogConfig.enterAnimationDuration = '200ms';
    this.dialogConfig.exitAnimationDuration = '100ms';
    this.dialogConfig.disableClose = true;
    this.dialogConfig.data = {
      action: 'create',
    };
    const dialogRef = this.dialog.open(
      LabourJobMasterFormComponent,
      this.dialogConfig
    );
    dialogRef.afterClosed().subscribe(async result => {
      console.log('Dialog result: addNewServiceItem', result);
    });
  }

  addNewPartMaster(flag: string, index?: string, data?: any) {
    this.dialogConfig = new MatDialogConfig();
    // this.dialogConfig.maxWidth = '70vw';
    // this.dialogConfig.maxHeight = '90vh';
    // this.dialogConfig.enterAnimationDuration = '200ms';
    // this.dialogConfig.exitAnimationDuration = '100ms';
    // this.dialogConfig.disableClose = true;
    // this.dialogConfig.data = {
    //   action: 'create',
    // };
    // const dialogRef = this.dialog.open(
    //   PartMasterFormComponent,
    //   this.dialogConfig
    // );
    // dialogRef.afterClosed().subscribe(async result => {
    //   console.log('Dialog result: addNewServiceItem', result);
    // });

    if (this.data.action === 'edit') {
      this.openAddEditFormDialog(
        '200ms',
        '100ms',
        flag,
        index,
        data,
        this.data?.id
      );
    } else {
      this.openAddEditFormDialog('200ms', '100ms', flag, index, data);
    }
  }

  openAddEditFormDialog(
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
      type: "supplierInward",
      warehouse: "this.stockInwardForm.get('warehouse')?.getRawValue()",
      data: data ?? null,
      id: id ?? null,
    };
    const dialogRef = this.dialog.open(AddEditPartsComponent, dialogConfig);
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

  getValueFromId(id: string, type: string) {
    if (type === "item") {
      let item = this.itemDataList?.find((x: any) => x.id === id)
      return item ? `${item.itemName}` : id
    }
    return id
  }

  addNewServiceItem() {
    this.dialogConfig = new MatDialogConfig();
    this.dialogConfig.maxWidth = '70vw';
    this.dialogConfig.maxHeight = '90vh';
    this.dialogConfig.enterAnimationDuration = '200ms';
    this.dialogConfig.exitAnimationDuration = '100ms';
    this.dialogConfig.disableClose = true;
    this.dialogConfig.data = {
      action: 'create',
      selectedVehicle: this.data.vehicleId,
      isDisable: true,
    };
    const dialogRef = this.dialog.open(
      ReportIssueEntryFormComponent,
      this.dialogConfig
    );
    dialogRef.afterClosed().subscribe(async result => {
      console.log('Dialog result: addNewServiceItem', result);
      if (!result) {
        return;
      }
      const category = this.categoryData.filter(
        (x: any) => x.id === result.issueType
      );
      const tempArray = [
        {
          id: result.id,
          desc: category[0]?.categoryName ? category[0]?.categoryName : null,
          module: 'serviceItemMaster',
          itemType: 'New Issue',
          labour: 0,
          parts: 0,
          total: 0,
          labourDetails: [],
          partDetails: [],
          labourCostTaxValue: 0,
        },
      ];
      console.log("addNewServiceItem tempArray", tempArray);

      // const existingArray: any[] = Array.isArray(this.dataSource.value)
      //   ? [...this.dataSource.value]
      //   : [];
      // existingArray.push(...tempArray);
      // this.dataSource.setValue(existingArray);
      // this.vehicleServiceEntryService.changeServiceData(this.dataSource.value);
    });
  }


  // getTextColor(date: Date | null) {
  //   // const message = this.getMessage(date);

  //   // if (message.includes('remaining')) {
  //   //   return 'text-warning'; // Change this to your desired class
  //   // } else if (message.includes('Over Due Date')) {
  //   //   return 'text-danger'; // Change this to your desired class
  //   // } else {
  //   //   return 'text-success'; // Change this to your desired class
  //   // }
  // }
  truncateTitle(title: string | null, maxLength: number = 28): string {
    if (title && title?.length > maxLength) {
      return title?.substring(0, maxLength) + '...'; // Truncate and append '...'
    }
    return title ?? ''; // Return an empty string if title is null
  }


  // applySearch() {
  //   if (this.searchValue && this.searchValue !== null && this.searchValue !== '') {
  //     if (this.data.module === 'labourJobMaster') {
  //       this.itemData = this.originalData?.filter((x: any) => x?.jobName?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //         || x?.estimationTime?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //         || x?.labourCost?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //         || x?.taxPer?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //         || x?.description?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //       )
  //     }
  //   } else {
  //     this.itemData = this.originalData
  //   }
  // }
  // applySearch() {
  //   if (this.searchValue && this.searchValue.trim() !== '') {
  //     if (this.data.module === 'labourJobMaster') {
  //       this.itemData = this.originalData?.filter((x: any) =>
  //         x?.jobName?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
  //         String(x?.estimationTime)?.toLowerCase()?.includes(this.searchValue.toLowerCase()) || // Convert to string
  //         String(x?.labourCost)?.toLowerCase()?.includes(this.searchValue.toLowerCase()) || // Convert to string
  //         String(x?.taxPer)?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
  //         x?.description?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //       );
  //     }
  //     if (this.data.module === 'partMaterialMaster') {
  //       this.itemData = this.originalData?.filter((x: any) =>
  //         x?.partName?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
  //         x?.manufacturerName?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
  //         x?.partNo?.toLowerCase()?.includes(this.searchValue.toLowerCase()) ||
  //         x?.modelNo?.toLowerCase()?.includes(this.searchValue.toLowerCase())
  //       );
  //     }
  //   } else {
  //     this.itemData = this.originalData;
  //   }
  // }

  applySearch() {
    if (!this.searchValue?.trim()) {
      this.itemData = this.originalData;
      return;
    }

    const searchTerm = this.searchValue.toLowerCase();
    const filterFields: Record<string, string[]> = {
      labourJobMaster: ['jobName', 'estimationTime', 'labourCost', 'taxPer', 'description'],
      partMaterialMaster: ['partName', 'manufacturerName', 'partNo', 'modelNo']
    };

    const fields = filterFields[this.data.module] || [];
    this.itemData = this.originalData?.filter((item: any) =>
      fields.some((field) => String(item?.[field] ?? '').toLowerCase().includes(searchTerm))
    );
  }
  applyServiceItemSearch() {
    if (!this.serviceItemSearch?.trim()) {
      this.itemData = JSON.parse(JSON.stringify(this.originalItemData));
      this.serviceItemData = JSON.parse(JSON.stringify(this.originalServiceItemData));
      return;
    }

    const searchTerm = this.serviceItemSearch.toLowerCase();

    // For Scheduled Services
    if (this.selectedRole === 'scheduled') {
      this.itemData = this.originalItemData?.filter((item: any) =>
        item?.itemValue?.toLowerCase()?.includes(searchTerm)
      );
    }

    // For Unscheduled Services
    if (this.selectedRole === 'unscheduled') {
      this.serviceItemData = this.originalServiceItemData?.filter((item: any) =>
        item?.itemName?.toLowerCase()?.includes(searchTerm)
      );
    }
  }
  toJsDate(date: any) {
    console.log("toJsDate date", date);
    if (date instanceof Timestamp) return date.toDate();
    else return date;
  }


}
