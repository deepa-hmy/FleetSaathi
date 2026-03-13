import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import {
  Component,
  ElementRef,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatTableDataSource } from '@angular/material/table';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { TyreSizeService } from '../tyre-size/tyre-size.service';
import { LocationMasterService } from '../../location-master/location-master.service';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreInspection } from 'src/app/shared/interfaces/tyre/tyre-inspection';
import { TyreInspectionFormComponent } from './tyre-inspection-form/tyre-inspection-form.component';
import { TyreInspectionService } from './tyre-inspection.service';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-tyre-inspection',
  templateUrl: './tyre-inspection.component.html',
  styleUrls: ['./tyre-inspection.component.scss']
})
export class TyreInspectionComponent {


  searchValue = '';
  accessRoles?: RolesBasedAuthorization;

  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreInspection>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    // 'inspectionType',
    // 'tyreSN',
    'brand',
    'model',
    'size',
    'tyre',
    // 'vehicle',
    // 'make',
    // 'year',
    // 'inspectorName',
    'inspectionDate',
    'serviceProvider',
    'cost',
    // 'tyrePosition',
    'treadDepth',
    'inflationPressure',
    // 'wearPatterns',
    'notes',
    // 'tyrePhoto'
  ];

  //set table columns
  defaultColumns: string[] = [
    // 'inspectionType',
    // 'tyreSN',
    'brand',
    'model',
    'size',
    'tyre',
    // 'vehicle',
    // 'make',
    // 'year',
    // 'inspectorName',
    'inspectionDate',
    'serviceProvider',
    'cost',
    // 'tyrePosition',
    'treadDepth',
    'inflationPressure',
    // 'wearPatterns',
    'notes',
    // 'tyrePhoto',
    'action',
  ];

  columnFilteringEnabled = false;
  originalData: TyreInspection[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vehicleMaster: VehicleMaster[] = [];
  vendorMaster: VendorMaster[] = [];
  tyreEntry: TyreEntry[] = [];
  tyreBrands: any[] = [];
  tyreModels: any[] = [];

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
    public createFormDialogRef: MatDialogRef<TyreInspectionFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    private tyreInspectionService: TyreInspectionService,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private vendorMasterService: VendorMasterService,
    private datePipe: DatePipe,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private tyreEntryService: TyreEntryService
  ) {
    this.getAccessRoles();
    this.getTyreSize();
    this.getLocationMaster();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getVendorMaster();
    this.getVehicleMaster();
    this.getTyreEntries();
    this.getTyreBrands();
    this.getTyreModels();
  }

  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id: ' + this.authService.userSubject.getValue()?.uid);
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre Inspection'
        );

      console.log('Access level: ' + data);
      // const flattenedArray = data.reduce((acc: any, obj: any) => {
      //   const newObj: any = {};
      //   for (const key in obj) {
      //     newObj[key] = obj[key] === 'true';
      //   }
      //   return { ...acc, ...newObj };
      // }, {});
      this.accessRoles = data[0];
    } catch (error) {
      console.log('error while fetching data' + error);
    }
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

  getVendorMaster() {
    this.vendorMasterService.getFilteredVendorMaster().subscribe(data => {
      this.vendorMaster = data as VendorMaster[];
    });
  }

  getTyreEntries() {
    this.tyreEntryService.getFilteredTyreEntry().subscribe(data => {
      this.tyreEntry = data as TyreEntry[];
    });
  }
  getTyreBrands() {
    this.tyreEntryService.getTyreBrands().subscribe((data: any[]) => {
      this.tyreBrands = data || [];
      console.log('✅ Tyre Brands Loaded:', this.tyreBrands.length);
      this.dataSource.data = [...this.dataSource.data];
    });
  }
  getTyreModels() {
    this.tyreEntryService.getModelsFromTyreEntry().subscribe((data: any[]) => {
      this.tyreModels = data || [];
      console.log('✅ Tyre Models Loaded:', this.tyreModels.length);
      this.dataSource.data = [...this.dataSource.data];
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
    // {
    //   columnDef: 'inspectionType',
    //   header: 'Inspection Type',
    //   cell: (element: any) => `${element.inspectionType}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'tyreSN',
    //   header: 'Tyre SN',
    //   cell: (element: any) => `${element.tyreSN}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'brand',
      header: 'Brand',
      cell: (element: TyreInspection) => {
        const brand = this.tyreBrands.find(
          (item: any) => item.id === element.brand
        );

        return brand?.value || element.brand || '-';
      },

      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'model',
      header: 'Model',
      cell: (element: TyreInspection) => {
        const model = this.tyreModels.find(
          (item: any) => item.id === element.model
        );

        return model?.value || element.model || '-';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'size',
      header: 'Size',
      cell: (element: TyreInspection) => {
        const size = this.tyreSizeData.find(
          (item: any) => item.id === element.size
        );
        return size?.sizeCode || element.size || '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyre',
      header: 'Tyre',
      cell: (element: TyreInspection) => `${element.tyre}`,
      sortable: true,
      filterable: true,
      width: '120px',
    },
    {
      columnDef: 'serviceProvider',
      header: 'Service Provider',
      cell: (element: TyreInspection) => `${element.serviceProvider}`,
      sortable: true,
      filterable: true,
      width: '150px',
    },
    {
      columnDef: 'cost',
      header: 'Cost',
      cell: (element: TyreInspection) => `${element.cost ?? '-'}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'vehicle',
    //   header: 'Vehicle',
    //   cell: (element: TyreInspection) => `${element.vehicle}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'make',
    //   header: 'Make',
    //   cell: (element: TyreInspection) => `${element.make}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'year',
    //   header: 'Year',
    //   cell: (element: TyreInspection) => `${element.year}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'inspectorName',
    //   header: 'Inspector Name',
    //   cell: (element: TyreInspection) => `${element.inspectorName}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'inspectionDate',
      header: 'Inspection Date',
      cell: (element: TyreInspection) => {
        const rawDate = element.inspectionDate;

        const date =
          rawDate &&
            typeof rawDate === 'object' &&
            (rawDate as any).toDate
            ? (rawDate as any).toDate()
            : rawDate;


        return date
          ? formatDate(date, 'dd/MM/yyyy', 'en-US')
          : '-';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyrePosition',
    //   header: 'Tyre Position',
    //   cell: (element: TyreInspection) => `${element.tyrePosition}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'treadDepth',
      header: 'Tread Depth',
      cell: (element: TyreInspection) => `${element.treadDepth}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'inflationPressure',
      header: 'Inflation Pressure',
      cell: (element: TyreInspection) => `${element.inflationPressure}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'wearPatterns',
    //   header: 'Wear Patterns',
    //   cell: (element: TyreInspection) => `${element.wearPatterns}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreInspection) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyrePhoto',
    //   header: 'Tyre Photo',
    //   cell: (element: TyreInspection) => `${element.tyrePhoto}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
  ];

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.tyreInspectionService.getAllTyreInspection().subscribe(data => {
      this.originalData = data as TyreInspection[];
      this.dataSource.data = data as TyreInspection[];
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

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '65vw';
    dialogConfig.height = '86vh';
    dialogConfig.maxWidth = '65vw';
    dialogConfig.maxHeight = '86vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      vendorMaster: this.vendorMaster,
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry,
      tyreSizeData: this.tyreSizeData
    };

    const dialogRef = this.dialog.open(TyreInspectionFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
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
          if (
            data[column] &&
            data[column].toString().toLowerCase().includes(value.toLowerCase())
          ) {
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

  deleteRecord(id: string, tyreId: number) {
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
      console.log(`Dialog result: ${result}`);
      if (result) {
        this.tyreInspectionService.deleteTyreInspection(id, tyreId);
      }
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      vendorMaster: this.vendorMaster,
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry,
      tyreSizeData: this.tyreSizeData
    };
    const dialogRef = this.dialog.open(TyreInspectionFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreEtryForm Dialog result: ${result}`);
    });
  }

  openViewFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string
  ): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      tyreSizeData: this.tyreSizeData,
      locationMaster: this.locationMaster,
      vendorMaster: this.vendorMaster,
      vehicleMaster: this.vehicleMaster,
    };

    const dialogRef = this.dialog.open(TyreInspectionFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
  }

  convertTimestamp(tyreEntries: any[]): void {
    tyreEntries.forEach((element: any) => {
      if (
        element.inspectionDate &&
        typeof element.inspectionDate === 'object' &&
        'toDate' in element.inspectionDate
      ) {
        element.inspectionDate = element.inspectionDate.toDate();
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
    XLSX.writeFile(wb, 'Tyre Size.xlsx');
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
        { text: 'Tyre Size', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Tyre Size' + '.pdf');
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

  OpenActivityLog(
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
    const dialogRef = this.dialog.open(
      ActivityLogDetailComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }
}

const ELEMENT_DATA: TyreInspection[] = [
  {
    id: '1a2b3c',
    inspectionType: 'singleTyre',
    tyreSN: '1',
    brand: '1',
    model: 'test model',
    size: 'test size',
    vehicle: 'GJ01V8978',
    make: 'testmake',
    year: '2023',
    inspectorName: 'testhuman',
    inspectionDate: new Date(),
    tyrePosition: 'A1R1',
    treadDepth: 21,
    inflationPressure: null,
    wearPatterns: 'any',
    notes: null,
    tyrePhoto: null
  },
  {
    id: '1a2b33c',
    inspectionType: 'vehicle',
    tyreSN: '2',
    brand: 'motor',
    model: 'test model 1',
    size: 'test size 1',
    vehicle: 'GJ01V8978',
    make: 'testmake 1',
    year: '2023',
    inspectorName: 'testhuman',
    inspectionDate: new Date(),
    tyrePosition: 'A1R1',
    treadDepth: 21,
    inflationPressure: null,
    wearPatterns: 'any',
    notes: null,
    tyrePhoto: null
  },
];

