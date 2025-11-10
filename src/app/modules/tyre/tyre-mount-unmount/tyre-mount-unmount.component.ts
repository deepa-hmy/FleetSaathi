import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { ScrollStrategyOptions } from '@angular/cdk/overlay';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatTableDataSource } from '@angular/material/table';
import { TyreMountUnmountService } from './tyre-mount-unmount.service';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { TyreMountUnmountFormComponent } from './tyre-mount-unmount-form/tyre-mount-unmount-form.component';
import {
  TyreMountUnmount,
  vehicleAxleConfiguration,
} from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { LocationMasterService } from '../../location-master/location-master.service';
import { LocationMaster } from 'src/app/shared/interfaces/location-master';
import { VehicleTypeMasterService } from '../../vehicle-type-master/vehicle-type-master.service';
import { TyreEntryService } from '../tyre-entry/tyre-entry.service';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { VehicleRegisterService } from '../../vehicle-register/vehicle-register.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { TyreSizeService } from '../tyre-size/tyre-size.service';
import { Timestamp } from '@angular/fire/firestore';
import { PetroCard } from 'src/app/shared/interfaces/petro-card';
import { firstValueFrom } from 'rxjs';
import { ValidationService } from 'src/app/shared/services/validation.service';

@Component({
  selector: 'app-tyre-mount-unmount',
  templateUrl: './tyre-mount-unmount.component.html',
  styleUrls: ['./tyre-mount-unmount.component.scss'],
})
export class TyreMountUnmountComponent {
  setSpares(configHistory: vehicleAxleConfiguration[]) {
    throw new Error('Method not implemented.');
  }
  searchValue = '';

  accessRoles: RolesBasedAuthorization;

  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreMountUnmount>(ELEMENT_DATA);

