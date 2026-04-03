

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
import { StockOutwardEntryService } from '../inventory.service';
import { AddEditPartsOutwardComponent } from '../add-edit-parts/add-edit-parts.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatTableDataSource } from '@angular/material/table';
import { PartMasterService } from '../../part-master/part-master.service';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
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
import { FormControl } from '@angular/forms';
import * as moment from 'moment';
import { ReportService } from 'src/app/shared/services/report.service';
import { ValidationService } from '@app/shared/services/validation.service';
@Component({
  selector: 'app-stock-outward-entry',
  templateUrl: './stock-outward-entry.component.html',
  styleUrls: ['./stock-outward-entry.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class StockOutwardEntryComponent implements OnInit {
  action: string;
  showLoader = false;
  stockOutwardForm: FormGroup;
  hasChange: boolean;
  enableCreateButton = true;
  warehouseList: any[] = [];
  empList: any[] = [];
  supplierList: any[] = [];
  deletedParts: any[] = [];
  partData: any[] = [];
  selectedVehicle: any;
  currentDataFormValue: any;
  issuedBySearch: string = '';
  filteredEmpList: any[] = [];
  isOdometerMatch = false;
  @ViewChild('filterValue1') filterValue1: any;
  displayedColumns: string[] = [
    'part',
    'make',
    'model',
    'qty',
    // 'price',
    // 'totalValue',
    // 'stockCondition',
    // 'warrenty',
    'action',
  ];
  partList: any[];
  makeList: any[];
  modelList: any[];
  columnConfigs: ColumnConfig[] = [];
  vehicleList: any[] = [];
  vehicleTypeMasterData: any[] = [];
  tempVehicleList: any[] = [];
  dataSource = new MatTableDataSource<any>();
  issuedBySearchControl = new FormGroup('');
  @ViewChild(MatInput, { static: false }) firstInput: MatInput;
  stockOverview: any;
  stockItemList: any[];
  odometerReadingControl: FormControl = new FormControl();
  constructor(
    private fb: FormBuilder,
    public toasterService: ToasterService,
    public inventoryService: StockOutwardEntryService,
    public dialogRef: MatDialogRef<StockOutwardEntryComponent>,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public partService: PartMasterService,
    public cdRef: ChangeDetectorRef,
    public dialog: MatDialog,
    public reportService: ReportService,
    public validationService: ValidationService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // this.getVehicles();
    // if (this.data) {
    //   this.action = this.data.action;
    // } else {
    //   this.action = 'create';
    // }
    console.log('this.data', this.data);
    this.hasChange = false;
    this.stockOutwardForm = this.fb.group({
      refId: [null, Validators.compose([])],
      // refDate: [new Date(), Validators.compose([Validators.required])],
      refDate: [{ value: new Date(), disabled: true }, Validators.required],
      outwardDate: [moment(), Validators.compose([Validators.required])],
      warehouse: [null, Validators.compose([Validators.required])],
      outwardType: ['stockIssue', Validators.compose([Validators.required])],
      vehicle: [null, Validators.compose([Validators.required])],
      odometerReading: [null, Validators.required],
      destinationWarehouse: [null, Validators.compose([])],
      issuedBy: [null, Validators.compose([])],
      remarks: [null, Validators.compose([])],
    });

    this.columnConfigs = [
      {
        columnDef: 'part',
        header: 'Part',
        cell: (element: any) =>
          `${this.getPartName(element?.part ?? element.data?.part)}`,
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
        header: 'Quantity Outward',
        cell: (element: any) => `${element.issuedQty}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      // {
      //   columnDef: 'price',
      //   header: 'Price',
      //   cell: (element: any) => `${element.unitPrice}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'totalValue',
      //   header: 'Total Value',
      //   cell: (element: any) => `${element.totalValue}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'stockCondition',
      //   header: 'Stock Condition',
      //   cell: (element: any) => `${element.conditionOfStock}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'warrenty',
      //   header: 'Warrenty',
      //   cell: (element: any) => (element.inWarranty ? 'Yes' : 'No'),
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
  }

  displayIssuedBy(emp: any): string {
    return emp?.name || '';
  }
  async ngOnInit(): Promise<void> {
    //=
    this.odometerReadingControl =
      this.stockOutwardForm.controls['odometerReading'] as FormControl;
    this.issuedBySearchControl.valueChanges.subscribe(value => {

      const search = (value || '').toLowerCase().trim();

      if (!search) {
        this.filteredEmpList = [...this.empList];
        return;
      }

      this.filteredEmpList = this.empList.filter(emp =>
        emp.name?.toLowerCase().includes(search)
      );

    });
    //=
    await Promise.all([
      this.geWarehousetLocation(),
      this.getEmployees(),
      this.getVendorData(),
      this.getPartData(),
      this.getMakeData(),
      this.getModelData(),
      this.getVehicles(),
    ]);
    if (this.data.action === 'edit' || this.data.action === 'view') {

      this.action = this.data.action;

      const data = await this.inventoryService.getSidPopulateDocument(this.data.id);

      if (!data) {
        this.toasterService.error('Record not found');
        return;
      }

      this.currentDataFormValue = structuredClone(data);
      const val = data;

      this.formatDates(val);
      this.stockOutwardForm.patchValue({
        refId: val.refId,
        refDate: val.refDate,
        outwardDate: val.outwardDate,
        warehouse: val.warehouse,
        outwardType: val.outwardType,
        vehicle: val.vehicle,
        odometerReading: val.odometerReading,
        destinationWarehouse: val.destinationWarehouse,
        issuedBy: val.issuedBy,
        remarks: val.remarks
      });
      if (val.issuedBy) {
        const employeeObj = this.empList.find(
          emp => emp.id === val.issuedBy
        );

        if (employeeObj) {
          this.stockOutwardForm.patchValue({
            issuedBy: employeeObj
          });
          this.filteredEmpList = [...this.empList];
        }
      }
      // 🔥 IMPORTANT PART
      if (val.vehicle) {
        this.selectedVehicle = this.vehicleList.find(
          v => v.id === val.vehicle
        );
      }

      if (this.action === 'edit') {
        this.stockOutwardForm.get('warehouse')?.disable();
        this.stockOutwardForm.get('outwardType')?.disable();
      }

      if (this.action === 'view') {
        this.stockOutwardForm.disable();
      }

      await this.getSidData(data.parts);

      this.hasChange = false;
    }
    else {
      this.action = 'create';
    }
  }

  getSidData(data: any) {
    this.partData = (data || []).map((p: any) => ({
      ...p,
      issuedQty:
        (p.issuedQty && p.issuedQty > 0)
          ? p.issuedQty
          : (p.usedIussedQty || 0),
    }));

    this.dataSource.data = this.partData;
    this.cdRef.detectChanges();
  }

  // getVehicles() {
  //   this.vtmService.getAllVehicleTypeMaster().subscribe((data1: any) => {
  //     this.vehicleRegisterService
  //       .getAllVehicleMaster()
  //       .subscribe((data2: any) => {
  //         this.vehicleTypeMasterData = data1;
  //         if (!data2) {
  //           this.vehicleList = [];
  //           this.tempVehicleList = [];
  //           return;
  //         }
  //         this.vehicleList = data2.filter((vehicle: any) => {
  //           return data1.some((vtm: any) => {
  //             return (
  //               vtm.id === vehicle.vehicleTypeMaster &&
  //               vtm.fuelType !== 'Electric'
  //             );
  //           });
  //         });
  //       });
  //   });
  // }
  async getVehicles(): Promise<void> {
    const data1 = await new Promise<any[]>(resolve => {
      this.vtmService.getAllVehicleTypeMaster().subscribe(d => resolve(d));
    });

    const data2 = await new Promise<any[]>(resolve => {
      this.vehicleRegisterService.getAllVehicleMaster().subscribe(d => resolve(d));
    });

    if (!data2) {
      this.vehicleList = [];
      return;
    }

    this.vehicleList = data2.filter((vehicle: any) => {
      return data1.some((vtm: any) => {
        return (
          vtm.id === vehicle.vehicleTypeMaster &&
          vtm.fuelType !== 'Electric'
        );
      });
    });

    // 🔥 NOW SET selectedVehicle AFTER vehicleList loads
    if (this.data?.action !== 'create' && this.currentDataFormValue?.vehicle) {
      this.selectedVehicle = this.vehicleList.find(
        v => v.id === this.currentDataFormValue.vehicle
      );
      this.cdRef.detectChanges();
    }
  }

  applyFilter(event: Event, flag: string) {
    if (flag === 'filterValue1') {
      const filterText = (
        this.filterValue1.nativeElement as HTMLInputElement
      ).value
        .trim()
        .toLowerCase();
      this.tempVehicleList = this.vehicleList.filter((x: any) => {
        return (
          x?.numberPlate?.trim().toLowerCase().includes(filterText) ||
          x?.make?.trim().toLowerCase().includes(filterText) ||
          x?.model?.trim().toLowerCase().includes(filterText) ||
          x?.yearOfManufacture?.toString().toLowerCase().includes(filterText)
        );
      });
    }
  }

  getTotalValue(column: any) {
    return this.dataSource.data.reduce(
      (acc: any, curr: any) => acc + Number(curr[column] ?? 0),
      0
    );
  }

  formatDates(element: any) {

    if (element?.outwardDate) {

      const d = element.outwardDate;

      if (d?.toDate) {
        element.outwardDate = d.toDate();  // Firestore Timestamp
      }
      else if (d?.seconds) {
        element.outwardDate = new Date(d.seconds * 1000); // Firestore object
      }
      else if (!(d instanceof Date)) {
        element.outwardDate = new Date(d); // string
      }

    }

    if (element?.refDate) {

      const r = element.refDate;

      if (r?.toDate) {
        element.refDate = r.toDate();
      }
      else if (r?.seconds) {
        element.refDate = new Date(r.seconds * 1000);
      }
      else if (!(r instanceof Date)) {
        element.refDate = new Date(r);
      }

    }

  }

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
    if (!id) return '-';
    return this.partList?.find((x: any) => x.id === id)?.partName || '-';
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

  async geWarehousetLocation() {
    this.warehouseList =
      await this.locationMasterService.getGarageLocationMaster('Warehouse');
  }

  async getEmployees(): Promise<void> {
    const data = await new Promise<any[]>(resolve => {
      this.employeeMasterService.getAllEmployeeMaster()
        .subscribe(d => resolve(d));
    });

    this.empList = data.filter(x => x['type'] === 'employee');
    this.filteredEmpList = [...this.empList];
  }

  async getVendorData() {
    this.supplierList =
      await this.vendorMasterService.getServiceCenterVendorMaster('parts');
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.stockOutwardForm.valueChanges.subscribe(value => {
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

  resetForm() {
    this.stockOutwardForm.reset();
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
  //=
  filterIssuedBy(event: any) {

    const search = event.target.value.toLowerCase().trim();

    if (!search) {
      this.filteredEmpList = [...this.empList];
      return;
    }
    this.filteredEmpList = this.empList.filter(emp =>
      emp.name?.toLowerCase().includes(search)
    );

  }
  onIssuedByOpened() {

    const selected = this.stockOutwardForm.get('issuedBy')?.value;

    if (selected) {
      // 🔥 if already selected → show only that
      this.filteredEmpList = [selected];
    } else {
      // 🔥 if nothing selected → show all
      this.filteredEmpList = [...this.empList];
    }
  }
  //=

  async onInputFocus(flag: string) {
    if (flag === 'filterValue1') {
      this.tempVehicleList = this.vehicleList;
    }
  }

  onInputBlur(flag: string) {
    if (flag === 'filterValue1') {
      this.filterValue1.nativeElement.value = '';
    }
  }

  selectVehicle(vehicle: any) {
    this.selectedVehicle = vehicle;
    this.stockOutwardForm.patchValue({
      vehicle: this.selectedVehicle.id,
    });
    this.stockOutwardForm.get('odometerReading')?.reset();
  }

  deSelectVehicle(element: any) {
    this.selectedVehicle = undefined;
    this.tempVehicleList = this.vehicleList;
    this.stockOutwardForm.get('vehicle')?.reset();
  }

  addEditParts(flag: string, index?: string, data?: any) {
    console.log('add entry', flag, index, data);
    this.openCreateFormDialog('200ms', '100ms', flag, index, data);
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
    data?: any
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '50vw';
    dialogConfig.maxWidth = '50vw';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: flag,
      index: index ?? null,
      data: data ?? null,
      type: this.stockOutwardForm.getRawValue().outwardType,
      warehouse: this.stockOutwardForm.getRawValue().warehouse,
      id: this.data?.id ?? null,
    };
    const dialogRef = this.dialog.open(AddEditPartsOutwardComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log('result', result);
      if (result && result.data && flag === 'create') {
        this.partData.push(result.data);
        this.dataSource.data = this.partData;
      } else if (result && result.data && flag === 'edit') {
        this.partData[index] = result.data;
        this.dataSource.data = this.partData;
      }
    });
  }

  onSelectionChange(event: any) {
    console.log('onSelectionChange', event.value);
    let outwardType = event.value;
    const vehicleControl = this.stockOutwardForm.controls['vehicle'];
    if (outwardType == 'stockIssue') {
      vehicleControl.setValidators([Validators.required]);
    }
    else {
      vehicleControl.setValidators(null);
    }
    vehicleControl.updateValueAndValidity();
  }
  // this.stockOutwardForm.controls['vehicle'].clearValidators();

  submitForm() {

    const formData = this.stockOutwardForm.getRawValue();

    // //  if already created via PRINT do not create again
    // if (formData.refId) {
    //   this.dialogRef.close();
    //   return;
    // }

    let outwardType = this.stockOutwardForm.controls['outwardType'].value;
    if (outwardType == 'stockTransfer') {
      this.stockOutwardForm.value['stockTransferStatus'] = 'stockTransfer';
    }
    else {
      this.stockOutwardForm.value['stockTransferStatus'] = null;
    }
    // console.log("this.stockOutwardForm.value",this.stockOutwardForm.value);

    if (this.action === 'create') {
      this.create();
    } else if (this.action === 'edit') {
      this.update();
    }
  }

  create() {
    const data = this.stockOutwardForm.getRawValue();  // IMPORTANT

    if (data.refDate) {
      data.refDate = new Date(data.refDate);
    }
    if (data.outwardDate) {
      if (data.outwardDate._isAMomentObject) {
        data.outwardDate = data.outwardDate.toDate();
      } else {
        const parsed = new Date(data.outwardDate);
        if (!isNaN(parsed.getTime())) {
          data.outwardDate = parsed;
        } else {
          console.error('Invalid outwardDate:', data.outwardDate);
          delete data.outwardDate;
        }
      }
    }

    data['parts'] = this.partData.map(p => ({
      ...p,
      issuedQty:
        p.issuedQty ??
        p.usedIussedQty ??
        0,
    }));
    if (data.issuedBy) {
      if (typeof data.issuedBy === 'object') {
        // When form stores full employee object
        data.issuedBy = data.issuedBy?.id ?? '-';
      } else {
        // When form stores only employee ID
        data.issuedBy =
          this.empList.find((x: any) => x.id === data.issuedBy)?.id ?? '-';
      }
    }

    data['stockIssueId'] = null;
    this.inventoryService
      .createOutwardEntry(data)
      .then((response: any) => {
        this.showLoader = false;

        if (response?.refId) {
          this.stockOutwardForm.patchValue({
            refId: response.refId
          });
        }

        if (response?.success) {
          this.resetForm();
          this.dialogRef.close();
        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }

  update() {
    const data = this.stockOutwardForm.getRawValue();  // IMPORTANT

    if (data.refDate) {
      data.refDate = new Date(data.refDate);
    }

    if (data.outwardDate) {
      if (data.outwardDate._isAMomentObject) {
        data.outwardDate = data.outwardDate.toDate();
      } else {
        const parsed = new Date(data.outwardDate);
        if (!isNaN(parsed.getTime())) {
          data.outwardDate = parsed;
        } else {
          console.error('Invalid outwardDate:', data.outwardDate);
          delete data.outwardDate;
        }
      }
    }

    data['parts'] = this.partData.map(p => ({
      ...p,
      issuedQty:
        p.issuedQty ??
        p.usedIussedQty ??
        0,
    }));

    data['deletedParts'] = this.deletedParts;
    data['warehouse'] = this.stockOutwardForm.get('warehouse')?.value;
    data['outwardType'] = this.stockOutwardForm.get('outwardType')?.value;
    if (data.issuedBy) {
      if (typeof data.issuedBy === 'object') {
        // When form stores full employee object
        data.issuedBy = data.issuedBy?.id ?? '-';
      } else {
        // When form stores only employee ID
        data.issuedBy =
          this.empList.find((x: any) => x.id === data.issuedBy)?.id ?? '-';
      }
    }
    // console.log("data", data);
    // console.log("currentDataFormValue", this.currentDataFormValue);
    this.inventoryService
      .updateOutwardEntry(this.data.id, data, this.currentDataFormValue)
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

  // PDF SECTION STARTS HERE
  async downloadAsPDF() {
    this.validationService.showLoader = true
    const formData = this.stockOutwardForm.getRawValue();
    if (!formData.refId) {

      const data = { ...formData };

      if (data.refDate) {
        data.refDate = new Date(data.refDate);
      }

      if (data.outwardDate?._isAMomentObject) {
        data.outwardDate = data.outwardDate.toDate();
      }

      data['parts'] = this.partData.map(p => ({
        ...p,
        issuedQty: p.issuedQty ?? p.usedIussedQty ?? 0,
      }));

      if (data.issuedBy && typeof data.issuedBy === 'object') {
        data.issuedBy = data.issuedBy.id;
      }

      data['stockIssueId'] = null;

      const response: any = await this.inventoryService.createOutwardEntry(data);

      if (response?.refId) {

        this.stockOutwardForm.patchValue({
          refId: response.refId
        });

        // update local variable also
        data.refId = response.refId;
      }

    }
    const updatedData = this.stockOutwardForm.getRawValue();

    this.prepareStockOutwardData(updatedData);

    this.generatePDF();
  }

  prepareStockOutwardData(data: any) {

    const vehicleObj = this.vehicleList.find(
      (x: any) => x.id === data.vehicle
    );

    const vehicleName = vehicleObj
      ? vehicleObj.numberPlate
      : '-';
    const ownerName = vehicleObj?.ownerName ?? '-';
    const warehouseName = this.warehouseList.find(
      (x: any) => x.id === data.warehouse
    )?.locationName ?? '-';

    let issuedByName = '-';

    if (data.issuedBy) {

      // when form contains full employee object
      if (data.issuedBy?.name) {
        issuedByName = data.issuedBy.name;
      }

      // when form contains employee id
      else {
        const emp = this.empList.find((x: any) => x.id === data.issuedBy);
        issuedByName = emp ? emp.name : '-';
      }

    }

    const formattedDate = data.outwardDate
      ? this.formatDisplayDate(
        data.outwardDate?._isAMomentObject
          ? data.outwardDate.toDate()
          : data.outwardDate
      )
      : '-';

    this.stockOverview = {
      refId: data.refId ?? '-',
      outwardDate: formattedDate,
      issueDate: formattedDate,
      warehouse: warehouseName,
      outwardType: data.outwardType === 'stockIssue'
        ? 'Stock Issue'
        : 'Stock Transfer',
      vehicle: vehicleName,
      ownerName: ownerName,
      issuedBy: issuedByName,
      remarks: data.remarks ?? '-',
    };

    this.stockItemList = this.partData.map((item: any) => ({
      part: this.getPartName(item?.part ?? item?.data?.part),
      make: this.getMakeName(item.make),
      model: this.getModelName(item.model),
      quantity: item.issuedQty ?? 0,
    }));




    // console.log(this.stockItemList,'stockItemlist')
  }

  formatDisplayDate(date: any) {
    const d = new Date(date);
    let day = '' + d.getDate();
    let month = '' + (d.getMonth() + 1);
    const year = d.getFullYear();

    if (day.length < 2) day = '0' + day;
    if (month.length < 2) month = '0' + month;

    return [day, month, year].join('/');
  }

  generatePDF() {
    console.log("STOCK OVERVIEW", this.stockOverview);
    const company = this.reportService?.companyDetails?.[0];

    const obj: any = {
      header: 'Stock Outward',
      layout: 'portrait',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: 'stock-outward-report',
    };

    obj['data'] = {
      overview: this.stockOverview,
      items: this.stockItemList,
    };

    this.reportService.exportAsPDF(obj).subscribe({
      next: (data: any) => {
        const dataArray: any = Object.values(data.data);
        const uint8Array = new Uint8Array(dataArray);

        const blob = new Blob([uint8Array], {
          type: 'application/pdf',
        });

        const url = window.URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `stock-outward-report.pdf`;
        a.click();

        window.URL.revokeObjectURL(url);
        this.validationService.showLoader = false;
      },
      error: ()=>{
        this.validationService.showLoader = false;
      }
    });
  }
}
