import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreRotation } from 'src/app/shared/interfaces/tyre/tyre-rotation';
import { TyreRotationFormComponent } from './tyre-rotation-form/tyre-rotation-form.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { TyreRotationService } from './tyre-rotation.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';

@Component({
  selector: 'app-tyre-rotation',
  templateUrl: './tyre-rotation.component.html',
  styleUrls: ['./tyre-rotation.component.scss']
})
export class TyreRotationComponent {

  searchValue = '';
  accessRoles: RolesBasedAuthorization;
  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreRotation>(ELEMENT_DATA);
  //list of all columns
  allColumns: string[] = [
    'vehicleName',
    'currentMileage',
    // 'axleConfigBeforeRotation',
    'rotationDate',
    // 'axleConfigAfterRotation',
    'rotationDetails',
    'technician',
    'labourCost',
    'notes',
  ];

  //set table columns
  defaultColumns: string[] = [
    'vehicleName',
    'currentMileage',
    // 'axleConfigBeforeRotation',
    'rotationDate',
    // 'axleConfigAfterRotation',
    'rotationDetails',
    'technician',
    'labourCost',
    'notes',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'vehicle',
    header: 'Vehicle',
    cell: (element: TyreRotation) => {
      const vehicle = this.vehicleMaster.find(
        (item: any) => item.id === element.vehicle
      );
      return vehicle ? vehicle.numberPlate : '';
    },
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'vehicle',
    //   header: 'Vehicle',
    //   cell: (element: TyreRotation) => {
    //     const vehicle = this.vehicleMaster.find(
    //       (item: any) => item.id === element.vehicle
    //     );
    //     return vehicle ? vehicle.numberPlate : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'vehicleName',
      header: 'Vehicle',
      cell: (element: TyreRotation) => `${element.vehicleName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'currentMileage',
      header: 'Current Mileage',
      cell: (element: TyreRotation) => `${element.currentMileage}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'axleConfigBeforeRotation',
    //   header: 'Axle Config Before Rotation',
    //   cell: (element: TyreRotation) => {
    //     return !!element?.axleConfigBeforeRotation ? element?.axleConfigBeforeRotation![0]?.axle : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'rotationDate',
      header: 'Rotation Date',
      cell: (element: TyreRotation) => `${formatDate(element.rotationDate, 'dd/MM/yyyy', 'en-US')}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'axleConfigAfterRotation',
    //   header: 'Axle Config After Rotation',
    //   cell: (element: TyreRotation) => {
    //     return !!element?.axleConfigAfterRotation ? element?.axleConfigAfterRotation![0]?.axle : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'rotationDetails',
      header: 'Rotation Details',
      cell: (element: TyreRotation) => {
        let postTreadPosition: string = '';
        element?.rotationDetails.forEach(e => {
          postTreadPosition = !!e.postTreadPosition ? e.postTreadPosition : '-';
        });
        return !!postTreadPosition ? postTreadPosition : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'technician',
      header: 'Technician',
      cell: (element: TyreRotation) => `${element.technician}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'labourCost',
      header: 'Labour cost',
      cell: (element: TyreRotation) => `${element.labourCost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreRotation) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreRotation[] = [];
  vehicleMaster: VehicleMaster[] = [];
  tyreEntry: any;

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreRotationFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreRotationService: TyreRotationService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private vehicleService: VehicleRegisterService,
    private datePipe: DatePipe,
    private authService: AuthService,
    private tyreEntryService: TyreEntryService
  ) {
    this.getTyreEntries();
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    // this.getVehicleMaster();
    this.getAccessRoles();
    this.initializeData();

  }

  initializeData() {
    // forkJoin({
    //   CategoryData: firstValueFrom(this.vehicleService.getVehicleCategories()),
    // }).subscribe(
    //   (results) => {
    //     this.vehicleCategorieData = results.vehicleCategories;
    //     this.vehicleMake = results.vehicleMakes;
    //     this.vehicleModel = results.vehicleModels;
    //     this.vehicleTypeMasterData = results.vehicleTypeMaster;

    //     console.log('All data initialized:', results);
    //     this.getAllVehicleMasterOfLoggedIn();

    //   },
    //   (error) => {
    //     console.error('Error initializing data:', error);
    //   }
    // );

    this.vehicleService.getAllVehicleMaster().subscribe(data => {
      this.vehicleMaster = data as VehicleMaster[];
      this.getAllTyreRotation()
    });

    // this.vendorMasterService
    //   .getServiceCenterVendorMaster('fuel')
    //   .then((data: any) => {
    //     this.vendorData = data;

    //     this.getAllInspectionMaster()
    //   });

    // });
  }

  getAllTyreRotation() {
    this.tyreRotationService.getAllTyreRotation("both").subscribe(data => {
      const itemArray = data

      itemArray.forEach((item: any) => {
        const vehicle = this.vehicleMaster.find((x: any) => x.id === item.vehicle);
        item['vehicleName'] = vehicle ? vehicle.numberPlate : null
      })

      // this.originalData = data as TyreRotation[];
      // this.dataSource.data = data as TyreRotation[];
      // this.convertTimestamp(this.dataSource.data);
      // this.applyFilters();
      //=====
      // convert timestamp first
      this.convertTimestamp(data);

      // sort by rotationDate DESC (latest on top)
      data.sort((a: any, b: any) => {
        return new Date(b.rotationDate).getTime() - new Date(a.rotationDate).getTime();
      });

      this.originalData = data as TyreRotation[];
      this.dataSource.data = data as TyreRotation[];
      this.applyFilters();

    });
  }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Tyre',
          ''
        );
      const flattenedArray = data.reduce((acc: any, obj: any) => {
        const newObj: any = {};
        for (const key in obj) {
          newObj[key] = obj[key] === true;
        }
        return { ...acc, ...newObj };
      }, {});
      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    // this.tyreRotationService.getAllTyreRotation("both").subscribe(data => {
    //   this.originalData = data as TyreRotation[];
    //   this.dataSource.data = data as TyreRotation[];
    //   this.convertTimestamp(this.dataSource.data);
    //   this.applyFilters();
    // });
  }

  convertTimestamp(tyreRotationScheduler: any): any {
    tyreRotationScheduler.forEach((element: any) => {
      if (element!['rotationDate']) {
        element!['rotationDate'] = element!['rotationDate'].toDate();
        element!['rotationDate'] = this.datePipe.transform(
          element!['rotationDate'],
          'yyyy-MM-dd'
        );
      }
    });
  }

  truncateTitle(title: string, maxLength: number = 25) {
    // console.log("title", title);
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }

  // getVehicleMaster() {
  //   this.vehicleService.getAllVehicleMaster().subscribe(data => {
  //     this.vehicleMaster = data as VehicleMaster[];
  //   });
  // }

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
      vehicleMaster: this.vehicleMaster,
      gridData: this.originalData,
      tyreEntry: this.tyreEntry
    };

    const dialogRef = this.dialog.open(TyreRotationFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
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

  deleteRecord(id: string, vehicleId: string, element: any) {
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
        let numberPlate: any;
        numberPlate = this.vehicleMaster.find(res => res.id === vehicleId)?.numberPlate;
        // this.tyreRotationService.deleteTyreRotation(id, numberPlate);
        this.tyreRotationService.deleteTyreRotationWithFlag(id, numberPlate, element);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly type master form dialog
    //if mobile then open router link instead of dialog

    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '90vw';
    dialogConfig.height = '100vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = '250ms';
    dialogConfig.exitAnimationDuration = '250ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'view',
      id: docId,
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry
    };

    const dialogRef = this.dialog.open(TyreRotationFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreRotationForm Dialog result: ${result}`);
    });
  }

  openEditFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    docId: string,
    element: any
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
      gridData: this.originalData,
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry,
      doc: element
    };

    const dialogRef = this.dialog.open(TyreRotationFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreSizeForm Dialog result: ${result}`);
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


  getTyreEntries() {
    this.tyreEntryService.getAllTyreEntry().subscribe(data => {
      this.tyreEntry = data as TyreEntry[];
    });
  }
}

const ELEMENT_DATA: TyreRotation[] = [
  // {
  //   id: 'ABC',
  //   vehicle: 'MH 0C 123',
  //   currentMileage: '20',
  //   axleConfigBeforeRotation: [{
  //     id: '123',
  //     vehicleNo: '1234',
  //     tyreSN: '123',
  //     axle: 'A1',
  //     treadPosition: 'L1',
  //     location:'',
  //     status: 'mount',
  //   }],
  //   rotationDate: new Date(),
  //   axleConfigAfterRotation: [{
  //     id: '123',
  //     vehicleNo: '1234',
  //     tyreSN: '123',
  //     axle: 'A1',
  //     treadPosition: 'L1',
  //     location: '',
  //     status: 'mount',
  //   }],
  //   rotationDetails: [{
  //     tyreSN: '123',
  //     prevTreadPosition: 'A1 - L1',
  //     postTreadPosition: 'A1 - L1',
  //   }],
  //   technician: 'no tech',
  //   labourCost: 20,
  //   notes: 'N/A'
  // },
];