  //list of all columns
  allColumns: string[] = [
    'vehicle',
    'tyreStatus',
    'mileage',
    'axleConfiguration',
    'mountDate',
    'tyre',
    'treadPosition',
    'technician',
    'labourCost',
    'notes',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = [
    'vehicle',
    'tyreStatus',
    'mileage',
    'axleConfiguration',
    'mountDate',
    'tyre',
    'treadPosition',
    'technician',
    'labourCost',
    'notes',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'axleConfiguration',
    header: 'Axle configuration',
    cell: (element: any) => `${element.axleConfiguration}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'vehicle',
    //   header: 'Vehicle',
    //   cell: (element: TyreMountUnmount) => {
    //     const vehicle = this.vehicleMaster.find(
    //       (item: any) => item.id === element.vehicleId
    //     );
    //     return vehicle ? vehicle.numberPlate : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'vehicle',
      header: 'Vehicle',
      cell: (element: TyreMountUnmount) => `${element.vehicle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreStatus',
      header: 'Tyre Status',
      cell: (element: TyreMountUnmount) => `${element.tyreStatus}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'mileage',
      header: 'Odometer',
      cell: (element: any) => `${element?.odometerReading ?? 0}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'axleConfiguration',
      header: 'Axle configuration',
      cell: (element: TyreMountUnmount) => {
        return !!element?.axleConfiguration ? element?.axleConfiguration![0]?.axle : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'mountDate',
    //   header: 'Mount/Unmount date',
    //   cell: (element: TyreMountUnmount) => {
    //     return `${formatDate(element.mountUnmountDate, 'dd/MM/yyyy', 'en-US')}`;
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'mountDate',
      header: 'Mount/Unmount date',
      cell: (element: TyreMountUnmount) => {
        const date: any = element.mountUnmountDate;
        if (date && date instanceof Timestamp) {
          return this.formatDate(date.toDate());
        } else return `${formatDate(element.mountUnmountDate, 'dd/MM/yyyy', 'en-US')}`;;
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyre',
      header: 'Tyre',
      cell: (element: TyreMountUnmount) => `${element.tyre}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyre',
    //   header: 'Tyre',
    //   cell: (element: TyreMountUnmount) => {
    //     const vehicle = this.tyreEntry.find(
    //       (item: any) => item.id === element.tyreId
    //     );
    //     return vehicle ? vehicle.tyreId : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'treadPosition',
      header: 'Tread position',
      cell: (element: TyreMountUnmount) => `${element.treadPosition}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'technician',
      header: 'Technician',
      cell: (element: TyreMountUnmount) => `${element.technician}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'labourCost',
      header: 'Labour cost',
      cell: (element: TyreMountUnmount) => `${element.labourCost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreMountUnmount) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: TyreMountUnmount[] = [];
  latestTyreActions: { [key: string]: any } = {};
  axleConfigurationData: any;
  latestUnmountTyre: { [key: string]: any } = {};

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  vehicleMaster: VehicleMaster[] = [];
  tyreEntry: TyreEntry[] = [];
  locationMaster: LocationMaster[] = [];
  vehicleTypeMaster: any;
  tyreSizeDataList: any;

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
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

  capitalizeFirstLetter(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  getBadgeColor(cellValue: string) {
    // Define different colors for each option
    switch (cellValue) {
      case 'mount':
        return 'text-soft-info';
      case 'unmount':
        return 'text-soft-warning';
      default:
        return 'text-soft-primary';
    }
  }


  getBadgeColors(value: string): string[] {
    const parts = value.split(',');
    return parts.map(part => part.trim());
  }


  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<TyreMountUnmountFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    private vehicleService: VehicleRegisterService,
    private tyreEntryService: TyreEntryService,
    private tyreMountUnmountService: TyreMountUnmountService,
    private locationMasterService: LocationMasterService,
    private datePipe: DatePipe,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private validationService: ValidationService,
    public vtmService: VehicleTypeMasterService,
    private tyreSizeService: TyreSizeService
  ) {
  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    // this.getVehicleMaster();
    // this.getTyreEntries();
    this.getLocationMaster();
    this.getAccessRoles();
    this.axleConfigData();
    this.getVehicleTypeMaster();
    this.getAllTyreSizeData();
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
      this.tyreEntryService.getAllTyreEntry().subscribe(data => {
        this.tyreEntry = data as TyreEntry[];
        this.getAllTyreMountUnmount()
      });
    });

    // this.vendorMasterService
    //   .getServiceCenterVendorMaster('fuel')
    //   .then((data: any) => {
    //     this.vendorData = data;

    //     this.getAllInspectionMaster()
    //   });

    // });
  }

  getAllTyreMountUnmount() {
    this.tyreMountUnmountService.getAllTyreMountUnmount("both").subscribe(data => {
      let itemArray = data?.sort((a:any,b:any)=>b?.mountUnmountDate - a?.mountUnmountDate)

      itemArray.forEach((item: any) => {
        const vehicle = this.vehicleMaster.find((x: any) => x.id === item.vehicleId);
        item['vehicle'] = vehicle ? vehicle.numberPlate : null
      })

      itemArray.forEach((item: any) => {
        const tyre = this.tyreEntry.find((x: any) => x.id === item.tyreId);
        item['tyre'] = tyre ? tyre.tyreId : null
      })

      this.originalData = data as TyreMountUnmount[];
      this.dataSource.data = data as TyreMountUnmount[];
      this.convertTimestamp(this.dataSource.data);
      this.applyFilters();
    });
  }

  ///get Tyre Size
  async getAllTyreSizeData() {
    await this.tyreSizeService.getAllTyreSize('').subscribe((data: any) => {
      this.tyreSizeDataList = data as TyreSize[];
    });
  }

  async axleConfigData() {
    await this.tyreMountUnmountService.getAllVehicleAxleConfiguartion().subscribe(data => {
      this.axleConfigurationData = data;
      this.checkLatestStatusForTyre();
    })
  }


  async getVehicleTypeMaster() {
    await this.vtmService.getAllVehicleTypeMaster().subscribe(data => {
      this.vehicleTypeMaster = data;
    });
  }

  async getAccessRoles() {
    try {
      // console.log('Checking role auth for user id:', this.authService.userSubject.getValue()?.uid);
      const data: any = await this.rolesBasedAuthService.getRolesBasedAuthorization(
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

      // console.log("flattenedArray",flattenedArray);


      this.accessRoles = flattenedArray;
    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

  convertTimestamp(tyreEntries: any): any {
    tyreEntries.forEach((element: any) => {
      //if(element.tyreStatus == 'mount') {
      if (element!['mountUnmountDate'] && element!['mountUnmountDate'] instanceof Timestamp) {
        element!['mountUnmountDate'] = element!['mountUnmountDate']?.toDate();
        element!['mountUnmountDate'] = this.datePipe.transform(
          element!['mountUnmountDate'],
          'yyyy-MM-dd'
        );
      }
      // } else if(element.tyreStatus == 'unmount') {
      //   if (element!['unmountDate']) {
      //     element!['unmountDate'] = element!['unmountDate'].toDate();
      //     element!['unmountDate'] = this.datePipe.transform(
      //       element!['unmountDate'],
      //       'yyyy-MM-dd'
      //     );
      //   }   
      // }
    });
  }

  // getVehicleMaster() {

  // }

  // getTyreEntries() {
  //   // this.tyreMountService.getAllTyreMountUnmount().subscribe(data => {
  //   //   this.TyreMountUnmount = data as TyreMountUnmount[];
  //   // });
  //   // this.tyreEntryService.getFilteredTyreEntry().subscribe(data => {
  //   //   this.tyreEntry = data as TyreEntry[];
  //   // });


  // }

  getLocationMaster() {
    this.tyreMountUnmountService.getFilteredTyreLocation().subscribe(data => {
      this.locationMaster = data as LocationMaster[];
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
      tyreEntry: this.tyreEntry,
      locationMaster: this.locationMaster,
      vehicleTypeMaster: this.vehicleTypeMaster,
      axleConfigurationData: this.axleConfigurationData,
      tyreSizeData: this.tyreSizeDataList
    };

    const dialogRef = this.dialog.open(
      TyreMountUnmountFormComponent,
      dialogConfig
    );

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
          if (data[column]) {

            if (data[column]?.toLowerCase().includes(value.toLowerCase())) {
              found = true;
              break;
            }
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

  // deleteRecord(id: string, vehicleId: string) {
  //   //show confirmation dialog
  //   const enterAnimationDuration = '225ms';
  //   const exitAnimationDuration = '225ms';
  //   const consfirmDialogRef = this.dialog.open(ConfirmationDialogComponent, {
  //     width: '350px',
  //     enterAnimationDuration,
  //     exitAnimationDuration,
  //     data: {
  //       title: 'Are you sure?',
  //       message: 'Do you want to delete the record?',
  //       confirmButtonText: 'Yes',
  //       cancelButtonText: 'No',
  //     },
  //   });
  //   consfirmDialogRef.afterClosed().subscribe(result => {
  //     console.log(`Dialog result: ${result}`);
  //     if (result) {
  //       let numberPlate: any;
  //       numberPlate = this.vehicleMaster.find(res => res.id === vehicleId)?.numberPlate;
  //       this.tyreMountUnmountService.deleteTyreMountUnmount(id, numberPlate);
  //     }
  //   });
  // }

  async deleteRecord(id: string, element: any) {
    //show confirmation dialog
    let isOdometerMatch = await firstValueFrom(this.validationService.checkLastOdometerMatch(element?.odometerReading, element.vehicleId));
    console.log("isOdometerMatch", isOdometerMatch);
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
    consfirmDialogRef.afterClosed().subscribe(async (result) => {
      console.log(`Dialog result: ${result}`);
      // if (result) {
      //   let numberPlate: any;
      //   numberPlate = this.vehicleMaster.find(res => res.id === element.vehicleId)?.numberPlate;
      //   // this.tyreMountUnmountService.deleteTyreMountUnmount(id, numberPlate);
      //   this.tyreMountUnmountService.deleteTyreMountUnmountWithFlag(id, element, numberPlate);
      // }

      let numberPlate: any;
      numberPlate = this.vehicleMaster.find(res => res.id === element.vehicleId)?.numberPlate;

      if (result) {
        const activityObj = {
          module: 'maintenance',
          page: 'maintenanceServiceEntry',
          action: 'update',
          title: 'odometer reading',
        };
        if (await isOdometerMatch) {
          await this.tyreMountUnmountService.deleteTyreMountUnmountWithFlag(id, element, numberPlate, isOdometerMatch);
          await this.validationService.deleteAndRecalculate(element.vehicleId, activityObj);

          // await this.updateMaintenanceSchedule(data); old  funciton not use
        }
        else {
          console.log("else deleteVehicleIssueEntry")
          await this.tyreMountUnmountService.deleteTyreMountUnmountWithFlag(id, element, numberPlate, isOdometerMatch);
          // await this.updateMaintenanceSchedule(data);old  funciton not use
        }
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
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry,
      locationMaster: this.locationMaster,
      vehicleTypeMaster: this.vehicleTypeMaster,
      axleConfigurationData: this.axleConfigurationData,
      tyreSizeData: this.tyreSizeDataList
    };

    const dialogRef = this.dialog.open(
      TyreMountUnmountFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreMountForm Dialog result: ${result}`);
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
      vehicleMaster: this.vehicleMaster,
      tyreEntry: this.tyreEntry,
      locationMaster: this.locationMaster,
      vehicleTypeMaster: this.vehicleTypeMaster,
      axleConfigurationData: this.axleConfigurationData,
      tyreSizeData: this.tyreSizeDataList
    };

    const dialogRef = this.dialog.open(
      TyreMountUnmountFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`TyreMountForm Dialog result: ${result}`);
    });
  }


  exportAsExcel() {
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'Tyre Mount Unmount.xlsx');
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
        { text: 'Tyre Mount Unmount', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };
    pdfMake.createPdf(docDefinition).download('Tyre Mount Unmount' + '.pdf');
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

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    // this.tyreMountUnmountService.getAllTyreMountUnmount().subscribe(data => {
    //   this.originalData = data as TyreMountUnmount[];
    //   this.dataSource.data = data as TyreMountUnmount[];
    //   this.convertTimestamp(this.dataSource.data);
    //   this.applyFilters();
    // });
  }



  checkLatestStatusForTyre() {
    // const latestTyreActions: { [key: string]: any } = {};
    // Iterate through the axleConfig and find the latest action for each tyre
    this.axleConfigurationData.forEach((entry: any) => {
      const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
      const existingAction = this.latestTyreActions[entry.tyreId];

      // If there's no action for the tyreId, or the current action is more recent
      if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
        this.latestTyreActions[entry.tyreId] = entry;// Store the most recent action
      }
    });
  }

  chekFirstDocumentOfVehicle(vehicleId: string, mountUnmountDate: any): boolean {
    if (!this.originalData || this.originalData.length === 0) {
      return false;
    }
    // console.log('originalData',this.originalData);

    const filterVehicleData = this.originalData
      .filter((x: any) => x.vehicleId === vehicleId)
      .sort((a: any, b: any) => new Date(b.mountUnmountDate).getTime() - new Date(a.mountUnmountDate).getTime());

    // console.log('filterVehicleData',filterVehicleData);
    return filterVehicleData.length > 0 && new Date(filterVehicleData[0].mountUnmountDate).getTime() === new Date(mountUnmountDate).getTime();
  }

  // Utility function to create a timestamp from seconds and nanoseconds
  createTimestamp(seconds: number, nanoseconds: number): number {
    return seconds * 1000 + nanoseconds / 1000000;  // Convert to milliseconds
  }

  fetchLatestAxle(axleConfig: vehicleAxleConfiguration[]): vehicleAxleConfiguration[] {
    if (axleConfig) {
      axleConfig.sort((a: any, b: any) => {
        const timeA = a?.currentTime?.seconds * 1e9 + a?.currentTime?.nanoseconds;
        const timeB = b?.currentTime?.seconds * 1e9 + b?.currentTime?.nanoseconds;
        return timeA - timeB;
      });
      return axleConfig;
    }
    return [];
  }


  checkIfDeleteable(element: any): boolean {
    let isDelete: boolean = true;
    const DeleteArray: any = [true];
    const axleConfiguration = element.axleConfiguration;
    if (!element.axleConfiguration) {
      DeleteArray.push(false);
    }
    else {

      // Loop through axle configuration data
      for (let data of axleConfiguration) {
        const latestTyreStatus = this.latestTyreActions[data.tyreId];
        // If there's no latest tyre status, continue checking the next data
        if (!latestTyreStatus) {
          continue;
        }
        // Check for 'mount' status
        if (data.status === 'mount') {
          // if(latestTyreStatus.vehicleId === data.vehicleId &&
          //   latestTyreStatus.axle === data.axle &&
          //   latestTyreStatus.treadPosition === data.treadPosition &&
          //   latestTyreStatus.status === data.status){              
          DeleteArray.push(latestTyreStatus.vehicleId === data.vehicleId &&
            latestTyreStatus.axle === data.axle &&
            latestTyreStatus.treadPosition === data.treadPosition &&
            latestTyreStatus.status === data.status);
          // }


        }

        // Check for 'unmount' status
        else if (data.status === 'unmount') {
          // Find the tyre in stock
          const tyreInStock = this.tyreEntry.find(tyre => tyre.id === data.tyreId);


          // console.log(tyreInStock);

          // Fetch the latest axle data and filter by tyreId
          const filteredAxleData = this.fetchLatestAxle(this.axleConfigurationData.filter((tyre: any) => tyre.axle === data.axle && tyre.treadPosition === data.treadPosition && tyre.vehicleId && data.vehicleId));
          //  console.log(filteredAxleData);
          //  const filteredAxleData = axleData.filter(tyre =>

          //  );

          // console.log(filteredAxleData);

          filteredAxleData.forEach((entry: any) => {
            const timestamp = this.createTimestamp(entry.currentTime.seconds, entry.currentTime.nanoseconds);
            const existingAction = this.latestUnmountTyre[entry.axle && entry.treadPosition];

            // If there's no action for the tyreId, or the current action is more recent
            if (!existingAction || timestamp > this.createTimestamp(existingAction.currentTime.seconds, existingAction.currentTime.nanoseconds)) {
              this.latestUnmountTyre[entry.axle && entry.treadPosition] = entry;// Store the most recent action
            }
          });
          // console.log( this.latestUnmountTyre[`${data.axle}-${data.treadPosition}`])
          const positionData = this.latestUnmountTyre[data.axle && data.treadPosition];
          //  console.log(positionData);


          // Check if tyre is in warehouse and latest status isn't 'mount'
          // if (tyreInStock?.locationType === 'warehouse' &&  positionData['status'] !== 'mount') {
          DeleteArray.push(tyreInStock?.locationType === 'warehouse' && positionData['status'] !== 'mount');
          // }            
        }
      }
    }

    // If we exit the loop without returning true, the element is deletable
    if (DeleteArray.includes(false)) {
      isDelete = false;
    }
    //  console.log(isDelete)     
    return isDelete;
  }

  truncateTitle(title: string, maxLength: number = 25) {
    // console.log("title", title);
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
  }




}

const ELEMENT_DATA: TyreMountUnmount[] = [
  // {
  //   id: 'a1b2c3',
  //   vehicle: 'Honda',
  //   tyreStatus: 'mount',
  //   mileage: 20,
  //   axleConfiguration: [{
  //     id:'1ab',
  //     vehicleId: '1234',
  //     tyreId: '123',
  //     axle: 'A1',
  //     treadPosition: 'L1',
  //     status: 'mount',
  //     locationId:''
  //   }],
  //   mountUnmountDate: new Date(),
  //   tyre: 'New 1',
  //   treadPosition: '1',
  //   technician: 'any',
  //   labourCost: 20,
  //   notes: ' N/A',
  // },
];
