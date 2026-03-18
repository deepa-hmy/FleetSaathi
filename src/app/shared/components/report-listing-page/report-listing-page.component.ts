import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { firstValueFrom, Observable, Subject, Subscription, takeUntil } from 'rxjs';
import { BackendService } from '../../services/backend.service';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import { NavigationEnd, Router } from '@angular/router';
import { elements } from 'chart.js';
import * as XLSX from 'xlsx';
import {
  ColumnDefinitions,
  ExportOption,
  ReportsService,
} from '../../../modules/report/report.service';
import * as moment from 'moment';
import { RolesBasedAuthService } from '../roles-based-auth/roles-based-auth.service';
import { AuthService } from '../../services/auth.service';
import { ReportNewService } from 'src/app/modules/report/report-new.service';
import { formatDate } from '@angular/common';
import { DocumentReportService } from '../../services/document-report.service';
import { MaintenanceReportService } from '../../services/maintenance-report.service';
import { TripReportsService } from '../../services/trip-reports.service';
import { ValidationService } from '../../services/validation.service';
import { ReportService } from '../../services/report.service';
import { DomSanitizer } from '@angular/platform-browser';
import { ToasterService } from '../../services/toaster.service';

@Component({
  selector: 'app-report-listing-page',
  templateUrl: './report-listing-page.component.html',
  styleUrls: ['./report-listing-page.component.scss'],
})
export class ReportListingPageComponent implements OnChanges, AfterViewInit, OnInit {
  @Input() tableData: any;
  showLoader = false;
  destroy$: Subject<boolean> = new Subject<boolean>();
  searchValue: any = '';
  activeFilters: { column: string; values: string[] }[] = [];
  dataSource = new MatTableDataSource<any>();
  columnDefinitions: ColumnDefinitions;
  currentDate = new Date();
  endDate: any = this.currentDate;
  // startDate: any = new Date(new Date().getFullYear(), new Date().getMonth() - 4, new Date().getDate());
  startDate: any = new Date(
    this.currentDate.getTime() - 30 * 24 * 60 * 60 * 1000
  );


