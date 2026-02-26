import { ScrollStrategy, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { StockInwardEntryComponent } from './stock-inward-entry/stock-inward-entry.component';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as XLSX from 'xlsx';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { StockInwardEntryService } from './inventory.service';
import { Timestamp } from '@angular/fire/firestore';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { LocationMasterService } from '../location-master/location-master.service';
import { PartMasterService } from '../part-master/part-master.service';

@Component({
  selector: 'app-inventory',
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss'],
})
export class InventoryComponent implements OnInit {
  [x: string]: any;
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
  partList: any
  partMap = new Map<string, string>();
  //set table default columns
  defaultColumns: string[] = [
    'refId',
    'inwardDate',
    'inwardType',
    'wareHouse',
    'receivedBy',
    'supplierName',
    'parts',
    'receivedQty',
    'action',
  ];
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  warehouseList: any = [];
  empList: any = [];
  supplierList: any = [];
  inwardTypeMap: Record<string, string> = {
    supplierInward: 'Supplier Inward',
    stockTransfer: 'Stock Transfer',
    excessInward: 'Excess Inward',
    otherInward: 'Other Inward'
  };
  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<StockInwardEntryComponent>,
    public inventoryService: StockInwardEntryService,
    public locationMasterService: LocationMasterService,
    public employeeMasterService: EmployeeMasterService,
    public vendorMasterService: VendorMasterService,
    public partMasterService: PartMasterService
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
  }

  async ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;


    // this.inventoryService.getAllStockInward().getAllStockInward()subscribe((data: any) => {
    //   //   data.sort((a:any,b:any) => {
    //   //     return b.Referencedate - a.Referencedate
    //   //  });
    //   data.sort((a: any, b: any) => {
    //     const dateA = a.inwardDate instanceof Timestamp ? a.inwardDate?.toDate() : a.inwardDate;
    //     const dateB = b.inwardDate instanceof Timestamp ? b.inwardDate?.toDate() : b.inwardDate;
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
        columnDef: 'inwardDate',
        header: 'Inward Date',
        cell: (element: any) => {
          const date: any = element.inwardDate;

          if (!date) return '-';

          // If Firestore Timestamp
          if (date?.toDate) {
            return this.formatDate(date.toDate());
          }

          // If already JS Date
          if (date instanceof Date) {
            return this.formatDate(date);
          }

          // If stored as seconds object
          if (date?.seconds) {
            return this.formatDate(new Date(date.seconds * 1000));
          }

          return '-';
        },
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'inwardType',
        header: 'Inward Type',
        // cell: (element: any) => `${this.getInwardType(element.inwardType)}`,
        cell: (element: any) => `${element.inwardTypeName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'wareHouse',
        header: 'Ware House',
        // cell: (element: any) => `${this.getWarehouse(element.warehouse)}`,
        cell: (element: any) => `${element.warehouseName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'receivedBy',
        header: 'Received By',
        cell: (element: any) => `${element.receiverName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'supplierName',
        header: 'Supplier Name',
        cell: (element: any) => `${element.suppName}`,
        sortable: true,
        filterable: true,
        width: '100px',
      },
      {
        columnDef: 'parts',
        header: 'Parts',
        cell: (element: any) => {
          if (!element.parts?.length) return '-';

          return element.parts
            .map((p: any) => this.partMap.get(p.partId) || p.partId)
            .join(', ');
        },
        sortable: false,
        filterable: true,
        width: '150px',
      },
      {
        columnDef: 'receivedQty',
        header: 'Received Qty',
        cell: (element: any) => {
          if (!element.parts?.length) return '-';

          const totalQty = element.parts.reduce(
            (sum: number, p: any) => sum + (Number(p.qtyReceived) || 0),
            0
          );

          return totalQty;
        },
        sortable: false,
        filterable: true,
        width: '120px',
      },
    ];
    await Promise.all([
      this.geWarehousetLocation(),
      this.getEmployees(),
      this.getVendorData(),
    ]);
    // this.getDataSource();
    this.getPartMaster();
  }

  getDataSource() {
    this.inventoryService.getAllStockInward().subscribe((data: any) => {
      const itemArray = data;

      // Convert lists to Maps for faster lookup
      const locationMap = new Map(this.warehouseList.map((m: any) => [m.id, m.locationName]));
      const vendorMap = new Map(this.supplierList.map((m: any) => [m.id, m.vendorName]));
      const employeeMap = new Map(this.empList.map((m: any) => [m.id, m.name]));


      this.partMap = new Map(
        (this.partList || []).map((p: any) => [p.id, p.partName])
      );
      
      itemArray.forEach((item: any) => {
        
        
        item.parts = item.parts ?? [];
        item.warehouseName = locationMap.get(item.warehouse) ?? null;
        item.suppName = vendorMap.get(item.supplierName) ?? null;
        item.receiverName = employeeMap.get(item.receivedBy) ?? null;
        // item.inwardTypeName = item.inwardType == 'supplierInward' ?  'Supplier Inward' : item.inwardType;        
        item.inwardTypeName = this.inwardTypeMap[item.inwardType] || item.inwardType;
      });

      const data2 = data.sort((a: any, b: any) => {
        const dateA = a.inwardDate instanceof Timestamp ? a.inwardDate?.toDate() : a.inwardDate;
        const dateB = b.inwardDate instanceof Timestamp ? b.inwardDate?.toDate() : b.inwardDate;
        return dateB - dateA; // Descending
      });

      console.log("getAllVehicleTypeMaster", data);
      this.originalData = data2;
      this.dataSource.data = data2;
      this.applyFilters();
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

  getWarehouse(item: string) {
    return this.warehouseList.find((x: any) => x.id === item)?.locationName;
  }

  getEmployees() {
    this.employeeMasterService.getAllEmployeeMaster().subscribe(async data => {
      this.empList = await data.filter(x => x['type'] === 'employee');
    });
  }

  getSupplierName(item: string) {
    return this.supplierList.find((x: any) => x.id === item)?.vendorName;
  }

  getReceivedBy(emp: any) {
    return this.empList.find((x: any) => x.id === emp)?.name;
  }
  async getVendorData() {
    this.supplierList =
      await this.vendorMasterService.getServiceCenterVendorMaster('parts');
  }

  getInwardType(type: string) {
    if (type === 'supplierInward') return 'Supplier Inward';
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
    const dialogRef = this.dialog.open(StockInwardEntryComponent, dialogConfig);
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
  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value: any) => {
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
        })
      );
      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = this.originalData;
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

  getPartMaster() {
    this.partMasterService
      .getAllPartMaterialMaster('both')
      .subscribe((data: any) => {

        this.partList = data;
        this.getDataSource();
      });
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
    const dialogRef = this.dialog.open(StockInwardEntryComponent, dialogConfig);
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
    const dialogRef = this.dialog.open(StockInwardEntryComponent, dialogConfig);
    dialogRef.afterClosed().subscribe(result => {
      console.log(`StockInwardEntryComponent Dialog result: ${result}`);
    });
  }

  deleteRecord(id: string, element: any) {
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
        this.inventoryService.deleteStockInwardEntry(id, element);
      }
    });
  }
}
