import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreMaintenance } from 'src/app/shared/interfaces/tyre/tyre-maintenance';
import { TyreMaintenanceFormComponent } from './tyre-maintenance-form/tyre-maintenance-form.component';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { TyreMaintenanceService } from './tyre-maintenance.service';
import { VendorMasterService } from '../../vendor-master/vendor-master.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { TyreSizeService } from '../tyre-size/tyre-size.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { forkJoin, firstValueFrom } from 'rxjs';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-tyre-maintenance',
  templateUrl: './tyre-maintenance.component.html',
  styleUrls: ['./tyre-maintenance.component.scss']
})

export class TyreMaintenanceComponent {

  searchValue = '';
  accessRoles: RolesBasedAuthorization;

  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreMaintenance>();
  //list of all columns
  allColumns: string[] = [
    'refId',
    'tyre',
    // 'brand',
    // 'model',
    // 'size',
    'maintenanceDate',
    'maintenanceType',
    'supplier',
    'maintenanceCost',
    'notes',
    'treadDepth',
    'inflationPressure',
    'beforeMaintenancePhoto',
    'afterMaintenancePhoto',
    'action'
  ];

  //set table columns
  defaultColumns: string[] = [
    'refId',
    'tyre',
    // 'brand',
    // 'model',
    // 'size',
    'maintenanceDate',
    'maintenanceType',
    'supplier',
    'maintenanceCost',
    // 'notes',
    // 'treadDepth',
    // 'inflationPressure',
    // 'beforeMaintenancePhoto',
    // 'afterMaintenancePhoto',
    'action'
  ];

  columnFilteringEnabled = false;
  originalData: TyreMaintenance[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  vendorMaster: VendorMaster[] = [];
  tyreEntry: TyreEntry[] = [];
  tyreSizeData: TyreSize[] = [];
  maintenanceType = [
    { value: 'patching', viewValue: 'Patching' },
    { value: 'wheelAlignment', viewValue: 'Wheel Alignment' },
    { value: 'balancing', viewValue: 'Balancing' },
    { value: 'repairs', viewValue: 'Repairs' },
  ];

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
    public createFormDialogRef: MatDialogRef<TyreMaintenanceFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    private tyreMaintenanceService: TyreMaintenanceService,
    private vendorMasterService: VendorMasterService,
    private datePipe: DatePipe,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private tyreEntryService: TyreEntryService,
    private tyreSizeService: TyreSizeService,
  ) {
    this.getAccessRoles();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.initializeData()
    // this.getVendorMaster();
    // this.getTyreEntries();
    // this.getTyreSize();
  }
  initializeData() {
    forkJoin({
      // locationMaster: this.locationMasterService.getFilteredLocationMaster(),
      // tyreBrands: this.tyreEntryService.getTyreBrands(),
      // tyreModals: this.tyreEntryService.getModelsFromTyreEntry(),
      // vehicleMaster: this.backendService.getAllVehicleMasterOfLoggedInUser(),
      // tyreSizeData: this.tyreSizeService.getAllTyreSize("Active"),
      // tyreEntry: this.tyreRetreadingService.getFilteredTyres()
      // locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      // tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      // tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      // vehicleMaster: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      // tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize("Active")),
      // tyreEntry: firstValueFrom(this.tyreRetreadingService.getFilteredTyres("Active")),
      tyreEntry: firstValueFrom(this.tyreEntryService.getAllTyreEntry()),
      // empData: firstValueFrom(this.employeeMasterService.getAllEmployeeMaster('Active', 'employee')),
      // suppliers: firstValueFrom(this.vendorMasterService.getFilteredVendorMaster()),
      suppliers: this.vendorMasterService.getServiceCenterVendorMaster('tyres'),
      // tyreRetreadOut: firstValueFrom(this.tyreRetreadingService.getAllTyreRetreadingOut("unreturned"))

    }).subscribe(
      async (results) => {
        console.log("res123", results);

        this.vendorMaster = results.suppliers as VendorMaster[]
        this.tyreEntry = results.tyreEntry as TyreEntry[]



        this.getDataSource()

      })

  }

