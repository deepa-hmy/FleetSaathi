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
import { TyreEntryFormComponent } from './tyre-entry-form/tyre-entry-form.component';
import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatTableDataSource } from '@angular/material/table';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { TyreEntryService } from './tyre-entry.service';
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
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { Timestamp } from '@angular/fire/firestore';
import { firstValueFrom, forkJoin } from 'rxjs';

(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-tyre-entry',
  templateUrl: './tyre-entry.component.html',
  styleUrls: ['./tyre-entry.component.scss'],
})

export class TyreEntryComponent implements OnInit {

  searchValue = '';
  accessRoles: RolesBasedAuthorization;

  //set table columns
  displayedColumns: string[] = [];
  activeFilters: { column: string; values: string[] }[] = [];
  filters: { [key: string]: string[] } = {};
  dataSource = new MatTableDataSource<TyreEntry>();
  //list of all columns
  allColumns: string[] = [
    'tyreId',
    'tyreImg',
    // 'brandId',
    'brand',
    // 'modelId',
    'model',
    // 'size',
    'tyreSize',
    // 'tyreLocation',
    'location',
    'purchaseDate',
    'supplier',
    'purchaseType',
    'cost',
    'purchaseMileage',
    'estimatedLife',
    'treadWarning',
    'treadDepth',
    'inflationPressure',
    'notes',
    'projectedLife',
    'warrantyPeriod',
    'warrantyKm',
    'status',
    'tyreStatus',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = [
    'tyreId',
    'tyreImg',
    // 'brandId',
    'brand',
    // 'modelId',
    'model',
    // 'size',
    'tyreSize',
    // 'tyreLocation',
    'location',
    'purchaseDate',
    'totalRunning',
    'status',
    'tyreStatus',
    'supplier',
    'purchaseType',
    'cost',
    'purchaseMileage',
    'estimatedLife',
    'treadWarning',
    'treadDepth',
    'inflationPressure',
    'notes',
    'projectedLife',
    'warrantyPeriod',
    'warrantyKm',
    'action',
  ];

  columnFilteringEnabled = false;
  originalData: TyreEntry[] = [];
  userLocationData: any = []

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  tyreSizeData: TyreSize[] = [];
  locationMaster: LocationMaster[] = [];
  vehicleMaster: VehicleMaster[] = [];
  vendorMaster: VendorMaster[] = [];
  tyreBrands: import("@angular/fire/firestore").DocumentData[];
  tyreModals: import("@angular/fire/firestore").DocumentData[];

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
    public createFormDialogRef: MatDialogRef<TyreEntryFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    private tyreEntryService: TyreEntryService,
    private tyreSizeService: TyreSizeService,
    private locationMasterService: LocationMasterService,
    private vehicleRegisterService: VehicleRegisterService,
    private backendService: BackendService,
    private vendorMasterService: VendorMasterService,
    private datePipe: DatePipe,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private validationService: ValidationService
  ) {
    this.getAccessRoles();
    this.getTyreSize();


  }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getVendorMaster();
    this.getVehicleMaster();
    this.initializeData()
  }

  initializeData() {
    const userId = this.authService.userSubject.getValue()?.uid;
    forkJoin({
      locationMaster: firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      vehicleMaster: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      tyreSizeData: firstValueFrom(this.tyreSizeService.getAllTyreSize("Active"))

    }).subscribe(
      (results) => {
        this.locationMaster = results.locationMaster as LocationMaster[];
        this.tyreBrands = results.tyreBrands;
        this.tyreModals = results.tyreModals
        this.vehicleMaster = results.vehicleMaster as VehicleMaster[]
        this.tyreSizeData = results.tyreSizeData as TyreSize[]

        console.log('All data initialized:', results);
        this.getDataSource();
      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  getDataSource() {
    this.tyreEntryService.getAllTyreEntry("both").subscribe(async (tyre: any) => {
      let itemArray = await tyre;
      console.log("tyre", tyre);


      itemArray.forEach((item: any) => {
        if (item['locationType'] === "warehouse") {
          const location = this.locationMaster.find((tyre: any) => tyre.id === item.tyreLocation);
          item['location'] = location ? location.locationName : null;
        } else {
          const vehicle = this.vehicleMaster.find((tyre: any) => tyre.id === item.tyreLocation);
          item['location'] = vehicle ? vehicle.numberPlate : null;
        }

        const brand = this.tyreBrands.find((brand: any) => brand.id === item.brandId)
        item['brand'] = brand ? brand['value'] : null;

        const model = this.tyreModals.find((brand: any) => brand.id === item.modelId)
        item['model'] = model ? model['value'] : null;

        const size = this.tyreSizeData.find((size: any) => size.id === item.size)
        item['tyreSize'] = size ? size['sizeCode'] : null;

        const vendor = this.vendorMaster.find((vendor: any) => vendor.id === item.supplier)
        item['vendorName'] = vendor ? vendor['vendorName'] : null;

      });

      this.originalData = tyre as TyreEntry[];
      this.dataSource.data = tyre as TyreEntry[];
      this.applyFilters();
    });
  }

  // async getAccessRoles() {
  //   try {

  //     console.log('Checking role auth for user id: ' +this.authService.userSubject.getValue()?.uid );
  //     const data: any =
  //       await this.rolesBasedAuthService.getRolesBasedAuthorization(
  //         this.authService.userSubject.getValue()?.uid as string,
  //         'tyre',
  //         ''
  //       );

  //       console.log('Access level: ' + data);
  //     const flattenedArray = data.reduce((acc: any, obj: any) => {
  //       const newObj: any = {};
  //       for (const key in obj) {
  //         newObj[key] = obj[key] === 'true';
  //       }
  //       return { ...acc, ...newObj };
  //     }, {});
  //     this.accessRoles = flattenedArray;
  //   } catch (error) {
  //     console.log('error while fetching data' + error);
  //   }
  // }

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Tyre',
          'Tyre entry',
        );
      this.accessRoles = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  getNameById(data: any, def: string) {

    // Map definition types to their corresponding arrays
    const mapping: { [key: string]: any[] } = {
      'brandId': this.tyreBrands,
      'modelId': this.tyreModals,
    };

    // Check if the definition type exists in the mapping
    if (mapping[def]) {
      // Find the object that matches the data
      const tyreData = mapping[def].find((value: any) =>
        value?.id === data
      );
      // || value?.value === data

      // Return the value if found
      return tyreData?.value;
    } else {
      // Return the data if no matching definition type is found
      return data;
    }
  }

  getTyreSize() {
    this.tyreSizeService.getAllTyreSize("Active").subscribe(data => {
      this.tyreSizeData = data as TyreSize[];
    });
  }

  getLocationMaster(vehicle: any): void {
    this.locationMasterService.getFilteredLocationMaster().subscribe({
      next: (data) => {
        if (!vehicle || !data) {
          console.warn("Vehicle or data is missing.");
          return;
        }
        let checkUserType = this.validationService.checkUserAccount();
        console.log("checkUserType", checkUserType);
        if (checkUserType) {
          console.log("locaitonMasterData", data);
          this.locationMaster = data as LocationMaster[];
        } else {
          this.filterLocationData(vehicle, data);
        }
      },
      error: (error) => {
        console.error("Error fetching location master data:", error);
      }
    });
  }

  private filterLocationData(vehicle: any, data: any): void {
    console.log("vehicle", vehicle);
    console.log("location", data);

    const filteredData = data.filter((item: any) => {
      return (
        vehicle.some((vehicleItem: any) =>
          item.id === vehicleItem.locationId ||
          this.userLocationData.includes(item.id)  // Check if id exists in userLocationData
        )
      );
    });

    console.log("Filtered Location Data:", filteredData);

    this.locationMaster = filteredData as LocationMaster[];
  }


  getBgColor(cellValue: string, value: string): string {
    if (value === 'status') {
      if (cellValue === 'Active') {
        return 'text-soft-success';
      } else if (cellValue === 'Inactive') {
        return 'text-soft-dark';
      }
      else if (cellValue === 'Delete' || cellValue === 'RetreadOut') {
        return 'text-soft-danger'
      }
      else {
        return 'text-soft-primary';
      }
    } else {
      if (cellValue === 'Garage') {
        return 'text-outline-primary';
      } else if (cellValue === 'Office') {
        return 'text-outline-success';
      } else {
        return 'text-outline-info';
      }
    }
  }

  getVehicleMaster() {
    this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe(vehicle => {
      if (vehicle?.length > 0) {
        this.vehicleMaster = vehicle as VehicleMaster[];
        console.log("this.vehicleMaster", this.vehicleMaster);

        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.tyreEntryService.getAllTyreEntry("both").subscribe(tyre => {
          if (vehicle && tyre) {
            console.log("vehicle", vehicle);
            console.log("tyre", tyre);

            let checkUserType = this.validationService.checkUserAccount();
            console.log("checkUserType", checkUserType);
            if (checkUserType) {
              // this.originalData = tyre as TyreEntry[];
              // this.dataSource.data = tyre as TyreEntry[];
            }
            else {
              let filterTyreData = tyre.filter((item: any) => {
                return vehicle.some((vehicleItem: any) => {
                  return (
                    item.tyreLocation === vehicleItem.id ||
                    item.tyreLocation === vehicleItem.locationId ||
                    this.userLocationData.includes(item.tyreLocation)

                  );
                });
              });

              console.log("filterTyreData", filterTyreData);
              this.originalData = filterTyreData as TyreEntry[];
              this.dataSource.data = filterTyreData as TyreEntry[];
            }
            this.convertTimestamp(this.dataSource.data);
            this.applyFilters();

          }
        });

        this.getLocationMaster(vehicle);
      }

    });
  }


  ngAfterViewInit() {
    console.log("this.dataSource.data", this.dataSource.data);

  }

  getVendorMaster() {
    this.vendorMasterService.getFilteredVendorMaster().subscribe(data => {
      this.vendorMaster = data as VendorMaster[];
    });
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

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'tyreId',
    header: 'Tyre id',
    cell: (element: any) => `${element.tyreId}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'tyreId',
      header: 'Tyre id',
      cell: (element: TyreEntry) => `${element.tyreId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreImg',
      header: 'Tyre image',
      cell: (element: TyreEntry) => `${element.tyreImg}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'brandId',
    //   header: 'Brand',
    //   cell: (element: TyreEntry) => `${element.brandId}`,
    //   // cell: (element: TyreEntry) => `${element.brand}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'brand',
      header: 'Brand',
      cell: (element: TyreEntry) => `${element.brand}`,
      // cell: (element: TyreEntry) => `${element.brand}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'modelId',
    //   header: 'Model',
    //   // cell: (element: TyreEntry) => `${element.modelId}`,
    //   cell: (element: TyreEntry) => `${element.model}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'model',
      header: 'Model',
      // cell: (element: TyreEntry) => `${element.modelId}`,
      cell: (element: TyreEntry) => `${element.model}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'size',
    //   header: 'Size',
    //   cell: (element: TyreEntry) => {
    //     const size = this.tyreSizeData.find(
    //       (item: any) => item.id === element.size
    //     );
    //     return size ? size.sizeCode : '';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'tyreSize',
      header: 'Size',
      cell: (element: TyreEntry) => `${element.tyreSize}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'totalRunning',
      header: 'Tyre Running',
      cell: (element: TyreEntry) => `${element?.totalRunning ?? 0}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: TyreEntry) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreStatus',
      header: 'Tyre Status',
      cell: (element: TyreEntry) => `${element.tyreStatus}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'tyreLocation',
    //   header: 'Tyre location',
    //   cell: (element: TyreEntry) => {
    //     let tyreLocation;
    //     if (element.locationType == 'warehouse') {
    //       tyreLocation = this.locationMaster.find(
    //         (item: any) => item.id === element.tyreLocation
    //       );
    //       return tyreLocation ? tyreLocation.locationName : '';
    //     } else {
    //       tyreLocation = this.vehicleMaster.find(
    //         (item: any) => item.id === element.tyreLocation
    //       );
    //       return tyreLocation ? tyreLocation.numberPlate : '';
    //     }

    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'tyreLocation',
    //   header: 'Tyre location',
    //   cell: (element: TyreEntry) => `${element.location}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'location',
      header: 'Tyre location',
      cell: (element: TyreEntry) => `${element.location}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'purchaseDate',
      header: 'Purchase date',
      // cell: (element: TyreEntry) => `${this.formatDate((element?.purchaseDate as Timestamp)?.toDate())}`,
      cell: (element: TyreEntry) => `${this.formatDate(element?.purchaseDate instanceof Timestamp ? element?.purchaseDate?.toDate() : element?.purchaseDate)}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'purchaseDate',
    //   header: 'Purchase date',
    //   cell: (element: TyreEntry) =>
    //     formatDate(
    //       element?.purchaseDate instanceof Timestamp
    //         ? element?.purchaseDate.toDate()
    //         : element?.purchaseDate,
    //       'dd/MM/yyyy',
    //       'en-US'
    //     ),
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },

    {
      columnDef: 'supplier',
      header: 'Supplier',
      cell: (element: TyreEntry) => `${element?.['vendorName']}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'purchaseType',
      header: 'Purchase type',
      cell: (element: TyreEntry) => `${element.purchaseType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'cost',
      header: 'Cost',
      cell: (element: TyreEntry) => `${element.cost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'purchaseMileage',
      header: 'Purchase mileage',
      cell: (element: TyreEntry) => `${element.purchaseMileage}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'estimatedLife',
      header: 'Estimated life',
      cell: (element: TyreEntry) => `${element.estimatedLife}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'treadWarning',
      header: 'Tread warning',
      cell: (element: TyreEntry) => `${element.treadWarning}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'treadDepth',
      header: 'Tread depth',
      cell: (element: TyreEntry) => `${element.treadDepth}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'inflationPressure',
      header: 'Inflation pressure',
      cell: (element: TyreEntry) => `${element.inflationPressure}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'notes',
      header: 'Notes',
      cell: (element: TyreEntry) => `${element.notes}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'projectedLife',
      header: 'Projected life',
      cell: (element: TyreEntry) => `${element.projectedLife}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },

    {
      columnDef: 'warrantyPeriod',
      header: 'Warranty period',
      cell: (element: TyreEntry) => `${element.warrantyPeriod}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'warrantyKm',
      header: 'Warranty km',
      cell: (element: TyreEntry) => `${element.warrantyKm}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];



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
      tyreSizeData: this.tyreSizeData,
      locationMaster: this.locationMaster,
      vendorMaster: this.vendorMaster,
      vehicleMaster: this.vehicleMaster,
      canDelete: this?.accessRoles?.canDelete,
    };

    const dialogRef = this.dialog.open(TyreEntryFormComponent, dialogConfig);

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
          if (typeof data[column] === 'string' && data[column].toLowerCase().includes(value.toLowerCase())) {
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

  deleteRecord(id: string, data: any) {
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
        // this.tyreEntryService.deleteTyreEntry(id, data.tyreId);
        this.tyreEntryService.deleteTyreEntryWithFlag(id, data);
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
      tyreSizeData: this.tyreSizeData,
      locationMaster: this.locationMaster,
      vendorMaster: this.vendorMaster,
      vehicleMaster: this.vehicleMaster,
    };

    const dialogRef = this.dialog.open(TyreEntryFormComponent, dialogConfig);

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

    const dialogRef = this.dialog.open(TyreEntryFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
  }

  convertTimestamp(tyreEntries: any): any {
    tyreEntries.forEach((element: any) => {
      if (element!['purchaseDate']) {
        element!['purchaseDate'] = element!['purchaseDate'] instanceof Timestamp ? element!['purchaseDate']?.toDate() : element!['purchaseDate'];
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


  // getTyreRunningHistory(data:any){
  //   console.log("data",data)
  //   return `Total Running DriveAxle: ${data.DriveAxleKMs} ' /n Total Running DeadAxle: ${data.DeadAxleKMs}`

  // }

}

// const ELEMENT_DATA: TyreEntry[] = [
//   {
//     id: '1a2b3c',
//     tyreId: '1',
//     tyreImg: null,
//     brandId: 1,
//     modelId: 'test model',
//     model: 'test model',
//     size: 'test size',
//     locationType: 'warehouse',
//     tyreLocation: 'ahmedabad',
//     purchaseDate: new Date(),
//     supplier: null,
//     purchaseType: null,
//     cost: null,
//     purchaseMileage: null,
//     estimatedLife: null,
//     treadWarning: null,
//     treadDepth: null,
//     inflationPressure: null,
//     notes: null,
//     projectedLife: 2,
//     warrantyPeriod: null,
//     warrantyKm: null,
//     receipt: null,
//     warrantyPhoto: null,
//     otherPhoto: null,
//     status: null,
//     tyreStatus: null,
//   },
//   {
//     id: 'a1b2c3',
//     tyreId: '2',
//     tyreImg: null,
//     brandId: 2,
//     modelId: 'test model 2',
//     model: 'test model 2',
//     size: 'test size 2',
//     locationType: 'warehouse',
//     tyreLocation: 'ahmedabad',
//     purchaseDate: new Date(),
//     supplier: null,
//     purchaseType: null,
//     cost: null,
//     purchaseMileage: null,
//     estimatedLife: null,
//     treadWarning: null,
//     treadDepth: null,
//     inflationPressure: null,
//     notes: null,
//     projectedLife: 2,
//     warrantyPeriod: null,
//     warrantyKm: null,
//     receipt: null,
//     warrantyPhoto: null,
//     otherPhoto: null,
//     status: null,
//     tyreStatus: null,
//   },
// ];
