import { ChangeDetectorRef, inject, Injectable, OnInit } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, filter, first, firstValueFrom, from, map, skip, switchMap, timestamp } from 'rxjs';
import { BackendService } from '../../shared/services/backend.service';
import { ToasterService } from '../../shared/services/toaster.service';
import { doc, DocumentReference, getDoc, Timestamp, where } from '@angular/fire/firestore';
import { collection, collectionData, Firestore, getDocs } from '@angular/fire/firestore';
import { VehicleMaster } from 'src/app/shared/interfaces/vehicle-master';
import * as XLSX from 'xlsx';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { VehicleTypeMaster } from '../../shared/interfaces/vehicle-type-master';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;
import { HttpClient } from '@angular/common/http';
import html2canvas from 'html2canvas';
import { AuthService } from 'src/app/shared/services/auth.service';
import { User } from '@angular/fire/auth/firebase';
import * as moment from 'moment';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EmployeeMaster } from 'src/app/shared/interfaces/employee-master';
import { TripSchedule } from 'src/app/shared/interfaces/trip-schedule';
import { CompanyMaster } from 'src/app/shared/interfaces/company-master';
import { DocumentSchedule } from 'src/app/shared/interfaces/document-schedule';
import { DocumentRenewal } from 'src/app/shared/interfaces/document-renewal';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { DocumentMasterService } from '../document-master/document-master.service';
import { AnyKindOfDictionary, forEach } from 'lodash';
import { LocationMasterService } from '../location-master/location-master.service';
import { VendorMasterService } from '../vendor-master/vendor-master.service';
import { group } from '@angular/animations';
import { ReportIssueEntryService } from '../report-issue-entry/report-issue-entry.service';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../service-item-master/service-item-master.service';
import { ReportNewService } from './report-new.service';
import { object } from '@angular/fire/database';
import { CompanyMasterService } from '../company-master/company-master.service';
import { DocumentService } from '../document/document.service';
import { PetroCardService } from '../petro-card/petro-card.service';
import { RolesBasedAuthService } from 'src/app/shared/components/roles-based-auth/roles-based-auth.service';
import { NavigationEnd, Router } from '@angular/router';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { report } from 'process';
import { formatDate, Location } from '@angular/common';
import { ReportService } from '@app/shared/services/report.service';
var _ = require('lodash');

