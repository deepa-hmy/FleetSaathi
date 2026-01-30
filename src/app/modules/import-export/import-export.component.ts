import { DOCUMENT, DatePipe, formatDate } from '@angular/common';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { MatDialog, MatDialogRef, MatDialogConfig } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { forkJoin, firstValueFrom, take } from 'rxjs';
import { ActivityLogDetailComponent } from 'src/app/shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { ColumnConfig } from 'src/app/shared/interfaces/column-config';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { RolesBasedAuthorization } from 'src/app/shared/interfaces/roles-based-auth';
import { TyreEntry } from 'src/app/shared/interfaces/tyre/tyre-entry';
import { TyreRetreadingIn, TyreRetreadingOut } from 'src/app/shared/interfaces/tyre/tyre-retreading';
import { AuthService } from 'src/app/shared/services/auth.service';
import * as XLSX from 'xlsx';
import { EmployeeMasterService } from '../employee-master/employee-master.service';
import { TyreRetreadingFormComponent } from '../tyre/tyre-retreading/tyre-retreading-form/tyre-retreading-form.component';
import { TyreRetreadingService } from '../tyre/tyre-retreading/tyre-retreading.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { BulkImportComponent } from 'src/app/shared/components/bulk-import/bulk-import.component';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import { VehicleTypeMaster } from 'src/app/shared/interfaces/vehicle-type-master';
import { TyreSize } from 'src/app/shared/interfaces/tyre/tyre-size';
import { VendorMaster } from 'src/app/shared/interfaces/vendor-master';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { BackendService } from 'src/app/shared/services/backend.service';
import { VehicleTypeMasterService } from '../vehicle-type-master/vehicle-type-master.service';
import { LocationMasterService } from '../location-master/location-master.service';
import { Timestamp } from '@angular/fire/firestore';
import { BulkImportService } from 'src/app/shared/components/bulk-import/bulk-import.service';
import { TyreSizeService } from '../tyre/tyre-size/tyre-size.service';
import { TyreEntryService } from '../tyre/tyre-entry/tyre-entry.service';
import { DocumentService } from '../document/document.service';
import { DocumentMasterService } from '../document-master/document-master.service';
import { StockInwardEntryService } from '../inventory/inventory.service';

@Component({
  selector: 'app-import-export',
  templateUrl: './import-export.component.html',
  styleUrls: ['./import-export.component.scss']
})
export class ImportExportComponent {
  accessRoles: RolesBasedAuthorization;
  vehicleMasterData: VehicleMaster[]
  displayedColumns: string[] = [];
  dataSource = new MatTableDataSource<any>();

  listOfPages = [{ title: "Vehicle", page: 'vehicleMaster', template: "VehicleMaster" },
  { title: "Vehicle Type", page: "vehicleTypeMaster", template: "VehicleTypeMaster" },
  { title: "Tyre Size", page: "tyreSize", template: "Tyre Size" },
  { title: "Tyre", page: "tyreEntry", template: "Tyre" },
  { title: "Employee", page: "employeeMaster", template: "EmployeeMaster" },
  { title: "Driver", page: "driverMaster", template: "EmployeeMasterDriver" },
  { title: "Document Schedule", page: "documentSchedule", template: "DocumentSchedule" },
  { title: "Vendor", page: "vendorMaster", template: "VendorMaster" },
  { title: "Stock-Inward", page: "stockInwardEntry", template: "StockInward" },
  { title: "Part Material", page: "partMaterial", template: "PartMaterial" },
  { title: "Maintenance Category", page: "maintenanceCategory", template: "MaintenanceCategory" },
  { title: "Service Item", page: "serviceItem", template: "ServiceItem" },
  { title: "Service Schedule", page: "serviceSchedule", template: "ServiceSchedule" },
  { title: "Labour Job Master", page: "labourJobMaster", template: "LabourJobMaster" }]

  defaultColumns: string[] = [
    'pages',
    'action',
  ];

  sampleColumnConfig: ColumnConfig = {
    columnDef: 'page',
    header: 'Page',
    cell: (element: any) => `${element.title}`,
    sortable: true,
    filterable: true,
    width: '100px',
  };

