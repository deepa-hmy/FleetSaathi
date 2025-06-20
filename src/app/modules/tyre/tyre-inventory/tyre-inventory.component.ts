import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { DOCUMENT, DatePipe } from '@angular/common';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { TyreInventory } from 'src/app/shared/interfaces/tyre/tyre-inventory';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { LocationMasterService } from '../../location-master/location-master.service';
import { TyreSizeService } from '../tyre-size/tyre-size.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-tyre-inventory',
  templateUrl: './tyre-inventory.component.html',
  styleUrls: ['./tyre-inventory.component.scss'],
})
export class TyreInventoryComponent {
  searchValue = '';

  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreInventory>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'tyreSN',
    'brandId',
    'model',
    'size',
    'status',
    'tyreLocation',
  ];

  //set table columns
  defaultColumns: string[] = [
    'tyreSN',
    'brandId',
    'model',
    'size',
    'status',
    'tyreLocation'
  ];

  columnFilteringEnabled = false;
  originalData: TyreInventory[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vehicleMaster: VehicleMaster[] = [];

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<TyreInventoryComponent>,
    @Inject(DOCUMENT) private document: Document,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    private tyreEntryService: TyreEntryService,
    private datePipe: DatePipe,
    private vehicleRegisterService: VehicleRegisterService
  ) {
    this.getTyreSize();
    this.getLocationMaster();
    this.getVehicleMaster();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  getTyreSize() {
    this.tyreSizeService.getAllTyreSize().subscribe(data => {
      this.tyreSizeData = data as TyreSize[];
    });
  }

  getLocationMaster() {
    this.locationMasterService.getFilteredLocationMaster().subscribe(data => {
      this.locationMaster = data as LocationMaster[];
    });
  }

  getVehicleMaster() {
    this.vehicleRegisterService.getAllVehicleMaster().subscribe(data => {
      this.vehicleMaster = data as VehicleMaster[];
    });
  }

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyreSN',
    header: 'Tyre SN',
    cell: (element: any) => `${element.tyreSN}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'tyreSN',
      header: 'Tyre SN',
      cell: (element: TyreInventory) => `${element.tyreSN}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'brandId',
      header: 'Brand',
      cell: (element: TyreInventory) => `${element.brandId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'model',
      header: 'Model',
      cell: (element: TyreInventory) => `${element.model}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'size',
      header: 'Size',
      cell: (element: TyreInventory) => {
        const size = this.tyreSizeData.find(
          (item: any) => item.id === element.size
        );
        return size ? size.sizeCode : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: TyreInventory) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreLocation',
      header: 'Tyre location',
      cell: (element: TyreInventory) => `${element.tyreLocation}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.tyreEntryService.getAllTyreEntry().subscribe(data => {

      data.forEach((el: any) => {
        const tyreLocation =  el.locationType == "warehouse" ? 
         this.locationMaster.find( (item: any) => item.id === el.tyreLocation)?.locationName :
         this.vehicleMaster.find( (item: any) => item.id === el.tyreLocation)?.numberPlate

        let tableData = {
          tyreSN: el.tyreId,
          brandId: el.brandId,
          model: el.model,
          size: el.size,
          status: el.status,
          tyreLocation: tyreLocation,
        };
        this.originalData.push(tableData);
      });
      this.dataSource.data = this.originalData;
      this.convertTimestamp(this.dataSource.data);
      this.applyFilters();
    });
  }

  applySearch() {
    const searchValue = this.searchValue.trim().toLowerCase();
    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;
      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some(value => {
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

  selectColumn($event: MouseEvent, col: string) {
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
      // this.displayedColumns.push(col);
    }
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);
      // if (value) {
      //   this.filters[column] = value;
      // } else {
      //   delete this.filters[column];
      // }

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

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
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

  openViewFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    // console.log('ROW', docId);
    // //open vehicly type master form dialog
    // //if mobile then open router link instead of dialog
    // const dialogConfig = new MatDialogConfig();
    // // dialogConfig.scrollStrategy = this.scrollStrategy;
    // dialogConfig.width = '90vw';
    // dialogConfig.height = '100vh';
    // dialogConfig.maxWidth = '90vw';
    // dialogConfig.maxHeight = '100vh';
    // dialogConfig.enterAnimationDuration = enterAnimationDuration;
    // dialogConfig.exitAnimationDuration = exitAnimationDuration;
    // dialogConfig.disableClose = true;
    // dialogConfig.data = {
    //   action: 'view',
    //   id: docId,
    //   tyreSizeData: this.tyreSizeData,
    //   locationMaster: this.locationMaster,
    // };
    // const dialogRef = this.dialog.open(TyreInventoryFormComponent, dialogConfig);
    // dialogRef.afterClosed().subscribe(result => {
    //   console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    // });
  }

  convertTimestamp(tyreEntries: any): any {
    tyreEntries.forEach((element: any) => {
      if (element!['purchaseDate']) {
        element!['purchaseDate'] = element!['purchaseDate'].toDate();
        element!['purchaseDate'] = this.datePipe.transform(
          element!['purchaseDate'],
          'yyyy-MM-dd'
        );
      }
    });
  }

  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'Tyre Inventory.xlsx');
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
        { text: 'Tyre Inventory', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Tyre Inventory' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];
      cols.forEach(function (column: string | number) {
        dataRow.push(row[column]?.toString());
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
}

const ELEMENT_DATA: TyreInventory[] = [
  {
    tyreSN: 1,
    brandId: 1,
    model: 'test model',
    size: 'test size',
    status: 'In Stock',
    tyreLocation: 'ahmedabad',
  },
  {
    tyreSN: 2,
    brandId: 2,
    model: 'test model 2',
    size: 'test size 2',
    status: 'Scrapped',
    tyreLocation: 'ahmedabad',
  },
];