@Injectable({
  providedIn: 'root',
})
export class ReportsService {
  [x: string]: any;
  currentReport: any = null;
  exportHtmlTemplate: string = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Report Filters and Info</title></head><body><header style="text-align:center;padding:10px;border-bottom:1px solid #000">{{ReportHeader}}</header><div style="display:flex;width:100%;padding:10px 0;border-top:1px solid #000;border-bottom:1px solid #000"><div style="width:60%;padding:20px;box-sizing:border-box">{{ActiveFilters}}</div><div style="width:40%;padding:20px;box-sizing:border-box;border-left:1px solid #ccc">{{ExportedByInformation}}</div></div><div style="width:100%;padding:20px;box-sizing:border-box">{{ReportBody}}</div><footer style="text-align:center;padding:10px;border-top:1px solid #000;border-bottom:none">{{ReportFooter}}</footer></body></html>`;
  private documents$: Observable<any[]>;
  private reportsData$: Observable<any[]>;
  htmlToPdfmake = require('html-to-pdfmake');
  allColumnData: any[];
  selectedColumns: any[];
  defaultColumns: any[];
  activeFilters: any[];// for the table filter and search 
  externalActiveFilters: any[];//for the  external filters like in fuel summary report  payment mode,and fuel station
  selectedModuleName: any;
  selectModule: any;
  groupbyColumn: any;
  markAsFav: boolean;
  reportName: any;
  reportDes: any;
  selectedUser: any;
  selectedFilter: any = 'and';
  reportId: any;
  reportType: any;
  moduleTitle: string;
  frequencyType: any;
  frequencyTime: any;
  frequencyDay: any;
  frequencyDate: any;
  scheduleType: any;
  scheduleUsers: any;
  reportHeader: string;
  reportFooter: string;
  userInfo: User | null = null;
  allVehicles: any[] = [];
  moduleName: any = '';
  employeeDetails: EmployeeMaster[] = [];
  companyDetails: any;
  vehicleMake: any;
  vehicleModel: any;
  documentMaster: any;
  showDateFilter: boolean;
  reportModuleName: any;
  routeChangeSubscription: Subscription;
  serviceProviderData: any;
  vendorMastereData: any;
  locationMastereData: any;
  partData: any;
  partMake: any;
  partModel: any;
  groupByListColumns: any;
  isCommonView: true;
  path: any;
  dateFilterField: any;
  templateName: string = '';
  categoryItems: any = [];
  categoryData: any = [];
  faultData: any = [];
  printReport: true;
  selectedDate: { startDate: any; endDate: any; };
  vehicleMasterData: any = [];
  documentRenewalData: any = [];
  documentType: any = [];
  petroCards: any = [];
  fuelStationList: any = [];
  isShowSelectColumns: boolean = true;
  firestore: Firestore = inject(Firestore); // inject Cloud Firestore
  locationData: any;
  stockInwardData: any = [];
  stockInwardRegisterData: any[] = [];
  isDirectPrint = false;
  isPrintMode = false;
  // report.service.ts
  lastGeneratedReportType: 'warehouse' | 'consolidated' | null = null;
  lastGeneratedReportData: any[] = [];

  availableStockData: any;
  fuelDate: any;
  paymentModeList: string[] = ['Cash', 'Card', 'UPI', 'Net Banking', 'Credit Card']
    .sort((a, b) => a.localeCompare(b));
  paymentModeStatusList: any[] = [
    { key: 'Cash', value: 'cash' },
    { key: 'Card', value: 'card' },
    { key: 'Credit Card', value: 'credit' },
    { key: 'UPI', value: 'upi' },
    { key: 'Net Banking', value: 'netBanking' },
  ];
  dataSub: Subscription;
  customDocuments$: Observable<any[]>;
  systemDocuments$: Observable<any[]>;
  data: any;
  loggedingUserId: any;
  accessRoles: any = [];
  showUpComingDate: boolean = false;
  isGeneratingPdf: boolean = false;
  // constructor(,public reportService: ReportsService) {
  //   this.reportService.getTableData();
  // }

  constructor(
    public backendService: BackendService,
    private router: Router,
    private toasterService: ToasterService,
    private authService: AuthService,
    public vehicleService: VehicleRegisterService,
    public documentMasterService: DocumentMasterService,
    public locationMasterService: LocationMasterService,
    public vendorMasterService: VendorMasterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public categoryMasterService: ServiceCategoryMasterService,
    public serviceItemMasterService: ServiceItemMasterService,
    public reportNewService: ReportNewService,
    public companyMasterService: CompanyMasterService,
    private documentService: DocumentService,
    private petroCardService: PetroCardService,
    private loaderService: ValidationService,
    private rolesBasedAuthService: RolesBasedAuthService,
    private toasterServices: ToasterService,
    private location: Location,
    public reportService: ReportService,

  ) {
    this.setUserInfo();
    // this.getCompanyDetails();
    this.getVehiclesDetails();
    this.getEmployeeDetails();
    this.getServiceProviderData();
    this.Initialize();

  }

  getBack() {
    this.location.back()
  }
  getLoggedingUserId() {
    this.loggedingUserId = this.authService.userSubject.getValue()?.uid ?? '';
  }


  async getServiceProviderData() {
    const data1 = await this.locationMasterService.getGarageLocationMaster(
      'Garage'
    );
    const data2 = await this.vendorMasterService.getServiceCenterVendorMaster(
      'serviceCenter'
    );
    // console.log("data2", data2);


    const tempArray = [...data1, ...data2];
    this.serviceProviderData = tempArray.sort((a: any, b: any) =>
      (a.locationName || a.vendorName)
        .toUpperCase()
        .localeCompare((b.locationName || b.vendorName).toUpperCase())
    );
    return this.serviceProviderData;
  }

  async getSingleReport(reportId: string): Promise<any> {
    if (!reportId) return null;

    const AID = localStorage.getItem('AID');
    let collectionPath = '';

    if (this.reportType === 'system') {
      // system reports are top-level
      collectionPath = 'systemReport';
    } else {
      // custom reports are under account
      collectionPath = `accounts/${AID}/customReport`;
    }

    const docRef = doc(this.backendService.db, collectionPath, reportId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) return null;

    return { id: snap.id, ...snap.data() };
  }

  async getServiceProviderParts() {
    console.log("getServiceProviderParts Called");
    const data = await this.vendorMasterService.getServiceCenterVendorMaster(
      'parts'
    );
    console.log("getServiceCenterVendorMaster data", data);

    this.vendorMastereData = data;
    return this.vendorMastereData;
  }


  async getServiceProviderLocation() {
    console.log("getServiceProviderLocation Called");
    const data = await this.locationMasterService.getGarageLocationMaster(
      'Warehouse'
    );
    console.log("getGarageLocationMaster data", data);
    this.locationMastereData = data;
  }

  async getStocksPartMakeModel() {
    this.partData = await firstValueFrom(this.backendService.getCollection('partMaterialMaster'))
    this.partMake = await firstValueFrom(this.backendService.getCollection('partMake'))
    this.partModel = await firstValueFrom(this.backendService.getCollection('partModel'))
    console.log("firstValueFrom all stock data", this.partData, this.partMake, this.partModel);
  }

  async getAvailableStockData() {
    this.availableStockData = []; // ✅ Ensure it's initialized
    this.locationData = await this.locationMasterService.getGarageLocationMaster('Warehouse');
    let locationIds = this.locationData.map((data: any) => data.id);
    console.log("locationIds", locationIds);

    for (const warehouseId of locationIds) {
      const availableStockData: any = await firstValueFrom(this.getAvailableStockDataFromId(warehouseId));
      console.log("availableStockData", availableStockData);
      if (availableStockData?.length > 0) {
        const updatedStockData = availableStockData.map((item: any) => ({
          ...item,
          warehouseId: warehouseId
        }));
        this.availableStockData?.push(...updatedStockData);
      }
    }
  }

  async getStockInwardData() {
    this.stockInwardData = await firstValueFrom(this.backendService.getCollection('stockInwardEntry'));
  }

  //===
  stockOutwardData: any[] = [];

  getStockOutwardData() {
    this.backendService
      .getCollection('stockOutwardEntry')
      .subscribe((data: any[]) => {
        this.stockOutwardData = data || [];
        console.log('✅ stockOutwardData loaded', this.stockOutwardData.length);
      });
  }

  //===

  getAvailableStockDataFromId(warehouseId: string) {
    const AID = localStorage.getItem('AID');
    let collectionPath = 'accounts/' + AID + '/' + 'availableStock';

    const stockItemsRef = collection(this.firestore, `${collectionPath}/${warehouseId}/stockItems`);
    return collectionData(stockItemsRef, { idField: 'id' });
  }


  async Initialize() {

    try {
      const [vehicleMakes, vehicleModels, documentMaster, itemMasterData,
        categoryMasterData, faultData, companyDetails, vehicleMasterData,
        documentRenewal, documentType, petroCards] =
        await Promise.all([
          firstValueFrom(this.vehicleService.vehicleMakes()),
          firstValueFrom(this.vehicleService.vehicleModels()),
          firstValueFrom(this.documentMasterService.getAllDocumentMaster()),
          firstValueFrom(this.serviceItemMasterService.getAllItemMasterForReports()),
          firstValueFrom(this.categoryMasterService.getAllCategoryMasterForReports()),
          firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntryForReports()),
          firstValueFrom(this.companyMasterService.getCompanyMasterData()),
          firstValueFrom(this.vehicleService.getAllVehicleMaster()),
          firstValueFrom(this.documentService.getAllDocumentRenewals()),
          firstValueFrom(this.documentMasterService.getAllDocumentTypes()),
          firstValueFrom(this.petroCardService.getAllPetroCard()),
          this.getFuelStation(),
        ]);
      this.vehicleMake = vehicleMakes;
      this.vehicleModel = vehicleModels;
      this.documentMaster = documentMaster;
      this.categoryItems = itemMasterData;
      this.categoryData = categoryMasterData;
      this.faultData = faultData;
      this.companyDetails = companyDetails;
      this.vehicleMasterData = vehicleMasterData;
      this.documentRenewalData = documentRenewal;
      this.documentType = documentType;
      this.petroCards = petroCards;

      await this.getStockInwardData();

      // 2️⃣ Load outward WITH await (NOT subscribe)
      this.stockOutwardData = await firstValueFrom(
        this.backendService.getCollection('stockOutwardEntry')
      ) || [];

      console.log(
        '✅ Initialize(): stockInward =',
        this.stockInwardData.length,
        'stockOutward =',
        this.stockOutwardData.length
      );


    } catch (error) {
      console.error('Error during initialization:', error);
    }
  }

  setUserInfo() {
    this.authService.user$.subscribe(user => {
      this.userInfo = user;
    });
  }
  getFuelStation() {
    this.vendorMasterService
      .getServiceCenterVendorMaster('fuel')
      .then((data: any) => {
        this.fuelStationList = data;

      })
      .catch((error: any) => {
        console.log('error', error);
      });
  }

  private triggerOnInitSubject = new BehaviorSubject<boolean>(false);
  triggerOnInit$: Observable<boolean> =
    this.triggerOnInitSubject.asObservable();
  getAllDocument(collectionName: string) {
    this.documents$ = this.backendService.getCollection(collectionName);
    return this.documents$;
  }




  // getReportsData(collectionName: string, selectedModuleName: any, startDate: Date, endDate: Date) {
  //   this.reportsData$ = this.backendService.getCollection(collectionName);

  //   return this.reportsData$.pipe(
  //     map((documents: any[]) => {
  //       let filteredDocuments = documents;

  //       if (this.showDateFilter && startDate && endDate) {
  //         // Apply date range filtering if date filter is enabled
  //         filteredDocuments = this.getDataAsPerDateRange(filteredDocuments,selectedModuleName,collectionName, startDate, endDate);
  //       }

  //       // Apply report-specific logic 
  //       if (selectedModuleName === 'Fuel Register') {
  //         return filteredDocuments
  //           .map(doc => this.getFuelRegisterReport(selectedModuleName, collectionName, doc)).flat()
  //           .filter(report => report !== undefined);
  //       } else if (selectedModuleName === 'Fuel Summary') {
  //         return filteredDocuments
  //           .map(doc => this.getFuelSummaryReport(selectedModuleName, collectionName, doc)).flat()
  //           .filter(report => report !== undefined);
  //       } else {
  //         return filteredDocuments;
  //       }
  //     })
  //   );
  // }

  getReportsData(collectionName: string, selectedModuleName: any, startDate: Date, endDate: Date) {
    console.log("collectionName", collectionName);
    console.log("selectedModuleName", selectedModuleName);
    console.log("startDate", startDate);
    console.log("endDate", endDate);

    //==
    //  Normalize startDate & endDate (VERY IMPORTANT for Direct Print)
    const normalizeDate = (d: any): Date | null => {
      if (!d) return null;
      if (d instanceof Date) return d;

      if (typeof d === 'string') {
        // expects DD/MM/YYYY
        const [day, month, year] = d.split('/');
        return new Date(+year, +month - 1, +day);
      }

      return d;
    };

    startDate = normalizeDate(startDate) as Date;
    endDate = normalizeDate(endDate) as Date;

    //==

    this.reportsData$ = this.backendService.getCollection(collectionName);

    // return this.reportsData$.pipe(
    // map(async (documents: any[]) => {
    return this.reportsData$.pipe(
      switchMap((documents: any[]) => {
        return from((async () => {
          let filteredDocuments = documents;
          console.log("filteredDocuments", filteredDocuments);
          console.log("this.showDateFilter", this.showDateFilter, startDate, endDate);

          if (selectedModuleName === 'Upcoming Document Expiry') {
            this.dateFilterField = 'nextRenewal';
          }
          if (selectedModuleName === 'Trip Summary') {
            this.dateFilterField = 'startDate';
          }
          if (selectedModuleName === 'Maintenance Register') {
            filteredDocuments = this.prepareMaintenanceRegisterRows(filteredDocuments);
            this.dateFilterField = 'serviceDate'
          }
          //==
          if (selectedModuleName === 'Stock Outward Register') {
            this.dateFilterField = 'outwardDate';
          }
          //==
          // Apply date range filtering if date filter is enabled
          if (this.showDateFilter && startDate && endDate) {
            console.log("inside the this.showDateFilter && startDate && endDate");
            filteredDocuments = this.getDataAsPerDateRange(filteredDocuments, selectedModuleName, collectionName, startDate, endDate);
          }

          //==
          if (selectedModuleName === 'Stock Inward Register' || selectedModuleName === 'Stock Inward Register (Detailed)') {
            this.dateFilterField = 'inwardDate';
          }
          if (selectedModuleName === 'Stock Outward Register') {
            this.dateFilterField = 'outwardDate';
          }
          if (selectedModuleName === 'Maintenance Register') {
            filteredDocuments = this.prepareMaintenanceRegisterRows(filteredDocuments);
          }
          //==
          console.log("Apply date range filteredDocuments", filteredDocuments);

          // Apply report-specific logic
          if (selectedModuleName === 'Fuel Register') {
            return filteredDocuments
              .map(doc => this.getFuelRegisterReport(selectedModuleName, collectionName, doc)).flat()
              .filter(report => report !== undefined)
              .filter(report => report.status !== 'Delete');
          } else if (selectedModuleName === 'Fuel Summary') {
            // Combine data from all documents using getFuelSummaryReport function
            const deletedData = filteredDocuments.filter(report => report.status !== 'Delete')
            const allFuelData = deletedData
              .map(doc => this.getFuelSummaryReport(selectedModuleName, collectionName, doc)).flat();
            let summarizedData: any = [];
            // Summarize and combine all vehicle data
            summarizedData = allFuelData.reduce((acc: any, curr: any) => {
              const vehicleId = curr.vehicleId;
              if (!acc[vehicleId]) {
                acc[vehicleId] = {
                  vehicleId,
                  totalFuelQty: 0,
                  totalFuelAmount: 0,
                  refuelCount: 0,
                  id: vehicleId
                };
              }

              // Accumulate the fuelQty and fuelAmount for each vehicleId
              acc[vehicleId].totalFuelQty += this.getFormatedAmount(curr.totalFuelQty);
              acc[vehicleId].totalFuelAmount += this.getFormatedAmount(curr.totalFuelAmount);
              acc[vehicleId].refuelCount += curr.refuelCount;

              return acc;
            }, {});

            // Return the summarized result as an array
            return Object.values(summarizedData);
          }
          // else if (selectedModuleName === 'Stock Inward Register') {
          //   console.log("inside the stock inward register");
          //   return filteredDocuments
          //     .map(doc => this.getStockInwardRegister(selectedModuleName, collectionName, doc)).flat()
          //   .filter(report => report !== undefined);
          // }

          //===
          else if (selectedModuleName === 'Stock Inward Register') {
            console.log("inside the stock inward register");

            const result = filteredDocuments
              .map(doc =>
                this.getStockInwardRegister(selectedModuleName, collectionName, doc)
              )
              .flat()
              .filter(report => report !== undefined);

            // 🔥 SORT HERE (DESC by inwardDate)
            result.sort((a: any, b: any) => {
              const timeA = a?.inwardDate?.seconds
                ? a.inwardDate.seconds * 1000
                : new Date(a?.inwardDate).getTime() || 0;

              const timeB = b?.inwardDate?.seconds
                ? b.inwardDate.seconds * 1000
                : new Date(b?.inwardDate).getTime() || 0;

              return timeB - timeA; // ✅ latest entry on top
            });

            return result;
          }

          //===
          // else if (selectedModuleName === 'Trip Details') {
          //   // IMPORTANT: date field for trip schedule
          //   this.dateFilterField = 'startDate';

          //   return filteredDocuments
          //     .map((doc: any) => doc)  // or create a mapper if needed
          //     .flat()
          //     .filter((r: any) => r !== undefined);
          // }
          else if (selectedModuleName === 'Trip Details') {
            this.dateFilterField = 'startDate';  // ← Keeps getDataAsPerDateRange working

            return filteredDocuments
              .flat()
              .filter(r => r !== undefined && (r.status === 2 || r.status === 4 || r.status === 5));
          }
          else if (selectedModuleName === 'Stock Inward Register (Detailed)') {
            console.log("inside the Stock Inward Register (Detailed)");
            return filteredDocuments
              .map(doc => this.getStockInwardRegisterDeatiled(selectedModuleName, collectionName, doc)).flat()
              .filter(report => report !== undefined);
          }
          // else if (selectedModuleName === 'Stock Outward Register') {
          //   console.log("inside the Stock Inward Register (Detailed)");
          //   this.dateFilterField = 'outwardDate';
          //   return filteredDocuments
          //     .map(doc => this.getStockOutwardRegister(selectedModuleName, collectionName, doc))
          //     .flat()
          //     .filter(report => report !== undefined);
          // }

          else if (selectedModuleName === 'Stock Outward Register') {
            // this.dateFilterField = 'outwardDate';
            return filteredDocuments
              .map(doc =>
                this.getStockOutwardRegister(
                  selectedModuleName,
                  collectionName,
                  doc
                )
              )
              .flat();
          }

          else if (selectedModuleName === "Warehouse-wise Stock Movement Report") {
            console.log("Warehouse-wise Stock Movement Report");
            const report = await this.getWarehousewiseStockMovementReport(
              selectedModuleName, collectionName, filteredDocuments, startDate, endDate
            );
            console.log("Report received:", report);
            return report;
          }

          else if (selectedModuleName === "Upcoming Document Expiry") {
            const report = await this.getUpcomingDocumentExpiryReport(
              selectedModuleName, collectionName, filteredDocuments, startDate, endDate
            );
            console.log("Report received:", report);
            return report;
          }
          // Document Inventory
          else if (selectedModuleName === "Vehicle Document") {
            const report = await this.getDocumentInventoryReport(
              selectedModuleName, collectionName, filteredDocuments
            );
            // console.log("Report received:", report);
            return report;
          }
          else if (selectedModuleName === "Renewal Register") {
            console.log('🔍 BEFORE getDocumentRenewalRegisteReport:', filteredDocuments.length);
            this.dateFilterField = 'receiptDate';
            // const report = await this.getDocumentRenewalRegisteReport(
            //   selectedModuleName, collectionName, filteredDocuments
            // );
            const report = filteredDocuments;
            console.log("Report received:", report);
            return report;
            // return filteredDocuments;
          }
          else if (selectedModuleName === "Missing / Expired Document") {
            let today = new Date();
            const report = filteredDocuments.filter((date: any) => {
              const nextRenewalDate = date?.nextRenewal instanceof Timestamp ? date?.nextRenewal.toDate() : date?.nextRenewal;
              return nextRenewalDate < today;
            })
            console.log("Missing / Expired Document", report);
            return report;
          }

          //===
          else if (selectedModuleName === "Stock Balance Report") {
            // ✅ ensure stock data exists
            const stockData = this.availableStockData ?? [];

            // If not loaded, return empty (or you can load it)
            if (!stockData.length) return [];

            // ✅ return calculated report rows (same as PDF)
            const isConsolidated = this['selectedRole'] === 'consolidated';
            return this.getStockBalanceReport(stockData, isConsolidated);
          }


          else if (selectedModuleName === 'Low Stock Report') {
            const report = await this.getLowStockReport();
            return report;
          }


          //===
          // Document Renewal Registe
          else {
            return filteredDocuments;
          }
        })())
      })
    );
  }



  getVehicles() {
    return this.backendService.getCollection<VehicleMaster>('vehicleMaster');
  }

  getAllEmployees(): Observable<EmployeeMaster[]> {
    return this.backendService.getCollection<EmployeeMaster>('employeeMaster');
  }

  getVehiclesDetails() {
    this.getVehicles().subscribe((vehicles: any) => {
      this.allVehicles = vehicles;
      // console.log( this.allVehicles);
    });
  }

  getCompanyDetails() {
    this.backendService
      .getCollection<CompanyMaster>('companyMaster')
      .subscribe(data => {
        this.companyDetails = data;
      });
  }

  getEmployeeDetails() {
    this.getAllEmployees().subscribe((emp: any) => {
      this.employeeDetails = emp;
    });
  }

  saveCustomReport(formData: any) {
    this.toasterService.showLoader('Creating...');
    //console.log('formData', formData);
    const activityObj = {
      module: 'report',
      page: 'reportViewerPage',
      action: 'create',
      title: formData.id,
    };
    return this.backendService
      .addDocumentNew(REPORT_COLLECTION_NAME, formData, activityObj)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Custom Report Save Successfully');
        return true;
      })
      .catch(error => {
        console.error('creatVehicleTypeMaster error', error);
        this.toasterService.showToasterWithAction(
          'Custom Report Creation Failed',
          'Ok'
        );
        return false;
      });
  }

  updateReport(id: string, formData: any, updateField: any) {
    this.toasterService.showLoader('Updating...');
    let collectionName = '';
    const activityObj = {
      module: 'reports',
      page: 'reportViewerPage',
      action: 'update',
      title: formData.reportName,
      documentId: id,
    };
    const accountId = this.backendService.accountId; // or however you store it

    if (formData.type === 'system') {
      collectionName = 'systemReport';
    } else if (formData.type === 'custom') {
      collectionName = 'customReport';
    }

    return this.backendService
      .updateDocumentNew(collectionName, id, formData, activityObj)
      .then(() => {
        this.toasterService.closeLoader();
        if (updateField === 'favorite') {
          if (formData?.markAsFav === true) {
            this.toasterService.success('Report Add to Favorites');
          }
          else {
            this.toasterService.success('Report Removed From Favorites');
          }

        }
        else if (updateField === 'restore') {
          this.toasterService.success('Report Restore Successfully');
        }
        else {
          this.toasterService.success('Report Update Successfully');
        }
        return true;
      })
      .catch(error => {
        this.toasterService.showToasterWithAction('Report update failed', 'Ok');
        return false;
      });
  }
  shareReport(id: string, formData: any) {
    this.toasterService.showLoader('Updating...');
    return this.backendService
      .updateDocument(REPORT_COLLECTION_NAME, id, formData)
      .then(() => {
        this.toasterService.closeLoader();
        this.toasterService.success('Report Share Successfully');
        return true;
      })
      .catch(error => {
        this.toasterService.showToasterWithAction('Report Shared failed', 'Ok');
        return false;
      });
  }

  scheduleReport(formData: any) {
    this.toasterService.showLoader('Creating...');
    return this.backendService
      .addDocument('scheduleReports', formData)
      .then((documentReference: DocumentReference) => {
        // the documentReference provides access to the newly created document
        this.toasterService.closeLoader();
        this.toasterService.success('Report scheduled Successfully');
        return true;
      })
      .catch(error => {
        console.error(
          'creatVehicleTypeMaster error',
          error,
          error.getMessage()
        );
        this.toasterService.showToasterWithAction(
          'Report scheduled Failed',
          'Ok'
        );
        return false;
      });
  }

  async deleteCustomReport(id: any, name: string) {
    this.toasterService.showLoader('Deleting...');
    const activityObj: any = {
      module: 'reports',
      page: 'reportViewerPage',
      action: 'delete',
      title: name,
      documentId: id,
    };
    try {
      await this.backendService.deleteDocumentNew(
        REPORT_COLLECTION_NAME,
        id,
        activityObj
      );
      this.toasterService.closeLoader();
      this.toasterService.success('Custom Report Deleted');
      return true;
    } catch (error) {
      this.toasterService.showToasterWithAction(
        'Custom Report Delete Failed',
        'Ok'
      );
      return false;
    }
  }

  formatDate(date: any): string {

    if (!date) return '';

    const d = new Date(date);

    if (isNaN(d.getTime())) return '-';

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
  }

  getTableData(exportOption: ExportOption, startDate: any, endDate: any) {
    this.getReportsData(this.selectModule, this.selectedModuleName, startDate, endDate).subscribe(
      (data: any) => {
        let reportData = [];
        reportData = data;
        // if(this.showDateFilter && startDate && endDate){
        //   reportData=this.getDataAsPerDateRange( data, this.selectedModuleName, this.selectModule, startDate,endDate)
        // }
        // else{
        //   reportData=data;
        // }
        reportData = this.preloadCellValues(reportData);
        //===
        if (this.selectedModuleName === "Low Stock Report") {
          reportData = reportData.map((x: any) => ({
            part: x.part ?? '',
            warehouse: x.warehouse ?? '',
            availableQty: Number(x.availableQty ?? 0),
            minStock: Number(x.minStock ?? 0),
          }));
        }
        //===
        // this.originalData = data;
        // this.dataSource.data = data;
        if (this.activeFilters.length > 0 && this.activeFilters) {
          reportData = this.applyActiveFilters(reportData);
        }
        if (this.groupbyColumn != '') {
          reportData = this.filterGroup(this.groupbyColumn, reportData);
        }
        if (exportOption == ExportOption.CSV) {
          this.exportAsExcel(reportData);
        } else if (exportOption == ExportOption.PDF) {
          this.exportAsPDF(reportData, 'landscape');
        }
      },
      error => {
        console.log('error');
      }
    );
  }

  getReportData(exportOption: ExportOption, startDate: any, endDate: any): Observable<any> {
    return new Observable(obs => {
      this.getReportsData(this.selectModule, this.selectedModuleName, startDate, endDate).subscribe(
        (data: any) => {
          let reportData = [];
          console.log("reportData...", data);
          console.log("this.selectModule, this.selectedModuleName", this.selectModule, this.selectedModuleName);
          reportData = data;
          if (reportData?.length == 0) {
            this.toasterService.showToaster('Data Not Avaliable...');
            this.loaderService.showLoader = false;
            return;
          }
          if (this.selectedModuleName == 'Renewal Register') {
            let docreportData: any = {};
            let cloneReportData = JSON.parse(JSON.stringify(data))
            console.log("cloneReportData", cloneReportData);

            // Step 1: Get unique titles from the array
            const uniqueTitles = [...new Set(data.map((item: any) => item.docMasterId))];
            console.log("uniqueTitles", uniqueTitles);

            // Step 2: Map over unique titles to generate the new array
            const result = uniqueTitles.map(title => {
              // Step 3: Filter the data to get all items for this title
              const filteredData = cloneReportData.filter((item: any) => item.docMasterId === title);

              // Step 4: Calculate the total renewal cost and count
              const totalRenewalCost = filteredData.reduce((sum: any, item: any) => sum + item.renewalCost, 0);

              // Step 5: Return the correct object format
              return {
                docId: title,
                count: filteredData.length,
                totalRenewalCost: totalRenewalCost
              };
            });
            result.forEach((item: any) => {
              let documentName = this.documentMaster.find(
                (x: any) => x.id === item.docId
              )?.title ?? '';
              item['documentName'] = documentName;
            })
            docreportData['documentRenewaCount'] = result;
            docreportData['documentRenewaData'] = cloneReportData;
            console.log("docreportData...", docreportData);
            docreportData.documentRenewaData = this.preloadCellValues(docreportData?.documentRenewaData);
            if (this.activeFilters && this.activeFilters.length > 0) {
              docreportData.documentRenewaData = this.applyActiveFilters(docreportData?.documentRenewaData);
            }

            obs.next(docreportData);
            obs.complete();
            return;

          }
          // if(this.showDateFilter && startDate && endDate){
          //   reportData=this.getDataAsPerDateRange( data, this.selectedModuleName, this.selectModule, startDate,endDate)
          // }
          // else{
          //   reportData=data;
          // }

          reportData = this.preloadCellValues(reportData);

          if (this.activeFilters && this.activeFilters.length > 0) {
            reportData = this.applyActiveFilters(reportData);
          }
          obs.next(reportData);
          obs.complete();

        },
        error => {
          console.log('error');
          obs.error(error);
        }
      );
    });
  }


  getVehicleIssueEntryData(vehicle: any, startDate: any, endDate: any) {
    const queries = [
      where('selectedVehicle', '==', vehicle.id),
      where('serviceDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('serviceDate', '<=', Timestamp.fromDate(new Date(endDate))),
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    return this.backendService
      .getDocumentsWithQuery('maintenanceServiceEntry', queries)
      .then(documents => {
        console.log('Documents retrieved:', documents);
        return documents;
      })
      .catch(error => {
        console.error('Error getting documents:', error);
        throw error;
      });
  }


  filterGroup(groupbyColumn: any, json_data: any): any {
    this.groupbyColumn = groupbyColumn;
    const i = this.selectedColumns.findIndex(
      (res: any) => res == groupbyColumn
    );
    this.selectedColumns.splice(i, 1);
    this.selectedColumns.unshift(groupbyColumn);
    // this.displayedColumns = this.selectedColumns;
    const prepareData: { [key: string]: any } = {};
    json_data.forEach((e: any) => {
      prepareData[e[groupbyColumn]] = prepareData[e[groupbyColumn]]
        ? [...prepareData[e[groupbyColumn]], e]
        : [e];
    });
    return Object.values(prepareData)
      .map((e: any) =>
        e.map((f: any, i: number) => ({
          ...f,
          groupLength: i === 0 ? e.length ?? 1 : -1,
        }))
      )
      .flat(Infinity);
  }

  //#region export
  exportAsExcel(data: any) {
    const module = this.moduleList.find(
      (m: any) => m.name === this.selectedModuleName
    );
    if (this.selectedModuleName === 'Stock Balance Report') {

      const stockData = this.availableStockData ?? [];
      const isConsolidated = this['selectedRole'] === 'consolidated';

      const reportData = this.getStockBalanceReport(stockData, isConsolidated);

      const ws = XLSX.utils.json_to_sheet(reportData);
      const wb = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      XLSX.writeFile(wb, `${this.reportName}.xlsx`);

      return;
    }
    if (
      this.selectedModuleName === 'Stock Inward Register') {
      if (!this.selectedColumns.includes('Part Name')) {
        this.selectedColumns = [...this.selectedColumns];
        this.selectedColumns.splice(8, 0, 'Part Name');
      }
    }
    let selectedRowData = data.map((item: any) => {

      let row: any = {};

      this.selectedColumns.forEach((col: any) => {

        const columnConfig = module?.allColumns.find(
          (c: any) => c.columnDef === col || c.header === col
        );

        if (columnConfig && columnConfig.cell) {
          row[col] = columnConfig.cell(item);
        }

      });

      return row;

    });

    if (selectedRowData && selectedRowData.length) {

      const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(selectedRowData);
      const wb: XLSX.WorkBook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

      XLSX.writeFile(wb, `${this.reportName}.xlsx`);
    }
  }


  async exportAsPDF(
    data: any[],
    orientation: 'portrait' | 'landscape' = 'portrait'): Promise<void> {
    try {
      let headerHTMLString =
        this.reportHeader ||
        '<div style="text-align: center; font-size: 14px;">Default Header</div>';
      let footerHTMLString =
        this.reportFooter ||
        '<div style="text-align: center; font-size: 10px;">Page {pageNum}</div>';
      let customHTMLString = this.generateFiltersHtmlString(this.activeFilters);

      const pdf = new jsPDF({
        orientation: orientation,
        unit: 'pt',
        format: 'a4',
      });

      // this.preloadCellValues(data);

      // Select rows based on the selected columns
      let selectedRowData = data
        ?.map((item: any) => this.getValuesByPropertyNames(item, this?.selectedColumns))
        .filter((rowData: any) => rowData.length > 0 && rowData.some((value: any) => value !== "" && value !== null));

      const { image: headerImg, width: headerWidth, height: headerHeight } = await this.getHtml2Canvas(headerHTMLString);
      const { image: footerImg, width: footerWidth, height: footerHeight } = await this.getHtml2Canvas(footerHTMLString);

      let customImg: string | undefined;
      let customWidth: number | undefined;
      let customHeight: number | undefined;
      if (customHTMLString) {
        const customCanvas = await this.getHtml2Canvas(customHTMLString);
        customImg = customCanvas.image;
        customWidth = customCanvas.width;
        customHeight = customCanvas.height;
      }

      let reportName = this.reportName;
      this.selectedColumns.forEach(x => {
        x = this.capitalize(x);
      });

      // let costColumnIndex = this.selectedColumns.indexOf("Renewal Cost");
      // let costTotal: number = 0;

      // if (costColumnIndex > -1) {
      //   selectedRowData.forEach((row: any) => {
      //     let costValue = row[costColumnIndex];
      //     costTotal += parseFloat(costValue) || 0;
      //   });

      //   let footer: any = [];
      //   this.selectedColumns.forEach((col, index) => {
      //     if (col === "Renewal Cost") {
      //       footer.push(costTotal);
      //     } else {
      //       footer.push('');
      //     }
      //   });
      // }


      // If grouping is enabled, group rows by the selected column
      if (this.groupbyColumn) {
        // Grouping rows by the groupByColumn
        const groupedData: { [key: string]: any[] } = {};
        selectedRowData.forEach((row: any) => {
          const groupValue = row[this.selectedColumns.indexOf(this.groupbyColumn)];
          if (!groupedData[groupValue]) {
            groupedData[groupValue] = [];
          }
          groupedData[groupValue].push(row);
        });
        let currentyPosition = 50;
        let lastGroupName = '';

        // Add the grouped data to the PDF
        for (const groupName in groupedData) {
          const groupRows = groupedData[groupName];

          const pageHeight = pdf.internal.pageSize.height;
          const availableSpace = pageHeight - currentyPosition;
          //  console.log("availableSpace",availableSpace);
          //  console.log("groupName",groupName);
          if (availableSpace < 25) {
            // console.log(availableSpace);       
            pdf.addPage();
            currentyPosition = 50;
          }
          lastGroupName = groupName;
          pdf.setFontSize(12);
          pdf.text(`${groupName}`, pdf.internal.pageSize.width / 2, currentyPosition, { align: 'center' });
          currentyPosition += 10;
          // Add the table for this group
          autoTable(pdf, {
            head: [this.selectedColumns],
            body: groupRows,
            startY: currentyPosition,
            didDrawPage: function (data) {
              if (data.cursor) {
                currentyPosition = data.cursor.y + 40
              }
              // Header
              pdf.setFontSize(20);
              pdf.setTextColor(40);
              pdf.text(reportName, data.settings.margin.left, 22);

              // Footer
              var str = 'Page ' + (pdf.internal.pages.length - 1);
              pdf.setFontSize(10);
              var pageSize = pdf.internal.pageSize;
              var pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
              pdf.text(str, data.settings.margin.left, pageHeight - 10);
            },
          });
          // currentyPosition += 10; 


          // pdf.addPage();
        }
      } else {
        // If no grouping, just render the whole table
        autoTable(pdf, {
          head: [this.selectedColumns],
          body: selectedRowData,
          didDrawPage: function (data) {
            // Header
            pdf.setFontSize(20);
            pdf.setTextColor(40);
            pdf.text(reportName, data.settings.margin.left, 22);

            // Footer
            var str = 'Page ' + (pdf.internal.pages.length - 1);
            pdf.setFontSize(10);
            var pageSize = pdf.internal.pageSize;
            var pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
            pdf.text(str, data.settings.margin.left, pageHeight - 10);
          },
        });
      }

      pdf.save(`${this.reportName}.pdf`);
    } catch (error) {
      console.error('Error generating report PDF:', error);
    }
  }


  // async exportAsPDF(
  //   data: any[],
  //   orientation: 'portrait' | 'landscape' = 'portrait'
  // ): Promise<void> {
  //   try {   

  //     let headerHTMLString =
  //       this.reportHeader ||
  //       '<div style="text-align: center; font-size: 14px;">Default Header</div>';
  //     let footerHTMLString =
  //       this.reportFooter ||
  //       '<div style="text-align: center; font-size: 10px;">Page {pageNum}</div>';
  //     let customHTMLString = this.generateFiltersHtmlString(this.activeFilters);

  //     const pdf = new jsPDF({
  //       orientation: orientation,
  //       unit: 'pt',
  //       format: 'a4',
  //     });
  //     let reportName = this.reportName;
  //     const groupedData = this.groupDataByColumn(data, this.groupbyColumn);

  //     let currentYPosition = 30; 

  //     for (const groupName in groupedData) {
  //       const groupRows = groupedData[groupName];

  //       // Add the group name (as a header)
  //       pdf.setFontSize(12);
  //       pdf.text(`${groupName}`, 70, currentYPosition);
  //       currentYPosition += 20;  // Move down after the group name

  //       // Add the table for the current group
  //       autoTable(pdf, {
  //         head: [this.selectedColumns],
  //         body: groupRows.map((row: any) =>
  //           this.selectedColumns.map((col: string) => row[col])
  //         ), // Ensure the table rows are in the selected column order
  //         startY: currentYPosition,  // Start the table below the group name
  //         didDrawPage: function (data) {
  //           // Header
  //           pdf.setFontSize(20);
  //           pdf.setTextColor(40);
  //           pdf.text(reportName, data.settings.margin.left, 22);

  //           // Footer
  //           var str = 'Page ' + (pdf.internal.pages.length - 1);
  //           pdf.setFontSize(10);
  //           var pageSize = pdf.internal.pageSize;
  //           var pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
  //           pdf.text(str, data.settings.margin.left, pageHeight - 10);
  //         },
  //       });

  //       // Update the Y position for the next group
  //       currentYPosition =  20;  // Add some space after the table before the next group
  //     }

  //     pdf.save(`${this.reportName}.pdf`);
  //   } catch (error) {
  //     console.error('Error generating report PDF:', error);
  //   }
  // }

  private async getHtml2Canvas(
    htmlContent: string
  ): Promise<{ image: string; width: number; height: number }> {
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.top = '-9999px';
    tempContainer.innerHTML = htmlContent;
    document.body.appendChild(tempContainer);

    const canvas = await html2canvas(tempContainer, { scale: 2 });
    document.body.removeChild(tempContainer);

    return {
      image: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
    };
  }



  groupDataByColumn(data: any[], column: string): { [groupName: string]: any[] } {
    const groupedData: { [groupName: string]: any[] } = {};

    data.forEach((row) => {
      const groupName = row[column];
      if (!groupedData[groupName]) {
        groupedData[groupName] = [];
      }
      groupedData[groupName].push(row);
    });

    return groupedData;
  }

  getValuesByPropertyNames(
    jsonObject: any,
    propertyNames: string[]
  ): (string | number | boolean | null)[] {
    const result: (string | number | boolean | null)[] = [];
    // console.log(jsonObject);
    // console.log(propertyNames);
    function search(jsonObj: any) {
      if (Array.isArray(jsonObj)) {
        for (const item of jsonObj) {
          if (typeof item === 'object' && item !== null) {
            search(item);
          }
        }
      } else {
        for (const key in jsonObj) {
          if (propertyNames.includes(key)) {
            let value = jsonObj[key];

            // Convert timestamp to datetime string if the value is a number (assumed to be a timestamp)
            if (
              typeof value === 'object' &&
              value !== null &&
              'seconds' in value &&
              !isNaN(value.seconds)
            ) {
              value = moment(value.toDate()).format('DD/MM/YYYY'); // Convert seconds to datetime string
            }

            // Store the value in the result array
            result[propertyNames.indexOf(key)] = value as
              | string
              | number
              | boolean
              | null;
          }

          // Recursively search nested objects
          const nestedValue = jsonObj[key];
          if (typeof nestedValue === 'object' && nestedValue !== null) {
            search(nestedValue);
          }
        }
      }
    }

    search(jsonObject);

    // Ensure the result has the same length as propertyNames array, filling missing values with null
    return propertyNames.map((_, index) =>
      result[index] !== undefined ? result[index] : null
    );
  }

  generateDynamicTable(data: any[]) {
    if (!Array.isArray(data) || data.length === 0) {
      return '<p>No data available</p>';
    }

    let html = '<table border="1" id="table-data">';
    html += '<thead><tr>';

    // Extract column names dynamically
    const columns = Object.keys(data[0]);
    columns.forEach(column => {
      if (this.selectedColumns.includes(column)) {
        html += `<th>${this.capitalize(column)}</th>`;
      }
    });

    html += '</tr></thead>';
    html += '<tbody>';

    // Populate table rows with data
    data.forEach(item => {
      html += '<tr>';
      columns.forEach(column => {
        if (this.selectedColumns.includes(column)) {
          html += `<td>${item[column]}</td>`;
        }
      });
      html += '</tr>';
    });

    html += '</tbody></table>';
    return html;
  }



  generateReportInfoHtmlString(reportInfo: {
    exportedBy: string;
    exportTime: string;
  }): string {
    // <h2 style="margin-top: 0;">Report Information:</h2>
    return `
<div style="padding: 20px;">
  <ul style="list-style-type: none; padding: 0;">
    <li style="margin-bottom: 10px;">Generated By: ${reportInfo.exportedBy}</li>
    <li style="margin-bottom: 10px;">Generated On: ${reportInfo.exportTime}</li>
  </ul>
</div>`;

    // let htmlString = `
    // <div>
    //   <ul style="list-style-type: none; padding: 0;">`;
    //   filters.forEach((filter, index) => {
    //     htmlString += `<li style="margin-bottom: 10px;">${this.capitalize(filter.column)}: ${filter.values.join(', ')}</li>`;
    //   });