  columnConfigs: ColumnConfig[] = [
    {
      columnDef: 'pages',
      header: 'Pages',
      cell: (element: any) => element.title,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  columnFilteringEnabled = false;
  originalData: VehicleMaster[] | EmployeeMaster[] | VehicleTypeMaster[] | TyreSize[] | TyreEntry[] | VendorMaster[] = [];
  tyreEntry: TyreEntry[] = [];
  tyreRetreadOutData: TyreRetreadingOut[] = []
  stockInwardData: any = [];

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  EmpData: EmployeeMaster[];
  vendors: any[];
  selectedTabIndex = 0;
  vehicleMake: any;
  vehicleModel: any;
  vehicleTypeMasterData: any;
  vehicleCategorieData: any;
  vendorMasterData: any
  documentSchedule: any = [];
  tyreSize: TyreSize[] = []
  // tyreEntry:TyreEntry[]=[]
  driverData: EmployeeMaster[] = []

  locations: any;
  vtmData: VehicleTypeMaster[];
  constructor(
    public dialog: MatDialog,
    public createFormDialogRef: MatDialogRef<TyreRetreadingFormComponent>,
    @Inject(DOCUMENT) private document: Document,
    public tyreRetreadingService: TyreRetreadingService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private datePipe: DatePipe,
    private employeeMasterService: EmployeeMasterService,
    private vendorMasterService: VendorMasterService,
    public vehicleService: VehicleRegisterService,
    public vtmService: VehicleTypeMasterService,
    private locationMasterService: LocationMasterService,
    public tyreService: TyreSizeService,
    private documentService: DocumentService,
    private documentMasterService: DocumentMasterService,
    private backendService: BackendService,
    private tyreEntryService: TyreEntryService,
    private bulkimportService: BulkImportService,
    private authService: AuthService,
    public stockInwardEntryService: StockInwardEntryService
  ) { }

  ngOnInit() {
    this.displayedColumns = this.defaultColumns.slice();
     this.dataSource.data = this.listOfPages;
    this.getVehicleMasterData();
    this.bulkimportService
      .updateValidation('partMaterialValidations')
      .then(res => {
        console.log('🔥 partMaterialValidations updated in Firebase', res);
      })
      .catch(err => {
        console.error('❌ Validation update failed', err);
      });
  }

  getVehicleMasterData() {
    forkJoin({
      vehicleCategories: firstValueFrom(this.vehicleService.getVehicleCategories()),
      bodyTypes: this.vtmService.bodyTypes$.pipe(take(1)),
      engineTypes: this.vtmService.engineTypes$.pipe(take(1)),
      emissionStandards: this.vtmService.emissionStandards$.pipe(take(1)),
      transmissionTypes: this.vtmService.transmissionTypes$.pipe(take(1)),
      fuelTypes: this.vtmService.fuelTypes$.pipe(take(1)),
      tyreBrands: firstValueFrom(this.tyreEntryService.getTyreBrands()),
      tyreModals: firstValueFrom(this.tyreEntryService.getModelsFromTyreEntry()),
      documentMaster: firstValueFrom(this.documentService.getAllDocumentMaster()),
      documentType: firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
      vehicleMakes: firstValueFrom(this.vehicleService.vehicleMakes()),
      vehicleModels: firstValueFrom(this.vehicleService.vehicleModels()),
      vehicleTypeMaster: firstValueFrom(this.vtmService.getAllVehicleTypeMaster()),
      classOption: firstValueFrom(this.employeeMasterService?.getVehicleClassForImport()),
      issueAuth: firstValueFrom(this.employeeMasterService.employeeIssueAuthority$),
      locations: firstValueFrom(this.locationMasterService.getAllLocationMaster()),
      depts: firstValueFrom(this.employeeMasterService.employeeDepartment$),
      vehicleMaster: firstValueFrom(this.backendService.getAllVehicleMasterOfLoggedInUser()),
      documentSchedule: firstValueFrom(this.documentService.getDocumentSchedules()),
      desigs: firstValueFrom(this.employeeMasterService.employeeDesignation$),

    }).subscribe(
      (results) => {
        this.vehicleCategorieData = results.vehicleCategories;
        this.vehicleMake = results.vehicleMakes;
        this.vehicleModel = results.vehicleModels;
        this.locations = results.locations
        this.vehicleTypeMasterData = results.vehicleTypeMaster;
        this.documentSchedule = results.documentSchedule;

        const timePeriod = [
          { value: 1, viewValue: 'Days' },
          { value: 30, viewValue: 'Months' },
          { value: 365, viewValue: 'Years' },
        ];
        this.documentSchedule.forEach((item: any) => {
          const docData = results.documentMaster.find((doc: any) => doc.id === item.docMasterId);
          item['docName'] = docData ? docData?.['title'] : null;

          const vehicleData = results.vehicleMaster.find((vehicle: any) => vehicle.id === item.vehicleId);
          item['vehicleName'] = vehicleData ? vehicleData?.['numberPlate'] : null;

          const docTypeData = results.documentType.find((docType: any) => docType.id === item.type);
          item['docType'] = docTypeData ? docTypeData?.['value'] : null;

          const time = timePeriod.find((data: any) => data.value === item.renewalPeriod);
          item['renewalPeriod'] = time ? time?.['viewValue'] : null;
        })

        console.log('All data initialized:', results);
        // this.getAllVehicleMasterOfLoggedIn();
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
            console.log("vehicleCategoryData", vehicleCategoryData);
            const vehicleTypeMasterData = this.vehicleCategorieData?.find((category: any) => category.id === vehicleCategoryData?.categoryId);
            item['VehicleCategory'] = vehicleTypeMasterData ? vehicleTypeMasterData.value : null;

            this.vehicleMasterData = itemArray as VehicleMaster[]
          });
        })

        this.vendorMasterService.getAllVendorMaster("both").subscribe(data => {
          // this.originalData = data as VendorMaster[];
          this.vendorMasterData = data as VendorMaster[];
          // this.applyFilters();
        });

        this.employeeMasterService.getAllEmployeeMaster("both", "driver").subscribe(async data => {
          // this.originalData = data as VendorMaster[];
          let itemArray = await data;

          itemArray.forEach((item: any) => {
            const vehicleClass = results.classOption.find((x: any) => x.id === item.classOfVehicleId);
            item['classOfVehicle'] = vehicleClass ? vehicleClass?.['value'] : null;

            const issueAuth = results.issueAuth.find((y: any) => y.id === item.issuingAuthorityId);
            item['issuingAuthority'] = issueAuth ? issueAuth?.['value'] : null;

            // const locationData = this.locations.find((model: any) => model.id === item.locationId);
            // item['location'] = locationData ? locationData.locationName : null;

            // const vehicleCategoryData = this.vehicleTypeMasterData.find((category: any) => category?.id === item?.vehicleTypeMaster);
            // console.log("vehicleCategoryData", vehicleCategoryData);
            // const vehicleTypeMasterData = this.vehicleCategorieData?.find((category: any) => category.id === vehicleCategoryData?.categoryId);
            // item['VehicleCategory'] = vehicleTypeMasterData ? vehicleTypeMasterData.value : null;

            this.driverData = itemArray as EmployeeMaster[];
          });

          // this.applyFilters();
        });
        this.employeeMasterService.getAllEmployeeMaster("both", "employee").subscribe(async data => {
          // this.originalData = data as VendorMaster[];
          let itemArray = await data;

          itemArray.forEach((item: any) => {
            const dept = results.depts.find((x: any) => x.id === item.departmentId);
            item['department'] = dept ? dept?.['value'] : null;

            const desi = results.desigs.find((y: any) => y.id === item.designationId);
            item['designation'] = desi ? desi?.['value'] : null;

            const locationData = this.locations.find((model: any) => model.id === item.locationId);
            item['location'] = locationData ? locationData.locationName : null;

            // const vehicleCategoryData = this.vehicleTypeMasterData.find((category: any) => category?.id === item?.vehicleTypeMaster);
            // console.log("vehicleCategoryData", vehicleCategoryData);
            // const vehicleTypeMasterData = this.vehicleCategorieData?.find((category: any) => category.id === vehicleCategoryData?.categoryId);
            // item['VehicleCategory'] = vehicleTypeMasterData ? vehicleTypeMasterData.value : null;

            this.EmpData = itemArray as EmployeeMaster[];
            console.log('empData', itemArray)
          });

          // this.applyFilters();
        });


        this.vtmService.getAllVehicleTypeMaster("both").subscribe((data: any) => {
          const itemArray = data;

          // Convert lists to Maps for faster lookup
          const makeMap = new Map(this.vehicleMake.map((m: any) => [m.id, m.value]));
          const modelMap = new Map(this.vehicleModel.map((m: any) => [m.id, m.value]));
          const fuelTypeMap = new Map(results.fuelTypes.map((m: any) => [m.id, m.value]));
          const transmissionTypeMap = new Map(results.transmissionTypes.map((m: any) => [m.id, m.value]));
          const emissionStandardMap = new Map(results.emissionStandards.map((m: any) => [m.id, m.value]));
          const engineTypeMap = new Map(results.engineTypes.map((m: any) => [m.id, m.value]));
          const bodyTypeMap = new Map(results.bodyTypes.map((m: any) => [m.id, m.value]));
          const categoryMap = new Map(this.vehicleCategorieData.map((m: any) => [m.id, m.value]));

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
          });

          const data2 = data.sort((a: any, b: any) => a?.category?.localeCompare(b?.category))

          this.vtmData = data2 as VehicleTypeMaster[];
        });

        this.tyreService.getAllTyreSize("both").subscribe(data => {
          this.tyreSize = data as TyreSize[];
        });

        this.tyreEntryService.getAllTyreEntry("both").subscribe(async (tyre: any) => {
          let itemArray = await tyre;
          console.log("tyre", tyre);


          itemArray.forEach((item: any) => {
            if (item['locationType'] === "warehouse") {
              const location = results.locations.find((tyre: any) => tyre.id === item.tyreLocation);
              item['location'] = location ? location?.['locationName'] : null;
            } else {
              const vehicle = results.vehicleMaster.find((tyre: any) => tyre.id === item.tyreLocation);
              item['location'] = vehicle ? vehicle?.['numberPlate'] : null;
            }

            const brand = results.tyreBrands.find((brand: any) => brand.id === item.brandId)
            item['brand'] = brand ? brand['value'] : null;

            const model = results.tyreModals.find((brand: any) => brand.id === item.modelId)
            item['model'] = model ? model['value'] : null;

            const size = this.tyreSize.find((size: any) => size.id === item.size)
            item['tyreSize'] = size ? size['sizeCode'] : null;

          });

          // this.originalData = tyre as TyreEntry[];
          this.tyreEntry = itemArray as TyreEntry[];
        });

      },
      (error) => {
        console.error('Error initializing data:', error);
      }
    );
  }

  vehicleMasterColumnConfigs: ColumnConfig[] = [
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
      header: 'Licence Plate Number',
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
      header: 'Year of Manufacture',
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
      header: 'Vehicle Type',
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

  vendorMasterColumnConfigs: ColumnConfig[] = [
    {
      columnDef: 'vendorName',
      header: 'Vendor Name',
      cell: (element: VendorMaster) => `${element.vendorName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'vendorService',
      header: 'Vendor Service',
      cell: (element: VendorMaster) => `${element.vendorService}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'gstNumber',
      header: 'GST Number',
      cell: (element: VendorMaster) => `${element.gstNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'panNumber',
      header: 'PAN Number',
      cell: (element: VendorMaster) => `${element.panNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'primaryContactNumber',
      header: 'Primary Contact Number',
      cell: (element: VendorMaster) => `${element.primaryContactNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: VendorMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'alternateContactNumber',
      header: 'Alternate Contact Number',
      cell: (element: VendorMaster) => `${element.alternateContactNumber}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'address',
      header: 'Address',
      cell: (element: VendorMaster) => `${element.address}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city',
      header: 'City',
      cell: (element: VendorMaster) => `${element.city}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state',
      header: 'State',
      cell: (element: VendorMaster) => `${element.state}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode',
      header: 'Pincode',
      cell: (element: VendorMaster) => `${element.pincode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactPerson',
      header: 'Contact Person',
      cell: (element: VendorMaster) => `${element.contactPerson}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'primaryEmailId',
      header: 'Primary Email Id',
      cell: (element: VendorMaster) => `${element.primaryEmailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'alternateEmailId',
      header: 'Alternate Email Id',
      cell: (element: VendorMaster) => `${element.alternateEmailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'website',
      header: 'Website',
      cell: (element: VendorMaster) => `${element.website}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },

  ];

  driverMasterColumnConfigs: ColumnConfig[] = [
    // {
    //   columnDef: 'profileImg',
    //   header: 'Profile Image',
    //   cell: (element: EmployeeMaster) => `${element.profileImg}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'name',
      header: 'Driver Name',
      cell: (element: EmployeeMaster) => `${element.name}`,
      sortable: true,
      filterable: true,
      width: '350px',
    },
    {
      columnDef: 'employeeCode',
      header: 'Driver Code',
      cell: (element: EmployeeMaster) => `${element.employeeCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'licenceNo',
      header: 'Licence Number',
      cell: (element: EmployeeMaster) => `${element.licenceNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'classOfVehicleId',
      header: 'Class Of Vehicle',
      cell: (element: EmployeeMaster) => `${element.classOfVehicle}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'validTill',
      header: 'Valid Till Date',
      cell: (element: EmployeeMaster) => `${this.formatDate((element.validTill as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: EmployeeMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'issueDate',
      header: 'Issuance Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.issueDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'issuingAuthorityId',
      header: 'Issuing Authority',
      cell: (element: EmployeeMaster) => `${element.issuingAuthority}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'salaryPerDay',
      header: 'Salary Per Day',
      cell: (element: EmployeeMaster) => `${element.salaryPerDay}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'localTripIncentive',
      header: 'Local Trip Incentive',
      cell: (element: EmployeeMaster) => `${element.localTripIncentive}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'directTripIncentive',
      header: 'Direct Trip Incentive',
      cell: (element: EmployeeMaster) => `${element.directTripIncentive}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'allowancePerDay',
      header: 'Allowance Per Day',
      cell: (element: EmployeeMaster) => `${element.allowancePerDay}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'birthDate',
      header: 'Birth Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.birthDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'joinDate',
      header: 'Join Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.joinDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'correspondenceAddress',
      header: 'Correspondence Address',
      cell: (element: EmployeeMaster) => `${element.correspondenceAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city1',
      header: 'Correspondence City',
      cell: (element: EmployeeMaster) => `${element.city1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state1',
      header: 'Correspondence State',
      cell: (element: EmployeeMaster) => `${element.state1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode1',
      header: 'Correspondence Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'permanentAddress',
      header: 'Permanent Address',
      cell: (element: EmployeeMaster) => `${element.permanentAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city2',
      header: 'Permanent City',
      cell: (element: EmployeeMaster) => `${element.city2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state2',
      header: 'Permanent State',
      cell: (element: EmployeeMaster) => `${element.state2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode2',
      header: 'Permanent Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber1',
      header: 'Primary Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber2',
      header: 'Alternate Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'emailId',
      header: 'Email Id',
      cell: (element: EmployeeMaster) => `${element.emailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'referralName',
      header: 'Referral Name',
      cell: (element: EmployeeMaster) => `${element.referralName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'referralContact',
      header: 'Referral Contact',
      cell: (element: EmployeeMaster) => `${element.referralContact}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinName',
      header: 'Kin Name',
      cell: (element: EmployeeMaster) => `${element.kinName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinRelation',
      header: 'Kin Relation',
      cell: (element: EmployeeMaster) => `${element.kinRelation}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinContact',
      header: 'Kin Contact',
      cell: (element: EmployeeMaster) => `${element.kinContact}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  employeeMasterColumnConfigs: ColumnConfig[] = [
    {
      columnDef: 'name',
      header: 'Employee Name',
      cell: (element: EmployeeMaster) => `${element.name}`,
      sortable: true,
      filterable: true,
      width: '350px',
    },

    {
      columnDef: 'employeeCode',
      header: 'Employee Code',
      cell: (element: EmployeeMaster) => `${element.employeeCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'locationId',
      header: 'Location',
      cell: (element: EmployeeMaster) => {
        // console.log('log', this.locationData);
        return element.location;
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'departmentId',
      header: 'Department',
      cell: (element: EmployeeMaster) => `${element.department}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'designationId',
      header: 'Designation',
      cell: (element: EmployeeMaster) => `${element.designation}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: EmployeeMaster) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'birthDate',
      header: 'Birth Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.birthDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'joinDate',
      header: 'Join Date',
      cell: (element: EmployeeMaster) =>
        `${this.formatDate((element.joinDate as Timestamp).toDate())}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'resignDate',
    //   header: 'Resign Date',
    //   cell: (element: EmployeeMaster) =>
    //     `${this.formatDate((element.resignDate as Timestamp).toDate())}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'correspondenceAddress',
      header: 'Correspondence Address',
      cell: (element: EmployeeMaster) => `${element.correspondenceAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city1',
      header: 'Correspondence City',
      cell: (element: EmployeeMaster) => `${element.city1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state1',
      header: 'Correspondence State',
      cell: (element: EmployeeMaster) => `${element.state1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode1',
      header: 'Correspondence Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'permanentAddress',
      header: 'Permanent Address',
      cell: (element: EmployeeMaster) => `${element.permanentAddress}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'city2',
      header: 'Permanent City',
      cell: (element: EmployeeMaster) => `${element.city2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'state2',
      header: 'Permanent State',
      cell: (element: EmployeeMaster) => `${element.state2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'pincode2',
      header: 'Permanent Pincode',
      cell: (element: EmployeeMaster) => `${element.pincode2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber1',
      header: 'Primary Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber1}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'contactNumber2',
      header: 'Alternate Contact Number',
      cell: (element: EmployeeMaster) => `${element.contactNumber2}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'emailId',
      header: 'Email Id',
      cell: (element: EmployeeMaster) => `${element.emailId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinName',
      header: 'Kin Name',
      cell: (element: EmployeeMaster) => `${element.kinName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinRelation',
      header: 'Kin Relation',
      cell: (element: EmployeeMaster) => `${element.kinRelation}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'kinContact',
      header: 'Kin Contact',
      cell: (element: EmployeeMaster) => `${element.kinContact}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  vehicleTypeMastercolumnConfigs: ColumnConfig[] = [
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
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: VehicleTypeMaster) => `${element.status}`,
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
  ];

  TyreSizeColumnConfigs: ColumnConfig[] = [
    {
      columnDef: 'sizeCode',
      header: 'Size code',
      cell: (element: TyreSize) => `${element.sizeCode}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'status',
      header: 'Status',
      cell: (element: TyreSize) => `${element.status}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreWidth',
      header: 'Tyre width',
      cell: (element: TyreSize) => `${element.tyreWidth}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'aspectRatio',
      header: 'Aspect ratio',
      cell: (element: TyreSize) => `${element.aspectRatio}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreConstruction',
      header: 'Tyre construction',
      cell: (element: TyreSize) => {
        return element.tyreConstruction == 'radial' ? 'Radial' : element.tyreConstruction == 'bias' ? 'Bias' : '';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'tyreDiameter',
      header: 'Tyre diameter',
      cell: (element: TyreSize) => `${element.tyreDiameter}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'loadIndex',
      header: 'Load index',
      cell: (element: TyreSize) => `${element.loadIndex}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'speedRating',
      header: 'Speed rating',
      cell: (element: TyreSize) => `${element.speedRating}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  //  this.documentSchedule 
  DocumentScheduleConfigs: ColumnConfig[] = [
    {
      columnDef: 'Vehicle Name',
      header: 'Vehicle Name',
      cell: (element: any) => `${element?.vehicleName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Document Name',
      header: 'Document Name',
      cell: (element: any) => `${element.docName}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'Document Type',
    //   header: 'Document Type',
    //   cell: (element: any) => `${element?.docType}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    {
      columnDef: 'Last renewed Date',
      header: 'Last renewed Date',
      cell: (element: any) => {
        const lastRenewed: any = element?.lastRenewed instanceof Timestamp ? element?.lastRenewed.toDate() : element?.lastRenewed;
        if (lastRenewed) {
          return this.formatDate(lastRenewed);
        } else return '-';
      },
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'Next Renewal Date',
    //   header: 'Next Renewal Date',
    //   cell: (element: any) => {
    //     const nextRenewal: any = element?.nextRenewal instanceof Timestamp ? element?.nextRenewal.toDate() : element?.nextRenewal;
    //     if (nextRenewal) {
    //       return this.formatDate(nextRenewal);
    //     } else return '-';
    //   },
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'Renewal Cost',
    //   header: 'Renewal Cost',
    //   cell: (element: any) => `${element.renewalCost}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'Renewal Frequency',
    //   header: 'Renewal Frequency',
    //   cell: (element: any) => `${element.renewalFrequency}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'Renewal Period',
    //   header: 'Renewal Period',
    //   cell: (element: any) => `${element.renewalPeriod}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'Document Status',
    //   header: 'Document Status',
    //   cell: (element: any) => `${element.docStatus}`,
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // }
  ];

  TyreEntryColumnConfigs: ColumnConfig[] = [
    {
      columnDef: 'tyreId',
      header: 'Tyre id',
      cell: (element: TyreEntry) => `${element.tyreId}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'locationType',
      header: 'Location Type',
      cell: (element: TyreEntry) => `${element.locationType}`,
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
      cell: (element: TyreEntry) => `${element?.totalRunning}`,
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
      cell: (element: TyreEntry) =>
        formatDate(
          element?.purchaseDate instanceof Timestamp
            ? element?.purchaseDate.toDate()
            : element?.purchaseDate,
          'dd/MM/yyyy',
          'en-US'
        ),
      sortable: true,
      filterable: true,
      width: '100px',
    },

    {
      columnDef: 'supplier',
      header: 'Supplier',
      cell: (element: TyreEntry) => `${element.supplier}`,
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
  //stock Inward columns
  stockInwardColumnConfigs: ColumnConfig[] = [
    {
      columnDef: 'ReferenceNo',
      header: 'ReferenceNo',
      cell: (element: any) => `${element.ReferenceNo}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Inward Date',
      header: 'Inward Date',
      cell: (element: any) => `${element?.InwardDate ? formatDate(
        element?.InwardDate instanceof Timestamp
          ? element?.InwardDate.toDate()
          : element?.InwardDate,
        'dd/MM/yyyy',
        'en-US'
      ) : ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'InwardType',
      header: 'Inward Type',
      cell: (element: any) => `${element.InwardType}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ReceivingWarehouse',
      header: 'Receiving Warehouse',
      cell: (element: any) => `${element.ReceivingWarehouse}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ReceiviedByBranch',
      header: 'Receivied By Branch',
      cell: (element: any) => `${element.ReceiviedByBranch}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ReceivedBy',
      header: 'Received By',
      cell: (element: any) => `${element.ReceivedBy}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Remarks',
      header: 'Remarks',
      cell: (element: any) => `${element.Remarks}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Part',
      header: 'Part',
      cell: (element: any) => `${element.Part}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Make',
      header: 'Make',
      cell: (element: any) => `${element?.Make}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Model',
      header: 'Model',
      cell: (element: any) => `${element?.Model}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Cost',
      header: 'Cost',
      cell: (element: any) => `${element.Cost}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'TaxPercentage',
      header: 'Tax Percentage',
      cell: (element: any) => `${element.TaxPercentage}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },

    {
      columnDef: 'QuantityTransfer',
      header: 'Quantity Transfer',
      cell: (element: any) => `${element.QuantityTransfer}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'QuantityReceived',
      header: 'Quantity Received',
      cell: (element: any) => `${element.QuantityReceived}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'ConditionofStock',
      header: 'Condition of Stock',
      cell: (element: any) => `${element.ConditionofStock}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'InWarranty',
      header: 'In Warranty',
      cell: (element: any) => `${element.InWarranty}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'WarrantyPeriod',
      header: 'Warranty Period',
      cell: (element: any) => `${element.WarrantyPeriod}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'Duration',
      header: 'Duration',
      cell: (element: any) => `${element.Duration}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'SerialNumbers',
      header: 'Serial Numbers',
      cell: (element: any) => `${element.SerialNumbers}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'StartDate',
      header: 'Start Date',
      cell: (element: any) => `${element?.StartDate ? formatDate(
        element?.StartDate instanceof Timestamp
          ? element?.StartDate.toDate()
          : element?.StartDate,
        'dd/MM/yyyy',
        'en-US'
      ) : ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'EndDate',
      header: 'End Date',
      cell: (element: any) => `${element?.EndDate ? formatDate(
        element?.EndDate instanceof Timestamp
          ? element?.EndDate.toDate()
          : element?.EndDate,
        'dd/MM/yyyy',
        'en-US'
      ) : ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'PartsRemarks',
      header: 'Parts Remarks',
      cell: (element: any) => `${element.PartsRemarks}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
  ];

  formatDate(date: Date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/');
  }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'tyre',
          'Tyre Retreading'
        );
      this.accessRoles = data[0];
    } catch (error) {
      console.log('error while fetching data');
    }
  }


  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

  }

  async Export(template: string) {
    if (template === 'VehicleMaster') {
      this.exportAsExcel(this.vehicleMasterColumnConfigs, this.vehicleMasterData, template)
    }
    if (template === 'VendorMaster') {
      this.exportAsExcel(this.vendorMasterColumnConfigs, this.vendorMasterData, template)
    }
    if (template === 'EmployeeMasterDriver') {
      this.exportAsExcel(this.driverMasterColumnConfigs, this.driverData, template)
    }
    if (template === 'EmployeeMaster') {
      this.exportAsExcel(this.employeeMasterColumnConfigs, this.EmpData, template)
    }
    if (template === 'VehicleTypeMaster') {
      this.exportAsExcel(this.vehicleTypeMastercolumnConfigs, this.vtmData, template)
    }
    if (template === 'Tyre Size') {
      this.exportAsExcel(this.TyreSizeColumnConfigs, this.tyreSize, template)
    }
    if (template === 'Tyre') {
      this.exportAsExcel(this.TyreEntryColumnConfigs, this.tyreEntry, template)
    }
    if (template === 'DocumentSchedule') {
      this.exportAsExcel(this.DocumentScheduleConfigs, this.documentSchedule, template)
    }
    if (template === "StockInward") {
      await this.bulkimportService.loadCollectionData();
      await this.getStockInwardEntryCollectionData();
      console.log(this.stockInwardData)
      this.exportAsExcel(this.stockInwardColumnConfigs, this.stockInwardData, template)
    }
  }

  exportAsExcel(configs: ColumnConfig[], originalData: typeof this.originalData, pageName: string) {
    const MAX_CELL_LENGTH = 32767;
    const headers = configs.map(col => col.header);
    const rows = originalData.map(row =>
      configs.map((col: any) => {
        const cellValue = col.cell(row);

        if (typeof cellValue === 'string' && cellValue.length > MAX_CELL_LENGTH) {
          return cellValue.substring(0, MAX_CELL_LENGTH - 3) + '...';
        }

        return cellValue;
      })
    );

    const wsData = [headers, ...rows];

    console.log("configs", configs, "originalData", originalData, "pageName", pageName, "wsData", wsData)

    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(wsData);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, pageName);

    XLSX.writeFile(wb, pageName + '.xlsx');
  }

  onTabSelectionChange(event: MatTabChangeEvent) {
    this.selectedTabIndex = event.index;
  }


  openImportModel(pageName: string, template: string, enterAnimationDuration: string, exitAnimationDuration: string,): void {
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
      template
    };
    const dialogRef = this.dialog.open(
      BulkImportComponent,
      dialogConfig
    );
    dialogRef.afterClosed().subscribe(result => {
      console.log(`Bulk Import Dialog result: ${result}`);
    });

  }
  async getStockInwardEntryCollectionData() {
    const res = await firstValueFrom(this.stockInwardEntryService.getAllStockInward());
    this.stockInwardData = res.map(doc => this.getStockInwardEntryData(doc)).flat()
      .filter(data => data !== undefined);
    return this.stockInwardData?.sort((a: any, b: any) => {
      const dateA = a.InwardDate instanceof Timestamp ? a?.InwardDate?.toDate() : a?.InwardDate;
      const dateB = b.InwardDate instanceof Timestamp ? b?.InwardDate?.toDate() : b?.InwardDate;
      if (dateA < dateB) return -1;
      if (dateA > dateB) return 1;
      return 0;
    }) ?? [];
  }

  getStockInwardEntryData(data: any) {
    const dataArray: any = [];
    if (data && data.parts && data.parts.length > 0) {
      data.parts.forEach((item: any, index: number) => {
        dataArray.push({
          'id': data.id,
          'InwardDate': data.inwardDate ?? '',
          'InwardType': data.inwardType ?? '',
          'ReferenceNo': data.refId ?? '',
          'ReceivingWarehouse': this.bulkimportService.getValueById(data.warehouse, 'location') ?? '',
          'ReceiviedByBranch': data.receivingByBranch ?? '',
          'ReceivedBy': this.bulkimportService.getValueById(data.receivedBy, 'empolyeeMaster') ?? '',
          'Remarks': data.remarks ?? '',
          'Part': this.bulkimportService.getValueById(item.partId, 'partMaterialMaster'),
          'Make': this.bulkimportService.getValueById(item.makeId, 'partMake'),
          'Model': this.bulkimportService.getValueById(item.modelId, 'partModel'),
          'Cost': item.cost ?? 0,
          'TaxPercentage': item.taxPer ?? 0,
          'QuantityTransfer': item.qtyTransferred ?? 0,
          'QuantityReceived': item.qtyReceived ?? 0,
          'ConditionofStock': item.conditionOfStock ?? 'Good',
          'InWarranty': item.inWarranty ?? 'false',
          'WarrantyPeriod': item.warrantyPeriod ?? '',
          'Duration': item.warrantyPeriodType ?? '',
          'SerialNumbers': item.partSerialNumber ?? '',
          'StartDate': item.warrantyStartDate ?? null,
          'EndDate': item.warrantyExpiryDate ?? null,
          'PartsRemarks': item.remarks ?? '',
        });
      });


    }
    return dataArray;




  }

  parseDate(dateStr: string): Date {
    // Split the date string in DD/MM/YYYY format and convert it to YYYY-MM-DD 
    const [day, month, year] = dateStr.split('/');
    return new Date(`${year}-${month}-${day}`);
  }

  normalizeDate(date: Date): Date {

    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0); // Set the time to 00:00:00
    return normalizedDate;
  }
}