  getDataSource() {
    this.tyreMaintenanceService.getAllTyreMaintenance().subscribe(data => {


      const itemArray = data.map((item: any) => {
        // const location = this.locationMaster.find((tyre: any) => tyre.id === item.tyreLocation);
        // item['location'] = location ? location.locationName : null;

        // const brand = this.tyreBrands.find((brand: any) => brand.id === item.brandId);
        // item['brand'] = brand ? brand['value'] : null;

        // const model = this.tyreModal

        item['tyre'] = this.tyreEntry.find((tyre) => tyre?.id === item?.tyreId)?.tyreId
        item['supplier'] = this.vendorMaster.find((tyre) => tyre?.id === item?.serviceProviderId)?.vendorName

        this.tyreMaintenanceService.getFileImages(item?.afterFix[0]).then((data) => {
          item['after'] = data?.['url'] ?? ''
        })
        this.tyreMaintenanceService.getFileImages(item?.beforeFix[0]).then((data) => {
          item['before'] = data?.['url'] ?? ''
        })
        // const  = this.tyreEntry.find((tyre) => tyre?.id === item?.tyreId)?.tyreId

        return item;
      });

      // this.originalData = itemArray as TyreMaintenance[];
      // this.dataSource.data = itemArray as TyreMaintenance[];
      // this.convertTimestamp(this.dataSource.data);
      // console.log("dataSource", itemArray)
      // this.applyFilters();
      //=====
      // convert timestamp first
      this.convertTimestamp(data);

      // sort by maintenanceDate DESC (latest on top)
      data.sort((a: any, b: any) => {
        return new Date(b.maintenanceDate).getTime() - new Date(a.maintenanceDate).getTime();
      });

      this.originalData = data as TyreMaintenance[];
      this.dataSource.data = data as TyreMaintenance[];
      this.applyFilters();

    });
  }
  async getAccessRoles() {
    try {
      console.log('Checking role auth for user id: ' + this.authService.userSubject.getValue()?.uid);
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre Maintenance'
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

  // getVendorMaster() {
  //   this.vendorMasterService.getFilteredVendorMaster().subscribe(data => {
  //     this.vendorMaster = data as VendorMaster[];
  //   });
  // }

  // getTyreEntries() {
  //   this.tyreEntryService.getFilteredTyreEntry().subscribe(data => {
  //     this.tyreEntry = data as TyreEntry[];
  //   });
  // }

  // getTyreSize() {
  //   this.tyreSizeService.getAllTyreSize().subscribe(data => {
  //     this.tyreSizeData = data as TyreSize[];
  //   });
  // }

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyre',
    header: 'Tyre',
    cell: (element: TyreMaintenance) => {
      const tyre: any = this.tyreEntry.find(
        (item: any) => item.id === element.tyre
      );
      return tyre ? tyre.tyreId : '';
    },
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'tyre',
    //   header: 'Tyre',
    //   cell: (element: TyreMaintenance) => {
    //     const tyre: any = this.tyreEntry.find(
    //       (item: any) => item.id === element.tyre
    //     );
    //     return tyre ? tyre.tyreId : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'refId',
      header: '#RefId',
      cell: (element: TyreMaintenance) => `${element.refId ?? ""}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyre',
      header: 'Tyre',
      cell: (element: TyreMaintenance) => `${element.tyre || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'supplier',
      header: 'Serice Provider',
      cell: (element: TyreMaintenance) => `${element.supplier || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'model',
    //   header: 'Model',
    //   cell: (element: TyreMaintenance) => `${element.model}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'size',
    //   header: 'Size',
    //   cell: (element: TyreMaintenance) => `${element.size}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'maintenanceDate',
      header: 'Maintenance date',
      cell: (element: TyreMaintenance) =>
        `${formatDate(element.maintenanceDate, 'dd/MM/yyyy', 'en-US')}` || '',
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'maintenanceType',
      header: 'Maintenance type',
      // cell: (element: TyreMaintenance) => { element.maintenanceType },
      cell: (element: TyreMaintenance) => `${element.maintenanceType || ''}`,
      // cell: (element: TyreMaintenance) => {
      //   const maintenanceType: any = this.maintenanceType.find(
      //     (item: any) => item.value === element.maintenanceType
      //   );
      //   return maintenanceType ? maintenanceType.viewValue : '';
      // },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'serviceProvider',
    //   header: 'Service provider',
    //   cell: (element: TyreMaintenance) => {
    //     const vendor: any = this.vendorMaster.find(
    //       (item: any) => item.id === element.serviceProvider
    //     );
    //     return vendor ? vendor.vendorName : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'maintenanceCost',
      header: 'Cost',
      cell: (element: TyreMaintenance) => `${element.maintenanceCost || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },

    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreMaintenance) => `${element.notes || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'treadDepth',
      header: 'Tread depth (mm)',
      cell: (element: TyreMaintenance) => `${element.treadDepth || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'inflationPressure',
      header: 'Inflation pressure (psi)',
      cell: (element: TyreMaintenance) => `${element.inflationPressure || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'beforeMaintenancePhoto',
      header: 'Before maintenance photo',
      // cell: (element: TyreMaintenance) => `${element.beforeMaintenancePhoto}`,
      cell: (element: TyreMaintenance) => `${element.before || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'afterMaintenancePhoto',
      header: 'After maintenance photo',
      cell: (element: TyreMaintenance) => `${element.after || ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    }
  ];

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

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
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      tyreEntry: this.tyreEntry,
      tyreSizeData: this.tyreSizeData,
      vendorMaster: this.vendorMaster,
      maintenanceType: this.maintenanceType
    };

    const dialogRef = this.dialog.open(TyreMaintenanceFormComponent, dialogConfig);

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
        this.tyreMaintenanceService.deleteTyreMaintenance(id, tyreId);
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
      tyreEntry: this.tyreEntry,
      tyreSizeData: this.tyreSizeData,
      vendorMaster: this.vendorMaster,
      maintenanceType: this.maintenanceType
    };

    // const dialogRef = this.dialog.open(TyreMaintenanceFormComponent, dialogConfig);
    const dialogRef = this.dialog.open(TyreMaintenanceFormComponent, dialogConfig);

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
      tyreEntry: this.tyreEntry,
      tyreSizeData: this.tyreSizeData,
      vendorMaster: this.vendorMaster,
      maintenanceType: this.maintenanceType
    };

    const dialogRef = this.dialog.open(TyreMaintenanceFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
  }

  convertTimestamp(tyreEntries: any): any {
    tyreEntries.forEach((element: any) => {
      if (element!['maintenanceDate']) {
        element!['maintenanceDate'] = element!['maintenanceDate'].toDate();
        element!['maintenanceDate'] = this.datePipe.transform(
          element!['maintenanceDate'],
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
  truncateTitle(title: string, maxLength: number = 20) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

}

// const ELEMENT_DATA: TyreMaintenance[] = [
//   {
//     id: '1a2b3c',
//     tyreId: '1',
//     maintenanceDate: new Date(),
//     maintenanceType: 'Repairs',
//     serviceProvider:'ABC',
//     cost: 200,
//     notes: 'N/A',
//     treadDepth: null,
//     inflationPressure: null,
//     beforeMaintenancePhoto: null,
//     afterMaintenancePhoto: null
//   },
//   {
//     id: '3c2b1a',
//     tyre: '2',
//     brand: '2',
//     model: 'test model 2',
//     size: 'test size 2',
//     maintenanceDate: new Date(),
//     maintenanceType: 'Repairs',
//     serviceProvider:'DEF',
//     cost: 300,
//     notes: 'N/A',
//     treadDepth: null,
//     inflationPressure: null,
//     beforeMaintenancePhoto: null,
//     afterMaintenancePhoto: null
//   },
// ];


