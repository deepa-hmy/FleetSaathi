//Common Imports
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
import {
  MatDialog,
  MatDialogConfig,
  MatDialogRef,
} from '@angular/material/dialog';
import {
  NoopScrollStrategy,
  ScrollStrategy,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import { V } from '@fullcalendar/core/internal-common';
import { Timestamp, doc } from '@angular/fire/firestore';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatSort } from '@angular/material/sort';
import {
  CdkDragDrop,
  CdkDrag,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { FormControl } from '@angular/forms';
import { DOCUMENT, Time } from '@angular/common';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';

// Module Imports
import { VehicleFormComponent } from './vehicle-form/vehicle-form.component';
import { VehicleRegisterService } from './vehicle-register.service';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';

import * as XLSX from 'xlsx';

import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { firstValueFrom, forkJoin, take } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';
import { LocationMasterService } from '../location-master/location-master.service';
import { CommonComponent } from 'src/app/shared/components/common/common.component';
import { TyreAxleConfigurationComponent } from '../tyre/tyre-mount-unmount/tyre-axle-configuration/tyre-axle-configuration.component';
import { vehicleAxleConfiguration } from 'src/app/shared/interfaces/tyre/tyre-mount-unmount';
import { TyreMountUnmountService } from '../tyre/tyre-mount-unmount/tyre-mount-unmount.service';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-vehicle-register',
  templateUrl: './vehicle-register.component.html',
  styleUrls: ['./vehicle-register.component.scss'],
})
export class VehicleRegisterComponent implements OnInit, AfterViewInit {
  scrollStrategy: ScrollStrategy;
  vehicleLimit: any;
  vehicleCategorieData: any;
  getAccessRole: any;
  axleConfig: vehicleAxleConfiguration[];
  vehicleInfo: any[];
  draggedItem: vehicleAxleConfiguration[];
  selectedVehicleData: any = [];
  allVehicles: any[] = [];   // original data
  selectedOwnershipType: 'OWNED' | 'ATTACHED' = 'OWNED';
  tabState: any;

  //=
  onTabChange(event: any) {

    // SAVE old tab state
    this.saveCurrentTabState();

    // SWITCH tab
    this.selectedOwnershipType =
      event.index === 0 ? 'OWNED' : 'ATTACHED';

    // RESTORE new tab state
    const state = this.tabState[this.selectedOwnershipType];
    if (!state) return;
    this.filters = { ...state.filters };

    this.activeFilters = [...state.activeFilters];

    this.searchValue = state.searchValue;

    this.displayedColumns = [...state.displayedColumns];

    this.columnFilteringEnabled =
      state.columnFilteringEnabled;   // ✅ IMPORTANT FIX


    // APPLY datasource
    this.applyOwnershipTabFilter();
    if (this.searchValue) {
      this.applySearch();
    }
    setTimeout(() => {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    })
  }


  createEmptyTabState() {

    return {

      filters: {},

      activeFilters: [],

      searchValue: '',

      displayedColumns: [...this.defaultColumns],
      columnFilteringEnabled: false
    };

  }

  saveCurrentTabState() {

    this.tabState[this.selectedOwnershipType] = {
      filters: { ...this.filters },
      activeFilters: [...this.activeFilters],
      searchValue: this.searchValue,
      displayedColumns: [...this.displayedColumns],
      columnFilteringEnabled: this.columnFilteringEnabled
    };

  }




