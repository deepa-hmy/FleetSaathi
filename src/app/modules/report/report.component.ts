import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { DocumentReference, Timestamp } from '@angular/fire/firestore';
import * as moment from 'moment';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { Subscription, firstValueFrom } from 'rxjs';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import {
  ColumnDefinition,
  ColumnDefinitions,
  ExportOption,
  ModuleConfig,
  ReportsService,
} from './report.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { VehicleMaster } from '../../shared/interfaces/vehicle-master';
import * as XLSX from 'xlsx';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { ToasterService } from '../../shared/services/toaster.service';
import { VehicleTypeMaster } from '../../shared/interfaces/vehicle-type-master';
import { MatRadioChange } from '@angular/material/radio';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { ActivityLogDetailComponent } from '../../shared/components/activitylog/activitylog-detail/activitylog-detail.component';
import { ScheduleReportComponent } from '../../shared/components/schedule-report/schedule-report.component';
import { AuthService } from '../../shared/services/auth.service';
import { CustomizerSettingsService } from '../../components/customizer-settings/customizer-settings.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ReportShareComponent } from '../../shared/components/report-share/report-share.component';
import { RolesBasedAuthService } from '../../shared/components/roles-based-auth/roles-based-auth.service';
import { ReportNewService } from './report-new.service';
import { group } from '@angular/animations';
import { ReportIssueEntryService } from '../report-issue-entry/report-issue-entry.service';
import { ServiceCategoryMasterService } from '../service-category-master/service-category-master.service';
import { ServiceItemMasterService } from '../service-item-master/service-item-master.service';
import { VehicleRegisterService } from '../vehicle-register/vehicle-register.service';
import { MAT_MOMENT_DATE_ADAPTER_OPTIONS, MomentDateAdapter } from '@angular/material-moment-adapter';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MY_FORMATS } from '../employee-master/employee-master.component';
import { BackendService } from 'src/app/shared/services/backend.service';
import { ValidationService } from 'src/app/shared/services/validation.service';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Component({
  selector: 'app-report',
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.scss'],
  providers: [
    {
      provide: DateAdapter,
      useClass: MomentDateAdapter,
      deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS],
    },
    { provide: MAT_DATE_FORMATS, useValue: MY_FORMATS },
  ],
})
export class ReportComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(MatTable) table2: MatTable<any>;
  @ViewChild('autoInput1') autoInput1: ElementRef;
  @ViewChild('autoInput2') autoInput2: ElementRef;
  @ViewChild('autoInput3') autoInput3: ElementRef;
  private triggerSubscription: Subscription;
  ownershipFilter = 'OWNED';
  private getStandardDate(item: any): number {
    const possibleDates = [
      item?.dateReported,
      item?.receiptDate,
      item?.nextRenewal,
      item?.outwardDate,
      item?.inwardDate,
      item?.fromPeriod,
      item?.toPeriod
    ];

    for (let date of possibleDates) {
      if (!date) continue;

      if (date instanceof Timestamp) {
        return date.toDate().getTime();
      }

      const parsed = new Date(date);
      if (!isNaN(parsed.getTime())) {
        return parsed.getTime();
      }
    }

    return 0;
  }
  columnConfigs: any = [];
  // allColumnData: any = this.moduleList[0].allColumns;
  searchValue = '';
  moduleConfig: ModuleConfig[] = this.reportService.moduleList;
  columnDefinitions: ColumnDefinitions;
  displayedColumns: string[] = this.reportService.selectedColumns;
  dataSource = new MatTableDataSource<any>();
  dataSub: Subscription;
  originalData: any[] = [];
  columnFilteringEnabled = false;
  filters: { [key: string]: string[] } = {};
  // activeFilters: { column: string; values: string[] }[] = [];
  reportForm: FormGroup;
  selectedUsers: any = [];
  userList: any = [];
  userSub: Subscription;
  showLoader: boolean;
  exportOption = ExportOption;
  markAsFav: boolean = false;
  isShowSelectColumns: boolean = true;
  isShowPaymentMode: boolean = false;
  isShowFuelStation: boolean = false;
  selectedFuelStation: any;
  selectedPaymentMode: any;
  tempFuelStationList: any;
  currentDate = new Date();
  endDate: any = this.currentDate.toISOString().split('T')[0];
  startDate: any = new Date();
  filteredLocationData: any = [];
  locationName: string = 'All';


  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild('empTbSortWithObject') empTbSortWithObject = new MatSort();

  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  ranges: any = {
    Today: [moment(), moment()],
    Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
    'Last 7 Days': [moment().subtract(6, 'days'), moment()],
    'Last 30 Days': [moment().subtract(29, 'days'), moment()],
    'This Month': [moment().startOf('month'), moment().endOf('month')],
    'Last Month': [
      moment().subtract(1, 'month').startOf('month'),
      moment().subtract(1, 'month').endOf('month'),
    ],
    'This Year': [moment().startOf('year'), moment().endOf('year')],
  };
  markFav = false;
  accessRoles: any;
  loginUserId: any;
  groupbyColumnsList: any;
  categoryItems: any = [];
  categoryData: any = [];
  faultData: any = [];
  currentModule: string = '';

  constructor(
    private router: Router,
    public dialog: MatDialog,
    public reportNewService: ReportNewService,
    public reportService: ReportsService,
    private fb: FormBuilder,
    private toasterService: ToasterService,
    private backendService: BackendService,
    private authService: AuthService,
    private themeService: CustomizerSettingsService,
    private _snackBar: MatSnackBar,
    private rolesBasedAuthService: RolesBasedAuthService,
    public vehicleRegisterService: VehicleRegisterService,
    public reportIssueEntryService: ReportIssueEntryService,
    public categoryMasterService: ServiceCategoryMasterService,
    public serviceItemMasterService: ServiceItemMasterService,
    public validationService: ValidationService,
    private location: Location,
  ) {
    this.backendService.hideHeader = false;
    this.loginUserId = this.authService.userSubject.getValue()?.uid;
    //console.log("this.loginUserId",this.loginUserId);
    //console.log("this.reportService.moduleList",this.reportService?.moduleList);
    console.log("this.reportService.reportModuleName", this.reportService?.reportModuleName);
    console.log("this.reportService.reportName", this.reportService?.reportName);
    // const i = this.reportService?.moduleList?.findIndex(
    //   (res: any) => res.reportModuleName === this.reportService.reportModuleName//check as per System Report Name 
    // );
    console.log("ModuleList:", this.reportService.moduleList);
    console.log("SelectedModuleName:", this.reportService.selectedModuleName);

    this.reportService.selectedModuleName = this.reportService.reportName;

    // 🔥 DEBUG: check actual values
    console.log("ModuleList Names:",
      this.reportService.moduleList.map((m: any) => m.name)
    );
    console.log("SelectedModuleName:", this.reportService.selectedModuleName);

    // ✅ FIX: safe comparison (case + spaces handled)
    const i = this.reportService?.moduleList?.findIndex(
      (res: any) =>
        res.name?.toLowerCase().trim() ===
        this.reportService.selectedModuleName?.toLowerCase().trim()
    );

    // 🚨 If still not found → show exact issue
    if (i === -1) {
      console.error("❌ Module NOT FOUND");
      console.error("Looking for:", this.reportService.selectedModuleName);
      console.error("Available:", this.reportService.moduleList.map((m: any) => m.name));
    }

    console.log("reportService.moduleList.findIndex", i);
    // Initialize column definitions using reduce
    if (i === -1 || !this.reportService.moduleList[i]) {
      console.error(" moduleList[i] not found");
      this.columnDefinitions = {};
      this.reportService.selectedModuleName = this.reportService.selectedModuleName?.trim();
    } else {
      this.columnDefinitions = this.reportService.moduleList?.[i]?.allColumns?.reduce<ColumnDefinitions>(
        (acc, col) => {
          acc[col.columnDef] = col;
          return acc;
        },
        {} as ColumnDefinitions
      );
    }
    //   (acc, col) => {
    //     acc[col.columnDef] = col;
    //     return acc;
    //   },
    //   {} as ColumnDefinitions // Ensure the initial value is of type ColumnDefinitions
    // );
    console.log("this.columnDefinitions", this.columnDefinitions);

    this.reportService.activeFilters ?? [];
    this.reportService.externalActiveFilters ?? [];
    ///show filters as per reportName
    if (this.reportService.selectedModuleName === 'Fuel Summary') {
      this.isShowPaymentMode = true;
      this.isShowFuelStation = true;
    }

    // const currentDate = new Date();
    // const endDate = new Date(currentDate);
    // const startDate = new Date(endDate);
    // startDate.setDate(startDate.getDate() - 30); 
    // this.startDate = startDate;
    // this.endDate = endDate;


  }

  // async ngOnInit() {
  //   this.filteredLocationData = [...this.reportService.locationData]; // initialize full list
  //   // getLocationAtInterval()
  //   this.getAccessRoles();
  //   this.reportService.getVehiclesDetails();
  //   this.reportService.getEmployeeDetails();
  //   //this.reportService.getCompanyDetails();
  //   this.reportService.Initialize();
  //   this.reportService.getServiceProviderData();
  //   this.triggerSubscription = this.reportService.triggerOnInit$.subscribe(
  //     () => {
  //       this.initializeComponent();
  //     }
  //   );
  //   const [itemMasterData, categoryMasterData, faultData] =
  //     await Promise.all([
  //       firstValueFrom(this.serviceItemMasterService.getAllItemMaster()),
  //       firstValueFrom(this.categoryMasterService.getAllCategoryMaster()),
  //       firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntry()),
  //     ]);
  //   this.categoryItems = itemMasterData;
  //   this.categoryData = categoryMasterData;
  //   this.faultData = faultData;
  //   this.tempFuelStationList = this.reportService.fuelStationList;
  //   //set filter selected 
  //   if (this.reportService.externalActiveFilters && this.reportService.externalActiveFilters.length > 0) {
  //     // Apply all filters
  //     this.reportService.externalActiveFilters.forEach((filter: any) => {
  //       const { column, values } = filter;
  //       let value = values[0];
  //       // Check conditions for each filter
  //       if (column === 'Payment Mode' && values) {
  //         this.selectedPaymentMode = this.reportService.getPaymentMode(value);
  //       }
  //       else if (column === 'fuel Station' && values) {
  //         const vendorName = this.reportService.fuelStationList.find((res: any) => res.id === value)?.vendorName ?? '';
  //         this.selectedFuelStation = vendorName
  //       }


  //     });



  //   }
  // }
  async ngOnInit() {
    if (this.reportService.reportName === 'Maintenance Cost Analysis') {
      this.router.navigate(['/maintenance-cost-analysis-report']);
      console.log("FINAL selectedModuleName:", this.reportService.selectedModuleName);
      console.log("FINAL reportName:", this.reportService.reportName);
      // return;

    }
    this.filteredLocationData = [...this.reportService.locationData]; // initialize full list
    this.getAccessRoles();
    this.reportService['getVehiclesDetails']();
    this.reportService['getEmployeeDetails']();
    this.reportService.Initialize();
    this.reportService.getServiceProviderData();
    //==
    this.reportService.fuelStationList =
      this.reportService.fuelStationList?.filter(
        (f: any) => f.vendorName !== 'All'
      ) || [];
    this.currentModule = this.reportService.selectedModuleName;
    // 2️⃣ Set default UI value
    this.selectedFuelStation = 'All';
    this.reportService.externalActiveFilters =
      (this.reportService.externalActiveFilters || []).filter(
        f => f.column !== 'Fuel Station'
      );
    // 3️⃣ Prepare dropdown list (All always on top)
    this.tempFuelStationList = [...this.reportService.fuelStationList];
    //==
    this.initializeComponent();

    // this.triggerSubscription = this.reportService.triggerOnInit$.subscribe(() => {

    //   setTimeout(() => {
    //     console.log("🔥 TRIGGER FIRED");

    //     if (!this.reportForm) {
    //       console.warn("❌ Form NOT initialized");
    //       this.initializeComponent(); // 🔥 force init
    //     }

    //     console.log("🔥 FORCE CALLING getTableData from trigger");
    //     this.getTableData();

    //   }, 300);
    // });

    const [itemMasterData, categoryMasterData, faultData] = await Promise.all([
      firstValueFrom(this.serviceItemMasterService.getAllItemMaster()),
      firstValueFrom(this.categoryMasterService.getAllCategoryMaster()),
      firstValueFrom(this.reportIssueEntryService.getAllReportIssueEntry()),
    ]);
    this.categoryItems = itemMasterData;
    this.categoryData = categoryMasterData;
    this.faultData = faultData;
    // this.tempFuelStationList = this.reportService.fuelStationList;

    //  Set default date range if not already set
    if (
      !this.reportService.selectedDate?.startDate ||
      !this.reportService.selectedDate?.endDate
    ) {
      const today = new Date();
      let startDate = new Date();
      let endDate = new Date();

      if (
        this.reportService.showUpComingDate === true
      ) {
        startDate = new Date(today);

        endDate = new Date(today);
        endDate.setMonth(endDate.getMonth() + 1);
      } else if (
        this.reportService.selectedModuleName === 'Renewal Register') {
        startDate = new Date(today);
        startDate.setMonth(startDate.getMonth() - 1);

        endDate = new Date(today);
      }
      else {
        // Start = today - 30 days
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30);

        // End = today
        endDate = new Date(today);
      }

      // Save into service
      this.reportService.selectedDate = {
        startDate: moment(startDate).format('DD/MM/YYYY'),
        endDate: moment(endDate).format('DD/MM/YYYY'),
      };
    }

    //  Patch date into form
    if (!this.reportForm) {
      this.initializeComponent();
    } else {
      console.log("✅ Form already initialized");
    }
    this.reportForm.patchValue({
      selectedDate: {
        startDate: this.reportService.selectedDate.startDate,
        endDate: this.reportService.selectedDate.endDate,
      },
    });
    if (this.reportService.selectedModuleName === 'Stock Inward Register' || this.reportService.selectedModuleName === 'Stock Inward Register (Detailed)') {
      this.initializeComponent();
      await this.getTableData();
    }

    console.log(" Auto-loaded date range:", this.reportForm.value.selectedDate);

    //  Now fetch data automatically
    //==
    // this.reportService.externalActiveFilters =
    //   this.reportService.externalActiveFilters.filter(
    //     (f: any) => f.column !== 'Fuel Station'
    //   );//==
    // await this.getTableData();

    //  Apply external filters if any
    if (this.reportService.externalActiveFilters && this.reportService.externalActiveFilters.length > 0) {
      this.reportService.externalActiveFilters.forEach((filter: any) => {
        const { column, values } = filter;
        let value = values[0];

        if (column === 'Payment Mode' && values) {
          this.selectedPaymentMode = this.reportService.getPaymentMode(value);
        } else if (column === 'fuel Station' && values) {
          const vendorName = this.reportService.fuelStationList.find(
            (res: any) => res.id === value
          )?.vendorName ?? '';
          this.selectedFuelStation = vendorName;
        }
      });
    }

  }
  async prepareReportData() {
    console.log("🔥 BUTTON CLICKED - prepareReportData");
    await this.getTableData();
  }
  goBack() {
    this.location.back()
  }

  applyOwnershipFilter() {
    let data = [...this.originalData];

    if (
      this.reportService.selectedModuleName === 'Vehicle Document' ||
      this.reportService.selectedModuleName === 'Upcoming Document Expiry' ||
      this.reportService.selectedModuleName === 'Missing / Expired Document'
    ) {
      data = this.reportService.getDocumentOwnershipFilteredData(
        this.originalData,
        this.ownershipFilter
      );
    }
    console.log('DATA!', this.dataSource.data);
    this.dataSource.data = data;
  }

  async getAccessRoles() {
    try {
      const data: any =
        await this.rolesBasedAuthService.getRolesBasedAuthorization(
          this.authService.userSubject.getValue()?.uid as string,
          'Report',
          this.reportService?.selectedModuleName //Page Name
        );


      const flattenedArray = data.reduce((result: any, currentObject: any) => {
        return { ...result, ...currentObject };
      }, {});

      this.accessRoles = flattenedArray;
    } catch (error) {
      //console.log('Error while fetching data:', error);
    }
  }
  async toggleFavourite() {
    const userId = this.reportService.loggedingUserId;
    const report = this.reportService.currentReport;

    if (!report || !report.id) {
      this.toasterService.error('Report not loaded');
      return;
    }

    // 🔐 GUARDED FIELDS (NEVER LOST AGAIN)
    report.reportModuleName ??= report.selectedModuleName;
    report.isCommonView ??= true;
    report.type ??= 'system';

    report.specificLoggedingUser = report.specificLoggedingUser || [];

    const index = report.specificLoggedingUser.indexOf(userId);
    if (index > -1) {
      report.specificLoggedingUser.splice(index, 1);
      report.markAsFav = false;
    } else {
      report.specificLoggedingUser.push(userId);
      report.markAsFav = true;
    }

    // update backend
    const success = await this.reportService['updateReport'](
      report.id,
      report,
      'favorite'
    );

    if (success) {

      // update local UI
      this.markAsFav = report.markAsFav;
      this.reportService.markAsFav = report.markAsFav;

      // 🔥 HARD REFRESH LIST DATA FROM SERVICE
      const data = await this.reportService.getTableDataForAllReports();

      this.reportService.data = data.map((r: any) => ({
        ...r,
        markAsFav: r.specificLoggedingUser?.includes(
          this.reportService.loggedingUserId
        ) ?? false
      }));

      await this.reportService.triggerOnInit();
    }

  }

  ngOnDestroy() {
    if (this.triggerSubscription) {
      this.triggerSubscription.unsubscribe();
    }
    this.backendService.hideHeader = true;
  }

  // async getAccessRoles() {
  //   try {
  //     const data: any =
  //       await this.rolesBasedAuthService.getRolesBasedAuthorization(
  //         this.authService.userSubject.getValue()?.uid as string,
  //         'Report',
  //         this.reportService?.selectedModuleName //Page Name
  //       );


  //     const flattenedArray = data.reduce((result: any, currentObject: any) => {
  //       return { ...result, ...currentObject };
  //     }, {});

  //     this.accessRoles = flattenedArray;
  //   } catch (error) {
  //     //console.log('Error while fetching data:', error);
  //   }
  // }

  initializeComponent() {


    const today = new Date();
    let startDate: Date;
    let endDate: Date;

    const isUpcoming =
      this.reportService.showUpComingDate === true;

    if (isUpcoming) {
      // start = today
      // end = today + 30
      startDate = new Date(today);

      endDate = new Date(today);
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (
      this.reportService.selectedModuleName === 'Renewal Register') {
      startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - 1);

      endDate = new Date(today);
    } else {
      // start = today - 30
      // end = today
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      endDate = new Date();
    }

    // Save dates for component use
    this.startDate = new Date(startDate);
    this.endDate = new Date(endDate);


    this.reportForm = this.fb.group({
      selectedDate: [
        {
          startDate: moment(startDate).format('DD/MM/YYYY'),
          endDate: moment(endDate).format('DD/MM/YYYY'),
        },
      ],
      markAsFav: [this.reportService.markAsFav],
    });

    if (
      this.reportService?.reportType !== 'system' &&
      this.reportService.selectedDate?.startDate &&
      this.reportService.selectedDate?.endDate
    ) {
      this.reportForm.patchValue({
        selectedDate: {
          startDate: this.reportService.selectedDate.startDate,
          endDate: this.reportService.selectedDate.endDate,
        },
      });

      this.startDate = moment(this.reportService.selectedDate.startDate);
      this.endDate = moment(this.reportService.selectedDate.endDate);
    }

    // Mark as favorite
    this.markAsFav = this.reportService.markAsFav;

    const columns = this.reportService.moduleList.find(
      (res: any) => res.name == this.reportService.selectedModuleName
    );
    if (columns) {
      const defaultColumns = columns.selectedColumns || [];
      const savedColumns = this.reportService.selectedColumns || [];

      // this.reportService.selectedColumns = [
      //   ...new Set([...savedColumns, ...defaultColumns])
      // ];
      this.reportService.selectedColumns = defaultColumns;
      this.reportService.allColumnData = columns.allColumns;
      this.columnConfigs = this.reportService.selectedColumns.map((col: any) =>
        columns.allColumns.find((c: any) => c.columnDef === col)
      );
      this.displayedColumns = this.reportService.selectedColumns;
      this.getGroupByColumnsList(columns?.allColumns);
    }

    if (this.userSub) this.userSub.unsubscribe();

    this.userSub = this.reportService
      .getAllDocument('users')
      .subscribe((data: any) => {
        setTimeout(() => {
          this.userList = data;
        }, 100);
      });
  }


  // console.log('ngAfterViewInit called');
  // this.dataSource.sort = this.empTbSortWithObject;
  // this.dataSource.sortingDataAccessor = (
  //   item,
  //   property
  // ) => {
  //   console.log("called", item, property);
  //   switch (property) {
  //     case 'Expiry Date':
  //       // return new Date(item.FillUpDate);
  //       return this.parseDateFromString(item?.lastRenewed);
  //     default:
  //       return item[property];
  //   }
  // };

  // this.empTbSortWithObject.disableClear = true;
  // this.dataSource.sortingDataAccessor = (row:any, columnName: string): string => {
  //   console.log("called sortingDataAccessor", row, columnName);
  //   console.log(row, columnName);
  //   if (columnName == "project.name") return row.project.name;
  //   var columnValue = row[columnName as keyof any] as string;
  //   return columnValue;
  // }
  ngAfterViewInit() {
    setTimeout(() => {
      console.log("FORCE CALL from ngAfterViewInit");
    }, 500); // delay increased
  }

  parseDateFromString(date: string | Date): number {
    if (!date) return 0;
    if (date instanceof Date) return date.getTime();
    const [day, month, year] = date.split('/').map(Number);
    return new Date(year, month - 1, day).getTime();
  }

  // getCellValue(column: any, element: any) {
  //   const value = column?.cell ? column.cell(element) : '';
  //   return (value == undefined || value == null || value == 'undefined' || value == 'null' || value == '') ? '' : value; // Return '--' if value is undefined or null
  // }


  // preloadCellValues(){
  //   const allRows = this.dataSource.data;
  //   allRows.forEach(row => {
  //     this.columnConfigs.forEach((column :any)=> {
  //       this.getCellValue(column, row);  // This will preload all the values
  //     });
  //   });
  // }



  // getCellValue(column: any, element: any) {
  //   if (this.reportService.allColumnData.includes(column.columnDef) ) {
  //     const value = column?.cell ? column.cell(element) : '';
  //     const actualValue =
  //       value === undefined ||
  //       value === null ||
  //       value === 'undefined' ||
  //       value === 'null' ||
  //       value === ''
  //         ? ''
  //         : value;
  //     const index = this.dataSource.data.findIndex(item => item === element);
  //     if (index !== -1) {
  //       this.dataSource.data[index][column.columnDef] = actualValue;
  //     } 

  //     return actualValue;
  //   }
  //   const value = column?.cell ? column.cell(element) : '';
  //   return value === undefined ||
  //     value === null ||
  //     value === 'undefined' ||
  //     value === 'null' ||
  //     value === ''
  //     ? ''
  //     : value;
  // }

  filterModule(value: any) {
    this.reportService.selectModule = value;
    const i = this.reportService.moduleList.findIndex(
      (res: any) => res.collectionName == value
    );
    this.reportService.selectedColumns =
      this.reportService.moduleList[i].selectedColumns;
    this.reportService.selectedModuleName =
      this.reportService.moduleList[i].name;
    this.reportService.allColumnData =
      this.reportService.moduleList[i].allColumns;
    this.columnConfigs = this.reportService.allColumnData.filter((res: any) =>
      this.reportService.selectedColumns.includes(res.columnDef)
    );

    this.columnConfigs = this.reportService.selectedColumns.map((col: any) =>
      this.reportService.allColumnData.find((c: any) => c.columnDef === col)
    );
    this.getGroupByColumnsList(this.reportService.allColumnData);
    this.displayedColumns = this.reportService.selectedColumns;
    this.getTableData();

  }

  filterColumns(value: any) {
    this.reportService.selectedColumns = value;
    const columns: any = this.reportService.moduleList.find(
      (res: any) => res.collectionName === this.reportService.selectModule && res.name === this.reportService.selectedModuleName
    );
    this.columnConfigs = this.reportService.selectedColumns.map((col: any) =>
      columns.allColumns.find((c: any) => c.columnDef === col)
    );
    this.getGroupByColumnsList(columns?.allColumns);
    //   this.groupbyColumnsList = columns?.allColumns.filter((res: any) =>
    //   this.reportService.selectedColumns.includes(res.columnDef)
    // );
    this.reportService.preloadCellValues(this.dataSource.data);
    this.displayedColumns = this.reportService.selectedColumns;
    if (this.reportService.groupbyColumn) {
      this.filterGroup(this.reportService.groupbyColumn);
    }



  }

  filterGroup(value: any) {
    if (value) {
      console.log("value", value);
      // Ensure the groupByColumn is set
      this.reportService.groupbyColumn = value;

      // Use a copy of selectedColumns to modify the display order
      const arr: any[] = [...this.reportService.selectedColumns];
      console.log("arr", arr);

      // //console.log('groupbyColumn', value, this.reportService.selectedColumns);

      // Find the index of the selected group column
      const i = arr.findIndex((res: any) => res === value);
      console.log("i", i);

      ////console.log('i', i);

      // Swap the group column with the first column if found
      if (i !== -1) {
        [arr[0], arr[i]] = [arr[i], arr[0]];
      }

      // Update displayedColumns
      this.displayedColumns = [...arr];
      console.log("this.displayedColumns", this.displayedColumns);

      // Group data by the selected group column
      this.applyGrouping();
    }
  }

  // applyGrouping() {
  //   const prepareData: { [key: string]: any } = {};
  //   console.log(this.dataSource.data, 'data')
  //   console.log("this.reportService.groupbyColumn", this.reportService.groupbyColumn)
  //   // Group data by the selected group column
  //   this.dataSource.data.forEach((e: any) => {
  //     const groupValue = e[this.reportService.groupbyColumn];
  //     console.log("groupValue", groupValue);
  //     prepareData[groupValue] = prepareData[groupValue] ? [...prepareData[groupValue], e] : [e];
  //   });

  //   console.log('prepareData', prepareData);

  //   const sortedGroupKeys = Object.keys(prepareData).sort();
  //   console.log('sortedGroupKeys', sortedGroupKeys);

  //   // Flatten the grouped data, adding groupLength for the first row in each group and sorting group rows
  //   const groupedData = sortedGroupKeys
  //     .map((groupValue: string) => {
  //       const group = prepareData[groupValue];
  //       return group.map((row: any, i: number) => ({
  //         ...row,
  //         groupLength: i === group.length - 1 ? group.length : -1,  // Show groupLength only for last row of group
  //         isLastInGroup: i === group.length - 1, // Mark last row in each group
  //       }));
  //     })
  //     .flat();

  //   console.log('groupedData', groupedData);

  //   // Update the dataSource with the grouped data
  //   this.dataSource.data = groupedData;
  // }

  // Update applyGrouping() Logicnly to the first item in each group and mark others to leave the first column empty.
  applyGrouping() {
    const prepareData: { [key: string]: any[] } = {};

    // Group the data by selected column
    this.dataSource.data.forEach((e: any) => {
      const groupValue = e[this.reportService.groupbyColumn];
      prepareData[groupValue] = prepareData[groupValue]
        ? [...prepareData[groupValue], e]
        : [e];
    });

    const sortedGroupKeys = Object.keys(prepareData).sort();
    console.log("sortedGroupKeys", sortedGroupKeys)

    // Process grouped data with showGroupName flag
    const groupedData = sortedGroupKeys.flatMap((groupValue: string) => {
      const group = prepareData[groupValue];

      console.log("group", group)

      return group.map((row: any, index: number) => ({
        ...row,
        showGroupName: index === 0, // only first row of the group shows group name
      }));
    });

    console.log("groupedData", groupedData)


    this.dataSource.data = groupedData;
  }




  getGroupByColumnsList(columns: any) {

    // ensure Owner Name is allowed for grouping
    if (!this.reportService.groupByListColumns?.includes('Owner Name')) {
      this.reportService.groupByListColumns.push('Owner Name');
    }

    if (this.reportService?.groupByListColumns && this.reportService?.groupByListColumns.length > 0) {
      this.groupbyColumnsList = columns?.filter((res: any) =>
        this.reportService?.selectedColumns.includes(res?.columnDef)
        && this.reportService?.groupByListColumns.includes(res?.columnDef));
    }
    else {
      this.groupbyColumnsList = columns?.filter((res: any) =>
        this.reportService?.selectedColumns.includes(res?.columnDef)
      );
    }
  }



  //old code
  // filterGroup(value: any) {
  //   if (value) {
  //     const arr: any[] = this.reportService.selectedColumns;
  //     //console.log('groupbyColumn', value, this.reportService.selectedColumns);
  //     this.reportService.groupbyColumn = value;

  //     const i = this.reportService.selectedColumns.findIndex(
  //       (res: any) => res === value
  //     );
  //     //console.log('i', i);
  //     [arr[0], arr[i]] = [arr[i], arr[0]];
  //     //console.log(arr);

  //     // if (this.reportService.groupbyColumn) {
  //     //   if (i !== -1) {
  //     //     this.reportService.selectedColumns.splice(i, 1);
  //     //     //console.log('Removed:', value);
  //     //   }
  //     //   this.reportService.selectedColumns.unshift(value);
  //     // } wroking

  //     this.displayedColumns = this.reportService.selectedColumns;
  //     //console.log('displayColumns', this.reportService.selectedColumns);

  //     const prepareData: { [key: string]: any } = {};
  //     //console.log('prepareData', prepareData);
  //     this.dataSource.data.forEach((e: any) => {
  //       prepareData[e[value]] = prepareData[e[value]]
  //         ? [...prepareData[e[value]], e]
  //         : [e];
  //     });
  //     //console.log('prepareData', prepareData);
  //     const sample = Object.values(prepareData)
  //       .map((e: any) =>
  //         e.map((f: any, i: number) => ({
  //           ...f,
  //           groupLength: i === 0 ? e.length ?? 1 : -1,
  //         }))
  //       )
  //       .flat(Infinity);

  //     //console.log('sample', sample);

  //     this.dataSource.data = sample;
  //     if(this.dataSource.paginator){
  //     this.dataSource.paginator.firstPage();}
  //   }
  // }

  //   filterGroup(value: any) {
  //     //console.log("groupbyColumn",value);
  //     this.reportService.groupbyColumn = value;
  //     const i = this.reportService.selectedColumns.findIndex((res: any) => res == value);
  //     //console.log("i",i);
  //     this.reportService.selectedColumns.splice(i, 1);
  //     //console.log("selectedColumns.splice",this.reportService.selectedColumns.splice(i, 1));
  //     this.reportService.selectedColumns.unshift(value);
  //     this.displayedColumns = this.reportService.selectedColumns;
  //     //console.log("displayColumns",this.reportService.selectedColumns);

  //     value = 'year'
  //     const prepareData: { [key: string]: any } = {};
  //     //console.log("prepareData",prepareData);
  //     // Iterate over each item in the data source
  // this.dataSource.data.forEach((e: any) => {
  //   // Use the value of 'year' (or any specified column name) to group data
  //   const groupKey = e[value]; // Get the value of the specified column from the current item

  //   // If there's already an entry for this groupKey, append the current item to the array
  //   if (prepareData[groupKey]) {
  //     prepareData[groupKey] = [...prepareData[groupKey], e]; // Add item to existing array
  //   } else {
  //     prepareData[groupKey] = [e]; // Create a new array for this groupKey
  //   }
  // });
  //     //console.log("prepareData",prepareData);
  //    // Transform the grouped data into a flat array, while including group length
  // const sample = Object.entries(prepareData)
  // .map(([key, items]: [string, any[]]) => ({
  //   [value]: key, // Use the specified column name as the key in the final output
  //   items, // Include the array of items for this key
  //   groupLength: items.length // Store the length of items array
  // }));
  //       //console.log("sample",sample);

  //     this.dataSource.data = sample;
  //   }

  applySearch() {
    const searchValue = this.searchValue?.trim().toLowerCase();
    // //console.log('searchValue', searchValue);

    if (searchValue !== '') {
      //console.log('this.columnFilteringEnabled', this.columnFilteringEnabled);
      //console.log('this.reportService.activeFilters.length', this.reportService.activeFilters.length);
      // //console.log('this.dataSource.data', this.dataSource.data);
      // //console.log('this.dataSource.filteredData', this.dataSource.filteredData);

      const filteredData =
        this.columnFilteringEnabled &&
          this.reportService.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      // //console.log('filteredData', filteredData);

      const filteredAndSearchedData = filteredData.filter(data =>
        this.columnConfigs.some((column: any) => {
          const value = column.cell ? column.cell(data) : data[column.columnDef];
          if (value) {
            return value.toString().toLowerCase().includes(searchValue);
          }
          return false;
        })
      );

      // //console.log('filteredAndSearchedData', filteredAndSearchedData);

      this.dataSource.data = filteredAndSearchedData;
      //  //console.log(this.dataSource.data.length, 'filtered data');
    } else {

      const filteredData = this.reportService.activeFilters.length > 0
        ? this.dataSource.filteredData
        : this.originalData;
      this.dataSource.data = filteredData;
      //  //console.log(this.dataSource.data.length, 'all data');
      //this.dataSource.data = this.originalData;
    }
  }

  async exportAsExcel(event: any = null) {
    console.log("DATA SOURCE", this.dataSource.data);
    if (!this.dataSource.data?.length) return;

    this.reportService.exportAsExcel(this.dataSource.data);
    // const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
    //   this.table.nativeElement,
    // ); //converts a DOM TABLE element to a worksheet
    // const wb: XLSX.WorkBook = XLSX.utils.book_new();
    // XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    //
    // /* save to file */
    // XLSX.writeFile(wb, `${this.reportForm.get('reportName')?.value}.xlsx`);
    // this.reportService.getTableData(this.exportOption.CSV,
    // this.reportForm.value.selectedDate.startDate,
    //  this.reportForm.value.selectedDate.endDate);


  }

  async exportAsPDF() {
    await this.prepareReportData();

    if (!this.dataSource.data?.length) return;
    this.reportService.exportAsPDF(this.dataSource.data, 'landscape');
    // const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(
    //   this.table.nativeElement,
    // ); //converts a DOM TABLE element to a worksheet
    // const wb: XLSX.WorkBook = XLSX.utils.book_new();
    // XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    // const json = XLSX.utils.sheet_to_json(ws);
    //
    // const docDefinition = {
    //   content: [
    //     { text: 'Custom Report', style: 'header' },
    //     this.reportService._table(json, Object.getOwnPropertyNames(json[0])),
    //   ],
    // };
    //
    // pdfMake.createPdf(docDefinition).download(`${this.reportForm.get('reportName')?.value}` + '.pdf');

    // this.reportService.getTableData(this.exportOption.PDF,
    //   this.reportForm.value.selectedDate.startDate,
    //   this.reportForm.value.selectedDate.endDate,

    //   );


  }

  shedule() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '95vw';
    dialogConfig.height = '70vh';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'ListPage',
    };
    const dialogRef = this.dialog.open(ScheduleReportComponent, dialogConfig);
    dialogRef.afterClosed().subscribe((result: any) => {
      //console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }




  async getTableData(): Promise<void> {
    console.log(" FUNCTION ENTERED getTableData");
    console.log(" REPORT NAME:", this.reportService.selectedModuleName);
    console.log(" DATE RANGE:", this.reportForm?.value?.selectedDate);
    this.dataSource = new MatTableDataSource<any>([]);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    try {
      if (!this.reportForm) {
        console.warn(" Form not ready → initializing");
        this.initializeComponent();
      }

      if (!this.reportForm?.value?.selectedDate) {
        console.warn("selectedDate missing → setting default");
        this.reportForm.patchValue({
          selectedDate: {
            startDate: moment().subtract(30, 'days').format('DD/MM/YYYY'),
            endDate: moment().format('DD/MM/YYYY')
          }
        });
      }

      console.log(" FORCING getTableData execution");

      const startDate = this.reportForm?.value?.selectedDate?.startDate;
      const endDate = this.reportForm?.value?.selectedDate?.endDate;

      console.log(" Calling API with:",
        this.reportService.selectModule,
        this.reportService.selectedModuleName,
        startDate,
        endDate
      );
      console.log(" COLLECTION NAME USED:", this.reportService.selectModule);
      console.log(" MODULE NAME USED:", this.reportService.selectedModuleName);
      const data: any = await firstValueFrom(
        this.reportService.getReportsData(
          this.reportService.selectModule,
          this.reportService.selectedModuleName,
          startDate,
          endDate
        )
      ).catch(() => []);
      console.log(" FINAL DATA:", data);
      console.log(" TOTAL RECORDS FROM BACKEND:", data?.length);
      console.log("DATA LENGTH:", data?.length);
      if (!data || data.length === 0) {
        console.warn(" NO DATA FROM BACKEND → issue is NOT frontend");
      }
      let reportData: any[] = data || [];


      reportData = reportData.sort((a: any, b: any) => {
        return this.getStandardDate(a) - this.getStandardDate(b);
      });


      if (
        this.reportService.selectedModuleName === 'Vehicle Document' ||
        this.reportService.selectedModuleName === 'Upcoming Document Expiry' ||
        this.reportService.selectedModuleName === 'Missing / Expired Document'
      ) {
        this.originalData = [...reportData];
        this.dataSource.data = [...reportData];;
        this.applyOwnershipFilter();
      }


      this.originalData = reportData;
      if (this.reportService.selectedModuleName === 'Missing / Expired Document') {
        this.dataSource.sort = null;
      }
      if (this.reportService.selectedModuleName === 'Upcoming Document Expiry') {
        this.dataSource.data = this.reportService.getUpcomingDocumentExpiryReport(
          this.reportService.selectedModuleName,
          this.reportService.selectModule,
          reportData,
          startDate,
          endDate
        );
      } else {
        console.log(" REPORT DATA BEFORE MAPPING:", reportData);
        this.dataSource.data = (reportData || []).map((item: any) => {

          Object.keys(item).forEach((key) => {
            const value = item[key];
            console.log("ITEM:", item);
            console.log("KEY:", key);
            console.log("VALUE:", value);
            if (Array.isArray(value)) {
              item[key] = value.map((v: any) => {
                if (v && typeof v === 'object') {
                  return v?.itemName || v?.name || v?.vendorName || v?.value || '';
                }
                return v || '';
              }).join(', ');
            }
            else if (value && typeof value === 'object') {
              item[key] =
                value?.itemName ||
                value?.name ||
                value?.vendorName ||
                value?.value ||
                '';
            }

            else {
              item[key] = value || '';
            }
          });

          return item;
        });
      }

      if (reportData.length) {
        try {
          this.reportService.preloadCellValues(reportData);
        } catch (e) {
          console.error(" preloadCellValues crash:", e);

        }
      }

      if (this.reportService.activeFilters.length > 0) {

        this.dataSource.filterPredicate = (data: any, filter: string) => {

          const filters = JSON.parse(filter) as {
            column: string;
            values: string[];
          }[];

          if (this.reportService.selectedFilter === 'or') {
            return filters.some(filterItem =>
              filterItem.values.some(value =>
                data[filterItem.column]
                  ?.toString()
                  .toLowerCase()
                  .includes(value.toLowerCase())
              )
            );
          } else {
            return filters.every(filterItem =>
              filterItem.values.some(value =>
                data[filterItem.column]
                  ?.toString()
                  .toLowerCase()
                  .includes(value.toLowerCase())
              )
            );
          }
        };

        this.dataSource.filter = JSON.stringify(
          this.reportService.activeFilters
        );

        this.dataSource.data = this.dataSource.filteredData;
      }

      if (this.reportService.groupbyColumn) {
        this.filterGroup(this.reportService.groupbyColumn);
      }


      this.dataSource.sortingDataAccessor = (item: any, property: string) => {

        const value = item?.[property];

        if (value === null || value === undefined) return '';

        if (typeof value === 'object') {
          return (
            value?.itemName ||
            value?.name ||
            value?.vendorName ||
            value?.value ||
            ''
          );
        }
        if (value instanceof Timestamp) {
          return value.toDate().getTime();
        }

        if (value instanceof Date) {
          return value.getTime();
        }

        if (!isNaN(Date.parse(value))) {
          return new Date(value).getTime();
        }

        return value;
      };
    } catch (error) {
      console.error('Error loading report data:', error);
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

  applyFilterOnEnter(event: KeyboardEvent, column: string) {
    if (event.key === 'Enter') {
      //console.log('column', column);

      event.preventDefault();
      const value = (event.target as HTMLInputElement).value;
      this.searchValue = value;
      //console.log('searchValue', value);
      if (value && !this.reportService.activeFilters.includes(column)) {
        // console.log(
        //   'inside if',
        //   this.reportService.activeFilters.includes(column)
        // );
        // console.log(
        //   'this.reportService.activeFilters',
        //   this.reportService.activeFilters
        // );
        this.reportService.activeFilters.push({
          column: column,
          values: [value],
        });
        //console.log(
        //   'this.reportService.activeFilters on push',
        //   this.reportService.activeFilters
        // );
      }
      this.applyFilters();
      this.filterGroup(this.reportService?.groupbyColumn);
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
    //console.log('this.filters', this.filters);
    const activeFilters = Object.entries(this.filters).reduce(
      (acc, [column, values]) => {
        if (values.length > 0) {
          acc.push({ column, values });
        }
        return acc;
      },
      [] as { column: string; values: string[] }[]
    );

    //console.log('activeFilters', activeFilters, activeFilters.length);
    //console.log('this.originalData', this.originalData);
    //console.log('this.dataSource.data', this.dataSource.data);

    if (activeFilters.length === 0) {
      this.dataSource.filter = '';
      this.dataSource.data = this.originalData;
      this.applySearch();
      return;
    }

    this.dataSource.filterPredicate = (data: any, filter: string) => {
      //console.log('data', data);
      //console.log('filter', filter);

      const filters = JSON.parse(filter) as {
        column: string;
        values: string[];
      }[];

      //console.log('filters', filters);
      // console.log(
      //   'this.reportService.selectedFilter',
      //   this.reportService.selectedFilter
      // );

      if (this.reportService.selectedFilter == 'or') {
        return filters.some(filterItem => {
          const { column, values } = filterItem;
          return values.some(value =>
            data[column]?.toLowerCase().includes(value.toLowerCase())
          );
        });
      } else {
        //console.log('else part', filters);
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
      }

      // If all filters pass, return true (AND operation)
      return true;
    };
    this.dataSource.filter = JSON.stringify(this.reportService.activeFilters);
    const searchValue = this.searchValue?.trim()?.toLowerCase();
    if (!searchValue || searchValue === '') {
      this.applySearch();
    }
  }

  toggleColumnFiltering() {
    //console.log('click>>>>>>>>>>>>>>>');

    this.columnFilteringEnabled = !this.columnFilteringEnabled;
    // this.resetFilters();
  }

  resetFilters() {
    this.searchValue = '';
    //console.log('this.filters', this.filters);
    // console.log(
    //   'this.reportService.activeFilters',
    //   this.reportService.activeFilters
    // );

    this.filters = {};
    this.reportService.activeFilters = [];
    this.reportService.externalActiveFilters = [];
    this.applyFilters();
    const inputElements = document.getElementsByClassName(
      'filter-input'
    ) as HTMLCollectionOf<HTMLInputElement>;
    //console.log('inputElements', inputElements);
    for (let i = 0; i < inputElements.length; i++) {
      inputElements[i].value = '';
    }
  }

  generateUniqueId(): string {
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 1000);
    return `${timestamp}${randomNum}`;
  }

  saveReport() {
    // if (this.reportForm.get('selectedUser')?.hasError('required')) {
    //   this.toasterService.error('Please select User which you want to share');
    // } else {
    const obj = JSON.parse(JSON.stringify(this.reportForm.value));
    obj.reportName = this.reportService.reportName;
    obj.reportDes = this.reportService.reportDes ?? '';
    obj.selectedCollection = this.reportService.selectModule ?? '';
    obj.selectedColumns = this.reportService.selectedColumns ?? [];
    obj.selectedModuleName = this.reportService.selectedModuleName ?? '';
    obj.groupbyColumn = this.reportService.groupbyColumn ?? '';
    obj.allColumns = this.reportService.allColumnData ?? [];
    obj.type = 'custom';
    obj.userId = this.authService.userSubject.getValue()?.uid;
    obj.defaultColumns = this.reportService.defaultColumns
      ? this.reportService.defaultColumns
      : [];
    obj.activeFilters = this.reportService.activeFilters
      ? this.reportService.activeFilters
      : [];
    obj.selectedFilter = this.reportService.selectedFilter
      ? this.reportService.selectedFilter
      : '';
    obj.frequencyType = this.reportService.frequencyType
      ? this.reportService.frequencyType
      : '';
    obj.frequencyTime = this.reportService.frequencyTime
      ? this.reportService.frequencyTime
      : '';
    obj.frequencyDay = this.reportService.frequencyDay
      ? this.reportService.frequencyDay
      : [];
    obj.frequencyDate = this.reportService.frequencyDate
      ? this.reportService.frequencyDate
      : [];
    obj.scheduleType = this.reportService.scheduleType
      ? this.reportService.scheduleType
      : '';
    obj.scheduleUsers = this.reportService.scheduleUsers
      ? this.reportService.scheduleUsers
      : [];
    obj.reportHeader = this.reportService.reportHeader
      ? this.reportService.reportHeader
      : '';
    obj.reportFooter = this.reportService.reportFooter
      ? this.reportService.reportFooter
      : '';
    obj.showDateFilter = this.reportService.showDateFilter ?? false,
      obj.reportModuleName = this.reportService.reportModuleName ?? '',
      obj.moduleTitle = this.reportService.moduleTitle;
    obj.groupByListColumns = this.reportService.groupByListColumns ?? [];
    obj.path = this.reportService.path ?? '';
    obj.isCommonView = this.reportService.isCommonView ?? true;
    obj.dateFilterField = this.reportService.dateFilterField ?? '';
    obj.templateName = this.reportService.templateName ?? '';
    obj.printReport = this.reportService.printReport ?? true;
    obj.isShowSelectColumns = this.reportService.isShowSelectColumns ?? true;
    obj.externalActiveFilters = this.reportService.externalActiveFilters ?? [];
    obj.showUpComingDate = this.reportService.showUpComingDate ?? false;
    //console.log('obj', obj);

    if (this.reportService.reportType == 'system') {
      // obj.id = this.generateUniqueId();
      obj.id = this.reportService.reportId;
      //console.log(obj);
      //console.log(obj);
      this.reportService['saveCustomReport'](obj)
        .then((success: any) => {
          this.showLoader = false;
          if (success) {
            // this.resetForm();
            // this.dataSource.data = this.originalData;
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    } else {
      obj.id = this.reportService.reportId;
      this.reportService['updateReport'](this.reportService.reportId, obj, 'save')
        .then((success: any) => {
          this.showLoader = false;
          if (success) {
            // this.dataSource.data = this.originalData;
          }
        })
        .catch(() => {
          this.showLoader = false;
        });
    }
    // }
  }

  removeFilter(column: string, value: string) {
    //console.log(
    //   this.reportService.activeFilters.some((res: any) => res.column == column)
    // );
    if (
      this.reportService.activeFilters.some((res: any) => res.column == column)
    ) {
      this.reportService.activeFilters =
        this.reportService.activeFilters.filter(
          (obj: any) => !obj.values.includes(value)
        );
    }
    this.applyFilters();
  }

  changeFilter(event: MatRadioChange) {
    this.reportService.selectedFilter = event?.value;
    this.applyFilters();
  }

  async printReport() {

    this.validationService.showLoader = true;

    setTimeout(() => {

      if (!this.dataSource.data || this.dataSource.data.length === 0) {
        this.validationService.showLoader = false;
        return;
      }

      if (this.reportService.selectedModuleName === 'Renewal Register') {

        let data = [...this.originalData];
        let cloneReportData = JSON.parse(JSON.stringify(data));

        const uniqueTitles = [...new Set(data.map((item: any) => item.docMasterId))];

        const result = uniqueTitles.map(title => {
          const filteredData = cloneReportData.filter(
            (item: any) => item.docMasterId === title
          );

          const totalRenewalCost = filteredData.reduce(
            (sum: any, item: any) => sum + item.renewalCost,
            0
          );

          return {
            docId: title,
            count: filteredData.length,
            totalRenewalCost: totalRenewalCost
          };
        });

        result.forEach((item: any) => {
          let documentName = this.reportService.documentMaster.find(
            (x: any) => x.id === item.docId
          )?.title ?? '';
          item['documentName'] = documentName;
        });

        const docreportData = {
          documentRenewaCount: result,
          documentRenewaData: cloneReportData
        };

        this.reportService.printPdf(
          docreportData,
          this.reportForm?.value?.selectedDate?.startDate,
          this.reportForm?.value?.selectedDate?.endDate
        );

      } else {

        let printData = [...this.dataSource.data];
        if (
          this.reportService.selectedModuleName === 'Vehicle Document' ||
          this.reportService.selectedModuleName === 'Upcoming Document Expiry' ||
          this.reportService.selectedModuleName === 'Missing / Expired Document'
        ) {
          printData = this.reportService.getDocumentOwnershipFilteredData(
            printData,
            this.ownershipFilter);
        }

        this.reportService.printPdf(
          printData,
          this.reportForm?.value?.selectedDate?.startDate,
          this.reportForm?.value?.selectedDate?.endDate
        );

      }


    }, 50);

  }

  datesUpdated(event: any) {
    if (event.startDate == null && event.endDate == null) {
      event.startDate = moment().format('DD/MM/YYYY');
      event.endDate = moment().format('DD/MM/YYYY');
    } else {
      this.reportForm.patchValue({
        selectedDate: {
          startDate: moment(event.startDate).format('DD/MM/YYYY'),
          endDate: moment(event.endDate).format('DD/MM/YYYY'),
        },
      });

    }

    // this.getTableData();
    // const selectedDate = this.reportForm.get('selectedDate')?.value;
    // // const tempData = this.originalData;
    // // //console.log('original', this.originalData);
    // // const filterData = tempData.filter((res: any) => moment(res.startDate).isSameOrAfter(moment(selectedDate.startDate)) && moment(res.EndDate).isSameOrBefore(moment(selectedDate.endDate)));
    // // this.dataSource = this.dataSource.filter((row: any) => moment(row.startDate) >= moment(selectedDate.startDate));
    // const value1 = selectedDate.startDate
    // const value2 = selectedDate.endDate
    // if (value1 && !this.reportService.activeFilters.includes('startDate')) {
    //   this.reportService.activeFilters.push({ column: 'startDate', values: [value1] });
    // }
    // if (value2 && !this.reportService.activeFilters.includes('endDate')) {
    //   this.reportService.activeFilters.push({ column: 'endDate', values: [value2] });
    // }
    // this.applyFilters();
  }

  toggleDateSelector() {
    const datepickerMatElement = document.getElementsByTagName(
      'ngx-daterangepicker-material'
    );
    const changeElement = datepickerMatElement[0].children[0];
    const hasClass = changeElement.classList.contains('hidden');
    if (hasClass) {
      changeElement.classList.add('shown');
      changeElement.classList.remove('hidden');
    } else {
      changeElement.classList.remove('shown');
      changeElement.classList.add('hidden');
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
    dialogRef.afterClosed().subscribe((result: any) => {
      //console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  shareReport() {
    const dialogConfig = new MatDialogConfig();
    dialogConfig.width = '90vw';
    dialogConfig.maxWidth = '95vw';
    dialogConfig.height = '70vh';
    dialogConfig.maxHeight = '70vh';
    dialogConfig.enterAnimationDuration = '200ms';
    dialogConfig.exitAnimationDuration = '100ms';
    dialogConfig.disableClose = true;
    dialogConfig.data = {
      action: 'ListPage',
    };
    const dialogRef = this.dialog.open(ReportShareComponent, dialogConfig);
    dialogRef.afterClosed().subscribe((result: any) => {
      //console.log(`ActivitylogDetail Dialog result: ${result}`);
    });
  }

  async refreshClick() {
    this.prepareReportData();
  }

  fullscreen() {
    this.themeService.toggleHideSidebarTheme();
    this._snackBar.open('Full screen mode toggled');
    setTimeout(() => {
      this._snackBar.dismiss();
    }, 5000);
  }

  restore() {
    this.reportService.activeFilters = [];
    if (this.reportService.selectedModuleName != 'Fuel Register') {
      this.reportService.groupbyColumn = '';
    }
    this.reportService.selectedFilter = '';
    this.reportService.frequencyDate = [];
    this.reportService.frequencyDay = [];
    this.reportService.frequencyTime = '';
    this.reportService.frequencyType = '';
    this.reportService.scheduleType = '';
    this.reportService.reportHeader = '';
    this.reportService.reportFooter = '';
    // this.reportService.markAsFav =false;

    const selectedModuleConfig = this.reportService.moduleList.find(
      (module: ModuleConfig) =>
        module.collectionName === this.reportService.selectModule
    );

    // Check if the module configuration was found and update selectedColumns and defaultColumns
    if (selectedModuleConfig) {
      this.reportService.selectedColumns = selectedModuleConfig.selectedColumns;
      this.reportService.defaultColumns = selectedModuleConfig.selectedColumns;
    } else {
      // Handle case where the module configuration is not found
      this.reportService.selectedColumns = [];
      this.reportService.defaultColumns = [];
    }

    const obj: any = {};
    obj.selectedCollection = this.reportService.selectModule;
    obj.selectedColumns = this.reportService.selectedColumns;
    obj.defaultColumns = this.reportService.defaultColumns;
    obj.selectedModuleName = this.reportService.selectedModuleName;
    obj.groupbyColumn = this.reportService.groupbyColumn;
    obj.allColumns = this.reportService.allColumnData;
    obj.type = this.reportService.reportType;
    obj.userId = this.authService.userSubject.getValue()?.uid;
    obj.selectedUser = this.reportService.selectedUser ?? '';
    obj.activeFilters = this.reportService.activeFilters
      ? this.reportService.activeFilters
      : [];
    obj.selectedFilter = this.reportService.selectedFilter
      ? this.reportService.selectedFilter
      : 'or';
    obj.frequencyType = this.reportService.frequencyType
      ? this.reportService.frequencyType
      : '';
    obj.frequencyTime = this.reportService.frequencyTime
      ? this.reportService.frequencyTime
      : '';
    obj.frequencyDay = this.reportService.frequencyDay
      ? this.reportService.frequencyDay
      : [];
    obj.frequencyDate = this.reportService.frequencyDate
      ? this.reportService.frequencyDate
      : [];
    obj.reportName = this.reportService.reportName
      ? this.reportService.reportName
      : '';
    obj.reportDes = this.reportService.reportDes
      ? this.reportService.reportDes
      : '';
    obj.scheduleType = this.reportService.scheduleType
      ? this.reportService.scheduleType
      : '';
    obj.scheduleUsers = this.reportService.scheduleUsers
      ? this.reportService.scheduleUsers
      : [];
    obj.reportHeader = this.reportService.reportHeader
      ? this.reportService.reportHeader
      : '';
    obj.reportFooter = this.reportService.reportFooter
      ? this.reportService.reportFooter
      : '';
    obj.selectedDate = {
      startDate: this.reportService?.selectedDate?.startDate ?? '',
      endDate: this.reportService?.selectedDate?.endDate ?? '',
    };
    obj.showDateFilter = this.reportService.showDateFilter ?? false,
      obj.reportModuleName = this.reportService.reportModuleName ?? '',
      obj.markAsFav = this.reportService.markAsFav;
    obj.moduleTitle = this.reportService.moduleTitle;
    obj.id = this.reportService.reportId;
    obj.groupByListColumns = this.reportService.groupByListColumns ?? [];
    obj.path = this.reportService.path ?? '';
    obj.isCommonView = this.reportService.isCommonView ?? true;
    obj.dateFilterField = this.reportService.dateFilterField ?? '';
    obj.templateName = this.reportService.templateName ?? '';
    obj.printReport = this.reportService.printReport ?? true;
    obj.isShowSelectColumns = this.reportService.isShowSelectColumns ?? true;
    obj.externalActiveFilters = this.reportService.externalActiveFilters ?? [];
    obj.showUpComingDate = this.reportService.showUpComingDate ?? false;


    this.reportService['updateReport'](this.reportService.reportId, obj, 'restore')
      .then((success: any) => {
        this.showLoader = false;
        if (success) {
          this.initializeComponent();
          // this.getTableData();

        }
      })
      .catch(() => {
        this.showLoader = false;
      });
  }



  // onSortChange(event: Sort) {
  //   console.log("event", event);
  //   console.log("event", event?.direction);
  //   console.log("event.active", event.active);

  //   const data = this.dataSource.data.slice();
  //   if (event?.direction === '') {
  //     // If no direction, return the original data
  //     this.dataSource.data = data;
  //     return;
  //   }

  //   console.log("this.dataSource.data", this.dataSource.data);

  //   this.dataSource.data = data.sort((a, b) => {
  //     const isAsc = event.direction === 'asc';

  //     const columnDef = this.columnDefinitions[event.active];
  //     console.log("columnDef", columnDef)
  //     const valueA = columnDef.cell(a);
  //     const valueB = columnDef.cell(b);

  //     console.log("valueA", valueA, valueA instanceof Date);
  //     console.log("valueB", valueB, valueB instanceof Date);

  //     console.log("event?.active?.toLowerCase().includes('date')", event?.active?.toLowerCase().includes('date'));

  //     if (valueA instanceof Date && valueB instanceof Date) {
  //       return this.compareDates(valueA, valueB, isAsc);
  //     }
  //     else if (event?.active?.toLowerCase().includes('date')) {
  //       if(typeof valueA === 'string' && typeof valueB === 'string') {
  //         const [day, month, year] = valueA.split('/');
  //         const [day1, month1, year1] = valueB.split('/');
  //         const date = new Date(+year, +month - 1, +day);
  //         const date1 = new Date(+year1, +month1 - 1, +day1);
  //         console.log("date", date, date1);

  //         return this.compareDates(date, date1, isAsc);
  //       }
  //     }
  //     else if (typeof valueA === 'string' && typeof valueB === 'string') {
  //       return this.compare(valueA, valueB, isAsc);
  //     }
  //     else if (typeof valueA === 'number' && typeof valueB === 'number') {
  //       return this.compare(valueA, valueB, isAsc);
  //     }
  //     return 0;
  //   });

  //   // this.dataSource.data = data.sort((a, b) => {
  //   //   const isAsc = event.direction === 'asc';

  //   // console.log("columnConfigs", this.columnConfigs)
  //   // let columnData = this.columnConfigs?.find((x: any) => {
  //   //   return x.columnDef == event?.active
  //   // })
  //   // console.log("columnData", columnData)

  //   // // const columnDef = this.columnDefinitions[event.active];
  //   // const columnDef = columnData?.[event.active];
  //   // console.log("columnDef", columnDef)
  //   // const valueA = columnDef.cell(a);
  //   // const valueB = columnDef.cell(b);

  //   // console.log("valueA", valueA, valueA instanceof Date);
  //   // console.log("valueB", valueB, valueB instanceof Date);
  //   // console.log("event?.active?.toLowerCase().includes('date')", event?.active?.toLowerCase().includes('date'));
  //   // if (event?.active?.toLowerCase().includes('date')) {
  //   //   if (event.direction == 'asc') {
  //   //     this.dataSource.data = data.sort((a: any, b: any) => {
  //   //       const dateA = new Date(this.parseDateString(a[event?.active]));
  //   //       const dateB = new Date(this.parseDateString(b[event?.active]));
  //   //       console.log("dateA", dateA, typeof dateA);
  //   //       console.log("dateB", dateB, typeof dateB);
  //   //       return dateA.getTime() - dateB.getTime(); // ascending
  //   //     });
  //   //   }
  //   //   else {
  //   //      this.dataSource.data = data.sort((a:any, b:any) => {
  //   //       const dateA = this.parseDateString(a[event?.active]);
  //   //       const dateB = this.parseDateString(b[event?.active]);
  //   //       console.log("dateA",dateA);
  //   //       console.log("dateB",dateB);
  //   //       // return dateB - dateA; // descending
  //   //     });
  //   //   }
  //   // }
  //   // if (valueA instanceof Date && valueB instanceof Date) {
  //   // } else if (typeof valueA === 'string' && typeof valueB === 'string') {
  //   //   return this.compare(valueA, valueB, isAsc);
  //   // } else if (typeof valueA === 'number' && typeof valueB === 'number') {
  //   //   return this.compare(valueA, valueB, isAsc);
  //   // }
  //   // return 0;
  //   // });
  // }

  onSortChange(event: Sort) {
    console.log("Sort event:", event);
    const dataCopy = [...this.dataSource.data]; // clone original data
    const isAsc = event.direction === 'asc';
    const activeColumn = this.columnDefinitions?.[event.active];

    const sortedData = dataCopy.sort((a: any, b: any) => {

      const valueA = activeColumn?.cell ? activeColumn.cell(a) : a?.[event.active];
      const valueB = activeColumn?.cell ? activeColumn.cell(b) : b?.[event.active];
      // 🔥 HANDLE OBJECT (ID ISSUE FIX)
      const finalA = typeof valueA === 'object'
        ? valueA?.itemName || valueA?.name || ''
        : valueA;

      const finalB = typeof valueB === 'object'
        ? valueB?.itemName || valueB?.name || ''
        : valueB;
      if (event.active.toLowerCase().includes('date') || event.active.toLowerCase().includes('from period') || event.active.toLowerCase().includes('to period')) {
        console.log("inside the condition of includes", typeof valueA, typeof valueB);
        let dateA: Date;
        let dateB: Date;
        // Convert valueA
        if (typeof valueA === 'string') {
          dateA = this.parseDate(valueA);
        } else if (typeof valueA === 'number') {
          dateA = new Date(valueA);
        } else if (valueA instanceof Date) {
          dateA = valueA;
        } else {
          dateA = new Date(0); // fallback
        }
        // Convert valueB
        if (typeof valueB === 'string') {
          dateB = this.parseDate(valueB);
        } else if (typeof valueB === 'number') {
          dateB = new Date(valueB);
        } else if (valueB instanceof Date) {
          dateB = valueB;
        } else {
          dateB = new Date(0); // fallback
        }
        return this.compareDates(dateA, dateB, isAsc);
      }
      console.log("inside the condition of includes", typeof valueA, typeof valueB);
      return 0;
    });
    // setTimeout(() => {
    // }, timeout);
    this.dataSource.data = sortedData;
    this.dataSource._updateChangeSubscription();
    console.log("dataSource", this.dataSource.data)
    // Refresh the table
  }
  parseDate(dateStr: string): Date {

    if (!dateStr) return new Date(0);

    const [datePart, timePart, meridian] = dateStr.split(' ');

    const [day, month, year] = datePart.split('/').map(Number);

    let hours = 0;
    let minutes = 0;

    if (timePart) {
      [hours, minutes] = timePart.split(':').map(Number);

      if (meridian?.toLowerCase() === 'pm' && hours !== 12) {
        hours += 12;
      }

      if (meridian?.toLowerCase() === 'am' && hours === 12) {
        hours = 0;
      }
    }

    return new Date(year, month - 1, day, hours, minutes);
  }


  compare(
    a: number | string | Date,
    b: number | string | Date,
    isAsc: boolean
  ) {
    if (a instanceof Date && b instanceof Date) {
      return this.compareDates(a, b, isAsc);
    }
    return (a < b ? -1 : 1) * (isAsc ? 1 : -1);
  }

  // compareDates(a: Date, b: Date, isAsc: boolean) {
  //   return (a.getTime() - b.getTime()) * (isAsc ? 1 : -1);
  // }

  compareDates(a: Date, b: Date, isAsc: boolean) {
    // a.setHours(0, 0, 0, 0); // remove time component
    // b.setHours(0, 0, 0, 0);
    // if (isAsc) {

    //   return (a.getTime() - b.getTime());
    // }
    // else {
    //   return (b.getTime() - a.getTime());
    // }
    return (a.getTime() - b.getTime()) * (isAsc ? 1 : -1);
  }

  compareGeneric(a: any, b: any, isAsc: boolean): number {
    return (a < b ? -1 : a > b ? 1 : 0) * (isAsc ? 1 : -1);
  }



  onOptionSelected(event: any, control: string): void {
    let value = event;
    if (value.toLowerCase === 'all' || value === "") {
      value = 'All'

    }
    let filterColumn = "";
    let tempValue = "";
    // Handle different control cases
    if (control === "Payment Mode" && value) {
      filterColumn = "Payment Mode";

      if (value === 'Credit Card') {
        tempValue = 'credit';
      }
      else if (value === 'Net Banking') {
        tempValue = 'netBanking';
      }
      else {
        tempValue = value.toLowerCase();
      }

      if (event === "") {
        this.selectedPaymentMode = "";
      }
      else {

        this.selectedPaymentMode = value;
      }

    } else if (control === "Fuel Staion" && value) {
      filterColumn = "Fuel Station";
      tempValue = value;
      const vendorName = this.reportService.fuelStationList.find((res: any) => res.id === tempValue)?.vendorName ?? '';
      this.selectedFuelStation = vendorName

    }

    // If value is "All" or empty, remove the existing filter and exit
    if (value.toLowerCase() === "all" || value === "") {

      const filterIndex = this.reportService.externalActiveFilters?.findIndex(filter => filter.column === filterColumn);
      if (filterIndex !== -1) {
        this.reportService.externalActiveFilters.splice(filterIndex, 1);
      }
      this.getTableData();
      return;
    }
    // Remove existing filter if present
    const filterIndex = this.reportService.externalActiveFilters?.findIndex(filter => filter.column === filterColumn);
    if (filterIndex !== -1) {
      this.reportService.externalActiveFilters.splice(filterIndex, 1);
    }

    // Add new filter
    this.reportService.externalActiveFilters.push({
      column: filterColumn,
      values: [tempValue],
    });

    // Refresh the table data
    this.getTableData();
  }
  selectAllText(control: string) {
    if (control === 'autoInput1') this.autoInput1.nativeElement.select();
    if (control === 'autoInput2') this.autoInput2.nativeElement.select();
    if (control === 'autoInput3') this.autoInput3.nativeElement.select();
  }

  onFilterInputChange(control: any) {
    let value = '', controlType = "";
    if (control === 'Fuel Staion') {
      value = this.selectedFuelStation;
      controlType = "Fuel Staion";
    }
    else if (control === 'Payment Mode') {
      value = this.selectedPaymentMode;
      controlType = "Payment Mode";
    }
    this.onOptionSelected(value, controlType);



  }

  // findFuelStation(value: string | null) {

  //   if (value && (value.toLowerCase() != 'all')) {
  //     this.tempFuelStationList = this.reportService.fuelStationList.filter((option: any) => option.vendorName.toLowerCase().includes(value.toLowerCase()));
  //   } else {
  //     this.tempFuelStationList = this.reportService.fuelStationList;
  //   }
  // }
  findFuelStation(value: string | null) {
    if (!value || value.toLowerCase() === 'all') {
      // 🔑 reset list but DO NOT touch "All"
      this.tempFuelStationList = [...this.reportService.fuelStationList];
      return;
    }

    this.tempFuelStationList =
      this.reportService.fuelStationList.filter((option: any) =>
        option.vendorName.toLowerCase().includes(value.toLowerCase())
      );
  }



  // onEndDateChange(event: any, type: any) {
  //   if (event.value !== null) {
  //     this.endDate = moment(event.value).toDate();
  //     //console.log(this.endDate)
  //     if (type === 'endDate') {
  //       this.reportForm.patchValue({
  //         selectedDate: {
  //           startDate: moment(this.startDate).format('DD/MM/YYYY'),
  //           endDate: moment(event.value).format('DD/MM/YYYY'),

  //         },
  //       });
  //       ////console.log('enddate',this.reportForm.value.selectedDate)
  //       this.getTableData();
  //     }
  //   }
  // }
  onEndDateChange(event: any, type: any) {
    if (event.value !== null) {
      this.endDate = moment(event.value).toDate();

      if (type === 'endDate' && this.startDate) {
        this.reportForm.patchValue({
          selectedDate: {
            startDate: this.startDate,  // ✅ use Date object
            endDate: this.endDate       // ✅ use Date object
          }
        });

        this.getTableData(); // ✅ fetch full date range now
      }
    }
  }

  onStartDateChange(event: any, type: any) {
    if (event.value !== null) {
      this.startDate = moment(event.value).toDate();
      // //console.log(this.startDate,this.endDate)
      if (type === 'startDate') {
        this.reportForm.patchValue({
          selectedDate: {

            startDate: moment(event.value).format('DD/MM/YYYY'),
            endDate: moment(this.endDate).format('DD/MM/YYYY')
          },
        });
        ////console.log('startdate',this.reportForm.value.selectedDate)
        this.getTableData();
      }
    }



  }



  onLocationFilter() {
    console.log("locationName", this?.locationName);
    const search = this.locationName?.toLowerCase() || '';
    if (search) {
      this.filteredLocationData = this.reportService.locationData.filter((item: any) =>
        item.locationName?.toLowerCase().includes(search)
      );
    } else {
      this.filteredLocationData = [...this.reportService.locationData];
    }


  }


  onLocationChange(event: any) {
    const tempValue = event.option.value;
    console.log("tempValue", tempValue);
    if (tempValue == 'All') {
      this.locationName = tempValue;
      this.generateReportById(tempValue);
      return;
    }
    let filterData = this.reportService.locationData?.find((item: any) => item.id == tempValue);
    this.locationName = filterData.locationName;
    console.log("filterData", filterData);
    this.generateReportById(tempValue);
  }


  generateReportById(warehouseId: any) {
    console.log("generateReportById", this.dataSource.data);
    if (this.locationName == 'All') {
      this.dataSource.data = [...this.originalData];
    }
    else {
      this.dataSource.data = this.originalData.filter((item: any) => item.warehouse == warehouseId);
    }

    // this.reportService.activeFilters.push({
    //   column: 'warehouse',
    //   values: [this.locationName],
    // });

    this.reportService.externalActiveFilters.push({
      column: 'warehouse',
      values: [this.locationName],
    });
    // this.getTableData()
    console.log("finalData", this.dataSource.data);

  }



}
