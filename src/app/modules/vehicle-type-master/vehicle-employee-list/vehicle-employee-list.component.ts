import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { VehicleTypeMaster } from 'src/app/shared/interfaces/vehicle-type-master';
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import { VehicleTypeMasterFormComponent } from '../vehicle-type-master-form/vehicle-type-master-form.component';
import {
  NoopScrollStrategy,
  ScrollStrategy,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import { V } from '@fullcalendar/core/internal-common';
import { VehicleTypeMasterService } from '../vehicle-type-master.service';
import { doc } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatSort } from '@angular/material/sort';
import {
  CdkDragDrop,
  CdkDrag,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { FormControl } from '@angular/forms';
import { DOCUMENT } from '@angular/common';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';

import * as XLSX from 'xlsx';

import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { forkJoin, Observable, Subscription, take } from 'rxjs';
import { object } from '@angular/fire/database';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;
@Component({
  selector: 'app-vehicle-employee-list',
  templateUrl: './vehicle-employee-list.component.html',
  styleUrls: ['./vehicle-employee-list.component.scss']
})
export class VehicleEmployeeListComponent implements OnInit, AfterViewInit {
  scrollStrategy: ScrollStrategy;
  selectedIndex = 0;
  getAccessRole: any;
  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  vehicleCategorieData: any
  bodyType: any
  engineType: any
  emissionStandard: any
  transmissionType: any
  fuelType: any
  make: any
  model: any
  tyreSizes: any

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<VehicleTypeMasterFormComponent>,
    public vtmService: VehicleTypeMasterService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    this.vtmService.initialize()

  }

  openCreateFormDialog(
    enterAnimationDuration: string,
    exitAnimationDuration: string,
    Page: string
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
      Page: Page,
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      VehicleTypeMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.vtmService.initialize();
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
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
      canDelete: this.getAccessRole.canDelete
    };

    const dialogRef = this.dialog.open(
      VehicleTypeMasterFormComponent,
      dialogConfig,
    );
    dialogRef.afterClosed().subscribe(result => {
      this.vtmService.initialize();
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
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

  //list of all columns
  allColumns: string[] = [
    'category',
    // 'categoryId',
    // 'makeId',
    'make',
    // 'modelId',
    'model',
    'description',
    // 'bodyTypeId',
    'engineType',
    // 'engineTypeId',
    // 'fuelTypeId',
    'fuelType',
    'fuelCapacity',
    // 'transmissionTypeId',
    'transmissionType',
    'average',
    // 'emissionStandardId',
    'emissionStandard',
    'seatingCapacity',
    'loadingCapacity',
    // 'loading capacity unit',
    'length',
    // 'length unit',
    'width',
    // 'width unit',
    'height',
    // 'height unit',
    'axleConfiguration',
    'tyreSize',
    'spareCount',
    'action',
    'status'
  ];

  //set table columns
  defaultColumns: string[] = [
    // 'categoryId',
    'category',
    // 'makeId',
    'make',
    'model',
    // 'modelId',
    'description',
    // 'bodyTypeId',
    // 'engineTypeId',
    'engineType',
    'transmissionType',   
    'fuelType',           
    'axleConfiguration',  
    'driverAxle',         
    'tyreSize',  
    'status',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'category',
    header: 'Category',
    cell: (element: any) => `${element.category}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: VehicleTypeMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'categoryId',
    //   header: 'Category',
    //   cell: (element: VehicleTypeMaster) => `${element.categoryId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'category',
      header: 'Category',
      cell: (element: VehicleTypeMaster) => `${element?.category}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'makeId',
    //   header: 'Make',
    //   cell: (element: VehicleTypeMaster) => `${element.makeId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'make',
      header: 'Make',
      cell: (element: VehicleTypeMaster) => {
        return element.make || element.makeId
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'modelId',
    //   header: 'Model',
    //   cell: (element: VehicleTypeMaster) => `${element.modelId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'model',
      header: 'Model',
      cell: (element: VehicleTypeMaster) => `${element?.model}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'description',
      header: 'Description',
      cell: (element: VehicleTypeMaster) => `${element.description}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'bodyType',
    //   header: 'Body Type',
    //   cell: (element: VehicleTypeMaster) => `${element.bodyTypeId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'engineTypeId',
    //   header: 'Engine Type',
    //   cell: (element: VehicleTypeMaster) => `${element.engineTypeId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'engineType',
      header: 'Engine Type',
      cell: (element: VehicleTypeMaster) => `${element.engineType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'fuelTypeId',
    //   header: 'Fuel Type',
    //   cell: (element: VehicleTypeMaster) => `${element.fuelTypeId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'fuelType',
      header: 'Fuel Type',
      cell: (element: VehicleTypeMaster) => `${element.fuelType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'fuelCapacity',
      header: 'Fuel Capacity',
      cell: (element: VehicleTypeMaster) => `${element.fuelCapacity}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'transmissionTypeId',
    //   header: 'Transmission Type',
    //   cell: (element: VehicleTypeMaster) => `${element.transmissionTypeId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'transmissionType',
      header: 'Transmission Type',
      cell: (element: VehicleTypeMaster) => `${element.transmissionType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'average',
      header: 'Average',
      cell: (element: VehicleTypeMaster) => `${element.average}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'emissionStandardId',
    //   header: 'Emission Standard',
    //   cell: (element: VehicleTypeMaster) => `${element.emissionStandardId}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'emissionStandardId',
      header: 'Emission Standard',
      cell: (element: VehicleTypeMaster) => `${element.emissionStandard}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'seatingCapacity',
      header: 'Seating Capacity',
      cell: (element: VehicleTypeMaster) => `${element.seatingCapacity}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'loadingCapacity',
      header: 'Loading Capacity',
      cell: (element: VehicleTypeMaster) =>
        `${element.loadingCapacity} ${element.loadingCapacityUnit}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'length',
      header: 'Length',
      cell: (element: VehicleTypeMaster) =>
        `${element.length} ${element.lengthUnit}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'width',
      header: 'Width',
      cell: (element: VehicleTypeMaster) =>
        `${element.width} ${element.widthUnit}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'height',
      header: 'Height',
      cell: (element: VehicleTypeMaster) =>
        `${element.height} ${element.heightUnit}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'axleConfiguration',
      header: 'Axle Configuration',
      cell: (element: VehicleTypeMaster) => `${element.axleConfiguration}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'spareCount',
      header: 'Spare Count',
      cell: (element: VehicleTypeMaster) => `${element.spareCount}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'driverAxle',
      header: 'Driver Axle',
      cell: (element: VehicleTypeMaster) => `${element.driverAxle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreSize',
      header: 'Tyre Size',
      cell: (element: VehicleTypeMaster) => `${element.tyreSize}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //set table columns
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<VehicleTypeMaster>();

  // filters: { [column: string]: string } = {};
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';

  originalData: VehicleTypeMaster[] = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
    this.getAccessRoles()
    // this.initializeData()
    this.initializeData()
  }
  ngOnDestroy() {
  this.subscriptions.forEach(sub => sub.unsubscribe());
  this.originalData = [];
  this.dataSource.data = [];
}
  // initializeData() {
  //   this.vtmService.vehicleCategories$.subscribe((data: any) => {
  //     console.log("vehicleCategories", data);
  //     this.vehicleCategorieData = data;
  //   })
  //   this.vtmService.bodyTypes$.subscribe((data: any) => {
  //     console.log("bodyTypes", data);
  //     this.bodyType = data;
  //   })
  //   this.vtmService.engineTypes$.subscribe((data: any) => {
  //     console.log("engineTypes", data);
  //     this.engineType = data;
  //   })
  //   this.vtmService.emissionStandards$.subscribe((data: any) => {
  //     console.log("emissionStandards", data);
  //     this.emissionStandard = data;
  //   })
  //   this.vtmService.transmissionTypes$.subscribe((data: any) => {
  //     console.log("transmissionTypes", data);
  //     this.transmissionType = data;
  //   })
  //   this.vtmService.fuelTypes$.subscribe((data: any) => {
  //     console.log("fuelTypes", data);
  //     this.fuelType = data;
  //   })
  //   this.vtmService.vehicleMakes$.subscribe((data: any) => {
  //     console.log("vehicleMakes", data);
  //     this.make = data;
  //   })
  //   this.vtmService.vehicleModels$.subscribe((data: any) => {
  //     console.log("vehicleModels", data);
  //     this.model = data;
  //   })

  //   this.getDataSource()
  // }
  subscriptions: Subscription[] = [];

  initializeData() {
    this.subscriptions.push(
      this.vtmService.vehicleCategories$.subscribe((data: any) => {
        this.vehicleCategorieData = data;
        this.getDataSource(); 
      })
    );
    this.subscriptions.push(
      this.vtmService.bodyTypes$.subscribe(data => this.bodyType = data)
    );

    this.subscriptions.push(
      this.vtmService.engineTypes$.subscribe(data => this.engineType = data)
    );

    this.subscriptions.push(
      this.vtmService.emissionStandards$.subscribe(data => this.emissionStandard = data)
    );

    this.subscriptions.push(
      this.vtmService.transmissionTypes$.subscribe(data => this.transmissionType = data)
    );

    this.subscriptions.push(
      this.vtmService.fuelTypes$.subscribe(data => this.fuelType = data)
    );

    this.subscriptions.push(
      this.vtmService.vehicleMakes$.subscribe(data => this.make = data)
    );

    this.subscriptions.push(
      this.vtmService.vehicleModels$.subscribe(data => this.model = data)
    );

    this.subscriptions.push(
  this.vtmService.tyreSizes$.subscribe(data => this.tyreSizes = data)
);

  }


  //   {
  //     "fuelCapacity": 123,
  //     "emissionStandardId": "9sqoYw2jgK0hsh439LB5",
  //     "status": "Active",
  //     "width": 12,
  //     "height": 12,
  //     "widthUnit": null,
  //     "driverAxle": [
  //         "A1"
  //     ],
  //     "lengthUnit": null,
  //     "bodyTypeId": null,
  //     "average": 123,
  //     "loadingCapacityUnit": "Quintal",
  //     "isSampleMode": "Off",
  //     "length": 12,
  //     "categoryId": "LUegGZRmOsB4DzEoxniz",
  //     "transmissionTypeId": "qOeeszqNGLRpcVhhcWGV",
  //     "makeId": "4IDyuLkgTtoo8LEDjulU",
  //     "seatingCapacity": 12,
  //     "fuelCapacityUnit": null,
  //     "spareCount": 123,
  //     "avgUnit": null,
  //     "heightUnit": "inch",
  //     "axleConfiguration": "2x6",
  //     "fuelTypeId": "nULNsP9BR9wtmxAFjweT",
  //     "description": "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s",
  //     "engineTypeId": "7uZo65FYHYbaj1CK8ysz",
  //     "modelId": "dXoUkP8ni7dDbIyZseNz",
  //     "loadingCapacity": 12,
  //     "id": "3md3cFg7lOHIofeisD1M"
  // }

  // getDataSource() {
  //   this.vtmService.getAllVehicleTypeMaster("both").subscribe((data: any) => {
  //     const itemArray = data

  //     itemArray.forEach((item: any) => {
  //       const makeData = this.make.find((make: any) => make.id === item.makeId);
  //       item['make'] = makeData ? makeData.value : null;

  //       const modelData = this.model.find((model: any) => model.id === item.modelId);
  //       item['model'] = modelData ? modelData.value : null;

  //       const fuelType = this.fuelType.find((make: any) => make.id === item.fuelTypeId);
  //       item['fuelType'] = fuelType ? fuelType.value : null;

  //       const transmissionType = this.transmissionType.find((model: any) => model.id === item.transmissionTypeId);
  //       item['transmissionType'] = transmissionType ? transmissionType.value : null;

  //       const emissionStandard = this.emissionStandard.find((make: any) => make.id === item.emissionStandardId);
  //       item['emissionStandard'] = emissionStandard ? emissionStandard.value : null;

  //       const engineType = this.engineType.find((model: any) => model.id === item.engineTypeId);
  //       item['engineType'] = engineType ? engineType.value : null;

  //       const bodyType = this.bodyType.find((make: any) => make.id === item.bodyTypeId);
  //       item['bodyType'] = bodyType ? bodyType.value : null;

  //       const category = this.vehicleCategorieData.find((model: any) => model.id === item.categoryId);
  //       item['category'] = category ? category.value : null;

  //     });




  //     console.log("getAllVehicleTypeMaster", data)
  //     this.originalData = data as VehicleTypeMaster[];
  //     this.dataSource.data = data as VehicleTypeMaster[];
  //     this.applyFilters();
  //   });
  // }

  getDataSource() {
    this.vtmService.getAllVehicleTypeMaster("both").subscribe((data: any) => {
      const itemArray = data;

      // Convert lists to Maps for faster lookup
      const makeMap = new Map(this.make.map((m: any) => [m.id, m.value]));
      const modelMap = new Map(this.model.map((m: any) => [m.id, m.value]));
      const fuelTypeMap = new Map(this.fuelType.map((m: any) => [m.id, m.value]));
      const transmissionTypeMap = new Map(this.transmissionType.map((m: any) => [m.id, m.value]));
      const emissionStandardMap = new Map(this.emissionStandard.map((m: any) => [m.id, m.value]));
      const engineTypeMap = new Map(this.engineType.map((m: any) => [m.id, m.value]));
      const bodyTypeMap = new Map(this.bodyType.map((m: any) => [m.id, m.value]));
      const categoryMap = new Map(this.vehicleCategorieData.map((m: any) => [m.id, m.value]));
      const tyreSizeMap = new Map(this.tyreSizes.map((t: any) => [t.id, t.sizeCode]));
      // Map over items and assign values
      itemArray.forEach((item: any) => {
        item.make = makeMap.get(item.makeId) ?? null;
        item.model = modelMap.get(item.modelId) ?? null;
        item.fuelType = fuelTypeMap.get(item.fuelTypeId) ?? null;
        item.transmissionType = transmissionTypeMap.get(item.transmissionTypeId) ?? null;
        item.emissionStandard = emissionStandardMap.get(item.emissionStandardId) ?? null;
        item.engineType = engineTypeMap.get(item.engineTypeId) ?? null;
        item.bodyType = bodyTypeMap.get(item.bodyTypeId) ?? null;
        item.category = categoryMap.get(item.categoryId) ?? null;
        item.tyreSize = (item.tyreSize || []).map((id: string) => tyreSizeMap.get(id)).filter(Boolean).join(', ');
      });

      const data2 = data.sort((a: any, b: any) => a?.category?.localeCompare(b?.category))

      console.log("getAllVehicleTypeMaster", data);
      this.originalData = data2 as VehicleTypeMaster[];
      this.dataSource.data = data2 as VehicleTypeMaster[];
      this.applyFilters();
    });
  }


  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Masters',
          'Vehicle Type Master'
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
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

  // getNameById(data: any, def: any) {
  //   console.log("data",data);
  //   console.log("def",def);

  //   if (def == 'category') {
  //     let vehData = this.vehicleCategorieData.find((value: any) => value?.id ? value?.id === data : value?.value === data)
  //     // console.log("vehData",vehData.value);
  //     return vehData?.value;
  //   }
  //   else if(def == 'bodyType')
  //   {
  //     let vehData = this.bodyType.find((value: any) => value?.id === data)
  //     // console.log("vehData",vehData.value);
  //     return vehData?.value;
  //   }
  //   else if(def == 'engineType')
  //   {
  //     let vehData = this.engineType.find((value: any) => value?.id === data)
  //     // console.log("vehData",vehData.value);
  //     return vehData?.value;
  //   }
  //   else if(def == 'emissionStandard')
  //   {
  //     let vehData = this.emissionStandard.find((value: any) => value?.id === data)
  //     // console.log("vehData",vehData?.value);
  //     return vehData?.value;
  //   }
  //   else if(def == 'transmissionType')
  //   {
  //     let vehData = this.transmissionType.find((value: any) => value?.id === data)
  //     // console.log("vehData",vehData?.value);
  //     return vehData?.value;
  //   }
  //   else if(def == 'fuelType')
  //   {
  //     let vehData = this.fuelType.find((value: any) => value?.id === data)
  //     // console.log("vehData",vehData?.value);
  //     return vehData?.value;
  //   }
  //   else{
  //     return data;
  //   }

  //   //  else if (def == 'bodyType') {
  //   //        this.vtmService.getCollectionByKeyVal('bodyTypes', data).then(async(data:any)=>{
  //   //         console.log("data.category",data);
  //   //        return data.value;
  //   //       })
  //   //     }

  //   //  else if (def == 'emissionStandard') {
  //   //        this.vtmService.getCollectionByKeyVal('emissionStandards', data).then(async(data:any)=>{
  //   //         return data.value;
  //   //       })
  //   //     }

  //   //  else if (def == 'engineType') {
  //   //        this.vtmService.getCollectionByKeyVal('engineTypes', data).then(async(data:any)=>{
  //   //         return data.value;
  //   //       })
  //   //     }

  //   //  else if (def == 'transmissionType') {
  //   //        this.vtmService.getCollectionByKeyVal('transmissionTypes', data).then(async(data:any)=>{
  //   //         return data.value;
  //   //       })
  //   //     }
  // }


  getNameById(data: any, def: string) {

    // console.log("return data",data,def);
    // Map definition types to their corresponding arrays
    const mapping: { [key: string]: any[] } = {
      'categoryId': this.vehicleCategorieData,
      'bodyTypeId': this.bodyType,
      'engineTypeId': this.engineType,
      'emissionStandardId': this.emissionStandard,
      'transmissionTypeId': this.transmissionType,
      'fuelTypeId': this.fuelType,
      'makeId': this.make,
      'modelId': this.model,
    };


    // Check if the definition type exists in the mapping
    if (mapping[def]) {
      // Find the object that matches the data
      const vehData = mapping[def].find((value: any) =>
        value?.id === data
      );
      return vehData?.value;
    }
    else {
      // Return the data if no matching definition type is found
      if (def !== 'status') {
        return data;
      }
    }
  }

  truncateTitle(title: string, maxLength: number = 19) {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
    // return titleValue
  }

  getBgColor(cellValue: string): string {
    if (cellValue === 'Active') {
      return 'text-soft-success';
    } else if (cellValue === 'Inactive') {
      return 'text-soft-danger';
    } else {
      return 'text-soft-primary';
    }
  }



  isId(value: any): boolean {
    return value && (
      value.hasOwnProperty('bodyType') ||
      value.hasOwnProperty('category') ||
      value.hasOwnProperty('emissionStandard') ||
      value.hasOwnProperty('engineType')
    );
  }


  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

  }



  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    console.log("event", (event.target as HTMLInputElement).value);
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
      console.log("filtera column", this.filters);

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

  // applyFilter(event: Event, column: string) {
  //   const value = (event.target as HTMLInputElement).value;
  //   console.log('value', value);
  //   if (value) {
  //     this.filters[column] = value;
  //   } else {
  //     delete this.filters[column];
  //   }

  //   this.applyFilters();
  // }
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

  // removeFilter(filter: { column: string; value: string }) {
  //   delete this.filters[filter.column];
  //   this.applyFilters();

  //   const inputElement = document.getElementById(
  //     `filterInput_${filter.column}`
  //   ) as HTMLInputElement;
  //   if (inputElement) {
  //     inputElement.value = '';
  //   }
  // }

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
    // const activeFilters = Object.entries(this.filters).reduce(
    //   (acc, [column, values]) => {
    //     if (values.length > 0) {
    //       values.forEach(value => acc.push({ column, value }));
    //     }
    //     return acc;
    //   },
    //   [] as { column: string; value: string }[]
    // );

    // this.activeFilters = activeFilters;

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
          if (data[column]?.toLowerCase().includes(value.toLowerCase())) {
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
    // this.vtmService.testQuery();
    // this.vtmService.createFilterQuery(this.filters);

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  // applyFilters() {
  //   const activeFilters = Object.entries(this.filters).map(
  //     ([column, value]) => ({ column, value })
  //   );
  //   this.activeFilters = activeFilters;

  //   console.log('activeFilters', activeFilters);

  //   if (activeFilters.length === 0) {
  //     this.dataSource.filter = '';
  //     this.dataSource.data = this.originalData;
  //     this.applySearch();
  //     return;
  //   }

  //   this.dataSource.filterPredicate = (data: any, filter: string) => {
  //     const transformedFilter = filter.trim().toLowerCase();
  //     return activeFilters.every(({ column, value }) =>
  //       data[column].toString().toLowerCase().includes(value.toLowerCase())
  //     );
  //   };

  //   this.dataSource.filter = JSON.stringify(activeFilters);

  //   console.log('Filters:', this.filters);

  //   this.dataSource.filter = JSON.stringify(this.filters);

  //   const searchValue = this.searchValue.trim().toLowerCase();

  //   if (!searchValue || searchValue === '') {
  //     this.applySearch();
  //   }
  // }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
  }

  selectColumn($event: MouseEvent, col: string) {
    console.log("event", $event);
    console.log("col", col);
    // prevent menu from closing
    $event.stopPropagation();
    $event.preventDefault();
    // toggle selected state on clicked column
    const index = this.displayedColumns.indexOf(col);
    console.log("index", index);
    if (index > -1) {
      // only splice array when item is found
      this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
      console.log("this.displayedColumns if", this.displayedColumns);
    } else {
      this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
      console.log("this.displayedColumns else", this.displayedColumns);
      // this.displayedColumns.push(col);
    }
  }

  deleteRecord(id: string, data: any) {
    //show confirmation dialog
    console.log("id", id);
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
        this.vtmService.deleteVehicalTypeMasterWithFlag(id, data);
        // this.getDataSource()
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
    };

    const dialogRef = this.dialog.open(
      VehicleTypeMasterFormComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      this.vtmService.initialize();
      console.log(`VehicleTypeMasterForm Dialog result: ${result}`);
    });
  }

  exportAsExcel() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'VehicleTypeMaster.xlsx');
  }

  exportAsPDF() {
    console.log(this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    // XLSX.writeFile(wb, 'VehicleMaster.xlsx');

    const json = XLSX.utils.sheet_to_json(ws);
    console.log('json', json);

    const docDefinition = {
      content: [
        { text: 'Vehicle Type Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };

    pdfMake.createPdf(docDefinition).download('Vehicle Type Master' + '.pdf');
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    // data.forEach(function (row: { [x: string]: { toString: () => any } }) {
    //   // reg obj doesn't have forEach
    //   const dataRow: any[] = [];

    //   cols.forEach(function (column: string | number) {
    //     dataRow.push(row[column].toString());
    //   });

    //   body.push(dataRow);
    // });

    data.forEach(function (row) {
      const dataRow: any[] = [];

      cols.forEach(function (column) {
        // Check if row[column] exists and is not undefined
        if (row[column] !== undefined && row[column] !== null) {
          dataRow.push(row[column].toString());
        } else {
          dataRow.push(''); // Or handle appropriately for your use case
        }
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

  red = true;
  blue = true;
  green = true;
  orange = true;
  white = true;
  black = true;
  yellow = true;
  purple = true;
  brown = true;
  pink = true;
  maroon = true;
  violet = true;

  onTabSelectionChange(event: MatTabChangeEvent): void {
    this.selectedIndex = event.index;
  }

  ngDestroy() {
    console.log("ngDEstroy Invoked");

    this.originalData = [];
    this.dataSource.data = [];
  }

}



// const ELEMENT_DATA: VehicleTypeMaster[] = [
//   {
//     category: 'Sedan',
//     make: 'Toyota',
//     model: 'Camry',
//     description: 'Mid-size family car',
//     bodyType: 'Sedan',
//     engineType: 'Inline-4',
//     fuelType: 'Petrol',
//     fuelCapacity: 60,
//     transmissionType: 'Automatic',
//     average: 12.5,
//     emissionStandard: 'Euro 6',
//     seatingCapacity: 5,
//     loadingCapacity: null,
//     loadingCapacityUnit: 'kg',
//     length: 4860,
//     lengthUnit: 'mm',
//     width: 1840,
//     widthUnit: 'mm',
//     height: 1445,
//     heightUnit: 'mm',
//     axleConfiguration: '2WD',
//     spareCount: 1,
//   },
//   {
//     category: 'SUV',
//     make: 'Ford',
//     model: 'Explorer',
//     description: 'Full-size SUV',
//     bodyType: 'SUV',
//     engineType: 'V6',
//     fuelType: 'Petrol',
//     fuelCapacity: 70,
//     transmissionType: 'Automatic',
//     average: 10.8,
//     emissionStandard: 'Euro 6',
//     seatingCapacity: 7,
//     loadingCapacity: 2500,
//     loadingCapacityUnit: 'kg',
//     length: 5015,
//     lengthUnit: 'mm',
//     width: 2004,
//     widthUnit: 'mm',
//     height: 1782,
//     heightUnit: 'mm',
//     axleConfiguration: '4WD',
//     spareCount: 1,
//   },
//   {
//     category: 'Hatchback',
//     make: 'Volkswagen',
//     model: 'Golf',
//     description: 'Compact car',
//     bodyType: 'Hatchback',
//     engineType: 'Inline-4',
//     fuelType: 'Petrol',
//     fuelCapacity: 50,
//     transmissionType: 'Manual',
//     average: 15.2,
//     emissionStandard: 'Euro 5',
//     seatingCapacity: 5,
//     loadingCapacity: null,
//     loadingCapacityUnit: 'kg',
//     length: 4255,
//     lengthUnit: 'mm',
//     width: 1799,
//     widthUnit: 'mm',
//     height: 1452,
//     heightUnit: 'mm',
//     axleConfiguration: '2WD',
//     spareCount: 1,
//   },
// ];