  columnConfigs: any = [
    {
      columnDef: 'favorite',
      header: 'Favorite',
      cell: (element: any) =>
        // `${
        //   element.markAsFav.includes(
        //     this.authService.userSubject.getValue()?.uid
        //   )??false
        // }`,
        element.markAsFav ? 'Yes' : 'No',
      sortable: true,
      filterable: true,
      width: '70px',
      custom: true,
    },
    {
      columnDef: 'reportName',
      header: 'Report Title',
      cell: (element: any) => `${element.reportName ?? ''}`,
      sortable: true,
      filterable: true,
      width: '130px',
    },
    {
      columnDef: 'reportDescription',
      header: 'Report Description',
      cell: (element: any) => `${element.reportDes ?? ''}`,
      sortable: true,
      filterable: true,
      width: '160px',
    },
    {
      columnDef: 'moduleName',
      header: 'Module',
      cell: (element: any) =>
        `${element.moduleTitle || (element.reportName === 'Upcoming Service Due Report' ? 'Maintenance' : '')}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    {
      columnDef: 'reportType',
      header: 'Type',
      cell: (element: any) => `${element.type ?? ''}`,
      sortable: true,
      filterable: true,
      width: '100px',
    },
    // {
    //   columnDef: 'lastSchedule',
    //   header: 'Last Run',
    //   cell: (element: any) => this.getLastSchedule(element),
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
    // {
    //   columnDef: 'nextSchedule',
    //   header: 'Next Run',
    //   cell: (element: any) => this.getNextSchedule(element),
    //   sortable: true,
    //   filterable: true,
    //   width: '100px',
    // },
  ];
  columnFilteringEnabled = false;
  displayedColumns: any[] = [
    'favorite',
    'reportName',
    'reportDescription',
    'moduleName',
    'reportType',
    // 'lastSchedule',
    // 'nextSchedule',
    'action',
  ];
  exportOption = ExportOption;

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('dataTable', { read: ElementRef }) table: ElementRef;
  dataSub: Subscription;
  originalData: any[] = [];
  accessRoles: any;


  constructor(
    private route: Router,
    public reportService: ReportsService,
    public loaderService: ValidationService,
    private rolesBasedAuthService: RolesBasedAuthService,
    public authService: AuthService,
    public reportNewService: ReportNewService,
    private documentReportService: DocumentReportService,
    private maintenanceReport: MaintenanceReportService,
    private tripReportService: TripReportsService,
    private sharedReportService: ReportService,
    private sanitizer: DomSanitizer,
    public cdRef: ChangeDetectorRef,
    public toasterServices: ToasterService,
    public backendService: BackendService,


  ) {
  }
  ngOnInit(): void {
    // 🔴 FORCE RESET – DO NOT REMOVE
    this.activeFilters = [];
    this.columnFilteringEnabled = false;
    this.searchValue = '';

    if (this.dataSource) {
      this.dataSource.filter = '';
    }
    console.log("this.reportService.loggedingUserId", this.reportService.loggedingUserId);
    this.reportService.getVehiclesDetails();
    this.reportService.getEmployeeDetails();
    // this.reportService.getCompanyDetails();
    this.reportService.Initialize();
    this.reportService.getServiceProviderParts();
    this.reportService.getServiceProviderLocation();
    this.reportService.getStocksPartMakeModel();
    this.reportService.getAvailableStockData();
    this.reportService.getStockInwardData();
    if (this.reportService.selectedModuleName === 'Document Expiration Analysis' ||
      this.reportService.selectedModuleName === 'Renewal Cost Analysis' ||
      this.reportService.selectedModuleName === 'Renewal Frequency Analysis') {
      this.documentReportService.Initialize();
      console.log(this.documentReportService.documentRenewalData)
    }
    if (this.reportService.selectedModuleName === 'Maintenance Cost Report'
      || this.reportService.selectedModuleName === 'Maintenance Summary Report') {

      this.maintenanceReport.initialize();

    }
    if (this.reportService.selectedModuleName === 'Trip Cost Analysis Report') {

      this.tripReportService.initialize();

    }
    this.reportService.getServiceProviderData();
    // console.log('startDate',this.startDate );
    // console.log('endDate',this.endDate );
    // 🔥 FORCE LIST PAGE TO RELOAD ALL REPORTS (VERY IMPORTANT)
    this.reportService.isCommonView = true;

    this.reportService.getTableDataForAllReports().then((data: any) => {
      const userId = this.reportService.loggedingUserId;
      console.log('ALL REPORTS FROM SERVICE 👉', data);
      this.tableData = data.map((r: any) => ({
        ...r,
        markAsFav: r.specificLoggedingUser?.includes(userId) ?? false
      }));

      // 🔥 clear any leftover favourite-only filtering
      this.activeFilters = [];
      this.columnFilteringEnabled = false;
      this.searchValue = '';
      this.reportService.isCommonView = true;

    });

  }
  ngAfterViewInit() {
    this.getTableData();

    this.dataSource.paginator = this.paginator;
  }

  ngOnChanges(changes: SimpleChanges) {
    // this.getAccessRoles();
    this.getTableData();
  }

  // async getAccessRoles() {
  //   try {
  //     const data: any =
  //       await this.rolesBasedAuthService.getRolesBasedAuthorization(
  //         this.authService.userSubject.getValue()?.uid as string,
  //         'Reports',
  //         this.reportService.sel
  //       );

  //     const flattenedArray = data.reduce((result: any, currentObject: any) => {
  //       return { ...result, ...currentObject };
  //     }, {});

  //     this.accessRoles = flattenedArray;
  //   } catch (error) {
  //     console.log('Error while fetching data:', error);
  //   }
  // }

  getTableData() {
    this.activeFilters = [];
    this.columnFilteringEnabled = false;

    this.dataSource.data = [];
    this.dataSource = new MatTableDataSource<any>([]);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    const userId = this.reportService.loggedingUserId;

    this.dataSource.data = this.tableData.map((r: any) => ({
      ...r,
      markAsFav: r.specificLoggedingUser?.includes(userId) ?? false
    }));

    this.originalData = this.tableData;
    console.log(
      'REPORTS IN TABLE 👉',
      this.dataSource.data.map(r => ({
        name: r.reportName,
        fav: r.markAsFav
      }))
    );
  }

  deleteElement(element: any): void {
    // Implement the logic to delete the element
    console.log('Deleting element:', element);

    this.reportService.deleteCustomReport(element?.id, element?.reportNavigate);

    // Example: Remove the item from the dataSource
    // this.dataSource.data = this.dataSource.data.filter(item => item !== element);
  }

  favoriteReport(type: boolean, element: any) {
    // let fav = element.markAsFav ? element?.markAsFav : [];
    // if (type) {
    //   fav.push(this.authService.userSubject.getValue()?.uid);
    // } else {
    //   fav = fav.filter((res:any)=>res != this.authService.userSubject.getValue()?.uid)
    // }
    const obj: any = {};
    const userId = this.reportService.loggedingUserId;
    element.specificLoggedingUser = element.specificLoggedingUser || [];
    console.log("obj.specificLoggedingUser", element.specificLoggedingUser);
    const index = element.specificLoggedingUser.indexOf(userId);

    if (index > -1) {
      // User already in the list → remove
      element.specificLoggedingUser.splice(index, 1);
    } else {
      // User not in the list → add
      element.specificLoggedingUser.push(userId);
    }

    console.log("Updated specificLoggedingUser:", element.specificLoggedingUser);
    obj.reportName = element.reportName;
    obj.reportDes = element.reportDes ?? '';
    obj.selectedCollection = element.selectedCollection ?? '';
    obj.specificLoggedingUser = element.specificLoggedingUser ?? '';
    obj.selectedColumns = element.selectedColumns ?? '';
    obj.defaultColumns = element.defaultColumns ?? [];
    obj.selectedModuleName = element.selectedModuleName ?? '';
    obj.groupbyColumn = element.groupbyColumn ?? '';
    obj.allColumns = element.allColumns ?? [];
    obj.type = element.type ?? '';
    obj.userId = this.authService.userSubject.getValue()?.uid ?? '';
    obj.activeFilters = element.activeFilters ?? [];
    obj.selectedFilter = element.selectedFilter ?? '';
    obj.frequencyType = element.frequencyType ? element.frequencyType : '';
    obj.frequencyTime = element.frequencyTime ? element.frequencyTime : '';
    obj.frequencyDay = element.frequencyDay ? element.frequencyDay : [];
    obj.frequencyDate = element.frequencyDate ? element.frequencyDate : [];
    obj.reportName = element.reportName ? element.reportName : '';
    obj.reportDes = element.reportDes ? element.reportDes : '';
    obj.scheduleType = element.scheduleType ? element.scheduleType : '';
    obj.selectedUser = element.selectedUser ? element.selectedUser : [];
    obj.scheduleUsers = element.scheduleUsers ? element.scheduleUsers : [];
    obj.moduleTitle = element.moduleTitle ? element.moduleTitle : '';
    obj.reportHeader = element.reportHeader ? element.reportHeader : '';
    obj.reportFooter = element.reportFooter ? element.reportFooter : '';
    obj.selectedDate = [
      {
        startDate: element?.selectedDate?.startDate ?? moment().startOf('month').format('DD/MM/YYYY'),
        endDate: element?.selectedDate?.endDate ?? moment().format('DD/MM/YYYY'),
      }
    ];
    obj.showDateFilter = element.showDateFilter ?? '',
      obj.reportModuleName = element.reportModuleName ?? '',
      obj.groupByListColumns = element.groupByListColumns ?? [];
    obj.isCommonView = element.isCommonView ?? true;
    obj.path = element.path ?? '';
    obj.dateFilterField = this.reportService.dateFilterField ?? '';
    obj.templateName = element.templateName ?? '';
    obj.printReport = element.printReport ?? true;
    obj.isShowSelectColumns = element.isShowSelectColumns ?? true;
    obj.externalActiveFilters = element.externalActiveFilters ?? [];
    obj.showUpComingDate = element.showUpComingDate ?? false;
    // obj.markAsFav = fav ? fav : [];
    // obj.markAsFav = type;
    obj.markAsFav = element.specificLoggedingUser.includes(userId);
    obj.id = element.id;
    console.log(obj);

    this.reportService
      .updateReport(element.id, obj, 'favorite')
      .then(async (success) => {
        if (success) {
          const data = await this.reportService.getTableDataForAllReports();
          const userId = this.reportService.loggedingUserId;

          this.tableData = data.map((r: any) => ({
            ...r,
            markAsFav: r.specificLoggedingUser?.includes(userId) ?? false
          }));

          // 🔥 VERY IMPORTANT
          this.dataSource.data = [...this.tableData];
          this.originalData = [...this.tableData];

          this.dataSource._updateChangeSubscription();
        }
      });

  }

  applySearch() {
    const searchValue = this.searchValue?.trim().toLowerCase();

    if (searchValue !== '') {
      // this.dataSource.data = this.originalData;
      // return;

      const filteredData =
        this.columnFilteringEnabled && this.activeFilters.length > 0
          ? this.dataSource.filteredData
          : this.originalData;

      const filteredAndSearchedData = filteredData.filter(data =>
        Object.values(data).some((value: any) => {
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

  resetFilters() { }

  removeFilter(column: string, value: string) { }

  applyFilterOnEnter($event: KeyboardEvent, columnDef: any) { }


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

  drop(event: any) {
    moveItemInArray(
      this.displayedColumns,
      event.previousIndex,
      event.currentIndex
    );
  }

  reportNavigate(data: any) {
    this.reportService.currentReport = data; this.updateFields(data);
    this.backendService.hideHeader = false;

    if (this.reportService.isCommonView === true) {
      this.route.navigateByUrl('report');
    } else {
      this.route.navigateByUrl(this.reportService.path);
    }
  }


  async exportReport(data: any, exportOption: ExportOption) {

    this.updateFields(data);

    let startDate: any;
    let endDate: any;

    if (this.reportService.reportType === 'system') {
      startDate = formatDate(this.startDate, 'dd/MM/yyyy', "en-US");
      endDate = formatDate(this.endDate, 'dd/MM/yyyy', "en-US");
    } else {
      startDate = data?.selectedDate?.startDate;
      endDate = data?.selectedDate?.endDate;
    }

    if (this.reportService.selectedModuleName === 'Upcoming Document Expiry') {
      startDate = new Date();
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 30);
    }
    /* ===== Maintenance Register Excel Export ===== */

    /* ===== Maintenance Register Excel Export ===== */

    if (this.reportService.selectedModuleName === 'Maintenance Register') {

      const startDateLocal = moment(startDate, "DD/MM/YYYY").format("YYYY-MM-DD");
      const endDateLocal = moment(endDate, "DD/MM/YYYY").format("YYYY-MM-DD");

      const data: any = await this.reportService.getIssueEntryData(startDateLocal, endDateLocal);

      const rows: any[] = [];

      data.forEach((entry: any) => {

        const vehicle = this.reportService.allVehicles?.find(
          (v: any) => v.id === entry.selectedVehicle
        );

        const vehicleNo = vehicle?.numberPlate || "";

        const serviceDate = entry?.refDate?.seconds
          ? moment(entry.refDate.seconds * 1000).format("DD-MM-YYYY")
          : "";

        // ===== CASE 1: No services in entry =====
        if (!entry.serviceList || entry.serviceList.length === 0) {

          rows.push({
            "Ref No": entry.refId || "",
            "Service Date": serviceDate,
            "Odometer Reading": entry.odometerReading || "",
            "Vehicle No": vehicleNo,
            "Service Provider": entry.serviceProviderName || "-",
            "Labour Cost": 0,
            "Parts Cost": 0,
            "Tax": 0,
            "Total": 0
          });

          return;
        }

        // ===== CASE 2: Services exist =====
        entry.serviceList.forEach((service: any) => {

          console.log("ENTRY:", entry);
          console.log("SERVICE:", service);
          console.log("SERVICE selectedObjs:", service?.selectedObjs);

          const obj = service?.selectedObjs?.[0] || {};

          console.log("OBJ:", obj);
          const providerId = service?.serviceProvider;

          let provider = "-";

          if (providerId) {
            const providerObj = this.reportService['allServiceProviders']?.find(
              (p: any) => p.id === providerId
            );

            provider = providerObj?.name || providerObj?.serviceProviderName || "-";
          }

          console.log("PROVIDER FOUND:", provider);
          const parts = Number(obj?.parts || obj?.totalPartRate || 0);
          const labour = Number(obj?.labour || obj?.totalLabourRate || 0);
          const tax = Number(obj?.tax || 0);

          rows.push({
            "Ref No": entry.refId || "",
            "Service Date": serviceDate,
            "Odometer Reading": entry.odometerReading || "",
            "Vehicle No": vehicleNo,
            "Service Provider": provider,
            "Labour Cost": labour,
            "Parts Cost": parts,
            "Tax": tax,
            "Total": parts + labour + tax
          });

        });

      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Register");

      XLSX.writeFile(workbook, "Maintenance_Register_Report.xlsx");

      return;
    }

    /* ===== Maintenance History Excel Export ===== */

    if (this.reportService.selectedModuleName === 'Maintenance History Report') {

      const startDateLocal = moment(startDate, "DD/MM/YYYY").format("YYYY-MM-DD");
      const endDateLocal = moment(endDate, "DD/MM/YYYY").format("YYYY-MM-DD");

      const data: any = await this.reportService.getIssueEntryData(startDateLocal, endDateLocal);

      const rows: any[] = [];

      data.forEach((entry: any) => {

        const vehicle = this.reportService.allVehicles?.find(
          (v: any) => v.id === entry.selectedVehicle
        );

        const vehicleNo = vehicle?.numberPlate || "";

        entry.serviceList?.forEach((service: any) => {

          const obj = service.selectedObjs?.[0] || {};

          rows.push({
            "Ref No": entry.refId || "",
            "Service Date": moment(entry.refDate?.seconds * 1000).format("DD-MM-YYYY"),
            "Vehicle No": vehicleNo,
            "Odometer": entry.odometerReading || "",
            "Service Type": obj.itemType || "",
            "Service Name": obj.desc || "",
            "Parts Cost": obj.parts || obj.totalPartRate || 0,
            "Labour Cost": obj.labour || obj.totalLabourRate || 0,
            "Total Cost":
              Number(obj.parts || obj.totalPartRate || 0) +
              Number(obj.labour || obj.totalLabourRate || 0)
          });

        });

      });

      const worksheet = XLSX.utils.json_to_sheet(rows);

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance History");

      XLSX.writeFile(workbook, "Maintenance_History_Report.xlsx");

      return;
    }
    /* ===== Maintenance Cost Excel Export ===== */

    if (this.reportService.selectedModuleName === 'Maintenance Cost Report') {

      await this.maintenanceReport.initialize();

      const currentDate = new Date();

      const endDateLocal = currentDate.toISOString().split('T')[0];

      const startDateFormat = new Date(
        currentDate.getTime() - 30 * 24 * 60 * 60 * 1000
      );

      const startDateLocal = startDateFormat.toISOString().split('T')[0];

      const reportData =
        await this.maintenanceReport.getMaintenaceCostReport(
          startDateLocal,
          endDateLocal
        );

      const summary = reportData?.summary || {};
      const breakdownCategory = reportData?.breakdownCategory || [];
      const breakdownVehicle = reportData?.breakdownVehicle || [];
      const breakdownServiceFault = reportData?.breakdownServiceFault || [];

      /* ===== TABLE 1 SUMMARY ===== */

      const summaryRows = [{
        "Total Vehicles": summary.totalUniqueVehicless,
        "Total Services": summary.totalServicesCount,
        "Total Labour Cost": summary.totalLabourCost,
        "Total Parts Cost": summary.totalPartCost,
        "Total Cost": summary.totalCost
      }];

      /* ===== TABLE 2 CATEGORY ===== */

      const categoryRows = breakdownCategory.map((x: any) => ({
        "Category": x.category,
        "Parts Cost": x.totalPartCost,
        "Labour Cost": x.totalLabourCost,
        "Total Cost": x.total,
        "Percentage": x.percentage
      }));

      /* ===== TABLE 3 VEHICLE ===== */

      const vehicleRows = breakdownVehicle.map((x: any) => ({
        "Vehicle": x.numberPlate,
        "Total Cost": x.total,
        "Most Frequent Service": x.mostFrequentServices,
        "Costliest Service": x.costliestService,
        "Percentage": x.percentage
      }));

      /* ===== TABLE 4 SERVICE / FAULT ===== */

      const serviceFaultRows = breakdownServiceFault.map((x: any) => ({
        "Category": x.category,
        "Type": x.typeName,
        "Service Count": x.serviceCount,
        "Service Total": x.serviceTotal,
        "Fault Count": x.faultCount,
        "Fault Total": x.faultTotal,
        "Service %": x.serviceAvg,
        "Fault %": x.faultAvg
      }));

      const worksheet = XLSX.utils.json_to_sheet([]);

      XLSX.utils.sheet_add_aoa(worksheet, [["Maintenance Cost Summary"]], { origin: "A1" });

      XLSX.utils.sheet_add_json(worksheet, summaryRows, {
        origin: "A3",
        skipHeader: false
      });

      XLSX.utils.sheet_add_aoa(worksheet, [["Breakdown by Category"]], {
        origin: "A7"
      });

      XLSX.utils.sheet_add_json(worksheet, categoryRows, {
        origin: "A9",
        skipHeader: false
      });

      XLSX.utils.sheet_add_aoa(worksheet, [["Breakdown by Vehicle"]], {
        origin: "A" + (categoryRows.length + 12)
      });

      XLSX.utils.sheet_add_json(worksheet, vehicleRows, {
        origin: "A" + (categoryRows.length + 14),
        skipHeader: false
      });

      XLSX.utils.sheet_add_aoa(worksheet, [["Service / Fault Breakdown"]], {
        origin: "A" + (categoryRows.length + vehicleRows.length + 18)
      });

      XLSX.utils.sheet_add_json(worksheet, serviceFaultRows, {
        origin: "A" + (categoryRows.length + vehicleRows.length + 20),
        skipHeader: false
      });

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Cost");

      XLSX.writeFile(workbook, "Maintenance_Cost_Report.xlsx");

      return;
    }
    /* ===== Maintenance Summary Excel Export ===== */

    if (this.reportService.selectedModuleName === 'Maintenance Summary Report') {

      await this.maintenanceReport.initialize();

      /* wait for category + item master to load */
      await new Promise(resolve => setTimeout(resolve, 300));

      const currentDate = new Date();

      const endDateLocal = currentDate.toISOString().split('T')[0];

      const startDateFormat = new Date(
        currentDate.getTime() - 30 * 24 * 60 * 60 * 1000
      );

      const startDateLocal = startDateFormat.toISOString().split('T')[0];

      const reportData =
        await this.maintenanceReport.getMaintenaceSummaryReport(
          startDateLocal,
          endDateLocal
        );

      const breakdown = reportData?.breakdown || [];
      console.log("EXCEL BREAKDOWN DATA", breakdown);
      const trends = reportData?.trends || [];
      const vehicleBreakdown = reportData?.vehicleBreakDown || [];

      /* -------- TABLE 1 : Maintenance Activity Breakdown -------- */

      const breakdownRows = breakdown.map((x: any) => ({
        "Service Category": x.category,
        "Number of Services": x.count,
        "Total Parts Cost": x.totalPartCost,
        "Total Labour Cost": x.totalLabourCost,
        "Total Cost": x.total
      }));

      const totalRow = {
        "Service Category": "TOTAL",
        "Number of Services": breakdown.reduce((s: number, x: any) => s + (x.count || 0), 0),
        "Total Parts Cost": breakdown.reduce((s: number, x: any) => s + (x.totalPartCost || 0), 0),
        "Total Labour Cost": breakdown.reduce((s: number, x: any) => s + (x.totalLabourCost || 0), 0),
        "Total Cost": breakdown.reduce((s: number, x: any) => s + (x.total || 0), 0)
      };

      breakdownRows.push(totalRow);

      /* -------- TABLE 2 : Fleet Maintenance Trends -------- */

      const trendRows = trends.map((x: any) => ({
        "Service Category": x.category,
        "Average Cost per Service": x.avgCost,
        "Most Frequent Service Type": x.frequentService,
        "Highest Costing Service": x.highestCostingService
      }));

      /* -------- TABLE 3 : Cost Breakdown by Vehicle Type -------- */

      const vehicleRows = vehicleBreakdown.map((x: any) => ({
        "Vehicle Type": x.category,
        "Total Cost": x.totalCost
      }));


      /* -------- CREATE EXCEL -------- */

      const worksheet = XLSX.utils.json_to_sheet([]);

      /* Section 1 Heading */
      XLSX.utils.sheet_add_aoa(worksheet, [["Maintenance Activity Breakdown"]], { origin: "A1" });

      XLSX.utils.sheet_add_json(worksheet, breakdownRows, {
        origin: "A3",
        skipHeader: false
      });

      /* Section 2 Heading */
      XLSX.utils.sheet_add_aoa(worksheet, [["Fleet Maintenance Trends"]], {
        origin: "A" + (breakdownRows.length + 6)
      });

      XLSX.utils.sheet_add_json(worksheet, trendRows, {
        origin: "A" + (breakdownRows.length + 8),
        skipHeader: false
      });

      /* Section 3 Heading */
      XLSX.utils.sheet_add_aoa(worksheet, [["Cost Breakdown by Vehicle Type"]], {
        origin: "A" + (breakdownRows.length + trendRows.length + 12)
      });

      XLSX.utils.sheet_add_json(worksheet, vehicleRows, {
        origin: "A" + (breakdownRows.length + trendRows.length + 14),
        skipHeader: false
      });

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Summary");

      XLSX.writeFile(workbook, "Maintenance_Summary_Report.xlsx");

      return;
    }

    /* ===== Default Export ===== */

    this.reportService.getTableData(exportOption, startDate ?? '', endDate ?? '');
  }

  async printReport(elements: any) {
    console.log("elements====", elements);

    console.log("DIRECT PRINT module:", this.reportService.selectedModuleName);
    this.loaderService.showLoader = true;
    this.reportService.isDirectPrint = true;
    this.updateFields(elements);
    console.log("MODULE:", this.reportService.selectedModuleName);
    console.log("COLLECTION:", this.reportService.selectModule);
    console.log("DATE:", elements?.selectedDate);

    let data: any = []
    let startDate: any; let endDate: any; const currentDate = new Date();
    if (this.reportService.reportType === 'system') {
      startDate = formatDate(this.startDate, 'dd/MM/yyyy', "en-US");
      endDate = formatDate(this.endDate, 'dd/MM/yyyy', "en-US");
    }
    else {
      if (Array.isArray(elements?.selectedDate)) {
        startDate = elements.selectedDate[0]?.startDate;
        endDate = elements.selectedDate[0]?.endDate;
      } else {
        startDate = elements?.selectedDate?.startDate;
        endDate = elements?.selectedDate?.endDate;
      }
    }
    if (this.reportService.selectedModuleName === 'Renewal Register') {
      const today = new Date();
      const oneMonthBack = new Date();
      oneMonthBack.setMonth(today.getMonth() - 1);

      startDate = oneMonthBack;
      endDate = today;
    }

    if (this.reportService.selectedModuleName === 'Upcoming Document Expiry') {
      startDate = formatDate(this.startDate, 'dd/MM/yyyy', "en-US");
      endDate = formatDate(this.endDate, 'dd/MM/yyyy', "en-US");
      startDate = new Date();
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 30);
    }
    if (this.reportService.selectedModuleName === 'Renewal Register') {

      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      startDate = new Date(endDate);
      startDate.setMonth(startDate.getMonth() - 1);
      startDate.setHours(0, 0, 0, 0);

      console.log("Renewal Register range:", startDate, endDate);

    }
    if (this.reportService.isCommonView !== true) {
      if (this.reportService.selectedModuleName === 'Document Expiration Analysis') {
        startDate = new Date(currentDate.getFullYear(),
          currentDate.getMonth(), 1);
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 90);
        data = await this.documentReportService.getDocumentExpiryReportData(startDate, endDate); ''
        console.log('reportData', data);
        const company = this.sharedReportService?.companyDetails[0];
        const obj: any = {
          header: 'Document Expiration Analysis',
          layout: 'portrait',
          companyName: company?.companyName ?? null,
          companyLogo: company?.companyLogo ?? 'test',
          tempalate: 'document-expiry',
          duration: {
            startDate: moment(this.startDate).format('DD-MM-YYYY'),
            endDate: moment(this.endDate).format('DD-MM-YYYY'),
          },
          preparedBy: localStorage.getItem('loginUserName') != "undefined" ? localStorage.getItem('loginUserName') : '',
        };
        obj['data'] = data;
        console.log('obj', obj);
        this.exportAsPDF(obj)
        return;
      }

      else if (this.reportService.selectedModuleName === 'Renewal Cost Analysis') {
        data = await this.documentReportService.getDocumentRenewalCostAnalysisDataReport();
        const company = this.sharedReportService?.companyDetails[0];
        const obj: any = {
          header: 'Renewal Cost Analysis',
          layout: 'portrait',
          companyName: company?.companyName ?? null,
          companyLogo: company?.companyLogo ?? 'test',
          tempalate: 'document-renewal-cost-analysis',
          duration: {
            startDate: moment(this.startDate).format('DD-MM-YYYY'),
            endDate: moment(this.endDate).format('DD-MM-YYYY'),
          },
          preparedBy: localStorage.getItem('loginUserName'),
          Timeframe: this.documentReportService.getFinancialYear()
        };
        obj['data'] = data;
        this.exportAsPDF(obj)
        return;
      }
      else if (this.reportService.selectedModuleName === 'Renewal Frequency Analysis') {

        endDate = new Date();
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 120);

        data = await this.documentReportService
          .getDocumentRenewalFrequencyAnlysisReportData(startDate, endDate);
        const company = await this.sharedReportService?.companyDetails[0];
        const obj: any = {
          header: 'Renewal Frequency Analysis',
          layout: 'portrait',
          companyName: company?.companyName ?? null,
          companyLogo: company?.companyLogo ?? 'test',
          tempalate: 'renewal-frequency-analysis',
          duration: {
            startDate: moment(startDate).format('DD/MM/YYYY'),
            endDate: moment(endDate).format('DD/MM/YYYY'),
          },
          preparedBy: localStorage.getItem('loginUserName'),
        };
        obj['data'] = data;

        this.exportAsPDF(obj)

        return;

      }
      // else if (this.reportService.selectedModuleName === 'Maintenance Cost Report') {

      //   endDate = this.currentDate.toISOString().split('T')[0];
      //   const startDateFormat = new Date(
      //     currentDate.getTime() - 180 * 24 * 60 * 60 * 1000
      //   );
      //   startDate = startDateFormat.toISOString().split('T')[0];
      //   data = await this.maintenanceReport.getMaintenaceCostReport(startDate, endDate);

      // }
      // else if (this.reportService.selectedModuleName === 'Maintenance Summary Report') {

      //   endDate = this.currentDate.toISOString().split('T')[0];
      //   const startDateFormat = new Date(
      //     currentDate.getTime() - 180 * 24 * 60 * 60 * 1000
      //   );
      //   startDate = startDateFormat.toISOString().split('T')[0];
      //   data = await this.maintenanceReport.getMaintenaceSummaryReport(startDate, endDate);

      // }

      else if (this.reportService.selectedModuleName === 'Maintenance Cost Report') {

        await this.maintenanceReport.initialize();

        endDate = this.currentDate.toISOString().split('T')[0];
        const startDateFormat = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        startDate = startDateFormat.toISOString().split('T')[0];

        const reportData = await this.maintenanceReport.getMaintenaceCostReport(startDate, endDate);

        const safeReportData = {
          summary: reportData?.summary ?? {},
          breakdownCategory: Array.isArray(reportData?.breakdownCategory) ? reportData.breakdownCategory : [],
          breakdownVehicle: Array.isArray(reportData?.breakdownVehicle) ? reportData.breakdownVehicle : [],
          breakdownServiceFault: Array.isArray(reportData?.breakdownServiceFault) ? reportData.breakdownServiceFault : [],
        };

        // ✅ remove undefined / null / NaN rows (THIS is important for backend)
        safeReportData.breakdownCategory = safeReportData.breakdownCategory
          .filter((x: any) => x?.category && x.category !== "undefined")
          .map((x: any) => ({
            ...x,
            totalPartCost: Number(x.totalPartCost || 0),
            totalLabourCost: Number(x.totalLabourCost || 0),
            total: Number(x.total || 0),
            percentage: x.percentage ?? "0.00",
          }));

        safeReportData.breakdownVehicle = safeReportData.breakdownVehicle
          .filter((x: any) => x?.vehicleId && x?.numberPlate)
          .map((x: any) => ({
            ...x,
            total: Number(x.total || 0),
            percentage: x.percentage ?? "0.00",
            costliestService: Number(x.costliestService || 0),
            mostFrequentServices: x.mostFrequentServices ?? "-",
          }));

        if (!safeReportData.breakdownVehicle.length) {
          safeReportData.breakdownVehicle = [];
        }

        safeReportData.breakdownServiceFault = safeReportData.breakdownServiceFault
          .filter((x: any) => x?.category && x.category !== "undefined")
          .map((x: any) => ({
            ...x,
            serviceTotal: Number(x.serviceTotal || 0),
            serviceCount: Number(x.serviceCount || 0),
            faultTotal: Number(x.faultTotal || 0),
            faultCount: Number(x.faultCount || 0),
            serviceAvg: x.serviceAvg ?? "0.00",
            faultAvg: x.faultAvg ?? "0.00",
          }));

        // ✅ if fully empty => dont call PDF
        const hasAnyData =
          safeReportData.breakdownCategory.length > 0 ||
          safeReportData.breakdownVehicle.length > 0 ||
          safeReportData.breakdownServiceFault.length > 0;

        if (!hasAnyData) {
          this.toasterServices.showToaster("No data available");
          this.loaderService.showLoader = false;
          return;
        }

        const company = this.sharedReportService?.companyDetails?.[0] ?? {};

        const obj: any = {
          header: 'Maintenance Cost Report',
          layout: 'portrait',
          companyName: company?.companyName ?? '',
          companyLogo: company?.companyLogo ?? '',
          tempalate: 'maintenance-cost',
          duration: {
            startDate: moment(startDate).format('DD-MM-YYYY'),
            endDate: moment(endDate).format('DD-MM-YYYY'),
          },
          preparedBy: localStorage.getItem('loginUserName') !== "undefined"
            ? localStorage.getItem('loginUserName')
            : '',
          data: safeReportData, // ✅ always safe data
        };

        console.log("MAINTENANCE COST PRINT PAYLOAD =>", obj);

        this.exportAsPDF(obj);
        return;
      }

      else if (this.reportService.selectedModuleName === 'Maintenance Summary Report') {
        await this.maintenanceReport.initialize();
        endDate = this.currentDate.toISOString().split('T')[0];
        const startDateFormat = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        startDate = startDateFormat.toISOString().split('T')[0];

        const reportData = await this.maintenanceReport.getMaintenaceSummaryReport(startDate, endDate);

        const company = this.sharedReportService?.companyDetails?.[0] ?? {};
        const obj: any = {
          header: 'Maintenance Summary Report',
          layout: 'portrait',
          companyName: company?.companyName ?? '',
          companyLogo: company?.companyLogo ?? '',
          tempalate: 'maintenance-summary',
          duration: {
            startDate: moment(startDate).format('DD-MM-YYYY'),
            endDate: moment(endDate).format('DD-MM-YYYY'),
          },
          preparedBy: localStorage.getItem('loginUserName') !== "undefined"
            ? localStorage.getItem('loginUserName')
            : '',
        };

        obj['data'] = reportData;
        this.exportAsPDF(obj);
        return;
      }

      else if (this.reportService.selectedModuleName === 'Stock Balance Report') {

        data = this.reportService.lastGeneratedReportData || [];
        console.log('Stock Balance Report PRINT data:', data);
      }
      else if (this.reportService.selectedModuleName === 'Trip Cost Analysis Report') {
        const reportEndDate = new Date(currentDate);
        const reportStartDate = new Date(reportEndDate);
        reportStartDate.setDate(reportStartDate.getDate() - 120);
        startDate = moment(reportStartDate).format('DD/MM/YYYY');
        endDate = moment(reportEndDate).format('DD/MM/YYYY');
        data = await this.tripReportService.getTripCostAnalysisReport(reportStartDate, reportEndDate);
      }
      if (data) {
        // Print PDF
        this.reportService.printPdf(data, startDate, endDate);
        this.reportService.isDirectPrint = false;
      } else {
        console.log("No data available.");
        this.loaderService.showLoader = false;

      }

    }
    else {
      try {
        const res: any = await firstValueFrom(
          this.reportService.getReportData(
            this.exportOption.PDF,
            startDate ?? '',
            endDate ?? ''
          )
        );

        data = res;
        if (Array.isArray(data)) {
          this.reportService.preloadCellValues(data);
        }
        if (data && data?.length > 0 && this.reportService.selectedModuleName !== 'Renewal Register') {
          this.reportService.printPdf(data, startDate, endDate);
          this.reportService.isDirectPrint = false;
        }
        else if (data && data?.documentRenewaData?.length > 0 && this.reportService.selectedModuleName === 'Renewal Register') {
          this.reportService.printPdf(data, startDate, endDate);
        }
        else {
          this.toasterServices.showToaster("No data available");
          this.loaderService.showLoader = false;
        }

      } catch (error) {
        console.error("Error fetching report data:", error);
        this.loaderService.showLoader = false;
        this.toasterServices.showToaster("Error generating report");
      }
    }


  }


  // exportAsPDF(obj: any) {
  //   this.sharedReportService.exportAsPDF(obj).subscribe({
  //     next: data => {
  //       const dataArray: any = Object.values(data.data);
  //       try {
  //         // console.log('data', dataArray);
  //         const uint8Array = new Uint8Array(dataArray);
  //         const blob = new Blob([uint8Array], {
  //           type: 'application/pdf',
  //         });
  //         // const url = window.URL.createObjectURL(blob);
  //         // const scale = 1.2;
  //         // const pdfUrlWithScale = `${url}#zoom=${scale * 100}`;
  //         // // this.pdfBlobUrl =
  //         // this.sanitizer.bypassSecurityTrustResourceUrl(pdfUrlWithScale);
  //         // this.cdRef.detectChanges();

  //         const url = window.URL.createObjectURL(blob);
  //         window.open(url, '_blank');
  //         const a = document.createElement('a');
  //         a.href = url;
  //         // a.download = `${this.reportName}.pdf`;
  //         a.style.display = 'none';
  //         document.body.appendChild(a);
  //         this.toasterServices.error('PDF Generating Successfull...');
  //         //a.click();
  //         setTimeout(() => {
  //           document.body.removeChild(a);
  //           window.URL.revokeObjectURL(url);
  //           this.loaderService.showLoader = false
  //         }, 0);

  //       } catch (error) {
  //         console.error('Error generating PDF:', error);
  //         this.loaderService.showLoader = false
  //         this.toasterServices.error('Error generating pdf...');
  //       }
  //     },
  //   });
  // }

  exportAsPDF(obj: any) {
    this.sharedReportService.exportAsPDF(obj).subscribe({
      next: (res: any) => {
        try {
          //  validate response
          if (!res || !res.data) {
            console.error("❌ Invalid response from server:", res);
            this.toasterServices.error("Error generating pdf...");
            this.loaderService.showLoader = false;
            return;
          }

          const dataArray: any[] = Object.values(res.data);

          if (!dataArray || dataArray.length === 0) {
            console.error("❌ Empty PDF buffer:", res);
            this.toasterServices.error("Error generating pdf...");
            this.loaderService.showLoader = false;
            return;
          }

          const uint8Array = new Uint8Array(dataArray);
          const blob = new Blob([uint8Array], { type: 'application/pdf' });

          const url = window.URL.createObjectURL(blob);
          window.open(url, '_blank');

          // ✅ Success toast (tumne error toast use kiya tha)
          this.toasterServices.showToaster("PDF Generating Successfull");

          setTimeout(() => {
            window.URL.revokeObjectURL(url);
            this.loaderService.showLoader = false;
          }, 0);

        } catch (err) {
          console.error("❌ Error generating PDF (frontend catch):", err);
          this.loaderService.showLoader = false;
          this.toasterServices.error("Error generating pdf...");
        }
      },

      //  IMPORTANT: backend error yaha aayega
      error: (err: any) => {
        console.error("❌ PDF Export API Error:", err);
        this.loaderService.showLoader = false;
        this.toasterServices.error("Error generating pdf...");
      }
    });
  }


  private getWeekdayNumber(dayName: string): number {
    const days = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];
    return days.indexOf(dayName.toLowerCase());
  }

  private calculateLastAndNextForDaily(): {
    lastScheduleDate: Date;
    nextScheduleDate: Date;
  } {
    const today = new Date();
    const lastScheduleDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 1
    );
    const nextScheduleDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1
    );