  //=
  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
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
    dialogConfig.height = '85vh';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.maxHeight = '85vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'create',
      ownershipType: this.selectedOwnershipType === 'OWNED' ? 'OWNED' : 'ATTACHED',
      canDelete: this.getAccessRole.canDelete,
      vehicleModel: this.vehicleModel,
      locations: this.locations,
      vehicleMake: this.vehicleMake,
    };
    // if (parseFloat(this.vehicleLimit.toString()) > (this?.activeVehicleList?.length)) {
    const dialogRef = this.dialog.open(
      VehicleFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleMasterForm Dialog result: ${result}`);
    });
    // }
    // else {
    //   this.toasterService.showToasterWithAction('Active vehicle count Should not exceed vehicle limit in accounts that is ' + parseFloat(this.vehicleLimit.toString()), 'Ok');
    // }
  }

  getNameById(data: any) {
    // console.log("data", data);
    return data.vehicleImg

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
    dialogConfig.height = '85vh';
    dialogConfig.maxWidth = '85vw';
    dialogConfig.maxHeight = '90vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      id: docId,
      canDelete: this.getAccessRole.canDelete,
      vehicleModel: this.vehicleModel,
      locations: this.locations,
      vehicleMake: this.vehicleMake,
    };

    const dialogRef = this.dialog.open(VehicleFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleMasterForm Dialog result: ${result}`);
    });
  }

  //Bult Import Model //
  openImportModel(pageName: string, enterAnimationDuration: string, exitAnimationDuration: string,): void {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '90vw';
    dialogConfig.height = '95vh';
    dialogConfig.maxHeight = '100vh';
    dialogConfig.enterAnimationDuration = enterAnimationDuration;
    dialogConfig.exitAnimationDuration = exitAnimationDuration;
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      pageName,
      template: "VehicleMaster"
    };
    const dialogRef = this.dialog.open(
      BulkImportComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Bulk Import Dialog result: ${result}`);
    });

  }

  //list of all columns based on VehicleMaster interface
  allColumns: string[] = [
    'numberPlate',
    'makeListId',
    // 'description',
    'modelListId',
    'yearOfManufacture',
    'VehicleMaster',
    'make',
    'model',
    'vehicleCategory',
    'color',
    'engineNum',
    'chasisNum',
    'fastTagNum',
    'status',
    'vehicleImg',
    'registrationNum',
    'registrationDate',
    'registrationEndDate',
    'rtoAuth',
    'distAtAcquisition',
    'ownershiptType',
    'ownerName',
    'ownerContactNum',
    'ownerAddr',
    'insuranceProvider',
    'policyNum',
    'policyStartDate',
    'policyEndDate',
    'policyPremium',
    'insuranceAgent',
    'insuranceAgentNum',
    'financeProvider',
    'financeStartDate',
    'financeEndDate',
    'purchaseCost',
    'financeCost',
    'downPayment',
    'interestRate',
    'installmentsCount',
    'installmentsAmt',
    'location',
    'installmentsDate',
    'reminderSendTo',
    'action',
  ];

  //set table columns
  defaultColumns: string[] = [
    // 'vehicleImg',

    'numberPlate',
    // 'makeListId',
    // 'modelListId',
    'make',
    'model',
    // 'description',
    'yearOfManufacture',
    // 'VehicleMaster',
    'location',
    'VehicleCategory',
    'vehicleStatus',
    'status',
    'action',
  ];

  // set table columns
  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'vehicleImg',
      header: 'Vehicle Image',
      cell: (element: VehicleMaster) => `${element.vehicleImg}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: VehicleMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'vehicleStatus',
      header: 'Vehicle Status',
      cell: (element: VehicleMaster) => `${element.vehicleStatus}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'odometerReading',
      header: 'Odometer Reading',
      cell: (element: VehicleMaster) => `${element.odometerReading}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'description',
    //   header: 'description',
    //   cell: (element: VehicleMaster) => `${element.description}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'numberPlate',
      header: 'Licence No.',
      cell: (element: VehicleMaster) => `${element.numberPlate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'make',
      header: 'Make',
      // cell: (element: VehicleMaster) => `${element.makeListId}`,
      cell: (element: VehicleMaster) => `${element.make}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'model',
      header: 'Model',
      // cell: (element: VehicleMaster) => `${element.modelListId}`,
      cell: (element: VehicleMaster) => `${element.model}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'yearOfManufacture',
      header: 'Year',
      cell: (element: VehicleMaster) => `${element.yearOfManufacture}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'VehicleMaster',
    //   header: 'Vehicle Type',
    //   // cell: (element: VehicleMaster) => `${element.vehicleTypeMaster}`,
    //   cell: (element: VehicleMaster) => {
    //     const vehicleTypeMaster = this.vehicleTypeMasterData?.find(
    //       (item: any) => item?.id === element?.vehicleTypeMaster
    //     );
    //     return vehicleTypeMaster ? vehicleTypeMaster?.categoryId : "";
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'VehicleCategory',
      header: 'Type',
      cell: (element: VehicleMaster) => `${element.VehicleCategory}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'color',
      header: 'Color',
      //cell: (element: VehicleMaster) => `${element.color}`,
      cell: (element: VehicleMaster) => `${element.color === null ? "" : element.color}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'engineNum',
      header: 'Engine Number',
      cell: (element: VehicleMaster) => `${element.engineNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'chasisNum',
      header: 'Chasis Number',
      cell: (element: VehicleMaster) => `${element.chasisNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'fastTagNum',
      header: 'Fast Tag Number',
      cell: (element: VehicleMaster) => `${element.fastTagNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'registrationNum',
      header: 'Registration Number',
      cell: (element: VehicleMaster) => `${element.registrationNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'registrationDate',
      header: 'Registration Date',
      cell: (element: VehicleMaster) => `${element.registrationDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'registrationDate',
    //   header: 'Registration Date',
    //   cell: (element: VehicleMaster) =>element?.registrationDate ?  `${this.formatDate((element?.registrationDate as Timestamp).toDate())}` : 
    //       '', // Return empty string or any fallback value if registrationDate is null or undefined
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'registrationEndDate',
      header: 'Registration End Date',
      cell: (element: VehicleMaster) => `${element.registrationEndDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'registrationEndDate',
    //   header: 'Registration End Date',
    //   cell: (element: VehicleMaster) =>element?.registrationEndDate ?
    //     `${this.formatDate(
    //       (element?.registrationEndDate as Timestamp).toDate()
    //     )}`: '',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'rtoAuth',
      header: 'RTO Authority',
      cell: (element: VehicleMaster) => `${element.rtoAuth}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'distAtAcquisition',
      header: 'Distance at Acquisition',
      // cell: (element: VehicleMaster) => `${element.distAtAcquistion}`,
      cell: (element: VehicleMaster) => `${element.distAtAcquisition}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ownershiptType',
      header: 'Ownership Type',
      cell: (element: VehicleMaster) => `${element.ownershipType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ownerName',
      header: 'Owner Name',
      cell: (element: VehicleMaster) => `${element.ownerName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ownerContactNum',
      header: 'Owner Contact Number',
      cell: (element: VehicleMaster) => `${element.ownerContactNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ownerAddr',
      header: 'Owner Address',
      cell: (element: VehicleMaster) => `${element.ownerAddr}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'insuranceProvider',
      header: 'Insurance Provider',
      cell: (element: VehicleMaster) => `${element.insuranceProvider}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'insurancePolicyNum',
      header: 'Insurance Policy Number',
      cell: (element: VehicleMaster) => `${element.policyNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'policyStartDate',
      header: 'Policy Start Date',
      cell: (element: VehicleMaster) => `${element.policyStartDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'policyStartDate',
    //   header: 'Policy Start Date',
    //   cell: (element: VehicleMaster) => element.policyStartDate ?
    //     `${this.formatDate((element.policyStartDate as Timestamp).toDate())}`:'',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'policyEndDate',
      header: 'Policy End Date',
      cell: (element: VehicleMaster) => `${element.policyEndDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'policyEndDate',
    //   header: 'Policy End Date',
    //   cell: (element: VehicleMaster) =>element.policyEndDate ?
    //     `${this.formatDate((element.policyEndDate as Timestamp).toDate())}`:'',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'policyPremium',
      header: 'Policy Premium',
      cell: (element: VehicleMaster) => `${element.policyPremium}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'insuranceAgent',
      header: 'Insurance Agent',
      cell: (element: VehicleMaster) => `${element.insuranceAgent}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'insuranceAgentNum',
      header: 'Insurance Agent Contact Number',
      cell: (element: VehicleMaster) => `${element.insuranceAgentNum}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'financeProvider',
      header: 'Finance Provider',
      cell: (element: VehicleMaster) => `${element.financeProvider}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'financeStartDate',
      header: 'Finance Start Date',
      cell: (element: VehicleMaster) => `${element.financeStartDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'financeStartDate',
    //   header: 'Finance Start Date',
    //   cell: (element: VehicleMaster) =>element.financeStartDate ?
    //     `${this.formatDate((element.financeStartDate as Timestamp).toDate())}`:'',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'financeEndDate',
      header: 'Finance End Date',
      cell: (element: VehicleMaster) => `${element.financeEndDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'financeEndDate',
    //   header: 'Finance End Date',
    //   cell: (element: VehicleMaster) =>element.financeEndDate ?
    //     `${this.formatDate((element.financeEndDate as Timestamp).toDate())}`: '',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'purchaseCost',
      header: 'Purchase Cost',
      cell: (element: VehicleMaster) => `${element.purchaseCost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'financeCost',
      header: 'Finance Cost',
      cell: (element: VehicleMaster) => `${element.financeCost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'downPayment',
      header: 'Down Payment',
      cell: (element: VehicleMaster) => `${element.downPayment}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'interestRate',
      header: 'Interest Rate',
      cell: (element: VehicleMaster) => `${element.interestRate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'installmentCount',
      header: 'Installment Count',
      cell: (element: VehicleMaster) => `${element.installmentCount}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'installmentAmount',
      header: 'Installment Amount',
      cell: (element: VehicleMaster) => `${element.installmentAmt}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'installmentDate',
      header: 'Installment Date',
      cell: (element: VehicleMaster) => `${element.installmentDate}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'location',
      header: 'Location',
      cell: (element: VehicleMaster) => `${element.location}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'installmentDate',
    //   header: 'Installment Date',
    //   cell: (element: VehicleMaster) =>element.installmentDate ? 
    //     `${this.formatDate((element.installmentDate as Timestamp).toDate())}`:'',
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
  ];

  //set table columns
  displayedColumns: string[] = [];

  // dataSource = new MatTableDataSource<VehicleMaster>();
  //=
  ownedDataSource = new MatTableDataSource<VehicleMaster>();
  externalDataSource = new MatTableDataSource<VehicleMaster>();

  get dataSource(): MatTableDataSource<VehicleMaster> {
    return this.selectedOwnershipType === 'OWNED'
      ? this.ownedDataSource
      : this.externalDataSource;
  }
  //=

  // filters: { [column: string]: string } = {};
  filters: { [key: string]: string[] } = {};
  filteredData = [];
  activeFilters: { column: string; values: string[] }[] = [];
  columnFilteringEnabled = false;
  searchValue = '';

  originalData: VehicleMaster[] = [];
  vehicleTypeMasterData: any;
  accounts: any;
  activeVehicleList: any;
  vehicleMake: any;
  vehicleModel: any;
  locations: any;

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;

  constructor(
    public dialog: MatDialog,
    private readonly scrollStrategyOptions: ScrollStrategyOptions,
    public createFormDialogRef: MatDialogRef<VehicleFormComponent>,
    public vehicleService: VehicleRegisterService,
    private backendService: BackendService,
    public vtmService: VehicleTypeMasterService,
    public toasterService: ToasterService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private authService: AuthService,
    private locationMasterService: LocationMasterService,
    private tyreMountUnmountservice: TyreMountUnmountService,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.scrollStrategy = this.scrollStrategyOptions.noop();
    // this.vehicleService.getVehicleCategories().subscribe(async (data: any) => {
    //   console.log("vehicleCategories", data);
    //   this.vehicleCategorieData = await data;
    // })

    // this.vehicleService.vehicleMakes().subscribe(async (data: any) => {
    //   this.vehicleMake = await data;
    //   console.log("vehicleMake", this.vehicleMake)
    // })

    // this.vehicleService.vehicleModels().subscribe(async (data) => {
    //   this.vehicleModel = await data;
    //   console.log("vehicleModel", this.vehicleModel)
    // })

    // this.vtmService.getAllVehicleTypeMaster().subscribe(async item => {
    //   console.log("getAllVehicleTypeMaster veh register", item);
    //   this.vehicleTypeMasterData = await item;
    // })

    this.getAccessRoles()
  }

  ngOnInit() {
    this.displayedColumns = [...this.defaultColumns]
    this.tabState = {

      OWNED: this.createEmptyTabState(),

      ATTACHED: this.createEmptyTabState()

    };
    this.initializeData();
    this.displayedColumns = this.defaultColumns.slice();
    this.vehicleService?.getAccounts()?.subscribe(data => {
      console.log("accounts", data);
      this.accounts = data;
      this.vehicleLimit = this.accounts.map((doc: any) => doc['vehicleLimit']);

    });

    this.vehicleService?.getAllVehicleMaster()?.subscribe(data => {
      const activeVehicle = data.filter(x => {
        return x['status'] === 'Active';
      });
      this.activeVehicleList = activeVehicle;
      console.log('activevehicle', this.activeVehicleList)

    });
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    })

    // this.vehicleService.getAllVehicleMaster().subscribe(data => {
    // this.vehicleService?.getAllVehicleMasterOfLoggedInUser().pipe(take(1))?.subscribe(data => {
    //   console.log("Vehicle Master", data);

    // });
    // setTimeout(() => this.getAllVehicleMasterOfLoggedIn(), 500);

    // this.backendService.getAllVehicleMasterOfLoggedInUser().subscribe((data: any) => {
    //   console.log("Vehicle Master", data);
    //   this.originalData = data as any[];
    //   this.dataSource.data = data as any[];
    //   this.applyFilters();
    // });

    // this.vtmService.getAllVehicleTypeMaster().subscribe(item => {
    //   console.log("getAllVehicleTypeMaster veh register", item);
    //   this.vehicleTypeMasterData = item;
    // })
  }


  getAllVehicleMasterOfLoggedIn() {
    // console.log("vehicleTypeMasterData", this.vehicleTypeMasterData);
    if (this.vehicleCategorieData && this.vehicleMake && this.vehicleModel && this.vehicleTypeMasterData) {
      this.backendService.getAllVehicleMasterOfLoggedInUser("both").subscribe(async data => {
        let itemArray = await data;

        itemArray.forEach((item: any) => {
          const makeData = this.vehicleMake.find((make: any) => make.id === item.makeListId);
          item['make'] = makeData ? makeData.value : null;

          const modelData = this.vehicleModel.find((model: any) => model.id === item.modelListId);
          item['model'] = modelData ? modelData.value : null;

          const locationData = this.locations.find((model: any) => model.id === item.locationId);
          item['location'] = locationData ? locationData.locationName : null;

          const vehicleCategoryData = this.vehicleTypeMasterData.find((category: any) => category?.id === item?.vehicleTypeMaster);
          // console.log("vehicleCategoryData", vehicleCategoryData);
          const vehicleTypeMasterData = this.vehicleCategorieData?.find((category: any) => category.id === vehicleCategoryData?.categoryId);
          item['VehicleCategory'] = vehicleTypeMasterData ? vehicleTypeMasterData.value : null;
        });

        console.log("Vehicle Master", itemArray);
        // Assign the transformed data
        // this.originalData = itemArray as VehicleMaster[];
        // this.dataSource.data = itemArray as VehicleMaster[];

        // // Apply filters after data processing
        // this.applyFilters();
        this.allVehicles = itemArray as VehicleMaster[];   // store master data

        // 🔥 ADD THIS BLOCK (Idle logic)
        this.allVehicles.forEach(vehicle => {

          if (vehicle.vehicleStatus === 'onTrip') {
            // do nothing
          }
          else if (vehicle.vehicleStatus === 'In-service') {
            // do nothing
          }
          else {
            vehicle.vehicleStatus = 'Idle';
          }

        });

        this.applyOwnershipTabFilter();
      });
    }
  }

  applyOwnershipTabFilter() {

    const owned =
      this.allVehicles.filter(
        v => v.ownershipType === 'OWNED'
      );

    const external =
      this.allVehicles.filter(
        v =>
          v.ownershipType === 'RENTED' ||
          v.ownershipType === 'ATTACHED'
      );

    // ✅ DO NOT recreate datasource
    this.ownedDataSource.data = [...owned];

    this.externalDataSource.data = [...external];

    // assign paginator only active datasource
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.originalData =
      this.selectedOwnershipType === 'OWNED'
        ? [...owned]
        : [...external];

    // ✅ IMPORTANT: reapply filters
    this.reapplyFilters();

  }



  reapplyFilters() {

    if (!this.columnFilteringEnabled) return;

    const state =
      this.tabState[this.selectedOwnershipType];

    if (!state) return;

    this.filters = { ...state.filters };

    this.activeFilters =
      [...state.activeFilters];

    if (this.activeFilters.length > 0) {

      this.dataSource.filterPredicate =
        (data: any, filter: string) => {

          const filters =
            JSON.parse(filter);

          return filters.every(
            (f: any) =>
              f.values.some(
                (v: string) =>
                  data[f.column]
                    ?.toString()
                    .toLowerCase()
                    .includes(v.toLowerCase())
              )
          );

        };

      this.dataSource.filter =
        JSON.stringify(this.activeFilters);

    }

  }





  initializeData() {
    forkJoin({
      vehicleCategories: firstValueFrom(this.vehicleService.getVehicleCategories()),
      vehicleMakes: firstValueFrom(this.vehicleService.vehicleMakes()),
      vehicleModels: firstValueFrom(this.vehicleService.vehicleModels()),
      vehicleTypeMaster: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      locations: firstValueFrom(this.locationMasterService.getAllLocationMaster())
    }).subscribe(
      (results) => {
        this.vehicleCategorieData = results.vehicleCategories;
        this.vehicleMake = results.vehicleMakes;
        this.vehicleModel = results.vehicleModels;
        this.locations = results.locations
        this.vehicleTypeMasterData = results.vehicleTypeMaster;

        console.log('All data initialized:', results);
        this.getAllVehicleMasterOfLoggedIn();

      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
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



  restoreDefaultColumns() {
    this.displayedColumns = this.defaultColumns.slice();
  }

  showDocuments(element: any) {
    console.log("column.cell(element)", element)
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '65vw';
    dialogConfig.height = '72vh';
    dialogConfig.maxWidth = '65vw';
    dialogConfig.maxHeight = '72vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      type: 'vehicle-documents',
      vehicle: element,
    };
    const dialogRef = this.dialog.open(
      CommonComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleMasterForm Dialog result: ${result}`);
    });
  }

  formatDate(date: Date) {
    // if (date instanceof Timestamp) {
    //   return date ? date?.toDate() : null;
    // }
    // else{
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return date ? [day, month, year].join('/') : null;
    // }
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
        Object.values(data).some(value =>
          value?.toString().toLowerCase().includes(searchValue)
        )
      );

      this.dataSource.data = filteredAndSearchedData;
    } else {
      this.dataSource.data = [...this.originalData];
    }
    this.saveCurrentTabState();

  }

  //=

  // applySearch() {

  //   const searchValue =
  //     this.searchValue.trim().toLowerCase();

  //   let baseData: VehicleMaster[];

  //   // agar column filter active hai to filteredData use karo
  //   if (
  //     this.columnFilteringEnabled &&
  //     this.activeFilters.length > 0
  //   ) {

  //     baseData = this.dataSource.filteredData;

  //   }
  //   else {

  //     baseData = [...this.originalData];

  //   }

  //   // agar search empty hai → original show karo
  //   if (!searchValue) {

  //     this.dataSource.data = [...this.originalData];

  //   }
  //   else {

  //     const searchedData =
  //       baseData.filter(data =>
  //         Object.values(data).some(value =>
  //           value
  //             ?.toString()
  //             .toLowerCase()
  //             .includes(searchValue)
  //         )
  //       );

  //     this.dataSource.data = [...searchedData];
  //     this.dataSource.data = [...this.originalData];

  //   }

  //   // ✅ SAVE tab specific search state
  //   this.tabState[this.selectedOwnershipType]
  //     .searchValue = this.searchValue;

  // }
  //=

  getNameByIdData(data: any, def: any) {
    // if (def == 'VehicleMaster') {
    if (def == 'VehicleMaster') {
      let vehData = this.vehicleCategorieData.find((value: any) => value?.id ? value?.id === data : value?.value === data)
      // console.log("vehData",vehData.value);
      return vehData?.value;
    }
    if (def == 'makeListId') {
      let vehData = this.vehicleMake.find((value: any) => value?.id ? value?.id === data : value?.value === data)
      // console.log("vehData",vehData.value);
      return vehData?.value;
    }
    if (def == 'modelListId') {
      let vehData = this.vehicleModel.find((value: any) => value?.id ? value?.id === data : value?.value === data)
      // console.log("vehData",vehData.value);
      return vehData?.value;
    }
    else {
      return data;
    }
  }


  truncateTitle(title: string, maxLength: number = 19) {
    console.log("title", title);
    // let docMaster = this.documentMasterData.filter(data=>data['id'] == title)
    //   console.log("docMaster",docMaster[0]?.['title']);
    //   let titleValue = docMaster[0]?.['title']
    return title?.length > maxLength ? title?.substring(0, maxLength) + '...' : title;
    // return titleValue
  }


  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      console.log('value', value);

      if (value) {
        if (!this.filters[column]) {
          this.filters[column] = [];
        }

        this.filters[column].push(value);
        console.log("this.filters[column]", this.filters);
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
    this.tabState[this.selectedOwnershipType].filters =
      { ...this.filters };

    this.tabState[this.selectedOwnershipType].activeFilters =
      [...this.activeFilters];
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
    this.tabState[this.selectedOwnershipType].filters =
      { ...this.filters };

    this.tabState[this.selectedOwnershipType].activeFilters =
      [...this.activeFilters];
  }

  // resetFilters() {
  //   this.filters = {};
  //   this.applyFilters();
  //   const inputElements = document.getElementsByClassName(
  //     'filter-input'
  //   ) as HTMLCollectionOf<HTMLInputElement>;
  //   for (let i = 0; i < inputElements.length; i++) {
  //     inputElements[i].value = '';
  //   }
  // }
  //=
  resetFilters() {

    this.filters = {};
    this.activeFilters = [];
    const ds = this.dataSource;
    ds.filter = '';
    ds.filterPredicate = () => true;

    ds.data = [...this.originalData];

    const inputElements =
      document.getElementsByClassName('filter-input');

    for (let i = 0; i < inputElements.length; i++) {

      const input =
        inputElements[i] as HTMLInputElement;

      input.value = '';

    }

    this.saveCurrentTabState();

  }
  //=

  applyFilters() {
    const ds = this.dataSource;
    ds.filter = '';
    ds.filterPredicate = () => true;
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
      ds.filter = '';
      ds.data = this.originalData;
      this.applySearch();
      return;
    }

    ds.filterPredicate = (data: any, filter: string) => {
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

    ds.filter = JSON.stringify(activeFilters);
    // this.vtmService.testQuery();
    // this.vtmService.createFilterQuery(this.filters);

    console.log('activeFilters', activeFilters);

    const searchValue = this.searchValue.trim().toLowerCase();

    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
    this.saveCurrentTabState();
  }

  toggleColumnFiltering() {
    this.resetFilters();
    this.columnFilteringEnabled = !this.columnFilteringEnabled;
    this.saveCurrentTabState();
  }

  // selectColumn($event: MouseEvent, col: string) {
  //   // prevent menu from closing
  //   $event.stopPropagation();
  //   $event.preventDefault();
  //   // toggle selected state on clicked column
  //   const index = this.displayedColumns.indexOf(col);
  //   if (index > -1) {
  //     // only splice array when item is found
  //     this.displayedColumns.splice(index, 1); // 2nd parameter means remove one item only
  //   } else {
  //     this.displayedColumns.splice(this.displayedColumns.length - 1, 0, col);
  //     // this.displayedColumns.push(col);
  //   }
  //   this.saveCurrentTabState();
  // }
  //=
  selectColumn(event: MouseEvent, col: string) {

    event.stopPropagation();

    event.preventDefault();

    const index =
      this.displayedColumns.indexOf(col);

    if (index > -1) {

      this.displayedColumns.splice(index, 1);

    }
    else {

      // insert before action column
      this.displayedColumns.splice(
        this.displayedColumns.length - 1,
        0,
        col
      );

    }

    // ✅ SAVE tab specific column state
    this.tabState[this.selectedOwnershipType]
      .displayedColumns =
      [...this.displayedColumns];

  }
  //=

  // deleteRecord(id: string, name: string) {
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
  //       // this.vehicleService.deleteVehicleMaster(id, name);
  //       this.vehicleService.deleteVehicleMasterrWithStatusFlag(id, name);
  //     }
  //   });
  // }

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
        // this.vehicleService.deleteVehicleMaster(id, name);
        this.vehicleService.deleteVehicleMasterrWithStatusFlag(id, data);
      }
    });
  }

  openViewFormDialog(docId: string): void {
    console.log('ROW', docId);
    //open vehicly form dialog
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
      vehicleModel: this.vehicleModel,
      locations: this.locations,
      vehicleMake: this.vehicleMake,
    };

    const dialogRef = this.dialog.open(VehicleFormComponent, dialogConfig);

    dialogRef.afterClosed().subscribe(result => {
      console.log(`VehicleForm Dialog result: ${result}`);
    });
  }

  exportAsExcel() {
    console.log("this.table.nativeElement", this.table.nativeElement);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
      this.table.nativeElement
    ); //converts a DOM TABLE element to a worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, 'VehicleMaster.xlsx');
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
        { text: 'Vehicle Master', style: 'header' },
        this._table(json, Object.getOwnPropertyNames(json[0])),
      ],
    };

    pdfMake.createPdf(docDefinition).download('Vehicle Master' + '.pdf');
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

  async getAccessRoles() {
    try {
      console.log("this.authService.userSubject.getValue()?.uid", this.authService.userSubject.getValue()?.uid);

      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Vehicle',
          'Vehicle',
        );
      this.getAccessRole = data[0];
      console.log("roleBasedAuthData", data);
    } catch (error) {
      console.log('error while fetching data');
    }
  }

  getBgColor(cellValue: string, value: string): string {
    if (value === 'status') {
      if (cellValue === 'Active') {
        return 'text-soft-success';
      } else if (cellValue === 'Inactive') {
        return 'text-soft-dark';
      } else {
        return 'text-soft-danger';
      }
    }
    else if (value === 'vehicleStatus') {
      if (cellValue === 'onTrip') {
        return 'text-soft-danger';
      } else if (cellValue === 'Idle') {
        return 'text-soft-success';
      } else { //In-service	
        return 'text-soft-warning';
      }
    }
    else {
      if (cellValue === 'Garage') {
        return 'text-outline-primary';
      } else if (cellValue === 'Office') {
        return 'text-outline-success';
      } else {
        return 'text-outline-info';
      }
    }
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

  async selectedModel(element: any) {
    const selectedVM = element;
    if (selectedVM) {
      this.selectedVehicleData = selectedVM;
      // console.log("this.vehicleInfo[123]", this.selectedVehicleData);
      this.vtmService
        .getVehicleTypeMaster(this.selectedVehicleData.vehicleTypeMaster)
        .then((vtm: any | null) => {
          this.selectedVehicleData = [this.selectedVehicleData, vtm];
          this.tyreMountUnmountservice.vehicleInfos = this.selectedVehicleData;
          // console.log("this.selectedVehicleData", this.selectedVehicleData);
          this.getVehicleAxleConfiguration(selectedVM!.id);
        });

    }
  }
  async getVehicleAxleConfiguration(vehicleId: string) {
    //console.log("getVehicleAxleConfiguration", vehicleId)
    await this.tyreMountUnmountservice
      .getVehicleAxleConfiguration(vehicleId)
      .subscribe(data => {
        this.axleConfig = data as vehicleAxleConfiguration[];
        this.draggedItem = [...this.axleConfig];
        this.tyreMountUnmountservice.clearAxleTyresPosition();
        if (this.selectedVehicleData?.length >= 2) {
          this.tyreMountUnmountservice.changeConfig(this.selectedVehicleData?.[1]?.axleConfiguration);
        }
        if (this?.draggedItem) {
          this.tyreMountUnmountservice.draggedItems = this.tyreMountUnmountservice.sortTyreDataByCurrentTime(this.draggedItem);
          this.tyreMountUnmountservice.setEditTimeConfig(this.draggedItem);
        }
        this.tyreMountUnmountservice.getAxleTyreConfigForVehicle();
        console.log('axelTyrePosition', this.tyreMountUnmountservice.AxleTyresPosition);

      });
  }



  async showVehicleConfig(element: any) {
    await this.selectedModel(element)
    const dialogConfig = new MatDialogConfig();
    // dialogConfig.scrollStrategy = this.scrollStrategy;
    dialogConfig.width = '80vw';
    dialogConfig.height = '70vh';
    dialogConfig.maxWidth = '80vw';
    dialogConfig.maxHeight = '80vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'edit',
      mountingType: '',
      axleConfig: this.axleConfig,
      draggedItem: this.draggedItem,
      unmountSuccess: false,
      vehicleInfo: element,
      doEditTimeConfig: true,
    };

    console.log("dialogConfig.data", dialogConfig.data);


    const dialogRef = this.dialog.open(
      TyreAxleConfigurationComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe(result => {
      console.log(`Vehicle Tyre Config Dialog result: ${result}`);
    });

  }
}


// create dummy data accoding to VehicleMaster model
const ELEMENT_DATA: VehicleMaster[] = [
  // {
  //   id:'abc',
  //   numberPlate: 'MH 12 1234',
  //   make: 'Honda',
  //   model: 'City',
  //   yearOfManufacture: 2019,
  //   chasisNum: '123456789',
  //   engineNum: '987654321',
  //   fastTagNum: 'ASC12321CS24',
  //   vehicleTypeMaster: 'xcawsdawq',
  //   vehicleStatus: 'Active',
  //   vehicleImg: 'assets/images/vehicle.jpg',
  //   registrationNum: '123456789',
  //   registrationDate: new Date('2022-03-25'),
  //   registrationEndDate: new Date('2022-03-25'),
  //   rtoAuth: 'Pune',
  //   distAtAcquistion: 12400,
  //   ownershipType: 'Self',
  //   color: 'White',
  //   ownerName: 'Rahul',
  //   ownerContactNum: 1234567890,
  //   ownerAddr: 'Pune',
  //   insuranceProvider: 'Bajaj',
  //   policyNum: '123456789',
  //   policyStartDate: new Date('2022-03-25'),
  //   policyEndDate: new Date('2022-03-25'),
  //   policyPremium: 10000,
  //   insuranceAgent: 'Rahul',
  //   insuranceAgentNum: 1234567890,
  //   financeProvider: 'Bajaj',
  //   financeStartDate: new Date('2022-03-25'),
  //   financeEndDate: new Date('2022-03-25'),
  //   purchaseCost: 100000,
  //   financeCost: 100000,
  //   downPayment: 10000,
  //   interestRate: 10,
  //   installmentCount: 10,
  //   installmentAmt: 1000,
  //   installmentDate: new Date('2022-03-25'),
  //   reminderSendTo: [],
  // },
  // {
  //   id:'123',
  //   numberPlate: 'MH 12 89712',
  //   make: 'Ford',
  //   model: 'Accord',
  //   yearOfManufacture: 2019,
  //   chasisNum: '938401230FDF2134',
  //   engineNum: '987SDGK654321',
  //   fastTagNum: 'ABFGC12321CS24',
  //   vehicleTypeMaster: 'mnoasoij',
  //   vehicleStatus: 'Active',
  //   vehicleImg: 'assets/images/vehicle-2.jpg',
  //   registrationNum: '123456789',
  //   registrationDate: new Date('2022-03-25'),
  //   registrationEndDate: new Date('2022-03-25'),
  //   rtoAuth: 'Pune',
  //   distAtAcquistion: 12400,
  //   ownershipType: 'Self',
  //   color: 'White',
  //   ownerName: 'Rahul',
  //   ownerContactNum: 1234567890,
  //   ownerAddr: 'Pune',
  //   insuranceProvider: 'Bajaj',
  //   policyNum: '123456789',
  //   policyStartDate: new Date('2022-03-25'),
  //   policyEndDate: new Date('2022-03-25'),
  //   policyPremium: 10000,
  //   insuranceAgent: 'Rahul',
  //   insuranceAgentNum: 1234567890,
  //   financeProvider: 'Bajaj',
  //   financeStartDate: new Date('2022-03-25'),
  //   financeEndDate: new Date('2022-03-25'),
  //   purchaseCost: 100000,
  //   financeCost: 100000,
  //   downPayment: 10000,
  //   interestRate: 10,
  //   installmentCount: 10,
  //   installmentAmt: 1000,
  //   installmentDate: new Date('2022-03-25'),
  // },
];