    //   htmlString += `
    //   </ul>
    // </div>`;

    //   return htmlString;
  }

  _table(data: any, cols: any) {
    return {
      table: {
        headerRows: 1,
        body: this._buildTableBody(data, cols),
      },
    };
  }

  _buildTableBody(data: any[], cols: any[]) {
    const body = [];
    body.push(cols);

    data.forEach(function (row: { [x: string]: { toString: () => any } }) {
      // reg obj doesn't have forEach
      const dataRow: any[] = [];

      cols.forEach(function (column: string | number) {
        if (row[column] !== undefined && row[column] !== null) {
          dataRow.push(row[column].toString());
        } else {
          // If cell value is undefined or null, push an empty string
          dataRow.push('');
        }
      });

      body.push(dataRow);
    });

    return body;
  }

  generateFiltersHtmlString(filters: Filter[]): string {
    // <h2 style="margin-top: 0;">Active Filters:</h2>
    let htmlString = '';
    if (filters.length > 0 && !this.isEmptyObject(filters[0])) {
      htmlString = `
      <div>
        <ul style="list-style-type: none; padding: 0;">`;
      filters.forEach((filter, index) => {
        htmlString += `<li style="margin-bottom: 10px;">${this.capitalize(
          filter.column
        )}: ${filter.values.join(', ')}</li>`;
      });

      htmlString += `
        </ul>
      </div>`;
    }

    return htmlString;
  }

  capitalize(text: string): string {
    if (text) {
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
    return '';
  }

  //#endregion

  //#region Data
  // Define your moduleList with the ModuleConfig type
  moduleList: ModuleConfig[] = [
    {
      name: 'Trip Summary',
      collectionName: 'tripSchedule',
      selectedColumns: [
        'Trip ID',
        'Origin',
        'Destination',
        'Start Date',
        'End Date',
        'Driver',
        'Vehicle',
        'Distance Travelled',
        'Duration',
        'Fuel consumption',
      ],
      allColumns: [
        {
          columnDef: 'Trip ID',
          header: 'Trip ID',
          cell: (element: any) => `${element.tripId}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Origin',
          header: 'Origin',
          cell: (element: any) =>
            //`${element.routeDetails.origin.placeName??''}`,
            `${element.routeDetails.origin.placeName ? element.routeDetails.origin.placeName.split(',')[0] : ''}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Destination',
          header: 'Destination',
          cell: (element: any) =>
            `${element.routeDetails.destination.placeName ? element.routeDetails.destination.placeName.split(',')[0] : ''}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Start Date',
          header: 'Start Date',
          cell: (element: any) => `${this.getDateTimeForTrip(element.startDate, element.startTime)}`,
          // `${this.formatDate((element.startDate as Timestamp).toDate())}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },
        {
          columnDef: 'End Date',
          header: 'End Date',
          cell: (element: any) => `${this.getDateTimeForTrip(element.endDate, element.endTime)}`,
          // element.endDate !=null ? `${this.formatDate((element.endDate as Timestamp).toDate())}`:'',
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Driver',
          header: 'Driver',
          cell: (element: any) => {
            const driverInfo = this.employeeDetails.find(
              (x: any) => x.id === element.driverId
            );
            return driverInfo ? driverInfo.name : '';
          },
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },

        {
          columnDef: 'Vehicle',
          header: 'Vehicle',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Distance Travelled',
          header: 'Distance Travelled (km)',
          cell: (element: any) => `${this.getTripTotalDistanceTravelled(element.tripStartOdometerReading, element.tripEndOdometerReading)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true,
        },
        {
          columnDef: 'Duration',
          header: 'Duration (hrs)',
          cell: (element: any) => `${this.getTripDuration(element)}`,
          // `${element.routeDetails.duration}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true,
        },
        {
          columnDef: 'Fuel consumption',
          header: 'Fuel consumption',
          cell: (element: any) => '',//`${element.fixedExpense.fuelCost}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true,
        },


        {
          columnDef: 'Title',
          header: 'Title',
          cell: (element: any) => `${element.title}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },

        {
          columnDef: 'Driver Salary',
          header: 'Driver Salary',
          cell: (element: any) => `${this.getFormatedAmount(element.fixedExpense.driverSalary ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },

        {
          columnDef: 'Toll Charge',
          header: 'Toll Charge',
          cell: (element: any) => `${this.getFormatedAmount(element.fixedExpense.tollCharge ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Total Trip Expense',
          header: 'Total Trip Expense',
          cell: (element: any) => `${this.getFormatedAmount(element.totalTripExpense)}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Vehicle Id',
          header: 'Vehicle Id',
          cell: (element: any) => `${element.vehicleId}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Driver Id',
          header: 'Driver Id',
          cell: (element: any) => `${element.driverId}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Route Latitude',
          header: 'Route Latitude',
          cell: (element: any) =>
            `${element.routeDetails.destination.latitude}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Route Longitude',
          header: 'Route Longitude',
          cell: (element: any) =>
            `${element.routeDetails.destination.longitude}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Route Place',
          header: 'Route Place',
          cell: (element: any) =>
            `${element.routeDetails.destination.placeName}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
      ],
    },
    {
      name: 'Trip Details',
      collectionName: 'tripSchedule',
      selectedColumns: [
        'Title',
        'TripID',
        'Vehicle',
        'Driver',
        'Start Date',
        'End Date',
        'Origin',
        'Destination',
        'Stops Made',
        'Distance travelled(kms)',
        'Fuel used(L)',
        'Trip Purpose',
        'Total Earnings',
        'Total Expenses',
      ],
      allColumns: [
        {
          columnDef: 'Total Expenses',
          header: 'Total Expenses',
          cell: (element: any) => `${this.getFormatedAmount(element.totalTripExpense ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Trip Purpose',
          header: 'Trip Purpose',
          cell: (element: any) => `${element.reportDes ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Total Earnings',
          header: 'Total Earnings',
          cell: (element: any) => `${this.getFormatedAmount(element.expectedEarning ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'TripID',
          header: 'TripID',
          cell: (element: any) => `${element.tripId}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Vehicle',
          header: 'Vehicle',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Driver',
          header: 'Driver',
          cell: (element: any) => {
            const driverInfo = this.employeeDetails.find(
              (x: any) => x.id === element.driverId
            );
            return driverInfo ? driverInfo.name : '';
          },
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Title',
          header: 'Title',
          cell: (element: any) => `${element.title ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Start Date',
          header: 'Start Date',
          cell: (element: any) =>
            `${this.formatDate((element.startDate as Timestamp).toDate())}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'End Date',
          header: 'End Date',
          cell: (element: any) =>
            element.endDate != null ? `${this.formatDate((element.endDate as Timestamp).toDate())}` : '',
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Start Time',
          header: 'Start Time',
          cell: (element: any) =>
            `${element.startTime ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'End Time',
          header: 'End Time',
          cell: (element: any) =>
            `${element.endTime ?? ''}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Distance travelled(kms)',
          header: 'Distance travelled(kms)',
          cell: (element: any) =>
            // `${this.convertToKMs(element.routeDetails.distance)}`,
            `${this.getTripTotalDistanceTravelled(element.tripStartOdometerReading, element.tripEndOdometerReading)} Km`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Trip Duration',
          header: 'Trip Duration',
          cell: (element: any) => `${this.getTripDuration(element)}`,
          //`${element.routeDetails.duration}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Driver Salary',
          header: 'Driver Salary',
          cell: (element: any) => `${this.getFormatedAmount(element.fixedExpense.driverSalary ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Fuel used(L)',
          header: 'Fuel used(L)',
          cell: (element: any) =>
            `${this.convertToLtrs(element.fixedExpense.fuelCost)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Toll Charge',
          header: 'Toll Charge',
          cell: (element: any) => `${this.getFormatedAmount(element.fixedExpense.tollCharge ?? 0)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Vehicle Id',
          header: 'Vehicle Id',
          cell: (element: any) => `${element.vehicleId}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Driver Id',
          header: 'Driver Id',
          cell: (element: any) => `${element.driverId}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Route Latitude',
          header: 'Route Latitude',
          cell: (element: any) =>
            `${element.routeDetails.destination.latitude ?? ''}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Route Longitude',
          header: 'Route Longitude',
          cell: (element: any) =>
            `${element.routeDetails.destination.longitude ?? ''}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Origin',
          header: 'Origin',
          cell: (element: any) => `${element.routeDetails.origin.placeName ? element.routeDetails.origin.placeName.split(',')[0] : ''}`,
          //`${element.routeDetails.origin.placeName??''}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Destination',
          header: 'Destination',
          cell: (element: any) => `${element.routeDetails.destination.placeName ? element.routeDetails.destination.placeName.split(',')[0] : ''}`,
          // `${element.routeDetails.destination.placeName??''}`,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Stops Made',
          header: 'Stops Made',
          cell: (element: any) => {
            this.getStopsCountForTrip(element);
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
      ],
    },
    {
      name: 'Missing / Expired Document',
      collectionName: 'documentSchedule',
      selectedColumns: [
        'Title',
        'Vehicle',
        'Year',
        'Make',
        'Model',
        'Document Type',
        'Expiry Date'
      ],
      allColumns: [
        {
          columnDef: 'Title',
          header: 'Title',
          cell: (element: any) => {
            const matchingDocumentTitle = this.documentMaster.find(
              (x: any) => x.id === element.docMasterId
            );
            return matchingDocumentTitle ? matchingDocumentTitle.title : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Vehicle',
          header: 'Vehicle',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Year',
          header: 'Year',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.yearOfManufacture : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) => {
            const vehicleMakeListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.makeListId ?? '';
            const matchingMake = this.vehicleMake?.find((make: any) => make.id === vehicleMakeListId);
            return matchingMake ? matchingMake.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) => {
            const vehicleModelListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.modelListId ?? '';
            const matchingModel = this.vehicleModel?.find((model: any) => model.id === vehicleModelListId);
            return matchingModel ? matchingModel.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Document Type',
          header: 'Document Type',
          cell: (element: any) => {
            const documentType = this.documentType.find(
              (x: any) => x.id === element.type
            );
            return documentType ? documentType.value ?? '' : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Expiry Date',
          header: 'Expiry Date',
          cell: (element: any) => `${this.formatDate((element?.nextRenewal instanceof Timestamp
            ? element?.nextRenewal?.toDate()
            : element?.nextRenewal))}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
      ],
    },
    {
      name: 'Upcoming Document Expiry',
      collectionName: 'documentSchedule',
      selectedColumns: [
        'Title',
        'Vehicle',
        'Year',
        'Make',
        'Model',
        'Document Type',
        'Days Remaining',
      ],
      allColumns: [
        {
          columnDef: 'Title',
          header: 'Title',
          cell: (element: any) => {
            const matchingDocumentTitle = this.documentMaster.find(
              (x: any) => x.id === element.docMasterId
            );
            return matchingDocumentTitle ? matchingDocumentTitle.title : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Vehicle',
          header: 'Vehicle',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Year',
          header: 'Year',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.yearOfManufacture : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) => {
            const vehicleMakeListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.makeListId ?? '';
            const matchingMake = this.vehicleMake?.find((make: any) => make.id === vehicleMakeListId);
            return matchingMake ? matchingMake.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) => {
            const vehicleModelListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.modelListId ?? '';
            const matchingModel = this.vehicleModel?.find((model: any) => model.id === vehicleModelListId);
            return matchingModel ? matchingModel.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Document Type',
          header: 'Document Type',
          cell: (element: any) => {
            const documentType = this.documentType.find(
              (x: any) => x.id === element.type
            );
            return documentType ? documentType?.value ?? '' : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Days Remaining',
          header: 'Days Remaining',
          cell: (element: any) =>
            `${this.calculateRemainingTime(element?.nextRenewal)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        // {
        //   columnDef: 'Expiry Date',
        //   header: 'Expiry Date',
        //   cell: (element: any) =>
        //     element?.nextRenewal != undefined || null ? `${this.formatDate((element?.nextRenewal as Timestamp)?.toDate())}` : '',
        //   sortable: true,
        //   filterable: true,
        //   width: '100px',
        // },
        {
          columnDef: 'Expiry Date',
          header: 'Expiry Date',
          cell: (element: any) => {
            const nextRenewal = element?.nextRenewal ?? null;
            if (nextRenewal) {
              if (nextRenewal instanceof Timestamp) {
                return this.formatDate(nextRenewal?.toDate())
              }
              else if (nextRenewal instanceof Date) {
                return this.formatDate(nextRenewal)
              }
              else if (moment.isMoment(nextRenewal)) {
                let date = nextRenewal.toDate();
                return this.formatDate(date);
              }
              else {
                return nextRenewal;
              }
              // let date = nextRenewal instanceof Timestamp ? nextRenewal.toDate() : nextRenewal;
              // console.log("after format",date)
              // return this.formatDate(date)
            } else {
              return '';
            }
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        // {
        //   columnDef: 'Expiry Date',
        //   header: 'Expiry Date',
        //   cell: (element: any) => {
        //     const renewal = element?.nextRenewal;

        //     if (!renewal) return ''; // if undefined/null → return blank

        //     // if it's already a JS Date
        //     if (renewal instanceof Timestamp) {
        //       console.log("renewal",renewal);
        //       return renewal?.toDate();
        //     }

        //     // if it's already a JS Date
        //     if (renewal instanceof Date) {
        //       return this.formatDate(renewal);
        //     }

        //     // if it's a string (ISO or normal date)
        //     if (typeof renewal === 'string' || typeof renewal === 'number') {
        //       return this.formatDate(new Date(renewal));
        //     }

        //     return '';
        //   },
        //   sortable: true,
        //   filterable: true,
        //   width: '100px',
        // }

      ],
    },
    {
      name: 'Vehicle Document',
      collectionName: 'documentSchedule',
      selectedColumns: [
        'Title',
        'Vehicle',
        'Year',
        'Make',
        'Model',
        'Document Type',
        'Expiry Date'
      ],
      allColumns: [
        {
          columnDef: 'Title',
          header: 'Title',
          cell: (element: any) => {
            const matchingDocumentTitle = this.documentMaster.find(
              (x: any) => x.id === element.docMasterId
            );
            return matchingDocumentTitle ? matchingDocumentTitle.title : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Vehicle',
          header: 'Vehicle',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Year',
          header: 'Year',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.yearOfManufacture : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) => {
            const vehicleMakeListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.makeListId ?? '';
            const matchingMake = this.vehicleMake?.find((make: any) => make.id === vehicleMakeListId);
            return matchingMake ? matchingMake.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) => {
            const vehicleModelListId = this.allVehicles?.find((x: any) => x.id === element.vehicleId)?.modelListId ?? '';
            const matchingModel = this.vehicleModel?.find((model: any) => model.id === vehicleModelListId);
            return matchingModel ? matchingModel.value : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Document Type',
          header: 'Document Type',
          cell: (element: any) => {
            const documentType = this.documentType.find(
              (x: any) => x.id === element.type
            );
            return documentType ? documentType.value ?? '' : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Days Remaining',
          header: 'Days Remaining',
          cell: (element: any) =>
            `${this.calculateRemainingTime(element.lastRenewal)}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Next Renewal',
          header: 'Next Renewal',
          cell: (element: any) => `${this.formatDate((element?.nextRenewal instanceof Timestamp
            ? element?.nextRenewal?.toDate()
            : element?.nextRenewal))}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Expiry Date',
          header: 'Expiry Date',
          cell: (element: any) => `${this.formatDate((element?.nextRenewal instanceof Timestamp
            ? element?.nextRenewal?.toDate()
            : element?.nextRenewal))}`,
          sortable: true,
          filterable: true,
          width: '100px',
        },
      ],
    },

    {
      name: 'Renewal Register',
      collectionName: 'documentRenewal',

      selectedColumns: [
        'Vehicle Number',
        'Document Name',
        'Receipt No',
        'Receipt Date',
        'From Period',
        'To Period',
        'Renewal Cost',
        'Other Charges',
        'Remarks'
      ],
      allColumns: [
        {
          columnDef: 'Vehicle Number',
          header: 'Vehicle Number',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
          total: false,
        },
        {
          columnDef: 'Document Name',
          header: 'Document Name',
          cell: (element: any) => {
            const matchingDocumentTitle = this.documentMaster?.find(
              (x: any) => x.id === element.docMasterId
            );
            return matchingDocumentTitle ? matchingDocumentTitle.title : '';
          },
          sortable: true,
          filterable: true,
          width: '200px',
          total: false,
        },
        {
          columnDef: 'Receipt No',
          header: 'Receipt No',
          cell: (element: any) => `${element.receiptNumber ?? ''}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: false,

        },
        {
          columnDef: 'Receipt Date',
          header: 'Receipt Date',
          // cell: (element: any) => `${this.formatDate((element.receiptDate as Timestamp).toDate())}`,
          cell: (element: any) => {
            const receiptDate = element?.receiptDate ?? null;
            if (receiptDate) {
              if (receiptDate instanceof Timestamp) {
                return this.formatDate(receiptDate?.toDate())
              }
              else if (receiptDate instanceof Date) {
                return this.formatDate(receiptDate)
              }
              else if (moment.isMoment(receiptDate)) {
                let date = receiptDate.toDate();
                return this.formatDate(date);
              }
              else {
                return receiptDate;
              }
              // let date = nextRenewal instanceof Timestamp ? nextRenewal.toDate() : nextRenewal;
              // console.log("after format",date)
              // return this.formatDate(date)
            } else {
              return '';
            }
          },
          sortable: true,
          filterable: false,
          width: '100px',
          total: false,
        },
        {
          columnDef: 'From Period',
          header: 'From Period',
          // cell: (element: any) => `${this.formatDate((element.validityPeriodFromDate as Timestamp).toDate())}`,
          cell: (element: any) => {
            const validityPeriodFromDate = element?.validityPeriodFromDate ?? null;
            if (validityPeriodFromDate) {
              if (validityPeriodFromDate instanceof Timestamp) {
                return this.formatDate(validityPeriodFromDate?.toDate())
              }
              else if (validityPeriodFromDate instanceof Date) {
                return this.formatDate(validityPeriodFromDate)
              }
              else if (moment.isMoment(validityPeriodFromDate)) {
                let date = validityPeriodFromDate.toDate();
                return this.formatDate(date);
              }
              else {
                return validityPeriodFromDate;
              }
              // let date = nextRenewal instanceof Timestamp ? nextRenewal.toDate() : nextRenewal;
              // console.log("after format",date)
              // return this.formatDate(date)
            } else {
              return '';
            }
          },
          sortable: true,
          filterable: false,
          width: '100px',
          total: false,
        },
        {
          columnDef: 'To Period',
          header: 'To Period',
          // cell: (element: any) => `${this.formatDate((element.validityPeriodToDate as Timestamp).toDate())}`,
          cell: (element: any) => {
            const validityPeriodToDate = element?.validityPeriodToDate ?? null;
            if (validityPeriodToDate) {
              if (validityPeriodToDate instanceof Timestamp) {
                return this.formatDate(validityPeriodToDate?.toDate())
              }
              else if (validityPeriodToDate instanceof Date) {
                return this.formatDate(validityPeriodToDate)
              }
              else if (moment.isMoment(validityPeriodToDate)) {
                let date = validityPeriodToDate.toDate();
                return this.formatDate(date);
              }
              else {
                return validityPeriodToDate;
              }
              // let date = nextRenewal instanceof Timestamp ? nextRenewal.toDate() : nextRenewal;
              // console.log("after format",date)
              // return this.formatDate(date)
            } else {
              return '';
            }
          },
          sortable: true,
          filterable: false,
          width: '100px',
          total: false,
        },
        {
          columnDef: 'Renewal Cost',
          header: 'Renewal Cost',
          cell: (element: any) => `${this.getFormatedAmount(element.renewalCost ?? 0)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true,
        },
        {
          columnDef: 'Other Charges',
          header: 'Other Charges',
          cell: (element: any) => `${this.getFormatedAmount(element.otherCharges ?? 0)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true,
        },
        {
          columnDef: 'Remarks',
          header: 'Remarks',
          cell: (element: any) => `${element.remarks ?? ''}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: false,
        },

      ],
    },

    {
      name: 'Maintenance Register',
      collectionName: 'maintenanceServiceEntry',
      selectedColumns: [
        'Ref No',
        'Service Date',
        'Vehicle No',
        'Odometer Reading',
        'Service Provider',
        // 'Time',
        'Labour Cost',
        'Part Cost',
        'Tax Amount',
        'Total'
      ],
      allColumns: [
        {
          columnDef: 'Ref No',
          header: 'Ref No',
          cell: (element: any) => `${element.refId ?? ''}`,
          sortable: true,
          filterable: false,
          width: '100px',
        },
        {
          columnDef: 'Service Date',
          header: 'Service Date',
          // cell: (element: any) => `${this.formatDate((element.serviceDate as Timestamp).toDate())}`,
          cell: (element: any) =>
            `${this.formatDate(element.serviceDate)}`,
          sortable: true,
          filterable: false,
          width: '100px',
        },
        {
          columnDef: 'Odometer Reading',
          header: 'Odometer Reading',
          cell: (element: any) => `${element.odometerReading} km`,
          sortable: true,
          filterable: false,
          width: '100px',
        },
        {
          columnDef: 'Vehicle No',
          header: 'Vehicle No',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.selectedVehicle
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
        },
        {
          columnDef: 'Service Provider',
          header: 'Service Provider',
          // cell: (element: any) => {
          //   const matchingServiceProvider = this.serviceProviderData.find(
          //     (x: any) => x.id === element.serviceProvider
          //   );
          //   return matchingServiceProvider &&
          //     (matchingServiceProvider?.locationName || matchingServiceProvider?.vendorName)
          //     ? matchingServiceProvider?.vendorName || matchingServiceProvider?.locationName
          //     : '-';
          // },
          cell: (e: any) => e.__serviceProvider,
          sortable: true,
          filterable: true,
          width: '200px',
        },
        {
          columnDef: 'Time',
          header: 'Time',
          cell: (element: any) => `${this.calculateTotalTime(element)}`,
          // sortable: true,
          // filterable: false,
          // width: '100px',
        },
        // {
        //   columnDef: 'Labour Cost',
        //   header: 'Labour Cost',
        //   cell: (element: any) => `${this.calculateTotalForServiceEntry(element, 'labour cost')}`,
        //   sortable: true,
        //   filterable: false,
        //   width: '100px',
        // },
        // {
        //   columnDef: 'Part Cost',
        //   header: 'Part Cost',
        //   cell: (element: any) => `${this.calculateTotalForServiceEntry(element, 'part cost')}`,
        //   sortable: true,
        //   filterable: false,
        //   width: '100px',
        // },
        // {
        //   columnDef: 'Tax Amount',
        //   header: 'Tax Amount',
        //   cell: (element: any) => `${this.calculateTotalForServiceEntry(element, 'taxAmount')}`,
        //   sortable: true,
        //   filterable: false,
        //   width: '100px',
        // },
        // {
        //   columnDef: 'Total',
        //   header: 'Total',
        //   cell: (element: any) => `${this.calculateTotalForServiceEntry(element, 'totalAmount')}`,
        //   sortable: true,
        //   filterable: false,
        //   width: '100px',
        // },
        {
          columnDef: 'Labour Cost',
          header: 'Labour Cost',
          cell: (e: any) => e.__labourCost,
        },

        {
          columnDef: 'Part Cost',
          header: 'Part Cost',
          cell: (e: any) => e.__partCost,
        },

        {
          columnDef: 'Tax Amount',
          header: 'Tax Amount',
          cell: (e: any) => e.__taxAmount,
        },

        {
          columnDef: 'Total',
          header: 'Total',
          cell: (e: any) => e.__totalAmount,
        },



      ],
    },
    {
      name: 'Fuel Register',
      collectionName: 'fuelEntryMaster',
      selectedColumns: [
        'Vehicle No',
        'Fuel Date',
        'Fuel Station Name',
        'Receipt Number',
        'Fuel Qty',
        'Fuel Rate',
        'Fuel Amount',
        'Payment Mode',
        'Driver Name'

      ],
      allColumns: [
        {
          columnDef: 'Vehicle No',
          header: 'Vehicle No',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },

        {
          columnDef: 'Fuel Date',
          header: 'Fuel Date',
          cell: (element: any) => ` ${element.fuelDate != undefined ? this.formatDate((element.fuelDate as Timestamp).toDate()) : ''} `,
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },


        {
          columnDef: 'Fuel Station Name',
          header: 'Fuel Station Name',
          cell: (element: any) => {
            const fuelVal = this.fuelStationList?.find(
              (x: any) => x.id === element.fuelStationId
            );
            return fuelVal ? fuelVal.vendorName : '-';
          },
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Receipt Number',
          header: 'Receipt Number',
          cell: (element: any) => `${element.receiptNumber}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Fuel Qty',
          header: 'Fuel Qty',
          cell: (element: any) => `${this.getFormatedAmount(element.fuelQty)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        },
        {
          columnDef: 'Fuel Rate',
          header: 'Fuel Rate',
          cell: (element: any) => `${this.getFormatedAmount(element.fuelRate)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        },
        {
          columnDef: 'Fuel Amount',
          header: 'Fuel Amount',
          cell: (element: any) => element.fuelAmount
            ? `${this.getFormatedAmount(element.fuelAmount)}`
            : '-',
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        },
        {
          columnDef: 'Payment Mode',
          header: 'Payment Mode',
          cell: (element: any) => element?.paymentMode
            ? this.getPaymentMode(element?.paymentMode)
            : '-',
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Driver Name',
          header: 'Driver Name',
          cell: (element: any) => {
            const driverInfo = this.employeeDetails.find(
              (x: any) => x.id === element.driverId
            );
            return driverInfo ? driverInfo.name : '';
          },
          sortable: true,
          filterable: false,
          width: '100px',
          total: false
        },

      ],
    },
    {
      name: 'Fuel Summary',
      collectionName: 'fuelEntryMaster',
      selectedColumns: [
        'Vehicle No',
        'No Of Times Refuel',
        'Fuel Quantity',
        'Fuel Amount',
      ],
      allColumns: [
        {
          columnDef: 'Vehicle No',
          header: 'Vehicle No',
          cell: (element: any) => {
            const matchingVehicle = this.allVehicles.find(
              (x: any) => x.id === element.vehicleId
            );
            return matchingVehicle ? matchingVehicle.numberPlate : '';
          },
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },

        {
          columnDef: 'No Of Times Refuel',
          header: 'No Of Times Refuel',
          cell: (element: any) => ` ${element.refuelCount}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        },


        {
          columnDef: 'Fuel Quantity',
          header: 'Fuel Quantity',
          cell: (element: any) => `${this.getFormatedAmount(element.totalFuelQty)}`,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        },

        {
          columnDef: 'Fuel Amount',
          header: 'Fuel Amount',
          cell: (element: any) => element.totalFuelAmount
            ? `${this.getFormatedAmount(element.totalFuelAmount)}`
            : 0,
          sortable: true,
          filterable: false,
          width: '100px',
          total: true
        }

      ],
    },
    {
      name: 'Stock Inward Register',
      collectionName: 'stockInwardEntry',
      selectedColumns: [
        'Inward Entry ID',
        'Inward Date',
        'Inward Type',
        'Supplier Name',
        'Part Name',
        'Source Warehouse (for Transfers)',
        'Received By',
        'Total Items',
        'Total Value'
      ],
      allColumns: [
        {
          columnDef: 'Inward Entry ID',
          header: 'Inward Entry ID',
          cell: (element: any) => ` ${element.refId}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Inward Date',
          header: 'Inward Date',
          cell: (element: any) =>
            `${this.formatDate(
              element?.inwardDate instanceof Timestamp
                ? element?.inwardDate.toDate()
                : element?.inwardDate
            )}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Inward Type',
          header: 'Inward Type',
          cell: (element: any) => `${element.inwardType}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Supplier Name',
          header: 'Supplier Name',
          cell: (element: any) => `${element.supplierName}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Part Name',
          header: 'Part Name',
          cell: (element: any) => {
            if (!element.partName) return '';
            const parts = element.partName.split(',');
            if (parts.length <= 2) {
              return element.partName;
            }
            return parts.slice(0, 2).join(', ') + '...';
          },
          sortable: true,
          filterable: true
        },
        {
          columnDef: 'Source Warehouse (for Transfers)',
          header: 'Source Warehouse (for Transfers)',
          cell: (element: any) => `${element.warehouse}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Received By',
          header: 'Received By',
          cell: (element: any) => `${element.receivedBy}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: false
        },
        {
          columnDef: 'Total Items',
          header: 'Total Items',
          cell: (element: any) => `${element.qtyReceived}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: true
        },
        {
          columnDef: 'Total Value',
          header: 'Total Value',
          cell: (element: any) => `${element.totalValue}`,
          sortable: true,
          filterable: true,
          width: '100px',
          total: true
        }
      ],
    },
    {
      name: 'Stock Inward Register (Detailed)',
      collectionName: 'stockInwardEntry',
      selectedColumns: [
        "Inward Entry ID",
        "Inward Date",
        "Inward Type",
        "Supplier Name",
        "Party Ref. No",
        "Party Ref. Date",
        "Linked Stock Outward Entry ID",
        "Source Warehouse",
        "Receiving Warehouse",
        "Part Name",
        "Make",
        "Model",
        "Condition",
        "Rack/Slot/Beam",
        "In Warranty",
        "Warranty Period",
        "Warranty Start Date",
        "Warranty Expiry Date",
        "Part Serial Number(s)",
        "Faulty Part Replacement Action",
        "Received By",
        "Notes/Remarks",
        "Qty Received",
        "Unit Price",
        "Total Value"
      ],
      allColumns: [
        {
          columnDef: 'Inward Entry ID',
          header: 'Inward Entry ID',
          cell: (element: any) => ` ${element?.refId}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Inward Date',
          header: 'Inward Date',
          cell: (element: any) => ` ${this.formatDate(
            element?.inwardDate instanceof Timestamp ? element?.inwardDate.toDate() : element?.inwardDate
          )}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Inward Type',
          header: 'Inward Type',
          cell: (element: any) => ` ${element?.inwardType}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Supplier Name',
          header: 'Supplier Name',
          cell: (element: any) => ` ${element?.supplierName}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Party Ref. No',
          header: 'Party Ref. No',
          cell: (element: any) => ` ${element?.partyRefNumber}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Party Ref. Date',
          header: 'Party Ref. Date',
          cell: (element: any) => ` ${this.formatDate(
            element?.partyRefDate instanceof Timestamp ? element?.partyRefDate.toDate() : element?.partyRefDate
          )}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Linked Stock Outward Entry ID',
          header: 'Linked Stock Outward Entry ID',
          cell: (element: any) => ` ${element?.linkStockOEI}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Source Warehouse',
          header: 'Source Warehouse',
          cell: (element: any) => ` ${element?.sourceWarehouse}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Receiving Warehouse',
          header: 'Receiving Warehouse',
          cell: (element: any) => ` ${element?.warehouse}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        // {
        //   columnDef: 'Part Name',
        //   header: 'Part Name',
        //   cell: (element: any) =>
        //     this.partData?.find((p: any) => p.id === element?.part)?.partName ?? '',
        //   sortable: true,
        //   filterable: true,
        //   width: '250px',
        //   total: false
        // },
        // {
        //   columnDef: 'Make',
        //   header: 'Make',
        //   cell: (element: any) =>
        //     this.partMake?.find((m: any) => m.id === element?.make)?.value ?? '',
        //   sortable: true,
        //   filterable: true,
        //   width: '250px',
        //   total: false
        // },
        // {
        //   columnDef: 'Model',
        //   header: 'Model',
        //   cell: (element: any) =>
        //     this.partModel?.find((m: any) => m.id === element?.model)?.value ?? '',
        //   sortable: true,
        //   filterable: true,
        //   width: '250px',
        //   total: false
        // },

        //===
        {
          columnDef: 'Part Name',
          header: 'Part Name',
          cell: (element: any) => ` ${element?.part ?? '-'}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) => ` ${element?.make ?? '-'}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) => ` ${element?.model ?? '-'}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },

        //===
        {
          columnDef: 'Condition',
          header: 'Condition',
          cell: (element: any) => ` ${element?.conditionOfStock}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Rack/Slot/Beam',
          header: 'Rack/Slot/Beam',
          cell: (element: any) => ` ${element?.partNumber}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'In Warranty',
          header: 'In Warranty',
          cell: (element: any) => ` ${element?.inWarranty ? 'Yes' : 'No'}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Warranty Period',
          header: 'Warranty Period',
          cell: (element: any) => ` ${element?.warrantyPeriod}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        // {
        //   columnDef: 'Warranty Start Date',
        //   header: 'Warranty Start Date',
        //   cell: (element: any) => ` ${this.formatDate(
        //     element?.warrantyStartDate instanceof Timestamp ? element?.warrantyStartDate.toDate() : element?.warrantyStartDate
        //   )}`,
        //   sortable: true,
        //   filterable: true,
        //   width: '250px',
        //   total: false
        // },
        // {
        //   columnDef: 'Warranty Expiry Date',
        //   header: 'Warranty Expiry Date',
        //   cell: (element: any) => ` ${this.formatDate(
        //     element?.warrantyExpiryDate instanceof Timestamp ? element?.warrantyExpiryDate.toDate() : element?.warrantyExpiryDate
        //   )}`,
        //   sortable: true,
        //   filterable: true,
        //   width: '250px',
        //   total: false
        // },

        //===
        {
          columnDef: 'Warranty Start Date',
          header: 'Warranty Start Date',
          cell: (element: any) => {
            const d = element?.warrantyStartDate;
            if (!d) return ' -';
            const dt = d instanceof Timestamp ? d.toDate() : d;
            if (!(dt instanceof Date) || isNaN(dt.getTime())) return ' -';
            return ` ${this.formatDate(dt)}`;
          },
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        }
        , {
          columnDef: 'Warranty Expiry Date',
          header: 'Warranty Expiry Date',
          cell: (element: any) => {
            const d = element?.warrantyExpiryDate;
            if (!d) return ' -';
            const dt = d instanceof Timestamp ? d.toDate() : d;
            if (!(dt instanceof Date) || isNaN(dt.getTime())) return ' -';
            return ` ${this.formatDate(dt)}`;
          },
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        }
        ,
        //===
        {
          columnDef: 'Part Serial Number(s)',
          header: 'Part Serial Number(s)',
          cell: (element: any) => ` ${element?.partSerialNumber}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Faulty Part Replacement Action',
          header: 'Faulty Part Replacement Action',
          cell: (element: any) => ` ${element?.faultyPartReplace}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Received By',
          header: 'Received By',
          cell: (element: any) => ` ${element?.receivedBy}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Notes/Remarks',
          header: 'Notes/Remarks',
          cell: (element: any) => ` ${element?.remarks}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: false
        },
        {
          columnDef: 'Qty Received',
          header: 'Qty Received',
          cell: (element: any) => ` ${element?.qtyReceived}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: true
        },
        {
          columnDef: 'Unit Price',
          header: 'Unit Price',
          cell: (element: any) => ` ${element?.unitPrice}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: true
        },
        {
          columnDef: 'Total Value',
          header: 'Total Value',
          cell: (element: any) => ` ${element?.totalValue}`,
          sortable: true,
          filterable: true,
          width: '250px',
          total: true
        }
      ]

    },
    {
      name: 'Stock Outward Register',
      collectionName: 'stockOutwardEntry',
      selectedColumns: [
        "Outward Entry ID",
        "Outward Date",
        "Outward Type",
        "Destination (Warehouse/Vehicle)",
        "Source Warehouse",
        "Part Name",
        "Make",
        "Model",
        "Condition",
        "Serial Numbers",
        "Issued By",
        "Remarks",
        "Qty Outward",
        "Unit Price",
        "Total Cost"
      ],
      allColumns: [
        {
          columnDef: 'Outward Entry ID',
          header: 'Outward Entry ID',
          cell: (element: any) => `${element.refId}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Outward Date',
          header: 'Outward Date',
          cell: (element: any) =>
            `${this.formatDate(element.outwardDate instanceof Timestamp ? element.outwardDate.toDate() : element.outwardDate)}`,
          sortable: true,
          filterable: true,
          width: '130px',
          total: false
        },
        {
          columnDef: 'Outward Type',
          header: 'Outward Type',
          cell: (element: any) => `${element.outwardType}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: false
        },
        {
          columnDef: 'Destination (Warehouse/Vehicle)',
          header: 'Destination (Warehouse/Vehicle)',
          cell: (element: any) => `${element.destinationWarehouse}`,
          sortable: true,
          filterable: true,
          width: '200px',
          total: false
        },
        {
          columnDef: 'Source Warehouse',
          header: 'Source Warehouse',
          cell: (element: any) => `${element.warehouse}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: false
        },
        {
          columnDef: 'Part Name',
          header: 'Part Name',
          cell: (element: any) => `${element.part}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) => `${element.make}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) => `${element.model}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Condition',
          header: 'Condition',
          cell: (element: any) => `${element.conditionOfStock}`,
          sortable: true,
          filterable: true,
          width: '160px',
          total: false
        },
        {
          columnDef: 'Serial Numbers',
          header: 'Serial Numbers',
          cell: (element: any) => `${element.partSerialNumber}`,
          sortable: true,
          filterable: true,
          width: '180px',
          total: false
        },
        {
          columnDef: 'Issued By',
          header: 'Issued By',
          cell: (element: any) => `${element.issuedBy}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: false
        },
        {
          columnDef: 'Remarks',
          header: 'Remarks',
          cell: (element: any) => `${element.remarks}`,
          sortable: true,
          filterable: true,
          width: '180px',
          total: false
        },
        {
          columnDef: 'Qty Outward',
          header: 'Qty Outward',
          cell: (element: any) => `${element.issuedQty}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: true
        },
        {
          columnDef: 'Unit Price',
          header: 'Unit Price',
          cell: (element: any) => `${element.unitPrice}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: true
        },
        {
          columnDef: 'Total Cost',
          header: 'Total Cost',
          cell: (element: any) => `${element.totalCost}`,
          sortable: true,
          filterable: true,
          width: '130px',
          total: true
        }
      ]
    },
    {
      name: 'Stock Balance Report',
      collectionName: 'availableStock',
      selectedColumns: [
        "Part Name",
        "Make",
        "Model",
        "Warehouse",
        "Available Quantity",
        "Unit Price",
        "Total Value",
        "Last Inward Date",
        "Last Outward Date",
        "Min Stock Level"
      ],
      allColumns: [
        {
          columnDef: 'Part Name',
          header: 'Part Name',
          cell: (element: any) =>
            this.partData?.find((p: any) => p.id === element?.part)?.partName ?? '',
          sortable: true,
          filterable: true,
          width: '150px',
          total: false
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) =>
            this.partMake?.find((m: any) => m.id === element?.make)?.value ?? '',
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) =>
            this.partModel?.find((m: any) => m.id === element?.model)?.value ?? '',
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Warehouse',
          header: 'Warehouse',
          cell: (element: any) => `${element?.warehouse}`,
          sortable: true,
          filterable: true,
          width: '160px',
          total: false
        },
        {
          columnDef: 'Available Quantity',
          header: 'Available Quantity',
          cell: (element: any) => `${element?.availableQty}`,
          sortable: true,
          filterable: true,
          width: '130px',
          total: true
        },
        {
          columnDef: 'Unit Price',
          header: 'Unit Price',
          cell: (element: any) => `${element?.unitPrice}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Total Value',
          header: 'Total Value',
          cell: (element: any) => `${element?.['Total Value'] ?? ''}`,
          sortable: true,
          filterable: true,
          width: '120px',
          total: true
        },
        {
          columnDef: 'Last Inward Date',
          header: 'Last Inward Date',
          cell: (element: any) => `${element?.lastInwardDate}`,
          sortable: true,
          filterable: true,
          width: '160px',
          total: false
        },
        {
          columnDef: 'Last Outward Date',
          header: 'Last Outward Date',
          cell: (element: any) => `${element?.lastOutwardDate}`,
          sortable: true,
          filterable: true,
          width: '160px',
          total: false
        },
        {
          columnDef: 'Min Stock Level',
          header: 'Min Stock Level',
          cell: (element: any) => `${element?.minStockLevel}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: false
        }
      ],


    },
    {
      name: 'Low Stock Report',
      collectionName: 'availableStock',
      // selectedColumns: [
      //   "Part Name",
      //   "Warehouse",
      //   "Available Quantity",
      //   "Minimum Stock Level"
      // ],
      selectedColumns: [
        "part",
        "warehouse",
        "availableQty",
        "minStock"
      ],
      // allColumns: [
      //   {
      //     columnDef: 'Part Name',
      //     header: 'Part Name',
      //     cell: (element: any) =>
      //       this.partData?.find((p: any) => p.id === element?.part)?.partName ?? '',
      //     sortable: true,
      //     filterable: true,
      //     width: '150px',
      //     total: false
      //   },
      //   {
      //     columnDef: 'Warehouse',
      //     header: 'Warehouse',
      //     cell: (element: any) => `${element?.warehouse}`,
      //     sortable: true,
      //     filterable: true,
      //     width: '160px',
      //     total: false
      //   },
      //   {
      //     columnDef: 'Available Quantity',
      //     header: 'Available Quantity',
      //     cell: (element: any) => `${element?.availableQty}`,
      //     sortable: true,
      //     filterable: true,
      //     width: '130px',
      //     total: false
      //   },
      //   {
      //     columnDef: 'Minimum Stock Level',
      //     header: 'Minimum Stock Level',
      //     cell: (element: any) => `${element?.minStockLevel}`,
      //     sortable: true,
      //     filterable: true,
      //     width: '140px',
      //     total: false
      //   }
      // ],

      allColumns: [
        {
          columnDef: 'part',
          header: 'Part Name',
          cell: (element: any) => `${element?.part ?? ''}`,
        },
        {
          columnDef: 'warehouse',
          header: 'Warehouse',
          cell: (element: any) => `${element?.warehouse ?? ''}`,
        },
        {
          columnDef: 'availableQty',
          header: 'Available Quantity',
          cell: (element: any) => `${element?.availableQty ?? 0}`,
        },
        {
          columnDef: 'minStock',
          header: 'Minimum Stock Level',
          cell: (element: any) => `${element?.minStock ?? 0}`,
        }
      ]

    },



    {
      name: 'Warehouse-wise Stock Movement Report',
      collectionName: 'availableStock',
      selectedColumns: [
        "Part Name",
        "Make",
        "Model",
        "Opening Stock",
        "Inward Qty",
        "Outward Qty",
        "Net Movement",
        "Closing Stock"
      ],
      allColumns: [
        {
          columnDef: 'Part Name',
          header: 'Part Name',
          cell: (element: any) =>
            this.partData?.find((p: any) => p.id === element?.part)?.partName ?? '',
          sortable: true,
          filterable: true,
          width: '150px',
          total: false
        },
        {
          columnDef: 'Make',
          header: 'Make',
          cell: (element: any) =>
            this.partMake?.find((m: any) => m.id === element?.make)?.value ?? '',
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Model',
          header: 'Model',
          cell: (element: any) =>
            this.partModel?.find((m: any) => m.id === element?.model)?.value ?? '',
          sortable: true,
          filterable: true,
          width: '120px',
          total: false
        },
        {
          columnDef: 'Opening Stock',
          header: 'Opening Stock',
          cell: (element: any) => `${element?.openingStock}`,
          sortable: true,
          filterable: true,
          width: '160px',
          total: true
        },
        {
          columnDef: 'Inward Qty',
          header: 'Inward Qty',
          cell: (element: any) => `${element?.inwardQty}`,
          sortable: true,
          filterable: true,
          width: '130px',
          total: true
        },
        {
          columnDef: 'Outward Qty',
          header: 'Outward Qty',
          cell: (element: any) => `${element?.outwardQty}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: true
        },
        {
          columnDef: 'Net Movement',
          header: 'Net Movement',
          cell: (element: any) => `${element?.netMovement}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: true
        },
        {
          columnDef: 'Closing Stock',
          header: 'Closing Stock',
          cell: (element: any) => `${element?.closingStock}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: true
        },
        {
          columnDef: 'warehouse',
          header: 'warehouse',
          cell: (element: any) => `${element?.warehouse}`,
          sortable: true,
          filterable: true,
          width: '140px',
          total: true
        },
      ],


    },

    // Add more module configurations as needed
  ];


  // ReportData: ReportData[] = [

  // ];


  preloadCellValues(data: any[]) {

    if (!Array.isArray(data)) return [];

    const columns = this.moduleList.find(
      (res: any) => res.name == this.selectedModuleName
    );

    if (!columns) return data;

    const columnConfigs = columns?.allColumns.filter((res: any) =>
      this.selectedColumns.includes(res?.columnDef)
    );

    const allRows = [...data];

    allRows.forEach((row: any) => {

      columnConfigs.forEach((column: any) => {
        this.getCellValue(column, row, data);
      });

    });

    return allRows; // ✅ return proper processed rows
  }



  getCellValue(column: any, element: any, data: any) {
    if (this.allColumnData.includes(column.columnDef)) {
      const value = column?.cell ? column.cell(element) : '';
      const actualValue =
        value === undefined ||
          value === null ||
          value === 'undefined' ||
          value === 'null' ||
          value === ''
          ? ''
          : value;

      // Fixing the findIndex problem by using a unique identifier (e.g., 'id')
      const index = data.findIndex((item: any) => item.id === element.id); // Assuming each element has an 'id'
      console.log("index", index);
      //console.log(index);
      if (index !== -1) {
        // Instead of mutating data directly, create a new array or object
        data[index] = { ...data[index], [column.columnDef]: actualValue }; // Updating the specific column value
      }

      return actualValue;
    }

    const value = column?.cell ? column.cell(element) : '';
    console.log("value", value);
    return value === undefined ||
      value === null ||
      value === 'undefined' ||
      value === 'null' ||
      value === ''
      ? ''
      : value;
  }
  calculateRemainingTime(expirationDateStr: any) {
    // Parse the expiration date string into a Date object

    const expirationDate = new Date(expirationDateStr?.seconds * 1000);

    if (isNaN(expirationDate.getTime())) {
      console.error('Invalid date format');
      return NaN;
    }

    // Get the current date and time
    const currentDate = new Date();

    // Calculate the difference in milliseconds
    const differenceInMs = expirationDate.getTime() - currentDate.getTime();

    // Convert the difference from milliseconds to days
    const remainingDays = Math.floor(differenceInMs / (1000 * 60 * 60 * 24));

    return remainingDays;
  }

  triggerOnInit() {

    this.triggerOnInitSubject.next(true);
  }

  isEmptyObject(obj: object): boolean {
    return Object.keys(obj).length === 0;
  }

  convertToKMs(value: number | undefined) {
    if (value != undefined && !isNaN(value)) {
      return value / 1000;
    } else {
      return 0;
    }
  }

  convertToLtrs(value: number | undefined) {
    if (value != undefined && !isNaN(value)) {
      return value / 1000;
    } else {
      return 0;
    }
  }

  getStopsCountForTrip(trip: TripSchedule) {
    if (trip && trip.routeDetails && trip.routeDetails.stops) {
      return trip.routeDetails.stops.length;
    }
    return 0;
  }


  calculateTotalTime(seviceEntryData: any) {
    let totalEstimationTime = 0;
    if (seviceEntryData.serviceList) {
      seviceEntryData.serviceList.forEach((serviceItem: any) => {
        if (serviceItem.labourDetails && serviceItem.labourDetails.length > 0) {
          serviceItem.labourDetails.forEach((labourDetails: any) => {
            if (labourDetails.estimationTime > 0) {
              totalEstimationTime += Number(labourDetails.estimationTime) || 0;
            }
          })
        }

      })
    }
    return totalEstimationTime > 0 ? totalEstimationTime + ' hr' : 0;

  }


  // calculateTotalForServiceEntry(seviceEntryData: any, type: any): number {
  //   let total = 0;

  //   if (seviceEntryData.serviceList) {
  //     seviceEntryData.serviceList.forEach((serviceItem: any) => {
  //       if (type === 'labour cost') {
  //         if (serviceItem.labour > 0) {
  //           total += Number(serviceItem.labour) || 0;
  //         }
  //       }

  //       else if (type === 'part cost') {
  //         if (serviceItem.parts > 0) {
  //           total += Number(serviceItem.parts) || 0;
  //         }
  //       }
  //       else if (type === 'taxAmount') {
  //         // if (serviceItem.totalTaxAmt > 0) {
  //         //   total += Number(serviceItem.totalTaxAmt) || 0;
  //         // }  
  //         if (serviceItem.partDetails && serviceItem.partDetails.length > 0) {
  //           serviceItem.partDetails.forEach((partDetails: any) => {
  //             if (partDetails.taxAmount > 0) {
  //               total += Number(partDetails.taxAmount) || 0;
  //             }
  //           })
  //         }
  //       }

  //       else if (type === 'totalAmount') {
  //         if (serviceItem.total > 0) {
  //           total += Number(serviceItem.total) || 0;
  //         }
  //       }

  //     })
  //   }
  //   return parseFloat(total.toFixed(2));

  // }
  //==

  // calculateTotalForServiceEntryPure(serviceEntryData: any, type: string): number {
  //   let total = 0;

  //   const services = serviceEntryData?.serviceList;
  //   if (!Array.isArray(services)) return 0;

  //   for (const serviceItem of services) {
  //     const costObj = serviceItem?.selectedObjs?.[0];
  //     if (!costObj) continue;

  //     if (type === 'labour') {
  //       total += Number(costObj.totalLabourRate ?? 0);
  //     }

  //     if (type === 'part') {
  //       const parts = Number(costObj.parts ?? 0);
  //       const partDetails = costObj.partDetails ?? [];
  //       let tax = 0;
  //       for (const part of partDetails) {
  //         tax += Number(part.taxAmount ?? 0);
  //       }
  //       const partAmount = parts - tax;
  //       total += partAmount;
  //       // total += Number(costObj.parts ?? 0);
  //     }

  //     if (type === 'tax') {
  //       const labourTax = Number(costObj.totalTaxAmt ?? 0);
  //       const partDetails = costObj.partDetails ?? [];
  //       let partTax = 0
  //       for (const part of partDetails) {
  //         partTax += Number(part.taxAmount ?? 0);
  //       }
  //       const totalTax = labourTax + partTax
  //       total += totalTax;
  //       // total += Number(costObj.taxAmount ?? 0);
  //     }

  //     if (type === 'total') {
  //       total += Number(costObj.total ?? 0);
  //     }
  //   }

  //   return Number(total.toFixed(2));
  // }

  calculateTotalForServiceEntryPure(serviceEntryData: any, type: string): number {
    let total = 0;

    const services = serviceEntryData?.serviceList;
    if (!Array.isArray(services)) return 0;

    for (const serviceItem of services) {

      const selectedObjs = serviceItem?.selectedObjs ?? [];

      for (const costObj of selectedObjs) {

        if (!costObj) continue;

        if (type === 'labour') {
          total += Number(costObj.totalLabourRate ?? 0);
        }

        if (type === 'part') {
          const parts = Number(costObj.parts ?? 0);

          const partTax = (costObj.partDetails ?? [])
            .reduce((sum: number, part: any) => {
              return sum + Number(part.taxAmount ?? 0);
            }, 0);

          total += parts - partTax;
        }

        if (type === 'tax') {
          const labourTax = Number(costObj.totalTaxAmt ?? 0);

          const partTax = (costObj.partDetails ?? [])
            .reduce((sum: number, part: any) => {
              return sum + Number(part.taxAmount ?? 0);
            }, 0);

          total += labourTax + partTax;
        }

        if (type === 'total') {
          total += Number(costObj.total ?? 0);
        }
      }
    }

    return Number(total.toFixed(2));
  }

  prepareMaintenanceRegisterRows(rows: any[]): any[] {

    const normalizedRows = rows.map(row => {

      let safeServiceDate = null;

      if (row.serviceDate?.toDate) {
        safeServiceDate = row.serviceDate.toDate();
      }
      else if (row.serviceDate instanceof Date) {
        safeServiceDate = row.serviceDate;
      }
      else if (row.serviceDate) {
        safeServiceDate = new Date(row.serviceDate);
      }

      let providerName = '-';

      if (Array.isArray(row.serviceList)) {
        for (const service of row.serviceList) {

          const spId = service?.serviceProvider;

          if (!spId) continue;

          const sp = this.serviceProviderData?.find(
            (x: any) => x.id === spId
          );

          if (sp) {
            providerName =
              sp.vendorName ||
              sp.locationName ||
              '-';

            break;
          }
        }
      }

      return {
        ...row,
        serviceDate: safeServiceDate,
        __labourCost: this.calculateTotalForServiceEntryPure(row, 'labour'),
        __partCost: this.calculateTotalForServiceEntryPure(row, 'part'),
        __taxAmount: this.calculateTotalForServiceEntryPure(row, 'tax'),
        __totalAmount: this.calculateTotalForServiceEntryPure(row, 'total'),
        __serviceProvider: providerName,
      };

    });

    // ✅ SORT DESCENDING (LATEST FIRST)
    normalizedRows.sort((a, b) => {
      const timeA = a.serviceDate?.getTime?.() || 0;
      const timeB = b.serviceDate?.getTime?.() || 0;
      return timeB - timeA;
    });

    return normalizedRows;
  }



  //==

  convertToDate(timestamp: { seconds: number; nanoseconds: number }): Date {
    const date = new Date(timestamp.seconds * 1000); // Convert seconds to milliseconds
    // console.log('Converted Timestamp:', timestamp, '=>', date);
    return date;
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


  // getDataAsPerDateRange(data: any, reportName: any, collectionName: any, startDate: any, endDate: any) {
  //   console.log("inside___________________")
  //   let dateField = this.dateFilterField;
  //   console.log("dateField:", dateField);
  //   const start = startDate instanceof Date ? startDate : this.normalizeDate(this.parseDate(startDate));
  //   const end = endDate instanceof Date ? endDate : this.normalizeDate(this.parseDate(endDate));
  //   start.setHours(0, 0, 0, 0)
  //   end.setHours(0, 0, 0, 0)
  //   console.log("Start Date:", start, "End Date:", end);
  //   console.log("reportName", reportName);
  //   console.log("collectionName", collectionName);

  //   const filteredData = data.filter((item: any) => {
  //     // Select the date field based on reportName
  //     if (!item[dateField]) {
  //       // console.log(`No date found for field ${dateField} in item with refId ${item.refId}`);
  //       return false;
  //     }
  //     // Convert the timestamp into a JavaScript Date object
  //     const itemDate = this.convertToDate(item[dateField]);
  //     const date = this.normalizeDate(itemDate);

  //     console.log("Date:", date);

  //     // Return true to include this item in the filtered array
  //     return date >= start && date <= end;
  //   });

  //   console.log('Filtered Data:', filteredData);

  //   // Return the filtered data     
  //   return filteredData;
  // }

  getDataAsPerDateRange(
    data: any[],
    reportName: string,
    collectionName: any,
    startDate: any,
    endDate: any
  ) {
    // const dateField = this.dateFilterField;

    // const start = startDate instanceof Date
    //   ? startDate
    //   : this.normalizeDate(this.parseDate(startDate));

    // const end = endDate instanceof Date
    //   ? endDate
    //   : this.normalizeDate(this.parseDate(endDate));

    let dateField = this.dateFilterField;

    const start = startDate instanceof Date ? startDate : this.normalizeDate(this.parseDate(startDate));
    const end = endDate instanceof Date ? endDate : this.normalizeDate(this.parseDate(endDate));

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);


    const filteredData = data.map((item: any) => {
      //  Fuel Summary → filter itemList itself
      if (reportName === 'Maintenance Register') {

        if (!item.serviceDate) return null;

        const date =
          item.serviceDate instanceof Date
            ? item.serviceDate
            : item.serviceDate?.toDate?.()
            || new Date(item.serviceDate);

        return date >= start && date <= end
          ? item
          : null;
      }


      if (reportName === 'Fuel Summary' || reportName === 'Fuel Register') {
        if (!Array.isArray(item.itemList)) return null;

        const filteredItemList = item.itemList.filter((i: any) => {
          if (!i[dateField]) return false;

          let rawDate = item[dateField];
          let date: Date;

          if (rawDate instanceof Date) {
            date = rawDate;
          } else if (rawDate?.seconds) {
            // Firestore Timestamp
            date = new Date(rawDate.seconds * 1000);
          } else {
            // string or number
            date = new Date(rawDate);
          }

          date.setHours(0, 0, 0, 0);


          return date >= start && date <= end;
        });

        // return parent with only filtered itemList
        return filteredItemList.length
          ? { ...item, itemList: filteredItemList }
          : null;
      }

      // other reports 
      if (!item[dateField]) return null;

      const date = this.normalizeDate(
        this.convertToDate(item[dateField])
      );

      return date >= start && date <= end ? item : null;
    })
      .filter(Boolean); // remove nulls

    return filteredData;
  };
  // getDataAsPerDateRange(data: any, reportName: any, collectionName: any, startDate: any, endDate: any) {
  //   console.log("inside___________________")
  //   let dateField = this.dateFilterField;
  //   console.log("dateField:", dateField);
  //   const start = startDate instanceof Date ? startDate : this.normalizeDate(this.parseDate(startDate));
  //   const end = endDate instanceof Date ? endDate : this.normalizeDate(this.parseDate(endDate));
  //   start.setHours(0, 0, 0, 0)
  //   end.setHours(0, 0, 0, 0)
  //   console.log("Start Date:", start, "End Date:", end);
  //   console.log("reportName", reportName);
  //   console.log("collectionName", collectionName);

  //   const filteredData = data.filter((item: any) => {
  //     // Select the date field based on reportName
  //     if (!item[dateField]) {
  //       // console.log(`No date found for field ${dateField} in item with refId ${item.refId}`);
  //       return false;
  //     }
  //     // Convert the timestamp into a JavaScript Date object
  //     const itemDate = this.convertToDate(item[dateField]);
  //     const date = this.normalizeDate(itemDate);

  //     console.log("Date:", date);

  //     // Return true to include this item in the filtered array
  //     return date >= start && date <= end;
  //   });

  //   console.log('Filtered Data:', filteredData);

  //   // Return the filtered data     
  //   return filteredData;
  // }

  // getDataAsPerDateRange(data: any, reportName: any, collectionName: any, startDate: any, endDate: any) {
  //   console.log("inside___________________")
  //   let dateField = this.dateFilterField;
  //   console.log("dateField:", dateField);
  //   const start = startDate instanceof Date ? startDate : this.normalizeDate(this.parseDate(startDate));
  //   const end = endDate instanceof Date ? endDate : this.normalizeDate(this.parseDate(endDate));
  //   start.setHours(0, 0, 0, 0)
  //   end.setHours(0, 0, 0, 0)
  //   console.log("Start Date:", start, "End Date:", end);
  //   console.log("reportName", reportName);
  //   console.log("collectionName", collectionName);
  //   const filteredData = data.filter((item: any) => {
  //   if (reportName === 'Fuel Summary' ||reportName === 'Fuel Register' ){
  //       // Select the date field based on reportName
  //       if (!item.itemlist[dateField]) {
  //         // console.log(`No date found for field ${dateField} in item with refId ${item.refId}`);
  //         return false;
  //       }
  //       // Convert the timestamp into a JavaScript Date object
  //       const itemDate = this.convertToDate(item.itemlist[dateField]);
  //       const date = this.normalizeDate(itemDate);

  //       console.log("Date:", date);
  //       console.log("itemDate", itemDate);
  //       // Return true to include this item in the filtered array
  //       return date >= start && date <= end;
  //       }
  //       else { 
  //         // Select the date field based on reportName
  //         if (!item[dateField]) {
  //           // console.log(`No date found for field ${dateField} in item with refId ${item.refId}`);
  //           return false;
  //         }
  //         // Convert the timestamp into a JavaScript Date object
  //         const itemDate = this.convertToDate(item[dateField]);
  //         const date = this.normalizeDate(itemDate);

  //         console.log("Date:", date);

  //         // Return true to include this item in the filtered array
  //         return date >= start && date <= end;
  //       }; 
  //     });
  //   console.log('Filtered Data:', filteredData);

  //   // Return the filtered data     
  //   return filteredData;
  // };
  // getDataAsPerDateRange(
  //   data: any[],
  //   reportName: any,
  //   collectionName: any,
  //   startDate: any,
  //   endDate: any
  // ) {
  //   let dateField = this.dateFilterField;

  //   const start = startDate instanceof Date? startDate: this.normalizeDate(this.parseDate(startDate));
  //   const end = endDate instanceof Date? endDate: this.normalizeDate(this.parseDate(endDate));

  //   start.setHours(0, 0, 0, 0);
  //   end.setHours(23, 59, 59, 999);


  //   const filteredData = data.map((item: any) => {
  //       //  Fuel Summary → filter itemList itself
  //       if (reportName === 'Fuel Summary' || reportName ==='Fuel Register') {
  //         if (!Array.isArray(item.itemList)) return null;

  //         const filteredItemList = item.itemList.filter((i: any) => {
  //           if (!i[dateField]) return false;

  //           const date = this.normalizeDate(
  //             this.convertToDate(i[dateField])
  //           );

  //           return date >= start && date <= end;
  //         });

  //         // return parent with only filtered itemList
  //         return filteredItemList.length
  //           ? { ...item, itemList: filteredItemList }
  //           : null;
  //       }

  //       // other reports 
  //       if (!item[dateField]) return null;

  //       const date = this.normalizeDate(
  //         this.convertToDate(item[dateField])
  //       );

  //       return date >= start && date <= end ? item : null;
  //     })
  //     .filter(Boolean); // remove nulls

  //   return filteredData;
  // };

  getIssueEntryData(startDate: any, endDate: any) {
    const queries = [
      where('serviceDate', '>=', Timestamp.fromDate(new Date(startDate))),
      where('serviceDate', '<=', Timestamp.fromDate(new Date(endDate))),
      where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    ];
    return this.backendService
      .getDocumentsWithQuery('maintenanceServiceEntry', queries)
      .then(documents => {
        console.log('Documents retrieved:', documents);
        return documents;
      })
      .catch(error => {
        console.error('Error getting documents:', error);
        throw error;
      });
  }

  getTripDetailsReport(selectedModuleName: any, collectionName: any, trip: any) {
    if (!trip) return;

    const matchingVehicle = this.allVehicles?.find((x: any) => x.id === trip.vehicleId);
    const driverInfo = this.employeeDetails?.find((x: any) => x.id === trip.driverId);

    const startDate = trip?.startDate instanceof Timestamp ? trip.startDate.toDate() : trip?.startDate;
    const endDate = trip?.endDate instanceof Timestamp ? trip.endDate.toDate() : trip?.endDate;

    const originPlace = trip?.routeDetails?.origin?.placeName
      ? trip.routeDetails.origin.placeName.split(',')[0]
      : (trip?.routeDetails?.origin?.placeName ?? '');

    const destinationPlace = trip?.routeDetails?.destination?.placeName
      ? trip.routeDetails.destination.placeName.split(',')[0]
      : (trip?.routeDetails?.destination?.placeName ?? '');

    const odometerKm = this.getTripTotalDistanceTravelled(
      trip?.tripStartOdometerReading,
      trip?.tripEndOdometerReading
    );

    return {
      Title: trip?.title ?? '',
      TripID: trip?.tripId ?? '',

      Vehicle: matchingVehicle ? matchingVehicle.numberPlate : '',
      Driver: driverInfo ? driverInfo.name : '',

      'Start Date': startDate ? this.formatDate(startDate) : '',
      'End Date': endDate ? this.formatDate(endDate) : '',

      Origin: originPlace,
      Destination: destinationPlace,

      'Stops Made': this.getStopsCountForTrip(trip),

      // IMPORTANT: key quotes (space in key) + odometer priority
      'Distance travelledkms': this.convertToKMs(trip?.routeDetails?.distance),

      'Fuel usedL': this.convertToLtrs(trip?.fixedExpense?.fuelCost),

      'Trip Purpose': trip?.reportDes ?? '',

      'Total Earnings': this.getFormatedAmount(trip?.expectedEarning ?? 0),
      'Total Expenses': this.getFormatedAmount(trip?.totalTripExpense ?? 0),
    };
  }


  getdocumentScheduleDataAsPerDateRange(startDate: any, endDate: any) {

    const queries = [
      where('nextRenewal', '>=', Timestamp.fromDate(new Date(startDate))),
      where('nextRenewal', '<=', Timestamp.fromDate(new Date(endDate))),]
    where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)
    return this.backendService.getCollection<DocumentSchedule>('documentSchedule', queries);


  }

  getdocumentScheduleData() {
    return this.backendService.getCollection<DocumentSchedule>('documentSchedule');
  }
  // getdocumentRenewalDataAsPerDateRange(startDate: any, endDate: any) {

  //   const queries = [where('receiptDate', '>=', Timestamp.fromDate(new Date(startDate))),
  //   where('receiptDate', '<=', Timestamp.fromDate(new Date(endDate))),
  //   where('isSampleMode', '==', this.backendService.isSampleMode.value.isSampleMode)]
  //   return this.backendService.getCollection<DocumentRenewal>('documentRenewal', queries)



  // }


  getColumnConfig() {
    const columnArray = [
      {
        columnDef: 'Ref No',
        header: 'Ref No',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'serviceDate',
        header: 'Service Date',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Vehicle No',
        header: 'Vehicle No',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Service Provider',
        header: 'Service Provider',
        total: false,
        width: "200px"
      },
      {
        columnDef: 'Service Performed',
        header: 'Service Performed',
        total: false,
        width: "200px"
      },
      {
        columnDef: 'Category',
        header: 'Category',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Service Type',
        header: 'Service Type',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Part Replaced',
        header: 'Part Replaced',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Labour Description',
        header: 'Labour Description',
        total: false,
        width: "100px"
      },
      {
        columnDef: 'Lbr Hrs',
        header: 'Lbr Hrs (Hrs)',
        total: true,
        width: "100px"
      },
      {
        columnDef: 'Part Cost',
        header: 'Part Cost (₹)',
        total: true,
        width: "100px"
      },
      {
        columnDef: 'Labour Cost',
        header: 'Labour Cost (₹)',
        total: true,
        width: "100px"
      },
      {
        columnDef: 'Total Cost',
        header: 'Total Cost (₹)',
        total: true,
        width: "100px"
      },

    ];
    return columnArray;

  }

  getFilterString(activeFilters: any, externalActiveFilters: any, reportName: string) {
    let filterString = '';
    let activeFiltersArray: any = [];
    if (this.externalActiveFilters && this.externalActiveFilters.length > 0) {
      activeFiltersArray = [...externalActiveFilters];
    }
    if (activeFilters && activeFilters.length > 0) {
      activeFiltersArray = [...activeFilters];
    }
    console.log('activeFiltersArray', activeFiltersArray);
    if (activeFiltersArray && activeFiltersArray.length > 0) {
      filterString = activeFiltersArray.map((item: any) => {
        //For Fuel Summary Fuel station filter
        if (item.column === 'Fuel Station') {
          let fuelstation = this.fuelStationList.find((res: any) => res.id === item.values[0])?.vendorName ?? '';
          return `${item.column}- ${fuelstation}`;
        }
        //For Fuel Summary Payment Mode filter
        if (item.column === 'Payment Mode') {
          let paymentMode = this.getPaymentMode(item.values[0]);
          return `${item.column}- ${paymentMode}`;
        }
        else {
          return `${item.column}- ${item.values.join(' and ')}`
        }
      }).join(' and ');
      filterString = `${reportName} For ${filterString}`;

    }
    return filterString;
  }

  createServiceItemRegister(element: any) {
    console.log("service", element);
    const serviceArray: any = [];

    element.map(async (data: any) => {
      data &&
        data.serviceList &&
        (data.serviceList ?? []).forEach(async (service: any) => {
          const serviceDateTime = new Date(data.serviceDate.seconds * 1000).toLocaleDateString('en-GB');
          const serviceDate = new Date(this.normalizeDate(this.parseDate(serviceDateTime)));
          console.log(this.categoryItems);

          let item = this.categoryItems?.find((x: any) => x.id === service.desc);
          console.log(service.desc, item);

          const servicePerformed = item ? `${item.itemName}` : service.desc;
          console.log('servicePerformed', servicePerformed);

          const categoryItem = this.categoryItems?.find((item: any) => item.id === service.desc);
          const categoryFault = this.faultData?.find((item: any) => item.id === service.desc);
          const cat = this.categoryData.find((item: any) =>
            (categoryItem && item.id === categoryItem.categoryId) ||
            (categoryFault && item.id === categoryFault.issueType)
          );
          // console.log("filter Category ", cat, item.id);
          const category = cat ? cat.categoryName : '-';
          const serviceType = service?.itemType;
          const partReplaced = service.partDetails?.map((part: any) => part.partName).join(', ') || '-';

          let totalLabourHours = 0;
          let totalLabourCost = 0;
          let totalTaxPercentage = 0;
          let totalLabourAmount = 0;
          let taxPercentage = 0;
          let taxAmount = 0;

          const labourDescriptions: any = [];
          (service.labourDetails ?? []).forEach((labour: any) => {
            totalLabourHours += labour.estimationTime || 0;
            totalLabourCost += labour.labourCost || 0;
            totalTaxPercentage += labour.taxPer || 0;
            labourDescriptions.push(labour.jobName || '-');
          });

          let partCost = (service.partDetails ?? []).reduce(
            (total: any, part: any) => total + this.getFormatedAmount(part.cost || 0),
            0
          ) ?? 0;

          taxPercentage = this.getFormatedAmount(totalTaxPercentage ?? 0);
          taxAmount = taxPercentage ? (this.getFormatedAmount(totalLabourCost) * taxPercentage / 100) : 0;
          totalLabourCost = taxAmount + totalLabourCost;

          const combinedLabourDesc = labourDescriptions.join(', ') || '-';

          if (
            (totalLabourCost != 0 || this.getFormatedAmount(service.total ?? 0) != 0 || this.getFormatedAmount(partCost ?? 0) != 0)
          ) {
            serviceArray.push({
              'Ref No': data.refId ?? '',
              'serviceDate': serviceDateTime,// show date formated string 
              serviceDateField: serviceDate,    //for sorting datewise 
              'Vehicle No': data['Vehicle No'] ?? '',
              'Service Provider': data['Service Provider'] ?? '',
              'Service Performed': servicePerformed ?? '',
              Category: category ?? '',
              'Service Type': serviceType ?? '',
              'Part Replaced': partReplaced ?? '',
              'Labour Description': combinedLabourDesc ?? '',
              'Lbr Hrs': this.getFormatedAmount(totalLabourHours ?? 0),
              'Part Cost': partCost,
              'Labour Cost': this.getFormatedAmount(totalLabourCost ?? 0),
              'Total Cost': this.getFormatedAmount(service.total ?? 0)
            });
          }
        });
    });


    serviceArray.sort((a: any, b: any) => {

      const dateA = new Date(a.serviceDateField);
      const dateB = new Date(b.serviceDateField);


      if (isNaN(dateA.getTime())) {
        // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
        return 1;
      }
      else {
        //console.log(`valid date format for serviceDate: ${a.serviceDateField}`);
      }

      if (isNaN(dateB.getTime())) {
        //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
        return -1;
      }
      else {
        //console.log(`valid date format for serviceDate: ${b.serviceDateField}`);
      }


      if (dateA > dateB) {
        return -1;
      }
      if (dateA < dateB) {
        return 1;
      }
      return 0;
    });

    console.log(serviceArray);
    //remove SeriveDateField 
    return serviceArray?.map((obj: any) => {
      const { serviceDateField, ...rest } = obj;
      return rest ? rest : [];
    });
  }







  getFuelRegisterReport(selectedModuleName: any, collectionName: any, fuelReportData: any) {
    const data = fuelReportData;
    const dataArray: any = [];

    if (data && data.itemList && data.itemList.length > 0) {
      data.itemList.forEach((item: any, index: number) => {
        dataArray.push({
          'id': data.id + '-' + index,//get itemlist fuelentry id with index to check unique records
          'fuelEntryId': data.id,
          'referenceDate': data.referenceDate ?? '',
          'vehicleId': data.formType === 'vehicle' ? data.vehicleValue : item.vehicleNo ?? '',
          'fuelDate': item.fuelDate,
          'fuelTime': item.fuelTime,
          'fuelStationId': data.formType === 'vehicle' ? item.fuelStation : data.fuelValue ?? '',
          'receiptNumber': item.receiptNumber ?? '',
          'fuelQty': this.getFormatedAmount(item.fuelQty ?? 0),
          'fuelRate': this.getFormatedAmount(item.fuelRate ?? 0),
          'fuelAmount': this.getFormatedAmount(item.fuelAmount ?? 0),
          'paymentMode': item.paymentMode ?? '',
          'driverId': data.formType === 'vehicle' ? data.driverValue : item.driverName ?? '',

        });
      });

      dataArray.sort((a: any, b: any) => {
        const formatedDateA = new Date(a.fuelDate.seconds * 1000).toLocaleDateString('en-GB');
        const formatedDateB = new Date(b.fuelDate.seconds * 1000).toLocaleDateString('en-GB');
        const dateA = new Date(this.normalizeDate(this.parseDate(formatedDateA)));
        const dateB = new Date(this.normalizeDate(this.parseDate(formatedDateB)));

        if (isNaN(dateA.getTime())) {
          // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
          return 1;
        }


        if (isNaN(dateB.getTime())) {
          //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
          return -1;
        }



        if (dateA > dateB) {
          return -1;
        }
        if (dateA < dateB) {
          return 1;
        }
        return 0;
      });
    }

    console.log(dataArray);
    return dataArray;

  }

  // getStockInwardRegister(selectedModuleName: any, collectionName: any, stockInwardData: any) {
  //   const data = stockInwardData;
  //   const dataArray: any = [];

  //   console.log("this.employeeDetails", this.employeeDetails);
  //   console.log("this.vendorMastereData", this.vendorMastereData);
  //   console.log("this.locationMastereData", this.locationMastereData);

  //   if (data && data.parts && data.parts.length > 0) {
  //     data.parts.forEach((item: any, index: number) => {
  //       const supplierName = this.vendorMastereData.find((vendor: any) => vendor.id === data.supplierName)?.vendorName ?? '';
  //       const receivingWarehouse = this.locationMastereData.find((warehouse: any) => warehouse.id === data.warehouse)?.locationName ?? '';
  //       const receivedBy = this.employeeDetails.find((emp: any) => emp.id === data.receivedBy)?.name ?? '';
  //       dataArray.push({
  //         // 'id': data.id + '-' + index,//get itemlist fuelentry id with index to check unique records
  //         // 'stockInwardId': data.id,
  //         'refId': data.refId,
  //         'id': data.id,
  //         'inwardDate': data.inwardDate ?? '',
  //         'inwardType': data.inwardType ?? '',
  //         'supplierName': supplierName ?? '',
  //         'warehouse': receivingWarehouse ?? '',
  //         'receivedBy': receivedBy ?? '',
  //         'qtyReceived': item.qtyReceived ?? '',
  //         'totalValue': item.totalValue ?? '',
  //       });
  //     });

  //     dataArray.sort((a: any, b: any) => {
  //       const formatedDateA = new Date(a?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //       const formatedDateB = new Date(b?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //       const dateA = new Date(this.normalizeDate(this.parseDate(formatedDateA)));
  //       const dateB = new Date(this.normalizeDate(this.parseDate(formatedDateB)));

  //       if (isNaN(dateA.getTime())) {
  //         // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
  //         return 1;
  //       }


  //       if (isNaN(dateB.getTime())) {
  //         //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
  //         return -1;
  //       }



  //       if (dateA > dateB) {
  //         return -1;
  //       }
  //       if (dateA < dateB) {
  //         return 1;
  //       }
  //       return 0;
  //     });
  //   }

  //   console.log(dataArray);
  //   return dataArray;
  // }

  //===
  getStockInwardRegister(selectedModuleName: any, collectionName: any, stockInwardData: any) {
    const data = stockInwardData;
    const dataArray: any = [];
    const supplierName =
      this.vendorMastereData.find((vendor: any) => vendor.id === data.supplierName)?.vendorName ?? '';

    const receivingWarehouse =
      this.locationMastereData.find((warehouse: any) => warehouse.id === data.warehouse)?.locationName ?? '';

    const receivedBy =
      this.employeeDetails.find((emp: any) => emp.id === data.receivedBy)?.name ?? '';
    const partNames =
      data.parts?.map((p: any) =>
        this.partData.find((part: any) => part.id === p.partId)?.partName
      ).join(', ');
    let totalQty = 0;
    let totalValue = 0;

    if (Array.isArray(data.parts) && data.parts.length > 0) {
      // totalQty = data.parts.reduce(
      //   (sum: number, p: any) => sum + (p.qtyReceived || 0), 0
      // );
      totalQty = data.parts.reduce((sum: number, p: any) => {
        const q = Number(p?.qtyReceived);
        return sum + (isNaN(q) ? 0 : q);
      }, 0);

      // totalValue = data.parts.reduce(
      //   (sum: number, p: any) => sum + (p.totalValue || 0), 0
      // );

      totalValue = data.parts.reduce((sum: number, p: any) => {
        const v = Number(p?.totalValue);
        return sum + (isNaN(v) ? 0 : v);
      }, 0);
    }

    dataArray.push({
      id: data.id,
      refId: data.refId,
      inwardDate: data.inwardDate ?? '',
      inwardType: data.inwardType ?? '',
      supplierName,
      partName: partNames,
      warehouse: receivingWarehouse,
      receivedBy,
      qtyReceived: totalQty,
      totalValue: totalValue.toFixed(2),
    });

    return dataArray;
  }



  //===

  // getStockOutwardRegister(selectedModuleName: any, collectionName: any, stockOutwardData: any) {
  //   const data = stockOutwardData;
  //   const dataArray: any = [];

  //   console.log("this.availableStockData", this.availableStockData);
  //   console.log("this.stockInwardData", this.stockInwardData);
  //   console.log("this.employeeDetails", this.employeeDetails);
  //   console.log("this.vendorMastereData", this.vendorMastereData);
  //   console.log("this.locationMastereData", this.locationMastereData);

  //   if (data && data.parts && data.parts.length > 0) {
  //     data.parts.forEach((item: any, index: number) => {
  //       const destinationWarehouse = this.locationMastereData.find((warehouse: any) => warehouse.id === data?.destinationWarehouse)?.locationName ?? '';
  //       const receivingWarehouse = this.locationMastereData.find((warehouse: any) => warehouse.id === data?.warehouse)?.locationName ?? '';
  //       const issuedBy = this.employeeDetails.find((emp: any) => emp.id === data?.issuedBy)?.name ?? '';
  //       const availableStock = this.availableStockData.find((data: any) => data?.id === item?.sid);
  //       const partName = this.partData.find((part: any) => part.id === availableStock?.part)?.partName ?? '';
  //       const makeName = this.partMake.find((make: any) => make.id === availableStock?.make)?.value ?? '';
  //       const modelName = this.partModel.find((model: any) => model.id === availableStock?.model)?.value ?? '';
  //       let latestUnitPrice = 0;
  //       for (let i = this.stockInwardData?.length - 1; i >= 0; i--) {
  //         const data = this.stockInwardData?.[i];
  //         const matchedPart = data.parts?.find((p: any) => p.sid === item.sid);
  //         if (matchedPart) {
  //           latestUnitPrice = matchedPart.unitPrice;
  //           break;
  //         }
  //       }
  //       const itemTotal = (item.issuedQty || 0) * (latestUnitPrice || 0);
  //       console.log("itemTotal", itemTotal)
  //       console.log("latestUnitPrice", latestUnitPrice)

  //       dataArray.push({
  //         refId: data.refId ?? '',
  //         outwardDate: data.outwardDate ?? '',
  //         outwardType: data.outwardType ?? '',
  //         id: data.id ?? '',
  //         destinationWarehouse: destinationWarehouse,
  //         warehouse: receivingWarehouse,
  //         part: partName,
  //         make: makeName,
  //         model: modelName,
  //         issuedQty: item.issuedQty ?? 0,
  //         unitPrice: latestUnitPrice ?? 0,
  //         totalCost: itemTotal ?? 0,
  //         conditionOfStock: item.conditionOfStock ?? '',
  //         partSerialNumber: item.partSerialNumber ?? '',
  //         issuedBy: issuedBy,
  //         remarks: data.remarks ?? '',
  //       });
  //     });

  //     // dataArray.sort((a: any, b: any) => {
  //     //   const formatedDateA = new Date(a?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //     //   const formatedDateB = new Date(b?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //     //   const dateA = new Date(this.normalizeDate(this.parseDate(formatedDateA)));
  //     //   const dateB = new Date(this.normalizeDate(this.parseDate(formatedDateB)));

  //     //   if (isNaN(dateA.getTime())) {
  //     //     // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
  //     //     return 1;
  //     //   }


  //     //   if (isNaN(dateB.getTime())) {
  //     //     //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
  //     //     return -1;
  //     //   }



  //     //   if (dateA > dateB) {
  //     //     return -1;
  //     //   }
  //     //   if (dateA < dateB) {
  //     //     return 1;
  //     //   }
  //     //   return 0;
  //     // });

  //     dataArray.sort((a: any, b: any) => {

  //       const dateA =
  //         a.outwardDate?.seconds
  //           ? new Date(a.outwardDate.seconds * 1000)
  //           : new Date(a.outwardDate);

  //       const dateB =
  //         b.outwardDate?.seconds
  //           ? new Date(b.outwardDate.seconds * 1000)
  //           : new Date(b.outwardDate);

  //       if (isNaN(dateA.getTime())) return 1;
  //       if (isNaN(dateB.getTime())) return -1;

  //       return dateB.getTime() - dateA.getTime(); // latest first
  //     });

  //   }

  //   console.log(dataArray);
  //   return dataArray;
  // }

  //===
  getStockOutwardRegister(
    selectedModuleName: any,
    collectionName: any,
    data: any
  ) {
    if (!data) return [];

    const partItem =
      Array.isArray(data.parts) && data.parts.length
        ? data.parts[0]
        : null;
    if (!partItem || !partItem.issuedQty || partItem.issuedQty <= 0) {
      return [];
    }
    const warehouse =
      this.locationMastereData
        ?.find((w: any) => w.id === data.warehouse)
        ?.locationName ?? '';


    let destination = '-';

    if (data.outwardType === 'stockIssue') {
      destination =
        this.vehicleMasterData
          ?.find((v: any) => v.id === data.vehicle)
          ?.numberPlate ?? '-';
    } else if (data.outwardType === 'stockTransfer') {
      destination =
        this.locationMastereData
          ?.find((w: any) => w.id === data.destinationWarehouse)
          ?.locationName ?? '-';
    }


    const availableStock =
      partItem
        ? this.availableStockData?.find(
          (s: any) => s.id === partItem.sid
        )
        : null;


    const partName =
      this.partData
        ?.find((p: any) => p.id === availableStock?.part)
        ?.partName ?? '';

    const make =
      this.partMake
        ?.find((m: any) => m.id === availableStock?.make)
        ?.value ?? '';

    const model =
      this.partModel
        ?.find((m: any) => m.id === availableStock?.model)
        ?.value ?? '';


    let condition = '';

    if (partItem) {
      for (let i = this.stockInwardData.length - 1; i >= 0; i--) {
        const inward = this.stockInwardData[i];
        const matched = inward?.parts?.find(
          (p: any) => p.sid === partItem.sid
        );

        if (matched) {
          condition =
            matched.stockCondition
            ?? matched.conditionName
            ?? matched.condition
            ?? matched.conditionOfStock
            ?? '';
          break;
        }
      }
    }

    const serialNumbers =
      Array.isArray(partItem?.partSerialNumber)
        ? partItem.partSerialNumber.join(', ')
        : '';

    const issuedBy =
      this.employeeDetails
        ?.find((e: any) => e.id === data.issuedBy)
        ?.name ?? '';

    let unitPrice = 0;

    if (partItem) {
      for (let i = this.stockInwardData.length - 1; i >= 0; i--) {
        const inward = this.stockInwardData[i];
        const matched = inward?.parts?.find(
          (p: any) => p.sid === partItem.sid
        );
        if (matched) {
          unitPrice = matched.unitPrice || 0;
          break;
        }
      }
    }

    const qty = partItem?.issuedQty ?? 0;

    return [{
      refId: data.refId ?? '',
      outwardDate: data.outwardDate ?? null,
      outwardType: data.outwardType,
      warehouse: warehouse,
      destinationWarehouse: destination,

      part: partName,
      make: make,
      model: model,
      conditionOfStock: condition,
      partSerialNumber: serialNumbers,
      issuedBy: issuedBy,

      remarks: data.remarks ?? '',
      issuedQty: qty,
      unitPrice: unitPrice,
      totalCost: +(qty * unitPrice).toFixed(2),
    }];
  }

  // async getLowStockReport(selectedModuleName: string, collectionName: string, filteredDocuments: any[]): Promise<any[]> {
  //   console.log('🔍 Low Stock Report START');

  //   const lowStockItems: any[] = [];

  //   for (const warehouse of filteredDocuments) {
  //     const availableStockData = await firstValueFrom(
  //       this.getAvailableStockDataFromId(warehouse.id)
  //     ) || [];

  //     availableStockData.forEach((item: any) => {
  //       const availableQty = parseInt(item.availableQty || '0');
  //       const reorderLevel = parseInt(item.reorderLevel || '10'); // Default 10

  //       if (availableQty <= reorderLevel) {
  //         lowStockItems.push({
  //           warehouseId: warehouse.id,
  //           warehouseName: warehouse.locationName,
  //           itemId: item.id,
  //           itemName: item.name || item.partName || 'Unknown',
  //           availableQty: availableQty,
  //           reorderLevel: reorderLevel,
  //           status: availableQty === 0 ? 'OUT OF STOCK' : 'LOW STOCK'
  //         });
  //       }
  //     });
  //   }

  //   console.log('✅ Low Stock Items:', lowStockItems.length);
  //   return lowStockItems.sort((a, b) => a.warehouseName.localeCompare(b.warehouseName));
  // }

  async getLowStockReport(): Promise<any[]> {
    console.log('🔍 Low Stock Report START');
    console.log("availableStockData length:", this.availableStockData?.length);
    console.log("partData length:", this.partData?.length);
    console.log("locationData length:", this.locationData?.length);

    const lowStockItems: any[] = [];

    const stockData = this.availableStockData || [];
    const locationData = this.locationData || [];
    const partData = this.partData || [];

    stockData.forEach((item: any) => {
      const warehouseName =
        locationData.find((w: any) => w.id === item.warehouseId)?.locationName ?? '';

      const partName =
        partData.find((p: any) => p.id === item.part)?.partName ?? '';

      const minStock =
        partData.find((p: any) => p.id === item.part)?.minStock ?? 0;

      if ((item.availableQty ?? 0) < (minStock ?? 0)) {
        lowStockItems.push({
          part: partName,
          warehouse: warehouseName,
          availableQty: item.availableQty ?? 0,
          minStock: minStock ?? 0,
        });
      }
    });

    console.log('✅ Low Stock Items:', lowStockItems.length);
    return lowStockItems;
  }



  //===

  getStockBalanceReport(data: any[], isConsolidated: boolean) {
    console.log('Stock Balance Function Called');
    console.log('RAW DATA', data);

    // 🛡️ SAFETY GUARDS
    const inwardList = Array.isArray(this.stockInwardData)
      ? this.stockInwardData
      : [];

    const outwardList = Array.isArray(this['stockOutwardData'])
      ? this['stockOutwardData']
      : [];

    const transformed = data
      .map(item => {

        const part = this.partData?.find((p: any) => p.id === item.part);
        const make = this.partMake?.find((m: any) => m.id === item.make);
        const model = this.partModel?.find((m: any) => m.id === item.model);
        const warehouse = this.locationMastereData?.find(
          (w: any) => w.id === item.warehouseId
        );

        let latestUnitPrice = 0;
        let lastInwardDate = '';
        let lastOutwardDate = '';

        // ✅ latest inward
        for (let i = inwardList.length - 1; i >= 0; i--) {
          const inward = inwardList[i];
          const matchedPart = inward?.parts?.find((p: any) => p.sid === item.id);

          if (matchedPart) {

            latestUnitPrice = Number(matchedPart.unitPrice) || 0;

            if (inward?.inwardDate instanceof Timestamp) {
              const dateObj = inward.inwardDate.toDate();
              if (!isNaN(dateObj.getTime())) {
                lastInwardDate = this.formatDate(dateObj);
              }
            }

            break; // 🔥 always break after first match
          }
        }

        // ✅ latest outward
        for (let i = outwardList.length - 1; i >= 0; i--) {
          const outward = outwardList[i];
          const matchedPart = outward?.parts?.find((p: any) => p.sid === item.id);
          if (matchedPart && outward?.outwardDate) {

            if (outward.outwardDate instanceof Timestamp) {
              const dateObj = outward.outwardDate.toDate();
              if (!isNaN(dateObj.getTime())) {
                lastOutwardDate = this.formatDate(dateObj);
                break;
              }
            }

          }
        }

        // ❌ SKIP if BOTH dates are empty
        if (!lastInwardDate && !lastOutwardDate) {
          return null;
        }

        return {
          'Part Name': part?.partName ?? '',
          'Make': make?.value ?? '',
          'Model': model?.value ?? '',
          'Warehouse': warehouse?.locationName ?? '',
          'Available Quantity': item.availableQty ?? 0,
          'Unit Price': latestUnitPrice,
          'Total Value': Math.round((item.availableQty ?? 0) * latestUnitPrice * 100) / 100,
          'Last Inward Date': lastInwardDate,
          'Last Outward Date': lastOutwardDate,
          'Min Stock Level': part?.minStockLevel ?? 0
        };

      })
      .filter((row): row is any => row !== null); // 🔥 removes null rows

    // 🟢 WAREHOUSE REPORT
    if (!isConsolidated) {
      return transformed;
    }

    // 🔥 CONSOLIDATED REPORT
    const map = new Map<string, any>();

    transformed.forEach(row => {

      // ❌ Extra safety: skip if both dates missing
      if (
        (row['Last Inward Date'] === '-' || !row['Last Inward Date']) &&
        (row['Last Outward Date'] === '-' || !row['Last Outward Date'])
      ) {
        return;
      }

      const key = `${row['Part Name']}|${row['Make']}|${row['Model']}`;

      if (!map.has(key)) {
        map.set(key, {
          ...row,
          Warehouse: 'ALL'
        });
      } else {
        const existing = map.get(key);

        existing['Available Quantity'] += row['Available Quantity'];
        existing['Total Value'] += row['Total Value'];

        // ✅ Keep latest inward date
        if (
          row['Last Inward Date'] &&
          existing['Last Inward Date'] &&
          new Date(row['Last Inward Date'].split('/').reverse().join('-')) >
          new Date(existing['Last Inward Date'].split('/').reverse().join('-'))
        ) {
          existing['Last Inward Date'] = row['Last Inward Date'];
        }

        // ✅ Keep latest outward date
        if (row['Last Outward Date'] > existing['Last Outward Date']) {
          existing['Last Outward Date'] = row['Last Outward Date'];
        }
      }
    });

    return Array.from(map.values());
  }





  // getStockInwardRegisterDeatiled(selectedModuleName: any, collectionName: any, stockInwardData: any) {
  //   const data = stockInwardData;
  //   const dataArray: any = [];

  //   console.log("this.employeeDetails", this.employeeDetails);
  //   console.log("this.vendorMastereData", this.vendorMastereData);
  //   console.log("this.locationMastereData", this.locationMastereData);

  //   if (data && data.parts && data.parts.length > 0) {
  //     data.parts.forEach((item: any, index: number) => {
  //       const supplierName = this.vendorMastereData.find((vendor: any) => vendor.id === data?.supplierName)?.vendorName ?? '';
  //       const sourceWarehouse = this.locationMastereData.find((warehouse: any) => warehouse.id === data?.sourceWarehouse)?.locationName ?? '';
  //       const receivingWarehouse = this.locationMastereData.find((warehouse: any) => warehouse.id === data?.warehouse)?.locationName ?? '';
  //       const receivedBy = this.employeeDetails.find((emp: any) => emp.id === data?.receivedBy)?.name ?? '';
  //       const partName = this.partData.find((part: any) => part.id === item?.partId)?.partName ?? '';
  //       const makeName = this.partMake.find((make: any) => make.id === item?.makeId)?.value ?? '';
  //       const modelName = this.partModel.find((model: any) => model.id === item?.modelId)?.value ?? '';

  //       dataArray.push({
  //         refId: data.refId ?? '',
  //         id: data.id ?? '',
  //         inwardDate: data.inwardDate ?? '',
  //         inwardType: data.inwardType ?? '',
  //         supplierName: supplierName,
  //         partyRefNumber: data.partyRefNumber ?? '',
  //         partyRefDate: data.partyRefDate ?? '',
  //         linkStockOEI: data.linkStockOEI ?? '',
  //         sourceWarehouse: sourceWarehouse,
  //         warehouse: receivingWarehouse,
  //         part: partName ?? '',
  //         make: makeName ?? '',
  //         model: modelName ?? '',
  //         qtyReceived: item.qtyReceived ?? '',
  //         unitPrice: item.unitPrice ?? '',
  //         totalValue: item.totalValue ?? '',
  //         conditionOfStock: item.conditionOfStock ?? '',
  //         partNumber: item.partNumber ?? '',
  //         inWarranty: item.inWarranty ?? '',
  //         warrantyPeriod: item.warrantyPeriod ?? '',
  //         warrantyStartDate: item.warrantyStartDate ?? '',
  //         warrantyExpiryDate: item.warrantyExpiryDate ?? '',
  //         partSerialNumber: item.partSerialNumber ?? '',
  //         faultyPartReplace: item.faultyPartReplace ?? '',
  //         receivedBy: receivedBy,
  //         remarks: item.remarks ?? ''
  //       });
  //     });

  //     dataArray.sort((a: any, b: any) => {
  //       const formatedDateA = new Date(a?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //       const formatedDateB = new Date(b?.inwardDate?.seconds * 1000).toLocaleDateString('en-GB');
  //       const dateA = new Date(this.normalizeDate(this.parseDate(formatedDateA)));
  //       const dateB = new Date(this.normalizeDate(this.parseDate(formatedDateB)));

  //       if (isNaN(dateA.getTime())) {
  //         // console.log(`Invalid date format for serviceDate: ${a.serviceDateField}`);
  //         return 1;
  //       }


  //       if (isNaN(dateB.getTime())) {
  //         //  console.log(`Invalid date format for serviceDate: ${b.serviceDateField}`);
  //         return -1;
  //       }



  //       if (dateA > dateB) {
  //         return -1;
  //       }
  //       if (dateA < dateB) {
  //         return 1;
  //       }
  //       return 0;
  //     });
  //   }

  //   console.log(dataArray);
  //   // DEDUPE HERE (by Inward Entry ID / refId) with the help of this the duplicate data will not shoow
  //   const uniqueByRefIdMap = new Map<string, any>();

  //   dataArray.forEach((row: any) => {
  //     const key = String(row?.refId ?? '');
  //     if (!key) return;

  //     if (!uniqueByRefIdMap.has(key)) uniqueByRefIdMap.set(key, row);
  //   });

  //   return Array.from(uniqueByRefIdMap.values());
  //   // return dataArray;
  // }

  getStockInwardRegisterDeatiled(selectedModuleName: any, collectionName: any, stockInwardData: any) {
    const data = stockInwardData;

    const supplierName =
      this.vendorMastereData.find((vendor: any) => vendor.id === data?.supplierName)?.vendorName ?? '-';

    const sourceWarehouse =
      this.locationMastereData.find((warehouse: any) => warehouse.id === data?.sourceWarehouse)?.locationName ?? '-';

    const receivingWarehouse =
      this.locationMastereData.find((warehouse: any) => warehouse.id === data?.warehouse)?.locationName ?? '-';

    const receivedBy =
      this.employeeDetails.find((emp: any) => emp.id === data?.receivedBy)?.name ?? '-';
    const firstPart = Array.isArray(data?.parts) && data.parts.length > 0 ? data.parts[0] : null;

    const partName =
      this.partData.find((part: any) => part.id === firstPart?.partId)?.partName ?? '-';

    const makeName =
      this.partMake.find((make: any) => make.id === firstPart?.makeId)?.value ?? '-';

    const modelName =
      this.partModel.find((model: any) => model.id === firstPart?.modelId)?.value ?? '-';

    return [{
      id: data.id ?? '',
      refId: data.refId ?? '',
      inwardDate: data.inwardDate ?? null,
      inwardType: data.inwardType ?? '-',

      supplierName,
      partyRefNumber: data.partyRefNumber ?? '-',
      partyRefDate: data.partyRefDate ?? null,
      linkStockOEI: data.linkStockOEI ?? '-',

      sourceWarehouse,
      warehouse: receivingWarehouse,

      part: partName,
      make: makeName,
      model: modelName,

      qtyReceived: Number(firstPart?.qtyReceived ?? 0),
      unitPrice: Number(firstPart?.unitPrice ?? 0),
      totalValue: Number(firstPart?.totalValue ?? 0),

      conditionOfStock: firstPart?.conditionOfStock ?? '-',
      partNumber: firstPart?.partNumber ?? '-',
      inWarranty: firstPart?.inWarranty ?? '-',
      warrantyPeriod: firstPart?.warrantyPeriod ?? '-',
      warrantyStartDate: firstPart?.warrantyStartDate ?? null,
      warrantyExpiryDate: firstPart?.warrantyExpiryDate ?? null,

      partSerialNumber: Array.isArray(firstPart?.partSerialNumber)
        ? firstPart.partSerialNumber.join(', ')
        : (firstPart?.partSerialNumber ?? '-'),

      faultyPartReplace: firstPart?.faultyPartReplace ?? '-',
      receivedBy,
      remarks: firstPart?.remarks ?? '-'
    }];
  }

  async getWarehousewiseStockMovementReport(
    selectedModuleName: any,
    collectionName: any,
    _ignoredParam: any,
    startDate: any,
    endDate: any
  ) {
    const data = this.availableStockData || [];
    const result: any[] = [];

    const uomList = await firstValueFrom(
      this.backendService.getCollection('unitOfMeasurement')
    );

    const inwardList = this.stockInwardData || [];
    const outwardList = this.stockOutwardData || [];

    console.log('✅ inward entries:', inwardList.length);
    console.log('✅ outward entries:', outwardList.length);

    data.forEach((item: any) => {
      const partMaster = this.partData?.find((p: any) => p.id === item.part);
      const uom =
        uomList.find(u => u['id'] === partMaster?.uomId)?.['value'] ?? '';

      // 🔹 INWARD (sid = availableStockId)
      let inwardQty = 0;
      inwardList.forEach((inward: any) => {
        inward.parts?.forEach((p: any) => {
          if (p.sid === item.id) {
            inwardQty += Number(p.qtyReceived || 0);
          }
        });
      });

      let outwardQty = 0;

      outwardList.forEach(outward => {
        outward.parts?.forEach((p: any) => {

          const samePart =
            p.part === partMaster?.partName &&
            p.make === item.make &&
            p.model === item.model;

          if (samePart) {
            outwardQty += Number(p.issuedQty || 0);
          }
        });
      });

      const netMovement = inwardQty - outwardQty;
      const closingStock =
        (item.receivedQty || 0) + inwardQty - outwardQty;

      result.push({
        id: item.id,
        part: item.part,
        make: item.make,
        model: item.model,
        warehouse: item.warehouseId,

        openingStock: `${item.receivedQty || 0} ${uom}`,
        inwardQty: `${inwardQty} ${uom}`,
        outwardQty: `${outwardQty} ${uom}`,
        netMovement: `${netMovement} ${uom}`,
        closingStock: `${closingStock} ${uom}`,
      });
    });

    console.log('✅ FINAL STOCK MOVEMENT RESULT', result);
    return result;
  }

  //===

  // Fuel Summary Report Function
  getFuelSummaryReport(selectedModuleName: any, collectionName: any, data: any) {
    let fuelReportData = data;

    // Apply external filters
    if (this.externalActiveFilters && this.externalActiveFilters.length > 0) {
      fuelReportData.itemList = fuelReportData?.itemList.filter((item: any) => {
        let isMatch = true; // Initialize to true, we'll set it to false if a condition fails

        // Apply all filters
        this.externalActiveFilters.forEach((filter: any) => {
          const { column, values } = filter;

          // Check conditions for each filter
          if (column === 'Payment Mode' && !values.includes(item?.paymentMode)) isMatch = false;
          if (column === 'Fuel Station' && fuelReportData.formType === 'vehicle' && !values.includes(item.fuelStation)) isMatch = false;
          if (column === 'Fuel Station' && fuelReportData.formType !== 'vehicle' && !values.includes(fuelReportData.fuelValue)) isMatch = false;
        });

        return isMatch; // Only include item if all filters pass
      });
    }
    // if (moment.isMoment(this.fuelDate)) {
    //   this.fuelDate = this.fuelDate.toDate();
    // }
    // Map filtered data with a unique ID for each item
    const dataArray = fuelReportData.itemList?.map((item: any) => ({
      vehicleId: fuelReportData.formType === 'vehicle' ? fuelReportData.vehicleValue : item.vehicleNo ?? '',
      fuelQty: this.getFormatedAmount(item.fuelQty ?? 0),
      fuelAmount: this.getFormatedAmount(item.fuelAmount ?? 0),

    })) || [];

    // Group by vehicleId and summarize, and add unique ID to each grouped entry
    const groupedData = dataArray.reduce((acc: any, curr: any) => {
      const vehicleId = curr.vehicleId;
      if (!acc[vehicleId]) {
        acc[vehicleId] = {
          vehicleId,
          totalFuelQty: 0,
          totalFuelAmount: 0,
          refuelCount: 0,
          id: vehicleId,
        };
      }
      acc[vehicleId].totalFuelQty += this.getFormatedAmount(curr.fuelQty);
      acc[vehicleId].totalFuelAmount += this.getFormatedAmount(curr.fuelAmount);
      acc[vehicleId].refuelCount++;
      return acc;
    }, {});

    // Return summarized data with unique IDs for each grouped entry
    return Object.values(groupedData);
  }


  // getUpcomingDocumentExpiryReport(selectedModuleName: any, collectionName: any, data: any) {
  //   console.log("getUpcomingDocumentExpiryReport", data)
  //   // const currentDate = new Date();
  //   // const futureDate = new Date();
  //   // const pastDate = new Date();
  //   // futureDate.setDate(currentDate.getDate() + 30);
  //   // const filterData = data?.filter((x: any) => {
  //   //   const nextRenewal = x?.nextRenewal instanceof Timestamp ? x?.nextRenewal?.toDate() : x?.nextRenewal;
  //   //   const nextRenewalOnly = new Date(nextRenewal?.setHours(0, 0, 0, 0));
  //   //   const currentDateOnly = new Date(currentDate?.setHours(0, 0, 0, 0));
  //   //   console.log("currentDateOnly", currentDateOnly)
  //   //   console.log("futureDate", futureDate)
  //   //   return nextRenewalOnly && nextRenewalOnly >= currentDateOnly && nextRenewal <= futureDate;
  //   // })
  //   return data.sort((a: any, b: any) => {
  //     const dateA = a.nextRenewal instanceof Timestamp ? a?.nextRenewal?.toDate() : a?.nextRenewal;
  //     const dateB = b.nextRenewal instanceof Timestamp ? b?.nextRenewal?.toDate() : b?.nextRenewal;
  //     if (dateA < dateB) return -1;
  //     if (dateA > dateB) return 1;
  //     return 0;
  //   });
  //   // return filterData ?? [];
  // }
  getUpcomingDocumentExpiryReport(selectModuleName: any, collectioname: any, data: any, startDate?: any, endDate?: any) {
    if (!data || !data.length) return [];

    const start = startDate ? this.parseDDMMYYYY(startDate) : null;
    const end = endDate ? this.parseDDMMYYYY(endDate) : null;

    if (start) start.setHours(0, 0, 0, 0);
    if (end) end.setHours(23, 59, 59, 999);

    return data.filter((item: any) => {
      if (!item?.nextRenewal) return false;

      const expiryDate =
        item.nextRenewal instanceof Timestamp ? item.nextRenewal.toDate() : this.parseDDMMYYYY(item.nextRenewal);
      console.log('UPCOMING EXPIRY CHECK', {
        expiryDate, start, end, pass: (!start || expiryDate >= start) && (!end || expiryDate <= end)
      });

      if (start && expiryDate < start) return false;
      if (end && expiryDate > end) return false;

      return true;
    });
  }
  parseDDMMYYYY(date: any): Date {
    if (!date) return null as any;
    if (date instanceof Date) return date;
    if (date instanceof Timestamp) {
      return date.toDate();
    }
    if (typeof date === 'string') {
      if (date.includes('/')) {
        const [dd, mm, yyyy] =
          date.split('/').map(Number);
        return new Date(yyyy, mm - 1, dd);
      }
      return new Date(date);
    }
    return new Date(date);
  }


  getDocumentInventoryReport(selectedModuleName: any, collectionName: any, data: any) {
    const filterData = data?.filter((x: any) => {
      const vehicleId = x?.vehicleId;
      const matchingVehicle = this.allVehicles.find(
        (x: any) => x.id === vehicleId
      );
      return matchingVehicle && (matchingVehicle?.ownershipType === 'OWNED' || matchingVehicle?.ownershipType === 'ATTACHED');
    })
    return filterData ?? [];

  }

  getDocumentRenewalRegisteReport(selectedModuleName: any, collectionName: any, data: any) {
    const filterData = data?.filter((x: any) => {
      const vehicleId = x?.vehicleId;
      const matchingVehicle = this.allVehicles.find(
        (x: any) => x.id === vehicleId
      );
      return matchingVehicle && (matchingVehicle?.ownershipType === 'OWNED' || matchingVehicle?.ownershipType === 'ATTACHED');
    })

    const sortedData = filterData?.sort((a: any, b: any) => {
      const dateA = new Date(a?.receiptDate);
      const dateB = new Date(b?.receiptDate);
      return dateA.getTime() - dateB.getTime(); // Ascending
    });
    return sortedData ?? [];
  }

  getFormatedAmount(amount: any) {
    return amount % 1 === 0 ? parseFloat(amount) : parseFloat(amount.toFixed(2));
  }

  async printPdf(data: any, startDate: any, endDate: any, isConsolidated: boolean = false) {
    const module = this.moduleList.find(
      (m: any) => m.name === this.selectedModuleName
    );

    if (
      module &&
      (this.selectedModuleName === 'Stock Inward Register')
    ) {
      const allCols = module.allColumns.map((c: any) => c.columnDef);

      const missingCols = allCols.filter(
        (col: string) => !this.selectedColumns.includes(col)
      );

      // clone instead of mutating
      this.selectedColumns = [...this.selectedColumns, ...missingCols];
    }
    if (this.isGeneratingPdf) {
      console.warn('⛔ Report generation already in progress');
      return;
    }

    this.isGeneratingPdf = true;
    let filteredData: any;
    let columnConfig: any = [];
    let templateName = '';
    let vehicle: any = []; let filterString = '';
    let showTotal: boolean = true;
    showTotal = this.getShowTotalFlag(this.selectedModuleName);

    // if (this.selectedModuleName === 'Maintenance Register') {
    //   columnConfig = this.getColumnConfig();
    //   filteredData = this.createServiceItemRegister(data);
    //   showTotal = true;
    // }
    //==
    if (this.selectedModuleName === 'Maintenance Register') {

      showTotal = true;

      // 1️⃣ Get module definition (same as UI & Excel)
      const module = this.moduleList.find(
        (m: any) => m.name === this.selectedModuleName
      );

      if (!module) {
        console.error('Maintenance Register module not found');
        this.isGeneratingPdf = false;
        return;
      }

      // 2️⃣ Build column definitions map
      const columnDefinitions = module.allColumns.reduce(
        (acc: any, col: any) => {
          acc[col.columnDef] = col;
          return acc;
        },
        {}
      );

      // 3️⃣ Build PDF data EXACTLY like UI & Excel
      filteredData = data.map((row: any) => {
        const obj: any = {};
        this.selectedColumns.forEach((col: string) => {
          if (columnDefinitions[col]) {
            obj[col] = columnDefinitions[col].cell(row);
          }
        });
        return obj;
      });

      // 4️⃣ Use SAME columns as UI
      columnConfig = module.allColumns.filter((col: any) =>
        this.selectedColumns.includes(col.columnDef)
      );
    }

    //==

    else if (this.selectedModuleName === 'Low Stock Report') {

      filteredData = data;

      if (!filteredData || !Array.isArray(filteredData) || filteredData.length === 0) {
        filteredData = await this.getLowStockReport();
      }

      columnConfig = [
        { columnDef: 'part', header: 'Part Name' },
        { columnDef: 'warehouse', header: 'Warehouse' },
        { columnDef: 'availableQty', header: 'Available Quantity' },
        { columnDef: 'minStock', header: 'Minimum Stock Level' },
      ];

      if (!filteredData || filteredData.length === 0) {
        this.toasterServices.showToaster("No Low Stock data available");
        this.loaderService.showLoader = false;
        this.isGeneratingPdf = false;
        return;
      }
    }


    else if (this.selectedModuleName === 'Document Expiration Analysis'
      || this.selectedModuleName === 'Renewal Cost Analysis' ||
      this.selectedModuleName === 'Renewal Frequency Analysis'
      || this.selectedModuleName === 'Maintenance Cost Report' ||
      this.selectedModuleName === 'Maintenance Summary Report' ||
      this.selectedModuleName === 'Trip Cost Analysis Report') {
      filteredData = data
    }
    // else if (this.selectedModuleName === 'Stock Inward Register' || this.selectedModuleName === 'Stock Outward Register' || this.selectedModuleName === 'Stock Inward Register (Detailed)' || this.selectedModuleName === 'Stock Balance Report' || this.selectedModuleName === 'Warehouse-wise Stock Movement Report') {

    else if (this.selectedModuleName === 'Stock Balance Report') {

      console.log('🟡 USING availableStockData FOR PRINT');

      showTotal = true;

      // 🔥 IMPORTANT FIX
      const stockData = this.availableStockData ?? [];

      if (!stockData.length) {
        console.error('⛔ No stock data available for printing');
        this.isGeneratingPdf = false;
        return;
      }

      const isConsolidated = this['selectedRole'] === 'consolidated';

      filteredData = this.getStockBalanceReport(stockData, isConsolidated);

      console.log(
        isConsolidated
          ? '🟢 CONSOLIDATED PDF DATA'
          : '🟢 WAREHOUSE PDF DATA',
        filteredData
      );

      // Column config (ONLY headers)
      const columns = this.moduleList.find(
        (res: any) => res.name === this.selectedModuleName
      );

      if (columns) {
        columnConfig = columns.allColumns.filter((res: any) =>
          this.selectedColumns.includes(res.columnDef)
        );
      }
    }


    // else if (this.selectedModuleName === 'Renewal Register') {

    //   showTotal = false;
    //   filteredData = data;
    //   const columns = this.moduleList.find(
    //     (res: any) => res.name == this.selectedModuleName
    //   );
    //   console.log('columns 3310', columns);
    //   if (columns) {
    //     columnConfig = columns?.allColumns.filter((res: any) =>
    //       this.selectedColumns?.includes(res?.columnDef)
    //     );
    //     console.log("columnConfig", columnConfig);
    //   }
    //   const i = this.moduleList?.findIndex(
    //     (res: any) => res.name == this.selectedModuleName
    //   );
    //   console.log("i 3320", i);
    //   let columnDefinitions = this.moduleList[
    //     i
    //   ]?.allColumns.reduce<ColumnDefinitions>(
    //     (acc, col) => {
    //       acc[col.columnDef] = col;
    //       return acc;
    //     },
    //     {} as ColumnDefinitions // Ensure the initial value is of type ColumnDefinitions
    //   );
    //   console.log("columnDefinitions", columnDefinitions);
    //   console.log("filteredData data", data);

    //   // const convertedData = data?.documentRenewaData.flatMap((obj: any) => Object.values(obj));
    //   const convertedData = data.documentRenewaData.flatMap((obj: any) => {
    //     // if obj is a plain object with numeric keys {0:{},1:{}...}
    //     return Array.isArray(obj) || Object.keys(obj).every(k => !isNaN(Number(k)))
    //       ? Object.values(obj)
    //       : [obj]; // already a single object
    //   });

    //   console.log("convertedData", convertedData);

    //   let documentRenewaData = convertedData?.map((obj: any) => {
    //     const newObj: any = {};
    //     this.selectedColumns?.forEach((column: string) => {
    //       console.log("columnDefinitions[column]", columnDefinitions[column]);
    //       if (columnDefinitions[column]) {
    //         newObj[column] = columnDefinitions[column]?.cell(obj);
    //         console.log("columnDefinitions[column]?.cell(obj)", columnDefinitions[column]?.cell(obj));
    //       }
    //     });
    //     return newObj;
    //   });
    //   const formatted = documentRenewaData.map((item: any) => ({
    //     ...item,
    //     "Expiry Date": this.formatToDDMMYYYY(item["Expiry Date"]),
    //     "From Period": this.formatToDDMMYYYY(item["From Period"]),
    //     "Receipt Date": this.formatToDDMMYYYY(item["Receipt Date"]),
    //     "To Period": this.formatToDDMMYYYY(item["To Period"]),
    //   }));

    //   data.documentRenewaData = formatted;
    // }
    else if (this.selectedModuleName === 'Renewal Register') {

      showTotal = false;

      const columns = this.moduleList.find(
        (res: any) => res.name === this.selectedModuleName
      );

      if (columns) {
        columnConfig = columns.allColumns.filter((res: any) =>
          this.selectedColumns?.includes(res.columnDef)
        );
      }

      const i = this.moduleList.findIndex(
        (res: any) => res.name === this.selectedModuleName
      );

      const columnDefinitions = this.moduleList[i]?.allColumns.reduce(
        (acc: any, col: any) => {
          acc[col.columnDef] = col;
          return acc;
        },
        {}
      );

      const convertedData = data.documentRenewaData.flatMap((obj: any) =>
        Array.isArray(obj) || Object.keys(obj).every(k => !isNaN(Number(k)))
          ? Object.values(obj)
          : [obj]
      );

      filteredData = convertedData.map((obj: any) => {
        const newObj: any = {};
        this.selectedColumns.forEach((column: string) => {
          if (columnDefinitions[column]) {
            newObj[column] = columnDefinitions[column].cell(obj);
          }
        });
        return {
          ...newObj,
          "Expiry Date": this.formatToDDMMYYYY(newObj["Expiry Date"]),
          "From Period": this.formatToDDMMYYYY(newObj["From Period"]),
          "Receipt Date": this.formatToDDMMYYYY(newObj["Receipt Date"]),
          "To Period": this.formatToDDMMYYYY(newObj["To Period"]),
        };
      });
    }

    else {
      // this.selectedModuleName === 'Stock Inward Register' ||
      filteredData = data
      const columns = this.moduleList.find(
        (res: any) => res.name == this.selectedModuleName
      );
      console.log('columns 3310', columns);
      if (columns) {
        columnConfig = columns?.allColumns.filter((res: any) =>
          this.selectedColumns?.includes(res?.columnDef)
        );
        console.log("columnConfig", columnConfig);
      }
      const i = this.moduleList?.findIndex(
        (res: any) => res.name == this.selectedModuleName
      );
      console.log("i 3320", i);
      let columnDefinitions = this.moduleList[
        i
      ]?.allColumns.reduce<ColumnDefinitions>(
        (acc, col) => {
          acc[col.columnDef] = col;
          return acc;
        },
        {} as ColumnDefinitions // Ensure the initial value is of type ColumnDefinitions
      );
      console.log("columnDefinitions", columnDefinitions);


      filteredData = data?.map((obj: any) => {
        const newObj: any = {};
        this.selectedColumns?.forEach((column: string) => {
          if (columnDefinitions[column]) {
            // newObj[column] = columnDefinitions[column]?.cell(obj);
            const rawValue = columnDefinitions[column]?.cell(obj);

            newObj[column] =
              rawValue === undefined ||
                rawValue === null ||
                rawValue === 'undefined' ||
                rawValue === 'null' ||
                rawValue === ''
                ? ''
                : rawValue;

          }
        });
        return newObj;
      });


    }
    console.log("this.companyDetails", this.companyDetails);
    console.log("filteredData", filteredData);
    const company = this.companyDetails?.[0] ?? [];
    filterString = this.getFilterString(this.activeFilters, this.externalActiveFilters, this.reportName);
    const obj: any = {
      // data: filteredData,
      columns: columnConfig,
      name: this.reportName,
      description: this.reportDes,
      header: this.reportName,
      footer: this.reportFooter,
      layout: 'landscape',
      companyName: company?.companyName ?? '',
      companyLogo: company?.companyLogo ?? '',
      tempalate: this.templateName ?? '',
      duration: {
        startDate: startDate,
        endDate: endDate,
      },
      filterString: filterString ?? '',
      showTotal: showTotal,
      preparedBy: localStorage.getItem('loginUserName') != "undefined" ? localStorage.getItem('loginUserName') : '',
      Timeframe: this.getFinancialYear()
    };

    Object.keys(obj).forEach(key => {
      if (
        obj[key] === undefined ||
        obj[key] === null ||
        obj[key] === 'undefined' ||
        obj[key] === 'null'
      ) {
        obj[key] = '';
      }
    });
    if (this.groupbyColumn) {
      const groupByDynamicKey = (filteredData: any[], key: string) => {
        return filteredData.reduce((acc, item) => {
          const groupKey = item[key];
          if (!acc[groupKey]) {
            acc[groupKey] = [];
          }
          acc[groupKey].push(item);
          return acc;
        }, {});
      };
      const groupedByModel = groupByDynamicKey(
        filteredData,
        this.groupbyColumn
      );
      const dynamicArrays = Object.keys(groupedByModel).map(key => ({
        key,
        data: groupedByModel[key],
      }));
      console.log('groupedByModel', groupedByModel);
      console.log('dynamicArrays', dynamicArrays);
      obj['groupBy'] = this.groupbyColumn;
      obj['data'] = dynamicArrays;
    } else {
      obj['data'] = filteredData;
    }
    if (
      this.activeFilters &&
      this.activeFilters.length
    ) {
      obj['filter'] = this.activeFilters;
    }
    console.log('obj', obj);
    if (!obj.data || !Array.isArray(obj.data) || obj.data.length === 0) {
      this.toasterServices.showToaster("No data available");
      this.loaderService.showLoader = false;
      this.isGeneratingPdf = false;
      return;
    }
    this.reportNewService.exportAsPDF(obj).subscribe({
      next: data => {
        console.log('data----->', data);
        const dataArray: any = Object.values(data.data);
        try {
          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], {
            type: 'application/pdf',
          });
          const url = window.URL.createObjectURL(blob);
          window.open(url, '_blank');
          const a = document.createElement('a');
          a.href = url;
          this.toasterServices.showToaster("PDF generating Successfull");
          // a.download = `${this.reportName}.pdf`;

          a.style.display = 'none';
          document.body.appendChild(a);
          //a.click();
          setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            this.loaderService.showLoader = false;
          }, 0);
        } catch (error) {
          this.loaderService.showLoader = false;
          this.toasterServices.showToaster("Error generating PDF");
          console.error('Error generating PDF:', error);
        }
      },
      error: error => {
        console.log('this error form server message', error);
        this.toasterServices.showToaster("Error generating PDF From Server");
        this.isGeneratingPdf = false;
      },
      complete: () => {
        this.isGeneratingPdf = false;
      },
    });
  }




  formatToDDMMYYYY(input: any): string {
    let date: Date | null = null;

    if (input instanceof Timestamp) {
      // Firestore Timestamp instance
      date = input.toDate();
    } else if (input?.seconds) {
      // Plain Firestore object {seconds, nanoseconds}
      date = new Date(input.seconds * 1000);
    } else if (input instanceof Date) {
      // Native Date
      date = input;
    }

    return date
      ? date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
      : "";
  }



  applyActiveFilters(data: any) {
    let selectedFilter = 'and';
    let filterPredicate = (data: any, filter: string) => {
      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      if (selectedFilter == 'or') {
        return filters.some(filterItem => {
          const { column, values } = filterItem;
          return values.some(value =>
            String(data[column] ?? '')
              .toLowerCase()
              .includes(value.trim().toLowerCase())
          );
        });
      } else {
        for (const filterItem of filters) {
          const { column, values } = filterItem;
          let found = false;

          for (const value of values) {
            if (
              String(data[column] ?? '')
                .toLowerCase()
                .includes(value.trim().toLowerCase())
            ) {
              found = true;
              break;
            }
          }
          if (!found) {
            return false;
          }
        }
      }

      // If all filters pass, return true (AND operation)
      return true;
    };
    data = data?.filter((item: any) => {
      return filterPredicate(item, JSON.stringify(this.activeFilters))
    }

    )
    return data ?? [];

  }

  getFinancialYear(): string {
    let currentDate: Date = new Date()
    const year = currentDate.getFullYear();
    const startYear = currentDate.getMonth() < 3 ? year - 1 : year; // Starts from April
    const endYear = startYear + 1;
    return `${startYear}-${endYear}`;
  }

  getPaymentMode(data: any) {
    switch (data) {
      case 'cash':
        return 'Cash';
      case 'card':
        return 'Card';
      case 'credit':
        return 'Credit';
      case 'upi':
        return 'UPI';
      case 'netBanking':
        return 'Net Banking';
      default:
        return this.petroCards.find((e: any) => e.id === data)?.cardName;
    }
  }



  numberWithCommas(x: any) {
    const indianCurrencyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedValue = indianCurrencyFormatter.format(x);
    return formattedValue.replace('.00', '');
  }

  getShowTotalFlag(selectedModuleName: any) {
    let showTotalFlag = false;
    if (selectedModuleName === 'Fuel Register' || selectedModuleName === 'Fuel Summary'
      || selectedModuleName === 'Renewal Register' || selectedModuleName === 'Trip Summary') {
      showTotalFlag = true;
    }
    return showTotalFlag;
  }

  //get total distance travelled
  getTripTotalDistanceTravelled(startOdometerReading: any, endOdometerReading: any): number {
    let totalDistancetravlled = 0;
    let startOdometerReadingValue = 0;
    let endOdometerReadingValue = 0;
    let totalDistancetravlledValue = '';
    startOdometerReadingValue = startOdometerReading ?? 0;
    endOdometerReadingValue = endOdometerReading ?? 0;
    if (!startOdometerReadingValue || !endOdometerReadingValue) {
      return 0;
    }
    totalDistancetravlled = endOdometerReadingValue - startOdometerReadingValue;

    return totalDistancetravlled;
  }

  getTripDuration(element: any) {
    let startDate = '', endDate = '', startTime = '', endTime = '';
    startDate = element.startDate ?? '';
    endDate = element.endDate ?? '';
    startTime = element.startTime ?? '';
    endTime = element.endTime ?? '';
    if (!startDate || !startTime || !endDate || !endTime) {
      return '';
    }

    const startDateTime = element.startDate.toDate();
    const [startHour, startMinute] = startTime.split(':').map(Number);
    startDateTime.setHours(startHour, startMinute, 0, 0);

    const endDateTime = element.endDate.toDate();
    const [endHour, endMinute] = endTime.split(':').map(Number);
    endDateTime.setHours(endHour, endMinute, 0, 0);

    console.log('dates', startDateTime, endDateTime);
    let daydiff = endDateTime.getTime() - startDateTime.getTime();
    const hrs = Math.floor(daydiff / (1000 * 60 * 60));

    return hrs;
    // `${hrs} hr${hrs >1?'s':''}`;
  }

  getDateTimeForTrip(Date: any, Time: any) {
    if (!Date || !Time) {
      return '';
    }
    const DateTime = Date.toDate();
    const [Hour, Minute] = Time.split(':').map(Number);
    DateTime.setHours(Hour, Minute, 0, 0);

    return `${DateTime.toLocaleDateString()} ${DateTime.toLocaleTimeString([],
      { hour: '2-digit', minute: '2-digit', hour12: true })}`;
  }


  getDataFromCollection(collectionName: any) {
    return this.backendService.getCollection(collectionName)
  }


  // async getTableDataForAllReports() {
  //   const URL = this.router.url.split('-');
  //   console.log("URL", URL);
  //   // this.collection = URL.pop();
  //   this.reportModuleName = URL.pop();
  //   console.log("reportModuleName", this.reportModuleName);

  //   // this.routeChangeSubscription = this.router.events.pipe(filter(event => event instanceof NavigationEnd))
  //   //   .subscribe(async (list: any) => {
  //   //     const url = list.url.split('-');
  //   //     // this.collection = url.pop();  
  //   // this.reportModuleName = url.pop();
  //   await this.getForTableData();
  //   // });

  //   console.log("routeChangeSubscription", this.routeChangeSubscription);
  // }
  async getTableDataForAllReports() {
    const URL = this.router.url.split('-');
    this.reportModuleName = URL.pop();

    await this.getForTableData();

    return this.data;
  }


  async getForTableData() {
    if (this.dataSub) this.dataSub?.unsubscribe();

    const data: any = await firstValueFrom(this.getData());
    console.log("Fetched Data:", data);

    if (!data || data.length === 0) {
      console.log("No data fetched.");
      return;
    }

    const reportNames = [...new Set(data.map((item: any) => item.selectedModuleName))];
    console.log('Report Names:', reportNames);

    await Promise.all(reportNames.map((page: any) => this.getAccessRoles(page)));
    console.log('🔎 reportModuleName (URL):', this.reportModuleName);

    data.forEach((r: any) => {
      if (r.reportName?.toLowerCase().includes('document')) {
        console.log('🧨 RAW REPORT CHECK', {
          reportName: r.reportName,
          reportModuleName: r.reportModuleName,
          selectedModuleName: r.selectedModuleName,
          type: r.type,
          isCommonView: r.isCommonView,
          path: r.path
        });
      }
    });

    this.data = data.filter((res: any) => {
      // console.log('Filtering:', res);
      // console.log('reportModuleName', this.reportModuleName);
      // console.log('res.reportModuleName', res.reportModuleName);
      //console.log('res.type', res.type);
      //console.log('accessRoles', this.accessRoles);
      //console.log('check',res.selectedModuleName,res.reportModuleName === this.reportModuleName)
      //console.log('check',res.selectedModuleName,  res.type === 'system')
      //console.log( 'check',res.selectedModuleName,this.accessRoles[res.selectedModuleName]?.some((rights: any) => rights.canView === true || rights.all===true));
      return (
        (res.type === 'system' || res.type === 'custom')
        && (
          this.reportModuleName === 'reports' ||
          (res.reportModuleName === this.reportModuleName || !res.reportModuleName)

        )
        && (
          !this.accessRoles[res.selectedModuleName] ||
          this.accessRoles[res.selectedModuleName]?.some(
            (rights: any) => rights.canView === true || rights.all === true
          )
        )
      );
    })
      .map((item: any) => {
        console.log('Mapping Item:', item);
        const rights = this.accessRoles[item.selectedModuleName] || [];

        const isFav =
          Array.isArray(item.specificLoggedingUser) &&
          item.specificLoggedingUser.includes(this.loggedingUserId);


        return {
          ...item,
          reportModuleName: item.reportModuleName ?? item.selectedModuleName,
          isCommonView: item.isCommonView ?? true,
          rights,
          markAsFav: isFav,
        };
      }).sort((a: any, b: any) => {
        if (a.markAsFav === b.markAsFav) return 0;
        return a.markAsFav ? -1 : 1;
      });

    console.log('Final Data:', this.data);
  }


  getData() {
    this.documents$ = this.backendService.getCollection('systemReport');
    return this.documents$;
  }


  async getAccessRoles(pageName: any) {
    if (this.accessRoles[pageName]) {
      return;
    }
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Report',
          pageName
        );

      // const flattenedArray = data.reduce((result: any, currentObject: any) => {
      //   return { ...result, ...currentObject };
      // }, {});
      if (data) {
        this.accessRoles[pageName] = data;

      }
      else {
        this.accessRoles[pageName] = [];
      }


    } catch (error) {
      console.log('Error while fetching data:', error);
    }
  }

}







export enum ExportOption {
  CSV,
  PDF,
}

export interface Filter {
  values: string[];
  column: string;
}

export interface ModuleConfig {
  name: string;
  collectionName: string;
  selectedColumns: string[];
  allColumns: ColumnDefinition[];
}

export interface ReportData {
  name: string;
  collectionName: string;
  data: any;
}

export interface ColumnDefinition {
  columnDef: string;
  header: string;
  cell: (element: any) => string | number | Date;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  total?: boolean;
}

export interface ColumnDefinitions {
  [key: string]: ColumnDefinition;
}

export const REPORT_COLLECTION_NAME = 'customReport';
export const SystemReport_Collection = 'systemReports';