    return { lastScheduleDate, nextScheduleDate };
  }

  private calculateLastAndNextForWeekly(frequencyDay: string[]): {
    lastScheduleDate: Date;
    nextScheduleDate: Date;
  } {
    const today = new Date();
    const todayWeekday = today.getDay();
    const lastDates: Date[] = [];
    const nextDates: Date[] = [];

    for (const day of frequencyDay) {
      const dayNumber = this.getWeekdayNumber(day);
      const deltaDays = (todayWeekday - dayNumber + 7) % 7;
      const lastDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - (deltaDays === 0 ? 7 : deltaDays)
      );
      const nextDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + ((dayNumber - todayWeekday + 7) % 7)
      );
      lastDates.push(lastDate);
      nextDates.push(nextDate);
    }

    const lastScheduleDate = new Date(
      Math.max.apply(
        null,
        lastDates.map(d => d.getTime())
      )
    );
    const nextScheduleDate = new Date(
      Math.min.apply(
        null,
        nextDates.map(d => d.getTime())
      )
    );

    return { lastScheduleDate, nextScheduleDate };
  }

  private calculateLastAndNextForMonthlyQuarterlyYearly(
    frequencyDate: number[],
    periodType: string
  ): {
    lastScheduleDate: Date;
    nextScheduleDate: Date;
  } {
    const today = new Date();
    const lastDates: Date[] = [];
    const nextDates: Date[] = [];

    for (const date of frequencyDate) {
      let lastDate: any, nextDate: any;

      if (periodType === 'monthly') {
        lastDate = new Date(
          today.getFullYear(),
          today.getMonth() - (date <= today.getDate() ? 0 : 1),
          date
        );
        nextDate = new Date(
          today.getFullYear(),
          today.getMonth() + (date <= today.getDate() ? 1 : 0),
          date
        );
      } else if (periodType === 'quarterly') {
        const currentQuarter = Math.floor(today.getMonth() / 3) + 1;
        const lastQuarter = currentQuarter - 1 > 0 ? currentQuarter - 1 : 4;
        const nextQuarter = currentQuarter + 1 <= 4 ? currentQuarter + 1 : 1;

        lastDate = new Date(
          today.getFullYear() - (lastQuarter === 4 ? 1 : 0),
          (lastQuarter - 1) * 3,
          date
        );
        nextDate = new Date(
          today.getFullYear() + (nextQuarter === 1 ? 1 : 0),
          (nextQuarter - 1) * 3,
          date
        );
      } else if (periodType === 'yearly') {
        lastDate = new Date(today.getFullYear() - 1, today.getMonth(), date);
        nextDate = new Date(
          today.getFullYear() + (date <= today.getDate() ? 1 : 0),
          today.getMonth(),
          date
        );
      }

      lastDates.push(lastDate);
      nextDates.push(nextDate);
    }

    const lastScheduleDate = new Date(
      Math.max.apply(
        null,
        lastDates.map(d => d.getTime())
      )
    );
    const nextScheduleDate = new Date(
      Math.min.apply(
        null,
        nextDates.map(d => d.getTime())
      )
    );

    return { lastScheduleDate, nextScheduleDate };
  }

  public getLastAndNextScheduleDates(
    frequencyType: string,
    frequencyDay: string[] = [],
    frequencyDate: number[] = []
  ): any {
    if (frequencyType === 'daily') {
      return this.calculateLastAndNextForDaily();
    } else if (frequencyType === 'weakly') {
      return this.calculateLastAndNextForWeekly(frequencyDay);
    } else if (['monthly', 'quarterly', 'yearly'].includes(frequencyType)) {
      return this.calculateLastAndNextForMonthlyQuarterlyYearly(
        frequencyDate,
        frequencyType
      );
    } else {
      // Handle unsupported frequency type gracefully by returning null values
      return { lastScheduleDate: null, nextScheduleDate: null };
    }
  }

  getLastSchedule(element: any) {
    let scheduleLastDate: any = '-';
    if (element.frequencyTime && element.frequencyTime != '') {
      const LastDate = this.getLastAndNextScheduleDates(
        element.frequencyType,
        element.frequencyDay,
        element.frequencyDate
      );
      scheduleLastDate = moment(LastDate.lastScheduleDate).format(
        'DD MMM YYYY'
      );
    }
    return scheduleLastDate;
  }

  getNextSchedule(element: any) {
    let scheduleNextDate: any = '-';
    if (element.frequencyTime && element.frequencyTime != '') {
      const NextDate = this.getLastAndNextScheduleDates(
        element.frequencyType,
        element.frequencyDay,
        element.frequencyDate
      );
      scheduleNextDate = moment(NextDate.nextScheduleDate).format(
        'DD MMM YYYY'
      );
    }
    return scheduleNextDate;
  }

  updateFields(data: any) {
    this.reportService.currentReport = data;
    this.reportService.allColumnData = data.allColumns;
    this.reportService.groupbyColumn = data.groupbyColumn;
    this.reportService.markAsFav = data.markAsFav;
    this.reportService.reportName = data.reportName;
    this.reportService.reportDes = data.reportDes;
    this.reportService.selectedColumns = data.selectedColumns;
    this.reportService.defaultColumns = data.defaultColumns;
    this.reportService.selectedModuleName = data.selectedModuleName;
    this.reportService.selectedUser = data.selectedUser;
    this.reportService.activeFilters = data.activeFilters ?? [];
    // this.reportService.selectModule = data.selectedCollection;
    this.reportService.selectModule = (data.selectedCollection || '').split('/').filter(Boolean).pop() || '';

    this.reportService.selectedFilter = data.selectedFilter;
    this.reportService.reportId = data.id;
    this.reportService.reportType = data.type;
    this.reportService.frequencyType = data.frequencyType;
    this.reportService.frequencyDate = data.frequencyDate;
    this.reportService.frequencyDay = data.frequencyDay;
    this.reportService.frequencyTime = data.frequencyTime;
    this.reportService.scheduleType = data.scheduleType;
    this.reportService.scheduleUsers = data.scheduleUsers;
    this.reportService.reportHeader = data.reportHeader
      ? data.reportHeader
      : '';
    this.reportService.moduleTitle = data.moduleTitle
      ? data.moduleTitle
      : '';
    this.reportService.reportFooter = data.reportFooter
      ? data.reportFooter
      : '';
    this.reportService.showDateFilter = data.showDateFilter ?? false,
      this.reportService.reportModuleName = data.reportModuleName ?? '',
      this.reportService.groupByListColumns = data.groupByListColumns ?? [];
    this.reportService.path = data.path ?? '';
    this.reportService.isCommonView = data.isCommonView ?? true;
    this.reportService.dateFilterField = data.dateFilterField ?? '';
    this.reportService.templateName = data.templateName ?? '';
    this.reportService.printReport = data.printReport ?? true;
    this.reportService.selectedDate = data.selectedDate ?? [];//for start date ,end date
    this.reportService.isShowSelectColumns = data.isShowSelectColumns ?? true;
    this.reportService.externalActiveFilters = data.externalActiveFilters ?? [];
    this.reportService.showUpComingDate = data.showUpComingDate ?? false;
    if (data.selectedModuleName === 'Stock Inward Register (Detailed)'
      || data.selectedModuleName === 'Stock Inward Register') {

      this.reportService.dateFilterField = 'inwardDate';
    }
  }
}
