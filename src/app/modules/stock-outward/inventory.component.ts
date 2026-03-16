import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { StockOutwardEntryComponent } from './stock-outward-entry/stock-outward-entry.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { StockOutwardEntryService } from './inventory.service';
import { Timestamp } from '@angular/fire/firestore';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { LocationMasterService } from '../location-master/location-master.service';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { firstValueFrom } from 'rxjs';
import { PartMasterService } from '../part-master/part-master.service';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS } from '@angular/material-moment-adapter';

export const MY_DATE_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'DD/MM/YYYY',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};
@Component({
  selector: 'app-inventory',
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss'],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },

    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },

    { provide: MAT_DATE_FORMATS, useValue: MY_DATE_FORMATS }
  ]
})
export class InventoryComponent implements OnInit {
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  scrollStrategy: ScrollStrategy;
  dataSource = new MatTableDataSource<any>();
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  originalData: any[] = [];
  searchValue = '';
  columnConfigs: ColumnConfig[] = [];
  displayedColumns: string[] = [];
  startDate: Date | null = null;
endDate: Date | null = null;
  filteredByDate: any[] = [];
  //set table default columns
  defaultColumns: string[] = [
    'refId',
    'outwardDate',
    'outwardType',
    'wareHouse',
    'destination',
    'parts',
    'receivedQty',
    'odometerReading',
    // 'receivedBy',
    // 'supplierName',
    'action',
  ];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  warehouseList: any = [];
  vehicleList: any = [];
  empList: any = [];
  supplierList: any = [];
  partList: any
  partMap = new Map<string, string>();
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<StockOutwardEntryComponent>,
    public inventoryService: StockOutwardEntryService,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vtmService: VehicleTypeMasterService,
    public vehicleRegisterService: VehicleRegisterService,
    public vendorMasterService: VendorMasterService,
    public partMasterService: PartMasterService,
    private dateAdapter: DateAdapter<Date>
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.dateAdapter.setLocale('en-GB');
  }

  async ngOnInit() {
    const today = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(today.getMonth() - 1);

    this.startDate = lastMonth;
    this.endDate = today;

    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    // this.inventoryService.getAllStockOutward().subscribe((data: any) => {
    //   data.sort((a: any, b: any) => {
    //     const dateA = a.outwardDate instanceof Timestamp ? a.outwardDate?.toDate() : a.outwardDate;
    //     const dateB = b.outwardDate instanceof Timestamp ? b.outwardDate?.toDate() : b.outwardDate;
    //     return dateB - dateA; // Descending
    //   });
    //   this.originalData = data as any[];
    //   this.dataSource.data = data as any[];
    //   console.log('data', data);
    //   this.applyFilters();
    // });
    this.columnConfigs = [
      {
        columnDef: 'refId',
        header: 'Reference Number',
        cell: (element: any) => `${element.refId}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'outwardDate',
        header: 'Outward Date',
        // cell: (element: any) => {
        //   const date: any = element.outwardDate;
        //   if (date && date instanceof Timestamp) {
        //     return this.formatDate(date.toDate());
        //   } else return '-';
        // },
        cell: (element: any) => {
          const date = element?.outwardDate;

          if (!date) return '-';

          // Case 1: Proper Timestamp
          if (date?.toDate) {
            return this.formatDate(date.toDate());
          }

          // Case 2: Plain Firestore object {seconds,nanoseconds}
          if (date?.seconds) {
            return this.formatDate(new Date(date.seconds * 1000));
          }

          // Case 3: JS Date
          if (date instanceof Date) {
            return this.formatDate(date);
          }

          return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'outwardType',
        header: 'Outward Type',
        cell: (element: any) => `${element.outwardTypeName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'wareHouse',
        header: 'Warehouse',
        // cell: (element: any) => `${this.getWarehouse(element.warehouse)}`,
        cell: (element: any) => `${element.warehouseName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'destination',
        header: 'Destination Warehouse/Vehicle',
        // cell: (element: any) => `${this.getDestination(element)}`,
        cell: (element: any) => `${element?.warehouseVehicleName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'parts',
        header: 'Parts',
        cell: (element: any) => {
          if (!element.parts?.length) return '';

          const names = element.parts
            .map((p: any) => {
              const id = this.getOutwardPartId(p);
              return this.partMap.get(id);
            })
            .filter(Boolean);

          return [...new Set(names)].join(', ');
        },
        sortable: false,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'receivedQty',
        header: 'Outward Qty',
        cell: (element: any) => {
          if (!element.parts?.length) return '';

          const totalQty = element.parts.reduce(
            (sum: number, p: any) =>
              sum +
              Number(
                p?.issuedQty ??
                p?.data?.issuedQty ??
                0
              ),
            0
          );

          return totalQty;
        },
        sortable: false,
        filterable: true,
        width: '120px',
      },
      {
        columnDef: 'odometerReading',
        header: 'Odometer Reading',
        cell: (element: any) =>
          element?.odometerReading
            ? `${element.odometerReading} km`
            : '',
        sortable: true,
        filterable: true,
        width: '120px',
      },
      // {
      //   columnDef: 'receivedBy',
      //   header: 'Received By',
      //   cell: (element: any) => `${this.getReceivedBy(element.receivedBy)}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
      // {
      //   columnDef: 'supplierName',
      //   header: 'Supplier Name',
      //   cell: (element: any) => `${this.getSupplierName(element.supplierName)}`,
      //   sortable: true,
      //   filterable: true,
      //   width: '100px',
      // },
    ];
    await Promise.all([
      this.geWarehousetLocation(),
      this.vehicleData(),
      // this.getEmployees(),
      // this.getVendorData(),
    ]);
    // this.getDataSource()
    this.getPartMaster()
  }
  getPartMaster() {
    this.partMasterService
      .getAllPartMaterialMaster('both')
      .subscribe((data: any) => {

        this.partList = data;
        this.getDataSource();
      });
  }
  getOutwardPartId(p: any): string {

    return (
      p?.part ||           // newest
      p?.data?.part ||     // nested structure
      p?.partId ||         // old
      p?.sid ||            // ✅ VERY IMPORTANT (your missing case)
      ''
    );
  }
 onDateRangeChange() {

  const start = this.startDate
    ? new Date(this.startDate).setHours(0,0,0,0)
    : 0;

  const end = this.endDate
    ? new Date(this.endDate).setHours(23,59,59,999)
    : Infinity;

  this.filteredByDate = this.originalData.filter((item:any) => {

    const d = item?.outwardDate?.toDate
      ? item.outwardDate.toDate()
      : new Date(item.outwardDate?.seconds * 1000);

    const time = d?.getTime() || 0;

    return time >= start && time <= end;

  });

  this.dataSource.data = this.filteredByDate;

}
  async populatePartsFromSid(items: any[]) {

    const populated = await Promise.all(
      items.map(async (entry: any) => {

        if (!entry.parts?.length) return entry;

        const populatedEntry =
          await this.inventoryService.getSidPopulateDocument(entry.id);

        return populatedEntry || entry;
      })
    );

    return populated;
  }
  getDataSource() {
    this.inventoryService.getAllStockOutward().subscribe(async (data: any) => {
      console.log("======================outward ata", data);
      // const itemArray = data;
      const populatedData = await this.populatePartsFromSid(data);
      const itemArray = populatedData;

      // Convert lists to Maps for faster lookup
      const locationMap = new Map(this.warehouseList.map((m: any) => [m.id, m.locationName]));
      const vehicleMap = new Map(this.vehicleList.map((m: any) => [m.id, m.numberPlate]));
      console.log("vehicleMap", vehicleMap)
      this.partMap = new Map(
        (this.partList || []).map((p: any) => [p.id, p.partName])
      );
      // Map over items and assign values
      itemArray.forEach((item: any) => {
        item.parts = item.parts ?? [];
        console.log("DATE RAW:", item.outwardDate);
        item.warehouseName = locationMap.get(item.warehouse) ?? null;
        item.warehouseVehicleName = (
          item.outwardType == 'stockIssue'
            ? vehicleMap.get(item.vehicle)
            : locationMap.get(item.destinationWarehouse)
        ) ?? null;
        item.outwardTypeName = item.outwardType == 'stockIssue' ? 'Stock Issue' : item.outwardType == 'stockTransfer' ? 'Stock Transfer' : item.outwardType;
        item.odometerReading =
          item?.odometerReading ??
          item?.vehicleOdometer ??
          item?.data?.odometerReading ??
          null;
      });
      const data2 = itemArray.sort((a: any, b: any) => {
        const getTime = (item: any) => {
          const d = item?.outwardDate;
          if (!d) return 0;
          if (typeof d.seconds === 'number') {
            return d.seconds * 1000;
          }
          if (d?.toDate) {
            return d.toDate().getTime();
          }
          if (d instanceof Date) {
            return d.getTime();
          }
          return 0;
        };
        return getTime(b) - getTime(a); // Descending
      });

      console.log("getAllVehicleTypeMaster outward", data);
      this.originalData = data2;
      this.filteredByDate = [...data2];
      this.onDateRangeChange();
      // this.dataSource.data = data2;
      // this.applyFilters();
    });
  }

  // eslint-disable-next-line @angular-eslint/use-lifecycle-interface
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  async geWarehousetLocation() {
    this.warehouseList =
      await this.locationMasterService.getGarageLocationMaster('Warehouse');
  }

  async vehicleData() {
    let data1 = await firstValueFrom(this.vtmService.getAllVehicleTypeMaster());
    let data2 = await firstValueFrom(this.vehicleRegisterService.getAllVehicleMaster());
    // this.vehicleTypeMasterData = data1;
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
  }

  getWarehouse(item: string) {
    return this.warehouseList.find((x: any) => x.id === item)?.locationName;
  }

  getDestination(element: any) {
    if (element.outwardType === 'stockIssue') {
      return this.vehicleList.find((x: any) => x.id === element.vehicle)
        ?.numberPlate;
    } else if (element.outwardType === 'stockTransfer') {
      return this.warehouseList.find(
        (x: any) => x.id === element.destinationWarehouse
      )?.locationName;
    }
  }

  // getEmployees() {
  //   this.employeeMasterService.getAllEmployeeMaster().subscribe(async data => {
  //     this.empList = await data.filter(x => x['type'] === 'employee');
  //   });
  // }

  // getSupplierName(item: string) {
  //   return this.supplierList.find((x: any) => x.id === item)?.vendorName;
  // }

  // getReceivedBy(emp: any) {
  //   return this.empList.find((x: any) => x.id === emp)?.name;
  // }
  // async getVendorData() {
  //   this.supplierList =
  //     await this.vendorMasterService.getServiceCenterVendorMaster('parts');
  // }

  getOutwardType(type: string) {
    if (type === 'stockIssue') return 'Stock Issue';
    else if (type === 'stockTransfer') return 'Stock Transfer';
    else return;
  }

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();
    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;
    return [day, month, year].join('/');
  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      title: 'entry',
    };
    const dialogRef = this.dialog.open(
      StockOutwardEntryComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`PetroCardForm Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  removeFilter(column: string, value: string) {
    if (this.filters[column]) {
      const index = this.filters[column].indexOf(value);
      if (index !== -1) {
        this.filters[column].splice(index, 1);
        if (this.filters[column].length === 0) {
          delete this.filters[column];
        }
      }
    }
    this.applyFilters();
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }
  // applySearch() {
  //   const searchValue = this.searchValue.trim().toLowerCase();
  //   if (searchValue !== '') {
  //     const filteredData =
  //       this.columnFilteringEnabled && this.activeFilters.length > 0
  //         ? this.dataSource.filteredData
  //         : this.originalData;

  //     const filteredAndSearchedData = filteredData.filter(data =>
  //       Object.values(data).some((value: any) => {
  //         if (value) {
  //           return value.toString().toLowerCase().includes(searchValue);
  //         }
  //       })
  //     );
  //     this.dataSource.data = filteredAndSearchedData;
  //   } else {
  //     this.dataSource.data = this.originalData;
  //   }
  // }
  applySearch() {

    const searchValue = this.searchValue.trim().toLowerCase();

    const baseData = this.filteredByDate.length
      ? this.filteredByDate
      : this.originalData;

    if (searchValue !== '') {

      const filtered = baseData.filter(data =>
        Object.values(data).some((value: any) =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );

      this.dataSource.data = filtered;

    } else {

      this.dataSource.data = baseData;

    }

  }

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }
        this.filters[column].push(value);
      }

      this.applyFilters();
      // Clear the filter input value
      const inputElement = document.getElementById(
        `filterInput_${column}`
      ) as HTMLInputElement;
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  getBadgeColor(cellValue: string) {
    if (cellValue === 'Unschedule') {
      return 'text-soft-danger';
    } else if (cellValue === 'Schedule') {
      return 'text-soft-success';
    } else return;
  }

  getPageSizeOptions(): number[] {
    if (this.dataSource.data.length < 20) {
      return [20];
    } else if (
      20 < this.dataSource.data.length &&
      this.dataSource.data.length < 50
    ) {
      return [20, this.dataSource.data.length];
    } else if (
      50 < this.dataSource.data.length &&
      this.dataSource.data.length < 100
    ) {
      return [20, 50, this.dataSource.data.length];
    } else {
      return [20, 50, 100, this.dataSource.data.length];
    }
  }

  resetFilters() {
    this.filters = {};
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  selectColumn($event: MouseEvent, col: string) {
    $event.stopPropagation();
    $event.preventDefault();
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      this.displayedColumns.splice(index, 1);
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
    }
  }

  applyFilters() {
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    this.activeFilters = activeFilters;

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      for (const filterItem of filters) {
        const { column, values } = filterItem;
        let found = false;
        for (const value of values) {
          if (data[column].toLowerCase().includes(value.toLowerCase())) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    };

    this.dataSource.filter = JSON.stringify(activeFilters);
    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'ReportIssueTracker.xlsx');
  }

  exportAsPDF() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    const json = XLSX.utils.sheet_to_json(ws);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docDefinition: any = {
      pageSize: 'A4',
      content: [
        { text: 'Report Issue Tracker', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Report Issue Entry' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);
    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        dataRow.push(row[column].toString());
      });
      body.push(dataRow);
    });
    return body;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  openActivityLog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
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
      action: 'ListPage',
      Page: Page,
    };
  }

  openViewFormDialog(docId: string): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
    };
    console.log('data in model', dialogConfig.data);
    const dialogRef = this.dialog.open(
      StockOutwardEntryComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ReportIssueEntryForm Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
    };
    const dialogRef = this.dialog.open(
      StockOutwardEntryComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`StockOutwardEntryComponent Dialog result: ${result}`);
    });
  }

  deleteRecord(id: string, element: any) {
    console.log('id', id);
    console.log('element', element);
    // let deleteParts = [...element.parts];
    // element.parts = [];
    // element['deletedParts'] = deleteParts;
    // console.log('updated Parts ',element);
    //show confirmation dialog
    const enterAnimationDuration = '225ms';
    const exitAnimationDuration = '225ms';
    const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      enterAnimationDuration,
      exitAnimationDuration,
      data: {
        title: 'Are you sure?',
        message: 'Do you want to delete the record?',
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
      },
    });
    consfirmDialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.inventoryService.deleteStockOutwardEntry(id, element);
      }
    });
  }
}