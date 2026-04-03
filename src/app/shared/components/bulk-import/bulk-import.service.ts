import { inject, Injectable } from '@angular/core';
import { collection, collectionChanges, doc, DocumentData, documentId, DocumentReference, Firestore, getDoc, getDocs, limit, orderBy, query, Timestamp, updateDoc, where } from '@angular/fire/firestore';
import { Observable, firstValueFrom, map, tap } from 'rxjs';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ToasterService } from 'src/app/shared/services/toaster.service';
import { UserRolesAssociation } from '../../interfaces/user-roles-association';
import { VehicleRegisterService } from 'src/app/modules/vehicle-register/vehicle-register.service';
import { VehicleTypeMasterService } from 'src/app/modules/vehicle-type-master/vehicle-type-master.service';
import { LocationMasterService } from 'src/app/modules/location-master/location-master.service';
import { VehicleMaster } from '../../interfaces/vehicle-master';
import { VendorMasterService } from 'src/app/modules/vendor-master/vendor-master.service';
import { EmployeeMasterService } from 'src/app/modules/employee-master/employee-master.service';
import { number } from 'echarts';
import { TyreSizeService } from 'src/app/modules/tyre/tyre-size/tyre-size.service';
import { TyreEntryService } from 'src/app/modules/tyre/tyre-entry/tyre-entry.service';
import { DocumentMasterService } from 'src/app/modules/document-master/document-master.service';
import { DocumentService } from 'src/app/modules/document/document.service';
import * as moment from 'moment';
import { I } from '@angular/cdk/keycodes';
import { PartMasterService } from 'src/app/modules/part-master/part-master.service';
import { StockInwardEntryService } from 'src/app/modules/inventory/inventory.service';
import { DocAllocationService } from '../../services/doc-allocation.service';
import { PartMaterialMaster } from '../../interfaces/part-master';
import { ServiceItemMasterService } from 'src/app/modules/service-item-master/service-item-master.service';
import { ServiceCategoryMasterService } from 'src/app/modules/service-category-master/service-category-master.service';
import { LabourJobMasterService } from '@app/modules/labour-job-master/labour-job-master.service';
import { TyreMountUnmountService } from '@app/modules/tyre/tyre-mount-unmount/tyre-mount-unmount.service';
import { OdometerService } from '@app/shared/services/odometer.service';
export interface ValidationConfig {
  label?: string;
  fieldName?: string;
  fieldType?: any;
  required?: boolean;
  staticDropdown?: boolean;
  dataType?: string;
  saveAsId?: boolean;
  pattern?: any;
  condition?: any;
  maxLength?: any;
}

export interface ValidationsConfig {
  vehicleMasterValidations: {
    [key: string]: ValidationConfig;
  };
}

@Injectable({
  providedIn: 'root'
})

export class BulkImportService {
  db: Firestore = inject(Firestore);
  validationRules$: Observable<DocumentData[]>;
  private documents$: Observable<any[]>;
  vehicleClassForImport$: Observable<DocumentData[]>;
  cityStateListsForImport$: Observable<DocumentData[]>;
  vehicleMake: any = [];
  vehicleModel: any = [];
  vehicleTypeMaster: any[];
  vehicleCategories: any = [];
  loactionMaster: any = [];
  vehicleMasterData: any = [];
  ownershipTypes = [
    { value: 'OWNED', viewValue: 'Owned' },
    { value: 'ATTACHED', viewValue: 'Attached' },
    { value: 'RENTED', viewValue: 'Rented' },
  ];
  tyreLoationType = [
    { value: 'Vehicle', viewValue: 'vehicle' },
    { value: 'Warehouse', viewValue: 'Warehouse' }
  ]

  tyreConstruction = [
    { value: 'Radial', viewValue: 'radial' },
    { value: 'Bias', viewValue: 'bias' }
  ]

  duration = [
    { value: 'Days', viewValue: 'Days' },
    { value: 'Months', viewValue: 'Months' },
    { value: 'Years', viewValue: 'Years' }
  ]



  issueAuths: any = [];
  classOptions: any = [];
  vendorServices: any = [];
  cityStateLists: any = [];
  driverData: any = [];
  empData: any = [];
  bodyTypes: any = [];
  engineTypes: any = [];
  fuelTypes: any = [];
  transmissionTypes: any = [];
  axleConfigurations: any = [];
  tyreSizes: any = [];
  emissionStandards: any = [];
  vendorMasterData: any = [];
  tyreEntryData: any = [];
  filteredLoactionMaster: any = [];
  tyreModals: any = []
  tyreBrands: any = [];
  documentMaster: any = [];
  documentType: any = [];
  documentSchedule: any = [];
  partMasterData: any = [];
  partMakeData: any = [];
  partModelData: any = [];
  partMaster: any = [];
  partMake: any = [];
  partModel: any = [];
  warehouseLocationData: any = [];
  receivedByEmp: any = [];
  partMaterialMaster: any;
  serviceCategoryMaster: any;
  serviceItemMaster: any;
  maintenanceSchedule: any;
  unitOfMeasurementData: any = [];
  allVehicleMasterData: any = [];
  labourJobMaster: any = [];
  axleConfig: any=[];
  selectedVehicleData: any;
  UnmountTyreData: any[];
  vehicleAxleCache : Map<string, any> = new Map();
  vehicleAxelConfigData:any=[];
  draggedItem: any[];

  constructor(
    private backendService: BackendService,
    private toasterService: ToasterService,
    public vehicleService: VehicleRegisterService,
    public employeeMasterService: EmployeeMasterService,
    public vtmService: VehicleTypeMasterService,
    private tyreSizeService: TyreSizeService,
    private vendorMasterService: VendorMasterService,
    private locationMasterService: LocationMasterService,
    private tyreEntryService: TyreEntryService,
    private documentMasterService: DocumentMasterService,
    private documentService: DocumentService,
    public partService: PartMasterService,
    public inventoryService: StockInwardEntryService,
    public serviceItemMasterService: ServiceItemMasterService,
    public categoryMasterService: ServiceCategoryMasterService,
    public docService: DocAllocationService,
    public labourJobMasterService: LabourJobMasterService,
    public tyreMountUnmountservice:TyreMountUnmountService,
    public odometerService:OdometerService,
  ) {

  }
  getValidation(pageName: string) {
    this.validationRules$ = this.backendService.getRootCollection(pageName);
    return this.validationRules$;

  }

  async loadVehicleConfigData() {
    try {
      const [
        vehicleAxelConfigData,
      ] =
        await Promise.all([
          firstValueFrom(this.tyreMountUnmountservice.getAllVehicleAxleConfiguration())

        ]);
      this.vehicleAxelConfigData=vehicleAxelConfigData;

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  async Initialize() {

    try {
      const [
        vehicleMakes,
        vehicleModels,
        bodyTypes,
        engineTypes,
        emissionStandards,
        transmissionTypes,
        fuelTypes,
        axleConfigurations,
        tyreSizes,
        vehicleTypeMaster,
        vehicleCategories,
        filteredLoactionMaster,
        vehicleMasterData,
        vendorServices,
        vendorMasterData,
        cityStateLists,
        driverData,
        classOption,
        issueAuths,
        empData,
        tyreEntryData,
        locationMasterData,
        tyreBrands,
        tyreModals,
        documentMaster,
        documentType,
        documentSchedule,
        partMasterData,
        partMakeData,
        partModelData,
        unitOfMeasurementData,
        serviceCategoryMaster,
        serviceItemMaster,
        maintenanceSchedule,
        allVehicleMaster,
        labourJobMaster,
       
      ] =
        await Promise.all([
          firstValueFrom(this.vtmService.vehicleMakes$),
          firstValueFrom(this.vtmService.vehicleModels$),
          firstValueFrom(this.vtmService.bodyTypes$),
          firstValueFrom(this.vtmService.engineTypes$),
          firstValueFrom(this.vtmService.emissionStandards$),
          firstValueFrom(this.vtmService.transmissionTypes$),
          firstValueFrom(this.vtmService.fuelTypes$),
          firstValueFrom(this.vtmService.axleConfigurations$),
          firstValueFrom(this.tyreSizeService.getAllTyreSize()),
          firstValueFrom(this.vtmService.getAllVehicleTypeMaster('both')),
          firstValueFrom(this.vehicleService.getVehicleCategories()),
          firstValueFrom(this.locationMasterService.getFilteredLocationMaster('Active')),
          firstValueFrom(this.backendService?.getAllVehicleMasterOfLoggedInUser()),
          firstValueFrom(this.vendorMasterService?.getVendorServices()),
          firstValueFrom(this.vendorMasterService?.getAllVendorMaster("both")),
          firstValueFrom(this.getCityStateLists()),
          firstValueFrom(this.employeeMasterService?.getAllEmployeeMaster(undefined, "driver")),
          firstValueFrom(this.getVehicleClassForImport()),
          firstValueFrom(this.employeeMasterService.employeeIssueAuthority$),
          firstValueFrom(this.employeeMasterService?.getAllEmployeeMaster(undefined, "employee")),
          firstValueFrom(this.tyreEntryService.getAllTyreEntry()),
          firstValueFrom(this.locationMasterService.getAllLocationMaster('Active')),
          firstValueFrom(this.tyreEntryService?.getTyreBrands()),
          firstValueFrom(this.tyreEntryService?.getModelsFromTyreEntry()),
          firstValueFrom(this.documentService.getAllDocumentMaster()),
          firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
          firstValueFrom(this.documentService.getAllDocumentSchedules()),
          firstValueFrom(this.partService.getAllPartMaterialMaster('both')),
          firstValueFrom(this.inventoryService.getAllMake()),
          firstValueFrom(this.inventoryService.getAllModels()),
          firstValueFrom(this.partService.unitsOfMeasurement$),
          firstValueFrom(this.categoryMasterService.getAllCategoryMaster('both')),
          firstValueFrom(this.serviceItemMasterService.getAllItemMaster('Active')),
          firstValueFrom(this.backendService.getCollection('maintenanceSchedule')),
          firstValueFrom(this.vehicleService.getAllVehicleMaster()),
          firstValueFrom(this.labourJobMasterService.getAllLabourJobMaster("both"))
        
        ]);

      this.vehicleMake = vehicleMakes;
      this.vehicleModel = vehicleModels;
      this.bodyTypes = bodyTypes;
      this.engineTypes = engineTypes;
      this.emissionStandards = emissionStandards;
      this.transmissionTypes = transmissionTypes;
      this.fuelTypes = fuelTypes;
      this.axleConfigurations = axleConfigurations
      this.vehicleTypeMaster = vehicleTypeMaster;
      this.vehicleCategories = vehicleCategories;
      this.filteredLoactionMaster = filteredLoactionMaster;
      this.vehicleMasterData = vehicleMasterData
      this.vendorMasterData = vendorMasterData
      this.vendorServices = vendorServices
      this.cityStateLists = cityStateLists
      this.driverData = driverData
      this.classOptions = classOption
      this.issueAuths = issueAuths
      this.empData = empData;
      this.tyreSizes = tyreSizes;
      this.tyreEntryData = tyreEntryData;
      this.loactionMaster = locationMasterData;
      this.tyreBrands = tyreBrands;
      this.tyreModals = tyreModals;
      this.documentMaster = documentMaster;
      this.documentType = documentType;
      this.documentSchedule = documentSchedule;
      this.partMasterData = partMasterData;
      this.partMakeData = partMakeData;
      this.partModelData = partModelData;
      this.unitOfMeasurementData = unitOfMeasurementData;
      this.serviceCategoryMaster = serviceCategoryMaster;
      this.serviceItemMaster = serviceItemMaster;
      this.maintenanceSchedule = maintenanceSchedule;
      this.allVehicleMasterData = allVehicleMaster;
      this.labourJobMaster = labourJobMaster;    
      

    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  //get axel config data at initialize for all vehicles

  prepareVehicleAxleData() {
    this.vehicleAxleCache.clear();
  
    for (const vehicle of this.vehicleMasterData) {
      const vehicleId = vehicle.id;
  
      const vehicleConfig =
        this.vehicleAxelConfigData?.filter(
          (x: any) => x.vehicleId === vehicleId
        ) || [];
  
      const vtm = this.vehicleTypeMaster.find(
        (res: any) => res.id === vehicle.vehicleTypeMaster
      );
  
      //  MUST reset ALL service state
      this.tyreMountUnmountservice.clearAllTyreState();
  
      // Set vehicle info
      this.tyreMountUnmountservice.vehicleInfos = [vehicle, vtm]; //set vehicle and vehicle type
      this.selectedVehicleData= this.tyreMountUnmountservice.vehicleInfos ;
      this.tyreMountUnmountservice.configuredAxleConfig = this.axleConfigurations;//set all axel config 
      //  Build base axle structure
      if (this.selectedVehicleData?.length >= 2) {
        this.tyreMountUnmountservice.changeConfig(
          this.selectedVehicleData[1].axleConfiguration //set vehicle config default
        );
      }
  
      // Apply mount / unmount data
      const draggedItems = [...vehicleConfig];
      this.tyreMountUnmountservice.draggedItems= [...vehicleConfig];
      this.tyreMountUnmountservice.setEditTimeConfig(this.tyreMountUnmountservice.draggedItems);
  
      //  Build axle-position output
      const axleConfig =
        this.tyreMountUnmountservice.getAxleTyreConfigForVehicle();
       
      //  CLONE & cache as per vehicle
      this.vehicleAxleCache.set(vehicleId, [...axleConfig]);
    }
  }
  
  
  
  

  

  async loadCollectionData() {
    try {
      const [
        partMasterData,
        partMakeData,
        partModelData,
        location,
        emp
      ] =
        await Promise.all([
          firstValueFrom(this.partService.getAllPartMaterialMaster()),
          firstValueFrom(this.inventoryService.getAllMake()),
          firstValueFrom(this.inventoryService.getAllModels()),
          firstValueFrom(this.locationMasterService.getFilteredLocationMaster()),
          firstValueFrom(this.employeeMasterService.getAllEmployeeMaster()),

        ]);
      this.partMaster = partMasterData;
      this.partMake = partMakeData;
      this.partModel = partModelData;
      this.warehouseLocationData = location;
      this.receivedByEmp = emp
    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  getVehicleClassForImport() {
    return this.vehicleClassForImport$ = this.backendService.getCollection('vehicleClass');

  }

  getCityStateLists() {
    return this.cityStateListsForImport$ = this.backendService
      .getCollection('cityStateLists')




  }



  async saveDataAsPerPageName(pageName: any, data: any) {
    // console.log('databeforeSave',data);
    let collectionName = "";
    let allSuccess = true;
    const savePromises: Promise<boolean>[] = [];
    const modelUpdates: { collection: string, id: string, data: any }[] = [];
    const tyreResults: { row: any, savedId: string }[] = [];
    if (pageName === 'stockInwardEntry') {
      collectionName = 'stockInwardEntry';

      // Group data by Receiving Warehouse and Received By
      const groupedData: { [warehouse: string]: any[] } = {};
      for (const row of data) {
        const warehouse = row['warehouse'] + row['receivedBy'];
        if (!groupedData[warehouse]) groupedData[warehouse] = [];
        groupedData[warehouse].push(row);

        // update part make id in part model 
        if (row['makeId'] != null) {
          modelUpdates.push({
            collection: 'partModel',
            id: row['modelId'],
            data: { makeId: row['makeId'] }
          });
        }

        if (row['partId'] != null && row['makeId'] != null) {
          modelUpdates.push({
            collection: 'partMake',
            id: row['makeId'],
            data: { partId: row['partId'] }
          });
        }
        if (row['partId'] != null && row['uomId'] != null) {
          modelUpdates.push({
            collection: 'partMaterialMaster',
            id: row['partId'],
            data: { uomId: row['uomId'] }
          });
        }


        delete row['modelId_Exist'];
      }

      // Sequential saving to avoid duplicate refId
      for (const [warehouse, rows] of Object.entries(groupedData)) {
        const importData = {
          warehouse: rows[0].warehouse ?? null,
          inwardDate: this.convertToTimestamp(new Date()),
          inwardType: 'otherInward',
          refDate: this.convertToTimestamp(new Date()),
          remrks: rows[0].remark ?? null,
          PO: null,
          isPOChecked: false,
          partyRefDate: null,
          partyRefNumber: null,
          receivedBy: rows[0].receivedBy ?? null,
          receivingByBranch: null,
          supplierName: null,
          parts: rows.map(row => ({
            part: row['partId'],
            qtyReceived: row['qtyReceived'] ?? null,
            conditionOfStock: row['conditionOfStock'] ?? 'Good',
            cost: row['cost'] ?? null,
            inWarranty: row['inWarranty'] ?? false,
            make: row['makeId'] ?? null,
            model: row['modelId'] ?? null,
            partNumber: row['partNumber'] ?? null,
            partSerialNumber: typeof row['partSerialNumber'] === 'string'
              ? row['partSerialNumber'].split(',').map((item: any) => item.trim()).filter(res => res != "") :
              Array.isArray(row['partSerialNumber']) ? row['partSerialNumber']?.filter(res => !!res && res?.toString().trim() !== "")
                : row['partSerialNumber'] != null ? [row['partSerialNumber']?.toString().trim()] : [],
            qtyTransferred: row['qtyTransferred'] ?? null,
            remarks: row['remarks'] ?? null,
            sid: row['sid'] ?? null,
            taxAmt: this.calculateTaxAmt(row, 'taxAmt') ?? null,
            taxPer: row['taxPer'] ?? null,
            unitPrice: this.calculateTaxAmt(row, 'unitPrice') ?? null,
            totalValue: this.calculateTaxAmt(row, 'totalValue') ?? null,
            serialNumber: row['serialNumber'] ?? null,
            warrantyExpiryDate: row['inWarranty'] === true ? this.convertToTimestamp(row['warrantyExpiryDate']) ?? null : null,
            warrantyPeriod: row['inWarranty'] === true ? row['warrantyPeriod'] ?? null : null,
            warrantyPeriodType: row['inWarranty'] === true ? row['warrantyPeriodType'] ?? null : null,
            warrantyStartDate: row['inWarranty'] === true ? this.convertToTimestamp(row['warrantyStartDate']) ?? null : null,
          })),
        };

        const activityObj = {
          module: 'inventory',
          page: 'stockInwardEntry',
          action: 'create',
          title: `Stock Inward - ${warehouse}`,
        };

        // console.log(importData, 'importData');

        // Save one group at a time (sequentially to avoid refId duplication)
        try {
          const success = await this.bulkImportSave(importData, activityObj, collectionName);
          if (!success) allSuccess = false;
        } catch (err) {
          console.error('Save failed:', err);
          allSuccess = false;
        }
      }
    }
    else {

      for (const row of data) {
        let importData = { ...row };
        let activityObj: any = {};

        switch (pageName) {
          case 'vehicleMaster':
            collectionName = 'vehicleMaster';
            importData['status'] = importData['status'] ?? 'Active';
            importData['vehicleStatus'] =  'Idle';
            importData['vehicleImg'] = "assets/img/vehicleImage.jpg";
            importData['ownershipType'] = importData['ownershipType']?.toString().toUpperCase();
            importData['numberPlate'] = importData['numberPlate']?.replace(/\s/g, '')?.toString().toUpperCase();
            importData['axleConfiguration'] = importData['axleConfiguration']?.toString().toLowerCase() ?? null;
            importData['financeEndDate'] = importData['financeEndDate'] ? this.convertToTimestamp(importData['financeEndDate']) : null;
            importData['financeStartDate'] = importData['financeStartDate'] ? this.convertToTimestamp(importData['financeStartDate']) : null;
            importData['installmentDate'] = importData['installmentDate'] ? this.convertToTimestamp(importData['installmentDate']) : null;
            importData['policyEndDate'] = importData['policyEndDate'] ? this.convertToTimestamp(importData['policyEndDate']) : null;
            importData['policyStartDate'] = importData['policyStartDate'] ? this.convertToTimestamp(importData['policyStartDate']) : null;
            importData['registrationDate'] = importData['registrationDate'] ? this.convertToTimestamp(importData['registrationDate']) : null;
            importData['registrationEndDate'] = importData['registrationEndDate'] ? this.convertToTimestamp(importData['registrationEndDate']) : null;

            const vehicleMasterData = this.getVehicleTypeMaster(importData['makeListId'], importData['modelListId']);
            if (vehicleMasterData) {
              importData['vehicleTypeMaster'] = vehicleMasterData.id ?? null;
              importData['vehicleTypeMasterCategory'] = this.getValueById(vehicleMasterData.categoryId, 'vehicleCategory');
            }

            activityObj = {
              module: 'master',
              page: 'vehicleMaster',
              action: 'create',
              title: importData.numberPlate,
            };
            break;

          case 'vendorMaster':
            collectionName = 'vendorMaster';
            importData['status'] = importData['status'] ?? 'Active';
            importData['vendorName'] = importData['vendorName']?.toString().toUpperCase();
            activityObj = {
              module: 'master',
              page: 'vendorMaster',
              action: 'create',
              title: importData.vendorName,
            };
            break;

          case 'employeeMaster':
            collectionName = 'employeeMaster';
            importData['status'] = importData['status'] ?? 'Active';
            importData['name'] = importData['employeeName']?.toString().trim().toUpperCase();
            importData['employeeCode'] = importData['employeeCode']?.toString().trim().toUpperCase();
            importData['differentAddress'] = importData['differentAddress'] ?? false;
            importData['type'] = 'employee';
            importData['birthDate'] = importData['birthDate'] ? this.convertToTimestamp(importData['birthDate']) : null;
            importData['joinDate'] = importData['joinDate'] ? this.convertToTimestamp(importData['joinDate']) : null;
            importData['profileImg'] = "../assets/img/user/anonymous.png";
            importData['city1'] = importData['city1']?.toString().toUpperCase().trim();
            importData['state1'] = importData['state1']?.toString().toUpperCase().trim();
            importData['city2'] = importData['city2']?.toString().toUpperCase().trim();
            importData['state2'] = importData['state2']?.toString().toUpperCase().trim();
            if (importData['differentAddress'] === true) {
              importData['city2'] = importData['city1']?.toString().toUpperCase().trim();
              importData['state2'] = importData['state1']?.toString().toUpperCase().trim();
              importData['correspondenceAddress'] = importData['permanentAddress'];
              importData['pincode1'] = importData['pincode2'];
            }

            activityObj = {
              module: 'master',
              page: 'employeeMaster',
              action: 'create',
              title: importData.name,
            };
            break;

          case 'documentSchedule':
            collectionName = 'documentSchedule';
            const timePeriod = [
              { value: 1, unit: 'days' },
              { value: 30, unit: 'months' },
              { value: 365, unit: 'years' },
            ];

            importData['lastRenewed'] = importData['lastRenewed'] ? this.convertToTimestamp(importData['lastRenewed']) : null;
            let lastRenew = importData['lastRenewed'] instanceof Timestamp ? importData['lastRenewed']?.toDate() : importData['lastRenewed'];
            let docData = this.documentMaster.find((data: any) => data.id == importData['docMasterId']) ?? null;
            // console.log("docData", docData);
            let periodName = timePeriod.find((data: any) => data.value == docData?.renewalPeriod)?.unit ?? null;
            // console.log("periodName", periodName, docData?.renewalFrequency);
            // console.log("importData['lastRenewed']", importData['lastRenewed']);
            // console.log("lastRenew", lastRenew);

            importData['renewalPeriod'] = Number(docData?.renewalPeriod ?? 1);
            importData['renewalFrequency'] = Number(docData?.renewalFrequency ?? 30);
            importData['type'] = docData?.type ?? null;
            let nextRenewal: any = null;

            // Only add if both frequency and unit are valid
            if (importData['lastRenewed'] && docData?.renewalFrequency && periodName) {
              nextRenewal = moment(lastRenew).add(docData.renewalFrequency, periodName);
            }

            if (nextRenewal && moment.isMoment(nextRenewal)) {
              importData['nextRenewal'] = nextRenewal.toDate();
            }
            else {
              importData['nextRenewal'] = nextRenewal ? this.convertToTimestamp(nextRenewal) : null;
            }

            // console.log("final Import Data", importData);

            let vehicleName = this.vehicleMasterData.find((data: any) => data.id == importData['vehicleId'])?.numberPlate ?? null;
            activityObj = {
              module: 'master',
              page: 'documentSchedule',
              action: 'create',
              title: vehicleName,
            };
            break;


          case 'serviceSchedule':
            collectionName = 'maintenanceSchedule';
            const excelData = { ...row };
            if (excelData['status']) {
              const s = excelData['status'].toString().trim().toLowerCase();
              excelData['status'] = s === 'inactive' ? 'Inactive' : 'Active';
            } else {
              excelData['status'] = 'Active';
            }
            excelData['periodsInTime'] = excelData['periodsInTime']?.toString().toLowerCase().trim() === 'days' ? 'Days'
              : excelData['periodsInTime']?.toString().toLowerCase().trim()=== 'months'
                ? 'Months'
                : excelData['periodsInTime']?.toString().toLowerCase().trim() === 'years'
                  ? 'Years'
                  : null;
            excelData['priority'] =   excelData['priority']?.toString().toLowerCase().trim() === 'high' ? 'High'
                  : excelData['priority']?.toString().toLowerCase().trim() === 'low'
                    ? 'Low'
                    : excelData['priority']?.toString().toLowerCase().trim()  === 'medium'
                      ? 'Medium'
                      : null ;
            excelData['lastPerformedDate'] = excelData['lastPerformedDate']
              ? this.convertToTimestamp(excelData['lastPerformedDate'])
              : null;

            const lastDate =
              excelData['lastPerformedDate'] instanceof Timestamp
                ? excelData['lastPerformedDate'].toDate()
                : excelData['lastPerformedDate'];

            let nextDueDate = null;

            if (
              lastDate &&
              excelData['frequencyInTime'] &&
              excelData['periodsInTime'] 
            ) {


              nextDueDate = moment(lastDate).add(
                Number(excelData['frequencyInTime']),
                excelData['periodsInTime'].toString().toLowerCase() // days | months | years
              );
            }

            excelData['nextDueDate'] =  excelData['nextDueDate'] ?  this.convertToTimestamp(excelData['nextDueDate']) : nextDueDate
              ? this.convertToTimestamp(nextDueDate.toDate())
              : null;
            //console.log(excelData);
            importData = {
              status: excelData['status'],
              selectedItems: [{
                frequencyInKm: excelData['frequencyInKm'] ?? null,
                frequencyInTime: excelData['frequencyInTime'] ?? null,
                frequencyInTimeType:excelData['periodsInTime']?? null,
                itemName: excelData['itemName'] ,
                lastPerformedDate: excelData['lastPerformedDate'] ?? null,
                lastPerformedKms: excelData['lastPerformedKms'] ?? null,
                nextDueDate: excelData['nextDueDate'] ?? null,
                nextDueKms: excelData['nextDueKms'] ?? null,
                priorityLevel: excelData['priority'] ?? null,

              }],
              selectedVehicle: excelData['selectedVehicle'] 
            }
            const vehicleNo =
              this.allVehicleMasterData.find(
                (v: any) => v.id === excelData['selectedVehicle'] 
              )?.numberPlate ?? 'Maintenance';


            activityObj = {
              module: 'maintenance',
              page: 'serviceSchedule',
              action: 'create',
              title: vehicleNo,
            };

            break;



          case 'driverMaster':
            collectionName = 'employeeMaster';
            importData['status'] = importData['status'] ?? 'Active';
            importData['name'] = importData['driverName']?.toString().trim().toUpperCase();
            importData['employeeCode'] = importData['employeeCode']?.toString().toUpperCase();
            importData['differentAddress'] = importData['differentAddress'] ?? false;
            importData['type'] = 'driver';
            importData['birthDate'] = importData['birthDate'] ? this.convertToTimestamp(importData['birthDate']) : null;
            importData['joinDate'] = importData['joinDate'] ? this.convertToTimestamp(importData['joinDate']) : null;
            importData['validTill'] = importData['validTill'] ? this.convertToTimestamp(importData['validTill']) : null;
            importData['issueDate'] = importData['issueDate'] ? this.convertToTimestamp(importData['issueDate']) : null;
            importData['profileImg'] = "../assets/img/user/anonymous.png";
            importData['city1'] = importData['city1']?.toString().toUpperCase().trim();
            importData['state1'] = importData['state1']?.toString().toUpperCase().trim();
            importData['city2'] = importData['city2']?.toString().toUpperCase().trim();
            importData['state2'] = importData['state2']?.toString().toUpperCase().trim();
            if (importData['differentAddress'] === true) {
              importData['city2'] = importData['city1']?.toString().toUpperCase().trim();
              importData['state2'] = importData['state1']?.toString().toUpperCase().trim();
              importData['correspondenceAddress'] = importData['permanentAddress'];
              importData['pincode1'] = importData['pincode2'];
            }

            activityObj = {
              module: 'master',
              page: 'employeeMaster',
              action: 'create',
              title: importData.name,
            };
            break;

          case 'vehicleTypeMaster':
            collectionName = 'vehicleTypeMaster';
            importData['status'] = importData['status'] ?? 'Active';
            importData['driverAxle'] = typeof importData['driverAxle'] === 'string'
              ? importData['driverAxle'].split(',').map(item => item.trim())
              : [];


            if (importData['vehicleFuelType'] === null) {
              const fuelType = this.fuelTypes.find((x: any) => x.id === importData['fuelTypeId'])?.value ?? '';
              importData['vehicleFuelType'] = ['Diesel', 'Petrol'].includes(fuelType) ? 'Ltr' :
                fuelType === 'CNG' ? 'Kg' :
                  fuelType === 'Electric' ? 'Kw' : '';
            }


            modelUpdates.push({
              collection: 'vehicleModel',
              id: row['modelId'],
              data: { makeId: row['makeId'] }
            });


            delete importData['modelId_Exist'];

            activityObj = {
              module: 'master',
              page: 'vehicleTypeMaster',
              action: 'create',
              title: 'vehicleTypeMaster',
            };
            break;

          case 'tyreEntry':
            collectionName = 'tyreEntry';
            importData['status'] = importData['locationType'] === 'warehouse' ? "InStock" : "Mounted";
            importData['tyreStatus'] = importData['tyreStatus'] ?? 'Active';
            importData['tyreImg'] = "assets/img/tyre/unmount.png";
            importData['purchaseDate'] = importData['purchaseDate'] ? this.convertToTimestamp(importData['purchaseDate']) : null;
            importData['tyreId'] = importData['tyreId'].toString();
            importData['isRFIDAssign'] = false;
            if(importData['locationType']?.toString().toLowerCase().trim()==='vehicle'){
             
              const mountData: any = {
                axle: importData['axel']??'',
                position: importData['position']??'',
                status: 'mount',
                tyreId: ''
              }
              importData['axleTyresPosition']=[mountData];
            }
           
            delete importData['axel'];  delete importData['position'];
            delete importData['entryType'];
            //  if (row['modelId_Exist'] === false) {
            modelUpdates.push({
              collection: 'tyreModals',
              id: row['modelId'],
              data: { tyreBrandId: row['brandId'] }
            });
            //  }

            delete importData['modelId_Exist'];

            activityObj = {
              module: 'master',
              page: 'tyreEntry',
              action: 'create',
              title: importData.tyreId,
            };
            break;

          case 'tyreSize':
            collectionName = 'tyreSize';
            importData['status'] = importData['status'] ?? 'Active';
            importData['tyreConstruction'] = importData['tyreConstruction']?.toLowerCase();

            activityObj = {
              module: 'master',
              page: 'tyreSize',
              action: 'create',
              title: importData['sizeCode'],
            };
            break;



          case 'partMaterial':
            collectionName = 'partMaterialMaster';

            importData['status'] =
              importData['status']
                ? importData['status'].toString().trim().toLowerCase() === 'active'
                  ? 'Active'
                  : 'Inactive'
                : 'Active';

            importData['partName'] = importData['partName']?.toString().trim().toUpperCase();
            importData['manufacturerName'] = importData['manufacturerName'] ?? null;
            importData['partNo'] = importData['partNo'] ?? null;
            importData['modelNo'] = importData['modelNo'] ?? null;
            importData['description'] = importData['description'] ?? null;
            importData['upc'] = importData['upc'] ?? null;
            importData['hsnCode'] = importData['hsnCode'] ?? null;
            importData['gstPercentage'] = importData['gstPercentage'] ?? null;
            importData['warranty'] = importData['warranty'] ?? false;
            importData['warrantyPeriod'] = importData['warrantyPeriod'] ?? null;
            importData['stockMaintain'] = importData['stockMaintain'] ?? false;
            importData['minStock'] = importData['minStock'] ?? null;
            importData['partImg'] = "../assets/img/user/anonymous.png";

            activityObj = {
              module: 'master',
              page: 'partMaterial',
              action: 'create',
              title: importData['partName'],
            };
            break;


          case 'maintenanceCategory':
            collectionName = 'serviceCategoryMaster';

            importData['status'] = importData['status'] ?? 'Active';

            importData['categoryName'] =
              importData['categoryName']?.toString().trim().toUpperCase();

            importData['description'] =
              importData['description'] ?? null;

            importData['fault'] = Boolean(importData['fault']);
            importData['service'] = Boolean(importData['service']);
            importData['inspection'] = Boolean(importData['inspection']);


            activityObj = {
              module: 'master',
              page: 'maintenanceCategory',
              action: 'create',
              title: importData['categoryName'],
            };
            break;


          case 'serviceItem':
            collectionName = 'serviceItemMaster';
            // Status default
            importData['status'] = importData['status']?.toString().trim().toLowerCase() === 'inactive' ? 'Inactive' : 'Active';


            // Service Item Name (UI / Excel jo bhi type kare)
            // Service Item Name (Excel / UI)
            importData['itemName'] =
              importData['itemName']
                ? importData['itemName'].toString().trim().toUpperCase()
                : importData['serviceItemName']
                  ? importData['serviceItemName'].toString().trim().toUpperCase()
                  : null;

            // UI-only key remove
            delete importData['serviceItemName'];


            // Description
            importData['description'] =
              importData['description'] ?? null;



            // UI-only field remove
            delete importData['categoryName'];


            // -----------------------------
            // SERVICE FREQUENCY
            // -----------------------------
            importData['timeInterval'] =
              importData['timeInterval'] ?? null;

            importData['every'] =
              importData['every'] ?? null;

            importData['kmsInterval'] =
              importData['kmsInterval'] ?? null;

            activityObj = {
              module: 'master',
              page: 'serviceItem',
              action: 'create',
              title: importData['itemName'],
            };
            break;


          case 'labourJobMaster':
            collectionName = 'labourJobMaster';

            importData['jobName'] =
              importData['jobName']
                ?.toString()
                .trim()
                .toUpperCase();

            importData['labourCost'] =
              importData['labourCost'] != null
                ? Number(importData['labourCost'])
                : null;

            importData['taxPer'] =
              importData['taxPer'] != null
                ? Number(importData['taxPer'])
                : 0;

            importData['estimationTime'] =
              importData['estimationTime'] != null
                ? Number(importData['estimationTime'])
                : null;

            importData['description'] =
              importData['description'] ?? null;

            importData['status'] =
              importData['status']
                ?.toString()
                .trim()
                .toLowerCase() === 'inactive'
                ? 'Inactive'
                : 'Active';

            activityObj = {
              module: 'master',
              page: 'labourJobMaster',
              action: 'create',
              title: importData['jobName'],
            };

            break;


        }


        savePromises.push(
          this.bulkImportSave(importData, activityObj, collectionName)
            .then(savedId => {
              //save id for later use
              if (savedId && pageName === 'tyreEntry') {
                tyreResults.push({
                  row: importData,
                  savedId
                });
              }
              if (!savedId) allSuccess = false;
              return !!savedId;
            })
            .catch(err => {
              console.error("Save failed:", err);
              allSuccess = false;
              return false;
            })
        );
        
      }
    }

    await Promise.all(savePromises);


    //  Perform batch update for all modelIds (vehicleModel / tyreModals)
    for (const update of modelUpdates) {
      try {
        await this.backendService.updateSpecificKey(update.collection, update.id, update.data);
      } catch (err) {
        console.error(`Update failed for ${update.collection} (${update.id}):`, err);
        allSuccess = false;
      }
    }

    const mountPromises = tyreResults
    .filter(res => res.row.locationType.toString().toLowerCase().trim() === 'vehicle')
    .map(res => {
      const { row, savedId } = res;
      let obj1 :any = {
        vehicleId: row.tyreLocation ?? '',
        tyreId: savedId,
        axle: row.axleTyresPosition?.[0]?.axle  ?? '',
        treadPosition: row.axleTyresPosition?.[0]?.position ?? '',
        status: 'mount',
        locationId: 'treadPosition',
        unmountLocationType: '',
        unmountReason: '',
        currentTime: this.convertToUnixTimestamp(new Date())
      };
      const tyreMountUnmountEntryObj = {
        axleConfiguration: [obj1],
        tyreStatus: 'mount',
        mountUnmountDate: new Date(),
        notes: '',
        technician: '',
        mileage: 0,
        labourCost: 0,
        vehicleId: row.tyreLocation ?? '',
        tyreId: savedId,          //  Firestore ID
        vehicle: row.tyreLocation ?? '',
        tyre: savedId,
        treadPosition:  '',
        id: ''
      };
  
      return this.tyreMountUnmountservice.createTyreMountUnmount(tyreMountUnmountEntryObj)
        .then(() => {
          const tyreHistory = {
            activity: {
              moduleName: 'Tyre',
              pageName: 'Tyre Mount UnMount',
              action: 'create',
              date: tyreMountUnmountEntryObj.mountUnmountDate,
              AxlePosition: row.axleTyresPosition?.[0]?.axle  ?? '',             
              treadPosition: row.treadPosition ?? null,
              deadAxleKMs: 0,
              driveAxleKMs: 0,
              timestamp: new Date(),
            },
            vehicleId: row.tyreLocation ?? null,
            tyreId: savedId,
          };
  
          return this.odometerService.manageVehicleTyreRunning(
            tyreHistory,
            'MountRecord'
          );
        });
    });
  
  await Promise.all(mountPromises);

    return allSuccess;
  }



  convertToTimestamp(dateInput: string | Date): Timestamp {
    let parsedDate: Date;

    if (typeof dateInput === 'string') {
      // Try to parse "dd/mm/yyyy"
      if (dateInput.includes('/')) {
        const [day, month, year] = dateInput.split('/');
        parsedDate = new Date(`${year}-${month}-${day}`);
      }
      else if (dateInput.includes('-')) {
        const [day, month, year] = dateInput.split('-');
        parsedDate = new Date(`${year}-${month}-${day}`);
      } else {
        // Try parsing it as a full date string
        parsedDate = new Date(dateInput);
      }
    } else if (dateInput instanceof Date) {
      parsedDate = dateInput;
    } else {
      throw new Error('Invalid date format');
    }

    if (isNaN(parsedDate.getTime())) {
      throw new Error('Invalid date value');
    }

    return Timestamp.fromDate(parsedDate);
  }
  calculateTaxAmt(row: any, fieldName: any) {
    let data: any = null;
    const cost = parseFloat(row['cost']) || 0;
    const percentage = parseFloat(row['taxPer']) || 0;
    const qtyReceived = parseFloat(row['qtyReceived']) || 0;

    const taxAmt = ((cost * qtyReceived) * (percentage / 100));

    const totalAmt = (cost * qtyReceived) + taxAmt;

    const unitPrice = qtyReceived > 0 ? (totalAmt / qtyReceived) : 0;
    if (fieldName === "taxAmt") { data = taxAmt.toFixed(2); }
    if (fieldName === "totalValue") { data = totalAmt.toFixed(2) }
    if (fieldName === "unitPrice") { data = unitPrice.toFixed(2) }


    return data;



  }


  getIdByValue(value: any, fieldType: any, pageName: any) {
    // console.log(fieldType,pageName)
    let documentId: any = null;
    if (fieldType.collectionRef === 'vehicleMake' && value) {
      documentId = this.vehicleMake.find((res: any) => res.value.trim().toLowerCase() === value.trim().toLowerCase())?.id ?? null
      // console.log('vehicleMake', documentId)
    }
    else if (fieldType.collectionRef === 'vehicleModel' && value) {
      documentId = this.vehicleModel.find((res: any) => res.value.trim().toLowerCase() === value.trim().toLowerCase())?.id ?? null
      // console.log('vehicleModel', documentId)
    }
    else if (fieldType.collectionRef === 'location' && value) {
      if (pageName === "tyreEntry" || pageName === "stockInwardEntry") {
        documentId = this.filteredLoactionMaster.find((res: any) => res.locationName.toLowerCase().trim() === value.toLowerCase().trim())?.id ?? null

      }

      else {
        documentId = this.loactionMaster.find((res: any) => res.locationName.toLowerCase().trim() === value.toLowerCase().trim())?.id ?? null
      }
      // console.log('location', documentId)
    }
    else if (fieldType === 'classOfVehicleId' && value) {
      documentId = this.classOptions.find((res: any) => res?.value?.toLowerCase()?.trim() === value?.toLowerCase()?.trim())?.id ?? null
      // console.log('classOfVehicleId', documentId)
    }
    else if (fieldType === 'issueAuth' && value) {
      documentId = this.issueAuths.find((res: any) => res?.value?.toLowerCase()?.trim() === value?.toLowerCase()?.trim())?.id ?? null
      // console.log('issueAuth', documentId)
    }
    else if (fieldType.collectionRef === 'tyreSize' && value) {
      documentId = this.tyreSizes.find((res: any) => res?.sizeCode?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'documentMaster' && value) {
      documentId = this.documentMaster.find((res: any) => res?.title?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'DocumentType' && value) {
      documentId = this.documentType.find((res: any) => res?.value?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'vehicleMaster' && value) {
      if (pageName === "tyreEntry") {
        documentId = this.vehicleMasterData.find((res: any) => res.numberPlate.toLowerCase().trim() === value.toLowerCase().trim())?.id ?? null

      }
      // else if(pageName === "documentSchedule") {
      //   documentId = this.vehicleMasterData.find((res: any) => res.numberPlate.toLowerCase().trim() === value.toLowerCase().trim())?.id ?? null
      // }
      else {
        documentId = this.vehicleMasterData.find((res: any) => res.numberPlate.toLowerCase().trim() === value.toLowerCase().trim())?.id ?? null

      }
      // console.log('location', documentId)
    }
    else if (fieldType.collectionRef === "fuelTypes" && value) {
      documentId = this.fuelTypes.find((x: any) => x.value?.toLowerCase()?.trim() === value?.toLowerCase()?.trim())?.id;
    }
    else if (fieldType.collectionRef === 'vendorMaster' && value) {
      documentId = this.vendorMasterData.find((res: any) => res?.vendorName?.toLowerCase()?.trim() === value?.toLowerCase()?.trim())?.id ?? null
      // console.log('vendorMaster', documentId)
    }
    else if (fieldType.collectionRef === 'vendorServices' && value) {
      documentId = this.vendorServices.find((res: any) => res?.key?.toLowerCase().trim() === value?.toLowerCase().trim())?.value ?? null
    }
    else if (fieldType.collectionRef === 'partMaterialMaster' && value) {
      documentId = this.partMasterData.find((res: any) => res?.partName?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'partMake' && value) {
      documentId = this.partMakeData.find((res: any) => res?.value?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'partModel' && value) {
      documentId = this.partModelData.find((res: any) => res?.value?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'employeeMaster' && value) {
      documentId = this.empData.find((res: any) => res?.name?.toLowerCase().trim() === value?.toLowerCase().trim())?.id ?? null
    }
    else if (fieldType.collectionRef === 'serviceCategoryMaster' && value) {
      const categoryName = value.toString().trim().toUpperCase();

      documentId = this.serviceCategoryMaster
        ?.find(
          (res: any) =>
            res?.categoryName?.toString().trim().toUpperCase() === categoryName
        )?.id ?? null;
    }
    else if (fieldType.collectionRef === 'serviceItemMaster' && value) {
      const itemName = value.toString().trim().toUpperCase();
      documentId =
        this.serviceItemMaster
          ?.find(
            (res: any) =>
              res?.itemName?.toString().trim().toUpperCase() === itemName
          )?.id ?? null;
    }


    return documentId;
  }

  getVehicleTypeMaster(makeId: any, modelId: any) {
    let data = this.vehicleTypeMaster.find((res: any) => res.makeId === makeId && res.modelId === modelId)
    // console.log(data, ':vehicleType', 'makeid:', makeId, 'modelId:', modelId)
    return data
  }

  getValueById(id: any, fieldType: any) {
    let value: any = null;
    if (fieldType === 'vehicleCategory' && id) {
      value = this.vehicleCategories.find((res: any) => res.id.trim() === id.trim())?.value ?? null
      // console.log('vehicleCategory', value)
    }
    else if (fieldType === 'partMaterialMaster' && id) {
      value = this.partMaster.find((res: any) => res?.id.trim() === id.trim())?.partName ?? ''
    }
    else if (fieldType === 'partMake' && id) {
      value = this.partMake.find((res: any) => res?.id.trim() === id.trim())?.value ?? ''
    }
    else if (fieldType === 'partModel' && id) {
      value = this.partModel.find((res: any) => res?.id.trim() === id?.trim())?.value ?? ''
    }
    else if (fieldType === 'empolyeeMaster' && id) {
      value = this.receivedByEmp.find((res: any) => res?.id?.trim() === id?.trim())?.name ?? ''
    }
    else if (fieldType === 'location' && id) {
      value = this.warehouseLocationData.find((res: any) => res?.id?.trim() === id?.trim())?.locationName ?? ''
    }

    return value;
  }


  async createCustomField(value: string, collectionName: string, row: any, fieldName: string) {//,extraData:any
    let param: any = {};
    // console.log(row);
    if (collectionName === "cityStateLists") {
      let state = '';
      let city = '';

      // Determine city/state based on the field name
      if (fieldName === 'city1') {
        city = row['Correspondence City']?.toString().trim().toUpperCase() || '';
        state = row['Correspondence State']?.toString().trim().toUpperCase() || '';
      } else if (fieldName === 'city2') {
        city = row['Permanent City']?.toString().trim().toUpperCase() || '';
        state = row['Permanent State']?.toString().trim().toUpperCase() || '';
      } else if (fieldName === 'city') {
        city = row['City']?.toString().trim().toUpperCase() || '';
        state = row['State']?.toString().trim().toUpperCase() || '';
      }

      // If state is empty, skip creation
      if (!state || !city) {
        return null;
      }

      param = {
        collection: collectionName,
        state: state,
        city: city,
        isSampleMode: 'both'
      };
    }
    else if (collectionName === "partMaterialMaster") {


      param = {
        partName: value.toString().trim().toUpperCase(),
        isSampleMode: this.backendService.isSampleMode.value.isSampleMode,
        description: row['Description']?.toString().trim() ?? null,
        gstPercentage: row['TaxPercentage']?.toString().trim() ?? null,
        hsnCode: row['HSN Code']?.toString().trim() ?? null,
        manufacturerName: null,
        minStock: null,
        modelNo: null,
        partImg: "../assets/img/user/anonymous.png",
        partNo: "",
        status: "Active",
        stockMaintain: false,
        uomId: null,
        upc: null,
        warranty: false,
        warrantyKms: null,
        warrantyPeriod: null,
        warrantyPeriodType: null,
        warrantyType: null


      }
    }
    else if (collectionName === "serviceCategoryMaster") {
      param = {
        categoryName: value,
        description: null,
        fault: false,
        service: true,
        inspection: false,
        status: 'Active',
        isSampleMode: this.backendService.isSampleMode.value.isSampleMode
      }
    }

    else {
      param = {
        collection: collectionName,
        value: value.toString().trim().toUpperCase(),
        isSampleMode: 'both'
      };
    }

    const newField = await this.backendService.addOption(collectionName, param);
    return newField;
  }

  async getDataByValue(value: string, collectionName: string, row: any, fieldName: any) {
    // console.log(fieldName, row, value);
    let queries: any = [];
    let state = ''; let city = '';
    if (collectionName === 'cityStateLists') {
      if (fieldName === "city1") {
        state = row['Correspondence State']?.toString().trim().toUpperCase() ?? '';
        city = row['Correspondence City']?.toString().trim().toUpperCase() ?? '';
      } else if (fieldName === 'city2') {
        state = row['Permanent State']?.toString().trim().toUpperCase() ?? '';
        city = row['Permanent City']?.toString().trim().toUpperCase() ?? '';
      }
      else if (fieldName === 'city') {
        state = row['State']?.toString().trim().toUpperCase() ?? '';
        city = row['City']?.toString().trim().toUpperCase() ?? '';
      }
      if (!state) {
        return [];
      }
      else {
        queries = [where("city", "==", city),
        where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
      }


    }

    else if (collectionName === "partMaterialMaster") {
      queries = [where("partName", "==", value.toString().toUpperCase()),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }

    else if (collectionName === "serviceCategoryMaster") {
      queries = [where("categoryName", "==", value.toString().toUpperCase()),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    else {
      queries = [where("value", "==", value.toString().toUpperCase()),
      where("isSampleMode", "in", [this.backendService.isSampleMode.value.isSampleMode, 'both'])];
    }
    const documents$ = this.backendService.getCollection(collectionName, queries);
    return await firstValueFrom(documents$); // Await as a Promise
  }


  async bulkImportSave(
    formData: any,
    activityObj: any,
    collectionName: string
  ): Promise<string | null> {
  
    if (collectionName === "stockInwardEntry") {
      const data = await this.docService.docAllocation(
        'stockInward',
        formData.refDate
      );
      formData.refId = data;
  
      if (formData?.parts) {
        formData.parts = await this.inventoryService.checkAvailableStock(formData);
      }
    }
  
    Object.keys(formData).forEach(
      key => formData[key] === undefined && delete formData[key]
    );
  
    try {
      const documentReference: DocumentReference =
        await this.backendService.addDocumentNew(
          collectionName,
          formData,
          activityObj
        );
  
      // ---------- POST SAVE (ONLY FOR STOCK INWARD) ----------
      if (collectionName === "stockInwardEntry") {
        try {
          const docSnapshot = await getDoc(documentReference);
          if (docSnapshot.exists()) {
            const dataWithId: any = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };
  
            await this.inventoryService.addPartStockSerialNumberWithoutCondition(
              dataWithId?.parts,
              dataWithId?.warehouse,
              'create'
            );
            await this.inventoryService.addPartLedger(dataWithId, 'create');
            await this.inventoryService.updatePOPartsFlag(formData.parts, []);
          }
        } catch (error) {
          console.error('Error in post-save processing:', error);
        }
      }
  
      //  IMPORTANT: RETURN SAVED DOCUMENT ID
      return documentReference.id;
  
    } catch (error) {
      console.error('Error while importing data:', error);
      this.toasterService.showToasterWithAction(
        'Data Import Failed',
        'Ok'
      );
      return null;
    }
  }
  




  convertToUnixTimestamp(date: Date): { seconds: number, nanoseconds: number } {
    const seconds = Math.floor(date.getTime() / 1000);
    const nanoseconds = date.getMilliseconds() * 1_000_000;
    return { seconds, nanoseconds };
  }
  update(pageName: any) {



  }

  normalizeYesNo(value: any): boolean | null {
    if (value === null || value === undefined) return null;

    const v = value.toString().trim().toLowerCase();

    if (v === 'yes') return true;
    if (v === 'no') return false;

    return null; // invalid input
  }

  checkInvalidData(formValue: any, data: any[], fieldName: string): boolean {
    if (formValue && fieldName) {
      const normalizedInput = String(formValue).trim().toLowerCase();

      const result = !data.some((option: any) => {
        const fieldValue = option?.[fieldName];
        return (
          fieldValue &&
          String(fieldValue).trim().toLowerCase() === formValue.trim().toLowerCase()
        );
      });

      return result; // true = invalid, false = valid
    }
    return false;
  }

  async updateValidation(pageName: any) {
    try {
      let data: any = [];
      data = this.dataObjs["labourJobMasterValidations"];
      //data= this.dataObjs["employeeMasterValidations"];
      //       driverMasterValidations
      // employeeMasterValidations
      // tyreEntryValidations
      // tyreSizeValidations
      // vehicleMasterValidations
      // vehicleTypeMasterValidations
      // vendorMasterValidations

      await this.backendService
        .updateImportValidationCollection("validations", "labourJobMasterValidations", data);

      return true;
    } catch (error) {
      console.error('error while updating', error);
      return false;
    }
  }

  dataObjs: { [key: string]: { [key: string]: ValidationConfig } } = {
    // Vehicle Master Fields
    "vehicleMasterValidations": {

      "Licence Plate Number": {
        fieldName: "numberPlate",
        fieldType: {
          collectionRef: "vehicleMaster",
          type: "Unique Key"
        },
        required: true
      },
      "Location": {
        fieldName: "locationId",
        fieldType: {
          collectionRef: "location",
          foreignKeyRefCollection: "location",
          type: "Foreign Key",

        },
        required: true,
        saveAsId: true
      },
      "Make": {
        fieldName: "makeListId",
        fieldType: {
          collectionRef: "vehicleMake",
          foreignKeyRefCollection: "vehicleTypeMaster",
          type: "Foreign Key",
        }
        , required: true,
        saveAsId: true
      },
      "Model": {
        fieldName: "modelListId",
        fieldType: {
          collectionRef: "vehicleModel",
          foreignKeyRefCollection: "vehicleTypeMaster",
          type: "Foreign Key",

        },
        required: true,
        saveAsId: true
      },
      "Ownership Type": {
        fieldName: "ownershipType",
        fieldType: {
          type: "static",
        },
        required: true,
        staticDropdown: true
      },
      "Year of Manufacture": {
        fieldName: "yearOfManufacture",
        required: true,
        dataType: "number"
      },
      "Color": {
        fieldName: "color",
      },
      "Engine Number": {
        fieldName: "engineNum",
      },

      "Finance Provider": {
        fieldName: "financeProvider",
        fieldType: {
          collectionRef: "financeProviders",
          type: "custom",

        },
        saveAsId: false
      },
      "Insurance Provider": {
        fieldName: "insuranceProvider",
        fieldType: {
          collectionRef: "insuranceProvider",
          type: "custom",

        },
        saveAsId: false
      },


      // Vehicle-related Additional Fields
      "status": { fieldName: "status" },
      "Vehicle Type": { fieldName: "vehicleTypeMaster" },
      "Vehicle Status": { fieldName: "vehicleStatus" },
      "Vehicle Image": { fieldName: "vehicleImg" },
      "Chasis Number": { fieldName: "chasisNum" },
      "Distance at Acquisition": { fieldName: "distAtAcquisition" },
      "Down Payment": { fieldName: "downPayment" },
      "Fast Tag Number": { fieldName: "fastTagNum" },
      "Finance Cost": { fieldName: "financeCost" },
      "Finance End Date": { fieldName: "financeEndDate" },
      "Finance Start Date": { fieldName: "financeStartDate" },
      "Installment Amount": { fieldName: "installmentAmt" },
      "Installment Count": { fieldName: "installmentCount" },
      "Installment Date": { fieldName: "installmentDate" },
      "Insurance Agent": { fieldName: "insuranceAgent" },
      "Insurance Agent Contact Number": { fieldName: "insuranceAgentNum" },
      "Interest Rate": { fieldName: "interestRate" },
      "Owner Address": { fieldName: "ownerAddr" },
      "Owner Contact Number": { fieldName: "ownerContactNum" },
      "Owner Name": { fieldName: "ownerName" },
      "Policy End Date": { fieldName: "policyEndDate" },
      "Insurance Policy Number": { fieldName: "policyNum" },
      "Policy Premium ": { fieldName: "policyPremium" },
      "Policy Start Date": { fieldName: "policyStartDate" },
      "Purchase Cost": { fieldName: "purchaseCost" },
      "Registration Date": { fieldName: "registrationDate" },
      "Registration End Date": { fieldName: "registrationEndDate" },
      "Registration Number": { fieldName: "registrationNum" },
      "ReminderSentTo": { fieldName: "reminderSentTo" },
      "RTO Authority": { fieldName: "rtoAuth" },
    },

    "employeeMasterValidations": {


      "Employee Name": {
        fieldName: "employeeName",
        fieldType: {
          collectionRef: "employeeMaster",
          type: "Unique Key"
        },
        required: true,
        maxLength: 50
      },



      "Employee Code": {
        fieldName: "employeeCode",
        fieldType: {
          collectionRef: "employeeMaster",
          type: "Unique Key"
        },
        required: true
      },
      "Department": {
        fieldName: "departmentId",
        fieldType: {
          collectionRef: "employeeDepartment",
          foreignKeyRefCollection: "employeeDepartment",
          type: "custom",

        },
        required: true,
        saveAsId: true
      },
      "Designation": {
        fieldName: "designationId",
        fieldType: {
          collectionRef: "employeeDesignation",
          foreignKeyRefCollection: "employeeDesignation",
          type: "custom",

        },
        required: true,
        saveAsId: true
      },
      "Birth Date": {
        fieldName: "birthDate",
        dataType: "Date",
        required: true
      },
      "Email Id": {
        fieldName: "emailId",
        dataType: "email",
        pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$",
        required: true
      },
      "Join Date": {
        fieldName: "joinDate",
        condition: [
          {
            "conditionField": "[Join Date]",
            "conditionValue": "[Birth Date]",
            "conditionalOperator": ">"
          },
          {
            "conditionField": "[Birth Date]",
            "conditionValue": "18",
            "conditionalOperator": ">"
          }
        ],
        "required": true
      },
      "Location": {
        fieldName: "locationId",
        fieldType: {
          collectionRef: "location",
          foreignKeyRefCollection: "location",
          type: "Foreign Key",

        },
        required: true
      },
      "Correspondence Address": {
        fieldName: "correspondenceAddress",
        required: true
      },
      "Correspondence City": {
        fieldName: "city1",
        fieldType: {
          collectionRef: "cityStateLists",
          type: "custom",
        },
        required: true
      },
      "Correspondence State": {
        fieldName: "state1",
        fieldType: {
          collectionRef: "cityStateLists",
          foreignKeyRefCollection: "cityStateLists",
          type: "Foreign Key",
        },
        required: true
      },
      "Correspondence Pincode": {
        fieldName: "pincode1",
        dataType: "number",
        maxLength: "6",
        pattern: "^[1-9]\\d{5}$",
        required: true
      },
      "Permanent Address": {
        fieldName: "permanentAddress",
        required: false
      },
      "Permanent City": {
        fieldName: "city2",
        fieldType: {
          collectionRef: "cityStateLists",
          type: "custom",
        },
        required: false
      },
      "Permanent State": {
        fieldName: "state2",
        fieldType: {
          collectionRef: "cityStateLists",
          foreignKeyRefCollection: "cityStateLists",
          type: "Foreign Key",
        },
        required: false
      },
      "Permanent Pincode": {
        fieldName: "pincode2",
        required: false
      },
      "Primary Contact Number": {
        fieldName: "contactNumber1",
        pattern: "^(\\+91|91)?[6-9]\\d{9}$",
        required: true
      },
      "Alternate Contact Number": {
        fieldName: "contactNumber2",
        required: false
      },
      "kin Name": {
        fieldName: "kinName",
        required: false,

      },
      "Relationship with Name": {
        fieldName: "kinRelation",
        required: false,

      },
      "Kin Contact": {
        fieldName: "kinContact",
        required: false,
      }


    },
    "vendorMasterValidations": {

      "Vendor Name": {
        fieldName: "vendorName",
        fieldType: {
          collectionRef: "vendorMaster",
          type: "Unique Key"
        },
        required: true,
        maxLength: 50
      },
      "Contact Person": {
        fieldName: "contactPerson",
        required: false,
        maxLength: 50
      },
      "Vendor Service": {
        fieldName: "vendorService",
        fieldType: {
          collectionRef: "vendorServices",
          foreignKeyRefCollection: "vendorServices",
          type: "custom",

        },
        required: true,
        saveAsId: true
      },
      "status": { fieldName: "status" },
      "Email Id": {
        fieldName: "primaryEmailId",
        required: false
      },
      "Alternate Email Id": {
        fieldName: "alternateEmailId",
        required: false
      },

      "Address": {
        fieldName: "address",
        required: true
      },
      "City": {
        fieldName: "city",
        fieldType: {
          collectionRef: "cityStateLists",
          type: "custom",
        },
        required: true
      },
      "State": {
        fieldName: "state",
        fieldType: {
          collectionRef: "cityStateLists",
          foreignKeyRefCollection: "cityStateLists",
          type: "Foreign Key",
        },
        required: true
      },
      "Pincode": {
        fieldName: "pincode",
        dataType: "number",
        maxLength: "6",
        pattern: "^[1-9]\\d{5}$",
        required: true
      },
      "Parmenent Address": {
        fieldName: "permanentAddress",
        required: true
      },
      "Primary Contact Number": {
        fieldName: "primaryContactNumber",
        pattern: "^(\\+91|91)?[6-9]\\d{9}$",
        required: true
      },
      "Alternate Contact Number": {
        fieldName: "alternateContactNumber",
        required: false
      },
      "Website": {
        fieldName: "website",
        required: false,

      },
      "GST Number": {
        fieldName: "gstNumber",
        required: false,

      },
      "PAN number": {
        fieldName: "panNumber",
        required: false,
      }


    },
    "driverMasterValidations": {

      "Driver Name": {
        fieldName: "driverName",
        fieldType: {
          collectionRef: "employeeMaster",
          type: "Unique Key"
        },
        required: true,
        maxLength: 50
      },

      "Driver Code": {
        fieldName: "employeeCode",
        fieldType: {
          collectionRef: "employeeMaster",
          type: "Unique Key"
        },
        required: true
      },
      "Referral Name": {
        fieldName: "referralName",
        required: false,
      },
      "Profile Img": {
        fieldName: "profileImg",
        required: false
      },
      "Birth Date": {
        fieldName: "birthDate",
        dataType: "Date",
        required: true
      },
      "Issuance Date": {
        fieldName: "issueDate",
        dataType: "Date",
        required: true
      },
      "Valid Till Date": {
        fieldName: "validTill",
        dataType: "Date",
        required: true
      },
      "Email Id": {
        fieldName: "emailId",
        required: true
      },
      "Join Date": {
        fieldName: "joinDate",
        condition: [
          {
            "conditionField": "[Join Date]",
            "conditionValue": "[Birth Date]",
            "conditionalOperator": ">"
          },
          {
            "conditionField": "[Birth Date]",
            "conditionValue": "18",
            "conditionalOperator": ">"
          }
        ],
        "required": true
      },
      "Referral Contact": {
        fieldName: "referralContact",
        // fieldType: {
        //   collectionRef: "location",
        //   foreignKeyRefCollection: "location",
        //   type: "Foreign Key",

        // },
        // dataType: "number",
        required: false
      },
      "Class Of Vehicle": {
        fieldName: "classOfVehicleId",
        fieldType: {
          collectionRef: "vehicleClass",
          type: "custom",

        },
        saveAsId: true,
        required: true
      },
      "Issuing Authority": {
        fieldName: "issuingAuthorityId",
        fieldType: {
          collectionRef: "employeeIssueAuthority",
          type: "custom",

        },
        saveAsId: true,
        required: true
      },
      "Licence Number": {
        fieldName: "licenceNo",
        required: true,
        pattern: "^(([A-Z]{2}[0-9]{2})( )|([A-Z]{2}-[0-9]{2}))((19|20)[0-9][0-9])[0-9]{7}$",
        dataType: "licence",
        fieldType: {
          collectionRef: "employeeMaster",
          type: "Unique Key"
        },
      },
      "Correspondence City": {
        fieldName: "city1",
        fieldType: {
          collectionRef: "cityStateLists",
          type: "custom",
        },
        required: true
      },
      "Correspondence State": {
        fieldName: "state1",
        fieldType: {
          collectionRef: "cityStateLists",
          foreignKeyRefCollection: "cityStateLists",
          type: "Foreign Key",
        },
        required: true
      },
      "Correspondence Pincode": {
        fieldName: "pincode1",
        dataType: "number",
        maxLength: "6",
        pattern: "^[1-9]\\d{5}$",
        required: true
      },
      "Correspondence Address": {
        fieldName: "correspondenceAddress",
        required: true
      },
      "Permanent Address": {
        fieldName: "permanentAddress",
        required: true
      },
      "Different Address": {
        fieldName: "differentAddress",
        required: false
      },
      "Permanent City": {
        fieldName: "city2",
        fieldType: {
          collectionRef: "cityStateLists",
          type: "custom",
        },
        required: true
      },
      "Permanent State": {
        fieldName: "state2",
        fieldType: {
          collectionRef: "cityStateLists",
          foreignKeyRefCollection: "cityStateLists",
          type: "Foreign Key",
        },
        required: true
      },
      "Permanent Pincode": {
        fieldName: "pincode2",
        dataType: "number",
        maxLength: "6",
        pattern: "^\d{6}$",
        required: true
      },
      "Primary Contact Number": {
        fieldName: "contactNumber1",
        pattern: "^(\\+91|91)?[6-9]\\d{9}$",
        required: true
      },
      "Alternate Contact Number": {
        fieldName: "contactNumber2",
        required: false
      },
      "kin Name": {
        fieldName: "kinName",
        required: false,

      },
      "Kin Relation": {
        fieldName: "kinRelation",
        required: false,

      },
      "Kin Contact": {
        fieldName: "kinContact",
        required: false,
      },
      "Local Trip Incentive": {
        fieldName: "localTripIncentive",
        required: false,
      },
      "Direct Trip Incentive": {
        fieldName: "directTripIncentive",
        required: false,
      },
      "Allowance Per Day": {
        fieldName: "allowancePerDay",
        required: false,
      },
      "Create Login Account": {
        fieldName: "createLoginAccount",
        required: false,
      },
      "Salary Per Day": {
        fieldName: "salaryPerDay",
        required: false,
      },


    },

    "vehicleTypeMasterValidations": {
      "Status": {
        fieldName: "status",
        required: false
      },
      "Category": {
        fieldName: "categoryId",
        required: true,
        fieldType: {
          collectionRef: "vehicleCategories",
          foreignKeyRefCollection: "vehicleCategories",
          type: "custom",

        },
        saveAsId: true
      },
      "Make": {
        fieldName: "makeId",
        fieldType: {
          collectionRef: "vehicleMake",
          foreignKeyRefCollection: "vehicleMake",
          type: "custom",
        },
        required: true,
        saveAsId: true
      },
      "Model": {
        fieldName: "modelId",
        required: true,
        fieldType: {
          collectionRef: "vehicleModel",
          foreignKeyRefCollection: "vehicleModel",
          type: "custom",

        },
        saveAsId: true
      },
      "Description": {
        fieldName: "description",
        required: false
      },
      "Body Type": {
        fieldName: "bodyTypeId",
        required: false,
        fieldType: {
          collectionRef: "bodyTypes",
          foreignKeyRefCollection: "bodyTypes",
          type: "Foreign Key",

        },
        saveAsId: true
      },
      "Engine Type": {
        fieldName: "engineTypeId",
        required: false,
        fieldType: {
          collectionRef: "engineTypes",
          foreignKeyRefCollection: "engineTypes",
          type: "custom",

        },
        saveAsId: true
      },
      "Fuel Type": {
        fieldName: "fuelTypeId",
        required: true,
        saveAsId: true,
        fieldType: {
          collectionRef: "fuelTypes",
          foreignKeyRefCollection: "fuelTypes",
          type: "Foreign Key",

        },

      },
      "Fuel Capacity": {
        fieldName: "fuelCapacity",
        required: false,
      },
      "Vehicle Fuel Type": {
        fieldName: "vehicleFuelType",
        required: false,
      },
      "Fuel Capacity Unit": {
        fieldName: "fuelCapacityUnit",
        required: false,

        // defaultValue: "L"
      },
      "Transmission Type": {
        fieldName: "transmissionTypeId",
        required: true,
        fieldType: {
          collectionRef: "transmissionTypes",
          foreignKeyRefCollection: "transmissionTypes",
          type: "custom",

        },
        saveAsId: true
      },
      "Average": {
        fieldName: "average",
        required: false
      },
      "Average Unit": {
        fieldName: "avgUnit",
        required: false,
        // defaultValue: "km/L"
      },
      "Emission Standard": {
        fieldName: "emissionStandardId",
        required: false,
        fieldType: {
          collectionRef: "emissionStandards",
          foreignKeyRefCollection: "emissionStandards",
          type: "custom",

        },
        saveAsId: true
      },
      "Seating Capacity": {
        fieldName: "seatingCapacity",
        required: false
      },
      "Loading Capacity": {
        fieldName: "loadingCapacity",
        required: false
      },
      "Loading Capacity Unit": {
        fieldName: "loadingCapacityUnit",
        required: false,
        // defaultValue: "Tonne"
      },
      "Vehicle Weight": {
        fieldName: "vehicleWeight",
        required: false
      },
      "Vehicle Weight Unit": {
        fieldName: "vehicleWeightyUnit",
        required: false,
        // defaultValue: "Tonne"
      },
      "Length": {
        fieldName: "length",
        required: false
      },
      "Length Unit": {
        fieldName: "lengthUnit",
        required: false,
        // defaultValue: "ft"
      },
      "Width": {
        fieldName: "width",
        required: false
      },
      "Width Unit": {
        fieldName: "widthUnit",
        required: false,
        // defaultValue: "ft"
      },
      "Height": {
        fieldName: "height",
        required: false
      },
      "Height Unit": {
        fieldName: "heightUnit",
        required: false,
        // defaultValue: "ft"
      },
      "Axle Configuration": {
        fieldName: "axleConfiguration",
        required: true,
        fieldType: {
          collectionRef: "axleConfigurations",
          foreignKeyRefCollection: "axleConfigurations",
          type: "Foreign Key",

        },
      },
      "Driver Axle": {
        fieldName: "driverAxle",
        dataType: "Array",
        required: true
      },
      "Spare Count": {
        fieldName: "spareCount",
        required: false
      },
      "Tyre Size": {
        fieldName: "tyreSize",
        required: true,
        fieldType: {
          collectionRef: "tyreSize",
          foreignKeyRefCollection: "tyreSize",
          type: "Foreign Key",
        },
        saveAsId: true,
      }
    },
    "tyreEntryValidations": {
      "Axle Tyres Position": {
        fieldName: "axleTyresPosition",
        required: false,
      },
      "Brand": {
        fieldName: "brandId",
        required: true,
        fieldType: {
          collectionRef: "tyreBrands",
          type: "custom"
        },
        saveAsId: true
      },
      "Cost": {
        fieldName: "cost",
        required: false,
      },
      "Entry Type": {
        fieldName: "entryType",
        required: false,
      },
      "Estimated Life": {
        fieldName: "estimatedLife",
        required: false,
      },
      "Inflation Pressure": {
        fieldName: "inflationPressure",
        required: false,
      },
      "Is Remouldable": {
        fieldName: "isRemouldable",
        required: false,
      },
      "Location Type": {
        fieldName: "locationType",
        required: true,
        fieldType: {
          type: "static",
        },
      },
      "Model": {
        fieldName: "modelId",
        required: true,
        fieldType: {
          collectionRef: "tyreModals",
          type: "custom"
        },
        saveAsId: true
      },
      "Notes": {
        fieldName: "notes",
        required: false,
      },
      "Other Photo": {
        fieldName: "otherPhoto",
        required: false,
      },
      "Projected Life": {
        fieldName: "projectedLife",
        required: true,
      },
      "Purchase Date": {
        fieldName: "purchaseDate",
        required: false,

      },
      "Purchase Mileage": {
        fieldName: "purchaseMileage",
        required: false,
      },
      "Purchase Type": {
        fieldName: "purchaseType",
        required: false,
      },
      "Receipt": {
        fieldName: "receipt",
        required: false,
      },
      "Size": {
        fieldName: "size",
        required: true,
        fieldType: {
          collectionRef: "tyreSize",
          foreignKeyRefCollection: "tyreSize",
          type: "Foreign Key"
        },
        saveAsId: true
      },
      "Status": {
        fieldName: "status",
        required: false,
      },
      "Supplier": {
        fieldName: "supplier",
        required: true,
        fieldType: {
          collectionRef: "vendorMaster",
          foreignKeyRefCollection: "vendorMaster",
          type: "Foreign Key"
        },
        saveAsId: true
      },
      "Tread Depth": {
        fieldName: "treadDepth",
        required: false,
      },
      "Tread Warning": {
        fieldName: "treadWarning",
        required: false,
      },
      "Tyre Running": {
        fieldName: "totalRunning",
        required: false,
      },
      "Tyre Status": {
        fieldName: "tyreStatus",
        required: false,
      },
      "Tyre Id": {
        fieldName: "tyreId",
        required: true,
        fieldType: {
          collectionRef: "tyreEntry",
          type: "Unique Key"
        }
      },
      "Tyre Image": {
        fieldName: "tyreImg",
        required: false,
      },
      "Tyre Location": {
        fieldName: "tyreLocation",
        required: true,
        saveAsId: true,
        fieldType: {
          type: "Foreign Key",
          foreignKeyRefCollection: {
            warehouse: "location",
            vehicle: "vehicleMaster"
          },
          controllingField: "Location Type"
        },
      },
      "Warranty KM": {
        fieldName: "warrantyKm",
        required: false,
      },
      "Warranty Period": {
        fieldName: "warrantyPeriod",
        required: false,
      },
      "Warranty Period Type": {
        fieldName: "warrantyPeriodType",
        required: false,
      },
      "Warranty Photo": {
        fieldName: "warrantyPhoto",
        required: false,
      }
    },

    "tyreSizeValidations": {
      "Size code": {
        fieldName: "sizeCode",
        fieldType: {
          collectionRef: "tyreSize",
          type: "Unique Key"
        },
        required: true
      },
      "Status": {
        fieldName: "status",
        required: false
      },
      "Tyre width": {
        fieldName: "tyreWidth",
        required: true
      },
      "Aspect ratio": {
        fieldName: "aspectRatio",
        required: true,
      },
      "Tyre construction": {
        fieldName: "tyreConstruction",
        required: true,
        fieldType: {
          type: "static",
        },
        staticDropdown: true
      },
      "Tyre diameter": {
        fieldName: "tyreDiameter",
        required: true
      },
      "Load index": {
        fieldName: "loadIndex",
        required: true,
        // "maxLength": 2
        maxLength: 50
      },
      "Speed rating": {
        fieldName: "speedRating",
        required: true,
        // "maxLength": 1,
        maxLength: 1
      }
    },
    "stockInwardEntryValidations": {
      "Receiving Warehouse": {
        fieldName: "warehouse",
        fieldType: {
          collectionRef: "location",
          foreignKeyRefCollection: "location",
          type: "Foreign Key",
        },
        required: true,
        saveAsId: true
      },
      "Received By": {
        fieldName: "receivedBy",
        fieldType: {
          collectionRef: "employeeMaster",
          foreignKeyRefCollection: "employeeMaster",
          type: "Foreign Key",
        },
        required: true,
        saveAsId: true
      },
      "Receivied By Branch": {
        fieldName: "receivingByBranch",
        required: false
      },
      "Supplier Name": {
        fieldName: "supplierName",
        required: false
      },
      "Party Ref. Number": {
        fieldName: "partyRefNumber",
        required: false
      },
      "Party Ref. Date": {
        fieldName: "partyRefDate",
        required: false
      },
      "Remarks": {
        fieldName: "remarks",
        required: false
      },
      "isPOChecked": {
        fieldName: "isPOChecked",
        required: false
      },
      "PO": {
        fieldName: "PO",
        required: false
      },
      "Part": {
        fieldName: "partId",
        fieldType: {
          collectionRef: "partMaterialMaster",
          foreignKeyRefCollection: "partMaterialMaster",
          type: "Foreign Key",
        },
        required: true,
        saveAsId: true
      },
      "Make": {
        fieldName: "makeId",
        fieldType: {
          collectionRef: "partMake",
          foreignKeyRefCollection: "partMake",
          type: "custom",
        },
        required: false,
        saveAsId: true

      },
      "Model": {
        fieldName: "modelId",
        fieldType: {
          collectionRef: "partModel",
          foreignKeyRefCollection: "partModel",
          type: "custom",
        },
        required: false,
        saveAsId: true
      },
      "Cost": {
        fieldName: "cost",
        required: true,
        dataType: "number"
      },
      "Tax Percentage": {
        fieldName: "taxPer",
        required: true,
        dataType: "number"
      },
      "Quantity Received": {
        fieldName: "qtyReceived",
        required: true,
        dataType: "number"
      },
      "Unit Price": {
        fieldName: "unitPrice",
        required: false,
        dataType: "number"
      },

      "Tax Amount": {
        fieldName: "taxAmt",
        required: false,
        dataType: "number"
      },

      "Total Value": {
        fieldName: "totalValue",
        required: false,
        dataType: "number"
      },
      "Available Quantity": {
        fieldName: "availableQty",
        required: false,
        dataType: "number"
      },
      "Condition of Stock": {
        fieldName: "conditionOfStock",
        required: false,
      },
      "In Warranty": {
        fieldName: "inWarranty",
        required: true
      },
      "Warranty Period": {
        fieldName: "warrantyPeriod",
        required: false,
      },
      "Duration": {
        fieldName: "warrantyPeriodType",
        fieldType: {
          type: "static",
        },
        staticDropdown: true,
        required: false,
      },
      "Serial Numbers": {
        fieldName: "partSerialNumber",
        required: false, dataType: 'Array'
      },
      "Start Date": {
        fieldName: "warrantyStartDate",
        required: false,
      },
      "End Date": {
        fieldName: "warrantyExpiryDate",
        required: false,
      },
      "Parts Remarks": {
        fieldName: "remarks",
        required: false
      },
      "UOM": {
        fieldName: "uomId", fieldType: {
          collectionRef: "partMaterialMaster",
          foreignKeyRefCollection: "partMaterialMaster",
          type: "custom",
        },
        required: false,
        saveAsId: true
      }








    },

    partMaterialValidations: {

      "Part Material Name": {
        fieldName: "partName",
        required: true,
        fieldType: {
          collectionRef: "partMaterialMaster",
          type: "Unique Key"
        }
      },

      "Manufacturer Name": {
        fieldName: "manufacturerName"
      },

      "Part Material number": {
        fieldName: "partNo"
      },

      "Model number": {
        fieldName: "modelNo"
      },

      "Part Material description": {
        fieldName: "description"
      },

      "Unit of measurement": {
        fieldName: "uomId",
        required: true,
        fieldType: {
          collectionRef: "partMaterialMaster",
          type: "custom"
        },
        saveAsId: true
      },


      "Universal product code": {
        fieldName: "upc"
      },

      "HSN code": {
        fieldName: "hsnCode"
      },

      "GST": {
        fieldName: "gstPercentage",
      
      },

      "Allow for warranty": {
        fieldName: "warranty",
       
      },

      "Warranty Period": {
        fieldName: "warrantyPeriod",
      
      },

      "Maintain stock": {
        fieldName: "stockMaintain",
       
      },

      "Minimum Stock Quantity": {
        fieldName: "minStock",
       
      },

      "Status": {
        fieldName: "status"
      }
    },

    maintenanceCategoryValidations: {

      "Category name": {
        fieldName: "categoryName",
        required: true,
        fieldType: {
          collectionRef: "serviceCategoryMaster",
          type: "Unique Key"
        }
      },

      "Category description": {
        fieldName: "description"
      },

      "Fault": {
        fieldName: "fault",
       
      },

      "Service": {
        fieldName: "service",
       
      },

      "Inspection": {
        fieldName: "inspection",
      
      },

      "Status": {
        fieldName: "status"
      }

    },



    serviceItemValidations: {

      "Service item name": {
        fieldName: "itemName",
        required: true,
        fieldType: {
          collectionRef: "serviceItemMaster",
          type: "Unique Key"
        }
      },
      "Category Name": {
        fieldName: "categoryId",
        required: true,
        saveAsId: true,
        fieldType: {
          type: "Foreign Key",
          collectionRef: "serviceCategoryMaster",
        }
      },


      "Service item description": {
        fieldName: "description"
      },

      "Time interval": {
        fieldName: "timeInterval"
      },

      "Every": {
        fieldName: "every",
        fieldType: {
          type: "enum",
          values: ["Days", "Months", "Years"]
        }
      },

      "Kms interval": {
        fieldName: "kmsInterval"
      },

      "Status": {
        fieldName: "status"
      }

    },

    serviceScheduleValidations: {

      "Vehicle Name": {
        fieldName: "selectedVehicle",
        required: true,
        saveAsId: true,
        fieldType: {
          collectionRef: "vehicleMaster",
          foreignKeyRefCollection: "vehicleMaster",
          type: "Foreign Key"
        }
      },

      "Item Name": {
        fieldName: "itemName",
        required: true,
        saveAsId: true,
        fieldType: {
          collectionRef: "serviceItemMaster",
          foreignKeyRefCollection: "serviceItemMaster",
          type: "Foreign Key"
        }
      },

      "Last Performed Date": {
        fieldName: "lastPerformedDate",
        required: true,
        dataType: "date"
      },

      "Last Performed Kms": {
        fieldName: "lastPerformedKms",
       
      },

      "Frequency (in Time)": {
        fieldName: "frequencyInTime",
        required: true,
        dataType: "number"
      },

      "Periods In Time": {
        fieldName: "periodsInTime",
        required: true,
        fieldType: {
          type: "static"
        }
      },

      "Frequency (in Km)": {
        fieldName: "frequencyInKm",
       
      },

      "Next Due Date": {
        fieldName: "nextDueDate"
      },

      "Next Due Kms": {
        fieldName: "nextDueKms",
      
      },

      "Priority Level": {
        fieldName: "priority",
        fieldType: {
          type: "static"
        }
      },

      "Status": {
        fieldName: "status"
      }
    },

    labourJobMasterValidations: {
      "Job Name": {
        fieldName: "jobName",
        required: true,
        fieldType: {
          collectionRef: "labourJobMaster",
          type: "Unique Key"
        }
      },

      "Labour cost": {
        fieldName: "labourCost"
      },

      "Tax Percentage": {
        fieldName: "taxPer"
      },

      "Estimated Time": {
        fieldName: "estimationTime",
        dataType: "number"
      },

      "Job description": {
        fieldName: "description"
      },
      "Status": {
        fieldName: "status"
      }
    }





  }
}